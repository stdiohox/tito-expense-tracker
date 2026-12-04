import { describe, expect, it } from '@jest/globals';

import { canOpenWrap, wrapAccess } from '@/components/wrap-card';

import type { SpendGroup } from '../summary';
import type { Category, CurrencyCode, DayKey, MonthKey } from '../types';
import { yearWrap } from '../wrap';

const cat = (id: string, icon: Category['icon'], budget: number | null = null, budgetCurrency?: CurrencyCode): Category =>
  ({ id, name: id, icon, budget, budgetCurrency, builtIn: true }) as Category;
const g = (day: string, categoryId: string, total: number, currency: CurrencyCode = 'NGN', count = 1): SpendGroup => ({
  currency,
  categoryId,
  day: day as DayKey,
  total,
  count,
});

const categories = [cat('food', 'food', 50_000, 'NGN'), cat('transport', 'transport', 10_000, 'NGN'), cat('rent', 'rent')];

describe('year wrap', () => {
  const groups = [
    g('2026-01-05', 'food', 30_000, 'NGN', 3), // Monday
    g('2026-01-06', 'food', 10_000),
    g('2026-01-07', 'transport', 12_000), // over the 10k budget in January
    g('2026-03-10', 'rent', 200_000),
    g('2026-03-11', 'food', 5_000, 'USD'),
    g('2026-12-01', 'food', 60_000, 'NGN', 2), // over the 50k budget in December
  ];
  const w = yearWrap({ year: 2026, currency: 'NGN', groups, lastYear: [g('2025-06-01', 'food', 156_000)], categories, thisMonth: '2026-12' as MonthKey });

  it('adds up the year in one currency, never converting', () => {
    expect(w.total).toBe(312_000);
    expect(w.count).toBe(8);
    expect(w.perMonth).toBe(26_000);
    expect(w.vsLastYear).toBe(100);
    expect(w.others).toEqual([{ currency: 'USD', total: 5_000 }]);
  });

  it('finds the biggest and quietest months and the top categories', () => {
    expect(w.biggestMonth).toEqual({ month: '2026-03', total: 200_000 });
    expect(w.quietestMonth).toEqual({ month: '2026-01', total: 52_000 });
    expect(w.categories.map((c) => c.category.id)).toEqual(['rent', 'food', 'transport']);
    expect(w.categories[0].share).toBeCloseTo(200 / 312);
  });

  it('counts days, the longest streak (any currency) and the busiest weekday', () => {
    expect(w.daysLogged).toBe(6);
    expect(w.longestStreak).toBe(3);
    // Monday 5 Jan has 3 payments; Tuesdays (6 Jan, 10 Mar, 1 Dec) have 4 between them.
    expect(w.busiestWeekday).toBe(2);
  });

  it('counts budget-months kept against today’s budgets, from the first month with spending', () => {
    // 12 months (Jan–Dec) × 2 budgets = 24; Transport missed January, Food missed December.
    expect(w.budgets).toEqual({ kept: 22, tracked: 24, bestCategory: categories[0] });
  });

  it('names a personality from the top category, or an all-rounder when nothing dominates', () => {
    expect(w.persona.title).toBe('The Homemaker');
    const spread = yearWrap({
      year: 2026,
      currency: 'NGN',
      groups: ['food', 'transport', 'rent'].flatMap((c, i) => [g(`2026-02-0${i + 1}`, c, 100)]).concat([g('2026-02-09', 'x', 200)]),
      lastYear: [],
      categories: [...categories, cat('x', 'other'), cat('y', 'other')],
      thisMonth: '2026-12' as MonthKey,
    });
    expect(spread.persona.title).toBe('The All-Rounder');
  });

  it('only counts months that have passed in a year still running', () => {
    const now = yearWrap({ year: 2026, currency: 'NGN', groups: [g('2026-01-02', 'food', 30_000)], lastYear: [], categories, thisMonth: '2026-03' as MonthKey });
    expect(now.perMonth).toBe(10_000);
    expect(now.budgets).toEqual({ kept: 6, tracked: 6, bestCategory: categories[0] });
  });

  it('is an empty story with nothing logged', () => {
    const empty = yearWrap({ year: 2026, currency: 'NGN', groups: [], lastYear: [], categories, thisMonth: '2026-12' as MonthKey });
    expect(empty).toMatchObject({ total: 0, count: 0, biggestMonth: null, daysLogged: 0, budgets: null, busiestWeekday: null });
    expect(empty.persona.title).toBe('The Fresh Starter');
  });
});

describe('when Wrapped opens', () => {
  it("shows this year's story only in December", () => {
    expect(wrapAccess(new Date(2026, 11, 3), [2026, 2025])).toEqual({ current: 2026, past: [2025] });
    expect(wrapAccess(new Date(2026, 10, 30), [2026, 2025])).toEqual({ current: null, past: [2025] });
    expect(wrapAccess(new Date(2027, 0, 15), [2027, 2026])).toEqual({ current: null, past: [2026] });
    expect(wrapAccess(new Date(2026, 11, 3), [2025])).toEqual({ current: null, past: [2025] });
    expect(wrapAccess(new Date(2026, 11, 3), [])).toEqual({ current: null, past: [] });
  });

  it('opens past years any time, this year only in December, never a future year', () => {
    expect(canOpenWrap(2025, new Date(2026, 5, 1))).toBe(true);
    expect(canOpenWrap(2026, new Date(2026, 5, 1))).toBe(false);
    expect(canOpenWrap(2026, new Date(2026, 11, 1))).toBe(true);
    expect(canOpenWrap(2027, new Date(2026, 11, 1))).toBe(false);
  });
});
