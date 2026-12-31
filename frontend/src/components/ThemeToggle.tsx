import { useSyncExternalStore } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('trafyn-theme-change', listener)
  return () => window.removeEventListener('trafyn-theme-change', listener)
}

function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => 'dark' as const)
}

function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  window.dispatchEvent(new Event('trafyn-theme-change'))
  try {
    localStorage.setItem('trafyn-theme', next)
  } catch {
    // The current page still works when the browser blocks persistence.
  }
}

export function ThemeToggle() {
  const dark = useTheme() === 'dark'
  const label = dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'

  return (
    <button
      type="button"
      className="inline-grid size-11 shrink-0 place-items-center rounded-control text-heading hover:bg-primary/10"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z" />
        )}
      </svg>
    </button>
  )
}
