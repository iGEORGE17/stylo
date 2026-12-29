#!/bin/bash
# Behavioural tests for the booking rules, RLS and double-booking protection.
# Run against a disposable local database ONLY — it inserts test data:
#   createdb studio_test
#   psql -d studio_test -f supabase/tests/local-auth-stub.sql   # stand-in for Supabase's auth schema/roles
#   for f in supabase/migrations/*.sql; do psql -d studio_test -f "$f"; done
#   DATABASE_URL=postgres://localhost/studio_test supabase/tests/booking-rules.sh
set -u
: "${DATABASE_URL:?Set DATABASE_URL to a disposable test database}"
RACE_DIR=$(mktemp -d)
PSQL="psql $DATABASE_URL -X -q -t -A -v ON_ERROR_STOP=1"
pass=0; fail=0
check() { # name, expected-substring, sql
  local out; out=$($PSQL -c "$3" 2>&1)
  if [[ "$out" == *"$2"* ]]; then pass=$((pass+1)); echo "PASS  $1"; else fail=$((fail+1)); echo "FAIL  $1"; echo "      expected: $2"; echo "      got: $out"; fi
}
ADMIN=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa
OTHER=bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb
BOOKER=eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee
$PSQL -c "
insert into auth.users (id, email) values ('$ADMIN','admin@studio.test'), ('$OTHER','someone@studio.test'), ('$BOOKER','booker@studio.test');
insert into public.admin_profiles (user_id) values ('$ADMIN');
insert into public.services (id, name, price_kobo, duration_minutes, icon, is_active) values
  ('11111111-1111-1111-1111-111111111111','Haircut',300000,30,'scissors',true),
  ('22222222-2222-2222-2222-222222222222','Hair braiding',800000,120,'braid',true),
  ('33333333-3333-3333-3333-333333333333','Wig installation',700000,90,'wig',false);"
# A Wednesday 7–13 days ahead in Lagos, and the Sunday after it.
WED=$($PSQL -c "select d from (select (now() at time zone 'Africa/Lagos')::date + g as d from generate_series(7,13) g) x where extract(dow from d) = 3")
SUN=$($PSQL -c "select date '$WED' + 4")
PAST=$($PSQL -c "select (now() at time zone 'Africa/Lagos')::date - 1")
$PSQL -c "insert into public.blocked_slots (date, start_time, end_time, reason) values ('$WED','13:00','14:00','Studio break')"
H=11111111-1111-1111-1111-111111111111; B=22222222-2222-2222-2222-222222222222; W=33333333-3333-3333-3333-333333333333
# Booking requires a signed-in customer.
book() { echo "set role authenticated; set request.jwt.claim.sub = '$BOOKER'; select booking_reference, status from public.create_booking(array['$1']::uuid[],'$2','$3','Chinedu Okafor','$4',null);"; }

echo "--- guest bookings (wed=$WED) ---"
check "books a free slot as pending with a random reference" "|pending" "$(book $H $WED 10:00 +2348034567890)"
REF=$($PSQL -c "select booking_reference from public.appointments where start_time='10:00'")
[[ "$REF" =~ ^ST-[A-HJ-NP-Z2-9]{6}$ ]] && { pass=$((pass+1)); echo "PASS  reference format ($REF)"; } || { fail=$((fail+1)); echo "FAIL  reference format ($REF)"; }
check "rejects the same slot" "SLOT_UNAVAILABLE" "$(book $H $WED 10:00 +2348091112222)"
check "rejects an overlapping start" "SLOT_UNAVAILABLE" "$(book $H $WED 10:15 +2348091112222)"
check "accepts the adjacent slot" "|pending" "$(book $H $WED 10:30 +2348091112222)"
check "rejects a long service overlapping later bookings" "SLOT_UNAVAILABLE" "$(book $B $WED 09:00 +2348091112222)"
check "rejects a past date" "SLOT_UNAVAILABLE" "$(book $H $PAST 10:00 +2348091112222)"
check "rejects a closed day (Sunday)" "SLOT_UNAVAILABLE" "$(book $H $SUN 10:00 +2348091112222)"
check "rejects a service running past closing" "SLOT_UNAVAILABLE" "$(book $H $WED 18:45 +2348091112222)"
check "accepts the last slot before closing" "|pending" "$(book $H $WED 18:30 +2348091112222)"
check "rejects a blocked period" "SLOT_UNAVAILABLE" "$(book $H $WED 13:30 +2348091112222)"
check "rejects an inactive service" "NOT_FOUND" "$(book $W $WED 15:00 +2348091112222)"
check "rejects an invalid phone" "VALIDATION" "$(book $H $WED 15:00 08034567890)"
check "rejects a too-short name" "VALIDATION" "set role authenticated; set request.jwt.claim.sub = '$BOOKER'; select * from public.create_booking(array['$H']::uuid[],'$WED','15:00','A','+2348034567890',null);"
check "guests cannot book through the API" "permission denied" "set role anon; select * from public.create_booking(array['$H']::uuid[],'$WED','15:00','Chinedu Okafor','+2348034567890',null);"
check "a request with no account is refused" "NOT_SIGNED_IN" "set role authenticated; select * from public.create_booking(array['$H']::uuid[],'$WED','15:00','Chinedu Okafor','+2348034567890',null);"

