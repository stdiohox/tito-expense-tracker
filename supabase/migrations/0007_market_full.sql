-- Pockitly: the Invest tab on the paid EODHD plan. Every stock on the Nigerian Exchange (added by
-- the market-refresh function from EODHD's list), about 100 large US companies and funds, US prices
-- during the day (about 15 minutes delayed), and news per stock (market-news function).
-- Run once in Supabase after 0006: SQL Editor > New query > paste > Run.

-- A stock that stopped trading (delisted or suspended) is hidden instead of deleted, so the
-- watchlist and history stay intact.
alter table public.market_stocks add column if not exists active boolean not null default true;
-- When the price is a delayed live quote (US, during the day): the quote's time. Null for an
-- end-of-day price.
alter table public.market_stocks add column if not exists quote_at timestamptz;

-- News per stock, cached by market-news so EODHD is asked at most every few hours per stock.
create table if not exists public.market_news (
  symbol     text primary key references public.market_stocks on delete cascade,
  items      jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.market_news enable row level security;
drop policy if exists "read news" on public.market_news;
create policy "read news" on public.market_news for select to authenticated using (true);
revoke all on public.market_news from anon;
grant select on public.market_news to authenticated;

-- After the daily prices land: the latest close, the change on the day before, the 52-week range
-- and the date, all from the stored history in one pass; then history older than a year is dropped.
create or replace function public.market_recompute() returns void
language plpgsql security definer set search_path = public as $$
begin
  with h as (
    select symbol, day, close, row_number() over (partition by symbol order by day desc) as rn
    from market_history where day >= current_date - 370
  ), agg as (
    select symbol, max(close) as hi, min(close) as lo from h group by symbol
  ), last2 as (
    select symbol,
      max(close) filter (where rn = 1) as c1,
      max(day)   filter (where rn = 1) as d1,
      max(close) filter (where rn = 2) as c2
    from h where rn <= 2 group by symbol
  )
  update market_stocks s set
    close      = l.c1,
    prev_close = l.c2,
    change_pct = case when l.c2 > 0 then (l.c1 - l.c2) / l.c2 * 100 end,
    high_52w   = a.hi,
    low_52w    = a.lo,
    as_of      = l.d1,
    quote_at   = null,
    updated_at = now()
  from last2 l join agg a using (symbol)
  where s.symbol = l.symbol;

  delete from market_history where day < current_date - 370;
end $$;

-- Delayed live quotes (US, during the day) in one statement:
-- [{ "symbol": "AAPL.US", "close": 1, "prev_close": 1, "change_pct": 1, "volume": 1, "quote_at": "…" }]
create or replace function public.market_apply_quotes(quotes jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update market_stocks s set
    close      = (q->>'close')::numeric,
    prev_close = coalesce((q->>'prev_close')::numeric, s.prev_close),
    change_pct = (q->>'change_pct')::numeric,
    volume     = coalesce((q->>'volume')::bigint, s.volume),
    quote_at   = (q->>'quote_at')::timestamptz,
    updated_at = now()
  from jsonb_array_elements(quotes) q
  where s.symbol = q->>'symbol' and (q->>'close') is not null;
  get diagnostics n = row_count;
  return n;
end $$;

-- Which followed stocks have no price history yet (the function fills them a batch at a time).
create or replace function public.market_missing_history(lim integer) returns setof text
language sql stable security definer set search_path = public as $$
  select s.symbol from market_stocks s
  where s.active and not exists (select 1 from market_history h where h.symbol = s.symbol)
  order by s.market, s.symbol
  limit lim;
$$;

-- Marks which stocks of a market are trading (traded in the last weeks); the rest are hidden.
create or replace function public.market_set_active(mkt text, trading text[]) returns void
language sql security definer set search_path = public as $$
  update market_stocks set active = (symbol = any(trading)) where market = mkt;
$$;

-- Only the Edge Functions (service role) run these.
revoke all on function public.market_recompute() from public, anon, authenticated;
revoke all on function public.market_apply_quotes(jsonb) from public, anon, authenticated;
revoke all on function public.market_missing_history(integer) from public, anon, authenticated;
revoke all on function public.market_set_active(text, text[]) from public, anon, authenticated;
grant execute on function public.market_recompute() to service_role;
grant execute on function public.market_apply_quotes(jsonb) to service_role;
grant execute on function public.market_missing_history(integer) to service_role;
grant execute on function public.market_set_active(text, text[]) to service_role;

-- Large US companies and funds (EODHD codes). Nigerian stocks are added by the function itself.
insert into public.market_stocks (symbol, market, name, currency) values
  ('BRK-B.US', 'US', 'Berkshire Hathaway', 'USD'),
  ('AVGO.US',  'US', 'Broadcom', 'USD'),
  ('LLY.US',   'US', 'Eli Lilly', 'USD'),
  ('JPM.US',   'US', 'JPMorgan Chase', 'USD'),
  ('V.US',     'US', 'Visa', 'USD'),
  ('MA.US',    'US', 'Mastercard', 'USD'),
  ('UNH.US',   'US', 'UnitedHealth', 'USD'),
  ('XOM.US',   'US', 'ExxonMobil', 'USD'),
  ('WMT.US',   'US', 'Walmart', 'USD'),
  ('JNJ.US',   'US', 'Johnson & Johnson', 'USD'),
  ('PG.US',    'US', 'Procter & Gamble', 'USD'),
  ('HD.US',    'US', 'Home Depot', 'USD'),
  ('COST.US',  'US', 'Costco', 'USD'),
  ('ORCL.US',  'US', 'Oracle', 'USD'),
  ('NFLX.US',  'US', 'Netflix', 'USD'),
  ('ABBV.US',  'US', 'AbbVie', 'USD'),
  ('KO.US',    'US', 'Coca-Cola', 'USD'),
  ('PEP.US',   'US', 'PepsiCo', 'USD'),
  ('MRK.US',   'US', 'Merck', 'USD'),
  ('CVX.US',   'US', 'Chevron', 'USD'),
  ('BAC.US',   'US', 'Bank of America', 'USD'),
  ('ADBE.US',  'US', 'Adobe', 'USD'),
  ('CRM.US',   'US', 'Salesforce', 'USD'),
  ('AMD.US',   'US', 'AMD', 'USD'),
  ('TMO.US',   'US', 'Thermo Fisher', 'USD'),
  ('MCD.US',   'US', 'McDonald’s', 'USD'),
  ('CSCO.US',  'US', 'Cisco', 'USD'),
  ('ACN.US',   'US', 'Accenture', 'USD'),
  ('ABT.US',   'US', 'Abbott', 'USD'),
  ('LIN.US',   'US', 'Linde', 'USD'),
  ('DIS.US',   'US', 'Disney', 'USD'),
  ('WFC.US',   'US', 'Wells Fargo', 'USD'),
  ('INTC.US',  'US', 'Intel', 'USD'),
  ('QCOM.US',  'US', 'Qualcomm', 'USD'),
  ('TXN.US',   'US', 'Texas Instruments', 'USD'),
  ('INTU.US',  'US', 'Intuit', 'USD'),
  ('IBM.US',   'US', 'IBM', 'USD'),
  ('AMGN.US',  'US', 'Amgen', 'USD'),
  ('PFE.US',   'US', 'Pfizer', 'USD'),
  ('CAT.US',   'US', 'Caterpillar', 'USD'),
  ('GE.US',    'US', 'GE Aerospace', 'USD'),
  ('NOW.US',   'US', 'ServiceNow', 'USD'),
  ('UBER.US',  'US', 'Uber', 'USD'),
  ('VZ.US',    'US', 'Verizon', 'USD'),
  ('T.US',     'US', 'AT&T', 'USD'),
  ('CMCSA.US', 'US', 'Comcast', 'USD'),
  ('NKE.US',   'US', 'Nike', 'USD'),
  ('SBUX.US',  'US', 'Starbucks', 'USD'),
  ('BA.US',    'US', 'Boeing', 'USD'),
  ('GS.US',    'US', 'Goldman Sachs', 'USD'),
  ('MS.US',    'US', 'Morgan Stanley', 'USD'),
  ('AXP.US',   'US', 'American Express', 'USD'),
  ('BLK.US',   'US', 'BlackRock', 'USD'),
  ('SPGI.US',  'US', 'S&P Global', 'USD'),
  ('HON.US',   'US', 'Honeywell', 'USD'),
  ('UNP.US',   'US', 'Union Pacific', 'USD'),
  ('LOW.US',   'US', 'Lowe’s', 'USD'),
  ('RTX.US',   'US', 'RTX', 'USD'),
  ('LMT.US',   'US', 'Lockheed Martin', 'USD'),
  ('DE.US',    'US', 'Deere', 'USD'),
  ('ISRG.US',  'US', 'Intuitive Surgical', 'USD'),
  ('BKNG.US',  'US', 'Booking Holdings', 'USD'),
  ('PYPL.US',  'US', 'PayPal', 'USD'),
  ('SHOP.US',  'US', 'Shopify', 'USD'),
  ('ABNB.US',  'US', 'Airbnb', 'USD'),
  ('PLTR.US',  'US', 'Palantir', 'USD'),
  ('SNOW.US',  'US', 'Snowflake', 'USD'),
  ('MU.US',    'US', 'Micron', 'USD'),
  ('AMAT.US',  'US', 'Applied Materials', 'USD'),
  ('ADI.US',   'US', 'Analog Devices', 'USD'),
  ('PANW.US',  'US', 'Palo Alto Networks', 'USD'),
  ('CRWD.US',  'US', 'CrowdStrike', 'USD'),
  ('SPOT.US',  'US', 'Spotify', 'USD'),
  ('COIN.US',  'US', 'Coinbase', 'USD'),
  ('MELI.US',  'US', 'MercadoLibre', 'USD'),
  ('TGT.US',   'US', 'Target', 'USD'),
  ('CVS.US',   'US', 'CVS Health', 'USD'),
  ('MDT.US',   'US', 'Medtronic', 'USD'),
  ('GILD.US',  'US', 'Gilead Sciences', 'USD'),
  ('BMY.US',   'US', 'Bristol Myers Squibb', 'USD'),
  ('MO.US',    'US', 'Altria', 'USD'),
  ('PM.US',    'US', 'Philip Morris', 'USD'),
  ('C.US',     'US', 'Citigroup', 'USD'),
  ('SCHW.US',  'US', 'Charles Schwab', 'USD'),
  ('UPS.US',   'US', 'UPS', 'USD'),
  ('FDX.US',   'US', 'FedEx', 'USD'),
  ('F.US',     'US', 'Ford', 'USD'),
  ('GM.US',    'US', 'General Motors', 'USD'),
  ('RIVN.US',  'US', 'Rivian', 'USD'),
  ('DELL.US',  'US', 'Dell', 'USD'),
  ('HPQ.US',   'US', 'HP', 'USD'),
  ('ARM.US',   'US', 'Arm Holdings', 'USD'),
  ('TSM.US',   'US', 'TSMC', 'USD'),
  ('ASML.US',  'US', 'ASML', 'USD'),
  ('BABA.US',  'US', 'Alibaba', 'USD'),
  ('SONY.US',  'US', 'Sony', 'USD'),
  ('TM.US',    'US', 'Toyota', 'USD'),
  ('NVO.US',   'US', 'Novo Nordisk', 'USD'),
  ('SHEL.US',  'US', 'Shell', 'USD'),
  ('SPY.US',   'US', 'S&P 500 fund (SPY)', 'USD'),
  ('QQQ.US',   'US', 'Nasdaq-100 fund (QQQ)', 'USD'),
  ('VOO.US',   'US', 'Vanguard S&P 500 fund (VOO)', 'USD')
on conflict (symbol) do nothing;
