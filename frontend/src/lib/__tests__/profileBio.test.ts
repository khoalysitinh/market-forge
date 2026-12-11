import { describe, expect, it } from 'vitest';
import { clampBio, countBioChars, PROFILE_BIO_MAX_CHARS } from '../profileBio';

describe('profile bio helpers', () => {
  it('counts Vietnamese diacritics as one character each', () => {
    expect(countBioChars('Xin chào Việt Nam')).toBe(17);
  });

  it('counts emoji code points instead of UTF-16 code units', () => {
    expect(countBioChars('🙂🚀')).toBe(2);
  });

  it('clamps long pasted content to 300 Unicode characters', () => {
    const pasted = `${'ạ'.repeat(299)}🙂🚀`;
    const clamped = clampBio(pasted);
    expect(countBioChars(clamped)).toBe(PROFILE_BIO_MAX_CHARS);
    expect(clamped).toBe(`${'ạ'.repeat(299)}🙂`);
  });

  it('keeps empty bio empty so the user can clear it', () => {
    expect(clampBio('')).toBe('');
    expect(countBioChars('')).toBe(0);
  });
});
