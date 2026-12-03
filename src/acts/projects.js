// Act IV. The projects as an amphitheatre of screens around him: hackathon
// podiums on the upper tier, agent systems on the wings. They rise as one
// system; one lifts while its siblings ease back; selecting one opens its
// details in a dialog.

import { agentSystems, hackathonBuilds, universityProjects, moreSystems, acts, captions } from '../content.js'
import { esc, each, figure, actHead } from '../lib/dom.js'

const act = acts[3]

const screens = [
  ...hackathonBuilds.map(p => ({ ...p, tier: 'upper', badge: p.place, group: 'Hackathon build' })),
  ...agentSystems.map(p => ({ ...p, tier: 'wing', badge: '', group: 'Agent system' })),
]

// Seats in the landscape frame: [x %, y %, turn toward the stage in degrees, scale].
const SEATS = [
  [26, 24.5, 16, 1.0], [50, 19, 0, 0.96], [74, 24.5, -16, 1.0],
  [9.8, 57, 32, 1.0], [22.8, 52.5, 21, 0.95], [34.8, 49.5, 12, 0.9],
  [65.2, 49.5, -12, 0.9], [77.2, 52.5, -21, 0.95], [90.2, 57, -32, 1.0],
]

const link = (href, label) =>
  `<a class="extlink" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 9 9 3M4.2 3H9v4.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a>`

export const projects = {
  scene: 4,

  render() {
    return `
    <section class="act act--projects" id="act-4" aria-labelledby="act-4-title">
      <div class="stage">
        <div class="glfallback" aria-hidden="true"></div>
        ${actHead(act, { caption: esc(captions.projects) })}
        <ul class="amph" aria-label="Projects">
          ${each(screens, (p, i) => `
            <li class="seat seat--${p.tier}" style="--x:${SEATS[i][0]}%;--y:${SEATS[i][1]}%;--ry:${SEATS[i][2]}deg;--s:${SEATS[i][3]};--col:${i % 3}">
              <button class="screen" type="button" data-i="${i}" aria-haspopup="dialog">
                <span class="screen__top">${p.badge ? `<span class="screen__badge">${esc(p.badge)}</span>` : esc(p.kind)}</span>
                <span class="screen__name">${esc(p.name)}</span>
                <span class="sr-only">, ${esc(p.group)}. Show details</span>
              </button>
            </li>`)}
        </ul>
        ${figure('front', { depth: 0.6, push: 0.05 })}
        <div class="stage__dim" aria-hidden="true"></div>
      </div>
      <div class="roll roll--catalogue">
        <section class="reveal set catalogue" aria-labelledby="cat-uni">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">Also on the bill</span><span class="slate__of">1 of 2</span></p>
            <h3 class="title title--sub" id="cat-uni">University projects</h3>
          </header>
          <ul class="unilist">
            ${each(universityProjects, p => `
              <li class="uni">
                <p class="uni__kind">${esc(p.kind)}</p>
                <h4 class="uni__name">${esc(p.name)}</h4>
                <p class="uni__text">${esc(p.summary)}</p>
                <p class="uni__foot"><span class="uni__tech">${each(p.tech, t => `<span>${esc(t)}</span>`)}</span>${p.href ? link(p.href, 'GitHub') : ''}</p>
              </li>`)}
          </ul>
        </section>
        <section class="reveal set catalogue" aria-labelledby="cat-more">
          <header class="rollhead">
            <p class="slate"><span class="slate__act">Also on the bill</span><span class="slate__of">2 of 2</span></p>
            <h3 class="title title--sub" id="cat-more">More systems</h3>
          </header>
          <ul class="morelist">
            ${each(moreSystems, p => `
              <li class="more">
                <h4 class="more__name">${link(p.href, esc(p.name))}</h4>
                <p class="more__text">${esc(p.text)}</p>
              </li>`)}
          </ul>
        </section>
      </div>
    </section>`
  },

  mount(a) {
    const amph = a.stage.querySelector('.amph')
    const buttons = [...amph.querySelectorAll('.screen')]
    a.fig = a.stage.querySelector('.figure')

    // One lifts, the siblings ease back.
    const hot = button => {
      buttons.forEach(b => b.parentElement.classList.toggle('is-hot', b === button))
      amph.classList.toggle('has-hot', Boolean(button))
    }
    buttons.forEach(button => {
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') hot(button)
      })
      button.addEventListener('pointerleave', () => hot(document.activeElement?.classList.contains('screen') && document.activeElement.matches(':focus-visible') ? document.activeElement : null))
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) hot(button)
      })
      button.addEventListener('blur', () => hot(null))
    })

    // The details dialog. A native modal dialog gives the focus trap, Escape and
    // focus return for free.
    const dialog = document.createElement('dialog')
    dialog.className = 'sheet'
    dialog.id = 'project-dialog'
    dialog.setAttribute('aria-labelledby', 'sheet-name')
    dialog.innerHTML = `
      <div class="sheet__in">
        <button class="sheet__close" type="button" aria-label="Close project details"><span aria-hidden="true">Close</span><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
        <div class="sheet__body"></div>
      </div>`
    document.body.appendChild(dialog)
    const body = dialog.querySelector('.sheet__body')
    let opener = null

    const open = (i, button) => {
      const p = screens[i]
      opener = button
      body.innerHTML = `
        <p class="slate sheet__kind"><span class="slate__act">${esc(p.group)}</span>${p.badge ? `<span class="slate__of slate__of--hot">${esc(p.badge)}</span>` : ''}</p>
        <h3 class="title sheet__name" id="sheet-name">${esc(p.name)}</h3>
        <p class="sheet__sub">${esc(p.kind)}</p>
        <p class="sheet__summary">${esc(p.summary)}</p>
        <ul class="sheet__points">${each(p.points, point => `<li>${esc(point)}</li>`)}</ul>
        <ul class="chips sheet__tech" aria-label="Built with">${each(p.tech, t => `<li class="chip">${esc(t)}</li>`)}</ul>
        ${p.href ? `<p class="sheet__link">${link(p.href, 'View on GitHub')}</p>` : ''}`
      dialog.dataset.open = String(i)
      dialog.showModal()
      document.documentElement.classList.add('has-dialog')
    }
    const close = () => dialog.open && dialog.close()

    buttons.forEach((button, i) => button.addEventListener('click', () => open(i, button)))
    dialog.querySelector('.sheet__close').addEventListener('click', close)
    dialog.addEventListener('click', event => {
      if (event.target === dialog) close() // a click on the backdrop
    })
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('has-dialog')
      hot(null)
      opener?.focus({ preventScroll: true })
      opener = null
    })
  },

  measure(a) {
    const r = a.fig.getBoundingClientRect()
    const s = a.stage.getBoundingClientRect()
    return [(r.left + r.width / 2 - s.left) / s.width, (r.top + r.height * 0.3 - s.top) / s.height]
  },

  frame(a, ctx, slot) {
    slot.embers = { life: 0.26 * a.lit, count: 90 }
  },
}
