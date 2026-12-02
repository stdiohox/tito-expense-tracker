import { budgetFor, pace, type MonthSummary } from '@/domain/summary';
import { daysInMonth, monthName } from '@/domain/dates';
import { currencyInfo } from '@/domain/money';
import type { Category, DayKey, SetupMode } from '@/domain/types';
import { supabase } from '@/lib/supabase';

/*
 * AI spending insights (the `insights` Edge Function, which asks Claude). The app sends only this
 * month's numbers: category names and totals, last month's, budgets and the pace. Never notes,
 * names, emails or single expenses. Amounts go in normal money (₦4,500 → 4500), as the prompt says.
 */

export type Insight = { kind: 'praise' | 'heads_up' | 'tip'; text: string };
export type InsightsResult = { ok: true; insights: Insight[] } | { ok: false; message: string };

export type InsightInput = {
  monthName: string;
  currencySymbol: string;
  currencyName: string;
  dayOfMonth: number;
  daysInMonth: number;
  total: number;
  lastMonthTotal: number;
  lastMonthByThisDay: number | null;
  goal: string;
  categories: { name: string; total: number; lastMonth: number; budget: number | null }[];
};

/** This month's numbers, ready to send (pure, so tests check exactly what leaves the phone). */
export function insightInput(now: MonthSummary, before: MonthSummary, today: DayKey, categories: readonly Category[], mode: SetupMode): InsightInput {
  const cur = now.currency;
  const info = currencyInfo(cur);
  const major = (minor: number) => minor / 10 ** info.decimals;
  const p = pace(now, before, today);
  const lastBy = new Map(before.byCategory.map((b) => [b.category.id, b.total]));
  const seen = new Set<string>();
  const lines = now.byCategory.map((b) => {
    seen.add(b.category.id);
    const budget = budgetFor(b.category, cur);
    return { name: b.category.name, total: major(b.total), lastMonth: major(lastBy.get(b.category.id) ?? 0), budget: budget === null ? null : major(budget) };
  });
  // Budgeted categories with nothing spent yet count too ("₦0 of ₦20,000 on Transport").
  for (const c of categories) {
    if (seen.has(c.id) || c.hidden) continue;
    const budget = budgetFor(c, cur);
    if (budget !== null) lines.push({ name: c.name, total: 0, lastMonth: major(lastBy.get(c.id) ?? 0), budget: major(budget) });
  }
  return {
    monthName: monthName(now.month),
    currencySymbol: info.symbol,
    currencyName: info.name,
    dayOfMonth: p?.day ?? now.cumulative.length,
    daysInMonth: daysInMonth(now.month),
    total: major(now.total),
    lastMonthTotal: major(before.total),
    lastMonthByThisDay: p ? major(p.lastMonthByNow) : null,
    goal: mode === 'track' ? 'see where money goes' : 'stick to budgets',
    categories: lines.slice(0, 30),
  };
}

const MESSAGES: Record<string, string> = {
  daily_limit: 'You’ve had today’s insights. Come back tomorrow for fresh ones.',
  not_signed_in: 'Sign in again to get insights.',
  not_configured: 'Insights aren’t switched on yet.',
  busy: 'Insights are busy right now. Try again in a minute.',
};

/** Asks the insights function. Never throws. */
export async function requestInsights(input: InsightInput, client = supabase): Promise<InsightsResult> {
  if (!client) return { ok: false, message: 'Insights need an account. Sign in to get them.' };
  try {
    const { data, error } = await client.functions.invoke('insights', { body: input });
    if (error) {
      let code = '';
      const ctx = (error as { context?: unknown }).context;
      if (ctx && typeof (ctx as Response).json === 'function') {
        try {
          code = ((await (ctx as Response).json()) as { error?: string }).error ?? '';
        } catch {
          code = '';
        }
      }
      return { ok: false, message: MESSAGES[code] ?? 'Insights couldn’t be made. Check your connection and try again.' };
    }
    const insights = ((data as { insights?: Insight[] } | null)?.insights ?? []).filter((i) => i && typeof i.text === 'string');
    return insights.length ? { ok: true, insights } : { ok: false, message: 'No insights this time. Try again later.' };
  } catch {
    return { ok: false, message: 'Insights couldn’t be made. Check your connection and try again.' };
  }
}
