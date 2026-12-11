export const PROFILE_BIO_MAX_CHARS = 300;

export function countBioChars(value: string): number {
  return Array.from(value).length;
}

export function clampBio(value: string): string {
  return Array.from(value).slice(0, PROFILE_BIO_MAX_CHARS).join('');
}
