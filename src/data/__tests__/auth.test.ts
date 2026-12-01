import { describe, expect, it, jest } from '@jest/globals';

import { authMessage, sendPasswordReset, signIn, signOut, signUp } from '../auth';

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
    expect(reset).toHaveBeenCalledWith('a@x.co');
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
