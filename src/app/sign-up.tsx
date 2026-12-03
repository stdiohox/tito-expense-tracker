import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { announceError } from '@/components/announce';
import { Field } from '@/components/field';
import { T } from '@/components/text';
import * as auth from '@/data/auth';
import { useActions } from '@/data/store';
import { space } from '@/theme/tokens';
import { BrandGradient } from '@/components/brand-gradient';
import { AppearanceProvider } from '@/theme/use-theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Always the light Tito palette, on the same soft gradient as the onboarding. */
export default function SignUp() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <SignUpScreen />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, updateSettings, setSetupStep, setRemember } = useActions();
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
  }, []);
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const firstRef = useRef<ComponentRef<typeof TextInput>>(null);
  const lastRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const errors = {
    first: tried && !first.trim() ? 'Enter your first name' : null,
    last: tried && !last.trim() ? 'Enter your last name' : null,
    email: tried && !EMAIL.test(email.trim()) ? 'Enter a valid email, like ada@gmail.com' : null,
    password: tried && password.length < 8 ? 'Use at least 8 characters' : null,
  };

  const submit = () => {
    if (busy) return;
    setTried(true);
    if (!first.trim()) return announceError('Enter your first name', firstRef);
    if (!last.trim()) return announceError('Enter your last name', lastRef);
    if (!EMAIL.test(email.trim())) return announceError('Enter a valid email', emailRef);
    if (password.length < 8) return announceError('Use at least 8 characters for the password', passwordRef);
    setBusy(true);
    setFormError(null);
    auth
      // The email's link opens the app (auth-callback), never the website.
      .signUp({ firstName: first, lastName: last, email, password, redirectTo: Linking.createURL('auth-callback') })
      .then(async (r) => {
        if (!r.ok) {
          if (alive.current) {
            setFormError(r.message);
            setBusy(false);
          }
          return;
        }
        await updateSettings({ firstName: first.trim(), lastName: last.trim(), email: email.trim() });
        await setRemember(true, email);
        if (r.needsConfirmation) {
          // The account exists but isn't confirmed yet: setup runs after the first sign-in.
          await setSetupStep(0);
          if (alive.current) {
            setSentTo(email.trim());
            setBusy(false);
          }
          return;
        }
        await signIn({ newAccount: true });
        // New accounts go through the three-step setup, which ends on Home.
        router.replace('/setup');
      })
      .catch(() => {
        if (alive.current) {
          setFormError('Something went wrong. Try again in a moment.');
          setBusy(false);
        }
      });
  };

  if (sentTo) {
    return (
      <View style={{ flex: 1, paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <View style={{ flex: 1, gap: space.l }}>
          <T variant="largeTitle" accessibilityRole="header">
            Check your email
          </T>
          <T variant="body" tone="inkSoft">
            We sent a link to {sentTo}. Open it to confirm your account, then come back and sign in. It can take a few
            minutes; check spam too.
          </T>
        </View>
        <Button label="Go to sign in" onPress={() => router.replace({ pathname: '/sign-in', params: { email: sentTo } })} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: 'transparent' }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l, paddingBottom: space.xxl }}>
        <T variant="largeTitle" accessibilityRole="header">
          Create your account
        </T>
        <T variant="body" tone="inkSoft" style={{ marginTop: -space.s }}>
          Your expenses are saved to your account, so they’re safe if you change phones.
        </T>
        <Field ref={firstRef} label="First name" value={first} onChangeText={setFirst} autoComplete="given-name" textContentType="givenName" error={errors.first} />
        <Field ref={lastRef} label="Last name" value={last} onChangeText={setLast} autoComplete="family-name" textContentType="familyName" error={errors.last} />
        <Field ref={emailRef} label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={errors.email} />
        <Field ref={passwordRef} label="Password" value={password} onChangeText={setPassword} secure autoComplete="new-password" textContentType="newPassword" error={errors.password} hint="At least 8 characters" />
        {formError ? (
          <T variant="sub" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
        <T variant="sub" tone="inkMute">
          By creating an account you agree to the{' '}
          <T variant="sub" tone="accent" accessibilityRole="link" onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}>
            Terms of Use
          </T>{' '}
          and the{' '}
          <T variant="sub" tone="accent" accessibilityRole="link" onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })}>
            Privacy Policy
          </T>
          .
        </T>
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <Button label="Create account" onPress={submit} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
