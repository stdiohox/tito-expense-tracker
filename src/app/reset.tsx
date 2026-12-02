import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { announceError } from '@/components/announce';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import * as Linking from 'expo-linking';
import { sendPasswordReset } from '@/data/auth';
import { backOr } from '@/components/nav';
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
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);

  if (sent) {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent', paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.l }}>
        <View style={{ flex: 1, gap: space.l }}>
          <T variant="largeTitle" accessibilityRole="header">
            Check your email
          </T>
          <T variant="body" tone="inkSoft">
            If {email.trim()} has an account, a link to set a new password is on its way. It can take a few minutes; check
            spam too.
          </T>
        </View>
        <Button label="Back to sign in" onPress={() => backOr('/sign-in')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.l }}>
        <T variant="largeTitle" accessibilityRole="header">
          Reset your password
        </T>
        <T variant="body" tone="inkSoft">
          Enter the email you signed up with and we’ll send you a link.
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
          label="Send reset link"
          onPress={() => {
            if (busy) return;
            setTried(true);
            if (!EMAIL.test(email.trim())) return announceError('Enter a valid email', emailRef);
            setBusy(true);
            setFormError(null);
            // The email's link opens the app (auth-callback → Set a new password), not the website.
            sendPasswordReset(email, undefined, Linking.createURL('auth-callback')).then((r) => {
              setBusy(false);
              if (r.ok) setSent(true);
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
