import { restoreSession } from "./api/auth"
import { captureAuthNavigation } from "./lib/authNavigation"
import { useEffect, useState } from 'react'
import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { AuthPage } from './pages/AuthPage'
import { LandingPage } from './pages/LandingPage'
import { TradePage } from './pages/TradePage'
import { AboutPage } from './pages/AboutPage'
import { CommunityPage } from './pages/CommunityPage'
import { CommunityDocsPage } from './pages/CommunityDocsPage'
import { ProfilePage } from './pages/ProfilePage'
import { PersonalProfilePage } from './pages/PersonalProfilePage'
import { NewsPage } from './pages/NewsPage'

type Route = 'home' | 'trade' | 'login' | 'signup' | 'signup-verify-email' | 'signup-password' | 'signup-profile' | 'about' | 'community' | 'community-docs' | 'profile' | 'settings' | 'settings-profile' | 'settings-security' | 'settings-preferences' | 'news'

function getRoute(): Route {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (window.location.hash === '#/login') return 'login'
  if (window.location.hash === '#/signup') return 'signup'
  if (window.location.hash === '#/signup/verify-email') return 'signup-verify-email'
  if (path === '/signup/password' || window.location.hash === '#/signup/password') return 'signup-password'
  if (path === '/signup/profile' || window.location.hash === '#/signup/profile') return 'signup-profile'
  if (path === '/trade') return 'trade'
  if (path === '/login') return 'login'
  if (path === '/signup') return 'signup'
  if (path === '/signup/verify-email') return 'signup-verify-email'
  if (path === '/about') return 'about'
  if (path === '/community/docs') return 'community-docs'
  if (path === '/community') return 'community'
  if (path === '/profile') return 'profile'
  if (path === '/settings' || path === '/settings/profile') return 'settings-profile'
  if (path === '/settings/security') return 'settings-security'
  if (path === '/settings/preferences') return 'settings-preferences'
  if (path === '/news') return 'news'
  return 'home'
}

export function App() {
  const [route, setRoute] = useState<Route>(getRoute)

  useEffect(() => {
    const controller = new AbortController();
    void restoreSession(controller.signal);
    if (window.location.pathname.replace(/\/+$/, '') === '/settings') {
      window.history.replaceState(null, '', '/settings/profile');
      setRoute('settings-profile');
    }
    const syncRoute = () => setRoute(getRoute())
    document.addEventListener('click', captureAuthNavigation, true)
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('popstate', syncRoute)
    return () => {
      controller.abort()
      document.removeEventListener('click', captureAuthNavigation, true)
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('popstate', syncRoute)
    }
  }, [])

  const isTradeRoute = route === 'trade'
  const isAuthRoute = route === 'login' || route === 'signup' || route === 'signup-verify-email' || route === 'signup-password' || route === 'signup-profile'
  const isCommunityRoute = route === 'community'
  const isDocsRoute = route === 'community-docs'

  // Routes that suppress the shared header/footer
  const suppressChrome = isTradeRoute || isAuthRoute || isCommunityRoute

  return (
    <div
      className={`flex flex-col font-sans antialiased bg-background text-foreground ${
        isTradeRoute || isCommunityRoute ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      {!suppressChrome && <AppHeader />}
      <main className={`flex-1 ${isTradeRoute || isCommunityRoute ? 'min-h-0' : ''}`}>
        {isTradeRoute ? (
          <TradePage />
        ) : isCommunityRoute ? (
          <CommunityPage />
        ) : isDocsRoute ? (
          <CommunityDocsPage />
        ) : route === 'profile' ? (
          <PersonalProfilePage />
        ) : route === 'settings-profile' || route === 'settings-security' || route === 'settings-preferences' ? (
          <ProfilePage />
        ) : route === 'news' ? (
          <NewsPage />
        ) : isAuthRoute ? (
          <AuthPage key={route} mode={route} />
        ) : route === 'about' ? (
          <AboutPage />
        ) : (
          <LandingPage />
        )}
      </main>
      {!suppressChrome && !isDocsRoute && <AppFooter />}
    </div>
  )
}
