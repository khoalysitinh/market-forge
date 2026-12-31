import { logout, useAuthSession } from "../api/auth"
import { useEffect, useRef, useState } from 'react'
import { ThemeToggle } from "./ThemeToggle"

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
  return (
    <div
      id="community-links"
      hidden={!open}
      className={`absolute left-1/2 top-full z-[1010] w-[340px] -translate-x-1/2 rounded-panel border border-line bg-elevated p-3 shadow-popover transition-[opacity,transform] duration-150 motion-reduce:transition-none ${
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
            aria-current={window.location.pathname === item.href ? 'page' : undefined}
            onClick={onClose}
            className="flex min-h-14 items-center rounded-lg px-5 text-base font-semibold text-foreground transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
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
  const [communityMenu, setCommunityMenu] = useState<'closed' | 'hover' | 'expanded'>('closed')
  const communityOpen = communityMenu !== 'closed'

  const communityButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!communityOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      const trigger = communityButton.current
      if (trigger?.parentElement?.contains(document.activeElement)) trigger.focus()
      setCommunityMenu('closed')
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [communityOpen])

  const baseNavClass =
    'group/nav relative inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-foreground transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none sm:px-3 sm:text-sm'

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
        aria-current={window.location.pathname === '/trade' ? 'page' : undefined}
        onClick={onNavigate}
        className={baseNavClass}
      >
        Trade
        {underline}
      </a>

      {/* Community — dropdown trigger */}
      <div
        className="relative z-[1010]"
        onPointerEnter={event => {
          if (event.pointerType === 'mouse' && !communityOpen) setCommunityMenu('hover')
        }}
        onMouseLeave={event => {
          if (communityMenu === 'hover' && !event.currentTarget.contains(document.activeElement)) setCommunityMenu('closed')
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setCommunityMenu('closed')
          }
        }}
      >
        <button
          type="button"
          ref={communityButton}
          aria-controls="community-links"
          onClick={() => setCommunityMenu(communityMenu === 'expanded' ? 'closed' : 'expanded')}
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
            setCommunityMenu('closed')
            onNavigate?.()
          }}
        />
      </div>

      {/* About */}
      <a
        href="/about"
        aria-current={window.location.pathname === '/about' ? 'page' : undefined}
        onClick={onNavigate}
        className={baseNavClass}
      >
        About
        {underline}
      </a>

      {/* News */}
      <a
        href="/news"
        aria-current={window.location.pathname === '/news' ? 'page' : undefined}
        onClick={onNavigate}
        className={baseNavClass}
      >
        News
        {underline}
      </a>
    </>
  )
}

// ─── Mobile community links ──────────────────────────────
function MobileCommunityLinks({ onNavigate }: { onNavigate?: () => void }) {
  const [communityOpen, setCommunityOpen] = useState(false)
  const communityButton = useRef<HTMLButtonElement>(null)
  const baseLinkClass =
    'group/nav relative inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-foreground transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none sm:px-3 sm:text-sm'

  return (
    <>
      <a href="/trade" aria-current={window.location.pathname === '/trade' ? 'page' : undefined} onClick={onNavigate} className={baseLinkClass}>
        Trade
      </a>
      <div className="flex w-full flex-col" onKeyDown={event => {
        if (event.key === 'Escape' && communityOpen) {
          event.stopPropagation()
          setCommunityOpen(false)
          communityButton.current?.focus()
        }
      }}>
        <button
          ref={communityButton}
          aria-controls="mobile-community-links"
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
        <div id="mobile-community-links" hidden={!communityOpen} className="ml-3 flex flex-col border-l border-line pl-2">
          <a href="/community/docs" aria-current={window.location.pathname === '/community/docs' ? 'page' : undefined} onClick={onNavigate} className={`${baseLinkClass} pl-4 text-[11px]`}>
            Docs
          </a>
          <a href="/community" aria-current={window.location.pathname === '/community' ? 'page' : undefined} onClick={onNavigate} className={`${baseLinkClass} pl-4 text-[11px]`}>
            Community Home
          </a>
        </div>
      </div>
      <a href="/about" aria-current={window.location.pathname === '/about' ? 'page' : undefined} onClick={onNavigate} className={baseLinkClass}>
        About
      </a>
      <a href="/news" aria-current={window.location.pathname === '/news' ? 'page' : undefined} onClick={onNavigate} className={baseLinkClass}>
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
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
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
    return <span aria-hidden="true" className="inline-flex h-9 w-[132px] animate-pulse rounded-sm bg-foreground/10 motion-reduce:animate-none" />
  }
  if (session) return (
    <div ref={menuRef} className="relative inline-flex" onKeyDown={event => {
      if (event.key === 'Escape' && menuOpen) {
        event.stopPropagation()
        setMenuOpen(false)
        triggerRef.current?.focus()
      }
    }}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Tài khoản ${session.user.display_name}`}
        title={session.user.display_name}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? (onNavigate ? 'mobile-account-dropdown' : 'account-dropdown') : undefined}
        onClick={() => { setMenuOpen(open => !open); setLogoutError('') }}
        className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`ml-1 size-3.5 fill-none stroke-current transition-transform ${menuOpen ? 'rotate-180' : ''}`} strokeWidth="1.8">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      {menuOpen && <div id={onNavigate ? 'mobile-account-dropdown' : 'account-dropdown'} className={`absolute ${onNavigate ? 'left-0 right-auto' : 'right-0'} top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-foreground/15 bg-elevated p-1.5 text-sm text-foreground shadow-popover`}>
        <a href="/profile" onClick={() => { setMenuOpen(false); onNavigate?.() }} className="block rounded-lg px-3 py-2.5 hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-primary">Profile</a>
        <a href="/settings" onClick={() => { setMenuOpen(false); onNavigate?.() }} className="block rounded-lg px-3 py-2.5 hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-primary">Setting</a>
        <div className="my-1 border-t border-foreground/10" />
        <button type="button" disabled={logoutPending} onClick={() => void handleLogout()} className="block w-full rounded-lg px-3 py-2.5 text-left text-danger hover:bg-rose-400/10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60">
          {logoutPending ? 'Logging out…' : 'Log out'}
        </button>
        {logoutError && <p role="alert" className="px-3 py-2 text-xs text-danger">{logoutError}</p>}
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
        className="tf-button tf-button-secondary"
      >
        Login
      </a>
      <a
        href="#/signup"
        onClick={onNavigate}
        className="tf-button"
      >
        Sign Up
      </a>
    </div>
  )
}

