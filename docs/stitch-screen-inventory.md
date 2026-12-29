# Stitch screen inventory

Source: Google Stitch project "STUDIO Salon Booking App" (`projects/14838181630482622717`). It has 20 screens (390 px wide, HTML only; Stitch stores no screenshots for them) and one design system, "STUDIO — Design System".

## Screens

On 2026-12-28 the designs were rebranded from STUDIO to **Stylo** (wordmark STYLO, "STYLO ADMIN", "New to Stylo?", admin email `admin@stylolagos.ng`); layouts and tokens did not change. Booking references keep the `ST-` prefix.

| Stitch screen | Status | Route |
| --- | --- | --- |
| Home (Refined) | **Final** | `/` |
| 1. Home / Services | Superseded by Home (Refined), which adds the "Mon–Sat" badge | — |
| Booking Flow 1: Select Date & Time | **Final** (scrolling date strip, closed days disabled) | `/book/schedule` |
| 2. Select Date & Time | Superseded (fixed 5-day grid) | — |
| Booking Flow 2: Customer Details | **Final** (compact summary) | `/book/details` |
| 3. Customer Details | Superseded | — |
| Booking Flow 3: Booking Successful | **Final** | `/book/success` |
| 4. Booking Successful | Superseded (identical layout) | — |
| 5. Find My Appointment | Final; its status switcher is a prototype control and is not built | `/find-appointment` |
| 6. Admin Login | Final | `/admin/login` |
| Admin Dashboard — Blended | **Final** (added 2026-12-29) | `/admin` (Bookings tab): today at a glance |
| Admin Dashboard, Admin Dashboard — Studio Pulse | Alternatives to the Blended screen; not built | — |
| 7. Appointments Dashboard | Final | `/admin/appointments`: every booking for a day, opened from "View all", "See all" and the status cards on the Bookings tab |
| 8. Appointment Details | Final | `/admin/appointments/[id]` |
| 9. Service Management | Final | `/admin/services` (Services tab) |
| 10. Add / Edit Service | Final | `/admin/services/[id]` (`new` to add) |
| 11. Working Hours | Final | `/admin/hours` (Hours tab) |
| 12. Block Availability | Final | `/admin/blocked` |
| 13. Empty States | Reference for empty and success states | `EmptyState`, `SuccessState` |
| Splash Screen | Final (added 2026-12-28) | Native splash in `app.json` plus `StartupSplash` while the app starts |
| User Login | Final (added 2026-12-28) | `/sign-in`, shown on first launch |
| User Sign Up | Final (added 2026-12-28) | `/sign-up` |

## Design system

- **Colours:** background `#FAF9F6`, surface `#FFFFFF`, primary `#181818`, border `#EAE8E2`, secondary text `#727272`, olive `#8A9478` / success `#687654`, plus tints for confirmed (olive), pending (amber), cancelled (red) and muted.
- **Type:** Manrope 600/700 for display, headlines, titles and prices; Inter 400/500/600 for body, labels and buttons. There are 12 tokens, from `display-lg-mobile` (30/36) to `label-sm` (12/14).
- **Spacing:** 4/8/16/24/32/48, with 24 px page padding.
- **Radius:** 12 px for buttons and inputs, 16 px for cards, full for badges and chips.
- **Shadows:** none; depth comes from 1 px borders.
- **Icons:** Lucide line icons at stroke 1.75. Service icons and the "S" logo mark use the exact Stitch SVG paths in `src/components/service-icon.tsx`.
- **Image:** the salon interior photo, extracted from the Stitch HTML and saved as `assets/images/salon/salon-interior.jpg`, resized to 1200 px wide. The photo shows the word "AURA" on the reception desk; replace it with a real photo of the salon before launch.

## Where the build differs from the designs

These are minimal additions for states or flows the designs do not cover.

| Addition | Why |
| --- | --- |
| Bookings tab extras | The status cards open the list filtered to that status; "Next arrival" opens that appointment. Up next's primary button is Confirm for a pending booking and "Mark completed" for a confirmed one. A "Completed today" section (not in the design) sits above "Cancelled today"; both are hidden when empty. |
| Admin **Settings** tab screen | The tab bar includes Settings, but no screen was designed. It uses the existing card, row and button patterns: salon details, a link to blocked times, account details and log out. |
| Admin entry: a dashboard button on Home (admin accounts only), admins sent to the dashboard after signing in, plus long-press on the logo or `stylo://admin` | There is no visible admin entry in the customer design. |
| Splash artwork as an image | The brand block was rendered from the Stitch HTML to `assets/images/splash/brand.png` (3×) so the native splash and the in-app splash are identical. Expo Go shows the app icon instead of the native splash, so the in-app one is what you see there. |
| Splash shown for at least 0.9 s | Avoids the tagline flashing for a frame when start-up is instant. |
| Login back button only when there is a previous screen | On first launch Login is the first screen, so there is nothing to go back to. |
| "My bookings", "Reset password", "New password" and link-handling screens | Not designed. Built from the existing header, form, result-card and empty-state patterns. |
| Customer tab bar (Home, Bookings, Settings) for signed-in customers | Reuses the admin tab bar from the Stitch admin screens. Guests see Home without it. |
| Home bell (signed in) opens Notifications; the "Find my appointment" link shows only for guests | Signed-in customers have the Bookings tab, so the calendar button became notifications. |
| Customer **Settings** and **Notifications** screens | Not designed. Built from the admin Settings card, row and button patterns and the list-card pattern. |
| "Have an account? Sign in" link on Find my appointment | A way back to sign-in for guests. |
| Previous/next day buttons on the dashboard date heading | The brief asks for upcoming appointments; the design shows only today. |
| "Cancelled" filter chip | All four statuses can be filtered. |
| "Evening" slot group (from 5 PM) | Opening hours run to 7–8 PM; the design only shows Morning and Afternoon. |
| Loading spinner and error card with "Try again" | No loading or error states were designed. |
| Bottom-sheet picker for selects | Replaces the web `<select>` elements in the designs. |
| Booking references `ST-` + 6 random characters (e.g. `ST-7KQ4MX`) | The design shows sequential numbers (`ST-00124`), which the brief rules out. |

Customer accounts and Apple/Google sign-in were added at the owner's request on 2026-12-28. No other excluded features (payments, reviews and so on) appear in the Stitch project.
