import type { SupabaseClient } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

/*
 * Accounts with Supabase Auth (Phase 2B). Each function takes the client as its last argument so
 * tests can pass a fake one; the app uses the shared client from lib/supabase. When Supabase isn't
 * configured (no EXPO_PUBLIC_SUPABASE_* variables, as in tests), the client is null and every
 * function answers `{ ok: true, local: true }`, so the app keeps working on the device alone.
 *
 * Errors come back as calm, plain sentences for the screen; nothing here throws for a wrong
 * password or a network problem.
 */

export type AuthResult<T = object> = ({ ok: true; local?: boolean } & Partial<T>) | { ok: false; message: string };

type Client = Pick<SupabaseClient, 'auth' | 'from'> | null;

const OFFLINE = 'We couldn’t reach the server. Check your connection and try again.';

/** Sign-in with an account whose email isn't confirmed yet (the sign-in screen offers the code). */
export const NOT_CONFIRMED = 'Confirm your email first: enter the code we emailed you.';

/** Turns a Supabase Auth error into a sentence for the screen. */
export function authMessage(error: { message?: string; code?: string; status?: number } | null | undefined): string {
  const code = error?.code ?? '';
  const text = (error?.message ?? '').toLowerCase();
  if (code === 'invalid_credentials' || text.includes('invalid login credentials')) return 'That email and password don’t match. Check them and try again.';
  if (code === 'email_not_confirmed' || text.includes('email not confirmed')) return NOT_CONFIRMED;
  if (code === 'user_already_exists' || text.includes('already registered')) return 'There’s already an account with this email. Sign in instead.';
  if (code === 'weak_password' || text.includes('password should')) return 'Choose a stronger password: at least 8 characters, with A–Z, a–z, a number and a symbol like ! or #.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || error?.status === 429) return 'Too many tries. Wait a few minutes and try again.';
  if (text.includes('network') || text.includes('fetch') || error?.status === 0) return OFFLINE;
  return 'Something went wrong. Try again in a moment.';
}

export type SignUpInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  /** Where the confirmation link sends people: the app's auth-callback screen (see confirmLink). */
  redirectTo?: string;
};

/**
 * Creates the account. The first and last name go into the user's metadata, and the database copies
 * them into `profiles`. With email confirmation on (the project's setting), there is no session yet:
 * `needsConfirmation` is true and the user signs in after opening the link in the email.
 */
export async function signUp(input: SignUpInput, client: Client = supabase): Promise<AuthResult<{ needsConfirmation: boolean }>> {
  if (!client) return { ok: true, local: true, needsConfirmation: false };
  try {
    const { data, error } = await client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: { first_name: input.firstName.trim(), last_name: input.lastName.trim() },
        ...(input.redirectTo ? { emailRedirectTo: input.redirectTo } : {}),
      },
    });
    if (error) return { ok: false, message: authMessage(error) };
    // Supabase answers an already-registered, confirmed email with a user that has no identities
    // (so it doesn't reveal who has an account); say so plainly.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { ok: false, message: authMessage({ code: 'user_already_exists' }) };
    }
    return { ok: true, needsConfirmation: !data.session };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

export type Profile = { firstName: string; lastName: string; email: string };

/** Signs in and returns the account's name and email from its profile. */
export async function signIn(email: string, password: string, client: Client = supabase): Promise<AuthResult<{ profile: Profile }>> {
  if (!client) return { ok: true, local: true };
  try {
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) return { ok: false, message: authMessage(error) };
    return { ok: true, profile: await loadProfile(client, data.user, email.trim()) };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

type User = { id: string; email?: string; user_metadata?: Record<string, unknown> };

/** The account's name (the profile row wins over the sign-up metadata) and email. */
async function loadProfile(client: NonNullable<Client>, user: User, fallbackEmail = ''): Promise<Profile> {
  const meta = (user.user_metadata ?? {}) as { first_name?: string; last_name?: string };
  let firstName = meta.first_name ?? '';
  let lastName = meta.last_name ?? '';
  // The profile row is the source of truth once it exists (the name can change there later).
  const { data: row } = await client.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle();
  if (row) {
    firstName = (row as { first_name?: string }).first_name || firstName;
    lastName = (row as { last_name?: string }).last_name || lastName;
  }
  return { firstName, lastName, email: user.email ?? fallbackEmail };
}

/**
 * Reads what Supabase put on the link it opened the app with, after the user tapped the link in
 * their email: tokens (`#access_token=…&refresh_token=…&type=signup`) or an error
 * (`#error=…&error_code=otp_expired&error_description=…`), in the fragment or the query string.
 */
export function parseAuthLink(url: string): { accessToken: string; refreshToken: string; type: string } | { error: string } | null {
  const params = new Map<string, string>();
  const take = (part: string | undefined) => {
    if (!part) return;
    for (const pair of part.split('&')) {
      const i = pair.indexOf('=');
      if (i <= 0) continue;
      try {
        params.set(decodeURIComponent(pair.slice(0, i)), decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' ')));
      } catch {
        // A malformed pair is ignored.
      }
    }
  };
  const hash = url.indexOf('#');
  const query = url.indexOf('?');
  take(query >= 0 ? url.slice(query + 1, hash > query ? hash : undefined) : undefined);
  take(hash >= 0 ? url.slice(hash + 1) : undefined);
  const code = params.get('error_code') ?? params.get('error');
  if (code) return { error: code };
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) return { accessToken, refreshToken, type: params.get('type') ?? '' };
  return null;
}

