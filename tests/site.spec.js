// End-to-end checks against the production build (served by `vite preview`,
// see playwright.config.js). Expected values come from the content module, so a
// content change does not need a test change.

import { test, expect } from '@playwright/test'
import {
  person, heroStats, tools, skills, stackRows, featuredTools, agentSystems, hackathonBuilds,
  universityProjects, moreSystems, about, principles, shippingSteps, education, certifications, clockYears,
} from '../src/content.js'
import { buildYears } from '../src/lib/years.js'

const SIZES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
}

/** Opens the site and records anything the page complains about. */
async function open(page, { hash = '' } = {}) {
  const problems = []
  page.on('pageerror', error => problems.push(`pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`)
  })
  await page.goto(`./${hash}`)
  await page.waitForSelector('html.is-ready')
  return problems
}

/** Cuts to an act through the act navigation and waits for its entrance to begin. */
async function jump(page, n) {
  await page.locator(`.actnav__link[data-jump="${n}"]`).click()
  await page.waitForSelector(`#act-${n}.is-in`)
}

/** Scrolls an element into the frame without triggering smooth scrolling. */
async function bringIn(page, selector, at = 0.3) {
  await page.evaluate(
    ([selector, at]) => {
      const el = document.querySelector(selector)
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - at * window.innerHeight, behavior: 'instant' })
    },
    [selector, at],
  )
}

test.describe('document', () => {
  test('has the right title, description, theme colour and favicon', async ({ page }) => {
    const problems = await open(page)
    await expect(page).toHaveTitle('Abhishek Kumar | A portfolio in six acts')
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toMatch(/Abhishek Kumar/)
    expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#000000')
    expect(await page.locator('link[rel="icon"]').getAttribute('href')).toContain('favicon.svg')
    const favicon = await page.request.get('./favicon.svg')
    expect(favicon.ok()).toBe(true)
    expect(problems).toEqual([])
  })

  test('has six acts, one h1 and a heading for every act', async ({ page }) => {
    const problems = await open(page)
    await expect(page.locator('section.act')).toHaveCount(6)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText(person.name)
    for (let n = 2; n <= 6; n++) await expect(page.locator(`#act-${n} h2#act-${n}-title`)).toHaveCount(1)
    await expect(page.locator('nav[aria-label="Acts"] a')).toHaveCount(6)
    expect(problems).toEqual([])
  })

  test('never shows a phone number', async ({ page }) => {
    await open(page)
    const text = await page.evaluate(() => document.body.innerText)
    expect(text).not.toMatch(/\+\d{1,3}[\s-]?\d{6,}|\b\d{10,}\b|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b/)
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
  })
})

for (const [name, viewport] of Object.entries(SIZES)) {
  test.describe(`layout at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: name !== 'desktop', isMobile: name === 'phone' })

    test('every act enters, with no errors and nothing running off the side', async ({ page }) => {
      const problems = await open(page)
      for (let n = 1; n <= 6; n++) {
        await bringIn(page, `#act-${n}`, 0)
        await page.waitForSelector(`#act-${n}.is-in`)
        await page.waitForTimeout(700)
      }
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await page.waitForTimeout(600)

      const report = await page.evaluate(() => {
        const width = document.documentElement.clientWidth
        const offenders = []
        for (const el of document.querySelectorAll('h1,h2,h3,h4,p,a,button,li,dt,dd')) {
          if (el.closest('[aria-hidden="true"], .sr-only, dialog')) continue
          if (!el.textContent.trim()) continue
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) continue
          if (r.left < -1 || r.right > width + 1) offenders.push(`${el.tagName}.${el.className}: ${Math.round(r.left)}..${Math.round(r.right)}`)
        }
        return { scroll: document.documentElement.scrollWidth, width, offenders }
      })
      expect(report.scroll).toBeLessThanOrEqual(report.width)
      expect(report.offenders).toEqual([])
      expect(problems).toEqual([])
    })
  })
}

test.describe('act one: opening', () => {
  test('shows the name, the three roles, the bio and the stats', async ({ page }) => {
    await open(page)
    await page.waitForSelector('#act-1.is-in')
    await expect(page.locator('#act-1 .chips li')).toHaveText(person.roles)
    await expect(page.locator('.opening__bio')).toHaveText(person.bio)
    await expect(page.locator('.stat__value')).toHaveText(heroStats.map(s => s.value))
    await expect(page.locator('.stat__label')).toHaveText(heroStats.map(s => s.label))
    await expect(page.locator('#act-1 .figure__base')).toHaveAttribute('alt', /Abhishek Kumar/)
  })
})

