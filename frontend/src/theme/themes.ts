// Keep the ids in sync with the inline script in index.html and src/styles/themes.css.
export const THEME_IDS = ['aegis', 'sentinel', 'cipher', 'lagoon', 'midnight'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const DEFAULT_THEME: ThemeId = 'aegis'
export const THEME_STORAGE_KEY = 'aegissoc-theme'

export interface ThemeMeta {
  id: ThemeId
  label: string
  description: string
  dark: boolean
  /** Hex values used only for the swatches in the switcher. */
  swatches: [brand: string, accent: string, page: string]
}

export const THEMES: ThemeMeta[] = [
  { id: 'aegis', label: 'Aegis', description: 'Shield blue and signal cyan', dark: false, swatches: ['#1d4ed8', '#06b6d4', '#f5f8ff'] },
  { id: 'sentinel', label: 'Sentinel', description: 'Guard green and caution amber', dark: false, swatches: ['#047857', '#f59e0b', '#f4faf7'] },
  { id: 'cipher', label: 'Cipher', description: 'Encryption violet and fuchsia', dark: false, swatches: ['#6d28d9', '#d946ef', '#f8f6ff'] },
  { id: 'lagoon', label: 'Lagoon', description: 'Network teal and coral rose', dark: false, swatches: ['#0f766e', '#f43f5e', '#f3fafa'] },
  { id: 'midnight', label: 'Midnight', description: 'Dark indigo for night shifts', dark: true, swatches: ['#6366f1', '#22d3ee', '#090d1a'] },
]

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)
}

export function readStoredTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemeId(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function applyTheme(theme: ThemeId) {
  document.documentElement.setAttribute('data-theme', theme)
}
