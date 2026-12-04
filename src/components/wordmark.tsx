import { View } from 'react-native';

import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { T } from './text';

/** The app's name, also shown under the app icon. */
export const APP_SHORT_NAME = 'Pockitly';

/**
 * The name lockup: "Pockitly" in SemiBold with a small mint dot.
 * `onBrand` for the gradient (white and soft text, mint dot); otherwise ink and ink mute, with the
 * teal version of the dot. Read as "Pockitly".
 */
export function Wordmark({ onBrand, align = 'flex-start' }: { onBrand?: boolean; align?: 'flex-start' | 'center' }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={APP_SHORT_NAME} style={{ alignItems: align, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
        <T variant="title" tone={onBrand ? 'onBrand' : 'ink'} style={{ letterSpacing: 0.5 }}>
          {APP_SHORT_NAME}
        </T>
        <View style={{ width: 7, height: 7, borderRadius: radius.pill, marginBottom: 6, backgroundColor: onBrand ? c.pop : c.popOnGround }} />
      </View>
    </View>
  );
}
