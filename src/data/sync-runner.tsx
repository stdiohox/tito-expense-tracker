import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { isSupabaseConfigured } from '@/lib/supabase';

import { useActions, useDb, useStore } from './store';
import { backoff, hasPending } from './sync';

/** How long after a change on this phone it is sent (several quick changes go up together). */
const AFTER_CHANGE_MS = 3_000;

/**
 * Decides when to sync, while someone is signed in and Supabase is set up: right away (after
 * sign-in or launch), whenever the app comes back to the foreground, a few seconds after a change
 * on this phone, and after a failure with a growing wait (1 s … 5 minutes). One sync at a time.
 * Renders nothing.
 */
export function SyncRunner() {
  const { signedIn } = useStore();
  const { syncNow } = useActions();
  const { db, version } = useDb();
  const running = useRef(false);
  const again = useRef(false);
  const failures = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The latest `run`, for its own retries (a callback can't name itself while it's being declared). */
  const runRef = useRef<() => void>(() => {});
  const active = isSupabaseConfigured && signedIn;

  const run = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    try {
      await syncNow();
      failures.current = 0;
    } catch {
      // Offline or the server is busy: the data is safe on the phone; try again later.
      failures.current += 1;
      timer.current = setTimeout(() => runRef.current(), backoff(failures.current));
    } finally {
      running.current = false;
      if (again.current) {
        again.current = false;
        runRef.current();
      }
    }
  }, [syncNow]);

  useEffect(() => {
    runRef.current = () => void run();
  }, [run]);

  // On sign-in and launch.
  useEffect(() => {
    if (active) void run();
  }, [active, run]);

  // Back in the foreground.
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void run();
    });
    return () => sub.remove();
  }, [active, run]);

  // A few seconds after a change on this phone (only if something is waiting to go up).
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    hasPending(db)
      .then((pending) => {
        if (cancelled || !pending || failures.current > 0) return;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => void run(), AFTER_CHANGE_MS);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active, db, version, run]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return null;
}
