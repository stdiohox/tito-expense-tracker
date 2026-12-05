-- Pockitly: a person can change only their own first and last name in profiles, never the email.
-- The email is copied from the sign-in account by triggers (0002), and the admin views
-- (expenses_by_person, budgets_by_person) show it, so it must not be editable from the app's key.
-- The app itself never updates profiles. Run once in Supabase: SQL Editor > New query > paste > Run.

revoke update on public.profiles from authenticated;
grant update (first_name, last_name, updated_at) on public.profiles to authenticated;
