import { useEffect, useRef, useState } from 'react';

import { currencyInfo } from '@/domain/money';
import { supabase } from '@/lib/supabase';

/*
 * The Invest tab's data, read from Supabase (filled by the market-refresh function from EODHD:
 * end-of-day prices for every stock, and US prices about 15 minutes delayed during the day). Online only: it is market data, not the user's own, so it isn't stored on the phone.
 * Nothing here is advice; the screens say so.
 */

export type Market = 'NG' | 'US';

export type Stock = {
  symbol: string;
  market: Market;
  name: string;
  currency: string;
  close: number | null;
  changePct: number | null;
  volume: number | null;
  high52w: number | null;
  low52w: number | null;
  asOf: string | null;
  /** When the price is a delayed live quote (US, during the day); null for an end-of-day price. */
  quoteAt: string | null;
};

export type WatchItem = { id: string; symbol: string; note: string; position: number; updatedAt: string };

/** The Finance Coach website, where people book a session. */
export const COACH_WEBSITE: string | null = 'https://www.titofinance.com/';

type StockRow = {
  symbol: string; market: Market; name: string; currency: string; close: number | string | null; change_pct: number | string | null;
  volume: number | null; high_52w: number | string | null; low_52w: number | string | null; as_of: string | null;
  quote_at: string | null;
};
const n = (v: number | string | null) => (v === null || v === undefined || v === '' ? null : Number(v));
const toStock = (r: StockRow): Stock => ({
  symbol: r.symbol, market: r.market, name: r.name, currency: r.currency, close: n(r.close), changePct: n(r.change_pct),
  volume: r.volume === null ? null : Number(r.volume), high52w: n(r.high_52w), low52w: n(r.low_52w), asOf: r.as_of, quoteAt: r.quote_at,
});

