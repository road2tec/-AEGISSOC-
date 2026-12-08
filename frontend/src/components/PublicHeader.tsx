import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { Logo } from './Logo'

const NAV = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#benefits', label: 'Who it is for' },
  { href: '#security', label: 'Security' },
]

export function PublicHeader({ showNav = true }: { showNav?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-tint-2/70 bg-page/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        {showNav && (
          <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-tint-1 hover:text-ink">
                {n.label}
              </a>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeSwitcher />
          <Link to="/login" className="btn-ghost hidden sm:inline-flex">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary hidden sm:inline-flex">
            Get started
          </Link>
          {showNav && (
            <button
              type="button"
              className="btn-ghost h-10 w-10 !p-0 lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          )}
        </div>
      </div>
      {showNav && open && (
        <nav className="animate-fade-in border-t border-tint-2 bg-surface px-4 py-3 lg:hidden" aria-label="Mobile">
          <div className="grid gap-1">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-soft hover:bg-tint-1">
                {n.label}
              </a>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
            <Link to="/login" className="btn-secondary">Sign in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </div>
        </nav>
      )}
    </header>
  )
}