test.describe('links', () => {
  test('every external link points where the content says and opens safely', async ({ page }) => {
    await open(page)
    await expect(page.locator(`a[href="mailto:${person.email}"]`)).toHaveCount(1)
    await expect(page.locator(`#contact a[href="${person.links.github}"]`)).toHaveCount(1)
    await expect(page.locator(`#contact a[href="${person.links.linkedin}"]`)).toHaveCount(1)
    for (const system of moreSystems) {
      await expect(page.locator(`.morelist a[href="${system.href}"]`)).toHaveText(new RegExp(system.name))
    }
    const smartStop = universityProjects.find(p => p.href)
    await expect(page.locator(`.unilist a[href="${smartStop.href}"]`)).toHaveCount(1)

    const external = await page.locator('a[target="_blank"]').evaluateAll(links =>
      links.map(a => ({ href: a.href, rel: a.rel })),
    )
    expect(external.length).toBeGreaterThan(10)
    for (const link of external) {
      expect(link.href).toMatch(/^https:\/\/(github\.com\/iamsammy-ak|www\.linkedin\.com\/in\/sammy4bhishek)/)
      expect(link.rel).toContain('noopener')
    }
  })

  test('the CV downloads from the header and from the contact row', async ({ page }) => {
    await open(page)
    const response = await page.request.get('./Abhishek_Kumar_CV.pdf')
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('pdf')
    expect((await response.body()).length).toBeGreaterThan(50_000)

    await expect(page.locator('a[download]')).toHaveCount(2)
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.topbar a[download]').click()])
    expect(download.suggestedFilename()).toBe('Abhishek_Kumar_CV.pdf')
  })
})

test.describe('act navigation', () => {
  test.use({ viewport: SIZES.desktop })

  test('jumps to an act, marks it current and moves focus to its heading', async ({ page }) => {
    await open(page)
    await jump(page, 5)
    await expect(page.locator('.actnav__link[data-jump="5"]')).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('#act-5-title')).toBeFocused()
    const top = await page.evaluate(() => Math.round(document.getElementById('act-5').getBoundingClientRect().top))
    expect(Math.abs(top)).toBeLessThan(4)
    await expect(page).toHaveURL(/#act-5$/)
  })
})

test.describe('act two: the toolkit', () => {
  test('floats twelve real tools and lists the full inventory', async ({ page }) => {
    await open(page)
    const known = new Set([...stackRows.flat(), ...tools.flatMap(g => g.items)])
    const cards = await page.locator('#act-2 .tool__plate').allTextContents()
    expect(cards).toHaveLength(12)
    expect(cards).toEqual(featuredTools)
    for (const card of cards) expect(known.has(card)).toBe(true)

    const listed = await page.locator('#act-2 .kit__items li').allTextContents()
    expect(listed).toEqual([...tools.flatMap(g => g.items), ...skills.flatMap(g => g.items)])
    await expect(page.locator('#act-2 .kit__title')).toHaveText([...tools, ...skills].map(g => g.title))
  })

  test('the twelve cards materialise as one event', async ({ page }) => {
    await open(page)
    await bringIn(page, '#act-2', 0)
    await page.waitForSelector('#act-2.is-in')
    await page.waitForSelector('#act-2 .orbit.is-floating')
    const opacities = await page.locator('#act-2 .tool__in').evaluateAll(els => els.map(el => getComputedStyle(el).opacity))
    expect(new Set(opacities)).toEqual(new Set(['1']))
  })
})