echo "--- guest data access ---"
check "anon cannot read appointments" "permission denied" "set role anon; select count(*) from public.appointments;"
check "anon cannot update appointments" "permission denied" "set role anon; update public.appointments set status='cancelled';"
check "anon cannot read blocked slot reasons" "permission denied" "set role anon; select reason from public.blocked_slots;"
check "anon cannot read inactive services" "2" "set role anon; select count(*) from public.services;"
check "busy periods expose only times" "$WED|10:00:00|10:30:00" "set role anon; select * from public.get_busy_periods('$WED','$WED') order by 2;"
check "busy periods include the block" "$WED|13:00:00|14:00:00" "set role anon; select * from public.get_busy_periods('$WED','$WED') order by 2;"
check "busy period range is limited" "VALIDATION" "set role anon; select * from public.get_busy_periods('$WED', date '$WED' + 100);"
check "lookup needs the right phone" "0" "set role anon; select count(*) from public.find_booking('$REF','+2348091112222');"
check "lookup with reference and phone" "$REF|Haircut|300000|$WED|10:00:00|10:30:00|pending" "set role anon; select * from public.find_booking(lower('$REF'),'+2348034567890');"
check "guest cancels" "|cancelled" "set role anon; select booking_reference, status from public.cancel_booking('$REF','+2348034567890');"
check "cannot cancel twice" "NOT_CANCELLABLE" "set role anon; select * from public.cancel_booking('$REF','+2348034567890');"
check "cancel with wrong phone is not found" "NOT_FOUND" "set role anon; select * from public.cancel_booking('$REF','+2348000000000');"
check "a cancelled slot can be rebooked" "|pending" "$(book $H $WED 10:00 +2348055556666)"

echo "--- admin access ---"
AS_OTHER="set role authenticated; set request.jwt.claim.sub = '$OTHER';"
AS_ADMIN="set role authenticated; set request.jwt.claim.sub = '$ADMIN';"
check "non-admin sees no appointments" "0" "$AS_OTHER select count(*) from public.appointments;"
check "non-admin cannot change status" "UPDATE 0" "$AS_OTHER update public.appointments set status='confirmed' returning 1; select 'UPDATE ' || count(*) from public.appointments where status='confirmed';"
check "non-admin cannot create services" "row-level security" "$AS_OTHER insert into public.services (name, price_kobo, duration_minutes) values ('X',100,30);"
check "admin sees appointments" "4" "$AS_ADMIN select count(*) from public.appointments;"
ID=$($PSQL -c "select id from public.appointments where start_time='10:30'")
check "pending -> completed is rejected" "INVALID_TRANSITION" "$AS_ADMIN update public.appointments set status='completed' where id='$ID';"
check "pending -> confirmed" "confirmed" "$AS_ADMIN update public.appointments set status='confirmed' where id='$ID' returning status;"
check "confirmed -> completed" "completed" "$AS_ADMIN update public.appointments set status='completed' where id='$ID' returning status;"
check "completed -> cancelled is rejected" "INVALID_TRANSITION" "$AS_ADMIN update public.appointments set status='cancelled' where id='$ID';"
check "admin cannot edit customer details" "permission denied" "$AS_ADMIN update public.appointments set customer_name='Someone' where id='$ID';"
check "service with bookings cannot be deleted" "violates foreign key" "$AS_ADMIN delete from public.services where id='$H';"
check "admin manages blocked slots" "1" "$AS_ADMIN insert into public.blocked_slots (date, is_full_day) values ('$SUN', true) returning 1;"
check "blocked slot needs times unless full day" "violates check constraint" "$AS_ADMIN insert into public.blocked_slots (date, is_full_day) values ('$WED', false);"
check "admin updates working hours" "1" "$AS_ADMIN update public.working_hours set closing_time='18:00' where day_of_week=3 returning 1;"
check "opening must precede closing" "violates check constraint" "$AS_ADMIN update public.working_hours set closing_time='08:00' where day_of_week=3;"
check "new closing time is enforced for guests" "SLOT_UNAVAILABLE" "$(book $H $WED 17:45 +2348091112222)"

