import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THEME_IDS } from './themes'

const css = readFileSync(resolve(__dirname, '../styles/themes.css'), 'utf8')
const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

function block(id: string) {
  const m = css.match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`))
  return m?.[1] ?? ''
}

describe('themes.css', () => {
  it.each(THEME_IDS)('%s defines full brand and accent scales plus page, primary, glow and sidebar', (id) => {
    const b = block(id)
    expect(b, `missing block for ${id}`).not.toBe('')
    for (const s of STEPS) {
      expect(b).toMatch(new RegExp(`--brand-${s}:\\s*\\d+ \\d+ \\d+;`))
      expect(b).toMatch(new RegExp(`--accent-${s}:\\s*\\d+ \\d+ \\d+;`))
    }
    for (const v of ['page', 'primary', 'primary-hover', 'glow', 'sidebar-from', 'sidebar-to']) {
      expect(b).toMatch(new RegExp(`--${v}:\\s*\\d+ \\d+ \\d+;`))
    }
  })

  it('the inline no-flash script knows the same theme ids', () => {
    for (const id of THEME_IDS) expect(html).toContain(`"${id}"`)
    expect(html).toContain('aegissoc-theme')
  })
})
