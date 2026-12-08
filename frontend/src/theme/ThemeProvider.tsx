import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { applyTheme, isThemeId, readStoredTheme, THEME_STORAGE_KEY, THEMES, type ThemeId, type ThemeMeta } from './themes'

interface ThemeContextValue {
  theme: ThemeId
  meta: ThemeMeta
  themes: ThemeMeta[]
  setTheme: (theme: ThemeId) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const initial = readStoredTheme()
    applyTheme(initial) // keeps <html> correct even if the inline script did not run (tests)
    return initial
  })

  const setTheme = useCallback((next: ThemeId) => {
    if (!isThemeId(next)) return
    // Set the attribute synchronously so getComputedStyle reads the new colours in the same tick.
    applyTheme(next)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      /* storage unavailable (private mode, quota): theme still applies for this session */
    }
    setThemeState(next)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, themes: THEMES, meta: THEMES.find((t) => t.id === theme)! }),
    [theme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