echo "--- customer accounts ---"
AMAKA=cccccccc-cccc-cccc-cccc-cccccccccccc
KEMI=dddddddd-dddd-dddd-dddd-dddddddddddd
$PSQL -c "insert into auth.users (id, email, raw_user_meta_data) values
  ('$AMAKA','amaka@studio.test','{\"full_name\":\"Amaka Nwosu\",\"phone\":\"+2348051234567\"}'),
  ('$KEMI','kemi@studio.test','{\"name\":\"Kemi Bakare\",\"phone\":\"not-a-phone\"}');"
AS_AMAKA="set role authenticated; set request.jwt.claim.sub = '$AMAKA';"
AS_KEMI="set role authenticated; set request.jwt.claim.sub = '$KEMI';"
check "sign-up metadata creates a profile" "Amaka Nwosu|+2348051234567" "select full_name, phone from public.customer_profiles where user_id='$AMAKA';"
check "provider name kept, invalid phone dropped" "Kemi Bakare|" "select full_name, coalesce(phone,'') from public.customer_profiles where user_id='$KEMI';"
check "customer reads own profile only" "1" "$AS_AMAKA select count(*) from public.customer_profiles;"
check "customer updates own phone" "+2348059998888" "$AS_KEMI update public.customer_profiles set phone='+2348059998888' where user_id='$KEMI' returning phone;"
check "customer cannot move a profile" "permission denied" "$AS_KEMI update public.customer_profiles set user_id='$AMAKA';"
check "guest cannot read profiles" "permission denied" "set role anon; select count(*) from public.customer_profiles;"
check "signed-in booking is linked to the account" "|pending" "$AS_AMAKA select booking_reference, status from public.create_booking(array['$H']::uuid[],'$WED','11:00','Amaka Nwosu','+2348051234567',null);"
check "linked booking has customer_id" "$AMAKA" "select customer_id from public.appointments where start_time='11:00' and appointment_date='$WED';"
check "every booking belongs to an account" "0" "select count(*) from public.appointments where customer_id is null;"
$PSQL -c "update public.customer_profiles set phone=null where user_id='$KEMI'"
check "booking fills a blank profile phone" "+2348077776666" "$AS_KEMI select 1 from public.create_booking(array['$H']::uuid[],'$WED','11:30','Kemi Bakare','+2348077776666',null); select phone from public.customer_profiles where user_id='$KEMI';"
check "customer lists own bookings" "Haircut|300000|$WED|11:00:00|11:30:00|pending" "$AS_AMAKA select service_name, price_kobo, appointment_date, start_time, end_time, status from public.list_my_bookings();"
check "customer does not see others' bookings" "1" "$AS_KEMI select count(*) from public.list_my_bookings();"
check "guest cannot list bookings" "permission denied" "set role anon; select * from public.list_my_bookings();"
AREF=$($PSQL -c "select booking_reference from public.appointments where customer_id='$AMAKA'")
AID=$($PSQL -c "select id from public.appointments where customer_id='$AMAKA'")
check "a signed-in booking notifies the customer" "booked|Haircut|f" "$AS_AMAKA select kind, service_name, read_at is not null from public.list_my_notifications();"
check "the salon confirming notifies the customer" "confirmed" "$AS_ADMIN update public.appointments set status='confirmed' where id='$AID'; $AS_AMAKA select string_agg(kind, ',' order by created_at) from public.list_my_notifications();"
check "customers only see their own notifications" "0" "$AS_KEMI select count(*) from public.list_my_notifications() where booking_reference='$AREF';"
check "guests cannot list notifications" "permission denied" "set role anon; select * from public.list_my_notifications();"
check "the notifications table is not directly readable" "permission denied" "$AS_AMAKA select count(*) from public.customer_notifications;"
check "marking read clears unread" "0" "$AS_AMAKA select public.mark_my_notifications_read(); select count(*) from public.list_my_notifications() where read_at is null;"
check "another customer cannot cancel it" "NOT_FOUND" "$AS_KEMI select * from public.cancel_my_booking('$AREF');"
check "owner cancels own booking" "|cancelled" "$AS_AMAKA select booking_reference, status from public.cancel_my_booking(lower('$AREF'));"
check "owner cannot cancel twice" "NOT_CANCELLABLE" "$AS_AMAKA select * from public.cancel_my_booking('$AREF');"
check "cancelling your own booking sends no notification" "booked,confirmed" "$AS_AMAKA select string_agg(kind, ',' order by created_at) from public.list_my_notifications();"
check "customer account is not an admin" "0" "$AS_AMAKA select count(*) from public.appointments;"
check "customer cannot change services" "row-level security" "$AS_AMAKA insert into public.services (name, price_kobo, duration_minutes) values ('X',100,30);"

