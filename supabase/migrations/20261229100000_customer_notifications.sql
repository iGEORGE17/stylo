-- In-app notifications for signed-in customers: their booking was received, confirmed, completed or
-- cancelled. Written by a trigger on appointments, read through the two functions below. There is no
-- push delivery; the app shows these on its Notifications screen.

create table public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  kind text not null check (kind in ('booked', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index customer_notifications_user_idx on public.customer_notifications (user_id, created_at desc);

-- No direct table access: customers use list_my_notifications and mark_my_notifications_read.
alter table public.customer_notifications enable row level security;
revoke all on public.customer_notifications from anon, authenticated;

create function public.notify_customer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.customer_id is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    insert into public.customer_notifications (user_id, appointment_id, kind)
    values (new.customer_id, new.id, 'booked');
  elsif new.status is distinct from old.status and new.status in ('confirmed', 'completed', 'cancelled')
    -- A customer cancelling their own booking does not need to be told about it.
    and not (new.status = 'cancelled' and (select auth.uid()) = new.customer_id) then
    insert into public.customer_notifications (user_id, appointment_id, kind)
    values (new.customer_id, new.id, new.status);
  end if;
  return new;
end;
$$;

create trigger appointments_notify_customer after insert or update of status on public.appointments
  for each row execute function public.notify_customer();

revoke execute on function public.notify_customer() from public, anon, authenticated;

create function public.list_my_notifications()
returns table (
  id uuid, kind text, created_at timestamptz, read_at timestamptz,
  booking_reference text, service_name text, appointment_date date, start_time time
)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.created_at, n.read_at,
    a.booking_reference, s.name, a.appointment_date, a.start_time
  from public.customer_notifications n
  join public.appointments a on a.id = n.appointment_id
  join public.services s on s.id = a.service_id
  where n.user_id = (select auth.uid())
  order by n.created_at desc
  limit 50;
$$;

create function public.mark_my_notifications_read() returns void
language sql volatile security definer set search_path = '' as $$
  update public.customer_notifications
  set read_at = now()
  where user_id = (select auth.uid()) and read_at is null;
$$;

revoke execute on function public.list_my_notifications(), public.mark_my_notifications_read() from public, anon;
grant execute on function public.list_my_notifications(), public.mark_my_notifications_read() to authenticated;
