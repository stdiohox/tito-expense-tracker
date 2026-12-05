import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, Pressable, ScrollView, Switch, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CurrencyPicker } from '@/components/currency-picker';
import { STROKE } from '@/components/icons';
import { Segmented } from '@/components/segmented';
import { ScreenHero } from '@/components/screen-hero';
import { Reveal } from '@/components/reveal';
import { switchColors } from '@/components/switch-colors';
import { T } from '@/components/text';
import { Wordmark } from '@/components/wordmark';
import { LinkButton } from '@/components/link-button';
import { backOr } from '@/components/nav';
import { useToast } from '@/components/toast';
import { signOut as endSession } from '@/data/auth';
import { useAllExpensesReader } from '@/data/expenses';
import { fullName, useActions, useStore } from '@/data/store';
import { todayKey } from '@/domain/dates';
import { COMPANY } from '@/domain/legal';
import { expensesToCsv, shareCsv } from '@/lib/export';
import { authenticate, biometricInfo } from '@/lib/biometrics';
import { askPermission } from '@/lib/reminders';
import type { AppearanceMode } from '@/domain/types';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

/** Settings: opened from the avatar on Home (no longer a tab). */
export default function Settings() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = insets.bottom;
  const { settings, categories, lock } = useStore();
  const [lockLabel, setLockLabel] = useState('Face ID or fingerprint');
  useEffect(() => {
    void biometricInfo().then((i) => setLockLabel(i.label));
  }, []);
  const readAllExpenses = useAllExpensesReader();
  const { updateSettings, signOut, loadStressData, syncNow, setLock } = useActions();
  const toast = useToast();
  const set = (patch: Parameters<typeof updateSettings>[0]) =>
    updateSettings(patch).catch(() => toast({ message: 'That setting couldn’t be saved. Try again.' }));

  return (
    <ScrollView
      style={{ backgroundColor: c.ground }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: clearance + space.xxl }}>
      <ScreenHero
        title="Settings"
        leading={
          <Pressable
            onPress={() => backOr('/')}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            style={({ pressed }) => ({ marginLeft: -6, opacity: pressed ? 0.6 : 1 })}>
            <IconChevronLeft size={26} color={c.onBrand} strokeWidth={STROKE} />
          </Pressable>
        }>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, marginTop: space.s }}>
          <Avatar first={settings.firstName} last={settings.lastName} size={56} />
          <View style={{ flex: 1 }}>
            <T variant="title" tone="onBrand" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {fullName(settings) || 'Your account'}
            </T>
            <T variant="sub" tone="onBrandSoft" numberOfLines={1}>
              {settings.email || 'No email yet'}
            </T>
          </View>
        </View>
      </ScreenHero>
      <Reveal order={1} style={{ paddingHorizontal: space.l }}>

      <Group title="Account">
        <Item label="Name" value={fullName(settings)} />
        <Item label="Email" value={settings.email} />
        <Item label="Redo setup" onPress={() => router.push('/setup')} last />
      </Group>

      <Group title="Money">
        <View style={{ paddingVertical: space.m, gap: space.s, borderBottomWidth: 1, borderBottomColor: c.line }}>
          <CurrencyPicker
            label="Main currency"
            value={settings.currency}
            onChange={(currency) => currency && set({ currency })}
          />
          <CurrencyPicker
            label="Second currency (optional)"
            value={settings.secondCurrency}
            onChange={(secondCurrency) => set({ secondCurrency })}
            exclude={settings.currency}
            allowNone
          />
          <T variant="sub" tone="inkMute">
            Each currency is tracked on its own and never converted. Saved expenses keep the currency you entered them in, and budgets keep the currency you set them in.
          </T>
        </View>
        <Item label="Categories and budgets" onPress={() => router.push('/categories')} />
        <Item label="Recurring expenses" onPress={() => router.push('/recurring')} last />
      </Group>

      <Group title="Appearance">
        <View style={{ paddingVertical: space.m, gap: space.s }}>
          <Segmented<AppearanceMode>
            label="Appearance"
            value={settings.appearance === 'dark' ? 'dark' : 'light'}
            onChange={(appearance) => set({ appearance })}
            options={[
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
            ]}
          />
          <T variant="sub" tone="inkMute">
            Light uses the Tito colours. Dark is optional.
          </T>
        </View>
      </Group>

      <Group title="Reminder">
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.m, paddingVertical: space.m }}>
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong" importantForAccessibility="no">
              Daily reminder
            </T>
            <T variant="sub" tone="inkMute">
              A nudge at {settings.reminderTime} if you haven’t logged anything that day
            </T>
          </View>
          <Switch
            value={settings.reminderOn}
            onValueChange={async (v) => {
              if (!v) return void set({ reminderOn: false });
              if (Platform.OS === 'web') return toast({ message: 'Reminders work in the app on your phone.' });
              // Ask the phone first; without permission the switch stays off and says how to allow it.
              if (await askPermission()) set({ reminderOn: true });
              else toast({ message: 'Allow notifications for Pockitly in your phone’s Settings to get the reminder.' });
            }}
            accessibilityLabel="Daily reminder"
            accessibilityHint={`A nudge at ${settings.reminderTime} if you haven’t logged anything that day`}
            {...switchColors(c)}
          />
        </View>
      </Group>

      <Group title="Budget alerts">
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.m, paddingVertical: space.m }}>
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong" importantForAccessibility="no">
              Budget alerts
            </T>
            <T variant="sub" tone="inkMute">
              A heads-up when a budget reaches 80%, and when it’s used up
            </T>
          </View>
          <Switch
            value={settings.budgetAlerts}
            onValueChange={async (v) => {
              if (!v) return void set({ budgetAlerts: false });
              if (Platform.OS === 'web') return toast({ message: 'Alerts work in the app on your phone.' });
              if (await askPermission()) set({ budgetAlerts: true });
              else toast({ message: 'Allow notifications for Pockitly in your phone’s Settings to get budget alerts.' });
            }}
            accessibilityLabel="Budget alerts"
            accessibilityHint="A heads-up when a budget reaches 80%, and when it’s used up"
            {...switchColors(c)}
          />
        </View>
      </Group>

      {Platform.OS === 'web' ? null : (
        <Group title="Security">
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.m, paddingVertical: space.m }}>
            <View style={{ flex: 1 }}>
              <T variant="bodyStrong" importantForAccessibility="no">
                Unlock with {lockLabel}
              </T>
              <T variant="sub" tone="inkMute">
                Ask for {lockLabel} when Pockitly opens, and after a minute away. Your phone’s passcode works too.
              </T>
            </View>
            <Switch
              value={lock}
              onValueChange={async (v) => {
                if (!v) return void setLock(false).catch(() => {});
                const info = await biometricInfo();
                if (!info.available) return toast({ message: 'This phone can’t unlock apps with Face ID or a fingerprint.' });
                // Confirm once, so nobody turns it on with a face or finger that isn't theirs.
                const r = await authenticate(`Turn on unlocking with ${info.label}`);
                if (r.ok) setLock(true).catch(() => toast({ message: 'That setting couldn’t be saved. Try again.' }));
                else if (!r.cancelled) toast({ message: r.message });
              }}
              accessibilityLabel={`Unlock with ${lockLabel}`}
              {...switchColors(c)}
            />
          </View>
        </Group>
      )}

      <Group title="Your data">
        <Item
          label="Export as spreadsheet (CSV)"
          onPress={async () => {
            const expenses = readAllExpenses();
            if (!expenses.length) return toast({ message: 'Nothing to export yet. Add an expense first.' });
            const r = await shareCsv(expensesToCsv(expenses, categories), `Pockitly expenses ${todayKey()}.csv`);
            if (!r.ok) toast({ message: r.message });
          }}
        />
        <Item label="Privacy policy" onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} />
        <Item label="Terms of use" onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} last />
      </Group>

      {/* Development builds only: production builds remove this block (__DEV__ is false there). */}
      {__DEV__ ? (
        <Group title="Developer">
          <Item
            label="Load stress data (10,000 expenses)"
            onPress={() => {
              loadStressData()
                .then(() => toast({ message: 'Loaded 10,000 expenses over 24 months in 20 currencies' }))
                .catch(() => toast({ message: 'The stress data couldn’t be loaded' }));
            }}
            last
          />
        </Group>
      ) : null}

      <Group>
        <Item
          label="Sign out"
          tone="accent"
          onPress={() => {
            // Your expenses stay on this phone; signing back in shows them again. Anything not yet
            // sent goes up first (up to 5 seconds, so signing out offline still works).
            Promise.race([syncNow().catch(() => {}), new Promise((done) => setTimeout(done, 5_000))])
              .then(() => endSession())
              .then(() => signOut())
              .then(() => router.replace('/welcome'))
              .catch(() => toast({ message: 'You couldn’t be signed out. Try again.' }));
          }}
        />
        <Item label="Delete account" tone="danger" onPress={() => router.push('/account/delete')} last />
      </Group>

      <View style={{ marginTop: space.xxl, alignItems: 'center', gap: space.s }}>
        <Wordmark align="center" />
        <T variant="caption" tone="inkMute" style={{ textAlign: 'center' }}>
          Version {APP_VERSION} · your data is saved on this phone and in your account
        </T>
        <T variant="caption" tone="inkMute" style={{ textAlign: 'center' }}>
          Made by {COMPANY.name} (RC {COMPANY.registration})
        </T>
        <T variant="caption" tone="inkMute" style={{ textAlign: 'center' }}>
          {COMPANY.address}
        </T>
        <LinkButton label={COMPANY.email} align="center" accessibilityHint="Writes an email to Pockitly's makers" onPress={() => Linking.openURL(`mailto:${COMPANY.email}`).catch(() => {})} />
      </View>
      </Reveal>
    </ScrollView>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ marginTop: space.xxl }}>
      {title ? (
        <T variant="headline" accessibilityRole="header" style={{ marginBottom: space.s, paddingHorizontal: space.xs }}>
          {title}
        </T>
      ) : null}
      <View style={{ backgroundColor: c.surface, borderRadius: radius.xxl, paddingHorizontal: space.l }}>{children}</View>
    </View>
  );
}

function Item({
  label,
  value,
  onPress,
  tone = 'ink',
  last,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  tone?: 'ink' | 'accent' | 'danger';
  last?: boolean;
}) {
  const { c } = useTheme();
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.m, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <T variant="bodyStrong" tone={tone} style={{ flex: 1 }}>
        {label}
      </T>
      {value ? (
        <T variant="body" tone="inkSoft" numberOfLines={1} style={{ maxWidth: '60%' }}>
          {value}
        </T>
      ) : null}
      {onPress && tone === 'ink' ? <IconChevronRight size={20} color={c.inkMute} strokeWidth={STROKE} /> : null}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={value ? `${label}, ${value}` : label}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {content}
    </Pressable>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
