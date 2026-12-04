import { describe, expect, it } from '@jest/globals';

import { budgetLines, budgetOverall } from '../budgets';
import type { Category, CurrencyCode } from '../types';

const cat = (id: string, budget: number | null, budgetCurrency?: CurrencyCode, hidden = false): Category =>
  ({ id, name: id, icon: 'food', budget, budgetCurrency, builtIn: false, hidden }) as Category;

const spent: Record<string, number> = { 'NGN:food': 40_000, 'NGN:transport': 15_000, 'USD:subs': 30, 'NGN:rent': 0 };
const spentIn = (cur: CurrencyCode, id: string) => spent[`${cur}:${id}`] ?? 0;

describe('budget lines', () => {
  const categories = [
    cat('subs', 20, 'USD'),
    cat('food', 50_000, 'NGN'),
    cat('transport', 10_000, 'NGN'),
    cat('rent', 100_000, 'NGN'),
    cat('fun', null),
    cat('gifts', 5_000, 'NGN', true),
  ];

  it('keeps visible budgeted categories, the main currency first, the most used first', () => {
    const lines = budgetLines(categories, spentIn, 'NGN');
    expect(lines.map((l) => l.category.id)).toEqual(['transport', 'food', 'rent', 'subs']);
    expect(lines[0]).toMatchObject({ budget: 10_000, currency: 'NGN', total: 15_000 });
  });

  it('adds up budgeted, spent and left per currency, never mixing currencies', () => {
    const overall = budgetOverall(budgetLines(categories, spentIn, 'NGN'));
    expect(overall).toEqual([
      { currency: 'NGN', budgeted: 160_000, spent: 55_000, left: 105_000, count: 3, overCount: 1 },
      { currency: 'USD', budgeted: 20, spent: 30, left: -10, count: 1, overCount: 1 },
    ]);
  });

  it('is empty with no budgets', () => {
    expect(budgetOverall(budgetLines([cat('fun', null)], spentIn, 'NGN'))).toEqual([]);
  });
});
