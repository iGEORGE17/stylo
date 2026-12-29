-- STUDIO: single-salon booking schema.
-- Guests never touch the appointments table directly: they use the SECURITY DEFINER functions at the
-- bottom, which validate input and return only the fields a guest needs. Admins are users listed in
-- public.admin_profiles; every admin write is checked in the database with public.is_admin().

-- ---------------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------------

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  description text check (description is null or char_length(description) <= 300),
  price_kobo integer not null check (price_kobo > 0),
  duration_minutes integer not null check (duration_minutes between 1 and 480),
  icon text check (icon in ('scissors', 'grooming', 'beard', 'braid', 'wash', 'wig')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique check (booking_reference ~ '^ST-[A-HJ-NP-Z2-9]{6}$'),
  service_id uuid not null references public.services (id) on delete restrict,
  -- Price at the time of booking, so later price changes do not alter existing bookings.
  price_kobo integer not null check (price_kobo > 0),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^\+234[789][01][0-9]{8}$'),
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  notes text check (notes is null or char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_time < end_time),
  -- The final guard against double booking: no two active appointments may overlap.
  -- Half-open ranges, so 10:00–10:30 and 10:30–11:00 can both exist.
  constraint appointments_no_overlap exclude using gist (
    tsrange(appointment_date + start_time, appointment_date + end_time, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);

create index appointments_date_idx on public.appointments (appointment_date, start_time);

create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  day_of_week smallint not null unique check (day_of_week between 0 and 6),
  opening_time time not null,
  closing_time time not null,
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_open or opening_time < closing_time)
);

create table public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  is_full_day boolean not null default false,
  start_time time,
  end_time time,
  reason text check (reason is null or char_length(reason) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (is_full_day and start_time is null and end_time is null)
    or (not is_full_day and start_time is not null and end_time is not null and start_time < end_time)
  )
);

create index blocked_slots_date_idx on public.blocked_slots (date);

create table public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Default week: Monday–Thursday 9–7, Friday–Saturday 9–8, Sunday closed.
insert into public.working_hours (day_of_week, opening_time, closing_time, is_open) values
  (0, '09:00', '19:00', false),
  (1, '09:00', '19:00', true),
  (2, '09:00', '19:00', true),
  (3, '09:00', '19:00', true),
  (4, '09:00', '19:00', true),
  (5, '09:00', '20:00', true),
  (6, '09:00', '20:00', true);

-- ---------------------------------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();
create trigger working_hours_updated_at before update on public.working_hours
  for each row execute function public.set_updated_at();
create trigger blocked_slots_updated_at before update on public.blocked_slots
  for each row execute function public.set_updated_at();

-- pending → confirmed | cancelled; confirmed → completed | cancelled. Nothing else.
create function public.enforce_status_transition() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not (
    (old.status = 'pending' and new.status in ('confirmed', 'cancelled'))
    or (old.status = 'confirmed' and new.status in ('completed', 'cancelled'))
  ) then
    raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger appointments_status_transition before update of status on public.appointments
  for each row execute function public.enforce_status_transition();

-- ---------------------------------------------------------------------------------------------------
-- Authorisation
-- ---------------------------------------------------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles where user_id = (select auth.uid()));
$$;

alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.working_hours enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.admin_profiles enable row level security;

create policy "Anyone can read active services" on public.services
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "Admins manage services" on public.services
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- No anon policies on appointments: guests go through the functions below.
create policy "Admins read appointments" on public.appointments
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update appointments" on public.appointments
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read working hours" on public.working_hours
  for select to anon, authenticated using (true);
create policy "Admins manage working hours" on public.working_hours
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Reasons are internal, so guests see blocked periods only through get_busy_periods().
create policy "Admins manage blocked slots" on public.blocked_slots
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Admins read their own profile" on public.admin_profiles
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.services, public.appointments, public.working_hours, public.blocked_slots,
  public.admin_profiles from anon, authenticated;
