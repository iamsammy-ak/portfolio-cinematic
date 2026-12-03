// Act V. The smiling portrait holds the frame while the story, the principles
// and the six shipping steps roll past it.

import { person, about as paragraphs, principles, shippingSteps, acts } from '../content.js'
import { esc, each, asset } from '../lib/dom.js'

const act = acts[4]

export const about = {
  scene: 5,

  render() {
    return `
    <section class="act act--about" id="act-5" aria-labelledby="act-5-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        <div class="portrait" data-depth="0.5" data-push="0.05">
          <div class="portrait__in">
            <picture>
              <source media="(max-width: 700px)" srcset="${asset('img/portrait-base-640.webp')}" />
              <img class="portrait__base" src="${asset('img/portrait-base-1040.webp')}" width="928" height="1040" alt="${esc(person.name)}, smiling" decoding="async" loading="lazy" draggable="false" />
            </picture>
            <picture>
              <source media="(max-width: 700px)" srcset="${asset('img/portrait-rim-640.webp')}" />
              <img class="portrait__rim" src="${asset('img/portrait-rim-1040.webp')}" width="928" height="1040" alt="" decoding="async" loading="lazy" draggable="false" />
            </picture>
          </div>
        </div>
        <p class="portrait__caption caption" aria-hidden="true" data-in style="--d:var(--t-type)">${esc(person.name)}, ${esc(person.city)}</p>
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
      <div class="roll roll--about">
        <div class="about__intro">
          <div class="acthead acthead--flow">
            <p class="slate" data-in style="--d:var(--t-type)"><span class="slate__act">Act ${act.numeral}</span><span class="slate__of">of VI</span></p>
            <h2 class="title" id="act-5-title" tabindex="-1" data-in style="--d:var(--t-type)">${esc(act.title)}</h2>
          </div>
          <div class="about__text" data-in style="--d:var(--t-type)">
            ${each(paragraphs, (text, i) => `<p class="${i === 0 ? 'about__lead' : ''}">${esc(text)}</p>`)}
          </div>
        </div>
        <section class="reveal set principles" aria-labelledby="about-principles">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">How I build</span></p>
            <h3 class="title title--sub" id="about-principles">Principles</h3>
          </header>
          <ul class="principles__list">
            ${each(principles, p => `
              <li class="principle">
                <h4 class="principle__title">${esc(p.title)}</h4>
                <p class="principle__text">${esc(p.text)}</p>
              </li>`)}
          </ul>
        </section>
        <section class="reveal set steps" aria-labelledby="about-steps">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">Six steps, in order</span></p>
            <h3 class="title title--sub" id="about-steps">From idea to production</h3>
          </header>
          <ol class="steps__list">
            ${each(shippingSteps, (s, i) => `
              <li class="step">
                <span class="step__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
                <h4 class="step__title">${esc(s.title)}</h4>
                <p class="step__text">${esc(s.text)}</p>
              </li>`)}
          </ol>
        </section>
      </div>
    </section>`
  },

  mount(a) {
    a.portrait = a.stage.querySelector('.portrait')
  },

  measure(a) {
    const r = a.portrait.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    return [(r.left + r.width / 2 - s.left) / s.width, (r.top + r.height * 0.42 - s.top) / s.height]
  },

  // The text is already in the frame when the act opens, so the portrait only
  // dims once the visitor starts scrolling through it.
  cover(a, H) {
    return Math.min(1, Math.max(0, -a.el.getBoundingClientRect().top / (H * 0.45)))
  },
}
