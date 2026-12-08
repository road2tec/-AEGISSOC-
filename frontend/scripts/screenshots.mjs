/**
 * Visual QA: screenshots every page in every theme at six viewports with
 * headless Chrome, and reports horizontal overflow, console errors, low text
 * contrast and theme persistence across reload.
 *
 *   npm run build && npx vite preview --port 4173 &   (or set BASE_URL)
 *   npm run screenshots
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { alerts, stats } from './fixtures.mjs'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const OUT = process.env.OUT_DIR ?? 'test-results/screenshots'
const CHROME =
  process.env.CHROME_PATH ??
  ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => existsSync(p))

const THEMES = (process.env.THEMES ?? 'aegis,sentinel,cipher,lagoon,midnight').split(',')
const VIEWPORTS = [
  [1920, 1080], [1366, 768], [1280, 720], [768, 1024], [390, 844], [360, 800],
].filter(([w]) => !process.env.WIDTHS || process.env.WIDTHS.split(',').includes(String(w)))
const PAGES = [
  { name: 'landing', path: '/', auth: false },
  { name: 'login', path: '/login', auth: false },
  { name: 'dashboard', path: '/app', auth: true },
  { name: 'alerts', path: '/app/alerts', auth: true },
  { name: 'alert-detail', path: '/app/alerts/a-1001', auth: true },
].filter((p) => !process.env.PAGES || process.env.PAGES.split(',').includes(p.name))

mkdirSync(OUT, { recursive: true })

async function mockApi(page) {
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url())
    const p = url.pathname
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    if (p === '/api/stats') return json(stats)
    if (p === '/api/alerts') {
      const st = url.searchParams.get('status')
      return json(st ? alerts.filter((a) => a.status === st) : alerts)
    }
    const m = p.match(/^\/api\/alerts\/([^/]+)$/)
    if (m) return json(alerts.find((a) => a.id === m[1]) ?? alerts[0])
    return route.fulfill({ status: 404, body: '{}' })
  })
}

// In-page contrast audit: text elements on solid backgrounds below WCAG AA.
const contrastAudit = () => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
  }
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const blend = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  })
  const bgOf = (el) => {
    const stack = []
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null // gradient/image: skip
      const c = parse(cs.backgroundColor)
      if (c && c.a > 0) {
        stack.push(c)
        if (c.a >= 1) break
      }
    }
    let out = { r: 255, g: 255, b: 255, a: 1 }
    for (let i = stack.length - 1; i >= 0; i--) out = blend(stack[i], out)
    return out
  }
  const issues = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set()
  while (walker.nextNode()) {
    const t = walker.currentNode
    const el = t.parentElement
    if (!el || seen.has(el) || !t.textContent.trim()) continue
    seen.add(el)
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0 || el.closest('[aria-hidden="true"], svg, .sr-only')) continue
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    if ((cs.backgroundClip || cs.webkitBackgroundClip) === 'text') continue
    const fg = parse(cs.color)
    const bg = bgOf(el)
    if (!fg || !bg) continue
    const f = blend(fg, bg)
    const L1 = lum(f), L2 = lum(bg)
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
    const size = parseFloat(cs.fontSize)
    const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700)
    const min = large ? 3 : 4.5
    if (ratio < min) issues.push({ text: t.textContent.trim().slice(0, 50), ratio: +ratio.toFixed(2), min, color: cs.color })
  }
  return issues
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
// Warm-up: the first navigation of a freshly launched headless Chrome may run before
// the page is ever painted, so no scroll events fire. Load once and discard.
{
  const warm = await browser.newPage()
  await warm.goto(BASE + '/', { waitUntil: 'networkidle' })
  await warm.close()
}

const report = { base: BASE, chrome: CHROME, shots: 0, overflow: [], consoleErrors: [], contrast: [], persistence: null }

for (const theme of THEMES) {
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    await ctx.addInitScript(([t]) => {
      localStorage.setItem('aegissoc-theme', t)
      localStorage.setItem('aegissoc-token', 'screenshot-token')
      localStorage.setItem('aegissoc-user', JSON.stringify({ name: 'Lab Analyst', email: 'analyst@lab.test' }))
    }, [theme])
    const page = await ctx.newPage()
    await page.bringToFront() // a page Chrome treats as hidden pauses rAF, which freezes chart animations
    await mockApi(page)
    page.on('console', (m) => m.type() === 'error' && report.consoleErrors.push({ theme, w, url: page.url(), text: m.text() }))
    page.on('pageerror', (e) => report.consoleErrors.push({ theme, w, url: page.url(), text: String(e) }))

    for (const pg of PAGES) {
      await page.goto(BASE + pg.path, { waitUntil: 'networkidle' })
      await page.waitForSelector('#root > *')
      await page.waitForTimeout(250)
      // scroll through the page so scroll-reveal sections fire, then return to top
      await page.evaluate(async () => {
        const step = window.innerHeight * 0.8
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo({ top: y, behavior: 'instant' })
          await new Promise((r) => setTimeout(r, 60))
        }
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
      await page.waitForTimeout(pg.auth ? 1600 : 700) // let reveal and chart entry animations finish
      const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, hidden: document.querySelectorAll('.reveal:not(.is-visible)').length, dt: document.documentElement.dataset.theme }))
      if (pg.auth) {
        // every chart should have drawn marks (bars with width, or an area/line path)
        const empty = await page.evaluate(() =>
          [...document.querySelectorAll('.recharts-wrapper')].filter((w) => {
            const bars = [...w.querySelectorAll('path.recharts-rectangle')].some((r) => parseFloat(r.getAttribute('width') || '0') > 0 || parseFloat(r.getAttribute('height') || '0') > 0)
            const curve = [...w.querySelectorAll('.recharts-area-curve, .recharts-curve')].some((c) => (c.getAttribute('d') || '').length > 10)
            return !bars && !curve
          }).length,
        )
        if (empty) report.overflow.push({ theme, w, page: pg.name, note: `${empty} chart(s) rendered without marks` })
      }
      if (ov.sw > ov.cw) report.overflow.push({ theme, w, page: pg.name, ...ov })
      if (ov.hidden) report.overflow.push({ theme, w, page: pg.name, note: `${ov.hidden} reveal sections still hidden` })
      if (ov.dt !== theme) report.overflow.push({ theme, w, page: pg.name, note: `data-theme was ${ov.dt}` })
      if (w === 1366 || w === 390) {
        const issues = await page.evaluate(contrastAudit)
        for (const i of issues) report.contrast.push({ theme, w, page: pg.name, ...i })
      }
      await page.screenshot({ path: `${OUT}/${pg.name}_${theme}_${w}x${h}.png`, fullPage: true })
      report.shots++
    }
    await ctx.close()
  }
}

// Theme persistence: choose a theme through the UI, reload, check it stuck.
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await ctx.newPage()
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /change theme/i }).click()
  await page.getByRole('menuitemradio', { name: /midnight/i }).click()
  const before = await page.evaluate(() => document.documentElement.dataset.theme)
  await page.reload({ waitUntil: 'domcontentloaded' })
  const firstPaint = await page.evaluate(() => document.documentElement.dataset.theme)
  await page.evaluate(() => localStorage.setItem('aegissoc-theme', 'bogus'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  const afterBogus = await page.evaluate(() => document.documentElement.dataset.theme)
  report.persistence = { selected: before, afterReload: firstPaint, afterInvalidStoredValue: afterBogus, ok: before === 'midnight' && firstPaint === 'midnight' && afterBogus === 'aegis' }
  await ctx.close()
}

await browser.close()
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2))
console.log(JSON.stringify({ shots: report.shots, overflow: report.overflow.length, consoleErrors: report.consoleErrors.length, contrast: report.contrast.length, persistence: report.persistence }, null, 2))
