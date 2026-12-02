import { useEffect } from 'react';

import * as profile from '@/db/profile';
import { categoryTotal } from '@/db/repo';
import { newAlerts } from '@/domain/budget-pace';
import { monthKey } from '@/domain/dates';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { notifyNow } from '@/lib/reminders';

import { useDb, useStore } from './store';

/** Device-only bookkeeping: the highest alert already sent per budget this month. Never synced. */
const SENT = 'budgetAlertsSent';

/**
 * Budget alerts: a notification when a budget reaches 80%, and again at 100%, once each per month.
 * Checked after every change (and on launch). Signed in, with the setting on and notifications
 * allowed; otherwise quiet. Renders nothing.
 */
export function BudgetAlertRunner() {
  const { signedIn, settings, categories } = useStore();
  const { db, version } = useDb();
  const on = signedIn && settings.budgetAlerts;

  useEffect(() => {
    if (!on) return;
    const month = monthKey(new Date());
    const budgets = categories.flatMap((c) => {
      if (c.hidden || c.budget === null) return [];
      const currency = (c.budgetCurrency ?? settings.currency) as CurrencyCode;
      const spent = categoryTotal(db, c.id, currency, month);
      return [
        {
          categoryId: c.id,
          name: c.name,
          spent,
          budget: c.budget,
          currency,
          left: formatMoney(Math.max(0, c.budget - spent), currency),
          over: formatMoney(Math.max(0, spent - c.budget), currency),
        },
      ];
    });
    const saved = profile.loadSettings(db)[SENT];
    const sent: Record<string, number> = saved && typeof saved === 'object' ? { ...(saved as Record<string, number>) } : {};
    const alerts = newAlerts(budgets, sent, month);
    if (!alerts.length) return;
    void (async () => {
      for (const a of alerts) {
        await notifyNow(a.title, a.body);
        sent[a.key] = a.level;
      }
      // Keep only this month's entries.
      const kept = Object.fromEntries(Object.entries(sent).filter(([k]) => k.startsWith(`${month}:`)));
      await profile.saveSettings(db, { [SENT]: kept }, Date.now(), false).catch(() => {});
    })();
  }, [on, db, version, categories, settings.currency]);

  return null;
}