/**
 * Finishes signing in from the link in a confirmation email: starts the session with the link's
 * tokens and returns the account's name and email. `firstSignIn` is true for a sign-up
 * confirmation, so the app can run setup.
 */
export async function completeFromLink(url: string, client: Client = supabase): Promise<AuthResult<{ profile: Profile; firstSignIn: boolean; recovery: boolean }>> {
  if (!client) return { ok: false, message: 'Accounts aren’t set up in this build.' };
  const link = parseAuthLink(url);
  if (!link) return { ok: false, message: 'This link isn’t complete. Open the newest email from us and tap the link again, or sign in.' };
  if ('error' in link) {
    return {
      ok: false,
      message:
        link.error === 'otp_expired'
          ? 'This link has expired or was already used. If you confirmed already, just sign in.'
          : 'This link didn’t work. Sign in, or create the account again to get a new link.',
    };
  }
  try {
    const { data, error } = await client.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
    if (error || !data.user) return { ok: false, message: authMessage(error) };
    return { ok: true, profile: await loadProfile(client, data.user), firstSignIn: link.type === 'signup', recovery: link.type === 'recovery' };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** Sends the reset email. Says yes whether or not the email has an account (no account probing). */
export async function sendPasswordReset(email: string, client: Client = supabase, redirectTo?: string): Promise<AuthResult> {
  if (!client) return { ok: true, local: true };
  try {
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), redirectTo ? { redirectTo } : undefined);
    if (error && (error.status === 429 || (error as { code?: string }).code?.startsWith('over_'))) return { ok: false, message: authMessage(error) };
    if (error && authMessage(error) === OFFLINE) return { ok: false, message: OFFLINE };
    return { ok: true };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** What a code from an email is for: confirming a new account, or resetting a password. */
export type CodeKind = 'signup' | 'recovery';

/** The digits of a code as typed or pasted ("482 913", "482-913"); Supabase codes are 6 to 10 digits. */
export function cleanCode(input: string): string {
  return input.replace(/\D/g, '').slice(0, 10);
}

/**
 * Checks the code from a confirmation or password-reset email (shown as {{ .Token }} in the
 * templates), so the email can be read anywhere: a laptop, another phone. A right code opens the
 * session on this phone: for a sign-up, with the account's name and email; for a reset, the new
 * password comes next.
 */
export async function verifyEmailCode(email: string, code: string, kind: CodeKind, client: Client = supabase): Promise<AuthResult<{ profile: Profile }>> {
  if (!client) return { ok: false, message: 'Accounts aren’t set up in this build.' };
  const token = cleanCode(code);
  if (token.length < 6) return { ok: false, message: 'Enter the whole code from the email.' };
  try {
    const { data, error } = await client.auth.verifyOtp({ email: email.trim(), token, type: kind === 'signup' ? 'email' : 'recovery' });
    if (error || !data.user) {
      const c = (error as { code?: string } | null)?.code ?? '';
      if (c === 'otp_expired' || c === 'otp_invalid' || error?.status === 403) {
        return { ok: false, message: 'That code is wrong or has expired. Check the newest email from us, or send a new code.' };
      }
      return { ok: false, message: authMessage(error) };
    }
    return { ok: true, profile: await loadProfile(client, data.user, email.trim()) };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** Sends a new code: the confirmation email again for a sign-up, the reset email again for a reset. */
export async function resendEmailCode(email: string, kind: CodeKind, client: Client = supabase): Promise<AuthResult> {
  if (kind === 'recovery') return sendPasswordReset(email, client);
  if (!client) return { ok: true, local: true };
  try {
    const { error } = await client.auth.resend({ type: 'signup', email: email.trim() });
    if (error) return { ok: false, message: authMessage(error) };
    return { ok: true };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** The signed-in account's name and email (after a link opened the session). */
export async function currentProfile(client: Client = supabase): Promise<Profile | null> {
  if (!client) return null;
  try {
    const { data } = await client.auth.getUser();
    return data.user ? await loadProfile(client, data.user) : null;
  } catch {
    return null;
  }
}

/** After a password-reset link: sets the new password for the signed-in session. */
export async function setNewPassword(password: string, client: Client = supabase): Promise<AuthResult> {
  if (!client) return { ok: false, message: 'Accounts aren’t set up in this build.' };
  try {
    const { error } = await client.auth.updateUser({ password });
    if (error) {
      const code = (error as { code?: string }).code;
      if (code === 'same_password') return { ok: false, message: 'Choose a password you haven’t used for this account.' };
      return { ok: false, message: authMessage(error) };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/**
 * Deletes the signed-in account on the server (delete_my_account: the account and, with it, every
 * row it owns). The app wipes the phone only after this says yes.
 */
export async function deleteAccountOnServer(client: Pick<SupabaseClient, 'rpc'> | null = supabase): Promise<AuthResult> {
  if (!client) return { ok: true, local: true };
  try {
    const { error } = await client.rpc('delete_my_account');
    if (error) {
      const text = (error.message ?? '').toLowerCase();
      if (text.includes('not signed in') || text.includes('jwt')) return { ok: false, message: 'Sign in again, then delete your account.' };
      if (text.includes('fetch') || text.includes('network')) return { ok: false, message: OFFLINE };
      return { ok: false, message: 'Your account couldn’t be deleted. Try again in a moment.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** Ends the session on this phone. Local data stays (sign-out keeps the data, as before). */
export async function signOut(client: Client = supabase): Promise<void> {
  if (!client) return;
  try {
    await client.auth.signOut({ scope: 'local' });
  } catch {
    // Signing out locally never needs the network; ignore a failed server call.
  }
}
