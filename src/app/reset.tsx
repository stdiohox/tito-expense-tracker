import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { announceError } from '@/components/announce';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { sendPasswordReset } from '@/data/auth';
import { T } from '@/components/text';
import { space } from '@/theme/tokens';
import { BrandGradient } from '@/components/brand-gradient';
import { AppearanceProvider } from '@/theme/use-theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Always the light Tito palette, on the same soft gradient as the onboarding. */
export default function Reset() {
  return (
    <AppearanceProvider mode="light">
      <BrandGradient style={{ flex: 1 }}>
        <ResetScreen />
      </BrandGradient>
    </AppearanceProvider>
  );
}

function ResetScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l }}>
        <T variant="largeTitle" accessibilityRole="header">
          Reset your password
        </T>
        <T variant="body" tone="inkSoft">
          Enter the email you signed up with and we’ll send you a code.
        </T>
        <Field
          ref={emailRef}
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={tried && !EMAIL.test(email.trim()) ? 'Enter a valid email' : null}
        />
        {formError ? (
          <T variant="sub" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
      </ScrollView>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <Button
          label="Send code"
          onPress={() => {
            if (busy) return;
            setTried(true);
            if (!EMAIL.test(email.trim())) return announceError('Enter a valid email', emailRef);
            setBusy(true);
            setFormError(null);
            // The email carries a code, typed in on the next screen, then Set a new password.
            sendPasswordReset(email).then((r) => {
              setBusy(false);
              if (r.ok) router.push({ pathname: '/verify', params: { email: email.trim(), kind: 'recovery' } });
              else setFormError(r.message);
            });
          }}
          loading={busy}
        />
      </View>
    </View>
  );
}

// A crash in this screen shows a calm error screen, never a white screen.
export { RouteErrorBoundary as ErrorBoundary } from '@/components/route-error';
