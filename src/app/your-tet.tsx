import { router } from 'expo-router';
import { View } from 'react-native';

import { IconDisc } from '@/components/icon-disc';
import { OnboardingFrame } from '@/components/onboarding';
import { T } from '@/components/text';
import { useOnboarding, type Goal } from '@/data/onboarding';
import { STARTER_CATEGORIES, shortLabel } from '@/domain/categories';
import { currencyInfo, formatMoney } from '@/domain/money';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const FOCUS: Record<Goal, string> = {
  track: 'Your month at a glance: every expense, where it went, and how it compares with last month.',
  budget: 'Monthly budgets on the categories you picked, with a calm heads-up before you go over.',
  save: 'Budgets that free up money to put aside, and a running total of what you didn’t spend.',
  cut: 'A budget on your weak spot, so you can see it shrink month by month.',
};

/** "Your TET is ready": a preview of their Home, built from the quiz answers, before they sign up. */
export default function YourTet() {
  const { answers } = useOnboarding();
  const currency = answers.currency ?? 'NGN';
  const info = currencyInfo(currency);
  const picked = answers.categories.length ? STARTER_CATEGORIES.filter((c) => answers.categories.includes(c.id)) : STARTER_CATEGORIES.slice(0, 8);

  return (
    <OnboardingFrame
      title="Your TET is ready"
      subtitle="Here’s how it will look. Create your account to keep it."
      onBack={() => router.back()}
      button={{ label: 'Continue', onPress: () => router.push('/what-people-say') }}>
      <Preview label="Your money">
        <T variant="sub" tone="inkSoft">
          {info.flag} {currency} · {info.name}
        </T>
        <T variant="largeTitle" numeric>
          {formatMoney(0, currency)}
        </T>
        <T variant="sub" tone="inkSoft">
          Spent so far this month
        </T>
      </Preview>

      <Preview label="Your Quick add">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.m }}>
          {picked.map((cat) => (
            <View key={cat.id} style={{ width: '25%', alignItems: 'center', gap: 6 }}>
              <IconDisc icon={cat.icon} size={44} />
              <T variant="caption" tone="inkSoft" numberOfLines={1}>
                {shortLabel(cat)}
              </T>
            </View>
          ))}
        </View>
      </Preview>

      <Preview label="Your focus">
        <T variant="body">{FOCUS[answers.goal ?? 'track']}</T>
        {answers.investing === 'yes' ? (
          <T variant="sub" tone="inkSoft" style={{ marginTop: space.s }}>
            Investing guides and tracking are on the way. We’ll let you know when they’re here.
          </T>
        ) : null}
      </Preview>
    </OnboardingFrame>
  );
}

function Preview({ label, children }: { label: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.l, gap: space.xs, boxShadow: c.cardShadow }}>
      <T variant="caption" tone="inkMute" style={{ textTransform: 'uppercase', letterSpacing: 1, marginBottom: space.xs }}>
        {label}
      </T>
      {children}
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
