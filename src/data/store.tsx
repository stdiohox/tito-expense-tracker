import * as Crypto from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import * as repo from '@/db/repo';
import { openDatabase } from '@/db/open';
import * as profile from '@/db/profile';
import type { SqlDb } from '@/db/sql';
import { STARTER_CATEGORIES } from '@/domain/categories';
import { monthKey, todayKey } from '@/domain/dates';
import { cleanRules, dueDates, recurringExpenseId, type RecurringRule } from '@/domain/recurring';
import type { AppearanceMode, Category, CurrencyCode, Expense, SetupMode } from '@/domain/types';
import { reportError } from '@/lib/report';
import { supabase } from '@/lib/supabase';

import { WriteQueue } from './write-queue';
import { syncOnce, type Exec } from './sync';

/*
 * The store: expo-sqlite on the device is where the data lives and the only thing screens read.
 * Screens never touch the database; they use the hooks here and in ./expenses.ts.
 *
 * - On launch the database opens and migrates; until then `ready` is false, and if it fails
 *   `error` is set and `retry()` tries again (the root layout shows a calm screen for both).
 * - Mutators are async. They resolve after the write is saved, so screens show toasts and move on
 *   only once it is; they reject if it fails, and nothing on screen changes.
 * - Writes go through one queue, one at a time, in the order they were made.
 * - Every write bumps `version`; the read hooks re-query when it changes.
 * - Categories, settings, sign-in state and setup progress are saved too (db/profile.ts) and
 *   read back on launch, so everything survives a restart. Signing out keeps the data on the
 *   phone; deleting the account wipes it.
 */

/** "Ada Obi", or whichever part is set; empty when neither is. */
export function fullName(s: Pick<Settings, 'firstName' | 'lastName'>): string {
  return [s.firstName, s.lastName].map((x) => x.trim()).filter(Boolean).join(' ');
}

/** The user's currencies: the main one first, then the optional second. */
export function chosenCurrencies(s: Pick<Settings, 'currency' | 'secondCurrency'>): CurrencyCode[] {
  return s.secondCurrency && s.secondCurrency !== s.currency ? [s.currency, s.secondCurrency] : [s.currency];
}

export type Settings = {
  /** Main currency: totals, budgets and new expenses start in it. */
  currency: CurrencyCode;
  /** Optional second currency, tracked separately and never converted; null when there is none. */
  secondCurrency: CurrencyCode | null;
  appearance: AppearanceMode;
  mode: SetupMode;
  reminderOn: boolean;
  reminderTime: string;
  /** A notification when a budget reaches 80% and 100% (once each a month). */
  budgetAlerts: boolean;
  /** Recurring expenses (domain/recurring.ts); synced, so every phone has them. */
  recurring: RecurringRule[];
  firstName: string;
  lastName: string;
  email: string;
};

/** A fresh account's settings. Deleting the account returns to these. */
export const DEFAULT_SETTINGS: Settings = {
  currency: 'NGN',
  secondCurrency: null,
  appearance: 'light',
  mode: 'track',
  reminderOn: true,
  reminderTime: '20:00',
  budgetAlerts: true,
  recurring: [],
  firstName: '',
  lastName: '',
  email: '',
};

type State = {
  categories: Category[];
  settings: Settings;
  signedIn: boolean;
  /**
   * The setup step a new account has reached (0, 1, 2), or null once setup is finished. Saved, so
   * closing the app mid-setup comes back to the same step. Redo setup from Settings doesn't use it.
   */
  setupStep: number | null;
  /** Remember me (device only): stay signed in after closing the app, and fill in this email next time. */
  remember: { on: boolean; email: string };
  /** App lock (device only): ask for Face ID / fingerprint when Pockitly opens. */
  lock: boolean;
};

