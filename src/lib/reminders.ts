import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import { dayKey } from '@/domain/dates';

/*
 * The daily reminder: "A nudge at 20:00 if you haven't logged anything that day". A repeating
 * alarm can't skip a day, so instead the next DAYS_AHEAD evenings are scheduled one by one, leaving
 * out any day that already has an expense. ReminderRunner reschedules on launch, when the app comes
 * back, after every change and when the setting changes, so a day you log on goes quiet.
 * Local notifications only (they work in Expo Go and need no server). Not on the web.
 */

export const DAYS_AHEAD = 14;
const PREFIX = 'tet-reminder-';
const CHANNEL = 'reminders';

const supported = Platform.OS === 'ios' || Platform.OS === 'android';

if (supported) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
    });
  } catch {
    // No notifications on this build; the reminder just stays quiet.
  }
}

/** "20:00" → { hour: 20, minute: 0 }; anything odd falls back to 20:00. */
export function parseTime(t: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  const hour = m ? Number(m[1]) : 20;
  const minute = m ? Number(m[2]) : 0;
  return hour >= 0 && hour < 24 && minute >= 0 && minute < 60 ? { hour, minute } : { hour: 20, minute: 0 };
}

/** The moments to remind at: the next `days` evenings at `time`, skipping past times and days already logged. */
export function reminderTimes(now: Date, time: string, loggedOn: (day: string) => boolean, days = DAYS_AHEAD): Date[] {
  const { hour, minute } = parseTime(time);
  const out: Date[] = [];
  for (let i = 0; i < days + 1 && out.length < days; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    if (at.getTime() <= now.getTime()) continue;
    if (loggedOn(dayKey(at))) continue;
    out.push(at);
  }
  return out;
}

/** Asks for permission to show notifications. True when allowed. */
export async function askPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.ios?.status === IosAuthorizationStatus.PROVISIONAL) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted || asked.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  } catch {
    return false;
  }
}

async function cancelOurs(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/** Shows a notification now (budget alerts). Quietly does nothing without permission. */
export async function notifyNow(title: string, body: string): Promise<void> {
  if (!supported) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.ios?.status !== IosAuthorizationStatus.PROVISIONAL) return;
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    // No notifications on this build.
  }
}

/**
 * Brings the scheduled reminders in line with the setting: none when off (or no permission),
 * otherwise the next evenings without an expense. Never throws.
 */
export async function scheduleReminders(on: boolean, time: string, loggedOn: (day: string) => boolean, now: Date = new Date()): Promise<number> {
  if (!supported) return 0;
  try {
    await cancelOurs();
    if (!on) return 0;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.ios?.status !== IosAuthorizationStatus.PROVISIONAL) return 0;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Daily reminder', importance: AndroidImportance.DEFAULT });
    }
    const times = reminderTimes(now, time, loggedOn);
    for (const at of times) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX}${dayKey(at)}`,
        content: { title: 'Anything to log today?', body: 'Add what you spent today. It takes a few seconds.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, ...(Platform.OS === 'android' ? { channelId: CHANNEL } : null) },
      });
    }
    return times.length;
  } catch {
    return 0;
  }
}
