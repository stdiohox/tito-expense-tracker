-- TET (Tito Finance Expense Tracker): accounts and sync, Phase 2B.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this file > Run.
-- Safe to run on a fresh project. Do not edit after it has run; add a new file instead.
--
-- Mirrors the phone's SQLite tables (src/db/migrations.ts): times are epoch milliseconds, money is
-- integer minor units, `day` is the local calendar day. Every row is owned by one account and
-- Row Level Security keeps each account to its own rows. `revision` comes from one server sequence
-- (the server owns ordering, so a phone with a wrong clock can't skip or overwrite rows).

-- ---------------------------------------------------------------------------------------------
-- Server ordering
-- ---------------------------------------------------------------------------------------------

create sequence if not exists public.sync_revision;

-- Every insert and update gets the next revision; pulls ask for revision > cursor.
create or replace function public.stamp_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := nextval('public.sync_revision');
  new.server_updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Profiles: one per account, created from the sign-up form's first and last name.
-- ---------------------------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  first_name  text not null default '' check (char_length(first_name) <= 60),
  last_name   text not null default '' check (char_length(last_name) <= 60),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'first_name', ''), 60),
    left(coalesce(new.raw_user_meta_data ->> 'last_name', ''), 60)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------------------------
-- Synced tables
-- ---------------------------------------------------------------------------------------------

