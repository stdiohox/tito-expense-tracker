import * as repo from '@/db/repo';
import { monthKey } from '@/domain/dates';
import type { CurrencyCode } from '@/domain/types';
import { yearWrap, type YearWrap } from '@/domain/wrap';

import { useQuery } from './expenses';
import { useStore } from './store';

/** A year's Wrapped story in one currency (the main one unless given), from SQLite. */
export function useYearWrap(year: number, currency?: CurrencyCode): YearWrap {
  const { categories, settings } = useStore();
  const cur = currency ?? settings.currency;
  return useQuery(
    (db) =>
      yearWrap({
        year,
        currency: cur,
        groups: repo.yearGroups(db, year),
        lastYear: repo.yearGroups(db, year - 1),
        categories,
        biggest: repo.biggestExpense(db, year, cur),
        thisMonth: monthKey(new Date()),
      }),
    year,
    cur,
    categories,
  );
}

/** The years with any expenses, newest first (where Wrapped can be opened). */
export function useWrapYears(): number[] {
  return useQuery(repo.expenseYears);
}
