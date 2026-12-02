import { describe, expect, it, jest } from '@jest/globals';

import type { MonthSummary } from '@/domain/summary';
import type { Category, DayKey } from '@/domain/types';

import { insightInput, requestInsights } from '../insights';

const food = { id: 'food', name: 'Food & Groceries', icon: 'food', budget: 6_000_000, budgetCurrency: 'NGN', builtIn: true } as Category;
const transport = { id: 'transport', name: 'Transportation', icon: 'transport', budget: 2_000_000, budgetCurrency: 'NGN', builtIn: true } as Category;
const rent = { id: 'rent', name: 'Rent & Housing', icon: 'rent', budget: null, builtIn: true } as Category;

const month = (m: string, total: number, byCategory: MonthSummary['byCategory']): MonthSummary => {
  const perDay = Array.from({ length: 31 }, (_, i) => (i === 0 ? total : 0));
  let acc = 0;
  return { month: m, currency: 'NGN', total, count: byCategory.reduce((s, b) => s + b.count, 0), byCategory, otherCurrencies: [], perDay, cumulative: perDay.map((v) => (acc += v)) } as unknown as MonthSummary;
};

describe('what the app sends for insights', () => {
  const now = month('2026-12', 4_500_000, [{ category: food, total: 4_500_000, count: 3 }]);
  const before = month('2026-11', 6_000_000, [{ category: food, total: 5_000_000, count: 4 }, { category: rent, total: 1_000_000, count: 1 }]);
  const input = insightInput(now, before, '2026-12-10' as DayKey, [food, transport, rent], 'budgets');

  it('sends normal money with the currency, the month and the pace', () => {
    expect(input).toEqual(
      expect.objectContaining({ monthName: 'December', currencySymbol: '₦', currencyName: 'Nigerian naira', dayOfMonth: 10, daysInMonth: 31, total: 45_000, lastMonthTotal: 60_000, goal: 'stick to budgets' }),
    );
  });

  it('includes each category with last month and its budget, and budgets with nothing spent yet', () => {
    expect(input.categories).toEqual([
      { name: 'Food & Groceries', total: 45_000, lastMonth: 50_000, budget: 60_000 },
      { name: 'Transportation', total: 0, lastMonth: 0, budget: 20_000 },
    ]);
  });

  it('never sends notes, names or single expenses', () => {
    const sent = JSON.stringify(input);
    expect(sent).not.toMatch(/note|email|firstName|lastName|"id"/i);
  });
});

describe('asking for insights', () => {
  const fake = (result: unknown) => ({ functions: { invoke: jest.fn<() => Promise<unknown>>().mockResolvedValue(result) } }) as unknown as Parameters<typeof requestInsights>[1];
  const input = { monthName: 'December' } as Parameters<typeof requestInsights>[0];

  it('returns the insights', async () => {
    const r = await requestInsights(input, fake({ data: { insights: [{ kind: 'praise', text: 'Food is down ₦5,000. Nice.' }] }, error: null }));
    expect(r).toEqual({ ok: true, insights: [{ kind: 'praise', text: 'Food is down ₦5,000. Nice.' }] });
  });

  it('explains the daily limit and a function that isn’t switched on', async () => {
    const err = (code: string) => ({ data: null, error: { context: { json: async () => ({ error: code }) } } });
    expect(await requestInsights(input, fake(err('daily_limit')))).toEqual({ ok: false, message: expect.stringContaining('today’s insights') });
    expect(await requestInsights(input, fake(err('not_configured')))).toEqual({ ok: false, message: expect.stringContaining('switched on') });
  });

  it('never throws when offline, and asks for an account without Supabase', async () => {
    const offline = { functions: { invoke: jest.fn<() => Promise<unknown>>().mockRejectedValue(new TypeError('Network request failed')) } } as unknown as Parameters<typeof requestInsights>[1];
    expect(await requestInsights(input, offline)).toEqual({ ok: false, message: expect.stringContaining('connection') });
    expect(await requestInsights(input, null)).toEqual({ ok: false, message: expect.stringContaining('account') });
  });
});
