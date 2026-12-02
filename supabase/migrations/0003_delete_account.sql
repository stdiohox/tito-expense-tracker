-- TET: in-app account deletion (Apple guideline 5.1.1(v) and Google Play require it).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this file > Run. Run 0001 and 0002 first.
--
-- delete_my_account() deletes the signed-in account and nothing else: its auth.users row, and with
-- it (on delete cascade) its profile, expenses, categories and settings. It runs with the owner's
-- rights only to reach auth.users; it always uses auth.uid(), so no one can delete anyone else.
-- The app wipes the phone only after this succeeds.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
