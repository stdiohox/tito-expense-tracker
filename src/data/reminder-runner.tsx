import { useEffect } from 'react';
import { AppState } from 'react-native';

import { hasExpenseOn } from '@/db/repo';
import { scheduleReminders } from '@/lib/reminders';

import { useDb, useStore } from './store';

/**
 * Keeps the daily reminder in step: on launch, back in the foreground, after every change (a day
 * you log on goes quiet) and when the setting changes. Signed out, there are no reminders.
 * Renders nothing.
 */
export function ReminderRunner() {
  const { signedIn, settings } = useStore();
  const { db, version } = useDb();
  const on = signedIn && settings.reminderOn;
  const time = settings.reminderTime;

  useEffect(() => {
    void scheduleReminders(on, time, (day) => hasExpenseOn(db, day));
  }, [on, time, db, version]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void scheduleReminders(on, time, (day) => hasExpenseOn(db, day));
    });
    return () => sub.remove();
  }, [on, time, db]);

  return null;
}
