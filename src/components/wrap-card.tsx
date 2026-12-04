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

/** Wrapped is a December event: this year's story opens only in December. */
export function isWrapSeason(now: Date): boolean {
  return now.getMonth() === 11;
}

/** Whether a year's Wrapped may be opened: past years any time, this year only in December. */
export function canOpenWrap(year: number, now: Date): boolean {
  const y = now.getFullYear();
  return year < y || (year === y && isWrapSeason(now));
}

/**
 * What can be opened now: this year's story (December only, once something has been logged this
 * year) and the earlier years with spending (any time, newest first).
 */
export function wrapAccess(now: Date, years: readonly number[]): { current: number | null; past: number[] } {
  const y = now.getFullYear();
  return {
    current: isWrapSeason(now) && years.includes(y) ? y : null,
    past: years.filter((x) => x < y),
  };
}

/**
 * The way into Year Wrapped: a card on the dark brand gradient (the story's own look), shown only in
 * December for this year's story. `seasonal` (Home) shows just that card; Reports also lists the
 * earlier years ("Past Wrapped"), which stay open all year.
 */
export function WrapCard({ seasonal }: { seasonal?: boolean }) {
  const years = useWrapYears();
  const { current, past } = wrapAccess(new Date(), years);
  const earlier = seasonal ? [] : past;
  if (current === null && !earlier.length) return null;
  const open = (y: number) => router.push({ pathname: '/wrap', params: { year: String(y) } });
  return (
    <View style={{ gap: space.xs }}>
      {current !== null ? (
      <AppearanceProvider mode="dark">
        <Pressable
          onPress={() => open(current)}
          accessibilityRole="button"
          accessibilityLabel={`Your ${current} Wrapped`}
          accessibilityHint="Opens your year in money as a story"
          style={({ pressed }) => ({ borderRadius: radius.xl, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] })}>
          <GradientFill from={dark.brandStart} to={dark.brandEnd} diagonal />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.l }}>
            <IconSparkles size={28} color={dark.onBrand} strokeWidth={STROKE} />
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="headline" tone="onBrand">
                Your {current} Wrapped
              </T>
              <T variant="sub" tone="onBrandSoft">
                Your year in money: top spends, biggest month, budgets and your money personality
              </T>
            </View>
            <IconChevronRight size={22} color={dark.onBrand} strokeWidth={STROKE} />
          </View>
        </Pressable>
      </AppearanceProvider>
      ) : null}
      {earlier.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m, paddingHorizontal: space.xs }}>
          <T variant="caption" tone="inkMute">
            Past Wrapped:
          </T>
          {earlier.map((y) => (
            <LinkButton key={y} label={`${y}`} onPress={() => open(y)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
