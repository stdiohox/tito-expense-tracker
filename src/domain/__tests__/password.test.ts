import { describe, expect, it } from '@jest/globals';

import { passwordProblem } from '../password';

describe('passwordProblem', () => {
  it('accepts a password with every kind of character', () => {
    expect(passwordProblem('Testpass1!')).toBeNull();
    expect(passwordProblem('Naira#2026')).toBeNull();
  });

  it('says what is missing, in plain words', () => {
    expect(passwordProblem('testpass123')).toBe('Use an uppercase letter and a symbol like ! or #');
    expect(passwordProblem('TESTPASS1!')).toBe('Use a lowercase letter');
    expect(passwordProblem('Testpass!!')).toBe('Use a number');
    expect(passwordProblem('Ab1!')).toBe('Use at least 8 characters');
    expect(passwordProblem('')).toBe('Use at least 8 characters, an uppercase letter, a lowercase letter, a number and a symbol like ! or #');
  });

  it('counts only the symbols Supabase counts', () => {
    expect(passwordProblem('Testpass1 ')).toBe('Use a symbol like ! or #');
    expect(passwordProblem('Testpass1é')).toBe('Use a symbol like ! or #');
    expect(passwordProblem('Testpass1~')).toBeNull();
  });
});
