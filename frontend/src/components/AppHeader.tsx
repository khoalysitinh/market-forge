import { logout, useAuthSession } from "../api/auth"
import { useEffect, useRef, useState } from 'react'

type HeaderTheme = 'light' | 'dark'

// ─── Community dropdown items ───────────────────────────────────────────────
const COMMUNITY_ITEMS = [
  { label: 'Docs', href: '/community/docs' },
  { label: 'Community', href: '/community' },
]

// ─── Dropdown component ──────────────────────────────────────────────────────
function CommunityDropdown({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  // Close on Escape
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div
      role="menu"
      aria-label="Community menu"
      hidden={!open}
      className={`absolute left-1/2 top-full z-[1010] w-[340px] -translate-x-1/2 rounded-xl border border-[#DBF2FC]/15 bg-[#0A0A0A] p-3 shadow-[0_18px_48px_rgba(0,0,0,0.75)] ring-1 ring-black/70 transition-[opacity,transform] duration-150 motion-reduce:transition-none ${
        open
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none -translate-y-1 opacity-0'
      }`}
    >
      {COMMUNITY_ITEMS.map((item) => {
        return (
          <a
            key={item.href}
            href={item.href}
            role="menuitem"
            onClick={onClose}
            className="flex min-h-14 items-center rounded-lg px-5 text-base font-semibold text-[#DBF2FC] transition-colors hover:bg-[#007BA7]/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] motion-reduce:transition-none"
          >
            {item.label}
          </a>
        )
      })}
    </div>
  )
}

// ─── Navigation links ────────────────────────────────────────────────────────
function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const [communityOpen, setCommunityOpen] = useState(false)

  const baseNavClass =
    'group/nav relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-forge-ice transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forge-coral motion-reduce:transition-none sm:px-3 sm:text-sm'

  const underline = (
    <span
      aria-hidden="true"
      className="absolute inset-x-5 bottom-1.5 h-px origin-left scale-x-0 bg-current transition-transform duration-200 group-hover/nav:scale-x-100 motion-reduce:transition-none"
    />
  )

  return (
    <>
      {/* Trade */}
      <a
        href="/trade"
        onClick={onNavigate}
        className={baseNavClass}
      >
        Trade
        {underline}
      </a>

      {/* Community — dropdown trigger */}
      <div
        className="relative z-[1010]"
        onMouseEnter={() => setCommunityOpen(true)}
        onMouseLeave={() => setCommunityOpen(false)}
        onFocus={() => setCommunityOpen(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setCommunityOpen(false)
          }
        }}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={communityOpen}
          className={`${baseNavClass} cursor-pointer select-none`}
        >
          Community
          <svg aria-hidden="true" viewBox="0 0 20 20" className={`ml-1 size-3.5 fill-none stroke-current transition-transform ${communityOpen ? 'rotate-180' : ''} motion-reduce:transition-none`} strokeWidth="1.8">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
          {underline}
        </button>

        <CommunityDropdown
          open={communityOpen}
          onClose={() => {
            setCommunityOpen(false)
            onNavigate?.()
          }}
        />
      </div>

      {/* About */}
      <a
        href="/about"
        onClick={onNavigate}
        className={baseNavClass}
      >
        About
        {underline}
      </a>

      {/* News */}
      <a
        href="/news"
        onClick={onNavigate}
        className={baseNavClass}
      >
        News
        {underline}
      </a>
    </>
  )
}

// ─── Mobile community links (flat, no dropdown) ──────────────────────────────
function MobileCommunityLinks({ onNavigate }: { onNavigate?: () => void }) {
  const [communityOpen, setCommunityOpen] = useState(false)
  const baseLinkClass =
    'group/nav relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-forge-ice transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forge-coral motion-reduce:transition-none sm:px-3 sm:text-sm'

  return (
    <>
      <a href="/trade" onClick={onNavigate} className={baseLinkClass}>
        Trade
      </a>
      <div className="flex w-full flex-col">
        <button
          type="button"
          aria-expanded={communityOpen}
          onClick={() => setCommunityOpen(open => !open)}
          className={`${baseLinkClass} w-full justify-between text-left`}
        >
          <span>Community</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className={`ml-1 size-3.5 fill-none stroke-current transition-transform ${communityOpen ? 'rotate-180' : ''} motion-reduce:transition-none`} strokeWidth="1.8">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </button>
        {communityOpen && <div className="ml-3 flex flex-col border-l border-forge-ice/15 pl-2">
          <a href="/community/docs" onClick={onNavigate} className={`${baseLinkClass} pl-4 text-[11px]`}>
            Docs
          </a>
          <a href="/community" onClick={onNavigate} className={`${baseLinkClass} pl-4 text-[11px]`}>
            Community Home
          </a>
        </div>}
      </div>
      <a href="/about" onClick={onNavigate} className={baseLinkClass}>
        About
      </a>
      <a href="/news" onClick={onNavigate} className={baseLinkClass}>
        News
      </a>
    </>
  )
}