echo "--- several services in one booking ---"
THU=$($PSQL -c "select date '$WED' + 1")
multi() { echo "set role authenticated; set request.jwt.claim.sub = '$BOOKER'; select booking_reference, service_name, price_kobo, start_time, end_time from public.create_booking(array[$1]::uuid[],'$2','$3','Chinedu Okafor','+2348034567890',null);"; }
check "books two services back to back" "|Haircut + Hair braiding|1100000|10:00:00|12:30:00" "$(multi "'$H','$B'" $THU 10:00)"
MREF=$($PSQL -c "select booking_reference from public.appointments where appointment_date='$THU' and start_time='10:00'")
check "keeps the order the customer chose" "|Hair braiding + Haircut|1100000|14:00:00|16:30:00" "$(multi "'$B','$H'" $THU 14:00)"
check "records each service with its price and length" "1|Haircut|300000|30,2|Hair braiding|800000|120" "select string_agg(x.position || '|' || s.name || '|' || x.price_kobo || '|' || x.duration_minutes, ',' order by x.position) from public.appointment_services x join public.services s on s.id = x.service_id join public.appointments a on a.id = x.appointment_id where a.booking_reference='$MREF';"
check "the combined time is held" "SLOT_UNAVAILABLE" "$(multi "'$H'" $THU 12:00)"
check "the next booking can start when they finish" "|Haircut|300000|12:30:00|13:00:00" "$(multi "'$H'" $THU 12:30)"
check "the combined time cannot run past closing" "SLOT_UNAVAILABLE" "$(multi "'$H','$B'" $THU 17:00)"
check "the same service twice is refused" "VALIDATION" "$(multi "'$H','$H'" $THU 17:00)"
check "no services is refused" "VALIDATION" "set role authenticated; set request.jwt.claim.sub = '$BOOKER'; select * from public.create_booking(array[]::uuid[],'$THU','17:00','Chinedu Okafor','+2348034567890',null);"
check "at most four services" "VALIDATION" "$(multi "'$H','$B','$W',gen_random_uuid(),gen_random_uuid()" $THU 17:00)"
check "an inactive service in the list is refused" "NOT_FOUND" "$(multi "'$H','$W'" $THU 17:00)"
check "lookup shows every service and the total" "Haircut + Hair braiding|1100000" "set role anon; select service_name, price_kobo from public.find_booking('$MREF','+2348034567890');"
check "admin reads the booked services" "2" "$AS_ADMIN select count(*) from public.appointment_services x join public.appointments a on a.id = x.appointment_id where a.booking_reference='$MREF';"
check "non-admin cannot read booked services" "0" "$AS_OTHER select count(*) from public.appointment_services;"
check "guests cannot read booked services" "permission denied" "set role anon; select count(*) from public.appointment_services;"
check "one-service bookings are recorded too" "0" "select count(*) from public.appointments a where not exists (select 1 from public.appointment_services x where x.appointment_id = a.id);"
G=44444444-4444-4444-4444-444444444444
$PSQL -c "insert into public.services (id, name, price_kobo, duration_minutes, icon, is_active) values ('$G','Beard grooming',150000,20,'beard',true)"
check "a third service fits after the others" "|Haircut + Beard grooming|450000|16:30:00|17:20:00" "$(multi "'$H','$G'" $THU 16:30)"
check "a service booked second cannot be deleted" "violates foreign key" "$AS_ADMIN delete from public.services where id='$G';"
check "the names helper is not callable directly" "permission denied" "$AS_OTHER select public.booked_service_names(gen_random_uuid());"

echo "--- concurrency: 12 simultaneous bookings for one slot ---"
for i in $(seq 1 12); do
  ($PSQL -c "$(book $B $WED 15:00 +23480300000$(printf %02d $i))" > $RACE_DIR/race.$i 2>&1) &
done
wait
OK=$(grep -l "|pending" $RACE_DIR/race.* | wc -l | tr -d ' '); BUSY=$(grep -l "SLOT_UNAVAILABLE" $RACE_DIR/race.* | wc -l | tr -d ' ')
ROWS=$($PSQL -c "select count(*) from public.appointments where appointment_date='$WED' and start_time='15:00' and status in ('pending','confirmed')")
if [[ "$OK" == 1 && "$BUSY" == 11 && "$ROWS" == 1 ]]; then pass=$((pass+1)); echo "PASS  exactly one of 12 concurrent bookings succeeded"; else fail=$((fail+1)); echo "FAIL  concurrency ok=$OK busy=$BUSY rows=$ROWS"; cat $RACE_DIR/race.*; fi
echo "=== $pass passed, $fail failed ==="
rm -rf "$RACE_DIR"
[[ $fail == 0 ]]
