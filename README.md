# Stylo

Appointment booking for a single unisex salon. Customers sign in to book, and can see and cancel their bookings in the app (a booking can also be looked up by reference and phone number); the salon admin signs in to manage bookings, services, opening hours and blocked times.

The UI follows the Google Stitch project "STUDIO Salon Booking App" (`14838181630482622717`). See [docs/stitch-screen-inventory.md](docs/stitch-screen-inventory.md).

## Stack

Expo SDK 58 · React Native 0.88 · Expo Router · TypeScript · NativeWind 4 (Tailwind 3) · TanStack Query · Zustand · React Hook Form + Zod · Lucide · Supabase (Postgres)

## Getting started

```bash
npm install
npm start          # then press i (iOS simulator) or a (Android emulator), or scan the QR code with Expo Go
npm run ios        # same as above, opening iOS directly
npm run android
```

The app runs in **mock mode** by default: no Supabase project, environment variables or network needed. Mock data lives in memory and resets when the app reloads.

| Mock mode | |
| --- | --- |
| Admin login | `admin@stylolagos.ng` / `stylo-demo` (shown on the login screen in mock mode only) |
| Customer login | `amaka.nwosu@gmail.com` / `stylo-demo`, who has two bookings. Apple and Google sign in as demo accounts in mock mode. |
| Booking lookup | Reference `ST-7KQ4MX`, phone `803 456 7890` |
| Open the admin area | Long-press the Stylo logo on the home screen, or open the `stylo://admin` deep link |

## Scripts

| Command | |
| --- | --- |
| `npm start` | Start the dev server |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint (`expo lint`) |
| `npm test` | Unit tests (slot generation, status rules, validation, formatting) |
| `supabase/tests/booking-rules.sh` | Database tests; see the script header (needs a disposable local Postgres) |

## Supabase

1. Create a Supabase project and run [`supabase/migrations/20261226000000_initial_schema.sql`](supabase/migrations/20261226000000_initial_schema.sql) (SQL editor or `supabase db push`).
2. Create the admin user in **Authentication → Users**, then grant admin access:

   ```sql
   insert into public.admin_profiles (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

3. Copy `.env.example` to `.env.local` and set:

   ```bash
   EXPO_PUBLIC_DATA_SOURCE=supabase
   EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_KEY=<publishable key, sb_publishable_…>
   ```

4. Run the other migrations in order too: [`20261228120000_customer_accounts.sql`](supabase/migrations/20261228120000_customer_accounts.sql) (customer accounts) and [`20261228140000_require_sign_in_to_book.sql`](supabase/migrations/20261228140000_require_sign_in_to_book.sql) (booking requires sign-in).
5. In **Authentication → URL Configuration**, add the redirect URLs `stylo://**` and, for Expo Go, `exp://**`.
6. For Apple and Google sign-in, enable each provider under **Authentication → Sign In / Providers** and enter its credentials: an Apple Services ID and key, and a Google OAuth web client ID and secret. Until then those buttons show an error.
7. Restart the dev server. Settings → Account shows which data source is active.

Only the public key goes in the app. Never put the service-role key in an `EXPO_PUBLIC_` variable. Admin sessions are stored with `expo-secure-store`.

Before going live, add rate limiting in front of the public booking functions (`create_booking`, `find_booking`, `cancel_booking`), for example with an Edge Function or API gateway. The functions themselves do not limit how often one client can call them.

## Project structure

```text
src/
  app/                 Expo Router screens (customer at the root, admin under admin/)
  components/          ui/ shared primitives · booking/ · admin/
  constants/           design tokens (from Stitch), salon details
  data/                repository interfaces · mock/ · supabase/
  features/            per-feature logic: queries, schemas, availability rules, status rules
  lib/                 dates and times, money, phone numbers, references, Supabase client
  stores/              Zustand: in-progress booking, auth session
supabase/
  migrations/          schema, RLS and guest functions
  tests/               database behaviour tests
docs/                  screen inventory, architecture, testing checklist
```

More detail: [docs/architecture.md](docs/architecture.md) · [docs/testing-checklist.md](docs/testing-checklist.md)
# stylo