export type Actions = {
  addExpense: (e: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Expense>;
  /** False when the expense was deleted meanwhile. */
  updateExpense: (e: Expense) => Promise<boolean>;
  /**
   * Soft delete: the expense disappears from every screen but stays as a tombstone, so a later
   * sync can pass the delete on. Resolves to the expense (for Undo), or undefined if it was
   * already gone. Every change also writes an outbox row, ready for sync (part B).
   */
  deleteExpense: (id: string) => Promise<Expense | undefined>;
  /** Undo: brings a deleted expense back, newer than its delete so a sync can't undo the Undo. */
  restoreExpense: (e: Expense) => Promise<void>;
  saveCategory: (c: Omit<Category, 'id'> & { id?: string }) => Promise<Category>;
  /** Shows the change at once and saves it; if saving fails, the saved value comes back and this rejects. */
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  /** `newAccount` starts setup at step 0 (it resumes there after a restart). */
  signIn: (options?: { newAccount?: boolean }) => Promise<void>;
  /** Remember me on this phone: whether to stay signed in after closing the app, and the email to fill in. */
  setRemember: (on: boolean, email: string) => Promise<void>;
  /** Turns the app lock on or off on this phone. */
  setLock: (on: boolean) => Promise<void>;
  /** Signs out. Everything stays on the phone; signing in again shows it. */
  signOut: () => Promise<void>;
  /** Saves how far a new account has got through setup; null when it's finished. */
  setSetupStep: (step: number | null) => Promise<void>;
  /** Wipes everything on the phone: expenses, categories, settings and the outbox. */
  deleteAccount: () => Promise<void>;
  /** Development only: replaces the expenses with 10,000 generated ones (see data/stress.ts). */
  loadStressData: () => Promise<void>;
  /**
   * Syncs with Supabase when someone is signed in and it is set up (data/sync.ts); then shows what
   * came down. Throws on a network or server error, for SyncRunner to retry.
   */
  syncNow: () => Promise<void>;
  /** Starts repeating an expense (its first occurrence is saved separately, as usual). */
  addRecurring: (rule: RecurringRule) => Promise<void>;
  /** Stops a recurring expense; the expenses it already added stay. */
  stopRecurring: (id: string) => Promise<void>;
  /** Adds every recurring expense that has fallen due. Resolves to how many were added. */
  runRecurring: () => Promise<number>;
};

type Status = { ready: boolean; error: Error | null; retry: () => void };

const StateCtx = createContext<State | null>(null);
const ActionsCtx = createContext<Actions | null>(null);
const StatusCtx = createContext<Status | null>(null);
/** The open database and the data version, for the read hooks in src/data only. */
const DbCtx = createContext<{ db: SqlDb; version: number } | null>(null);

export const newId = (): string => Crypto.randomUUID();

const freshState = (): State => ({
  categories: STARTER_CATEGORIES.map((c) => ({ ...c })),
  settings: { ...DEFAULT_SETTINGS },
  signedIn: false,
  setupStep: null,
  remember: { on: true, email: '' },
  lock: false,
});

/** Settings as saved, over the defaults. A missing or wrongly typed value keeps its default. */
function savedSettings(saved: Record<string, unknown>): Settings {
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
    const value = saved[key];
    const ok = key === 'secondCurrency' ? value === null || typeof value === 'string' : typeof value === typeof fallback;
    if (ok) settings[key] = value;
  }
  settings.recurring = cleanRules(saved.recurring);
  return applySettings(settings as Settings, {});
}

/** Everything the store keeps in memory, read from the database (writes the starter categories on first launch). */
async function readState(db: SqlDb): Promise<State> {
  await profile.seedCategories(db, STARTER_CATEGORIES, Date.now());
  const saved = profile.loadSettings(db);
  const remember = { on: saved.rememberMe !== false, email: typeof saved.rememberedEmail === 'string' ? saved.rememberedEmail : '' };
  // "Remember me" was off: closing the app signed you out (the data stays on the phone).
  const forgetSession = saved.signedIn === true && !remember.on;
  if (forgetSession) {
    await profile.saveSettings(db, { signedIn: false }, Date.now(), false);
    void supabase?.auth.signOut({ scope: 'local' }).catch(() => {});
  }
  return {
    categories: profile.loadCategories(db),
    settings: savedSettings(saved),
    signedIn: saved.signedIn === true && !forgetSession,
    setupStep: typeof saved.setupStep === 'number' ? saved.setupStep : null,
    remember,
    lock: saved.lockOn === true,
  };
}

