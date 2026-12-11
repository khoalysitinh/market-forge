import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react', async (importOriginal) => ({
  ...await importOriginal<typeof import('react')>(),
  // Read the browser store during a static render without mounting effects.
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function setupProfile() {
  const { ProfilePage } = await import('./ProfilePage');
  const { acceptSession, restoreSession } = await import('../api/auth');
  return {
    acceptSession,
    restoreSession,
    renderProfile: () => {
      vi.stubGlobal('window', { location: { pathname: '/settings/profile' } });
      return renderToStaticMarkup(<ProfilePage />);
    },
  };
}

describe('ProfilePage', () => {
  it('displays the signed-in account details from the shared session', async () => {
    const { renderProfile, acceptSession } = await setupProfile();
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

    const html = renderProfile();
    expect(html).toContain('Nguyễn Minh An');
    expect(html).toContain('@minhan');
    expect(html).toContain('18 tháng 4, 2025');
    expect(html).not.toContain('Trần Bảo');
  });

  it('asks anonymous visitors to sign in and return to Profile', async () => {
    const { renderProfile, restoreSession } = await setupProfile();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

    await restoreSession(new AbortController().signal);

    expect(renderProfile()).toContain('href="/login?returnTo=%2Fsettings%2Fprofile"');
  });

  it('offers retry when the session cannot be loaded due to a network error', async () => {
    const { renderProfile, restoreSession } = await setupProfile();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network failure')));

    await restoreSession(new AbortController().signal);

    const html = renderProfile();
    expect(html).toContain('Thử lại');
    expect(html).not.toContain('href="/login');
  });
});
