# Testing checklist

Status as of 26 December 2026. Results are marked **✓ verified** (with how) or **○ not yet verified**. Nothing here has been run on a physical phone.

## Automated

| Check | Result |
| --- | --- |
| `npm run typecheck` | ✓ no errors |
| `npm run lint` | ✓ no warnings |
| `npm test` (55 tests) | ✓ slot generation, overlap and adjacency, closing time, past times, blocks, closed days, status transitions, guest cancel rules, booking form validation, references, phone, money, time zone |
| `supabase/tests/booking-rules.sh` (43 checks) on local Postgres 15 | ✓ guest bookings and rejections, RLS (guest and non-admin access denied), status trigger, column grants, FK on service delete, and **12 concurrent bookings for one slot → exactly 1 succeeds** |
| `npx expo export --platform android` / `--platform ios` | ✓ production bundles build |
| `npx expo-doctor` | ✓ 20/20 checks |

## Manual (mock mode)

These were driven in the **web build** with headless Chrome at a 390 × 844 viewport. The iOS simulator could not be used: Expo Go for SDK 58 did not finish downloading within the installer's 5-minute limit on this connection.

| # | Check | Result |
| --- | --- | --- |
| 1 | App starts | ✓ web; iOS bundle compiles (not opened in a simulator) |
| 2 | Home renders | ✓ compared with "Home (Refined)" |
| 3 | Services render | ✓ inactive services hidden |
| 4 | Service selection | ✓ |
| 5 | Date selection | ✓ closed days and fully blocked days disabled; defaults to the first day with a free slot |
| 6 | Slots update | ✓ per date, per service duration, after blocking time and after closing a day |
| 7 | Time selection | ✓ booked or blocked times struck through and not selectable |
| 8 | Details validation | ✓ inline errors; loosely typed Nigerian numbers accepted |
| 9 | Booking submission | ✓ creates a pending booking with a random reference |
| 10 | Confirmation screen | ✓ compared with "Booking Flow 3" |
| 11 | Booking lookup | ✓ found, and "No appointment found" |
| 12 | Admin login | ✓ wrong password shows an error; mock login works; signed-out deep links redirect to login |
| 13 | Status updates | ✓ confirm, with dashboard counts refreshing. ○ The cancel confirmation uses `Alert`, which does nothing on web, so admin and guest cancel were **not** exercised in the UI. The rules are covered by unit and database tests. |
| 14 | Service create and edit | ✓ create; deactivate removes the service from the customer list |
| 15 | Working hours | ✓ validation message; closing a day disables it for customers and updates the "Mon–Sat" badge |
| 16 | Blocked slots affect availability | ✓ |
| 17 | Navigation | ✓ web (stack and tabs; logout returns to login) |
| 18 | Android hardware back | ○ needs a device or emulator |
| 19 | Loading states | ○ present (300 ms mock latency) but not captured |
| 20 | Empty and error states | ✓ no slots, not found, no blocked periods. ○ The cancelled-success card (needs cancel) and the network error card were not triggered. |

## Customer accounts (added 28 December 2026)

Checked in the web build in mock mode (headless Chrome, 390 × 844), plus database tests on Postgres 17 with Supabase's default permissions.

| Check | Result |
| --- | --- |
| Splash, Login and Sign Up compared with Stitch | ✓ |
| First launch goes splash → Login; "Continue as guest" goes to Home | ✓ |
| Wrong password shows an inline error; correct login returns to Home | ✓ |
| Sign-up validation, account creation, empty "My bookings" | ✓ |
| My bookings: upcoming and past split; new booking appears after booking | ✓ |
| Several services in one booking: Home selection with count, length and total; Pick a time lists each service with the total; times fit the combined length; details, receipt and admin list show "Haircut + Beard grooming" | ✓ |
| Database: several services back to back, order kept, each service recorded with its price, combined time held and checked against closing, duplicates, empty, more than four and inactive services refused, existing bookings backfilled (88 checks in total) | ✓ |
| Signed-in customer tabs (Home, Bookings, Settings); guests see Home without a tab bar | ✓ |
| Home bell shows an unread dot; Notifications lists updates and clears the dot | ✓ |
| Settings shows account and salon details; Log out returns to the guest Home | ✓ |
| Admin Bookings tab (Stitch "Admin Dashboard — Blended"): open/closed pill and hours, today's counts, next arrival, action pills, Up next Confirm → Mark completed (moves to Completed today), lineup, View all and status cards open the filtered list | ✓ |
| Admin signing in on the customer Login, or opening the app already signed in, lands on the admin tabs; admin Log out returns to the customer side | ✓ |
| Booking details prefilled from the account (name, phone) | ✓ |
| Apple sign-in (mock demo account) | ✓ The real Apple and Google flows are ○ untested; they need provider credentials in Supabase. |
| Customer account opening admin gets the admin login; the customer's details are refused there; the admin still gets in | ✓ |
| Database: profiles from sign-up metadata, bookings linked to accounts, own-bookings-only listing and cancel, guest and non-admin denials (61 checks) | ✓ |
| Database: notification trigger (booked, confirmed, completed, cancelled; none for self-cancel), own-notifications-only listing and mark read (70 checks in total) | ✓ |
| Password reset email and the new-password screen | ○ Needs a real Supabase project and email |
| Email confirmation link | ○ Same |
| "Continue as guest" remembered across launches | ○ Uses SecureStore, which web does not have; check on a device |

## Not verified

- Running on iOS or Android devices or simulators: safe areas, keyboard avoidance, native `Alert` dialogs, the hardware back button, Call/WhatsApp links, and fonts on Android.
- The Supabase repositories (`src/data/supabase`) against a real Supabase project, through PostgREST and Auth. The SQL was tested directly on plain Postgres 15 with a stand-in `auth` schema.
- SecureStore session persistence across app restarts.

## To check on a device

1. `npm start`, then open in Expo Go on iOS and Android.
2. Book: Home → service → date → time → details → confirm. Check the keyboard never covers the focused field or the button.
3. On the success screen, press Android back or swipe back on iOS. It should return to Home, not the form.
4. Find booking `ST-7KQ4MX` / `803 456 7890` → Cancel. Check the native dialog, the success card and that the status becomes "Cancelled".
5. Long-press the logo → log in → open a pending appointment → Confirm → Mark as completed. Then try Call and WhatsApp.
6. Compare each screen with its Stitch screen side by side (see `docs/stitch-screen-inventory.md`).
