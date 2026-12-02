import { describe, expect, it } from '@jest/globals';

import type { DayKey } from '../types';
import { CATCH_UP, cleanRules, describeRule, dueDates, nextAfter, recurringExpenseId, ruleFrom, type RecurringRule } from '../recurring';

const d = (s: string) => s as DayKey;
const rule = (over: Partial<RecurringRule>): RecurringRule => ({ id: 'r1', amount: 15_000_000, currency: 'NGN', categoryId: 'rent', note: 'Rent', every: 'month', day: 5, next: d('2026-12-05'), ...over });

describe('when a repeat comes next', () => {
  it('monthly: this month if still ahead, otherwise next month', () => {
    expect(nextAfter({ every: 'month', day: 5 }, d('2026-12-01'))).toBe('2026-12-05');
    expect(nextAfter({ every: 'month', day: 5 }, d('2026-12-05'))).toBe('2027-01-05');
  });

  it('monthly on the 31st falls on the last day of shorter months (and February)', () => {
    expect(nextAfter({ every: 'month', day: 31 }, d('2026-01-31'))).toBe('2026-02-28');
    expect(nextAfter({ every: 'month', day: 31 }, d('2026-02-28'))).toBe('2026-03-31');
    expect(nextAfter({ every: 'month', day: 31 }, d('2028-01-31'))).toBe('2028-02-29');
  });

  it('weekly: the same weekday, a week on', () => {
    // 2 Dec 2026 is a Wednesday (3).
    expect(nextAfter({ every: 'week', day: 3 }, d('2026-12-02'))).toBe('2026-12-09');
    expect(nextAfter({ every: 'week', day: 5 }, d('2026-12-02'))).toBe('2026-12-04');
    expect(nextAfter({ every: 'week', day: 1 }, d('2026-12-30'))).toBe('2027-01-04');
  });
});

describe('starting a repeat from an expense', () => {
  it('uses the expense’s day, and the expense itself is the first one', () => {
    const r = ruleFrom({ amount: 500_000, currency: 'NGN', categoryId: 'airtime', note: 'Data', day: d('2026-12-02') }, 'month', 'x');
    expect(r).toEqual(expect.objectContaining({ every: 'month', day: 2, next: '2027-01-02' }));
    expect(ruleFrom({ amount: 1, currency: 'NGN', categoryId: 'food', note: '', day: d('2026-12-02') }, 'week', 'y')).toEqual(expect.objectContaining({ day: 3, next: '2026-12-09' }));
  });
});

describe('what has fallen due', () => {
  it('nothing before the next date', () => {
    expect(dueDates(rule({}), d('2026-12-04'))).toEqual({ dates: [], next: '2026-12-05' });
  });

  it('the day it is due, then moves on', () => {
    expect(dueDates(rule({}), d('2026-12-05'))).toEqual({ dates: ['2026-12-05'], next: '2027-01-05' });
  });

  it('catches up after time away, at most 12 at once, then jumps past today', () => {
    const r = dueDates(rule({ next: d('2025-01-05') }), d('2026-12-10'));
    expect(r.dates).toHaveLength(CATCH_UP);
    expect(r.dates[0]).toBe('2025-01-05');
    expect(r.next > '2026-12-10').toBe(true);
  });

  it('gives each occurrence a fixed id, so two phones add it once', () => {
    expect(recurringExpenseId('r1', d('2026-12-05'))).toBe('rec_r1_2026-12-05');
  });
});

describe('reading rules back', () => {
  it('drops anything malformed', () => {
    expect(cleanRules('nope')).toEqual([]);
    expect(cleanRules([rule({}), { id: 'bad' }, { ...rule({}), amount: -5 }, { ...rule({}), next: '2026-13-40' }])).toEqual([rule({})]);
  });

  it('describes a rule in words', () => {
    expect(describeRule({ every: 'month', day: 1 })).toBe('Every month on the 1st');
    expect(describeRule({ every: 'month', day: 22 })).toBe('Every month on the 22nd');
    expect(describeRule({ every: 'month', day: 31 })).toBe('Every month on the 31st (or the last day)');
    expect(describeRule({ every: 'week', day: 1 })).toBe('Every week on Monday');
  });
});
