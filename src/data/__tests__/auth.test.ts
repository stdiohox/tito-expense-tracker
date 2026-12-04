import { describe, expect, it, jest } from '@jest/globals';

import { authMessage, cleanCode, completeFromLink, deleteAccountOnServer, parseAuthLink, resendEmailCode, sendPasswordReset, setNewPassword, signIn, signOut, signUp, verifyEmailCode } from '../auth';

/** A loosely typed mock: these fakes answer with plain objects shaped like Supabase's replies. */
const mock = () => jest.fn<(...args: unknown[]) => Promise<unknown>>();

/* A fake Supabase client with just the calls auth.ts makes. */
function fakeClient(over: Partial<Record<string, ReturnType<typeof mock>>> = {}) {
  const maybeSingle = over.maybeSingle ?? mock().mockResolvedValue({ data: { first_name: 'Ada', last_name: 'Obi' } });
  const client = {
    auth: {
      signUp: over.signUp ?? mock(),
      signInWithPassword: over.signInWithPassword ?? mock(),
      resetPasswordForEmail: over.resetPasswordForEmail ?? mock().mockResolvedValue({ error: null }),
      signOut: over.signOut ?? mock().mockResolvedValue({ error: null }),
      verifyOtp: over.verifyOtp ?? mock(),
      resend: over.resend ?? mock().mockResolvedValue({ error: null }),
    },
    from: jest.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle }) }) })),
  };
  // The functions take a structural client; the fake has only what they use.
  return client as unknown as Parameters<typeof signIn>[2];
}

describe('accounts without Supabase configured', () => {
  it('keeps working on the device alone', async () => {
    expect(await signUp({ firstName: 'Ada', lastName: 'Obi', email: 'a@b.co', password: '12345678' }, null)).toEqual({ ok: true, local: true, needsConfirmation: false });
    expect(await signIn('a@b.co', 'x', null)).toEqual({ ok: true, local: true });
    expect(await sendPasswordReset('a@b.co', null)).toEqual({ ok: true, local: true });
    await expect(signOut(null)).resolves.toBeUndefined();
  });
});

describe('sign up', () => {
  it('sends the trimmed name as metadata and asks for confirmation when there is no session', async () => {
    const su = mock().mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null });
    const r = await signUp({ firstName: ' Ada ', lastName: ' Obi ', email: ' ada@x.co ', password: 'secret123' }, fakeClient({ signUp: su }));
    expect(su).toHaveBeenCalledWith({ email: 'ada@x.co', password: 'secret123', options: { data: { first_name: 'Ada', last_name: 'Obi' } } });
    expect(r).toEqual({ ok: true, needsConfirmation: true });
  });

  it('goes straight in when the project gives a session', async () => {
    const su = mock().mockResolvedValue({ data: { user: { identities: [{}] }, session: { access_token: 't' } }, error: null });
    expect(await signUp({ firstName: 'A', lastName: 'B', email: 'a@x.co', password: 'secret123' }, fakeClient({ signUp: su }))).toEqual({ ok: true, needsConfirmation: false });
  });

  it('says plainly when the email already has an account', async () => {
    const su = mock().mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null });
    const r = await signUp({ firstName: 'A', lastName: 'B', email: 'a@x.co', password: 'secret123' }, fakeClient({ signUp: su }));
    expect(r).toEqual({ ok: false, message: expect.stringContaining('already an account') });
  });

  it('never throws when the network fails', async () => {
    const su = mock().mockRejectedValue(new TypeError('Network request failed'));
    const r = await signUp({ firstName: 'A', lastName: 'B', email: 'a@x.co', password: 'secret123' }, fakeClient({ signUp: su }));
    expect(r).toEqual({ ok: false, message: expect.stringContaining('couldn’t reach the server') });
  });
});

describe('sign in', () => {
  it('returns the name from the profile and the account email', async () => {
    const si = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co', user_metadata: { first_name: 'Old', last_name: 'Name' } } }, error: null });
    expect(await signIn(' ada@x.co ', 'pw', fakeClient({ signInWithPassword: si }))).toEqual({ ok: true, profile: { firstName: 'Ada', lastName: 'Obi', email: 'ada@x.co' } });
    expect(si).toHaveBeenCalledWith({ email: 'ada@x.co', password: 'pw' });
  });

  it('falls back to the sign-up metadata when there is no profile row', async () => {
    const si = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co', user_metadata: { first_name: 'Ada', last_name: 'Obi' } } }, error: null });
    const r = await signIn('ada@x.co', 'pw', fakeClient({ signInWithPassword: si, maybeSingle: mock().mockResolvedValue({ data: null }) }));
    expect(r).toEqual({ ok: true, profile: { firstName: 'Ada', lastName: 'Obi', email: 'ada@x.co' } });
  });

  it('explains a wrong password and an unconfirmed email', async () => {
    const wrong = mock().mockResolvedValue({ data: { user: null }, error: { code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 } });
    expect(await signIn('a@x.co', 'pw', fakeClient({ signInWithPassword: wrong }))).toEqual({ ok: false, message: expect.stringContaining('don’t match') });
    const unconfirmed = mock().mockResolvedValue({ data: { user: null }, error: { code: 'email_not_confirmed', message: 'Email not confirmed', status: 400 } });
    expect(await signIn('a@x.co', 'pw', fakeClient({ signInWithPassword: unconfirmed }))).toEqual({ ok: false, message: expect.stringContaining('Confirm your email') });
  });
});

