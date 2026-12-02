import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { announceError } from '@/components/announce';
import { Field } from '@/components/field';
import { LinkButton } from '@/components/link-button';
import { T } from '@/components/text';
import * as auth from '@/data/auth';
import { useActions, useStore } from '@/data/store';
import { space } from '@/theme/tokens';
import { BrandGradient } from '@/components/brand-gradient';
import { AppearanceProvider } from '@/theme/use-theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Always the light Tito palette, on the same soft gradient as the onboarding. */
export default function SignIn() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <SignInScreen />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, updateSettings } = useActions();
  const { settings, setupStep } = useStore();
  const params = useLocalSearchParams<{ email?: string }>();
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
  }, []);
  const [formError, setFormError] = useState<string | null>(null);
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const emailErr = tried && !EMAIL.test(email.trim()) ? 'Enter the email you signed up with' : null;
  const pwErr = tried && password.length === 0 ? 'Enter your password' : null;

  const submit = () => {
    if (busy) return;
    setTried(true);
    if (!EMAIL.test(email.trim())) return announceError('Enter the email you signed up with', emailRef);
    if (!password) return announceError('Enter your password', passwordRef);
    setBusy(true);
    setFormError(null);
    // A sign-up that was waiting for its email confirmation still has setup to do.
    const firstSignIn = setupStep === 0 && settings.email.trim().toLowerCase() === email.trim().toLowerCase();
    auth
      .signIn(email, password)
      .then(async (r) => {
        if (!r.ok) {
          if (alive.current) {
            setFormError(r.message);
            setBusy(false);
          }
          return;
        }
        // Settings shows the account that signed in, not whoever was stored before.
        await updateSettings(
          r.profile ? { firstName: r.profile.firstName, lastName: r.profile.lastName, email: r.profile.email } : { email: email.trim() },
        );
        await signIn(firstSignIn ? { newAccount: true } : undefined);
        router.replace(firstSignIn ? '/setup' : '/');
      })
      .catch(() => {
        if (alive.current) {
          setFormError('Something went wrong. Try again in a moment.');
          setBusy(false);
        }
      });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: 'transparent' }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l, paddingBottom: space.xxl }}>
        <T variant="largeTitle" accessibilityRole="header">
          Welcome back
        </T>
        <Field ref={emailRef} label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={emailErr} />
        <Field ref={passwordRef} label="Password" value={password} onChangeText={setPassword} secure autoComplete="current-password" textContentType="password" error={pwErr} onSubmitEditing={submit} />
        {formError ? (
          <T variant="sub" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
        <LinkButton label="Forgot your password?" onPress={() => router.push('/reset')} />
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <Button label="Sign in" onPress={submit} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
