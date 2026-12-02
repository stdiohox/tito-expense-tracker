import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/use-theme';

import { GradientFill } from './gradient-fill';

/**
 * Spent vs budget. Past the budget the bar turns burgundy (with words beside it); never alarm red.
 * The fill grows to its level when it appears or changes; with Reduce Motion on, it is set at once.
 * `mark` (0-1) draws a thin line where an even pace would be today (budget pace).
 */
export function BudgetBar({ spent, budget, mark }: { spent: number; budget: number; mark?: number | null }) {
  const { c } = useTheme();
  const over = spent > budget;
  const pct = Math.min(1, budget > 0 ? spent / budget : 0);
  const level = useSharedValue(0);

  useEffect(() => {
    level.value = withTiming(pct, { duration: 700, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System });
  }, [pct, level]);

  const fill = useAnimatedStyle(() => ({ width: `${level.value * 100}%` }));

  return (
    <View accessible={false} style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden', marginTop: 6 }}>
      <Animated.View style={[{ height: '100%', borderRadius: 3, overflow: 'hidden', backgroundColor: over ? c.burgundy : c.barStart }, fill]}>
        {over ? null : <GradientFill from={c.barStart} to={c.barEnd} />}
      </Animated.View>
      {mark != null && mark > 0 && mark < 1 ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${mark * 100}%`, width: 2, marginLeft: -1, backgroundColor: c.ink, opacity: 0.45 }} />
      ) : null}
    </View>
  );
}
