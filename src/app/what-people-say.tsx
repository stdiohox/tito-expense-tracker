import { IconQuote } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { STROKE } from '@/components/icons';
import { OnboardingFrame } from '@/components/onboarding';
import { T } from '@/components/text';
import { TESTIMONIALS } from '@/domain/testimonials';
import { TARGET, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Social proof right before the account: quotes from Tito Finance web app users. While the quotes
 * are placeholders (domain/testimonials.ts), each card says "Sample quote", so nothing invented
 * is ever shown as a real review. No star rating until the app has a real one in the stores.
 */
export default function WhatPeopleSay() {
  const { c } = useTheme();
  return (
    <OnboardingFrame
      title="Made for people like you"
      subtitle="From Tito Finance. Your data stays private: only you can see it."
      onBack={() => router.back()}
      button={{ label: 'Create my account', onPress: () => router.push('/sign-up') }}>
      {TESTIMONIALS.map((t, i) => (
        <View key={i} style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.l, gap: space.s, boxShadow: c.cardShadow }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconQuote size={22} color={c.accent} strokeWidth={STROKE} />
            {t.placeholder ? (
              <View style={{ backgroundColor: c.accentTint, borderRadius: radius.pill, paddingHorizontal: space.s, paddingVertical: 2 }}>
                <T variant="caption" tone="accent">
                  Sample quote
                </T>
              </View>
            ) : null}
          </View>
          <T variant="body">{t.quote}</T>
          <T variant="sub" tone="inkSoft">
            {t.name} · {t.place}
          </T>
        </View>
      ))}
      <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="button" style={{ minHeight: TARGET, alignItems: 'center', justifyContent: 'center' }}>
        <T variant="button" tone="onBrand">
          I already have an account
        </T>
      </Pressable>
    </OnboardingFrame>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
