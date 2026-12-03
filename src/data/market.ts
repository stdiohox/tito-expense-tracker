import { useEffect, useRef, useState } from 'react';

import { currencyInfo } from '@/domain/money';
import { supabase } from '@/lib/supabase';

/*
 * The Invest tab's data, read from Supabase (filled once a day by the market-refresh function from
 * EODHD). Online only: it is market data, not the user's own, so it isn't stored on the phone.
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
};

export type WatchItem = { id: string; symbol: string; note: string; position: number; updatedAt: string };

/** Oreolorun's Finance Coach website (people book with him there). PLACEHOLDER until supplied (tasks/todo.md). */
export const COACH_WEBSITE: string | null = null;
export const COACH = 'Oreolorun Titobi';
export const COACH_TITLE = 'Finance Coach';

type StockRow = {
  symbol: string; market: Market; name: string; currency: string; close: number | string | null; change_pct: number | string | null;
  volume: number | null; high_52w: number | string | null; low_52w: number | string | null; as_of: string | null;
};
const n = (v: number | string | null) => (v === null || v === undefined || v === '' ? null : Number(v));
const toStock = (r: StockRow): Stock => ({
  symbol: r.symbol, market: r.market, name: r.name, currency: r.currency, close: n(r.close), changePct: n(r.change_pct),
  volume: r.volume, high52w: n(r.high_52w), low52w: n(r.low_52w), asOf: r.as_of,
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
      .catch(() => alive && setState((s) => ({ data: s.data, error: 'Couldn’t load the market. Check your connection and try again.', loading: false })));
    return () => {
      alive = false;
    };
  }, [key, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function useMarket(): Load<{ stocks: Stock[]; watchlist: WatchItem[]; isAdmin: boolean }> {
  return useLoad('market', async () => {
    if (!supabase) throw new Error('offline');
    const [s, w, a] = await Promise.all([
      supabase.from('market_stocks').select('symbol, market, name, currency, close, change_pct, volume, high_52w, low_52w, as_of'),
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
