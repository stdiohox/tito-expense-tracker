-- TET: a daily limit on AI spending insights, so the AI bill stays predictable.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this file > Run. Run 0001-0003 first.
--
-- The insights Edge Function calls claim_insight() before asking Claude; it counts one use for
-- today and says no once the account has used its daily allowance. Each account sees only its own
-- count; nobody can raise their own limit (the function is the only way to write).

create table public.insight_usage (
  user_id uuid not null references auth.users on delete cascade,
  day     date not null,
  uses    integer not null default 0 check (uses >= 0),
  primary key (user_id, day)
);

alter table public.insight_usage enable row level security;
create policy "own insight usage: read" on public.insight_usage for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.insight_usage from anon;
grant select on public.insight_usage to authenticated;

-- Counts one insight for today if the account is under `max_per_day`. True when allowed.
create or replace function public.claim_insight(max_per_day integer default 5)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  claimed integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  insert into public.insight_usage as u (user_id, day, uses)
  values (uid, (now() at time zone 'Africa/Lagos')::date, 1)
  on conflict (user_id, day) do update set uses = u.uses + 1
    where u.uses < least(greatest(max_per_day, 1), 20)
  returning uses into claimed;
  return claimed is not null;
end;
$$;

revoke all on function public.claim_insight(integer) from public, anon;
grant execute on function public.claim_insight(integer) to authenticated;
