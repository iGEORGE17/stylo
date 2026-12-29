# Architecture

## Layers

```text
Screens (src/app)  →  query hooks (src/features/*/queries.ts)  →  repositories (src/data)  →  mock | Supabase
        ↓
UI components (src/components)        Rules: src/features/availability/slots.ts, appointments/status.ts
        ↓                             Formatting: src/lib/*
Zustand (src/stores): in-progress booking and auth session only
```

- `src/data/repositories.ts` defines `ServiceRepository`, `BookingRepository` (guest operations), `AvailabilityRepository`, `AppointmentRepository` (admin) and `AuthRepository`.
- `src/data/index.ts` chooses the implementation once at start-up. It uses Supabase only when `EXPO_PUBLIC_DATA_SOURCE=supabase` and credentials are present; otherwise it uses mock data.
- Repositories throw `AppError`, which carries a code and a user-safe message. Screens show `getErrorMessage(error)`.

## Navigation

| Route | Screen |
| --- | --- |
| `/` (customer tabs: Home, Bookings, Settings) | Home: services list. Signed-in customers get a tab bar with `/my-bookings` and `/settings` (account details, Log out); guests see Home alone. Not available to the admin: the root layout guards the customer side with `!isAdmin` and redirects to `/admin`. |
| `/book/schedule` → `/book/details` → `/book/success` | Booking steps. Success replaces the stack, so back goes home. |
| `/find-appointment` | Guest lookup and cancellation |
| `/sign-in`, `/sign-up` | Customer login and sign-up. Only reachable while signed out; shown on first launch until the customer signs in or picks "Continue as guest" (remembered on the device). |
| `/forgot-password`, `/reset-password`, `/auth/callback` | Password reset request, the new-password screen opened from the email link, and where confirmation and OAuth links land |
| `/my-bookings`, `/settings` | Customer tabs, only present while signed in (`Tabs.Protected`) |
| `/notifications` | In-app updates about the customer's bookings (the bell on Home). Only reachable while signed in. Opening it marks everything read. |
| `/admin/login` | Reachable unless the session is an admin; customer accounts are refused (`Stack.Protected`) |
| `/admin` (tabs: Bookings, Services, Hours, Settings) | The admin's app: an admin who signs in anywhere, or opens the app signed in, lands here. Others get the admin login. Logging out returns to the customer side. |
| `/admin/appointments` | All bookings for a day; `?date=YYYY-MM-DD&filter=<status>` |
| `/admin/appointments/[id]`, `/admin/services/[id]`, `/admin/blocked` | Admin detail screens |

The route guard is a convenience. Authorisation is enforced by row-level security and `is_admin()` in the database, and by `requireAdmin()` in the mock.

## Accounts

A booking holds one to four services (`MAX_SERVICES_PER_BOOKING`), done back to back from the chosen start time: one appointment and reference, with the combined length and the total price. Home's service cards toggle the selection; slots are generated for the combined length.

Booking requires a signed-in account. The `book/*` routes are behind `Stack.Protected`, Home sends signed-out customers to Login and resumes the booking afterwards (`resumeAfterSignIn` in the booking store), and `create_booking` refuses guests in the database (no `execute` for `anon`, plus a `NOT_SIGNED_IN` check).

Every signed-in user is a customer; `is_admin()` decides who is also the admin. The session in `useAuthStore` carries `isAdmin` and the customer profile, both read from the database. The admin route guard checks `isAdmin`, and the database enforces it independently.

- **Email sign-up** sends name and phone as metadata. The `create_customer_profile` trigger copies them into `customer_profiles`, dropping invalid values so a sign-up never fails.
- **Apple and Google** use Supabase's browser OAuth flow (`signInWithOAuth`, then `WebBrowser.openAuthSessionAsync`, then a session from the redirect URL). The same code runs on iOS and Android with no extra native modules.
- **Password reset** emails a link to `reset-password`. The screen exchanges the link for a session, then calls `updateUser`.
- **Redirect URLs** come from `Linking.createURL`: `stylo://…` in builds, `exp://…/--/…` in Expo Go.
- **Signed-in bookings** store `customer_id`, and fill any blank profile name or phone. `list_my_bookings` and `cancel_my_booking` only touch the caller's own rows.

## Booking state

`useBookingStore` holds the service ID, date, start time and the details the customer has typed, so going back keeps their input. Changing the service clears the date and time; changing the date clears the time. A successful booking clears the draft and keeps only the receipt for the success screen. A ref guard stops a double tap from submitting twice.

## Availability

`generateTimeSlots` offers start times every 30 minutes within opening hours. It drops times in the past and times whose service would run past closing. Times that overlap a booking or blocked period are returned as unavailable and shown struck through. Intervals are half-open, so 10:00–10:30 and 10:30–11:00 do not clash.

The device only displays availability. On submit, the backend checks the slot again:

- **Mock:** `checkSlot` runs again inside `createBooking`.
- **Supabase:** `create_booking` checks hours, blocks and existing bookings. It takes a per-day advisory lock, and an exclusion constraint on `tsrange(date + start, date + end)` for pending and confirmed rows rejects any overlap. A clash returns `SLOT_UNAVAILABLE`. The app then clears the selected time, refreshes availability and asks the customer to pick another time.

All dates and times are in salon time (Africa/Lagos, UTC+1 with no daylight saving), independent of the device's time zone.

## Database (Supabase)

`supabase/migrations/20261226000000_initial_schema.sql` creates these tables:

| Table | Notes |
| --- | --- |
| `services` | Price stored as `price_kobo` (integer); `icon` is one of six names |
| `appointments` | `booking_reference` is unique and random. The total price is captured at booking time. Status has a check constraint, a transition trigger, and the no-overlap exclusion constraint. `service_id` is the first service. |
| `appointment_services` | Added by `20261229120000_multi_service_bookings.sql`: each booked service with its position, price and length at booking time. Admins can read it; customers see the names through the booking functions (`booked_service_names()`). `create_booking` takes `p_service_ids uuid[]`. |
| `working_hours` | One row per weekday; opening must be before closing |
| `blocked_slots` | Full day, or a start and end time |
| `admin_profiles` | Links `auth.users` to admin rights |
| `customer_notifications` | Added by `20261229100000_customer_notifications.sql`. A trigger on `appointments` writes one row when an account's booking is made, confirmed, completed or cancelled (not when the customer cancels it themselves). No direct table access: customers use `list_my_notifications()` and `mark_my_notifications_read()`. In-app only; there are no push notifications. |

| Who | Can do |
| --- | --- |
| Guest (`anon`) | Read active services and working hours. Call `get_busy_periods` (times only, at most 62 days), `create_booking`, `find_booking` and `cancel_booking`. Lookup and cancellation need both the reference and the phone number. |
| Signed-in non-admin | Nothing beyond what guests can do |
| Admin | Read appointments and update `status` only (column grant; transitions enforced by trigger). Manage services, hours and blocks. A service with bookings cannot be deleted; deactivate it instead. |

Not implemented: rate limiting on the public functions. Add it at a trusted layer before launch.

## Security notes

- Only the public (publishable or anon) key is bundled. The service-role key never belongs in the app.
- Admin sessions are stored in `expo-secure-store`, split into chunks because SecureStore holds about 2 KB per key.
- The admin role is read from the database (`is_admin()`), never from client state.
- No customer data is logged.
