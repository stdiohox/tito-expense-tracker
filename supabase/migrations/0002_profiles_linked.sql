-- TET: link every expense, category and setting to its owner's profile, and add readable views.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this file > Run. Run 0001 first.
--
-- 1. profiles gets the account's email (filled from auth.users, kept in step when it changes).
-- 2. expenses, categories and settings get a foreign key from user_id to profiles(id), so the
--    Table Editor links each row to its person.
-- 3. Two views for the dashboard: expenses_by_person and budgets_by_person. They run with the
--    caller's rights (security_invoker), so in the app each account still sees only its own rows.
-- Names and emails are NOT copied into every row: they live once, in profiles.

-- ---------------------------------------------------------------------------------------------
-- 1. The email on the profile
-- ---------------------------------------------------------------------------------------------

alter table public.profiles add column if not exists email text not null default '';

-- Every existing account has a profile, with its email.
insert into public.profiles (id, first_name, last_name, email)
select u.id,
       left(coalesce(u.raw_user_meta_data ->> 'first_name', ''), 60),
       left(coalesce(u.raw_user_meta_data ->> 'last_name', ''), 60),
       coalesce(u.email, '')
  from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id);

update public.profiles p
   set email = coalesce(u.email, '')
  from auth.users u
 where u.id = p.id and p.email is distinct from coalesce(u.email, '');

-- New accounts: the sign-up trigger now copies the email too.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name, email)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'first_name', ''), 60),
    left(coalesce(new.raw_user_meta_data ->> 'last_name', ''), 60),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- A changed email (confirmed in Supabase Auth) follows onto the profile.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, ''), updated_at = now() where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------------------------
-- 2. Each row links to its person
-- ---------------------------------------------------------------------------------------------

alter table public.expenses
  add constraint expenses_user_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade;
alter table public.categories
  add constraint categories_user_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade;
alter table public.settings
  add constraint settings_user_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade;

-- ---------------------------------------------------------------------------------------------
-- 3. Views that are easy to read in the dashboard
-- ---------------------------------------------------------------------------------------------

-- Every live expense with its person. Amounts are in minor units (kobo, cents), as stored.
create or replace view public.expenses_by_person
with (security_invoker = on) as
select p.first_name,
       p.last_name,
       p.email,
       e.day,
       e.amount,
       e.currency,
       e.category_id,
       c.name as category,
       e.note,
       e.user_id,
       e.id
  from public.expenses e
  join public.profiles p on p.id = e.user_id
  left join public.categories c on c.user_id = e.user_id and c.id = e.category_id
 where e.deleted_at is null;

-- Every budget with its person: a category with a monthly budget, in its own currency.
create or replace view public.budgets_by_person
with (security_invoker = on) as
select p.first_name,
       p.last_name,
       p.email,
       c.name as category,
       c.budget,
       c.budget_currency,
       c.user_id,
       c.id as category_id
  from public.categories c
  join public.profiles p on p.id = c.user_id
 where c.budget is not null and c.deleted_at is null;

revoke all on public.expenses_by_person, public.budgets_by_person from anon;
grant select on public.expenses_by_person, public.budgets_by_person to authenticated;
