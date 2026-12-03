// Act I. Black, grain, then a light finds him. The wordmark resolves behind
// him, and the frame keeps breathing once it has settled.

import { person, heroStats, acts, captions } from '../content.js'
import { esc, each, figure } from '../lib/dom.js'

const act = acts[0]
const first = person.brand[0].toUpperCase()
const last = person.brand[1].toUpperCase()

export const opening = {
  scene: 1,

  render() {
    const mid = (first.length - 1) / 2
    return `
    <section class="act act--opening act--hold" id="act-1" aria-labelledby="act-1-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        <h1 class="wordmark" id="act-1-title" tabindex="-1">
          <span class="sr-only">${esc(person.name)}</span>
          <span class="wordmark__first" aria-hidden="true" data-depth="-0.45" data-push="0.035"><span class="wordmark__fit">${each(
            [...first],
            (ch, i) => `<span class="wm" style="--o:${Math.abs(i - mid).toFixed(1)}">${esc(ch)}</span>`,
          )}</span></span>
          <span class="wordmark__last" aria-hidden="true" data-depth="-0.2"><span>${esc(last)}</span></span>
        </h1>
        ${figure('hero', { alt: `${person.name}, standing in a pinstripe suit`, depth: 0.55, push: 0.06 })}
        <div class="opening__lower">
          <div class="opening__copy">
            <p class="slate" data-in style="--d:var(--t-type)"><span class="slate__act">Act ${act.numeral}</span><span class="slate__of">of VI</span><span class="slate__title">${esc(act.title)}</span></p>
            <p class="opening__line caption" data-in style="--d:var(--t-type)">${esc(captions.opening)}</p>
            <ul class="chips" aria-label="Roles" data-in style="--d:var(--t-type)">
              ${each(person.roles, role => `<li class="chip">${esc(role)}</li>`)}
            </ul>
            <p class="opening__bio" data-in style="--d:var(--t-type)">${esc(person.bio)}</p>
          </div>
          <dl class="opening__stats" data-in style="--d:var(--t-type)">
            ${each(heroStats, stat => `
              <div class="stat">
                <dt class="stat__label">${esc(stat.label)}</dt>
                <dd class="stat__value">${esc(stat.value)}</dd>
              </div>`)}
          </dl>
        </div>
        <p class="scrollcue" aria-hidden="true" data-in style="--d:calc(var(--t-type) + .4s)"><span>Scroll</span><i></i></p>
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
    </section>`
  },

  mount(a) {
    a.fit = a.stage.querySelector('.wordmark__fit')
    a.mark = a.stage.querySelector('.wordmark')
    a.fig = a.stage.querySelector('.figure')
  },

  // The wordmark always spans the frame: its size is solved from its own measured width.
  resize(a) {
    const probe = 200
    a.mark.style.setProperty('--wm-size', `${probe}px`)
    const width = a.fit.getBoundingClientRect().width || 1
    const stageW = a.stage.clientWidth
    const stageH = a.stage.clientHeight
    const target = stageW * (stageW < 1000 ? 0.93 : 0.9)
    const size = Math.min((probe * target) / width, stageH * 0.56)
    a.mark.style.setProperty('--wm-size', `${size.toFixed(1)}px`)
  },

  measure(a) {
    const r = a.fig.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    return [(r.left + r.width / 2 - s.left) / s.width, (r.top + r.height * 0.24 - s.top) / s.height]
  },

  frame(a, ctx, slot) {
    slot.embers = { life: 0.3 * a.lit, count: 110 }
  },
}
