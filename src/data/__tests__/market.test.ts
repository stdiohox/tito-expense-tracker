import { describe, expect, it } from '@jest/globals';

import { changeText, freshness, movers, price, priceTime, searchStocks, ticker, type Stock } from '../market';

const s = (symbol: string, market: 'NG' | 'US', changePct: number | null, volume: number | null, close: number | null = 100): Stock => ({
  symbol,
  market,
  name: symbol,
  currency: market === 'NG' ? 'NGN' : 'USD',
  close,
  changePct,
  volume,
  high52w: null,
  low52w: null,
  asOf: '2026-12-02',
  quoteAt: null,
});

describe('market helpers', () => {
  it('formats prices in the stock’s currency', () => {
    expect(price(1234.5, 'NGN')).toBe('₦1,234.50');
    expect(price(212.3, 'USD')).toBe('$212.30');
    expect(price(null, 'USD')).toBe('–');
  });

  it('formats the change with a sign', () => {
    expect(changeText(2.345)).toBe('+2.35%');
    expect(changeText(-1)).toBe('-1.00%');
    expect(changeText(0)).toBe('0.00%');
    expect(changeText(null)).toBe('–');
  });

  it('shows the ticker without the exchange', () => {
    expect(ticker('MTNN.XNSA')).toBe('MTNN');
    expect(ticker('AAPL.US')).toBe('AAPL');
  });
});

describe('movers', () => {
  const stocks = [
    s('A.XNSA', 'NG', 5, 10),
    s('B.XNSA', 'NG', -3, 500),
    s('C.XNSA', 'NG', 1, 50),
    s('D.XNSA', 'NG', 9, null),
    s('E.XNSA', 'NG', -8, 20),
    s('F.XNSA', 'NG', 2, 30),
    s('G.XNSA', 'NG', null, 900, null), // not priced yet: left out everywhere
    s('X.US', 'US', 50, 1_000_000),
  ];

  it('keeps to the chosen market and leaves out stocks with no price', () => {
    const m = movers(stocks, 'NG');
    expect(m.all.map((x) => x.symbol)).toEqual(['A.XNSA', 'B.XNSA', 'C.XNSA', 'D.XNSA', 'E.XNSA', 'F.XNSA']);
    expect(movers(stocks, 'US').all.map((x) => x.symbol)).toEqual(['X.US']);
  });

  it('ranks the top three gainers, fallers and most traded', () => {
    const m = movers(stocks, 'NG');
    expect(m.gainers.map((x) => x.symbol)).toEqual(['D.XNSA', 'A.XNSA', 'F.XNSA']);
    expect(m.losers.map((x) => x.symbol)).toEqual(['E.XNSA', 'B.XNSA']);
    expect(m.active.map((x) => x.symbol)).toEqual(['B.XNSA', 'C.XNSA', 'F.XNSA']);
  });

  it('is empty before the first refresh', () => {
    const m = movers([], 'NG');
    expect([m.gainers, m.losers, m.active, m.all]).toEqual([[], [], [], []]);
  });
});

describe('search and freshness', () => {
  const named = (symbol: string, name: string, market: 'NG' | 'US' = 'NG'): Stock => ({ ...s(symbol, market, 1, 1), name });
  const list = [named('MTNN.XNSA', 'MTN Nigeria'), named('DANGCEM.XNSA', 'Dangote Cement'), named('DANGSUGAR.XNSA', 'Dangote Sugar'), named('NESTLE.XNSA', 'Nestle Nigeria'), named('AAPL.US', 'Apple', 'US')];

  it('finds by ticker or any word of the name, ticker matches first, one market only', () => {
    expect(searchStocks(list, 'NG', 'mtn').map((x) => x.symbol)).toEqual(['MTNN.XNSA']);
    expect(searchStocks(list, 'NG', 'dangote').map((x) => x.symbol)).toEqual(['DANGCEM.XNSA', 'DANGSUGAR.XNSA']);
    expect(searchStocks(list, 'NG', 'nigeria').map((x) => x.symbol)).toEqual(['MTNN.XNSA', 'NESTLE.XNSA']);
    expect(searchStocks(list, 'NG', 'apple')).toEqual([]);
    expect(searchStocks(list, 'NG', '  ')).toHaveLength(4);
  });

  it('hides stocks without a price', () => {
    expect(searchStocks([...list, { ...named('NEW.XNSA', 'New Co'), close: null }], 'NG', 'new')).toEqual([]);
  });

  it('says how fresh the prices are', () => {
    expect(freshness(list, 'NG')).toBe('End-of-day prices · 2 Dec');
    const live = [{ ...named('AAPL.US', 'Apple', 'US'), quoteAt: '2026-12-04T19:45:00Z' }];
    expect(freshness(live, 'US')).toMatch(/^Delayed about 15 minutes · updated \d{1,2}:45 (am|pm)$/);
    expect(freshness([], 'US')).toBeNull();
    expect(priceTime(list[0])).toBe('Close on 2 Dec');
  });
});
