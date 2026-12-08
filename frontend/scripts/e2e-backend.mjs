// Frontend + real backend smoke test. Needs: backend on :8000 (throwaway DB, one alert seeded),
// vite on :5173, and E2E_PROMOTE = a command that promotes the registered user to analyst.
import { execSync } from 'node:child_process'
import { chromium } from 'playwright-core'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
const URL = 'http://localhost:5173'
const email = `e2e${Date.now()}@example.com`
const password = `pw-${Math.random().toString(36).slice(2)}-x`
const problems = []
const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const page = await browser.newPage({ acceptDownloads: true })
page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`))
page.on('response', (r) => r.url().includes('/api/') && r.status() >= 400 && problems.push(`HTTP ${r.status()} ${r.url()}`))
const step = (s) => console.log('ok -', s)

await page.goto(`${URL}/register`)
await page.fill('#name', 'E2E Analyst')
await page.fill('#email', email)
await page.fill('#password', password)
await page.fill('#confirm', password)
await page.click('button[type=submit]')
await page.waitForURL('**/app**')
step('register -> dashboard')

execSync(`${process.env.E2E_PROMOTE} ${email} analyst`, { stdio: 'inherit' })
await page.click('[aria-label="Sign out"]')
await page.waitForURL(/\/(login)?$/)
await page.goto(`${URL}/login`)
await page.fill('#email', email)
await page.fill('#password', password)
await page.click('button[type=submit]')
await page.waitForURL('**/app**')
await page.getByText('Brute-force login attempt').first().waitFor()
step('login as analyst, dashboard shows detected alert')

await page.goto(`${URL}/app/alerts`)
await page.getByText('Brute-force login attempt').first().click()
await page.getByText('Approve action').waitFor()
await page.getByText('PB-BRUTE-FORCE').first().waitFor()
step('alert detail shows technique, playbook, approve button')
await page.getByText('Approve action').click()
await page.getByText('Approve action').waitFor({ state: 'detached' })
step('approve -> closed')

await page.goto(`${URL}/app/reports`)
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /PDF/ }).first().click()])
const path = await dl.path()
step(`report PDF downloaded (${dl.suggestedFilename()})`)

const token = await page.evaluate(() => localStorage.getItem('aegissoc-token'))
await page.click('[aria-label="Sign out"]')
await page.waitForTimeout(500)
const after = await fetch('http://127.0.0.1:8000/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
if (after.status !== 401) problems.push(`token still valid after logout: ${after.status}`)
else step('logout revoked token server-side')

await browser.close()
if (!path) problems.push('no download')
console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'no console errors, no failed API calls')
process.exit(problems.length ? 1 : 0)
