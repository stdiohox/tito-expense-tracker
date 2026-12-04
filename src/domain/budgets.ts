import type { Category, CurrencyCode } from './types';

/*
 * Budgets for a month: each budgeted category with what was spent in its own currency, and the
 * overall budgeted, spent and left per currency. Pure, so the tests check it. Currencies are never
 * mixed or converted: a person with naira and dollar budgets gets one overall line for each.
 */

export type BudgetLine = { category: Category; budget: number; currency: CurrencyCode; total: number };
export type BudgetOverall = { currency: CurrencyCode; budgeted: number; spent: number; left: number; count: number; overCount: number };

/** Per-category spending in one currency, as a month summary gives it. */
type SpentIn = (currency: CurrencyCode, categoryId: Category['id']) => number;

/** Every visible budgeted category, the main currency first, then the most used budgets first. */
export function budgetLines(categories: readonly Category[], spent: SpentIn, main: CurrencyCode): BudgetLine[] {
  return categories
    .filter((k): k is Category & { budget: number; budgetCurrency: CurrencyCode } => !k.hidden && k.budget !== null && !!k.budgetCurrency)
    .map((k) => ({ category: k, budget: k.budget, currency: k.budgetCurrency, total: spent(k.budgetCurrency, k.id) }))
    .sort((a, b) => (a.currency === b.currency ? b.total / b.budget - a.total / a.budget : a.currency === main ? -1 : b.currency === main ? 1 : 0));
}

/** One overall line per currency (in the order the lines come in). Spending over one budget doesn't eat another's "left". */
export function budgetOverall(lines: readonly BudgetLine[]): BudgetOverall[] {
  const by = new Map<CurrencyCode, BudgetOverall>();
  for (const l of lines) {
    const o = by.get(l.currency) ?? { currency: l.currency, budgeted: 0, spent: 0, left: 0, count: 0, overCount: 0 };
    o.budgeted += l.budget;
    o.spent += l.total;
    o.left = o.budgeted - o.spent;
    o.count += 1;
    if (l.total > l.budget) o.overCount += 1;
    by.set(l.currency, o);
  }
  return [...by.values()];
}
