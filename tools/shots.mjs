// Review screenshots of the built site, one per act once its entrance has settled.
//
//   npm run build && npx vite preview --port 4417 --strictPort   (in one terminal)
//   npm run shots                                                 (in another)
//
// Options: PORT=4417  ONLY=desktop,phone,tablet,reduced,nogl  (comma separated)
// Uses the installed Chrome; headless WebGL is software rendered, hence the waits.

import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const PORT = process.env.PORT || 4417
const URL = `http://localhost:${PORT}/`
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'artifacts', 'shots')
const ONLY = (process.env.ONLY || 'desktop,phone,tablet,reduced,nogl').split(',')
mkdirSync(OUT, { recursive: true })

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const SETTLE = 4800

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 } },
  tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const problems = []

async function open(name, options, init) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  if (init) await page.addInitScript(init)
  page.on('pageerror', error => problems.push(`[${name}] pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') problems.push(`[${name}] console: ${message.text()}`)
  })
  await page.goto(URL, { waitUntil: 'load' })
  await page.waitForSelector('html.is-ready', { timeout: 30000 })
  return { context, page }
}

const shot = (page, file) => page.screenshot({ path: path.join(OUT, `${file}.png`) })

async function toAct(page, n, extra = 0) {
  await page.evaluate(
    ([n, extra]) => {
      const el = document.getElementById(`act-${n}`)
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + extra * window.innerHeight, behavior: 'instant' })
    },
    [n, extra],
  )
  await page.waitForSelector(`#act-${n}.is-in`, { timeout: 30000 })
}

async function toElement(page, selector, at = 0.2) {
  await page.evaluate(
    ([selector, at]) => {
      const el = document.querySelector(selector)
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - at * window.innerHeight, behavior: 'instant' })
    },
    [selector, at],
  )
}

async function film(name, options, { settle = SETTLE, init, detail = true } = {}) {
  const { context, page } = await open(name, options, init)
  for (let n = 1; n <= 6; n++) {
    await toAct(page, n)
    await sleep(settle)
    await shot(page, `${name}-act${n}`)
    if (n === 2) {
      await toElement(page, '#inv-tools', 0.24)
      await sleep(2400)
      await shot(page, `${name}-act2-inventory`)
    }
    if (n === 3 && name === 'desktop') {
      // swing the hand to the bottom of the dial: 2024
      const box = await page.locator('#act-3 .clock').boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 40)
      await page.mouse.move(box.x + box.width / 2 - 6, box.y + box.height * 0.86, { steps: 12 })
      await sleep(1500)
      await shot(page, `${name}-act3-2024`)
    }
    if (n === 3 && name !== 'desktop' && options.hasTouch) {
      await page.locator('#tab-2023').tap()
      await sleep(1500)
      await shot(page, `${name}-act3-2023`)
    }
    if (n === 4 && detail) {
      await page.locator('#act-4 .screen').nth(3).click({ force: true })
      await sleep(1600)
      await shot(page, `${name}-act4-detail`)
      await page.keyboard.press('Escape')
      await sleep(400)
      await toElement(page, '#cat-uni', 0.24)
      await sleep(2400)
      await shot(page, `${name}-act4-catalogue`)
    }
    if (n === 5) {
      await toElement(page, '#about-principles', 0.3)
      await sleep(2400)
      await shot(page, `${name}-act5-principles`)
      await toElement(page, '#about-steps', 0.2)
      await sleep(2400)
      await shot(page, `${name}-act5-steps`)
    }
    if (n === 6) {
      await toElement(page, '#cred-cert', 0.3)
      await sleep(2400)
      await shot(page, `${name}-act6-credits`)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await sleep(2600)
      await shot(page, `${name}-act6-contact`)
    }
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (overflow > 0) problems.push(`[${name}] horizontal overflow of ${overflow}px`)
  await context.close()
}

for (const name of ['desktop', 'tablet', 'phone']) {
  if (ONLY.includes(name)) await film(name, sizes[name])
}
if (ONLY.includes('reduced')) {
  await film('reduced-desktop', { ...sizes.desktop, reducedMotion: 'reduce' }, { settle: 1200, detail: false })
  await film('reduced-phone', { ...sizes.phone, reducedMotion: 'reduce' }, { settle: 1200, detail: false })
}
if (ONLY.includes('nogl')) {
  const noGL = () => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : original.call(this, type, ...rest)
    }
  }
  await film('nogl-desktop', sizes.desktop, { settle: 3600, init: noGL, detail: false })
}

await browser.close()
console.log(`Screenshots written to ${OUT}`)
if (problems.length) {
  console.log('Problems:')
  for (const p of [...new Set(problems)]) console.log('  ' + p)
  process.exitCode = 1
} else {
  console.log('No page errors, console errors or horizontal overflow.')
}
