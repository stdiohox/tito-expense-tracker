import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandGradient } from '@/components/brand-gradient';
import { Button } from '@/components/button';
import { T } from '@/components/text';
import { completeFromLink } from '@/data/auth';
import { useActions, useStore } from '@/data/store';
import { light, space } from '@/theme/tokens';
import { AppearanceProvider } from '@/theme/use-theme';

/**
 * Where the link in a confirmation or password-reset email lands (titoexpenses://auth-callback, or exp://…/--/auth-callback
 * in Expo Go). It starts the session with the link's tokens, fills in the name and email, and goes on
 * to setup for a new account, or Home. The link never opens the website.
 */
export default function AuthCallback() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <Confirming />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function Confirming() {
  const insets = useSafeAreaInsets();
  const url = Linking.useURL();
  const { updateSettings, signIn } = useActions();
  const { setupStep } = useStore();
  const [error, setError] = useState<string | null>(null);
  const done = useRef<string | null>(null);

  useEffect(() => {
    if (!url || done.current === url) return;
    done.current = url;
    let alive = true;
    completeFromLink(url).then(async (r) => {
      if (!alive) return;
      if (!r.ok) {
        setError(r.message);
        return;
      }
      if (r.recovery) {
        // A password-reset link: the session is open; the new password comes next.
        router.replace('/new-password');
        return;
      }
      if (r.profile) await updateSettings({ firstName: r.profile.firstName, lastName: r.profile.lastName, email: r.profile.email });
      const isNew = r.firstSignIn === true || setupStep === 0;
      await signIn(isNew ? { newAccount: true } : undefined);
      router.replace(isNew ? '/setup' : '/');
    });
    return () => {
      alive = false;
    };
  }, [url, updateSettings, signIn, setupStep]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.xxl, paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
      <View style={{ flex: 1, gap: space.l }}>
        <T variant="largeTitle" accessibilityRole="header">
          {error ? 'We couldn’t confirm that link' : 'Confirming your account…'}
        </T>
        {error ? (
          <T variant="body" tone="inkSoft" accessibilityLiveRegion="polite">
            {error}
          </T>
        ) : (
          <ActivityIndicator color={light.accent} accessibilityLabel="Confirming your account" />
        )}
      </View>
      {error ? <Button label="Go to sign in" onPress={() => router.replace('/sign-in')} /> : null}
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