/** "₦1,234.50" / "$212.30": a price in normal money. */
export function price(v: number | null, currency: string): string {
  if (v === null) return '–';
  return `${currencyInfo(currency).symbol}${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function changeText(p: number | null): string {
  if (p === null) return '–';
  return `${p > 0 ? '+' : ''}${p.toFixed(2)}%`;
}

/** Display ticker: "MTNN.XNSA" → "MTNN". */
export const ticker = (symbol: string) => symbol.split('.')[0];

/** Movers from the followed stocks (pure, so tests check them). */
export function movers(stocks: readonly Stock[], market: Market) {
  const priced = stocks.filter((s) => s.market === market && s.close !== null);
  const withChange = priced.filter((s) => s.changePct !== null);
  return {
    gainers: [...withChange].filter((s) => s.changePct! > 0).sort((a, b) => b.changePct! - a.changePct!).slice(0, 3),
    losers: [...withChange].filter((s) => s.changePct! < 0).sort((a, b) => a.changePct! - b.changePct!).slice(0, 3),
    active: [...priced].filter((s) => s.volume !== null).sort((a, b) => b.volume! - a.volume!).slice(0, 3),
    all: [...priced].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** Stocks of a market whose name or ticker contains the search ("dang", "MTN"), best match first. */
export function searchStocks(stocks: readonly Stock[], market: Market, query: string): Stock[] {
  const q = query.trim().toLowerCase();
  const inMarket = stocks.filter((s) => s.market === market && s.close !== null);
  if (!q) return inMarket;
  const score = (s: Stock) => {
    const t = ticker(s.symbol).toLowerCase();
    const name = s.name.toLowerCase();
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (name.startsWith(q)) return 2;
    if (name.split(/\s+/).some((w) => w.startsWith(q))) return 3;
    if (t.includes(q) || name.includes(q)) return 4;
    return -1;
  };
  return inMarket
    .map((s) => ({ s, k: score(s) }))
    .filter((x) => x.k >= 0)
    .sort((a, b) => a.k - b.k || a.s.name.localeCompare(b.s.name))
    .map((x) => x.s);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const clock = (d: Date) => {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
const dayText = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};

/**
 * How fresh a market's prices are, for under the list: "Delayed about 15 minutes · updated 2:45 pm"
 * while US quotes are coming in, otherwise "End-of-day prices · 3 Dec".
 */
export function freshness(stocks: readonly Stock[], market: Market): string | null {
  const inMarket = stocks.filter((s) => s.market === market && s.close !== null);
  const live = inMarket.map((s) => s.quoteAt).filter((q): q is string => !!q).sort();
  if (live.length) return `Delayed about 15 minutes · updated ${clock(new Date(live[live.length - 1]))}`;
  const days = inMarket.map((s) => s.asOf).filter((d): d is string => !!d).sort();
  return days.length ? `End-of-day prices · ${dayText(days[days.length - 1])}` : null;
}

/** One stock's price line: "Delayed quote, 2:45 pm" or "Close on 3 Dec". */
export function priceTime(s: Stock): string | null {
  if (s.quoteAt) return `Delayed quote, ${clock(new Date(s.quoteAt))}`;
  return s.asOf ? `Close on ${dayText(s.asOf)}` : null;
}

export type NewsItem = { date: string; title: string; link: string; source: string };

/** Thrown when there is no Supabase sign-in: the market tables answer an empty list, not an error. */
const SIGNED_OUT = 'signed-out';
const SIGNED_OUT_TEXT = 'Your sign-in has expired, so the market can’t load. Go to Settings, sign out, then sign in again.';

type Load<T> = { data: T | null; error: string | null; loading: boolean; reload: () => void };

function useLoad<T>(key: string, load: () => Promise<T>): Load<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  useEffect(() => {
    let alive = true;
    loadRef.current()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e: unknown) =>
        alive &&
        setState((s) => ({
          data: s.data,
          error: e instanceof Error && e.message === SIGNED_OUT ? SIGNED_OUT_TEXT : 'Couldn’t load the market. Check your connection and try again.',
          loading: false,
        })),
      );
    return () => {
      alive = false;
    };
  }, [key, tick]);
  // The market is for signed-in accounts only: load again as soon as a sign-in arrives or renews.
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') setTick((t) => t + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function useMarket(): Load<{ stocks: Stock[]; watchlist: WatchItem[]; isAdmin: boolean }> {
  return useLoad('market', async () => {
    if (!supabase) throw new Error('offline');
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) throw new Error(SIGNED_OUT);
    const [s, w, a] = await Promise.all([
      supabase.from('market_stocks').select('symbol, market, name, currency, close, change_pct, volume, high_52w, low_52w, as_of, quote_at').eq('active', true),
      supabase.from('watchlist').select('id, symbol, note, position, updated_at').order('position').order('created_at'),
      supabase.from('app_admins').select('user_id').limit(1),
    ]);
    if (s.error || w.error) throw new Error('load');
    return {
      stocks: ((s.data ?? []) as StockRow[]).map(toStock),
      watchlist: ((w.data ?? []) as { id: string; symbol: string; note: string; position: number; updated_at: string }[]).map((x) => ({ id: x.id, symbol: x.symbol, note: x.note, position: x.position, updatedAt: x.updated_at })),
      isAdmin: (a.data ?? []).length > 0,
    };
  });
}

export function useHistory(symbol: string): Load<{ day: string; close: number }[]> {
  return useLoad(symbol, async () => {
    if (!supabase) throw new Error('offline');
    const { data, error } = await supabase.from('market_history').select('day, close').eq('symbol', symbol).order('day');
    if (error) throw new Error('load');
    return ((data ?? []) as { day: string; close: number | string }[]).map((r) => ({ day: r.day, close: Number(r.close) }));
  });
}

/** The latest news for a stock, through the market-news function (which keeps EODHD's key). */
export function useNews(symbol: string): Load<NewsItem[]> {
  return useLoad(`news:${symbol}`, async () => {
    if (!supabase) throw new Error('offline');
    const { data, error } = await supabase.functions.invoke('market-news', { body: { symbol } });
    if (error) throw new Error('load');
    const items = (data as { items?: NewsItem[] } | null)?.items ?? [];
    return items.filter((i) => typeof i.title === 'string' && /^https:\/\//.test(i.link));
  });
}

/** Oreolorun (admins only, enforced by the database): add or update a watchlist note, or remove it. */
export async function saveWatch(symbol: string, note: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('watchlist').upsert({ symbol, note: note.trim().slice(0, 280), updated_at: new Date().toISOString() }, { onConflict: 'symbol' });
  return !error;
}

export async function removeWatch(symbol: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('watchlist').delete().eq('symbol', symbol);
  return !error;
}
