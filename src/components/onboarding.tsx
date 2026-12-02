import { IconCheck, IconChevronLeft } from '@tabler/icons-react-native';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TARGET, radius, space } from '@/theme/tokens';
import { AppearanceProvider, hexAlpha, useTheme } from '@/theme/use-theme';

import { BrandGradient } from './brand-gradient';
import { STROKE } from './icons';
import { T } from './text';

/*
 * Building blocks for the onboarding after the welcome film: a full-screen brand gradient with a
 * progress bar, Back and Skip, a title, the content (big tap cards) and one button at the bottom.
 * Always the light palette, like the rest of the signed-out flow.
 */

export function OnboardingFrame({
  step,
  steps,
  title,
  subtitle,
  onBack,
  onSkip,
  button,
  children,
}: {
  /** 1-based step for the progress bar; omit to hide it. */
  step?: number;
  steps?: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onSkip?: () => void;
  button: { label: string; onPress: () => void; disabled?: boolean };
  children: ReactNode;
}) {
  return (
    <AppearanceProvider mode="light">
      <Frame step={step} steps={steps} title={title} subtitle={subtitle} onBack={onBack} onSkip={onSkip} button={button}>
        {children}
      </Frame>
    </AppearanceProvider>
  );
}

function Frame({ step, steps, title, subtitle, onBack, onSkip, button, children }: Parameters<typeof OnboardingFrame>[0]) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const progress = step && steps ? step / steps : null;
  return (
    <BrandGradient style={{ flex: 1, paddingTop: insets.top + space.s }}>
      <StatusBar style="light" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l, minHeight: TARGET }}>
        {onBack ? (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} style={{ width: TARGET, height: TARGET, justifyContent: 'center' }}>
            <IconChevronLeft size={26} color={c.onBrand} strokeWidth={STROKE} />
          </Pressable>
        ) : (
          <View style={{ width: TARGET }} />
        )}
        {onSkip ? (
          <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel="Skip this question" style={{ minHeight: TARGET, justifyContent: 'center', paddingHorizontal: space.s }}>
            <T variant="bodyStrong" tone="onBrand">
              Skip
            </T>
          </Pressable>
        ) : null}
      </View>

      {progress !== null ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Question ${step} of ${steps}`}
          accessibilityValue={{ min: 0, max: steps, now: step }}
          style={{ marginHorizontal: space.xl, height: 6, borderRadius: radius.pill, backgroundColor: hexAlpha(c.onBrand, 0.25), overflow: 'hidden' }}>
          <View style={{ width: `${progress * 100}%`, height: '100%', borderRadius: radius.pill, backgroundColor: c.pop }} />
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xl, gap: space.m }}>
        <T variant="largeTitle" tone="onBrand" accessibilityRole="header">
          {title}
        </T>
        {subtitle ? (
          <T variant="body" tone="onBrandSoft" style={{ marginTop: -space.xs }}>
            {subtitle}
          </T>
        ) : null}
        <View style={{ gap: space.m, marginTop: space.s }}>{children}</View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.xl, paddingTop: space.s, paddingBottom: insets.bottom + space.l }}>
        <Pressable
          onPress={button.onPress}
          disabled={button.disabled}
          accessibilityRole="button"
          accessibilityLabel={button.label}
          accessibilityState={{ disabled: !!button.disabled }}
          style={({ pressed }) => ({
            minHeight: 56,
            borderRadius: radius.pill,
            backgroundColor: pressed ? c.welcomeButtonPressed : c.welcomeButton,
            opacity: button.disabled ? 0.5 : 1,
            alignItems: 'center',
            justifyContent: 'center',
          })}>
          <T variant="button" style={{ color: c.onWelcomeButton }}>
            {button.label}
          </T>
        </Pressable>
      </View>
    </BrandGradient>
  );
}

/** A big white answer card. `multi` cards are checkboxes; otherwise radio buttons. */
export function TapCard({
  title,
  subtitle,
  leading,
  selected,
  multi,
  onPress,
  compact,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  selected: boolean;
  multi?: boolean;
  onPress: () => void;
  /** A smaller card, for grids. */
  compact?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: compact ? 64 : 76,
        paddingHorizontal: space.l,
        paddingVertical: space.m,
        borderRadius: radius.xl,
        backgroundColor: selected ? c.accentTint : c.surface,
        borderWidth: 2,
        borderColor: selected ? c.accent : 'transparent',
        boxShadow: c.cardShadow,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="headline">{title}</T>
        {subtitle ? (
          <T variant="sub" tone="inkSoft">
            {subtitle}
          </T>
        ) : null}
      </View>
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: multi ? 7 : 12,
          borderWidth: selected ? 0 : 1.5,
          borderColor: c.fieldBorder,
          backgroundColor: selected ? c.accent : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {selected ? <IconCheck size={16} color={c.onButton} strokeWidth={2.5} /> : null}
      </View>
    </Pressable>
  );
}
