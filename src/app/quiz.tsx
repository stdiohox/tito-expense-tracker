import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, AccessibilityInfo, View } from 'react-native';

import { IconDisc } from '@/components/icon-disc';
import { OnboardingFrame, TapCard } from '@/components/onboarding';
import { T } from '@/components/text';
import { useOnboarding, type Goal, type Investing } from '@/data/onboarding';
import { STARTER_CATEGORIES } from '@/domain/categories';
import { currencyInfo } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';

const GOALS: { key: Goal; title: string; text: string }[] = [
  { key: 'track', title: 'See where my money goes', text: 'Log what I spend and see my month' },
  { key: 'budget', title: 'Stick to a budget', text: 'Set limits and keep to them' },
  { key: 'save', title: 'Save for something', text: 'Spend less so I can put money aside' },
  { key: 'cut', title: 'Spend less on one thing', text: 'Food, data, outings… I know my weak spot' },
];

const CURRENCIES: CurrencyCode[] = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES'];

const INVESTING: { key: Investing; title: string; text: string }[] = [
  { key: 'yes', title: 'Yes, show me', text: 'Learn the basics and track what I invest' },
  { key: 'later', title: 'Maybe later', text: 'Get my spending in order first' },
  { key: 'no', title: 'Not for me', text: 'Just the expense tracker' },
];

const STEPS = 4;

/**
 * The onboarding quiz: four questions, one screen each, big tap cards and a progress bar. Every
 * question can be skipped; the answers shape the account once it is created (data/onboarding.tsx).
 */
export default function Quiz() {
  const { answers, set } = useOnboarding();
  const [step, setStep] = useState(1);

  const go = (next: number) => {
    if (next > STEPS) return router.push('/your-tet');
    if (next < 1) return router.back();
    setStep(next);
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(`Question ${next} of ${STEPS}`);
  };
  const back = () => go(step - 1);
  const next = () => go(step + 1);

  if (step === 1) {
    return (
      <OnboardingFrame step={1} steps={STEPS} title="What do you want from TET?" subtitle="Pick the one that fits best." onBack={back} onSkip={next} button={{ label: 'Continue', onPress: next, disabled: !answers.goal }}>
        <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
          {GOALS.map((g) => (
            <TapCard key={g.key} title={g.title} subtitle={g.text} selected={answers.goal === g.key} onPress={() => set({ goal: g.key })} />
          ))}
        </View>
      </OnboardingFrame>
    );
  }

  if (step === 2) {
    const picked = new Set(answers.categories);
    const toggle = (id: string) => set({ categories: picked.has(id) ? answers.categories.filter((x) => x !== id) : [...answers.categories, id] });
    return (
      <OnboardingFrame
        step={2}
        steps={STEPS}
        title="Where does your money mostly go?"
        subtitle="Pick as many as you like. They become your one-tap Quick add."
        onBack={back}
        onSkip={next}
        button={{ label: answers.categories.length ? `Continue with ${answers.categories.length}` : 'Continue', onPress: next, disabled: !answers.categories.length }}>
        {STARTER_CATEGORIES.map((cat) => (
          <TapCard key={cat.id} compact multi title={cat.name} leading={<IconDisc icon={cat.icon} size={36} />} selected={picked.has(cat.id)} onPress={() => toggle(cat.id)} />
        ))}
      </OnboardingFrame>
    );
  }

  if (step === 3) {
    return (
      <OnboardingFrame step={3} steps={STEPS} title="Which currency do you spend in most?" subtitle="You can add a second one, or pick another, in Settings." onBack={back} onSkip={next} button={{ label: 'Continue', onPress: next, disabled: !answers.currency }}>
        <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
          {CURRENCIES.map((code) => {
            const info = currencyInfo(code);
            return (
              <TapCard
                key={code}
                compact
                title={`${code} · ${info.name}`}
                subtitle={info.country}
                leading={
                  <T variant="title" accessibilityElementsHidden importantForAccessibility="no">
                    {info.flag}
                  </T>
                }
                selected={answers.currency === code}
                onPress={() => set({ currency: code })}
              />
            );
          })}
        </View>
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame step={4} steps={STEPS} title="Interested in growing your money?" subtitle="We’re adding investing guides and a way to track what you invest." onBack={back} onSkip={next} button={{ label: 'See my TET', onPress: next, disabled: !answers.investing }}>
      <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
        {INVESTING.map((o) => (
          <TapCard key={o.key} title={o.title} subtitle={o.text} selected={answers.investing === o.key} onPress={() => set({ investing: o.key })} />
        ))}
      </View>
    </OnboardingFrame>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
