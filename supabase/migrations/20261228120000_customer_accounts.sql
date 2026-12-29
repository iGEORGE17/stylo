-- Optional customer accounts. Signed-in customers reuse their saved name and phone and can see and
-- cancel their own bookings. Guest booking is unchanged; customer_id stays null for guests.

-- ---------------------------------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------------------------------

create table public.customer_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 2 and 80),
  phone text check (phone is null or phone ~ '^\+234[789][01][0-9]{8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;
revoke all on public.customer_profiles from anon, authenticated;
grant select on public.customer_profiles to authenticated;
grant update (full_name, phone) on public.customer_profiles to authenticated;

create policy "Customers read their own profile" on public.customer_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers update their own profile" on public.customer_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create trigger customer_profiles_updated_at before update on public.customer_profiles
  for each row execute function public.set_updated_at();

-- Email sign-up sends full_name and phone as metadata; Apple and Google provide a name. Invalid values
-- are dropped rather than rejected so that a sign-up never fails because of profile data.
create function public.create_customer_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), '');
  v_phone text := new.raw_user_meta_data ->> 'phone';
begin
  if v_name is not null and char_length(v_name) not between 2 and 80 then
    v_name := null;
  end if;
  if v_phone is null or v_phone !~ '^\+234[789][01][0-9]{8}$' then
    v_phone := null;
  end if;
  insert into public.customer_profiles (user_id, full_name, phone)
  values (new.id, v_name, v_phone)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.create_customer_profile();

revoke execute on function public.create_customer_profile() from public, anon, authenticated;

-- Users created before this migration (such as the salon admin) get an empty profile.
insert into public.customer_profiles (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------------------------------
-- Bookings linked to accounts
-- ---------------------------------------------------------------------------------------------------

alter table public.appointments
  add column customer_id uuid references auth.users (id) on delete set null;

create index appointments_customer_idx on public.appointments (customer_id, appointment_date);

-- Same checks as before. Bookings made while signed in are linked to the account, and any blank
-- profile fields are filled from the booking so the next booking is prefilled.
create or replace function public.create_booking(
  p_service_id uuid, p_date date, p_start_time time,
  p_customer_name text, p_customer_phone text, p_notes text
)
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  salon_now constant timestamp := now() at time zone 'Africa/Lagos';
  v_customer uuid := (select auth.uid());
  v_service public.services%rowtype;
  v_hours public.working_hours%rowtype;
  v_start_minutes integer := extract(epoch from p_start_time)::integer / 60;
  v_end time;
  v_reference text;
  v_bytes bytea;
  v_id uuid;
begin
  if p_customer_name is null or char_length(btrim(p_customer_name)) not between 2 and 80
    or p_customer_phone is null or p_customer_phone !~ '^\+234[789][01][0-9]{8}$'
    or char_length(coalesce(p_notes, '')) > 300 then
    raise exception 'VALIDATION' using errcode = 'P0001';
  end if;

  select * into v_service from public.services s where s.id = p_service_id and s.is_active;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_start_minutes + v_service.duration_minutes >= 24 * 60 then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;
  v_end := p_start_time + make_interval(mins => v_service.duration_minutes);

  if p_date + p_start_time <= salon_now or p_date > salon_now::date + 60 then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  select * into v_hours from public.working_hours w where w.day_of_week = extract(dow from p_date);
  if not found or not v_hours.is_open
    or p_start_time < v_hours.opening_time or v_end > v_hours.closing_time then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext('studio_booking_day'), p_date - date '2000-01-01');

  if exists (
    select 1 from public.blocked_slots b
    where b.date = p_date and (b.is_full_day or (b.start_time < v_end and p_start_time < b.end_time))
  ) or exists (
    select 1 from public.appointments a
    where a.appointment_date = p_date and a.status in ('pending', 'confirmed')
      and a.start_time < v_end and p_start_time < a.end_time
  ) then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_reference := 'ST-';
    for i in 0..5 loop
      v_reference := v_reference || substr(alphabet, get_byte(v_bytes, i) % 32 + 1, 1);
    end loop;
    exit when not exists (select 1 from public.appointments a where a.booking_reference = v_reference);
  end loop;

  begin
    insert into public.appointments as a (
      booking_reference, service_id, price_kobo, customer_name, customer_phone,
      appointment_date, start_time, end_time, notes, customer_id
    )
    values (
      v_reference, v_service.id, v_service.price_kobo, btrim(p_customer_name), p_customer_phone,
      p_date, p_start_time, v_end, nullif(btrim(coalesce(p_notes, '')), ''), v_customer
    )
    returning a.id into v_id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end;

  if v_customer is not null then
    update public.customer_profiles p
    set full_name = coalesce(p.full_name, btrim(p_customer_name)),
        phone = coalesce(p.phone, p_customer_phone)
    where p.user_id = v_customer and (p.full_name is null or p.phone is null);
  end if;

  return query
    select a.booking_reference, v_service.name, a.price_kobo, a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    where a.id = v_id;
end;
$$;

-- The signed-in customer's bookings, newest first, without other customers' data.
create function public.list_my_bookings()
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
)
language sql stable security definer set search_path = '' as $$
  select a.booking_reference, s.name, a.price_kobo, a.appointment_date, a.start_time, a.end_time, a.status
  from public.appointments a
  join public.services s on s.id = a.service_id
  where a.customer_id = (select auth.uid())
  order by a.appointment_date desc, a.start_time desc
  limit 100;
$$;

-- Cancels one of the signed-in customer's own upcoming bookings.
create function public.cancel_my_booking(p_reference text)
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_customer uuid := (select auth.uid());
  v_id uuid;
begin
  if v_customer is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  update public.appointments a
  set status = 'cancelled'
  where a.booking_reference = upper(p_reference)
    and a.customer_id = v_customer
    and a.status in ('pending', 'confirmed')
    and a.appointment_date + a.start_time > now() at time zone 'Africa/Lagos'
  returning a.id into v_id;

  if v_id is null then
    if exists (
      select 1 from public.appointments a
      where a.booking_reference = upper(p_reference) and a.customer_id = v_customer
    ) then
      raise exception 'NOT_CANCELLABLE' using errcode = 'P0001';
    end if;
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  return query
    select a.booking_reference, s.name, a.price_kobo, a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    join public.services s on s.id = a.service_id
    where a.id = v_id;
end;
$$;

revoke execute on function public.list_my_bookings(), public.cancel_my_booking(text) from public, anon;
grant execute on function public.list_my_bookings(), public.cancel_my_booking(text) to authenticated;
