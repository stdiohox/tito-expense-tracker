import { IconChevronRight, IconSparkles } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useWrapYears } from '@/data/wrap';
import { dark, radius, space } from '@/theme/tokens';
import { AppearanceProvider } from '@/theme/use-theme';

import { GradientFill } from './gradient-fill';
import { STROKE } from './icons';
import { LinkButton } from './link-button';
import { T } from './text';

/** Which year Wrapped opens on: last year all through January, otherwise this year. */
export function wrapYear(now: Date, years: readonly number[]): number | null {
  const y = now.getFullYear();
  if (now.getMonth() === 0 && years.includes(y - 1)) return y - 1;
  if (years.includes(y)) return y;
  return years[0] ?? null;
}

/**
 * The way into Year Wrapped: a card on the dark brand gradient (the story's own look). Hidden until
 * something has been logged. `seasonal` shows it only in December and January (Home); Reports always
 * shows it, with links to earlier years.
 */
export function WrapCard({ seasonal }: { seasonal?: boolean }) {
  const years = useWrapYears();
  const now = new Date();
  const year = wrapYear(now, years);
  if (year === null || (seasonal && now.getMonth() !== 11 && now.getMonth() !== 0)) return null;
  const open = (y: number) => router.push({ pathname: '/wrap', params: { year: String(y) } });
  const earlier = seasonal ? [] : years.filter((y) => y !== year);
  return (
    <View style={{ gap: space.xs }}>
      <AppearanceProvider mode="dark">
        <Pressable
          onPress={() => open(year)}
          accessibilityRole="button"
          accessibilityLabel={`Your ${year} Wrapped`}
          accessibilityHint="Opens your year in money as a story"
          style={({ pressed }) => ({ borderRadius: radius.xl, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] })}>
          <GradientFill from={dark.brandStart} to={dark.brandEnd} diagonal />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.l }}>
            <IconSparkles size={28} color={dark.onBrand} strokeWidth={STROKE} />
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="headline" tone="onBrand">
                Your {year} Wrapped
              </T>
              <T variant="sub" tone="onBrandSoft">
                Your year in money: top spends, biggest month, budgets and your money personality
              </T>
            </View>
            <IconChevronRight size={22} color={dark.onBrand} strokeWidth={STROKE} />
          </View>
        </Pressable>
      </AppearanceProvider>
      {earlier.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m, paddingHorizontal: space.xs }}>
          <T variant="caption" tone="inkMute">
            Earlier years:
          </T>
          {earlier.map((y) => (
            <LinkButton key={y} label={`${y}`} onPress={() => open(y)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
