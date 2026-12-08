const destinations = new Set(['/', '/trade', '/about', '/community', '/community/docs', '/profile', '/news']);

export function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/.test(value)) return '/';
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || !destinations.has(url.pathname.replace(/\/+$/, '') || '/') || url.hash.startsWith('#/login') || url.hash.startsWith('#/signup')) return '/';
    return url.pathname + url.search + url.hash;
  } catch { return '/'; }
}
export function getReturnTo() { return safeReturnTo(new URLSearchParams(window.location.search).get('returnTo')); }
export function authPath(path: string) { return `${path}?returnTo=${encodeURIComponent(getReturnTo())}`; }
export function finishLogin() { window.location.replace(getReturnTo()); }

// Capture the actual page before any login link changes the route/hash.
export function captureAuthNavigation(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
  const anchor = event.target.closest('a');
  if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  const path = url.hash === '#/login' ? '/login' : url.hash === '#/signup' ? '/signup' : url.pathname;
  if (path !== '/login' && path !== '/signup') return;
  const current = window.location.pathname + window.location.search + window.location.hash;
  const isAuth = /^\/(login|signup)(\/|$)/.test(window.location.pathname) || /^#\/(login|signup)/.test(window.location.hash);
  const target = `${path}?returnTo=${encodeURIComponent(isAuth ? getReturnTo() : safeReturnTo(current))}`;
  event.preventDefault();
  window.history.pushState(null, '', target);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
