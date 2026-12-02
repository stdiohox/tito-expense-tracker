import { describe, expect, it } from '@jest/globals';

import type { MonthSummary } from '@/domain/summary';
import type { Category, Expense } from '@/domain/types';

import { csvField, expensesToCsv, monthReportHtml, plainAmount } from '../export';
import { parseTime, reminderTimes } from '../reminders';

const food = { id: 'food', name: 'Food & Groceries', icon: 'food', budget: null, builtIn: true } as Category;
const exp = (over: Partial<Expense>): Expense =>
  ({ id: 'e', amount: 450000, currency: 'NGN', categoryId: 'food', day: '2026-12-01', note: '', createdAt: 1, updatedAt: 1, ...over }) as Expense;

describe('CSV export', () => {
  it('writes amounts in normal money, with each currency’s decimals', () => {
    expect(plainAmount(450000, 'NGN')).toBe('4500.00');
    expect(plainAmount(1250, 'USD')).toBe('12.50');
    expect(plainAmount(5, 'USD')).toBe('0.05');
    expect(plainAmount(1200, 'JPY')).toBe('1200');
  });

  it('quotes commas, quotes and line breaks, and defuses spreadsheet formulas', () => {
    expect(csvField('plain')).toBe('plain');
    expect(csvField('rice, beans')).toBe('"rice, beans"');
    expect(csvField('a "big" lunch')).toBe('"a ""big"" lunch"');
    expect(csvField('two\nlines')).toBe('"two\nlines"');
    expect(csvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvField('-5')).toBe("'-5");
  });

  it('has a header, one row per expense, the category name, and opens right in Excel', () => {
    const csv = expensesToCsv([exp({ note: 'Lunch, Ikeja' }), exp({ id: 'f', amount: 1250, currency: 'USD', categoryId: 'gone' })], [food]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'Date,Category,Amount,Currency,Note',
      '2026-12-01,Food & Groceries,4500.00,NGN,"Lunch, Ikeja"',
      '2026-12-01,gone,12.50,USD,',
      '',
    ]);
  });
});

describe('PDF report', () => {
  const summary = {
    month: '2026-12',
    currency: 'NGN',
    total: 900000,
    count: 3,
    byCategory: [{ category: food, total: 900000, count: 3 }],
    otherCurrencies: [],
    perDay: [],
    cumulative: [],
  } as unknown as MonthSummary;

  it('shows the month, total, comparison, categories and budgets', () => {
    const html = monthReportHtml({
      month: '2026-12' as MonthSummary['month'],
      summary,
      lastMonthTotal: 600000,
      budgets: [{ category: food, spent: 900000, budget: 800000 }],
      name: 'Ada <Obi>',
    });
    expect(html).toContain('December 2026');
    expect(html).toContain('₦9,000');
    expect(html).toContain('50% more than last month');
    expect(html).toContain('Food &amp; Groceries');
    expect(html).toContain('₦1,000 over');
    expect(html).toContain('Ada &lt;Obi&gt;'); // escaped, never raw HTML
  });

  it('says so when the month is empty', () => {
    const html = monthReportHtml({ month: '2026-12' as MonthSummary['month'], summary: { ...summary, total: 0, count: 0, byCategory: [] }, lastMonthTotal: null, budgets: [], name: '' });
    expect(html).toContain('Nothing logged this month.');
  });
});

describe('daily reminder', () => {
  it('reads the time, falling back to 20:00', () => {
    expect(parseTime('07:30')).toEqual({ hour: 7, minute: 30 });
    expect(parseTime('25:00')).toEqual({ hour: 20, minute: 0 });
    expect(parseTime('soon')).toEqual({ hour: 20, minute: 0 });
  });

  it('schedules the next 14 evenings, skipping days already logged and times already past', () => {
    const now = new Date(2026, 11, 2, 21, 0); // 2 Dec, 21:00: today's 20:00 has passed
    const logged = new Set(['2026-12-04']);
    const times = reminderTimes(now, '20:00', (d) => logged.has(d));
    expect(times[0]).toEqual(new Date(2026, 11, 3, 20, 0));
    expect(times.some((t) => t.getDate() === 4)).toBe(false);
    expect(times.length).toBeLessThanOrEqual(14);
    expect(times.every((t) => t.getHours() === 20 && t.getMinutes() === 0)).toBe(true);
  });

  it('includes today when the time is still ahead and nothing is logged', () => {
    const now = new Date(2026, 11, 2, 9, 0);
    expect(reminderTimes(now, '20:00', () => false)[0]).toEqual(new Date(2026, 11, 2, 20, 0));
    expect(reminderTimes(now, '20:00', (d) => d === '2026-12-02')[0]).toEqual(new Date(2026, 11, 3, 20, 0));
  });
});
