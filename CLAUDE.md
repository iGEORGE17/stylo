@AGENTS.md

# Stylo (formerly STUDIO)

Single-salon appointment booking app (Expo Router, TypeScript, NativeWind 4, TanStack Query, Zustand, React Hook Form + Zod, Supabase). Customers need an account to book (since 2026-12-28); guests can browse services and look up a booking. One admin role manages the salon.

## Scope

In scope: services, date/time booking (one to four services per booking, back to back), guest lookup and cancellation, customer accounts (email/password, Apple, Google, password reset, saved details, My bookings, in-app booking notifications), admin appointments, status changes, services, working hours, blocked periods. Booking requires sign-in, enforced in the database (`create_booking` refuses guests) as well as in the app.

Out of scope (do not add without asking): multiple salons, branches or stylists, staff management, payments, reviews, favourites, maps, chat, AI, loyalty, referrals, push notifications, analytics or reporting, onboarding.

## Design source of truth

Google Stitch project `14838181630482622717`. Final variants: "Home (Refined)" and "Booking Flow 1–3" replace screens 1–4; "Splash Screen", "User Login" and "User Sign Up" were added on 2026-12-28. Tokens live in `src/constants/design-tokens.js` and feed `tailwind.config.js`; do not add colours, sizes or radii outside them. Use `AppText` (`variant` + `tone`) for all text: put colours in `tone`, not in `className`. Icons are Lucide (stroke 1.75) or the Stitch paths in `src/components/service-icon.tsx`. See `docs/stitch-screen-inventory.md`.

## Conventions

- Screens in `src/app/` stay thin; rules go in `src/features/*`, formatting in `src/lib/*`.
- Screens never call Supabase directly. They use TanStack Query hooks in `src/features/*/queries.ts`, which call `repositories` from `src/data`.
- Zustand is only for the in-progress booking and the auth session; server data lives in TanStack Query.
- Dates are `YYYY-MM-DD` strings and times are minutes since midnight, both in salon time (UTC+1). Use `salonNow()`, never the device clock.
- Money is integer kobo. Phone numbers are stored in E.164 (`+234…`).
- Status changes must go through `canTransition` and match the database trigger.

## Mock-first rule

`EXPO_PUBLIC_DATA_SOURCE` defaults to mock. Any new data operation must be added to the repository interface, the mock implementation and the Supabase implementation together, and the mock must enforce the same rules as the database.

## Verification before calling work done

```bash
npm run typecheck && npm run lint && npm test
```

If you change `supabase/migrations`, also run `supabase/tests/booking-rules.sh` against a disposable local database. Never apply migrations to a remote project without the owner's approval.
