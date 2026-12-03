import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useActions, useStore } from './store';

/**
 * Adds recurring expenses that have fallen due: on launch, when the app comes back to the
 * foreground, and when the rules change. Signed in only. Renders nothing.
 */
export function RecurringRunner() {
  const { signedIn, settings } = useStore();
  const { runRecurring } = useActions();
  const count = settings.recurring.length;
  const nexts = settings.recurring.map((r) => r.next).join(',');

  useEffect(() => {
    if (signedIn && count) void runRecurring().catch(() => {});
  }, [signedIn, count, nexts, runRecurring]);

  useEffect(() => {
    if (!signedIn) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void runRecurring().catch(() => {});
    });
    return () => sub.remove();
  }, [signedIn, runRecurring]);

  return null;
}
