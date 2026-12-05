import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

/*
 * The app lock, with a pretend Face ID: whether it says yes is up to each test.
 */

let mockAnswer: { success: boolean; error?: string } = { success: true };
jest.mock('expo-local-authentication', () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
  hasHardwareAsync: async () => true,
  isEnrolledAsync: async () => true,
  supportedAuthenticationTypesAsync: async () => [2],
  authenticateAsync: async () => mockAnswer,
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { mockReanimated, mockWorklets } = require('../../jest.mocks');
Object.assign(jest.requireMock('react-native-reanimated') as object, mockReanimated());
Object.assign(jest.requireMock('react-native-worklets') as object, mockWorklets());

// eslint-disable-next-line import/first
import { authenticate, biometricInfo } from '@/lib/biometrics';

jest.setTimeout(60_000);
const APP = './src/app';
const press = async (label: string | RegExp) => fireEvent.press(screen.getAllByLabelText(label).at(-1)!);
const pressText = async (text: string) => fireEvent.press(screen.getAllByText(text).at(-1)!);
const type = async (label: string | RegExp, text: string) => fireEvent.changeText(screen.getAllByLabelText(label).at(-1)!, text);

beforeEach(() => {
  mockAnswer = { success: true };
});

describe('biometrics', () => {
  it('names what the phone has', async () => {
    expect(await biometricInfo()).toEqual({ available: true, enrolled: true, label: 'Face ID' });
  });

  it('says yes, stays quiet on cancel, and explains a lockout', async () => {
    expect(await authenticate('x')).toEqual({ ok: true });
    mockAnswer = { success: false, error: 'user_cancel' };
    expect(await authenticate('x')).toEqual(expect.objectContaining({ ok: false, cancelled: true }));
    mockAnswer = { success: false, error: 'lockout' };
    expect(await authenticate('x')).toEqual(expect.objectContaining({ ok: false, cancelled: false, message: expect.stringContaining('Too many tries') }));
  });
});

async function signUp() {
  await renderRouter(APP, { initialUrl: '/' });
  await screen.findByLabelText('Skip to the last slide');
  await press('Skip to the last slide');
  await press('Create an account');
  await screen.findByLabelText('First name');
  await type('First name', 'Ada');
  await type('Last name', 'Obi');
  await type('Email', 'ada@example.test');
  await type('Password', 'Testpass123!');
  await press('Create account');
  await screen.findByText('Your currencies');
  await press('Continue');
  await screen.findByText('How hands-on do you want to be?');
  await press('Continue');
  await screen.findByText('Your categories');
  await press('Finish');
  await screen.findByText('Hello, Ada');
}

describe('the app lock', () => {
  it('locks on the next launch until Face ID says yes', async () => {
    await signUp();
    await press('Settings');
    await screen.findByLabelText('Unlock with Face ID');
    await act(async () => {
      fireEvent(screen.getByLabelText('Unlock with Face ID'), 'valueChange', true);
      // Let the switch's checks (Face ID, then saving) finish inside this act.
      for (let i = 0; i < 30; i++) await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByLabelText('Unlock with Face ID').props.value).toBe(true));
    // Close and reopen the app: Face ID says no at first.
    mockAnswer = { success: false, error: 'authentication_failed' };
    await screen.unmount();
    await renderRouter(APP, { initialUrl: '/' });
    await screen.findByText(/Hello, Ada|Pockitly is locked|Welcome back|went wrong|didn/, {}, { timeout: 15000 }).catch(() => null);
    await screen.findByText('Pockitly is locked');
    await screen.findByText('That didn’t work. Try again.');
    mockAnswer = { success: true };
    await press('Unlock with Face ID');
    await screen.findByText('Hello, Ada');
    expect(screen.queryByText('Pockitly is locked')).toBeNull();
  });

  it('offers signing in with the password instead', async () => {
    await signUp();
    await press('Settings');
    await screen.findByLabelText('Unlock with Face ID');
    await act(async () => {
      fireEvent(screen.getByLabelText('Unlock with Face ID'), 'valueChange', true);
      // Let the switch's checks (Face ID, then saving) finish inside this act.
      for (let i = 0; i < 30; i++) await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByLabelText('Unlock with Face ID').props.value).toBe(true));
    mockAnswer = { success: false, error: 'user_cancel' };
    await screen.unmount();
    await renderRouter(APP, { initialUrl: '/' });
    await screen.findByText('Pockitly is locked');
    await pressText('Sign in with password instead');
    await screen.findByText('Welcome back');
  });
});
