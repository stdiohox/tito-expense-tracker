import { IconChartLine, IconChartPie, IconHome, IconPlus, IconReceipt, IconSettings, IconWallet } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { forwardRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientFill } from '@/components/gradient-fill';
import { STROKE } from '@/components/icons';
import { TAB_BAR, useKeyboardOpen } from '@/components/tab-bar';
import { T } from '@/components/text';
import { dockGlass, light, radius } from '@/theme/tokens';
import { AppearanceProvider, hexAlpha, useTheme } from '@/theme/use-theme';

const ADD_SIZE = 46;

/**
 * The floating finance dock on every platform: a frosted white glass bar, 94% of the screen wide,
 * floating above the page with a soft shadow, holding Home, Expenses and Budgets, a raised round
 * Add expense button in the middle, then Invest, Reports and Settings (the app's one primary action, one tap away from
 * any tab). It looks the same in light and dark mode and its contents use the light palette;
 * check-contrast.mjs checks them over anything that can scroll behind the glass. It steps aside
 * while the keyboard is open. Screens pad their content by useTabBarClearance().
 */
const DOCK_FILL = hexAlpha(light.dock, dockGlass.fill.light);
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  return (
    <Tabs style={{ flex: 1 }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList
        accessibilityRole="tablist"
        style={{
          display: keyboardOpen ? 'none' : 'flex',
          position: 'absolute',
          left: TAB_BAR.side,
          right: TAB_BAR.side,
          bottom: insets.bottom + TAB_BAR.gap,
          height: TAB_BAR.height,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
          borderRadius: radius.pill,
          backgroundColor: DOCK_FILL,
          borderWidth: 1,
          borderColor: hexAlpha(light.ink, dockGlass.edge.light),
          shadowColor: light.fabShadow,
          shadowOpacity: 0.22,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
          elevation: 12,
        }}>
        {/* A light highlight along the top edge: part of the glass look, decorative. */}
        <View
          accessible={false}
          aria-hidden
          style={{ position: 'absolute', top: 0, left: 28, right: 28, height: 1, backgroundColor: hexAlpha(light.dock, 0.9), pointerEvents: 'none' }}
        />
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon={IconHome} label="Home" />
        </TabTrigger>
        <TabTrigger name="expenses" href="/expenses" asChild>
          <TabButton icon={IconReceipt} label="Expenses" />
        </TabTrigger>
        <TabTrigger name="budgets" href="/budgets" asChild>
          <TabButton icon={IconWallet} label="Budgets" />
        </TabTrigger>
        <AddDockButton />
        <TabTrigger name="invest" href="/invest" asChild>
          <TabButton icon={IconChartLine} label="Invest" />
        </TabTrigger>
        <TabTrigger name="reports" href="/reports" asChild>
          <TabButton icon={IconChartPie} label="Reports" />
        </TabTrigger>
        <TabTrigger name="settings" href="/settings" asChild>
          <TabButton icon={IconSettings} label="Settings" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

/** The raised + in the middle of the dock: opens Add expense. A ring in the dock's glass sets it off. */
function AddDockButton() {
  return (
    <View style={{ width: ADD_SIZE + 6, alignItems: 'center', height: TAB_BAR.height }}>
      <Pressable
        onPress={() => router.push('/expense/new')}
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={({ pressed }) => ({
          marginTop: -TAB_BAR.raise,
          width: ADD_SIZE + 6,
          height: ADD_SIZE + 6,
          borderRadius: radius.pill,
          backgroundColor: DOCK_FILL,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
        })}>
        {({ pressed }) => (
          <View
            style={{
              width: ADD_SIZE,
              height: ADD_SIZE,
              borderRadius: radius.pill,
              backgroundColor: pressed ? light.buttonPressed : light.button,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {pressed ? null : <GradientFill from={light.button} to={light.barEnd} diagonal />}
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <IconPlus size={22} color={light.onButton} strokeWidth={2.25} />
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const TabButton = forwardRef<ComponentRef<typeof View>, TabTriggerSlotProps & { icon: typeof IconHome; label: string }>(
  function TabButton({ icon, label, isFocused, ...props }, ref) {
    return (
      <Pressable
        ref={ref}
        {...props}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!isFocused }}
        style={{ flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', height: TAB_BAR.height, gap: 2 }}>
        <AppearanceProvider mode="light">
          <TabFace icon={icon} label={label} active={!!isFocused} />
        </AppearanceProvider>
      </Pressable>
    );
  },
);

function TabFace({ icon: Icon, label, active }: { icon: typeof IconHome; label: string; active: boolean }) {
  const { c } = useTheme();
  return (
    <>
      <Icon size={22} color={active ? c.accent : c.inkMute} strokeWidth={STROKE} />
      {/* Seven places in the dock: long labels shrink a little on narrow phones rather than wrap. */}
      <T variant="caption" tone={active ? 'accent' : 'inkMute'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 11, letterSpacing: -0.1 }}>
        {label}
      </T>
    </>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
