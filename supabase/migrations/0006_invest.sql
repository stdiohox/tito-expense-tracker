-- TET: the Invest tab. Stocks followed (Nigeria and US), their daily price history, Oreolorun's
-- watchlist, and who may edit it. Run once in Supabase: SQL Editor > New query > paste > Run.
--
-- Prices come from EODHD through the market-refresh Edge Function (free plan: about 15 stocks,
-- refreshed once a day). Everyone signed in can read; only the function (service role) writes
-- prices, and only accounts in app_admins write the watchlist.

create table public.market_stocks (
  symbol      text primary key check (symbol ~ '^[A-Z0-9.\-]{1,20}$'),   -- EODHD code, e.g. AAPL.US, MTNN.XNSA
  market      text not null check (market in ('NG', 'US')),
  name        text not null check (char_length(name) <= 80),
  currency    text not null check (currency ~ '^[A-Z]{3}$'),
  close       numeric,
  prev_close  numeric,
  change_pct  numeric,
  volume      bigint,
  high_52w    numeric,
  low_52w     numeric,
  as_of       date,
  updated_at  timestamptz not null default now()
);

create table public.market_history (
  symbol text not null references public.market_stocks on delete cascade,
  day    date not null,
  close  numeric not null,
  primary key (symbol, day)
);

create table public.app_admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.watchlist (
  id         uuid primary key default gen_random_uuid(),
  symbol     text not null references public.market_stocks on delete cascade,
  note       text not null default '' check (char_length(note) <= 280),
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (symbol)
);

alter table public.market_stocks  enable row level security;
alter table public.market_history enable row level security;
alter table public.app_admins     enable row level security;
alter table public.watchlist      enable row level security;

create policy "read stocks"   on public.market_stocks  for select to authenticated using (true);
create policy "read history"  on public.market_history for select to authenticated using (true);
create policy "see own admin" on public.app_admins     for select to authenticated using (user_id = (select auth.uid()));
create policy "read watchlist" on public.watchlist     for select to authenticated using (true);
create policy "admins edit watchlist" on public.watchlist for all to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

revoke all on public.market_stocks, public.market_history, public.app_admins, public.watchlist from anon;
grant select on public.market_stocks, public.market_history, public.app_admins to authenticated;
grant select, insert, update, delete on public.watchlist to authenticated;

-- The stocks followed (the free plan allows about 20 requests a day: keep this list to ~15).
insert into public.market_stocks (symbol, market, name, currency) values
  ('MTNN.XNSA',       'NG', 'MTN Nigeria',            'NGN'),
  ('DANGCEM.XNSA',    'NG', 'Dangote Cement',         'NGN'),
  ('AIRTELAFRI.XNSA', 'NG', 'Airtel Africa',          'NGN'),
  ('GTCO.XNSA',       'NG', 'GTCO',                   'NGN'),
  ('ZENITHBANK.XNSA', 'NG', 'Zenith Bank',            'NGN'),
  ('BUAFOODS.XNSA',   'NG', 'BUA Foods',              'NGN'),
  ('SEPLAT.XNSA',     'NG', 'Seplat Energy',          'NGN'),
  ('AAPL.US',         'US', 'Apple',                  'USD'),
  ('MSFT.US',         'US', 'Microsoft',              'USD'),
  ('NVDA.US',         'US', 'NVIDIA',                 'USD'),
  ('AMZN.US',         'US', 'Amazon',                 'USD'),
  ('GOOGL.US',        'US', 'Alphabet (Google)',      'USD'),
  ('TSLA.US',         'US', 'Tesla',                  'USD'),
  ('META.US',         'US', 'Meta',                   'USD')
on conflict (symbol) do nothing;

-- To let Oreolorun edit the watchlist, after he has signed up in TET, run (with his email):
--   insert into public.app_admins (user_id) select id from auth.users where email = 'HIS EMAIL';
