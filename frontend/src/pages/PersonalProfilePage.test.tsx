import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react', async (importOriginal) => ({
  ...await importOriginal<typeof import('react')>(),
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function setupPage() {
  const [{ PersonalProfilePage }, { acceptSession }] = await Promise.all([
    import('./PersonalProfilePage'),
    import('../api/auth'),
  ]);
  return { PersonalProfilePage, acceptSession };
}

describe('PersonalProfilePage', () => {
  it('shows the signed-in profile layout, private verification status, and useful destinations', async () => {
    const { PersonalProfilePage, acceptSession } = await setupPage();
    acceptSession({
      user: {
        public_id: 'e388f9ad-e59b-48ee-88e0-01a18d9da935',
        display_name: 'Nguyễn Minh An',
        username: 'minhan',
        created_at: '2025-04-18T02:00:00Z',
      },
      csrf_token: 'test-csrf-token',
      expires_at: '2099-04-19T02:00:00Z',
    });

    const html = renderToStaticMarkup(<PersonalProfilePage />);
    expect(html).toContain('lg:grid-cols-[320px_minmax(0,1fr)]');
    expect(html).toContain('Nguyễn Minh An');
    expect(html).toContain('@minhan');
    expect(html).toContain('href="/settings/profile"');
    expect(html).toContain('href="/trade"');
    expect(html).toContain('href="/community"');
    expect(html).toContain('Đang tải thông tin hồ sơ');
    expect(html).not.toContain('email@example.com');
  });

  it('asks signed-out visitors to log in and return to the profile', async () => {
    const { PersonalProfilePage, acceptSession } = await setupPage();
    acceptSession(null);

    const html = renderToStaticMarkup(<PersonalProfilePage />);
    expect(html).toContain('href="/login?returnTo=%2Fprofile"');
    expect(html).toContain('Đăng nhập để xem trang cá nhân');
  });
});
