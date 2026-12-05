import { Image } from 'expo-image';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const MAX = 4;
const DOUBLE_TAP = 2.5;
const EASE = { duration: 220 };

/**
 * One page of a guide that can be zoomed: pinch, or double-tap to zoom in where you tapped (and
 * double-tap again to fit). While zoomed, one finger moves the page; at fit, swipes go to the
 * pager (`onZoomedChange` tells the screen to stop paging).
 */
export function ZoomPage({
  source,
  width,
  height,
  label,
  zoomed: isZoomed,
  onZoomedChange,
}: {
  source: number;
  width: number;
  height: number;
  label: string;
  /** Whether this page is zoomed now (the screen's state): one-finger moving is on only then. */
  zoomed: boolean;
  onZoomedChange: (zoomed: boolean) => void;
}) {
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const zoomed = useSharedValue(false);

  const clampX = (v: number, s: number) => {
    'worklet';
    const max = (width * s - width) / 2;
    return Math.min(max, Math.max(-max, v));
  };
  const clampY = (v: number, s: number) => {
    'worklet';
    const max = (height * s - height) / 2;
    return Math.min(max, Math.max(-max, v));
  };
  const setZoomed = (next: boolean) => {
    'worklet';
    if (zoomed.get() === next) return;
    zoomed.set(next);
    scheduleOnRN(onZoomedChange, next);
  };
  const fit = () => {
    'worklet';
    scale.set(withTiming(1, EASE));
    x.set(withTiming(0, EASE));
    y.set(withTiming(0, EASE));
    setZoomed(false);
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      startScale.set(scale.get());
    },
    onUpdate: (e) => {
      'worklet';
      const s = Math.min(MAX, Math.max(1, startScale.get() * e.scale));
      scale.set(s);
      x.set(clampX(x.get(), s));
      y.set(clampY(y.get(), s));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() < 1.05) fit();
      else setZoomed(true);
    },
  });

  // Moving the page only while zoomed; at fit, horizontal swipes belong to the pager.
  const pan = usePanGesture({
    enabled: isZoomed,
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (!zoomed.get()) return;
      x.set(clampX(startX.get() + e.translationX, scale.get()));
      y.set(clampY(startY.get() + e.translationY, scale.get()));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      'worklet';
      if (scale.get() > 1) return fit();
      // Zoom in towards the tapped point.
      scale.set(withTiming(DOUBLE_TAP, EASE));
      x.set(withTiming(clampX((width / 2 - e.x) * (DOUBLE_TAP - 1), DOUBLE_TAP), EASE));
      y.set(withTiming(clampY((height / 2 - e.y) * (DOUBLE_TAP - 1), DOUBLE_TAP), EASE));
      setZoomed(true);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height }, style]} accessible accessibilityRole="image" accessibilityLabel={label} accessibilityHint="Pinch to zoom">
        <Image source={source} style={{ width, height }} contentFit="contain" transition={120} />
      </Animated.View>
    </GestureDetector>
  );
}
