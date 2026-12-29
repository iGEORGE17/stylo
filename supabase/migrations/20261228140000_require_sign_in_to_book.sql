-- Booking now requires a signed-in customer account (owner's decision, 2026-12-28).
-- Guests can still browse services and look up or cancel a booking they already made.

-- Same rules as before, with the sign-in check first.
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
  if v_customer is null then
    raise exception 'NOT_SIGNED_IN' using errcode = 'P0001';
  end if;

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

-- Defence in depth: guests cannot even call the function through the API.
revoke execute on function public.create_booking(uuid, date, time, text, text, text) from public, anon;
grant execute on function public.create_booking(uuid, date, time, text, text, text) to authenticated;