create table public.expenses (
  user_id           uuid not null default auth.uid() references auth.users on delete cascade,
  id                text not null check (char_length(id) between 1 and 64),
  amount            bigint not null check (amount > 0 and amount < 100000000000000),
  currency          text not null check (currency ~ '^[A-Z]{3}$'),
  category_id       text not null check (char_length(category_id) between 1 and 64),
  day               date not null,
  note              text not null default '' check (char_length(note) <= 120),
  version           integer not null default 1 check (version >= 1),
  created_at        bigint not null,
  updated_at        bigint not null,
  deleted_at        bigint,
  revision          bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index expenses_user_revision on public.expenses (user_id, revision);
create index expenses_user_day on public.expenses (user_id, day) where deleted_at is null;

create table public.categories (
  user_id           uuid not null default auth.uid() references auth.users on delete cascade,
  id                text not null check (char_length(id) between 1 and 64),
  name              text not null check (char_length(name) between 1 and 40),
  icon              text not null check (char_length(icon) between 1 and 32),
  budget            bigint check (budget is null or (budget > 0 and budget < 100000000000000)),
  budget_currency   text check (budget_currency is null or budget_currency ~ '^[A-Z]{3}$'),
  built_in          boolean not null default false,
  hidden            boolean not null default false,
  position          integer not null default 0,
  version           integer not null default 1 check (version >= 1),
  created_at        bigint not null,
  updated_at        bigint not null,
  deleted_at        bigint,
  revision          bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index categories_user_revision on public.categories (user_id, revision);

-- One row per setting (id is the setting's name); the value is the app's JSON.
create table public.settings (
  user_id           uuid not null default auth.uid() references auth.users on delete cascade,
  id                text not null check (char_length(id) between 1 and 64),
  value             jsonb not null,
  version           integer not null default 1 check (version >= 1),
  created_at        bigint not null,
  updated_at        bigint not null,
  deleted_at        bigint,
  revision          bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index settings_user_revision on public.settings (user_id, revision);

create trigger expenses_revision before insert or update on public.expenses
  for each row execute function public.stamp_revision();
create trigger categories_revision before insert or update on public.categories
  for each row execute function public.stamp_revision();
create trigger settings_revision before insert or update on public.settings
  for each row execute function public.stamp_revision();

-- ---------------------------------------------------------------------------------------------
-- Row Level Security: each account sees and changes only its own rows.
-- ---------------------------------------------------------------------------------------------

alter table public.profiles   enable row level security;
alter table public.expenses   enable row level security;
alter table public.categories enable row level security;
alter table public.settings   enable row level security;

create policy "own profile: read"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own expenses"   on public.expenses   for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own categories" on public.categories for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own settings"   on public.settings   for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Signed-out callers get nothing; signed-in callers get the table rights RLS then narrows.
revoke all on public.profiles, public.expenses, public.categories, public.settings from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.expenses, public.categories, public.settings to authenticated;
grant usage, select on sequence public.sync_revision to authenticated;

-- ---------------------------------------------------------------------------------------------
-- push_changes: the phone sends its outbox here, at most 200 changes and 256 KB per call.
--
-- Each change: { "entity": "expense" | "category" | "setting", "id": "...", "row": { ...columns } }.
-- A change applies when the row is new or its `version` is higher than the server's; an equal or
-- lower version is a retry or out of date and is skipped (idempotent). A delete is a row with
-- deleted_at set; an Undo is a later version with deleted_at cleared. The server answers with the
-- ids it skipped, and the phone then takes the server's copy on its next pull.
-- Runs as the caller, so RLS applies to every write.
-- ---------------------------------------------------------------------------------------------

create or replace function public.push_changes(changes jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid     uuid := auth.uid();
  change  jsonb;
  r       jsonb;
  ent     text;
  rid     text;
  current integer;
  applied integer := 0;
  skipped jsonb := '[]'::jsonb;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if jsonb_typeof(changes) <> 'array' then
    raise exception 'changes must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(changes) > 200 then
    raise exception 'too many changes in one call (max 200)' using errcode = '54000';
  end if;
  if octet_length(changes::text) > 262144 then
    raise exception 'payload too large (max 256 KB)' using errcode = '54000';
  end if;

  for change in select * from jsonb_array_elements(changes) loop
    ent := change ->> 'entity';
    rid := change ->> 'id';
    r   := change -> 'row';
    if rid is null or r is null then
      raise exception 'each change needs an id and a row' using errcode = '22023';
    end if;

    if ent = 'expense' then
      select version into current from public.expenses where user_id = uid and id = rid for update;
      if current is null then
        insert into public.expenses (user_id, id, amount, currency, category_id, day, note, version, created_at, updated_at, deleted_at)
        values (uid, rid, (r->>'amount')::bigint, r->>'currency', r->>'category_id', (r->>'day')::date, coalesce(r->>'note', ''),
                (r->>'version')::integer, (r->>'created_at')::bigint, (r->>'updated_at')::bigint, (r->>'deleted_at')::bigint);
        applied := applied + 1;
      elsif (r->>'version')::integer > current then
        update public.expenses set amount = (r->>'amount')::bigint, currency = r->>'currency', category_id = r->>'category_id',
               day = (r->>'day')::date, note = coalesce(r->>'note', ''), version = (r->>'version')::integer,
               updated_at = (r->>'updated_at')::bigint, deleted_at = (r->>'deleted_at')::bigint
         where user_id = uid and id = rid;
        applied := applied + 1;
      else
        skipped := skipped || jsonb_build_object('entity', ent, 'id', rid);
      end if;

    elsif ent = 'category' then
      select version into current from public.categories where user_id = uid and id = rid for update;
      if current is null then
        insert into public.categories (user_id, id, name, icon, budget, budget_currency, built_in, hidden, position, version, created_at, updated_at, deleted_at)
        values (uid, rid, r->>'name', r->>'icon', (r->>'budget')::bigint, r->>'budget_currency', coalesce((r->>'built_in')::boolean, false),
                coalesce((r->>'hidden')::boolean, false), coalesce((r->>'position')::integer, 0), (r->>'version')::integer,
                (r->>'created_at')::bigint, (r->>'updated_at')::bigint, (r->>'deleted_at')::bigint);
        applied := applied + 1;
      elsif (r->>'version')::integer > current then
        update public.categories set name = r->>'name', icon = r->>'icon', budget = (r->>'budget')::bigint, budget_currency = r->>'budget_currency',
               built_in = coalesce((r->>'built_in')::boolean, false), hidden = coalesce((r->>'hidden')::boolean, false),
               position = coalesce((r->>'position')::integer, 0), version = (r->>'version')::integer,
               updated_at = (r->>'updated_at')::bigint, deleted_at = (r->>'deleted_at')::bigint
         where user_id = uid and id = rid;
        applied := applied + 1;
      else
        skipped := skipped || jsonb_build_object('entity', ent, 'id', rid);
      end if;

    elsif ent = 'setting' then
      select version into current from public.settings where user_id = uid and id = rid for update;
      if current is null then
        insert into public.settings (user_id, id, value, version, created_at, updated_at, deleted_at)
        values (uid, rid, r->'value', (r->>'version')::integer, (r->>'created_at')::bigint, (r->>'updated_at')::bigint, (r->>'deleted_at')::bigint);
        applied := applied + 1;
      elsif (r->>'version')::integer > current then
        update public.settings set value = r->'value', version = (r->>'version')::integer,
               updated_at = (r->>'updated_at')::bigint, deleted_at = (r->>'deleted_at')::bigint
         where user_id = uid and id = rid;
        applied := applied + 1;
      else
        skipped := skipped || jsonb_build_object('entity', ent, 'id', rid);
      end if;

    else
      raise exception 'unknown entity %', ent using errcode = '22023';
    end if;
  end loop;

  return jsonb_build_object('applied', applied, 'skipped', skipped);
end;
$$;

revoke all on function public.push_changes(jsonb) from public, anon;
grant execute on function public.push_changes(jsonb) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- pull_changes: what this account changed after `since` (a revision), as ONE stream across the
-- three tables in revision order, at most `page_size` (max 500) rows, tombstones included. The phone
-- stores the last revision it applied and asks again until a page comes back short. One ordered
-- stream means the cursor can never jump past a row it hasn't seen.
-- ---------------------------------------------------------------------------------------------

create or replace function public.pull_changes(since bigint, page_size integer default 500)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'rows', coalesce(jsonb_agg(jsonb_build_object('entity', x.entity, 'row', x.r) order by x.revision), '[]'::jsonb)
  )
  from (
    select * from (
      select 'expense' as entity, e.revision, to_jsonb(e) as r from public.expenses e
       where e.user_id = (select auth.uid()) and e.revision > since
      union all
      select 'category', c.revision, to_jsonb(c) from public.categories c
       where c.user_id = (select auth.uid()) and c.revision > since
      union all
      select 'setting', s.revision, to_jsonb(s) from public.settings s
       where s.user_id = (select auth.uid()) and s.revision > since
    ) u
    order by u.revision
    limit least(greatest(page_size, 1), 500)
  ) x;
$$;

revoke all on function public.pull_changes(bigint, integer) from public, anon;
grant execute on function public.pull_changes(bigint, integer) to authenticated;
