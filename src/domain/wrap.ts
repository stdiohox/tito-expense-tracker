import type { SpendGroup } from './summary';
import type { Category, CategoryIcon, CurrencyCode, DayKey, Expense, MonthKey } from './types';

/*
 * Year Wrapped: a person's year of spending and budgets as a short story, worked out from the year's
 * totals (repo.yearGroups). Pure, so the tests check it. Money is in one currency at a time and never
 * converted; habits (days logged, streaks) count every currency.
 */

export type YearWrap = {
  year: number;
  currency: CurrencyCode;
  total: number;
  count: number;
  /** Average over the months that have passed (or all 12 for a past year). */
  perMonth: number;
  /** Change against last year's total in this currency, in %, or null with nothing to compare. */
  vsLastYear: number | null;
  months: { month: MonthKey; total: number }[];
  biggestMonth: { month: MonthKey; total: number } | null;
  quietestMonth: { month: MonthKey; total: number } | null;
  categories: { category: Category; total: number; share: number; count: number }[];
  biggest: Expense | null;
  daysLogged: number;
  longestStreak: number;
  /** 0 = Sunday … 6 = Saturday: the day of the week with the most payments. */
  busiestWeekday: number | null;
  /** Budget-months kept (a budgeted category that stayed within its budget in a month), against today's budgets. */
  budgets: { kept: number; tracked: number; bestCategory: Category | null } | null;
  others: { currency: CurrencyCode; total: number }[];
  persona: Persona;
};

export type Persona = { title: string; line: string };

const PERSONAS: Partial<Record<CategoryIcon, Persona>> = {
  food: { title: 'The Foodie', line: 'Good food was the year’s headline.' },
  rent: { title: 'The Homemaker', line: 'Keeping a roof over your head came first.' },
  transport: { title: 'The Commuter', line: 'Always on the move.' },
  bills: { title: 'The Bill Slayer', line: 'Lights on, bills paid, every month.' },
  airtime: { title: 'The Always-Online', line: 'Data and airtime kept you connected.' },
  family: { title: 'The Provider', line: 'Your family was your biggest investment.' },
  faith: { title: 'The Giver', line: 'Generous all year round.' },
  personal: { title: 'The Self-Care Pro', line: 'You took care of you.' },
  health: { title: 'The Wellness Pro', line: 'Health came first this year.' },
  entertainment: { title: 'The Fun Seeker', line: 'You made time to enjoy life.' },
  shopping: { title: 'The Shopper', line: 'You knew what you wanted, and got it.' },
  savings: { title: 'The Saver', line: 'Building something for later.' },
  education: { title: 'The Learner', line: 'You invested in what you know.' },
  gift: { title: 'The Gifter', line: 'Other people’s smiles mattered to you.' },
};
const ALL_ROUNDER: Persona = { title: 'The All-Rounder', line: 'A bit of everything, nothing out of hand.' };
const FRESH_START: Persona = { title: 'The Fresh Starter', line: 'Every money story starts with the first entry.' };

const weekday = (d: DayKey) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day)).getUTCDay();
};
const nextDay = (d: DayKey): DayKey => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day + 1)).toISOString().slice(0, 10) as DayKey;
};