// ─── App Header ───────────────────────────────────────────────────────────────
export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header
      className="fixed inset-x-0 top-0 z-[1000] bg-background/95 px-3 backdrop-blur-md sm:px-6 lg:px-8"
      onKeyDown={event => {
        if (event.key === 'Escape' && menuOpen && !event.defaultPrevented) {
          closeMenu()
          menuButton.current?.focus()
        }
      }}
    >
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-line" />
      <div className="mx-auto max-w-[1600px]">
        <div className="flex min-h-[62px] items-center justify-between gap-3 sm:min-h-[66px] lg:gap-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <a className="inline-flex shrink-0 items-center" href="/" aria-label="TraFyn home">
              <span className="tf-wordmark">TraFyn</span>
            </a>

            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-foreground/35 xl:block" />
            <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
              <NavigationLinks />
            </nav>
          </div>

          <div className="ml-auto"><ThemeToggle /></div>
          <div className="hidden shrink-0 xl:block">
            <AuthLinks />
          </div>

          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-control border border-line bg-transparent font-sans text-xl text-foreground transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none xl:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            ref={menuButton}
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
          className={`${menuOpen ? 'block' : 'hidden'} max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-line bg-background/95 pb-4 pt-3 backdrop-blur-md xl:hidden`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col items-start">
            {menuOpen && <MobileCommunityLinks onNavigate={closeMenu} />}
          </nav>
          <div className="mt-3 flex justify-start border-t border-foreground/20 pt-3">
            <AuthLinks onNavigate={closeMenu} />
          </div>
        </div>
      </div>
    </header>
  )
}