test.describe('act three: the time machine', () => {
  const years = buildYears()

  test.describe('with a pointer', () => {
    test.use({ viewport: SIZES.desktop })

    test('the hand follows the pointer and the year it points at shows that year', async ({ page }) => {
      const problems = await open(page)
      await jump(page, 3)
      await page.waitForTimeout(3600) // the intro sweep owns the hand first
      const box = await page.locator('#act-3 .clock').boundingBox()
      const cx = box.x + box.width / 2
      const cy = box.y + box.height / 2
      const aim = async deg => {
        const a = (deg * Math.PI) / 180
        await page.mouse.move(cx + Math.sin(a) * box.width * 0.36, cy - Math.cos(a) * box.height * 0.36, { steps: 6 })
      }

      for (const [i, y] of years.entries()) {
        await aim(i * 72 + 36)
        await expect(page.locator(`#tab-${y.year}`)).toHaveAttribute('aria-selected', 'true')
        const panel = page.locator(`#year-${y.year}`)
        await expect(panel).toBeVisible()
        await expect(page.locator('.yearpanel:not([hidden])')).toHaveCount(1)
        await expect(panel.locator('.row')).toHaveCount(y.count)
        for (const group of y.groups) for (const entry of group.entries) await expect(panel).toContainText(entry.title)
      }

      // Facts checked by hand against the content, not through the same derivation.
      await aim(180)
      const y2024 = page.locator('#year-2024')
      await expect(y2024).toContainText('Introduction to Machine Learning')
      await expect(y2024).toContainText('Logistics Coordinator')
      await expect(y2024).toContainText('Junior Data Analyst')
      await expect(y2024).not.toContainText('Workbloom')
      await aim(36)
      const y2022 = page.locator('#year-2022')
      await expect(y2022).toContainText('B.Sc. Computer Engineering')
      await expect(y2022).toContainText('AIESEC')
      await expect(y2022).not.toContainText('Fibzio')

      // The hand itself turned: it now points into the 2022 fifth of the dial.
      await page.waitForTimeout(900)
      const angle = await page.locator('#act-3 .hand').evaluate(el => parseFloat(el.style.transform.replace('rotate(', '')))
      expect(((angle % 360) + 360) % 360).toBeGreaterThan(20)
      expect(((angle % 360) + 360) % 360).toBeLessThan(52)
      expect(problems).toEqual([])
    })

    test('the years work from the keyboard', async ({ page }) => {
      await open(page)
      await jump(page, 3)
      await page.locator(`#tab-${clockYears.at(-1)}`).focus()
      await page.keyboard.press('Home')
      await expect(page.locator('#tab-2022')).toBeFocused()
      await expect(page.locator('#tab-2022')).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('#year-2022')).toBeVisible()
      await page.keyboard.press('ArrowRight')
      await expect(page.locator('#tab-2023')).toBeFocused()
      await expect(page.locator('#year-2023')).toContainText('Fibzio')
      await expect(page.locator('#year-2022')).toBeHidden()
      await page.keyboard.press('ArrowLeft')
      await expect(page.locator('#tab-2022')).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('End')
      await expect(page.locator('#year-2026')).toContainText('Workbloom')
      await expect(page.locator('#year-2026')).toContainText('LOKI Urban Monitoring Hackathon')
      // only the selected year is in the tab order, and Tab leaves the rail for its card
      await page.keyboard.press('Tab')
      await expect(page.locator('#year-2026')).toBeFocused()
    })
  })

  test.describe('on a phone', () => {
    test.use({ viewport: SIZES.phone, hasTouch: true, isMobile: true })

    test('the years are a vertical rail of tap targets with one card on stage', async ({ page }) => {
      const problems = await open(page)
      await bringIn(page, '#act-3', 0)
      await page.waitForSelector('#act-3.is-in')
      const boxes = await page.locator('#act-3 .year').evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))
      expect(boxes).toHaveLength(5)
      for (const [i, box] of boxes.entries()) {
        expect(box.height).toBeGreaterThanOrEqual(44)
        if (i) expect(box.top).toBeGreaterThan(boxes[i - 1].top) // stacked, top to bottom
        expect(Math.abs(box.left - boxes[0].left)).toBeLessThan(2)
      }
      await page.locator('#tab-2023').tap()
      await expect(page.locator('#tab-2023')).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('#year-2023')).toContainText('Fibzio')
      await expect(page.locator('.yearpanel:not([hidden])')).toHaveCount(1)
      expect(problems).toEqual([])
    })
  })
})