export function yearWrap(input: {
  year: number;
  currency: CurrencyCode;
  groups: readonly SpendGroup[];
  lastYear: readonly SpendGroup[];
  categories: readonly Category[];
  biggest?: Expense | null;
  /** Today's month: months after it don't count yet (a year in progress). */
  thisMonth: MonthKey;
}): YearWrap {
  const { year, currency, groups, lastYear, categories, thisMonth } = input;
  const mine = groups.filter((g) => g.currency === currency);
  const total = mine.reduce((s, g) => s + g.total, 0);
  const count = mine.reduce((s, g) => s + g.count, 0);

  const allMonths = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}` as MonthKey);
  const passed = allMonths.filter((m) => m <= thisMonth);
  const byMonth = new Map<MonthKey, number>();
  for (const g of mine) {
    const m = g.day.slice(0, 7) as MonthKey;
    byMonth.set(m, (byMonth.get(m) ?? 0) + g.total);
  }
  const months = allMonths.map((month) => ({ month, total: byMonth.get(month) ?? 0 }));
  const spent = months.filter((m) => m.total > 0);
  const biggestMonth = spent.length ? spent.reduce((a, b) => (b.total > a.total ? b : a)) : null;
  const quietestMonth = spent.length > 1 ? spent.reduce((a, b) => (b.total < a.total ? b : a)) : null;

  const catById = new Map(categories.map((k) => [k.id, k]));
  const byCat = new Map<string, { total: number; count: number }>();
  for (const g of mine) {
    const c = byCat.get(g.categoryId) ?? { total: 0, count: 0 };
    c.total += g.total;
    c.count += g.count;
    byCat.set(g.categoryId, c);
  }
  const cats = [...byCat]
    .filter(([id]) => catById.has(id))
    .map(([id, v]) => ({ category: catById.get(id)!, total: v.total, count: v.count, share: total > 0 ? v.total / total : 0 }))
    .sort((a, b) => b.total - a.total);

  // Habits: every currency counts as "logged".
  const days = [...new Set(groups.map((g) => g.day))].sort();
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && nextDay(days[i - 1]) === days[i] ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  const perWeekday = Array<number>(7).fill(0);
  for (const g of groups) perWeekday[weekday(g.day)] += g.count;
  const busiestWeekday = groups.length ? perWeekday.indexOf(Math.max(...perWeekday)) : null;

  const lastTotal = lastYear.filter((g) => g.currency === currency).reduce((s, g) => s + g.total, 0);
  const vsLastYear = lastTotal > 0 && total > 0 ? Math.round(((total - lastTotal) / lastTotal) * 100) : null;

  // Budgets, against today's budgets, for each month from the first one with spending to now.
  const budgeted = categories.filter((k) => !k.hidden && k.budget !== null && k.budget > 0 && k.budgetCurrency === currency);
  const firstSpent = spent[0]?.month;
  const budgetMonths = firstSpent ? passed.filter((m) => m >= firstSpent) : [];
  let budgets: YearWrap['budgets'] = null;
  if (budgeted.length && budgetMonths.length) {
    const spentIn = new Map<string, number>();
    for (const g of mine) {
      const key = `${g.categoryId}|${g.day.slice(0, 7)}`;
      spentIn.set(key, (spentIn.get(key) ?? 0) + g.total);
    }
    let kept = 0;
    let best: { category: Category; kept: number } | null = null;
    for (const k of budgeted) {
      const keptHere = budgetMonths.filter((m) => (spentIn.get(`${k.id}|${m}`) ?? 0) <= k.budget!).length;
      kept += keptHere;
      if (!best || keptHere > best.kept) best = { category: k, kept: keptHere };
    }
    budgets = { kept, tracked: budgeted.length * budgetMonths.length, bestCategory: best?.category ?? null };
  }

  const otherTotals = new Map<CurrencyCode, number>();
  for (const g of groups) if (g.currency !== currency) otherTotals.set(g.currency, (otherTotals.get(g.currency) ?? 0) + g.total);

  const top = cats[0];
  const persona = !top ? FRESH_START : top.share < 0.25 ? ALL_ROUNDER : (PERSONAS[top.category.icon] ?? ALL_ROUNDER);
  const monthsCounted = Math.max(1, passed.length);

  return {
    year,
    currency,
    total,
    count,
    perMonth: Math.round(total / monthsCounted),
    vsLastYear,
    months,
    biggestMonth,
    quietestMonth,
    categories: cats,
    biggest: input.biggest ?? null,
    daysLogged: days.length,
    longestStreak,
    busiestWeekday,
    budgets,
    others: [...otherTotals].map(([c, t]) => ({ currency: c, total: t })).sort((a, b) => b.total - a.total),
    persona,
  };
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
