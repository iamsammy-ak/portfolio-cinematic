// Act III. A large clock whose hand follows the pointer. One turn of the dial is
// the five years 2022 to 2026, so each of its sixty ticks is a month and each
// fifth of the face is a year. The year the hand is in lights up and shows what
// happened in it.
//
// On touch and narrow screens the years become a vertical rail of tap targets
// with one card on stage. Either way the years are a real tab list, so the
// arrow keys work.

import { acts, captions, clockYears } from '../content.js'
import { buildYears } from '../lib/years.js'
import { esc, each, figure, actHead } from '../lib/dom.js'
import { clamp, span, lerp, smoothstep, easeOutExpo, arc } from '../lib/ease.js'

const act = acts[2]
const YEARS = buildYears()
const N = clockYears.length
const SECTOR = 360 / N
const centreOf = i => i * SECTOR + SECTOR / 2
const RAIL = '(max-width: 900px), (hover: none), (pointer: coarse)'

// The hand's entrance. Adapted from the intro sweep and the handAuthority ramp
// in src/scene3/timeline3.js of Gireesh Kumar Reddy's cinematic-portofilo
// repository: during the intro the sequence owns the hand and sweeps it through
// every year to the present; afterwards the pointer does. The two are blended
// on a ramp, so the hand never jumps at the moment the scene goes live.
const T3 = { sweep: 0.55, sweepEnd: 2.3, live: 2.5 }
function sample(t) {
  return {
    intro: lerp(0, centreOf(N - 1), easeOutExpo(span(t, T3.sweep, T3.sweepEnd))),
    authority: 1 - smoothstep(0, 1, span(t, T3.live - 0.5, T3.live + 0.3)),
    live: t >= T3.live,
  }
}

const polar = (deg, r) => {
  const a = (deg * Math.PI) / 180
  return [Math.sin(a) * r, -Math.cos(a) * r]
}

function dial() {
  let ticks = ''
  for (let m = 0; m < 60; m++) {
    const year = m % 12 === 0
    const [x1, y1] = polar(m * 6, year ? 398 : 442)
    const [x2, y2] = polar(m * 6, 468)
    ticks += `<line class="${year ? 'tick tick--year' : 'tick'}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`
  }
  let sectors = ''
  for (let i = 0; i < N; i++) {
    const [x1, y1] = polar(i * SECTOR + 2.2, 486)
    const [x2, y2] = polar((i + 1) * SECTOR - 2.2, 486)
    sectors += `<path class="sector" data-i="${i}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}A486 486 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`
  }
  return `
    <svg class="clock__dial" viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false">
      <circle class="ring ring--drift" r="497"/>
      <circle class="ring ring--outer" r="468" pathLength="100"/>
      <circle class="ring ring--inner" r="262" pathLength="100"/>
      <circle class="ring ring--hub" r="96"/>
      <g class="ticks">${ticks}</g>
      <g class="sectors">${sectors}</g>
      <g class="hand">
        <line class="hand__glow" x1="0" y1="64" x2="0" y2="-430"/>
        <line class="hand__blade" x1="0" y1="64" x2="0" y2="-430"/>
        <path class="hand__tip" d="M0 -452 9 -428 0 -418 -9 -428Z"/>
        <circle class="hand__hub" r="15"/>
        <circle class="hand__pin" r="4.5"/>
      </g>
    </svg>`
}

const row = entry => `
  <li class="row${entry.fresh ? '' : ' row--carried'}">
    <p class="row__head"><span class="row__title">${esc(entry.title)}</span><span class="row__org">${esc(entry.org)}</span></p>
    <p class="row__meta">
      <span class="row__date">${esc(entry.date)}</span>
      ${each(entry.tags, tag => `<span class="tag tag--hot">${esc(tag)}</span>`)}
      ${entry.phase ? `<span class="tag">${entry.phase}</span>` : ''}
    </p>
    ${entry.text ? `<p class="row__text">${esc(entry.text)}</p>` : ''}
  </li>`

const panel = (y, i) => `
  <div class="yearpanel" role="tabpanel" id="year-${y.year}" aria-labelledby="tab-${y.year}" tabindex="0"${i === N - 1 ? '' : ' hidden'}>
    <p class="yearpanel__year" aria-hidden="true">${y.year}</p>
    <h3 class="sr-only">What happened in ${y.year}</h3>
    ${each(y.groups, g => `
      <section class="yg">
        <h4 class="yg__label">${esc(g.label)}</h4>
        <ul class="yg__list">${each(g.entries, row)}</ul>
      </section>`)}
  </div>`

