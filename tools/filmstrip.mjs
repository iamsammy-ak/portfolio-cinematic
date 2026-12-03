// Frames of one act's entrance, to check the choreography rather than only the
// settled frame.   node tools/filmstrip.mjs <act 1-6> [desktop|phone]
// Writes artifacts/shots/strip-<size>-act<n>-<ms>.png (preview server on PORT, default 4417).

import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const n = Number(process.argv[2] || 1)
const size = process.argv[3] || 'desktop'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'artifacts', 'shots')
mkdirSync(OUT, { recursive: true })
const options = size === 'phone'
  ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
  : { viewport: { width: 1440, height: 900 } }

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const page = await (await browser.newContext(options)).newPage()
await page.goto(`http://localhost:${process.env.PORT || 4417}/`, { waitUntil: 'load' })
await page.waitForSelector('html.is-ready')
if (n > 1) {
  await page.waitForTimeout(500)
  await page.evaluate(n => {
    const el = document.getElementById(`act-${n}`)
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' })
  }, n)
}
await page.waitForSelector(`#act-${n}.is-in`)
const start = Date.now()
for (const at of [250, 800, 1400, 2100, 3200, 9000]) {
  await page.waitForTimeout(Math.max(0, at - (Date.now() - start)))
  await page.screenshot({ path: path.join(OUT, `strip-${size}-act${n}-${String(at).padStart(4, '0')}.png`) })
}
await browser.close()