grant select on public.services, public.working_hours to anon, authenticated;
grant insert, update, delete on public.services to authenticated;
grant select on public.appointments to authenticated;
grant update (status) on public.appointments to authenticated;
grant insert, update on public.working_hours to authenticated;
grant select, insert, update, delete on public.blocked_slots to authenticated;
grant select on public.admin_profiles to authenticated;

-- ---------------------------------------------------------------------------------------------------
-- Guest operations
-- ---------------------------------------------------------------------------------------------------

-- Busy intervals (active bookings and blocks) without any customer data, for drawing available slots.
create function public.get_busy_periods(p_from date, p_to date)
returns table (busy_date date, start_time time, end_time time)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_to < p_from or p_to - p_from > 62 then
    raise exception 'VALIDATION' using errcode = 'P0001';
  end if;
  return query
    select a.appointment_date, a.start_time, a.end_time
    from public.appointments a
    where a.appointment_date between p_from and p_to and a.status in ('pending', 'confirmed')
    union all
    select b.date, coalesce(b.start_time, time '00:00'), coalesce(b.end_time, time '24:00')
    from public.blocked_slots b
    where b.date between p_from and p_to;
end;
$$;

-- Creates a pending booking after re-checking the slot. Bookings for one day are serialised with an
-- advisory lock, and the exclusion constraint rejects any overlap that still slips through.
create function public.create_booking(
  p_service_id uuid,
  p_date date,
  p_start_time time,
  p_customer_name text,
  p_customer_phone text,
  p_notes text
)
returns table (
  booking_reference text,
  service_name text,
  price_kobo integer,
  appointment_date date,
  start_time time,
  end_time time,
  status text
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  salon_now constant timestamp := now() at time zone 'Africa/Lagos';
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

  -- time values wrap at midnight, so an appointment must end before 24:00.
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
    -- The first six bytes of a v4 UUID are random; 256 is a multiple of 32, so the mapping is unbiased.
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
      appointment_date, start_time, end_time, notes
    )
    values (
      v_reference, v_service.id, v_service.price_kobo, btrim(p_customer_name), p_customer_phone,
      p_date, p_start_time, v_end, nullif(btrim(coalesce(p_notes, '')), '')
    )
    returning a.id into v_id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end;

  return query
    select a.booking_reference, v_service.name, a.price_kobo, a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    where a.id = v_id;
end;
$$;

-- Both the reference and the phone number must match, so a leaked reference alone reveals nothing.
create function public.find_booking(p_reference text, p_phone text)
returns table (
  booking_reference text,
  service_name text,
  price_kobo integer,
  appointment_date date,
  start_time time,
  end_time time,
  status text
)
language sql stable security definer set search_path = '' as $$
  select a.booking_reference, s.name, a.price_kobo, a.appointment_date, a.start_time, a.end_time, a.status
  from public.appointments a
  join public.services s on s.id = a.service_id
  where a.booking_reference = upper(p_reference) and a.customer_phone = p_phone;
$$;

create function public.cancel_booking(p_reference text, p_phone text)
returns table (
  booking_reference text,
  service_name text,
  price_kobo integer,
  appointment_date date,
  start_time time,
  end_time time,
  status text
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  update public.appointments a
  set status = 'cancelled'
  where a.booking_reference = upper(p_reference)
    and a.customer_phone = p_phone
    and a.status in ('pending', 'confirmed')
    and a.appointment_date + a.start_time > now() at time zone 'Africa/Lagos'
  returning a.id into v_id;

  if v_id is null then
    if exists (
      select 1 from public.appointments a
      where a.booking_reference = upper(p_reference) and a.customer_phone = p_phone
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

revoke execute on function public.set_updated_at(), public.enforce_status_transition() from public, anon, authenticated;
revoke execute on function public.get_busy_periods(date, date), public.create_booking(uuid, date, time, text, text, text),
  public.find_booking(text, text), public.cancel_booking(text, text), public.is_admin() from public;
grant execute on function public.get_busy_periods(date, date), public.create_booking(uuid, date, time, text, text, text),
  public.find_booking(text, text), public.cancel_booking(text, text), public.is_admin() to anon, authenticated;
