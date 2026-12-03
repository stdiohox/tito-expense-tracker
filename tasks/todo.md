# Build plan: Tito Expense Tracker

Source of truth for scope: `proposals/tito-expense-app/PLAN.md` in the Koret Tech repo
(Track B: own Supabase backend, decided 2026-11-09). This file tracks the build.

## Phase 1: screens on sample data (for Mr Tito's approval)

- [x] Scaffold Expo SDK 58 app (TypeScript, Expo Router), npm
- [x] Theme: light + dark tokens, type scale, spacing, icons (Tabler), fonts (Outfit; palette navy #141033, royal #2631AD, electric #2F5BE7, icy #CBE9FD, mint #2AFFCC, per DESIGN.md)
- [x] Domain: money in kobo/cents integers, per-expense currency, local-time months (fixes web bugs B1–B3)
- [x] Data: repository interface + in-memory store that starts empty and signed out; demo/sample data removed (SQLite + outbox in phase 2)
- [x] Screens:
  - [x] Home: month total, pace line vs last month, spending by category
  - [x] Add / edit expense (sheet)
  - [x] Category detail: total, budget, expenses
  - [x] All expenses: grouped by day, search, delete with undo
  - [x] Reports: month by category, share as PDF (UI only in phase 1)
  - [x] Settings: currency, reminder, export, sign out, delete account
  - [x] Welcome, sign up, sign in, reset password (UI only)
- [x] Verify: typecheck, lint, expo-doctor, date + contrast checks, web build at 390×844 light + dark, add/delete/undo flow
- [ ] Verify on real phones with Expo Go (needs Samuel / Mr Tito; no simulator on this Mac)
- [x] Reviews: typescript-reviewer, react-reviewer, a11y-architect, impeccable finish review (fix batch applied 2026-11-10)

## Phase 2: real data
- [ ] expo-sqlite store + outbox, Supabase schema + RLS, auth, sync, account deletion
- [ ] Store API becomes async (mutators return promises; toast/navigate after the write; `ready`/`error` state gates screens)
- [ ] Soft deletes with tombstones; Undo restores with a newer `updatedAt` so sync can't revert it
- [ ] Aggregates (month totals, by category, by day) in SQL with an index on `day`, not in JS over all rows
- [ ] Parse DB/CSV rows through validating `toDayKey`/`toMonthKey` constructors (branded types)
- [x] Delete account deletes on the server first (delete_my_account, supabase/migrations/0003), wipes the phone only after a yes, says why on failure; sign-in/up have real error states
- [x] Supabase schema + RLS, push/pull functions (supabase/migrations/0001), real sign-up/sign-in/reset/sign-out
- [x] Confirmation email link opens the app (titoexpenses://auth-callback), not the website
- [x] Sync: outbox push, pull by revision, conflicts, account switching (data/sync.ts); rows linked to profiles, readable dashboard views (migration 0002)
- [x] Password reset link opens the app, with a "Set a new password" screen

## Before launch (accounts and email)
- [ ] Privacy Policy and Terms (src/domain/legal.ts, docs/legal/*.md, updated for Invest on 3 Dec): send docs/legal/ to the reviewer (README.md lists the blanks and the questions: age, SEC/investment wording, the coach, EODHD licence, NDPC duties), put their final text in the app, and host the privacy policy at a public URL for the store listings
- [ ] Run supabase/migrations/0005_remove_insights.sql once in Supabase (AI insights were dropped)
- [ ] A confirmation or reset link tapped on a computer, or a phone without TET, can't open the app: say so in the email text ("Open this email on the phone where TET is installed") in Supabase > Authentication > Emails > Templates
- [ ] Own email sender in Supabase (Authentication > Emails > SMTP Settings: e.g. Resend, Postmark, Brevo or the Tito Finance provider), so emails arrive in seconds from our address with no hourly cap
- [x] Nothing points at the old web app: Supabase Site URL is the app (titoexpenses://auth-callback), so any fallback opens TET
- [ ] In the EAS test build, check the app lock with real Face ID (Expo Go on iPhone can only use the passcode)
- [ ] Before the store release: an EAS test build (TestFlight / Play internal testing) on a real phone, and run sign-up → email confirmation → password reset → delete account once with the titoexpenses:// links (Expo Go can't open them)
- [ ] Invest: run supabase/migrations/0006_invest.sql; deploy the `market-refresh` Edge Function with secrets EODHD_API_KEY and CRON_SECRET; schedule it daily (Supabase Integrations > Cron, ~22:30 UTC, header x-cron-secret) and run it once by hand
- [ ] Invest: after Oreolorun signs up, add him to app_admins (the insert is at the end of 0006_invest.sql)
- [ ] Invest: set Oreolorun's Finance Coach website (COACH_WEBSITE in src/data/market.ts)
- [ ] Invest: confirm with EODHD that showing its prices in a public app is allowed on our plan (the free plan is for personal use); upgrade or switch provider before launch if not
- Note: testing the email link in Expo Go needs `npx expo start --tunnel` (Supabase refuses links to raw IP addresses); the store app's titoexpenses:// link already passes

## Check on real devices (no simulator on this Mac)
- [ ] iOS: Home header runs under the status bar; tab content insets; toast clears the dock
- [ ] Android: keyboard does not cover Save in the form sheets (edge-to-edge); dock sits above the nav bar
- [ ] VoiceOver / TalkBack: radios, adjustable date, error announcements, Undo reachable
- [ ] Large text (200%): rows, category grid, totals, dock labels
- [ ] Finance dock: floats 16px above the safe area at 88% width; raised + opens Add expense from every tab; steps aside with the keyboard; labels readable over scrolling content in light and dark; nothing hides behind it at the bottom of each tab
- [ ] Glass cards: frost, edge and top highlight look the same on iOS, Android and web; white, soft and mint text readable across the whole gradient

## Later phases
See PLAN.md §11 (notifications, PDF, store prep, launch).

## Decisions taken in this repo
- Charts are drawn with react-native-svg, not Victory Native/Skia: two simple charts, and Skia
  needs extra WebAssembly setup for the web build.
- JetBrains Mono from the web tracker is dropped; amounts use Outfit's tabular figures (`tnum`).
