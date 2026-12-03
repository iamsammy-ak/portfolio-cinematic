// Act VI. The wordmark surfaces through drifting fog, the credits roll his
// education and certifications over it, and the last frame is a quiet contact row.

import { person, education, certifications, acts, captions } from '../content.js'
import { esc, each } from '../lib/dom.js'

const act = acts[5]
const first = person.brand[0].toUpperCase()
const last = person.brand[1].toUpperCase()

// The handle shown on a profile link is read from its URL, not typed twice.
const handle = url => new URL(url).pathname.replace(/^\/in\/|\//g, '')

const arrow = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 9 9 3M4.2 3H9v4.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>'
const newTab = '<span class="sr-only"> (opens in a new tab)</span>'

export const finale = {
  scene: 6,

  render() {
    return `
    <section class="act act--finale" id="act-6" aria-labelledby="act-6-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        <div class="fog fog--back" aria-hidden="true"><i></i><i></i></div>
        <p class="endmark" aria-hidden="true" data-depth="-0.4" data-push="0.04">
          <span class="endmark__in"><span class="endmark__first"><span class="endmark__fit">${esc(first)}</span></span><span class="endmark__last">${esc(last)}</span></span>
        </p>
        <div class="fog fog--front" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="acthead acthead--centre">
          <p class="slate" data-in style="--d:var(--t-type)"><span class="slate__act">Act ${act.numeral}</span><span class="slate__of">of VI</span></p>
          <h2 class="title title--small" id="act-6-title" tabindex="-1" data-in style="--d:var(--t-type)">${esc(act.title)}</h2>
        </div>
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
      <div class="roll roll--credits">
        <section class="reveal credits" aria-labelledby="cred-edu">
          <p class="slate slate--centre"><span class="slate__act">${esc(captions.finale)}</span></p>
          <h3 class="credits__title" id="cred-edu">Education</h3>
          <ul class="credits__list">
            ${each(education, e => `
              <li class="credit">
                <span class="credit__role">${esc(e.org)}<small>${esc(e.date)}</small></span>
                <span class="credit__name">${esc(e.title)}<small>${esc(e.text)}</small></span>
              </li>`)}
          </ul>
        </section>
        <section class="reveal credits" aria-labelledby="cred-cert">
          <h3 class="credits__title" id="cred-cert">Certifications</h3>
          <ul class="credits__list">
            ${each(certifications, c => `
              <li class="credit">
                <span class="credit__role">${esc(c.issuer)}<small>${esc(c.date)}</small></span>
                <span class="credit__name">${esc(c.name)}</span>
              </li>`)}
          </ul>
        </section>
        <section class="reveal contact" id="contact" aria-labelledby="contact-title">
          <h3 class="contact__title" id="contact-title">Contact</h3>
          <ul class="contact__row">
            <li><a class="contact__link" href="mailto:${esc(person.email)}"><span class="contact__k">Email</span><span class="contact__v">${esc(person.email)}</span></a></li>
            <li><a class="contact__link" href="${esc(person.links.github)}" target="_blank" rel="noopener noreferrer"><span class="contact__k">GitHub</span><span class="contact__v">${esc(handle(person.links.github))} ${arrow}</span>${newTab}</a></li>
            <li><a class="contact__link" href="${esc(person.links.linkedin)}" target="_blank" rel="noopener noreferrer"><span class="contact__k">LinkedIn</span><span class="contact__v">${esc(handle(person.links.linkedin))} ${arrow}</span>${newTab}</a></li>
            <li><a class="contact__link" href="${esc(person.links.cv)}" download><span class="contact__k">CV</span><span class="contact__v">Download CV (PDF)</span></a></li>
          </ul>
          <p class="colophon">${esc(person.name)} · ${esc(person.city)}</p>
        </section>
      </div>
    </section>`
  },

  mount(a) {
    a.mark = a.stage.querySelector('.endmark')
    a.fit = a.stage.querySelector('.endmark__fit')
    a.credits = [...a.el.querySelectorAll('.credits')]
  },

  resize(a) {
    const probe = 200
    a.mark.style.setProperty('--wm-size', `${probe}px`)
    const width = a.fit.getBoundingClientRect().width || 1
    const size = Math.min((probe * a.stage.clientWidth * 0.86) / width, a.stage.clientHeight * 0.5)
    a.mark.style.setProperty('--wm-size', `${size.toFixed(1)}px`)
  },

  measure(a) {
    const r = a.mark.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    return [0.5, (r.top + r.height * 0.45 - s.top) / s.height]
  },

  // The wordmark sinks back while the credits cross it, and returns for the last frame.
  cover(a, H) {
    const top = a.credits[0].getBoundingClientRect().top
    const bottom = a.credits[a.credits.length - 1].getBoundingClientRect().bottom
    const arriving = Math.min(1, Math.max(0, (H * 0.9 - top) / (H * 0.4)))
    const leaving = Math.min(1, Math.max(0, (bottom - H * 0.12) / (H * 0.4)))
    return arriving * leaving
  },

  frame(a, ctx, slot) {
    slot.embers = { life: 0.22 * a.lit, count: 80 }
  },
}