function applySettings(current: Settings, patch: Partial<Settings>): Settings {
  const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  const settings: Settings = { ...current, ...defined };
  // The two currencies are always different: making the second one main clears the second.
  if (settings.secondCurrency === settings.currency) settings.secondCurrency = null;
  return settings;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<SqlDb | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>(freshState);
  const [version, setVersion] = useState(0);

  // Latest values for actions, which are built once.
  const dbRef = useRef<SqlDb | null>(null);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    openDatabase()
      .then(async (opened) => {
        const loaded = await readState(opened).catch(async (e: unknown) => {
          await opened.closeAsync().catch(() => {});
          throw e;
        });
        if (cancelled) return void opened.closeAsync().catch(() => {});
        dbRef.current = opened;
        setState(loaded);
        setDb(opened);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        reportError(e, { where: 'open database' });
        setError(e instanceof Error ? e : new Error(String(e)));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  const updateSettingsRef = useRef<(patch: Partial<Settings>) => Promise<void>>(() => Promise.resolve());

  // Actions are built once: their identities never change, so components that only write never
  // re-render when the data changes.
  const actions = useMemo<Actions>(() => {
    const queue = new WriteQueue();
    /** Runs writes one at a time; a failed write rejects its own promise but not the next one. */
    const write = <T,>(task: (db: SqlDb) => Promise<T>): Promise<T> =>
      queue.run(() => {
        const current = dbRef.current;
        if (!current) return Promise.reject(new Error('The database is not open'));
        return task(current);
      });
    const changed = () => setVersion((v) => v + 1);
    const setLocal = (patch: Partial<State>) => setState((s) => ({ ...s, ...patch }));
    const upsert = (list: Category[], category: Category) =>
      list.some((c) => c.id === category.id) ? list.map((c) => (c.id === category.id ? category : c)) : [...list, category];

    return {
      addExpense: (input) =>
        write(async (d) => {
          const now = Date.now();
          const expense: Expense = { ...input, id: newId(), createdAt: now, updatedAt: now };
          await repo.insertExpense(d, expense);
          changed();
          return expense;
        }),
      updateExpense: (e) =>
        write(async (d) => {
          const ok = await repo.updateExpense(d, { ...e, updatedAt: Date.now() });
          if (ok) changed();
          return ok;
        }),
      deleteExpense: (id) =>
        write(async (d) => {
          const removed = await repo.deleteExpense(d, id, Date.now());
          if (removed) changed();
          return removed;
        }),
      restoreExpense: (expense) =>
        write(async (d) => {
          if (await repo.restoreExpense(d, expense.id, Date.now())) changed();
        }),
      saveCategory: (input) =>
        write(async (d) => {
          const category: Category = { ...input, id: input.id ?? newId() };
          await profile.saveCategory(d, category, Date.now());
          setState((s) => ({ ...s, categories: upsert(s.categories, category) }));
          changed();
          return category;
        }),
      updateSettings: (patch) => {
        // Shown at once (a switch or picker never jumps back while it saves), then saved.
        setState((s) => ({ ...s, settings: applySettings(s.settings, patch) }));
        return write(async (d) => {
          const before = savedSettings(profile.loadSettings(d));
          const after = applySettings(before, patch);
          const diff = Object.fromEntries(Object.entries(after).filter(([k, v]) => v !== before[k as keyof Settings]));
          if (Object.keys(diff).length) await profile.saveSettings(d, diff, Date.now(), true);
        }).catch((e: unknown) => {
          // Not saved: show what is saved again.
          const current = dbRef.current;
          if (current) setState((s) => ({ ...s, settings: savedSettings(profile.loadSettings(current)) }));
          throw e;
        });
      },
      signIn: (options) =>
        write(async (d) => {
          const setupStep = options?.newAccount ? 0 : null;
          await profile.saveSettings(d, { signedIn: true, setupStep }, Date.now(), false);
          setLocal({ signedIn: true, setupStep });
        }),
      setRemember: (on, email) =>
        write(async (d) => {
          const remember = { on, email: on ? email.trim() : '' };
          await profile.saveSettings(d, { rememberMe: remember.on, rememberedEmail: remember.email }, Date.now(), false);
          setLocal({ remember });
        }),
      setLock: (on) =>
        write(async (d) => {
          await profile.saveSettings(d, { lockOn: on }, Date.now(), false);
          setLocal({ lock: on });
        }),
      signOut: () =>
        write(async (d) => {
          await profile.saveSettings(d, { signedIn: false }, Date.now(), false);
          setLocal({ signedIn: false });
        }),
      setSetupStep: (step) =>
        write(async (d) => {
          await profile.saveSettings(d, { setupStep: step }, Date.now(), false);
          setLocal({ setupStep: step });
        }),
      deleteAccount: () =>
        write(async (d) => {
          await repo.wipeAll(d);
          // Starter categories with no budget, and default settings: no name, email or preferences
          // survive account deletion.
          await profile.seedCategories(d, STARTER_CATEGORIES, Date.now());
          setState(freshState());
          changed();
        }),
      loadStressData: () =>
        write(async (d) => {
          // Inside `if (__DEV__)` so production builds fold the block away, require and all: the
          // generator never ships.
          if (__DEV__) {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const { makeStressExpenses } = require('./stress') as typeof import('./stress');
            const expenses = makeStressExpenses({
              lastMonth: monthKey(new Date()),
              main: stateRef.current.settings.currency,
              categoryIds: stateRef.current.categories.map((c) => c.id),
            });
            await repo.replaceAllExpenses(d, expenses);
            changed();
          }
        }),
      syncNow: async () => {
        if (!supabase || !stateRef.current.signedIn) return;
        const { data } = await supabase.auth.getSession();
        const userId = data.session?.user.id;
        if (!userId) return;
        const exec: Exec = (task) => write(task);
        const r = await syncOnce(exec, supabase, userId);
        if (r.pulled || r.skipped || r.switchedAccount) {
          // Show what came down: categories and settings in memory, and every list (version).
          const loaded = await write((d) => readState(d));
          setState((s) => ({ ...loaded, signedIn: s.signedIn, setupStep: s.setupStep }));
          changed();
        }
      },
      addRecurring: (rule) => updateSettingsRef.current({ recurring: [...stateRef.current.settings.recurring, rule] }),
      stopRecurring: (id) => updateSettingsRef.current({ recurring: stateRef.current.settings.recurring.filter((r) => r.id !== id) }),
      runRecurring: () =>
        write(async (d) => {
          const rules = savedSettings(profile.loadSettings(d)).recurring;
          if (!rules.length) return 0;
          const today = todayKey();
          const now = Date.now();
          let added = 0;
          let moved = false;
          const updated: RecurringRule[] = [];
          for (const r of rules) {
            const { dates, next } = dueDates(r, today);
            for (const day of dates) {
              const id = recurringExpenseId(r.id, day);
              if (repo.expenseExists(d, id)) continue; // already added here, by another phone, or deleted on purpose
              try {
                await repo.insertExpense(d, { id, amount: r.amount, currency: r.currency, categoryId: r.categoryId, day, note: r.note, createdAt: now, updatedAt: now });
                added += 1;
              } catch {
                // An occurrence this build can't store (an unknown currency, say) is skipped.
              }
            }
            if (next !== r.next) moved = true;
            updated.push({ ...r, next });
          }
          if (moved) {
            await profile.saveSettings(d, { recurring: updated }, now, true);
            setState((st) => ({ ...st, settings: { ...st.settings, recurring: updated } }));
          }
          if (added) changed();
          return added;
        }),
    };
  }, []);

  useEffect(() => {
    updateSettingsRef.current = actions.updateSettings;
  }, [actions]);
  const status = useMemo<Status>(() => ({ ready: db !== null, error, retry }), [db, error, retry]);
  const dbValue = useMemo(() => (db ? { db, version } : null), [db, version]);

  return (
    <StatusCtx.Provider value={status}>
      <ActionsCtx.Provider value={actions}>
        <StateCtx.Provider value={state}>
          <DbCtx.Provider value={dbValue}>{children}</DbCtx.Provider>
        </StateCtx.Provider>
      </ActionsCtx.Provider>
    </StatusCtx.Provider>
  );
}

export function useStore(): State {
  const s = useContext(StateCtx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

export function useActions(): Actions {
  const a = useContext(ActionsCtx);
  if (!a) throw new Error('useActions must be used inside StoreProvider');
  return a;
}

/** Whether the database is open (`ready`), failed to open (`error`), and a way to try again. */
export function useStoreStatus(): Status {
  const s = useContext(StatusCtx);
  if (!s) throw new Error('useStoreStatus must be used inside StoreProvider');
  return s;
}

/**
 * For the read hooks in src/data: the open database and the data version (it changes after every
 * write, so a query keyed on it re-runs). Only rendered once the database is ready.
 */
export function useDb(): { db: SqlDb; version: number } {
  const v = useContext(DbCtx);
  if (!v) throw new Error('useDb is only available once the database is open');
  return v;
}

export function useCategory(id: string | undefined): Category | undefined {
  const { categories } = useStore();
  return categories.find((c) => c.id === id);
}
