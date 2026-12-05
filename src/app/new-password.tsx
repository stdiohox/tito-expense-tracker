import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { announceError } from '@/components/announce';
import { BrandGradient } from '@/components/brand-gradient';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { T } from '@/components/text';
import { currentProfile, setNewPassword } from '@/data/auth';
import { useActions } from '@/data/store';
import { space } from '@/theme/tokens';
import { AppearanceProvider } from '@/theme/use-theme';
import { PASSWORD_HINT, passwordProblem } from '@/domain/password';

/**
 * Set a new password: opened by the link in a password-reset email (auth-callback has already
 * started the session). Saving signs the person in on this phone and goes Home.
 */
export default function NewPassword() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <NewPasswordScreen />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function NewPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { updateSettings, signIn } = useActions();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const againRef = useRef<ComponentRef<typeof TextInput>>(null);

  const errors = {
    password: tried ? passwordProblem(password) : null,
    again: tried && !passwordProblem(password) && again !== password ? 'The two passwords don’t match' : null,
  };

  const submit = async () => {
    if (busy) return;
    setTried(true);
    const weak = passwordProblem(password);
    if (weak) return announceError(`${weak} in the password`, passwordRef);
    if (again !== password) return announceError('The two passwords don’t match', againRef);
    setBusy(true);
    setFormError(null);
    const r = await setNewPassword(password);
    if (!r.ok) {
      setFormError(r.message);
      setBusy(false);
      return;
    }
    const profile = await currentProfile();
    if (profile) await updateSettings({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });
    await signIn();
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: 'transparent' }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l, paddingBottom: space.xxl }}>
        <T variant="largeTitle" accessibilityRole="header">
          Set a new password
        </T>
        <T variant="body" tone="inkSoft" style={{ marginTop: -space.s }}>
          Choose a new password for your account. You’ll stay signed in on this phone.
        </T>
        <Field ref={passwordRef} label="New password" value={password} onChangeText={setPassword} secure autoComplete="new-password" textContentType="newPassword" error={errors.password} hint={PASSWORD_HINT} />
        <Field ref={againRef} label="Type it again" value={again} onChangeText={setAgain} secure autoComplete="new-password" textContentType="newPassword" error={errors.again} onSubmitEditing={submit} />
        {formError ? (
          <T variant="sub" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <Button label="Save new password" onPress={submit} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
