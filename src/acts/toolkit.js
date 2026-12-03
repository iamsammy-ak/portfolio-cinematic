// Act II. Twelve tools materialise as ONE event and float in depth around him,
// while a ribbon of light travels the room. The full inventory then rolls over
// the held frame.

import { tools, skills, featuredTools, acts, captions } from '../content.js'
import { esc, each, figure, actHead } from '../lib/dom.js'
import { clamp, span, lerp, smoothstep, easeOutCubic, easeOutExpo } from '../lib/ease.js'

const act = acts[1]

// Where each card floats: [x %, y %, depth 0 (far) .. 1 (near)].
// WIDE is the landscape frame; TALL is the recomposed portrait frame, where the
// cards stand in two flanking columns and leave his face clear.
const WIDE = [
  [17, 47, 0.95], [31, 41, 0.35], [9, 63, 0.5], [25, 67, 0.8], [13, 83, 0.25], [31, 86, 0.6],
  [69, 18, 0.3], [86, 26, 0.85], [72, 40, 0.65], [90, 50, 0.4], [71, 63, 1.0], [87, 75, 0.55],
]
// In TALL the short names take the rows beside his face, so nothing covers it.
const TALL = [
  [25, 27, 0.95], [29, 35, 0.35], [15, 43.5, 0.5], [68, 27.5, 0.8], [19, 62.5, 0.25], [73, 35.5, 0.6],
  [84, 52, 0.3], [81, 62, 0.85], [17, 52.5, 0.65], [24, 73, 0.4], [86, 43, 1.0], [78, 73.5, 0.55],
]

// The beats of the entrance, in seconds.
//
// The structure is adapted from src/scene2/timeline2.js in Gireesh Kumar Reddy's
// cinematic-portofilo repository, compressed to roughly two and a half seconds:
// `mat` is a single scalar every card reads, which is what makes the
// materialisation land as one event instead of twelve fades. The only per-card
// variation is in how far each one travels once it already exists.
//
//   0.1  near-dark; a breath of amber, a few embers
//   0.4  energy gathers: embers converge, the ribbon enters
//   0.9  ALL TWELVE CARDS MATERIALISE AT ONCE, low
//   1.1  the whole group rises toward its positions
//   2.2  one damped correction: the scene has weight
//   2.6  floating begins; the ribbon is fully alive
const T2 = { wake: 0.1, gather: 0.4, materialise: 0.9, matDur: 0.55, rise: 1.1, riseDur: 1.25, settle: 2.2, settleDur: 0.5, floatOn: 2.6, alive: 3.2 }

function sample(t) {
  const mp = span(t, T2.materialise, T2.materialise + T2.matDur)
  const sp = span(t, T2.settle, T2.settle + T2.settleDur)
  const gather = smoothstep(0, 1, span(t, T2.gather, T2.gather + 0.7))
  return {
    wake: smoothstep(0, 1, span(t, T2.wake, T2.wake + 1.4)),
    mat: easeOutCubic(mp),
    rise: easeOutExpo(span(t, T2.rise, T2.rise + T2.riseDur)),
    // one damped correction, not a bounce
    settle: sp > 0 && sp < 1 ? Math.sin(sp * Math.PI) * (1 - sp) : 0,
    // a single flash of energy at the instant the cards appear
    burst: mp > 0 && mp < 1 ? Math.sin(mp * Math.PI) ** 2 : 0,
    ribbonDraw: smoothstep(0, 1, span(t, T2.gather + 0.1, T2.rise + 1.5)),
    ribbonEntry: smoothstep(0, 1, span(t, T2.gather, T2.rise + 0.9)),
    ribbonLife: lerp(0.55, 1, smoothstep(0, 1, span(t, T2.floatOn - 0.6, T2.alive))),
    converge: clamp(gather - smoothstep(0, 1, span(t, T2.materialise, T2.rise + 0.5))),
    alive: t >= T2.alive,
  }
}

const group = (g, tag = 'h4') => `
  <div class="kit">
    <${tag} class="kit__title">${esc(g.title)}</${tag}>
    <ul class="kit__items">${each(g.items, item => `<li>${esc(item)}</li>`)}</ul>
  </div>`

