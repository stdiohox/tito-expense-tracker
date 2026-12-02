import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { safeBack } from '@/components/nav';
import { useFocusBorder } from '@/components/use-focus-border';
import { T } from '@/components/text';
import { useToast } from '@/components/toast';
import { useExpenseCount } from '@/data/expenses';
import { deleteAccountOnServer, signOut as endSession } from '@/data/auth';
import { useActions } from '@/data/store';
import { fonts, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** In-app account deletion (required by Apple 5.1.1(v) and Google Play). */
export default function DeleteAccount() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const count = useExpenseCount();
  const { deleteAccount } = useActions();
  const toast = useToast();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = typed.trim().toUpperCase() === 'DELETE';
  const confirmFocus = useFocusBorder();

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl }}>
        <T variant="largeTitle" accessibilityRole="header">
          Delete your account
        </T>
        <T variant="body" tone="inkSoft" style={{ marginTop: space.l }}>
          This permanently removes your account and all {count} expenses from this phone and from our
          servers. It can’t be undone.
        </T>
        <T variant="body" tone="inkSoft" style={{ marginTop: space.m }}>
          Want a copy first? Export your expenses from Settings before you continue.
        </T>
        <T variant="headline" style={{ marginTop: space.xxl }} nativeID="confirmLabel">
          Type DELETE to confirm
        </T>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabelledBy="confirmLabel"
          accessibilityLabel="Type DELETE to confirm"
          maxFontSizeMultiplier={2}
          {...confirmFocus.focusProps}
          style={{
            marginTop: space.s,
            minHeight: 52,
            borderRadius: radius.m,
            ...confirmFocus.border,
            backgroundColor: c.surface,
            paddingHorizontal: space.l - confirmFocus.inset,
            fontFamily: fonts.semibold,
            fontSize: 16,
            color: c.ink,
          }}
        />
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l, gap: space.s }}>
        <Button
          label="Delete account"
          variant="danger"
          disabled={!ok}
          loading={busy}
          accessibilityHint={ok ? undefined : 'Type DELETE above to enable'}
          onPress={() => {
            if (busy) return;
            setBusy(true);
            // The account and its data go from the server first; only then is the phone wiped and
            // signed out. If the server says no (offline, say), nothing is wiped and we say why.
            deleteAccountOnServer()
              .then(async (r) => {
                if (!r.ok) {
                  setBusy(false);
                  toast({ message: r.message });
                  return;
                }
                await deleteAccount();
                await endSession();
                router.replace('/welcome');
              })
              .catch(() => {
                setBusy(false);
                toast({ message: 'Your account couldn’t be deleted. Try again.' });
              });
          }}
        />
        <Button label="Keep my account" variant="plain" disabled={busy} onPress={safeBack} />
      </View>
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
