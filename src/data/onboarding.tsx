import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { STARTER_CATEGORIES } from '@/domain/categories';
import type { Category, CurrencyCode, SetupMode } from '@/domain/types';

import type { Actions, Settings } from './store';

/*
 * The onboarding quiz (welcome → quiz → your TET → what people say → create account). Answers live
 * in memory until the account is created; then applyOnboarding turns them into settings and
 * categories, and the old three-step setup is skipped. Signing in to an existing account ignores
 * them. Nothing here is required: every question can be skipped.
 */

export type Goal = 'track' | 'budget' | 'save' | 'cut';
export type Investing = 'yes' | 'later' | 'no';

export type OnboardingAnswers = {
  goal: Goal | null;
  /** Starter category ids the person spends on; empty means "show them all". */
  categories: string[];
  currency: CurrencyCode | null;
  investing: Investing | null;
};

export const NO_ANSWERS: OnboardingAnswers = { goal: null, categories: [], currency: null, investing: null };

type Ctx = {
  answers: OnboardingAnswers;
  set: (patch: Partial<OnboardingAnswers>) => void;
  reset: () => void;
};

const OnboardingCtx = createContext<Ctx | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<OnboardingAnswers>(NO_ANSWERS);
  const value = useMemo<Ctx>(
    () => ({
      answers,
      set: (patch) => setAnswers((a) => ({ ...a, ...patch })),
      reset: () => setAnswers(NO_ANSWERS),
    }),
    [answers],
  );
  return <OnboardingCtx.Provider value={value}>{children}</OnboardingCtx.Provider>;
}

export function useOnboarding(): Ctx {
  const v = useContext(OnboardingCtx);
  if (!v) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return v;
}

export const hasAnswers = (a: OnboardingAnswers): boolean => a.goal !== null || a.categories.length > 0 || a.currency !== null || a.investing !== null;

/** Budgets are the point for "stick to a budget", "save" and "spend less"; "just track" keeps them optional. */
export const modeFor = (goal: Goal | null): SetupMode => (goal === null || goal === 'track' ? 'track' : 'budgets');

/** The settings the answers set (only what was answered). */
export function settingsFrom(a: OnboardingAnswers): Partial<Settings> {
  return {
    ...(a.currency ? { currency: a.currency, secondCurrency: null } : null),
    ...(a.goal ? { mode: modeFor(a.goal) } : null),
    ...(a.investing ? { investing: a.investing } : null),
  };
}

/** Starter categories shown or hidden by the answers; an empty pick leaves them all shown. */
export function categoriesFrom(a: OnboardingAnswers, current: Category[] = STARTER_CATEGORIES): Category[] {
  if (!a.categories.length) return [];
  const picked = new Set(a.categories);
  return current.filter((c) => c.builtIn).flatMap((c) => {
    const hidden = !picked.has(c.id);
    return hidden === !!c.hidden ? [] : [{ ...c, hidden }];
  });
}

/** After a new account is created: applies the answers and marks setup done. */
export async function applyOnboarding(
  a: OnboardingAnswers,
  actions: Pick<Actions, 'updateSettings' | 'saveCategory' | 'setSetupStep'>,
  current: Category[],
): Promise<void> {
  const settings = settingsFrom(a);
  if (Object.keys(settings).length) await actions.updateSettings(settings);
  for (const c of categoriesFrom(a, current)) await actions.saveCategory(c);
  await actions.setSetupStep(null);
}