describe('password reset', () => {
  it('says yes whether or not the email has an account', async () => {
    const reset = mock().mockResolvedValue({ error: { message: 'User not found', status: 400 } });
    expect(await sendPasswordReset(' a@x.co ', fakeClient({ resetPasswordForEmail: reset }))).toEqual({ ok: true });
    expect(reset).toHaveBeenCalledWith('a@x.co', undefined);
  });

  it('reports a rate limit', async () => {
    const reset = mock().mockResolvedValue({ error: { message: 'rate limit', status: 429 } });
    expect(await sendPasswordReset('a@x.co', fakeClient({ resetPasswordForEmail: reset }))).toEqual({ ok: false, message: expect.stringContaining('Too many tries') });
  });
});

describe('sign out', () => {
  it('ends the session on this phone only and never throws', async () => {
    const so = mock().mockRejectedValue(new Error('offline'));
    await expect(signOut(fakeClient({ signOut: so }))).resolves.toBeUndefined();
    expect(so).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('error messages', () => {
  it('falls back to a calm sentence', () => {
    expect(authMessage({ message: 'weird' })).toBe('Something went wrong. Try again in a moment.');
    expect(authMessage(null)).toBe('Something went wrong. Try again in a moment.');
  });
});

describe('the confirmation link', () => {
  it('reads tokens from the fragment or the query string', () => {
    expect(parseAuthLink('pockitly://auth-callback#access_token=a.b&refresh_token=r1&type=signup&expires_in=3600')).toEqual({ accessToken: 'a.b', refreshToken: 'r1', type: 'signup' });
    expect(parseAuthLink('exp://192.168.0.2:8081/--/auth-callback?access_token=x&refresh_token=y')).toEqual({ accessToken: 'x', refreshToken: 'y', type: '' });
  });

  it('reads an error, and ignores a link with nothing in it', () => {
    expect(parseAuthLink('pockitly://auth-callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid')).toEqual({ error: 'otp_expired' });
    expect(parseAuthLink('pockitly://auth-callback')).toBeNull();
  });

  it('starts the session and says a sign-up is a first sign-in', async () => {
    const setSession = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co', user_metadata: {} } }, error: null });
    const client = fakeClient();
    (client as unknown as { auth: Record<string, unknown> }).auth.setSession = setSession;
    const r = await completeFromLink('pockitly://auth-callback#access_token=a&refresh_token=r&type=signup', client);
    expect(setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(r).toEqual({ ok: true, firstSignIn: true, recovery: false, profile: { firstName: 'Ada', lastName: 'Obi', email: 'ada@x.co' } });
  });

  it('explains an expired link without calling the server', async () => {
    const setSession = mock();
    const client = fakeClient();
    (client as unknown as { auth: Record<string, unknown> }).auth.setSession = setSession;
    const r = await completeFromLink('pockitly://auth-callback#error=access_denied&error_code=otp_expired', client);
    expect(r).toEqual({ ok: false, message: expect.stringContaining('expired') });
    expect(setSession).not.toHaveBeenCalled();
  });
});

describe('deleting the account on the server', () => {
  it('calls delete_my_account and says yes', async () => {
    const rpc = mock().mockResolvedValue({ data: null, error: null });
    expect(await deleteAccountOnServer({ rpc } as unknown as Parameters<typeof deleteAccountOnServer>[0])).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith('delete_my_account');
  });

  it('says why when it fails, so the phone is not wiped', async () => {
    const signedOut = mock().mockResolvedValue({ data: null, error: { message: 'not signed in' } });
    expect(await deleteAccountOnServer({ rpc: signedOut } as unknown as Parameters<typeof deleteAccountOnServer>[0])).toEqual({ ok: false, message: expect.stringContaining('Sign in again') });
    const offline = mock().mockRejectedValue(new TypeError('Network request failed'));
    expect(await deleteAccountOnServer({ rpc: offline } as unknown as Parameters<typeof deleteAccountOnServer>[0])).toEqual({ ok: false, message: expect.stringContaining('couldn’t reach') });
  });

  it('works on the device alone without Supabase', async () => {
    expect(await deleteAccountOnServer(null)).toEqual({ ok: true, local: true });
  });
});

describe('password reset in the app', () => {
  it('asks for the reset link to open the app', async () => {
    const reset = mock().mockResolvedValue({ error: null });
    await sendPasswordReset('a@x.co', fakeClient({ resetPasswordForEmail: reset }), 'pockitly://auth-callback');
    expect(reset).toHaveBeenCalledWith('a@x.co', { redirectTo: 'pockitly://auth-callback' });
  });

  it('marks a reset link as a recovery', async () => {
    const setSession = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co', user_metadata: {} } }, error: null });
    const client = fakeClient();
    (client as unknown as { auth: Record<string, unknown> }).auth.setSession = setSession;
    const r = await completeFromLink('pockitly://auth-callback#access_token=a&refresh_token=r&type=recovery', client);
    expect(r).toEqual(expect.objectContaining({ ok: true, recovery: true, firstSignIn: false }));
  });

  it('saves the new password, and refuses the same one', async () => {
    const ok = mock().mockResolvedValue({ data: {}, error: null });
    const c1 = fakeClient();
    (c1 as unknown as { auth: Record<string, unknown> }).auth.updateUser = ok;
    expect(await setNewPassword('newpass123', c1)).toEqual({ ok: true });
    expect(ok).toHaveBeenCalledWith({ password: 'newpass123' });
    const same = mock().mockResolvedValue({ data: {}, error: { code: 'same_password', message: 'New password should be different' } });
    const c2 = fakeClient();
    (c2 as unknown as { auth: Record<string, unknown> }).auth.updateUser = same;
    expect(await setNewPassword('oldpass123', c2)).toEqual({ ok: false, message: expect.stringContaining('haven’t used') });
  });
});

describe('codes from emails', () => {
  it('keeps only the digits of a typed or pasted code', () => {
    expect(cleanCode(' 482 913 ')).toBe('482913');
    expect(cleanCode('482-913')).toBe('482913');
    expect(cleanCode('12345678901234')).toBe('1234567890');
  });

  it('confirms a sign-up with the code and returns the profile', async () => {
    const v = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co' } }, error: null });
    const r = await verifyEmailCode(' ada@x.co ', '482 913', 'signup', fakeClient({ verifyOtp: v }));
    expect(v).toHaveBeenCalledWith({ email: 'ada@x.co', token: '482913', type: 'email' });
    expect(r).toEqual({ ok: true, profile: { firstName: 'Ada', lastName: 'Obi', email: 'ada@x.co' } });
  });

  it('checks a reset code as a recovery', async () => {
    const v = mock().mockResolvedValue({ data: { user: { id: 'u1', email: 'ada@x.co' } }, error: null });
    await verifyEmailCode('ada@x.co', '12345678', 'recovery', fakeClient({ verifyOtp: v }));
    expect(v).toHaveBeenCalledWith({ email: 'ada@x.co', token: '12345678', type: 'recovery' });
  });

  it('says plainly when the code is short, wrong or expired', async () => {
    const v = mock();
    expect(await verifyEmailCode('a@x.co', '123', 'signup', fakeClient({ verifyOtp: v }))).toEqual({ ok: false, message: 'Enter the whole code from the email.' });
    expect(v).not.toHaveBeenCalled();
    v.mockResolvedValue({ data: { user: null }, error: { code: 'otp_expired', status: 403, message: 'Token has expired or is invalid' } });
    const r = await verifyEmailCode('a@x.co', '123456', 'signup', fakeClient({ verifyOtp: v }));
    expect(r).toEqual({ ok: false, message: expect.stringContaining('wrong or has expired') });
  });

  it('is offline-safe when the request throws', async () => {
    const v = mock().mockRejectedValue(new Error('Network request failed'));
    expect(await verifyEmailCode('a@x.co', '123456', 'signup', fakeClient({ verifyOtp: v }))).toEqual({ ok: false, message: expect.stringContaining('couldn’t reach') });
  });

  it('resends the confirmation for a sign-up and the reset email for a reset', async () => {
    const resend = mock().mockResolvedValue({ error: null });
    const reset = mock().mockResolvedValue({ error: null });
    const client = fakeClient({ resend, resetPasswordForEmail: reset });
    expect(await resendEmailCode(' a@x.co ', 'signup', client)).toEqual({ ok: true });
    expect(resend).toHaveBeenCalledWith({ type: 'signup', email: 'a@x.co' });
    expect(await resendEmailCode('a@x.co', 'recovery', client)).toEqual({ ok: true });
    expect(reset).toHaveBeenCalled();
  });
});
