import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { announceError } from '@/components/announce';
import { BrandGradient } from '@/components/brand-gradient';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { LinkButton } from '@/components/link-button';
import { T } from '@/components/text';
import { cleanCode, resendEmailCode, verifyEmailCode, type CodeKind } from '@/data/auth';
import { useActions } from '@/data/store';
import { space } from '@/theme/tokens';
import { AppearanceProvider } from '@/theme/use-theme';

/** Seconds before another code can be sent (Supabase also limits how often it sends). */
const RESEND_WAIT = 60;

/**
 * Enter the code from the email: after sign-up (confirms the account, then Setup) or after
 * "Forgot your password?" (then Set a new password). The email can be read on any device, since
 * nothing has to be tapped on this phone.
 */
export default function Verify() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <VerifyScreen />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function VerifyScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string; kind?: string; fresh?: string }>();
  const email = (params.email ?? '').trim();
  const kind: CodeKind = params.kind === 'recovery' ? 'recovery' : 'signup';
  const { updateSettings, signIn } = useActions();
  const [code, setCode] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // From sign-in (fresh=0) no code was just sent, so a new one can be asked for straight away.
  const [wait, setWait] = useState(params.fresh === '0' ? 0 : RESEND_WAIT);
  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
  }, []);

  // Counts down to when "Send a new code" is allowed again.
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const digits = cleanCode(code);
  const codeError = tried && digits.length < 6 ? 'Enter the whole code from the email' : null;

  const submit = async () => {
    if (busy) return;
    setTried(true);
    if (digits.length < 6) return announceError('Enter the whole code from the email', codeRef);
    setBusy(true);
    setFormError(null);
    setNote(null);
    const r = await verifyEmailCode(email, digits, kind);
    if (!alive.current) return;
    if (!r.ok) {
      setFormError(r.message);
      setBusy(false);
      return;
    }
    if (kind === 'recovery') {
      // The session is open; the new password comes next.
      router.replace('/new-password');
      return;
    }
    if (r.profile) await updateSettings({ firstName: r.profile.firstName, lastName: r.profile.lastName, email: r.profile.email });
    // A confirmed sign-up is a new account: the three-step setup comes next.
    await signIn({ newAccount: true });
    router.replace('/setup');
  };

  const resend = async () => {
    if (wait > 0 || busy) return;
    setFormError(null);
    setNote(null);
    setWait(RESEND_WAIT);
    const r = await resendEmailCode(email, kind);
    if (!alive.current) return;
    if (r.ok) setNote(`A new code is on its way to ${email}.`);
    else setFormError(r.message);
  };

  if (!email) {
    return (
      <View style={{ flex: 1, paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l, gap: space.l }}>
        <T variant="largeTitle" accessibilityRole="header">
          Something’s missing
        </T>
        <T variant="body" tone="inkSoft">
          We don’t know which email to check. Go back and enter your email again.
        </T>
        <Button label="Go to sign in" onPress={() => router.replace('/sign-in')} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: 'transparent' }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l, paddingBottom: space.xxl }}>
        <T variant="largeTitle" accessibilityRole="header">
          Enter the code
        </T>
        <T variant="body" tone="inkSoft" style={{ marginTop: -space.s }}>
          {kind === 'recovery'
            ? `If ${email} has an account, we’ve emailed it a code to reset your password.`
            : `We’ve emailed a code to ${email} to confirm your account.`}{' '}
          You can open the email on any device. It can take a minute; check spam too.
        </T>
        <Field
          ref={codeRef}
          label="Code from the email"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus
          maxLength={14}
          error={codeError}
          onSubmitEditing={submit}
        />
        {formError ? (
          <T variant="sub" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
        {note ? (
          <T variant="sub" tone="inkSoft" accessibilityLiveRegion="polite">
            {note}
          </T>
        ) : null}
        {wait > 0 ? (
          <T variant="sub" tone="inkMute">
            You can send a new code in {wait} s.
          </T>
        ) : (
          <LinkButton label="Send a new code" onPress={resend} />
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <Button label={kind === 'recovery' ? 'Continue' : 'Confirm my account'} onPress={submit} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
