-- Customers can book several services in one visit (owner's request, 2026-12-29). The services
-- run back to back from the chosen start time as one appointment: one reference, the combined
-- end time and the total price. appointments.service_id stays as the first service, so existing
-- queries and the "a booked service cannot be deleted" rule keep working.

create table public.appointment_services (
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  position smallint not null check (position between 1 and 4),
  service_id uuid not null references public.services (id) on delete restrict,
  -- Captured at booking time, like appointments.price_kobo.
  price_kobo integer not null check (price_kobo > 0),
  duration_minutes integer not null check (duration_minutes > 0),
  primary key (appointment_id, position)
);

create index appointment_services_service_idx on public.appointment_services (service_id);

-- Admins read it alongside appointments; everyone else goes through the functions below.
alter table public.appointment_services enable row level security;
revoke all on public.appointment_services from anon, authenticated;
grant select on public.appointment_services to authenticated;
create policy "Admins read booked services" on public.appointment_services
  for select to authenticated using ((select public.is_admin()));

-- Every existing appointment has exactly one service.
insert into public.appointment_services (appointment_id, position, service_id, price_kobo, duration_minutes)
select a.id, 1, a.service_id, a.price_kobo, (extract(epoch from (a.end_time - a.start_time)) / 60)::integer
from public.appointments a;

-- "Haircut + Beard grooming", in booking order.
create function public.booked_service_names(p_appointment_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select string_agg(s.name, ' + ' order by x.position)
  from public.appointment_services x
  join public.services s on s.id = x.service_id
  where x.appointment_id = p_appointment_id;
$$;

revoke execute on function public.booked_service_names(uuid) from public, anon, authenticated;

-- Booking: the same rules as before, applied to the combined duration. The one-service version is
-- replaced rather than overloaded, so calls cannot be ambiguous (the app has not been released).
drop function public.create_booking(uuid, date, time, text, text, text);

create function public.create_booking(
  p_service_ids uuid[], p_date date, p_start_time time,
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
  v_count integer := coalesce(cardinality(p_service_ids), 0);
  v_found integer;
  v_duration integer;
  v_price integer;
  v_hours public.working_hours%rowtype;
  v_start_minutes integer := extract(epoch from p_start_time)::integer / 60;
  v_end time;
  v_reference text;
  v_bytes bytea;
  v_id uuid;
begin
  if v_customer is null then
    raise exception 'NOT_SIGNED_IN' using errcode = 'P0001';
  end if;

  if v_count not between 1 and 4
    or array_position(p_service_ids, null) is not null
    or (select count(distinct id) from unnest(p_service_ids) as id) <> v_count
    or p_customer_name is null or char_length(btrim(p_customer_name)) not between 2 and 80
    or p_customer_phone is null or p_customer_phone !~ '^\+234[789][01][0-9]{8}$'
    or char_length(coalesce(p_notes, '')) > 300 then
    raise exception 'VALIDATION' using errcode = 'P0001';
  end if;

  select count(*), sum(s.duration_minutes), sum(s.price_kobo)
  into v_found, v_duration, v_price
  from public.services s
  where s.id = any (p_service_ids) and s.is_active;
  if v_found <> v_count then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_start_minutes + v_duration >= 24 * 60 then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;
  v_end := p_start_time + make_interval(mins => v_duration);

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
      v_reference, p_service_ids[1], v_price, btrim(p_customer_name), p_customer_phone,
      p_date, p_start_time, v_end, nullif(btrim(coalesce(p_notes, '')), ''), v_customer
    )
    returning a.id into v_id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end;

  insert into public.appointment_services (appointment_id, position, service_id, price_kobo, duration_minutes)
  select v_id, chosen.ord, s.id, s.price_kobo, s.duration_minutes
  from unnest(p_service_ids) with ordinality as chosen (id, ord)
  join public.services s on s.id = chosen.id;

  update public.customer_profiles p
  set full_name = coalesce(p.full_name, btrim(p_customer_name)),
      phone = coalesce(p.phone, p_customer_phone)
  where p.user_id = v_customer and (p.full_name is null or p.phone is null);

  return query
    select a.booking_reference, public.booked_service_names(a.id), a.price_kobo,
      a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    where a.id = v_id;
end;
$$;

revoke execute on function public.create_booking(uuid[], date, time, text, text, text) from public, anon;
grant execute on function public.create_booking(uuid[], date, time, text, text, text) to authenticated;

-- Readers: report every booked service instead of the first one.
create or replace function public.find_booking(p_reference text, p_phone text)
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
)
language sql stable security definer set search_path = '' as $$
  select a.booking_reference, public.booked_service_names(a.id), a.price_kobo,
    a.appointment_date, a.start_time, a.end_time, a.status
  from public.appointments a
  where a.booking_reference = upper(p_reference) and a.customer_phone = p_phone;
$$;

create or replace function public.list_my_bookings()
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
)
language sql stable security definer set search_path = '' as $$
  select a.booking_reference, public.booked_service_names(a.id), a.price_kobo,
    a.appointment_date, a.start_time, a.end_time, a.status
  from public.appointments a
  where a.customer_id = (select auth.uid())
  order by a.appointment_date desc, a.start_time desc
  limit 100;
$$;

create or replace function public.list_my_notifications()
returns table (
  id uuid, kind text, created_at timestamptz, read_at timestamptz,
  booking_reference text, service_name text, appointment_date date, start_time time
)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.created_at, n.read_at,
    a.booking_reference, public.booked_service_names(a.id), a.appointment_date, a.start_time
  from public.customer_notifications n
  join public.appointments a on a.id = n.appointment_id
  where n.user_id = (select auth.uid())
  order by n.created_at desc
  limit 50;
$$;

create or replace function public.cancel_booking(p_reference text, p_phone text)
returns table (
  booking_reference text, service_name text, price_kobo integer,
  appointment_date date, start_time time, end_time time, status text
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
    select a.booking_reference, public.booked_service_names(a.id), a.price_kobo,
      a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    where a.id = v_id;
end;
$$;

create or replace function public.cancel_my_booking(p_reference text)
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
    select a.booking_reference, public.booked_service_names(a.id), a.price_kobo,
      a.appointment_date, a.start_time, a.end_time, a.status
    from public.appointments a
    where a.id = v_id;
end;
$$;
