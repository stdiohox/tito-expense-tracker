import { describe, expect, it } from '@jest/globals';

import type { DayKey, MonthKey } from '../types';
import { alertLevel, budgetPace, newAlerts } from '../budget-pace';

const dec = '2026-12' as MonthKey;
const day = (d: string) => d as DayKey;

describe('budget pace', () => {
  it('puts the even-pace marker where today falls in the month', () => {
    const p = budgetPace(0, 31_000, dec, day('2026-12-10'))!;
    expect(p.fraction).toBeCloseTo(10 / 31);
    expect(p.expectedByNow).toBe(10_000);
  });

  it('is on track up to 10% past an even pace, ahead beyond it, over past the budget', () => {
    expect(budgetPace(10_900, 31_000, dec, day('2026-12-10'))!.status).toBe('on_track');
    expect(budgetPace(11_100, 31_000, dec, day('2026-12-10'))!.status).toBe('ahead');
    expect(budgetPace(31_001, 31_000, dec, day('2026-12-10'))!.status).toBe('over');
    expect(budgetPace(0, 31_000, dec, day('2026-12-01'))!.status).toBe('on_track');
  });

  it('has no pace for a past month or a zero budget', () => {
    expect(budgetPace(5_000, 31_000, '2026-11' as MonthKey, day('2026-12-10'))).toBeNull();
    expect(budgetPace(5_000, 0, dec, day('2026-12-10'))).toBeNull();
  });
});

describe('budget alerts', () => {
  const b = (spent: number) => ({ categoryId: 'food', name: 'Food', spent, budget: 10_000, currency: 'NGN', left: '₦X', over: '₦Y' });

  it('reaches 80% and 100%', () => {
    expect(alertLevel(7_999, 10_000)).toBe(0);
    expect(alertLevel(8_000, 10_000)).toBe(80);
    expect(alertLevel(10_000, 10_000)).toBe(100);
  });

  it('sends each level once a month, and 100% after 80%', () => {
    expect(newAlerts([b(8_500)], {}, dec).map((a) => a.level)).toEqual([80]);
    expect(newAlerts([b(8_500)], { '2026-12:food:NGN': 80 }, dec)).toEqual([]);
    expect(newAlerts([b(12_000)], { '2026-12:food:NGN': 80 }, dec)).toEqual([
      expect.objectContaining({ level: 100, title: 'Food: budget reached', body: expect.stringContaining('₦Y over') }),
    ]);
    expect(newAlerts([b(12_000)], { '2026-12:food:NGN': 100 }, dec)).toEqual([]);
    // A new month starts again.
    expect(newAlerts([b(8_500)], { '2026-11:food:NGN': 100 }, dec).map((a) => a.level)).toEqual([80]);
  });
});
