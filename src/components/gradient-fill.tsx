import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/**
 * Fills its parent with a linear gradient (left to right, or diagonal). Decorative: it sits behind
 * the parent's content and is hidden from screen readers. Used for budget and progress fills and the
 * dock's + button. The parent sets the size, the corner radius and `overflow: 'hidden'`.
 */
export function GradientFill({ from, to, diagonal }: { from: string; to: string; diagonal?: boolean }) {
  // Gradient ids are global in the web DOM; useId keeps two instances apart (minus its colons).
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View
      accessible={false}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`${id}g`} x1="0%" y1="0%" x2="100%" y2={diagonal ? '100%' : '0%'}>
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id}g)`} />
      </Svg>
    </View>
  );
}