// ─── Auth links ───────────────────────────────────────────────────────────────
function AuthLinks({ onNavigate }: { onNavigate?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const session = useAuthSession()

  useEffect(() => {
    if (!menuOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  async function handleLogout() {
    if (logoutPending) return
    setLogoutPending(true)
    setLogoutError('')
    try {
      await logout()
      setMenuOpen(false)
      onNavigate?.()
      window.location.assign('/')
    } catch {
      setLogoutError('Đăng xuất chưa thành công. Vui lòng thử lại.')
    } finally {
      setLogoutPending(false)
    }
  }

  if (session === undefined) {
    return <span aria-hidden="true" className="inline-flex h-9 w-[132px] animate-pulse rounded-sm bg-forge-ice/10 motion-reduce:animate-none" />
  }
  if (session) return (
    <div ref={menuRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Tài khoản ${session.user.display_name}`}
        title={session.user.display_name}
        aria-expanded={menuOpen}
        onClick={() => { setMenuOpen(open => !open); setLogoutError('') }}
        className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm text-tech-ice focus-visible:outline-2 focus-visible:outline-tech-blue"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`ml-1 size-3.5 fill-none stroke-current transition-transform ${menuOpen ? 'rotate-180' : ''}`} strokeWidth="1.8">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      {menuOpen && <div id="account-dropdown" className={`absolute ${onNavigate ? 'left-0 right-auto' : 'right-0'} top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-forge-ice/15 bg-[#071321] p-1.5 text-sm text-forge-ice shadow-xl shadow-black/40`}>
        <a href="/profile" onClick={() => { setMenuOpen(false); onNavigate?.() }} className="block rounded-lg px-3 py-2.5 hover:bg-forge-ice/10 focus-visible:outline-2 focus-visible:outline-tech-blue">Profile</a>
        <a href="/settings" onClick={() => { setMenuOpen(false); onNavigate?.() }} className="block rounded-lg px-3 py-2.5 hover:bg-forge-ice/10 focus-visible:outline-2 focus-visible:outline-tech-blue">Setting</a>
        <div className="my-1 border-t border-forge-ice/10" />
        <button type="button" disabled={logoutPending} onClick={() => void handleLogout()} className="block w-full rounded-lg px-3 py-2.5 text-left text-rose-300 hover:bg-rose-400/10 focus-visible:outline-2 focus-visible:outline-tech-blue disabled:cursor-wait disabled:opacity-60">
          {logoutPending ? 'Logging out…' : 'Log out'}
        </button>
        {logoutError && <p role="alert" className="px-3 py-2 text-xs text-rose-200">{logoutError}</p>}
      </div>}
    </div>
  )

  return (
    <div
      role="group"
      aria-label="Account access"
      className="inline-flex items-center gap-2 font-sans"
    >
      <a
        href="#/login"
        onClick={onNavigate}
        className="inline-flex min-h-11 items-center rounded-md border border-tech-ice/20 px-4 text-xs font-semibold text-tech-ice transition-colors hover:border-tech-ice focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-ice motion-reduce:transition-none"
      >
        Login
      </a>
      <a
        href="#/signup"
        onClick={onNavigate}
        className="inline-flex min-h-11 items-center rounded-md bg-tech-ice px-4 text-xs font-semibold text-tech-dark transition-colors hover:bg-tech-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-ice motion-reduce:transition-none"
      >
        Sign Up
      </a>
    </div>
  )
}

// ─── App Header ───────────────────────────────────────────────────────────────
export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setTheme] = useState<HeaderTheme>('dark')
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let frame = 0

    function syncThemeToSurface() {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const header = headerRef.current
        const headerBar = header?.querySelector<HTMLElement>('[data-header-bar]')
        const headerBottom = headerBar?.getBoundingClientRect().bottom ?? 92
        const y = Math.min(Math.ceil(headerBottom + 2), window.innerHeight - 1)
        const previousVisibility = header?.style.visibility
        if (header) header.style.visibility = 'hidden'
        const underHeader = document.elementFromPoint(Math.floor(window.innerWidth / 2), y)
        if (header) header.style.visibility = previousVisibility ?? ''
        const surface = underHeader?.closest<HTMLElement>('[data-header-theme]')
        const nextTheme = surface?.dataset.headerTheme

        if (nextTheme === 'light' || nextTheme === 'dark') {
          setTheme((current) => (current === nextTheme ? current : nextTheme))
        }
      })
    }

    syncThemeToSurface()
    window.addEventListener('scroll', syncThemeToSurface, { passive: true })
    window.addEventListener('resize', syncThemeToSurface)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', syncThemeToSurface)
      window.removeEventListener('resize', syncThemeToSurface)
    }
  }, [menuOpen])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-0 z-[1000] bg-[#0A0A0A]/95 px-3 backdrop-blur-md sm:px-6 lg:px-8">
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent ${
          theme === 'light' ? 'via-forge-coral/50' : 'via-forge-ice/45'
        } to-transparent`}
      />

      <div className="mx-auto max-w-[1600px]">
        <div data-header-bar className="flex min-h-[62px] items-center justify-between gap-3 sm:min-h-[66px] lg:gap-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <a className="inline-flex shrink-0 items-center" href="/" aria-label="Market Forge home">
              <img
                className="h-8 w-auto object-contain sm:h-9 lg:h-10"
                src="/images/market-forge-logo-full.png"
                alt="Market Forge"
                width="1936"
                height="350"
              />
            </a>

            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-forge-ice/35 xl:block" />
            <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
              <NavigationLinks />
            </nav>
          </div>

          <div className="hidden shrink-0 xl:block">
            <AuthLinks />
          </div>

          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full border border-forge-ice/35 bg-transparent font-sans text-xl text-forge-ice transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forge-coral motion-reduce:transition-none xl:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" className="leading-none">
              {menuOpen ? '×' : '☰'}
            </span>
          </button>
        </div>

        <div
          id="mobile-navigation"
          className={`${menuOpen ? 'block' : 'hidden'} border-t border-forge-ice/20 bg-forge-navy/95 pb-4 pt-3 backdrop-blur-md xl:hidden`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col items-start">
            <MobileCommunityLinks onNavigate={closeMenu} />
          </nav>
          <div className="mt-3 flex justify-start border-t border-white/20 pt-3">
            <AuthLinks onNavigate={closeMenu} />
          </div>
        </div>
      </div>
    </header>
  )
}
