import { Check, Palette } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useTheme } from './ThemeProvider'

export function ThemeSwitcher({ className = '' }: { className?: string }) {
  const { theme, themes, setTheme, meta } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    const active = themes.findIndex((t) => t.id === theme)
    requestAnimationFrame(() => itemRefs.current[Math.max(active, 0)]?.focus())
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
    // focus only when opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = itemRefs.current.findIndex((el) => el === document.activeElement)
    const n = themes.length
    let next = -1
    if (e.key === 'ArrowDown') next = (idx + 1) % n
    else if (e.key === 'ArrowUp') next = (idx - 1 + n) % n
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = n - 1
    else if (e.key === 'Tab') setOpen(false)
    if (next >= 0) {
      e.preventDefault()
      itemRefs.current[next]?.focus()
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        className="btn-ghost h-10 w-10 !p-0"
        aria-label={`Change theme (current: ${meta.label})`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Palette className="h-5 w-5" aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Themes"
          onKeyDown={onMenuKey}
          className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] origin-top-right animate-pop rounded-2xl border border-tint-2 bg-surface p-1.5 shadow-xl shadow-black/10"
        >
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">Theme</p>
          {themes.map((t, i) => {
            const active = t.id === theme
            return (
              <button
                key={t.id}
                ref={(el) => {
                  itemRefs.current[i] = el
                }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                data-theme-option={t.id}
                onClick={() => {
                  setTheme(t.id)
                  setOpen(false)
                  buttonRef.current?.focus()
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-tint-1 focus:bg-tint-1 focus:outline-none ${
                  active ? 'bg-tint-1' : ''
                }`}
              >
                <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                  {t.swatches.map((c) => (
                    <span key={c} className="h-5 w-5 rounded-full border-2 border-surface ring-1 ring-tint-3" style={{ background: c }} />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{t.label}</span>
                  <span className="block truncate text-xs text-ink-muted">{t.description}</span>
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-brand-700" aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
