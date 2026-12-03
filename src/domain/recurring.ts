import { daysInMonth, parseDay, toDayKey } from './dates';
import type { CurrencyCode, DayKey, MonthKey } from './types';

/*
 * Recurring expenses: rent, subscriptions and data plans that add themselves. A rule repeats an
 * expense every month (on its day of the month; the 31st falls on the last day of shorter months)
 * or every week (on its weekday). Rules live in the synced settings, so every phone has them.
 *
 * Each occurrence gets a fixed id from the rule and the date (recurringExpenseId), so two phones
 * adding the same one end with one expense after sync, and an occurrence the user deleted (it
 * stays as a tombstone) is never added again.
 */

export type RecurringRule = {
  id: string;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  note: string;
  every: 'month' | 'week';
  /** Month: the day of the month (1-31). Week: the weekday (0 Sunday … 6 Saturday). */
  day: number;
  /** The next date to add. */
  next: DayKey;
};

/** At most this many occurrences are added in one go (after a long time away from the app). */
export const CATCH_UP = 12;

const pad = (n: number) => String(n).padStart(2, '0');
const key = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}` as DayKey;

/** The rule's date in a given month: its day, or the month's last day when the month is shorter. */
export function dayInMonth(year: number, month: number, day: number): DayKey {
  const last = daysInMonth(`${year}-${pad(month)}` as MonthKey);
  return key(year, month, Math.min(day, last));
}

/** The occurrence after `from` (exclusive). */
export function nextAfter(rule: Pick<RecurringRule, 'every' | 'day'>, from: DayKey): DayKey {
  const d = parseDay(from);
  if (rule.every === 'week') {
    // The next matching weekday strictly after `from` (a week later when it's the same weekday).
    const step = ((rule.day - d.getDay() + 7) % 7) || 7;
    return shiftDays(from, step);
  }
  // Month: this month's date if still ahead, otherwise next month's.
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const here = dayInMonth(y, m, rule.day);
  if (here > from) return here;
  return m === 12 ? dayInMonth(y + 1, 1, rule.day) : dayInMonth(y, m + 1, rule.day);
}

function shiftDays(from: DayKey, n: number): DayKey {
  const d = parseDay(from);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  return key(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

/** A new rule from an expense being saved with Repeat on: the expense is the first occurrence. */
export function ruleFrom(
  expense: { amount: number; currency: CurrencyCode; categoryId: string; note: string; day: DayKey },
  every: 'month' | 'week',
  id: string,
): RecurringRule {
  const d = parseDay(expense.day);
  const day = every === 'week' ? d.getDay() : d.getDate();
  return { id, amount: expense.amount, currency: expense.currency, categoryId: expense.categoryId, note: expense.note, every, day, next: nextAfter({ every, day }, expense.day) };
}

/** The dates that have fallen due by `today` (at most CATCH_UP), and the rule's next date after them. */
export function dueDates(rule: RecurringRule, today: DayKey): { dates: DayKey[]; next: DayKey } {
  const dates: DayKey[] = [];
  let next = rule.next;
  while (next <= today && dates.length < CATCH_UP) {
    dates.push(next);
    next = nextAfter(rule, next);
  }
  // Still behind after a very long gap: skip ahead to the first date after today.
  while (next <= today) next = nextAfter(rule, next);
  return { dates, next };
}

/** The fixed expense id for one occurrence of a rule. */
export const recurringExpenseId = (ruleId: string, day: DayKey) => `rec_${ruleId}_${day}`;

/** "Every month on the 5th", "Every week on Monday". */
export function describeRule(rule: Pick<RecurringRule, 'every' | 'day'>): string {
  if (rule.every === 'week') return `Every week on ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][rule.day] ?? 'the same day'}`;
  const n = rule.day;
  const suffix = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
  return n >= 29 ? `Every month on the ${n}${suffix} (or the last day)` : `Every month on the ${n}${suffix}`;
}

/** Rules read back from settings: anything malformed is dropped, so a bad row can't break the app. */
export function cleanRules(value: unknown): RecurringRule[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((r) => {
    if (!r || typeof r !== 'object') return [];
    const x = r as Record<string, unknown>;
    const next = typeof x.next === 'string' ? toDayKey(x.next) : null;
    const ok =
      typeof x.id === 'string' && Number.isSafeInteger(x.amount) && (x.amount as number) > 0 && typeof x.currency === 'string' && typeof x.categoryId === 'string' &&
      (x.every === 'month' || x.every === 'week') && Number.isInteger(x.day) && next !== null;
    return ok ? [{ id: x.id as string, amount: x.amount as number, currency: x.currency as CurrencyCode, categoryId: x.categoryId as string, note: typeof x.note === 'string' ? x.note : '', every: x.every as 'month' | 'week', day: x.day as number, next: next! }] : [];
  });
}
