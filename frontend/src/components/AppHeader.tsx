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

      {/* New */}
      <a
        href="/#how-it-works"
        onClick={onNavigate}
        className={baseNavClass}
      >
        New
        <span aria-hidden="true" className="size-2 rounded-full bg-forge-coral" />
        {underline}
      </a>
    </>
  )
}

// ─── Mobile community links (flat, no dropdown) ──────────────────────────────
function MobileCommunityLinks({ onNavigate }: { onNavigate?: () => void }) {
  const baseLinkClass =
    'group/nav relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-forge-ice transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forge-coral motion-reduce:transition-none sm:px-3 sm:text-sm'

  return (
    <>
      <a href="/trade" onClick={onNavigate} className={baseLinkClass}>
        Trade
      </a>
      <div className="flex flex-col pl-1">
        <span className="px-2.5 py-1 font-sans text-[9px] font-semibold uppercase tracking-[0.1em] text-forge-ice/50">
          Community
        </span>
        <a href="/community/docs" onClick={onNavigate} className={`${baseLinkClass} pl-5 text-[11px]`}>
          Docs
        </a>
        <a href="/community" onClick={onNavigate} className={`${baseLinkClass} pl-5 text-[11px]`}>
          Community
        </a>
      </div>
      <a href="/about" onClick={onNavigate} className={baseLinkClass}>
        About
      </a>
      <a href="/#how-it-works" onClick={onNavigate} className={baseLinkClass}>
        New
        <span aria-hidden="true" className="size-2 rounded-full bg-forge-coral" />
      </a>
    </>
  )
}

// ─── Auth links ───────────────────────────────────────────────────────────────
function AuthLinks({ onNavigate }: { onNavigate?: () => void }) {
  const [selected, setSelected] = useState<'login' | 'signup'>('login')

  return (
    <div
      role="group"
      aria-label="Account access"
      className="inline-flex items-center select-none font-sans"
    >
      <a
        href="#/login"
        aria-current={selected === 'login' ? 'page' : undefined}
        onClick={() => {
          setSelected('login')
          onNavigate?.()
        }}
        style={{
          clipPath:
            'polygon(8px 0, 100% 0, calc(100% - 16px) 55%, calc(100% - 6px) 55%, calc(100% - 22px) 100%, 0 100%, 0 8px)',
        }}
        className={`relative z-10 inline-flex h-9 items-center pl-4 pr-7 text-[10px] font-black uppercase tracking-[0.08em] transition-[filter,opacity,transform] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forge-ice motion-reduce:transition-none bg-linear-to-r from-[#059669] via-[#10B981] to-[#6EE7B7] text-[#042F2E] sm:text-[11px] ${
          selected === 'login' ? 'opacity-100 shadow-[0_0_16px_rgba(16,185,129,0.3)]' : 'opacity-75'
        }`}
      >
        Login
      </a>
      <a
        href="#/signup"
        aria-current={selected === 'signup' ? 'page' : undefined}
        onClick={() => {
          setSelected('signup')
          onNavigate?.()
        }}
        style={{
          clipPath:
            "polygon(22px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 16px 45%, 6px 45%)",
          marginLeft: '-17px',
        }}
        className={`relative z-20 inline-flex h-9 items-center gap-1.5 pl-7 pr-4 text-[10px] font-black uppercase tracking-[0.08em] transition-[filter,opacity,transform] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forge-coral motion-reduce:transition-none bg-linear-to-r from-[#F43F5E] via-[#EF4444] to-[#F97316] text-white sm:text-[11px] ${
          selected === 'signup' ? 'opacity-100 shadow-[0_0_16px_rgba(244,63,94,0.3)]' : 'opacity-75'
        }`}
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

            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-forge-ice/35 lg:block" />
            <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex xl:gap-1">
              <NavigationLinks />
            </nav>
          </div>

          <div className="hidden shrink-0 lg:block">
            <AuthLinks />
          </div>

          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full border border-forge-ice/35 bg-transparent font-sans text-xl text-forge-ice transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forge-coral motion-reduce:transition-none lg:hidden"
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
          className={`${menuOpen ? 'block' : 'hidden'} border-t border-forge-ice/20 bg-forge-navy/95 pb-4 pt-3 backdrop-blur-md lg:hidden`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col items-start">
            <MobileCommunityLinks onNavigate={closeMenu} />
          </nav>
          <div className="mt-3 border-t border-white/20 pt-3">
            <AuthLinks onNavigate={closeMenu} />
          </div>
        </div>
      </div>
    </header>
  )
}
