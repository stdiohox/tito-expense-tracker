import { Platform } from 'react-native';

/*
 * Face ID / Touch ID / fingerprint for the app lock (expo-local-authentication). The phone's
 * passcode is allowed as a backup. Loaded only when used, so tests and the web never touch it.
 * In Expo Go on iPhone, Face ID isn't available (Expo Go lacks the permission), so the phone asks
 * for its passcode instead; a real build uses Face ID (app.json: faceIDPermission).
 */

type LA = typeof import('expo-local-authentication');
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

function la(): LA | null {
  if (!supported) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-local-authentication') as LA;
  } catch {
    return null;
  }
}

export type BiometricInfo = { available: boolean; enrolled: boolean; label: string };

/** What this phone offers, and what to call it ("Face ID", "Touch ID", "fingerprint"…). */
export async function biometricInfo(): Promise<BiometricInfo> {
  const m = la();
  if (!m) return { available: false, enrolled: false, label: 'Face ID or fingerprint' };
  try {
    const [hardware, enrolled, types] = await Promise.all([m.hasHardwareAsync(), m.isEnrolledAsync(), m.supportedAuthenticationTypesAsync()]);
    const face = types.includes(m.AuthenticationType.FACIAL_RECOGNITION);
    const finger = types.includes(m.AuthenticationType.FINGERPRINT);
    const label = Platform.OS === 'ios' ? (face ? 'Face ID' : 'Touch ID') : face && !finger ? 'face unlock' : 'fingerprint';
    return { available: hardware, enrolled, label };
  } catch {
    return { available: false, enrolled: false, label: 'Face ID or fingerprint' };
  }
}

export type AuthResult = { ok: true } | { ok: false; cancelled: boolean; message: string };

/** Asks for Face ID / fingerprint (or the phone passcode). Never throws. */
export async function authenticate(promptMessage: string): Promise<AuthResult> {
  const m = la();
  if (!m) return { ok: false, cancelled: false, message: 'Unlocking with Face ID or fingerprint isn’t available here.' };
  try {
    const r = await m.authenticateAsync({ promptMessage, cancelLabel: 'Cancel', disableDeviceFallback: false });
    if (r.success) return { ok: true };
    const cancelled = r.error === 'user_cancel' || r.error === 'system_cancel' || r.error === 'app_cancel';
    const message =
      r.error === 'lockout'
        ? 'Too many tries. Use your phone’s passcode, or sign in with your password.'
        : r.error === 'not_enrolled' || r.error === 'passcode_not_set'
          ? 'Set up Face ID, a fingerprint or a passcode in your phone’s settings first.'
          : 'That didn’t work. Try again.';
    return { ok: false, cancelled, message };
  } catch {
    return { ok: false, cancelled: false, message: 'That didn’t work. Try again.' };
  }
}
