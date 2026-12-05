import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { STROKE } from '@/components/icons';
import { T } from '@/components/text';
import { ZoomPage } from '@/components/zoom-page';
import { guideById } from '@/lib/guides';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/**
 * Reading a guide inside the app: one page at a time, swiped left and right, with a page counter
 * and previous / next buttons. Pinch or double-tap a page to zoom; while zoomed the page moves
 * under your finger and paging waits until it is back to fit.
 */
export default function GuideReader() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const guide = guideById(id);
  const [page, setPage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const list = useRef<FlatList<number>>(null);

  // The page fits the space between the header and the controls, never wider than the screen.
  const controls = 64 + insets.bottom;
  const room = height - controls - 120;
  const pageW = guide ? Math.min(width - space.m * 2, room * guide.aspect) : 0;
  const pageH = guide ? pageW / guide.aspect : 0;

  if (!guide) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ground, padding: space.l }}>
        <Stack.Screen options={{ title: 'Guide' }} />
        <T variant="body" tone="inkSoft">
          This guide isn’t available.
        </T>
      </View>
    );
  }

  const go = (to: number) => {
    const next = Math.max(0, Math.min(guide.pages.length - 1, to));
    list.current?.scrollToIndex({ index: next, animated: true });
    setPage(next);
  };
  const total = guide.pages.length;

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <Stack.Screen options={{ title: guide.id === 'cocoa' ? 'Cocoa business guide' : 'Stocks guide' }} />
      <FlatList
        ref={list}
        data={guide.pages}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        scrollEnabled={!zoomed}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        initialNumToRender={2}
        windowSize={3}
        renderItem={({ item, index }) => (
          <View style={{ width, flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <ZoomPage
              source={item}
              width={pageW}
              height={pageH}
              label={`${guide.title}, page ${index + 1} of ${total}`}
              zoomed={zoomed && index === page}
              onZoomedChange={setZoomed}
            />
          </View>
        )}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: space.l,
          paddingTop: space.s,
          paddingBottom: insets.bottom + space.s,
          minHeight: controls,
          borderTopWidth: 1,
          borderTopColor: c.line,
          backgroundColor: c.surface,
        }}>
        <PageButton label="Previous page" disabled={page === 0 || zoomed} onPress={() => go(page - 1)} icon="prev" />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <T variant="bodyStrong" numeric accessibilityLiveRegion="polite">
            {page + 1} / {total}
          </T>
          <T variant="caption" tone="inkMute">
            {zoomed ? 'Double-tap to fit the page' : 'Pinch or double-tap to zoom'}
          </T>
        </View>
        <PageButton label="Next page" disabled={page === total - 1 || zoomed} onPress={() => go(page + 1)} icon="next" />
      </View>
    </View>
  );
}

function PageButton({ label, disabled, onPress, icon }: { label: string; disabled: boolean; onPress: () => void; icon: 'prev' | 'next' }) {
  const { c } = useTheme();
  const Icon = icon === 'prev' ? IconChevronLeft : IconChevronRight;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? c.accentTint : c.ground,
        opacity: disabled ? 0.35 : 1,
      })}>
      <Icon size={24} color={c.ink} strokeWidth={STROKE} />
    </Pressable>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
