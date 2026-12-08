import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeProvider, useTheme } from './ThemeProvider'
import { ThemeSwitcher } from './ThemeSwitcher'
import { DEFAULT_THEME, isThemeId, readStoredTheme, THEME_IDS, THEME_STORAGE_KEY, THEMES } from './themes'

function Probe() {
  const { theme } = useTheme()
  return <span data-testid="current">{theme}</span>
}

const renderWithProvider = () =>
  render(
    <ThemeProvider>
      <Probe />
      <ThemeSwitcher />
      <button type="button">outside</button>
    </ThemeProvider>,
  )

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

describe('theme registry', () => {
  it('defines exactly five themes, one of them dark', () => {
    expect(THEME_IDS).toHaveLength(5)
    expect(THEMES.map((t) => t.id)).toEqual([...THEME_IDS])
    expect(THEMES.filter((t) => t.dark)).toHaveLength(1)
  })

  it('validates theme ids', () => {
    expect(isThemeId('midnight')).toBe(true)
    expect(isThemeId('neon')).toBe(false)
    expect(isThemeId(null)).toBe(false)
    expect(isThemeId(42)).toBe(false)
  })

  it('rejects an unknown stored value and falls back to the default', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'not-a-theme')
    expect(readStoredTheme()).toBe(DEFAULT_THEME)
  })

  it('falls back to the default when localStorage throws', () => {
    const orig = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new Error('blocked')
    }
    try {
      expect(readStoredTheme()).toBe(DEFAULT_THEME)
    } finally {
      Storage.prototype.getItem = orig
    }
  })
})

describe('ThemeProvider', () => {
  it('applies the default theme to <html> when nothing is stored', () => {
    renderWithProvider()
    expect(screen.getByTestId('current')).toHaveTextContent(DEFAULT_THEME)
    expect(document.documentElement).toHaveAttribute('data-theme', DEFAULT_THEME)
  })

  it('restores a valid stored theme', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'cipher')
    renderWithProvider()
    expect(screen.getByTestId('current')).toHaveTextContent('cipher')
    expect(document.documentElement).toHaveAttribute('data-theme', 'cipher')
  })

  it('ignores an unknown stored theme', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'hacker-green')
    renderWithProvider()
    expect(document.documentElement).toHaveAttribute('data-theme', DEFAULT_THEME)
  })
})

describe('ThemeSwitcher', () => {
  it('lists all five themes with the active one checked', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    await user.click(screen.getByRole('button', { name: /change theme/i }))
    const items = screen.getAllByRole('menuitemradio')
    expect(items).toHaveLength(5)
    expect(items.filter((i) => i.getAttribute('aria-checked') === 'true')).toHaveLength(1)
    expect(screen.getByRole('menuitemradio', { name: /aegis/i })).toHaveAttribute('aria-checked', 'true')
  })

  it.each(THEME_IDS)('selecting %s applies data-theme and persists it', async (id) => {
    const user = userEvent.setup()
    renderWithProvider()
    await user.click(screen.getByRole('button', { name: /change theme/i }))
    const label = THEMES.find((t) => t.id === id)!.label
    await user.click(screen.getByRole('menuitemradio', { name: new RegExp(label, 'i') }))
    expect(document.documentElement).toHaveAttribute('data-theme', id)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(id)
    expect(screen.getByTestId('current')).toHaveTextContent(id)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the button', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    const button = screen.getByRole('button', { name: /change theme/i })
    await user.click(button)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it('closes on an outside click', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    await user.click(screen.getByRole('button', { name: /change theme/i }))
    await user.click(screen.getByRole('button', { name: 'outside' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('supports arrow-key navigation inside the menu', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    await user.click(screen.getByRole('button', { name: /change theme/i }))
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))))
    expect(screen.getByRole('menuitemradio', { name: /aegis/i })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: /sentinel/i })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitemradio', { name: /midnight/i })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(document.documentElement).toHaveAttribute('data-theme', 'midnight')
  })
})
