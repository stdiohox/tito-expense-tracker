import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { BrandGradient } from './brand-gradient';
import { FocusStatusBar } from './focus-status-bar';
import { Reveal } from './reveal';
import { T } from './text';

/**
 * The hero card at the top of every tab: a rounded brand-gradient card (with the top-right flare)
 * set 16px in from the screen edges, so the page's ground shows around it. The page title sits in
 * the same place and style on every tab, then the page's own content (month switcher, headline
 * figure); `bleed` content (the glass currency strip) runs edge to edge inside the card. The card
 * follows the scheme: white and cream with ink text in light mode (like the web app), the indigo
 * gradient in dark mode; both are checked gradient pairs. Its inner
 * padding lines its text up with the text inside the panels below. Keep content out of the card's
 * top-right corner, where the flare is.
 */
export function ScreenHero({
  title,
  children,
  bleed,
  leading,
}: {
  title: string;
  children?: ReactNode;
  bleed?: ReactNode;
  /** Shown before the title on the same line (the small initials avatar on Home). */
  leading?: ReactNode;
}) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + space.s, paddingHorizontal: space.l }}>
      {/* The status bar now sits on the page's ground, not on the gradient. */}
      <FocusStatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Reveal>
        <View style={{ borderRadius: radius.xxl, boxShadow: c.cardShadow }}>
        <BrandGradient flare style={{ borderRadius: radius.xxl, paddingVertical: space.l }}>
          <View style={{ paddingHorizontal: space.l, gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              {leading}
              <T variant="title" tone="onBrand" accessibilityRole="header" style={{ flexShrink: 1 }}>
                {title}
              </T>
            </View>
            {children}
          </View>
          {bleed}
        </BrandGradient>
        </View>
        </Reveal>
    </View>
  );
}
