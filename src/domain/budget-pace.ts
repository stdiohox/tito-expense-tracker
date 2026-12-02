import { dayOfMonth, daysInMonth, monthOfDay } from './dates';
import type { DayKey, MonthKey } from './types';

/*
 * Budget pace: not just "how much is spent" but "is this month on track?". Spending evenly, by day
 * 10 of a 31-day month you would have used 10/31 of the budget; that point is `expectedByNow`.
 * A little over it (10%) still counts as on track; well over it is "ahead of pace". Only the
 * month in progress has a pace; past months are simply under or over.
 */

export type BudgetPace = {
  /** Where an even pace would be today, as a share of the budget (0-1): the marker on the bar. */
  fraction: number;
  expectedByNow: number;
  status: 'on_track' | 'ahead' | 'over';
};

export function budgetPace(spent: number, budget: number, month: MonthKey, today: DayKey): BudgetPace | null {
  if (budget <= 0 || monthOfDay(today) !== month) return null;
  const fraction = dayOfMonth(today) / daysInMonth(month);
  const expectedByNow = Math.round(budget * fraction);
  const status = spent > budget ? 'over' : spent > expectedByNow * 1.1 && spent > 0 ? 'ahead' : 'on_track';
  return { fraction, expectedByNow, status };
}

/** Alert levels a budget has reached: 0, 80 or 100 (per cent). */
export function alertLevel(spent: number, budget: number): 0 | 80 | 100 {
  if (budget <= 0) return 0;
  const pct = (spent / budget) * 100;
  return pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
}

export type BudgetAlert = { key: string; level: 80 | 100; title: string; body: string };

/**
 * The alerts to send now: each budget whose level rose past what was already sent this month.
 * `sent` maps `${month}:${categoryId}:${currency}` to the highest level already sent.
 */
export function newAlerts(
  budgets: { categoryId: string; name: string; spent: number; budget: number; currency: string; left: string; over: string }[],
  sent: Record<string, number>,
  month: MonthKey,
): BudgetAlert[] {
  const out: BudgetAlert[] = [];
  for (const b of budgets) {
    const level = alertLevel(b.spent, b.budget);
    const key = `${month}:${b.categoryId}:${b.currency}`;
    if (level === 0 || (sent[key] ?? 0) >= level) continue;
    out.push(
      level === 100
        ? { key, level, title: `${b.name}: budget reached`, body: b.spent > b.budget ? `You’re ${b.over} over this month. That’s fine; it helps to know.` : 'You’ve used all of this month’s budget.' }
        : { key, level, title: `${b.name}: 80% of the budget used`, body: `${b.left} left for the rest of the month.` },
    );
  }
  return out;
}
