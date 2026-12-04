import { IconFingerprint, IconLock } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signOut as endSession } from '@/data/auth';
import { useActions, useStore } from '@/data/store';
import { authenticate, biometricInfo } from '@/lib/biometrics';
import { space } from '@/theme/tokens';
import { AppearanceProvider, useTheme } from '@/theme/use-theme';

import { BrandGradient } from './brand-gradient';
import { Button } from './button';
import { STROKE } from './icons';
import { LinkButton } from './link-button';
import { T } from './text';

/** Away from the app longer than this locks it again. */
const RELOCK_AFTER_MS = 60_000;

/**
 * The app lock: with "Unlock with Face ID" on, opening Pockitly (or coming back after a minute away)
 * covers it until Face ID, Touch ID, a fingerprint or the phone passcode says yes. The app stays
 * mounted underneath, so nothing is lost. "Sign in with password instead" signs out to Sign in.
 */
export function AppLock({ children }: { children: ReactNode }) {
  const { signedIn, lock } = useStore();
  const active = signedIn && lock;
  const [locked, setLocked] = useState(active);
  const leftAt = useRef<number | null>(null);

  // Turning the lock on (or signing in) doesn't lock straight away; turning it off unlocks.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setLocked(false);
  }

  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') leftAt.current = Date.now();
      if (s === 'active' && leftAt.current !== null && Date.now() - leftAt.current > RELOCK_AFTER_MS) setLocked(true);
      if (s === 'active') leftAt.current = null;
    });
    return () => sub.remove();
  }, [active]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {active && locked ? (
        <View style={StyleSheet.absoluteFill}>
          <AppearanceProvider mode="light">
            <LockScreen onUnlock={() => setLocked(false)} />
          </AppearanceProvider>
        </View>
      ) : null}
    </View>
  );
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useActions();
  const [label, setLabel] = useState('Face ID or fingerprint');
  const [message, setMessage] = useState<string | null>(null);
  const asked = useRef(false);

  const unlock = useCallback(async () => {
    setMessage(null);
    const r = await authenticate('Unlock Pockitly');
    if (r.ok) onUnlock();
    else if (!r.cancelled) setMessage(r.message);
  }, [onUnlock]);

  useEffect(() => {
    void biometricInfo().then((i) => setLabel(i.label));
    if (!asked.current) {
      asked.current = true;
      void unlock();
    }
  }, [unlock]);

  return (
    <BrandGradient style={{ flex: 1, paddingTop: insets.top + space.huge, paddingBottom: insets.bottom + space.l, paddingHorizontal: space.xl }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.l }}>
        <IconLock size={44} color={c.onBrand} strokeWidth={STROKE} />
        <T variant="largeTitle" accessibilityRole="header" style={{ textAlign: 'center' }}>
          Pockitly is locked
        </T>
        <T variant="body" tone="onBrandSoft" style={{ textAlign: 'center' }}>
          Unlock with {label} to see your expenses.
        </T>
        {message ? (
          <T variant="sub" tone="danger" accessibilityRole="alert" style={{ textAlign: 'center' }}>
            {message}
          </T>
        ) : null}
      </View>
      <View style={{ gap: space.s }}>
        <Button label={`Unlock with ${label}`} icon={<IconFingerprint size={20} color={c.onButton} strokeWidth={STROKE} />} onPress={unlock} />
        <LinkButton
          label="Sign in with password instead"
          onPress={async () => {
            await endSession();
            await signOut();
            onUnlock();
            router.replace('/sign-in');
          }}
        />
      </View>
    </BrandGradient>
  );
}
