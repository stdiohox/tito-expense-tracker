/**
 * The password rule, the same as the Supabase project's (Authentication > Email): at least 8
 * characters, with an uppercase letter, a lowercase letter, a digit and a symbol. Checked in the app
 * first so people get a clear message, not a server error.
 */
export const PASSWORD_MIN = 8;

/** The symbols Supabase counts (its "symbol" set). A space or a letter like é does not count. */
const SYMBOL = /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/;

export const PASSWORD_HINT = 'At least 8 characters, with A–Z, a–z, a number and a symbol like ! or #';

/** What the password still needs, in plain words, or null when it meets the rule. */
export function passwordProblem(password: string): string | null {
  const missing: string[] = [];
  if (!/[A-Z]/.test(password)) missing.push('an uppercase letter');
  if (!/[a-z]/.test(password)) missing.push('a lowercase letter');
  if (!/[0-9]/.test(password)) missing.push('a number');
  if (!SYMBOL.test(password)) missing.push('a symbol like ! or #');
  const short = password.length < PASSWORD_MIN;
  if (!short && missing.length === 0) return null;
  const parts = [...(short ? [`at least ${PASSWORD_MIN} characters`] : []), ...missing];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  return `Use ${list}`;
}