test.describe('act four: the projects', () => {
  test.use({ viewport: SIZES.desktop })
  const screens = [...hackathonBuilds, ...agentSystems]

  test('shows nine screens and the compact lists', async ({ page }) => {
    await open(page)
    await expect(page.locator('#act-4 .screen__name')).toHaveText(screens.map(p => p.name))
    await expect(page.locator('#act-4 .uni__name')).toHaveText(universityProjects.map(p => p.name))
    await expect(page.locator('#act-4 .more')).toHaveCount(moreSystems.length)
  })

  test('the keyboard can open a project and close it again', async ({ page }) => {
    const problems = await open(page)
    await jump(page, 4)
    const dialog = page.locator('#project-dialog')

    // a hackathon build: no repository, so no link
    const first = page.locator('#act-4 .screen').first()
    await first.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('#sheet-name')).toHaveText(hackathonBuilds[0].name)
    await expect(dialog.locator('.sheet__summary')).toHaveText(hackathonBuilds[0].summary)
    await expect(dialog.locator('.sheet__points li')).toHaveText(hackathonBuilds[0].points)
    await expect(dialog.locator('.sheet__tech li')).toHaveText(hackathonBuilds[0].tech)
    await expect(dialog.locator('a')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(first).toBeFocused()

    // an agent system: has a repository; close it with the Close button from the keyboard
    const swarm = page.locator('#act-4 .screen').nth(hackathonBuilds.length)
    await swarm.focus()
    await page.keyboard.press('Space')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('#sheet-name')).toHaveText(agentSystems[0].name)
    await expect(dialog.locator('.sheet__link a')).toHaveAttribute('href', agentSystems[0].href)
    await expect(dialog.locator('.sheet__close')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(swarm).toBeFocused()
    expect(problems).toEqual([])
  })

  test('focusing one screen lifts it while its siblings ease back', async ({ page }) => {
    await open(page)
    await jump(page, 4)
    await page.keyboard.press('Tab') // keyboard modality, so focus is visible
    const second = page.locator('#act-4 .screen').nth(1)
    await second.focus()
    await expect(page.locator('#act-4 .seat.is-hot')).toHaveCount(1)
    await expect(page.locator('#act-4 .amph')).toHaveClass(/has-hot/)
  })
})

test.describe('acts five and six', () => {
  test('about has the paragraphs, four principles and six numbered steps', async ({ page }) => {
    await open(page)
    await expect(page.locator('.about__text p')).toHaveText(about)
    await expect(page.locator('.principle__title')).toHaveText(principles.map(p => p.title))
    await expect(page.locator('ol.steps__list > li')).toHaveCount(shippingSteps.length)
    await expect(page.locator('.step__title')).toHaveText(shippingSteps.map(s => s.title))
    await expect(page.locator('.step__n')).toHaveText(['01', '02', '03', '04', '05', '06'])
    await expect(page.locator('#act-5 .portrait__base')).toHaveAttribute('alt', /Abhishek Kumar/)
  })

  test('the credits roll his education and certifications, then the contact row', async ({ page }) => {
    await open(page)
    const credits = await page.locator('#act-6 .credit__name').allTextContents()
    for (const e of education) expect(credits.some(text => text.includes(e.title))).toBe(true)
    for (const c of certifications) expect(credits).toContain(c.name)
    expect(credits).toHaveLength(education.length + certifications.length)
    await expect(page.locator('#contact a')).toHaveCount(4)
    await expect(page.locator('#contact')).toContainText(person.email)
  })
})

test.describe('fallbacks', () => {
  test.describe('reduced motion', () => {
    test.use({ viewport: SIZES.desktop, reducedMotion: 'reduce' })

    test('every act is a composed still with no motion running', async ({ page }) => {
      const problems = await open(page)
      await expect(page.locator('html')).toHaveClass(/reduced/)
      await expect(page.locator('section.act.is-in')).toHaveCount(6)
      await expect(page.locator('.reveal.is-in')).toHaveCount(await page.locator('.reveal').count())
      const state = await page.evaluate(() => ({
        running: document.getAnimations().filter(a => a.playState === 'running').length,
        hidden: [...document.querySelectorAll('[data-in], .reveal > *, .wm, .tool__in')].filter(
          el => Number(getComputedStyle(el).opacity) < 0.5,
        ).length,
        figure: getComputedStyle(document.querySelector('#act-1 .figure__base')).filter,
      }))
      expect(state.running).toBe(0)
      expect(state.hidden).toBe(0)
      expect(state.figure).not.toBe('brightness(0)')
      expect(problems).toEqual([])
    })
  })

  test.describe('without WebGL', () => {
    test.use({ viewport: SIZES.desktop })

    test('everything is still there, lit with CSS', async ({ page }) => {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return /webgl/.test(type) ? null : original.call(this, type, ...rest)
        }
      })
      const problems = await open(page)
      await expect(page.locator('html')).toHaveClass(/no-gl/)
      await page.waitForSelector('#act-1.is-in')
      await expect(page.locator('#act-1 .glfallback')).toBeVisible()
      await expect(page.locator('.opening__bio')).toHaveText(person.bio)
      await jump(page, 3)
      await page.locator('#tab-2026').focus()
      await page.keyboard.press('Home')
      await expect(page.locator('#year-2022')).toBeVisible()
      expect(problems).toEqual([])
    })
  })
})
