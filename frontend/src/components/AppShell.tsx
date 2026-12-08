import { Bell, FileText, LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { Logo } from './Logo'

const NAV = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/alerts', label: 'Alerts', icon: Bell, end: false },
  { to: '/app/reports', label: 'Reports', icon: FileText, end: false },
]

const TITLES: [RegExp, string][] = [
  [/^\/app\/alerts\/.+/, 'Alert details'],
  [/^\/app\/alerts/, 'Alerts'],
  [/^\/app\/reports/, 'Incident reports'],
  [/^\/app/, 'Security overview'],
]

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth()
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-sidebar-from to-sidebar-to text-sidebar-ink">
      <div className="flex h-16 items-center px-5">
        <Logo to="/app" light />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="App">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">Monitor</p>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-150 ${
                isActive ? 'bg-white/[0.12] text-white' : 'text-sidebar-ink/85 hover:translate-x-0.5 hover:bg-white/[0.07] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent-400 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden
                />
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white">
            {(user?.name ?? 'A').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name ?? 'Analyst'}</p>
            {user?.email && <p className="truncate text-xs text-sidebar-muted">{user.email}</p>}
          </div>
          <button type="button" onClick={logout} className="rounded-lg p-2 text-sidebar-ink/85 transition hover:bg-white/10 hover:text-white" aria-label="Sign out">
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  const [drawer, setDrawer] = useState(false)
  const title = TITLES.find(([re]) => re.test(pathname))?.[1] ?? 'AegisSOC'

  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setDrawer(false) // close the mobile drawer after any navigation, including back/forward
  }
  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawer])

  return (
    <div className="min-h-screen bg-page lg:bg-[linear-gradient(to_right,rgb(var(--sidebar-to))_16rem,rgb(var(--page))_16rem)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-sm" aria-label="Close menu" onClick={() => setDrawer(false)} />
          <div className="relative h-full w-72 max-w-[85vw] animate-fade-in shadow-2xl">
            <button type="button" className="absolute right-3 top-3.5 z-10 rounded-lg p-2 text-white/80 hover:bg-white/10" aria-label="Close menu" onClick={() => setDrawer(false)}>
              <X className="h-5 w-5" aria-hidden />
            </button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}
      <div className="min-h-screen bg-page lg:ml-64">
        <header className="sticky top-0 z-20 border-b border-tint-2/70 bg-page/75 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button type="button" className="btn-ghost h-10 w-10 !p-0 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <h1 className="min-w-0 truncate text-lg font-semibold text-ink">{title}</h1>
            <div className="ml-auto flex items-center gap-1">
              <ThemeSwitcher />
            </div>
          </div>
        </header>
        <main key={pathname} className="mx-auto max-w-7xl animate-fade-in px-4 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