export const clock = {
  scene: 3,

  render() {
    return `
    <section class="act act--clock act--hold" id="act-3" aria-labelledby="act-3-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        ${actHead(act, {
          caption: `<span class="only-dial">${esc(captions.clock)}</span><span class="only-rail">${esc(captions.clockTouch)}</span>`,
        })}
        ${figure('watch', { depth: 0.7, push: 0.05 })}
        <div class="clock" data-depth="0.3" data-push="0.04" data-in style="--d:.25s">
          ${dial()}
        </div>
        <div class="years" role="tablist" aria-label="Year" data-in style="--d:var(--t-type)">
          <i class="years__line" aria-hidden="true"></i>
          ${each(YEARS, (y, i) => {
            const [x, yy] = polar(centreOf(i), 35.2)
            return `<button class="year" type="button" role="tab" id="tab-${y.year}" aria-controls="year-${y.year}" aria-selected="${i === N - 1}" tabindex="${i === N - 1 ? 0 : -1}" data-i="${i}" style="--x:${(50 + x).toFixed(2)}%;--y:${(50 + yy).toFixed(2)}%"><span>${y.year}</span></button>`
          })}
        </div>
        <div class="yearcard" data-in style="--d:var(--t-type)">
          ${each(YEARS, panel)}
          <p class="yearcard__more" aria-hidden="true">Scroll for more</p>
        </div>
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
    </section>`
  },

  mount(a, ctx) {
    const stage = a.stage
    a.clock = stage.querySelector('.clock')
    a.hand = stage.querySelector('.hand')
    a.tabs = [...stage.querySelectorAll('.year')]
    a.panels = [...stage.querySelectorAll('.yearpanel')]
    a.sectors = [...stage.querySelectorAll('.sector')]
    a.card = stage.querySelector('.yearcard')
    // a long year scrolls inside its card: say so while there is more below
    a.more = () => {
      const p = a.panels[a.active]
      a.card.classList.toggle('has-more', p.scrollHeight - p.scrollTop - p.clientHeight > 12)
    }
    a.panels.forEach(p => p.addEventListener('scroll', a.more, { passive: true }))
    a.rail = matchMedia(RAIL)
    a.active = N - 1
    a.target = centreOf(a.active)
    a.angle = 0
    a.shown = null
    a.following = false
    a.el.dataset.year = String(clockYears[a.active])

    const select = (i, { focus = false, snap = true } = {}) => {
      i = clamp(i, 0, N - 1)
      if (snap) a.target = centreOf(i)
      if (i !== a.active) {
        a.active = i
        a.tabs.forEach((tab, k) => {
          tab.setAttribute('aria-selected', String(k === i))
          tab.tabIndex = k === i ? 0 : -1
        })
        a.panels.forEach((p, k) => {
          p.hidden = k !== i
          p.classList.remove('is-swap')
        })
        void a.panels[i].offsetWidth // restart the swap animation
        a.panels[i].classList.add('is-swap')
        a.panels[i].scrollTop = 0
        a.sectors.forEach((s, k) => s.classList.toggle('is-on', k === i))
        a.el.dataset.year = String(clockYears[i])
      }
      if (focus) a.tabs[i].focus()
      a.more()
      ctx.request()
    }
    a.select = select
    a.sectors[a.active].classList.add('is-on')

    a.tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i))
      tab.addEventListener('keydown', event => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
        let next = null
        if (step) next = (a.active + step + N) % N
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = N - 1
        if (next === null) return
        event.preventDefault()
        select(next, { focus: true })
      })
    })

    // The hand follows the pointer while it is over the dial. Away from the dial
    // the visitor is reading, not aiming, so the last year holds.
    stage.addEventListener(
      'pointermove',
      event => {
        if (event.pointerType !== 'mouse' || a.rail.matches || !a.live) return
        const r = a.clock.getBoundingClientRect()
        const dx = event.clientX - (r.left + r.width / 2)
        const dy = event.clientY - (r.top + r.height / 2)
        const dist = Math.hypot(dx, dy)
        const radius = r.width / 2
        if (dist < radius * 1.08 && dist > radius * 0.05) {
          const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
          a.following = true
          a.target = deg
          select(Math.min(N - 1, Math.floor(deg / SECTOR)), { snap: false })
        } else if (a.following) {
          a.following = false
          a.target = centreOf(a.active) // settle into the middle of the year, like a detent
        }
      },
      { passive: true },
    )
    stage.addEventListener('pointerleave', () => {
      if (!a.following) return
      a.following = false
      a.target = centreOf(a.active)
    })
  },

  resize(a) {
    a.more()
  },

  measure(a) {
    const r = a.clock.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    a.radius = r.width / 2 / s.height
    return [(r.left + r.width / 2 - s.left) / s.width, (r.top + r.height / 2 - s.top) / s.height]
  },

  frame(a, ctx, slot) {
    let shown
    if (ctx.reduced) {
      a.live = true
      a.angle = a.target
      shown = a.target
    } else {
      const s = sample(a.age)
      a.live = a.entered && s.live
      a.angle = a.angle + arc(a.angle, a.target) * (1 - Math.exp(-9 * ctx.dt))
      // intro owns the hand first; the pointer takes over on a ramp
      shown = s.authority >= 1 ? s.intro : s.authority <= 0 ? a.angle : s.intro + arc(s.intro, a.angle) * (1 - s.authority)
    }
    const value = shown.toFixed(2)
    if (value !== a.shown) {
      a.shown = value
      a.hand.style.transform = `rotate(${value}deg)`
    }
    slot.a = [(shown * Math.PI) / 180, a.radius || 0.3]
  },
}
