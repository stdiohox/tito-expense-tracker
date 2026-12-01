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

/** Turns a Supabase Auth error into a sentence for the screen. */
export function authMessage(error: { message?: string; code?: string; status?: number } | null | undefined): string {
  const code = error?.code ?? '';
  const text = (error?.message ?? '').toLowerCase();
  if (code === 'invalid_credentials' || text.includes('invalid login credentials')) return 'That email and password don’t match. Check them and try again.';
  if (code === 'email_not_confirmed' || text.includes('email not confirmed')) return 'Confirm your email first: open the link we sent you, then sign in.';
  if (code === 'user_already_exists' || text.includes('already registered')) return 'There’s already an account with this email. Sign in instead.';
  if (code === 'weak_password' || text.includes('password should')) return 'Choose a stronger password: at least 8 characters.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || error?.status === 429) return 'Too many tries. Wait a few minutes and try again.';
  if (text.includes('network') || text.includes('fetch') || error?.status === 0) return OFFLINE;
  return 'Something went wrong. Try again in a moment.';
}

export type SignUpInput = { firstName: string; lastName: string; email: string; password: string };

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
      options: { data: { first_name: input.firstName.trim(), last_name: input.lastName.trim() } },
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
    const user = data.user;
    const meta = (user.user_metadata ?? {}) as { first_name?: string; last_name?: string };
    let firstName = meta.first_name ?? '';
    let lastName = meta.last_name ?? '';
    // The profile row is the source of truth once it exists (the name can change there later).
    const { data: row } = await client.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle();
    if (row) {
      firstName = (row as { first_name?: string }).first_name || firstName;
      lastName = (row as { last_name?: string }).last_name || lastName;
    }
    return { ok: true, profile: { firstName, lastName, email: user.email ?? email.trim() } };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

/** Sends the reset email. Says yes whether or not the email has an account (no account probing). */
export async function sendPasswordReset(email: string, client: Client = supabase): Promise<AuthResult> {
  if (!client) return { ok: true, local: true };
  try {
    const { error } = await client.auth.resetPasswordForEmail(email.trim());
    if (error && (error.status === 429 || (error as { code?: string }).code?.startsWith('over_'))) return { ok: false, message: authMessage(error) };
    if (error && authMessage(error) === OFFLINE) return { ok: false, message: OFFLINE };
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
