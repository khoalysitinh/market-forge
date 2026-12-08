import { afterEach, describe, expect, it, vi } from 'vitest';
import { safeReturnTo } from './authNavigation';
afterEach(() => vi.unstubAllGlobals());
describe('safeReturnTo', () => {
 it('preserves internal page, filters and anchor', () => {
  vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
  expect(safeReturnTo('/news?page=2#article')).toBe('/news?page=2#article');
 });
 it('rejects external URLs, auth routes and auth hashes', () => {
  vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
  for (const path of ['https://evil.test', '//evil.test', '/login', '/signup/profile', '/news#/login', '/unknown', '/\\evil.test']) expect(safeReturnTo(path)).toBe('/');
 });
});
