import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandGradient } from '@/components/brand-gradient';
import { IntroScene } from '@/components/intro-scene';
import { SafePart } from '@/components/route-error';
import { T } from '@/components/text';
import { Wordmark } from '@/components/wordmark';
import { useOnboarding } from '@/data/onboarding';
import { TARGET, radius, space } from '@/theme/tokens';
import { AppearanceProvider, useTheme } from '@/theme/use-theme';

/** How long each scene of the welcome film plays before the next fades in. */
const SCENE_MS = 3_800;

/**
 * The cinematic welcome: full screen on the brand gradient, the app's own animated scenes playing
 * one after another like a short film (logging an expense, the month's pace, budgets), one line and
 * one button. "I already have an account" skips the onboarding. With Reduce Motion on, the first
 * scene shows still. The film is decorative and hidden from screen readers.
 */
export default function Welcome() {
  return (
    <AppearanceProvider mode="light">
      <WelcomeFilm />
    </AppearanceProvider>
  );
}

function WelcomeFilm() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { reset } = useOnboarding();
  const [scene, setScene] = useState<0 | 1 | 2>(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const t = setInterval(() => setScene((s) => ((s + 1) % 3) as 0 | 1 | 2), SCENE_MS);
    return () => clearInterval(t);
  }, [reduceMotion]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };

  return (
    <BrandGradient flare style={{ flex: 1, paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.l }}>
      <StatusBar style="light" />
      <View style={{ paddingHorizontal: space.xl, minHeight: TARGET }}>
        <Wordmark onBrand />
      </View>

      <View
        onLayout={onLayout}
        accessible={false}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl }}>
        {box.w > 0 ? (
          <SafePart name="welcome film" fallback={null}>
            <Animated.View key={scene} entering={FadeIn.duration(700)} exiting={FadeOut.duration(500)} style={{ position: 'absolute' }}>
              <IntroScene slide={scene} active width={box.w - space.xl * 2} height={Math.min(box.h, 340)} />
            </Animated.View>
          </SafePart>
        ) : null}
      </View>

      <View style={{ paddingHorizontal: space.xl, gap: space.l }}>
        <T variant="hero" tone="onBrand" accessibilityRole="header">
          Know where every naira goes.
        </T>
        <Pressable
          onPress={() => {
            reset();
            router.push('/quiz');
          }}
          accessibilityRole="button"
          accessibilityLabel="Get started"
          style={({ pressed }) => ({
            minHeight: 56,
            borderRadius: radius.pill,
            backgroundColor: pressed ? c.welcomeButtonPressed : c.welcomeButton,
            alignItems: 'center',
            justifyContent: 'center',
          })}>
          <T variant="button" style={{ color: c.onWelcomeButton }}>
            Get started
          </T>
        </Pressable>
        <Pressable
          onPress={() => router.push('/sign-in')}
          accessibilityRole="button"
          style={{ minHeight: TARGET, alignItems: 'center', justifyContent: 'center', marginTop: -space.s }}>
          <T variant="button" tone="onBrand">
            I already have an account
          </T>
        </Pressable>
      </View>
    </BrandGradient>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