export const toolkit = {
  scene: 2,

  render() {
    return `
    <section class="act act--toolkit" id="act-2" aria-labelledby="act-2-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        ${actHead(act, { caption: esc(captions.toolkit) })}
        <ul class="orbit" aria-label="Twelve tools from the kit">
          ${each(featuredTools, (name, i) => `
            <li class="tool${WIDE[i][2] > 0.5 ? ' tool--near' : ''}" data-depth="${(0.25 + WIDE[i][2] * 1.5).toFixed(2)}" style="--x:${WIDE[i][0]}%;--y:${WIDE[i][1]}%;--tx:${TALL[i][0]}%;--ty:${TALL[i][1]}%;--z:${WIDE[i][2]};--f:${(i * 0.37) % 1}">
              <span class="tool__in"><span class="tool__plate">${esc(name)}</span></span>
            </li>`)}
        </ul>
        ${figure('mid', { depth: 0.5, push: 0.05 })}
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
      <div class="roll roll--inventory">
        <section class="reveal set inventory" aria-labelledby="inv-tools">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">Inventory</span><span class="slate__of">1 of 2</span></p>
            <h3 class="title title--sub" id="inv-tools">Tools</h3>
          </header>
          <div class="kitgrid">${each(tools, g => group(g))}</div>
        </section>
        <section class="reveal set inventory" aria-labelledby="inv-skills">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">Inventory</span><span class="slate__of">2 of 2</span></p>
            <h3 class="title title--sub" id="inv-skills">Skills</h3>
          </header>
          <div class="kitgrid kitgrid--four">${each(skills, g => group(g))}</div>
        </section>
      </div>
    </section>`
  },

  mount(a) {
    a.orbit = a.stage.querySelector('.orbit')
    a.fig = a.stage.querySelector('.figure')
    a.cards = [...a.stage.querySelectorAll('.tool')].map((el, i) => ({ el, i, glint: -1 }))
    a.tall = matchMedia('(max-width: 999px)')
    a.settled = false
  },

  measure(a) {
    const r = a.fig.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    return [(r.left + r.width / 2 - s.left) / s.width, (r.top + r.height * 0.3 - s.top) / s.height]
  },

  enter(a, ctx) {
    if (ctx.reduced) this.pose(a, sample(99))
  },

  pose(a, s) {
    const style = a.orbit.style
    style.setProperty('--mat', s.mat.toFixed(3))
    style.setProperty('--rise', s.rise.toFixed(3))
    style.setProperty('--settle', s.settle.toFixed(3))
    if (s.alive && !a.settled) {
      a.settled = true
      a.orbit.classList.add('is-floating')
    }
  },

  frame(a, ctx, slot) {
    const s = sample(a.age)
    if (a.entered && !a.settled) this.pose(a, s)

    slot.a = [s.wake, s.burst]
    slot.embers = { life: s.wake * 0.95, converge: s.converge, count: ctx.W < 700 ? 150 : 260 }
    if (!a.entered) return

    const core = [slot.focus[0] * slot.asp, slot.focus[1]]
    const life = s.ribbonLife * smoothstep(0, 1, span(a.age, T2.gather, T2.gather + 0.6))
    // The ribbon keeps its own clock from the entrance, so the stroke always
    // enters the frame the same way. A still frame shows it mid-flight.
    const rt = ctx.reduced ? 21 : a.age + 6
    const width = slot.asp < 1 ? 0.012 : 0.017
    const head = ctx.paintRibbon
      ? ctx.paintRibbon(rt, width, ctx.reduced ? 1 : s.ribbonDraw, ctx.reduced ? 1 : s.ribbonEntry, core, slot.asp)
      : [-9, -9, 0]
    slot.ribbon = { intensity: life * 0.9, head }
    slot.b = [head[0], head[1], life, 0]

    // Cards near the head of the stroke catch its light.
    const tall = a.tall.matches
    for (const card of a.cards) {
      const pos = tall ? TALL[card.i] : WIDE[card.i]
      const dx = (pos[0] / 100) * slot.asp - head[0]
      const dy = pos[1] / 100 - head[1]
      const glint = Math.round(Math.exp(-(dx * dx + dy * dy) * 26) * life * 20) / 20
      if (glint !== card.glint) {
        card.glint = glint
        card.el.style.setProperty('--g', glint)
      }
    }
  },
}
