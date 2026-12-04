import { useMemo } from 'react';

import { budgetLines, budgetOverall, type BudgetLine, type BudgetOverall } from '@/domain/budgets';
import type { CurrencyCode, MonthKey } from '@/domain/types';

import { useStore } from './store';
import { useMonthSummaries } from './use-summary';

/** A month's budgets (each in its own currency) and the overall per currency, from SQLite. */
export function useBudgets(month: MonthKey): { lines: BudgetLine[]; overall: BudgetOverall[] } {
  const { categories, settings } = useStore();
  const codes = useMemo(() => {
    const set = new Set<CurrencyCode>();
    for (const k of categories) if (!k.hidden && k.budget !== null && k.budgetCurrency) set.add(k.budgetCurrency);
    return [...set].sort();
  }, [categories]);
  const summaries = useMonthSummaries(month, codes);
  return useMemo(() => {
    const lines = budgetLines(categories, (cur, id) => summaries.get(cur)?.byCategory.find((b) => b.category.id === id)?.total ?? 0, settings.currency);
    return { lines, overall: budgetOverall(lines) };
  }, [categories, summaries, settings.currency]);
}
