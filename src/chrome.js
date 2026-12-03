// The frame around the film: the slim header with the act navigation and the
// CV link (it doubles as the upper letterbox bar), and the slate strip along the
// bottom (the lower bar). On a phone the act navigation moves into the lower bar.

import { person, acts } from './content.js'
import { esc, each } from './lib/dom.js'

export function buildChrome({ onJump }) {
  const topbar = document.getElementById('topbar')
  const slatebar = document.getElementById('slatebar')

  topbar.innerHTML = `
    <a class="topbar__name" href="#act-1" data-jump="1">${esc(person.name)}</a>
    <nav class="actnav" aria-label="Acts">
      <ol class="actnav__list">
        ${each(acts, act => `
          <li>
            <a class="actnav__link" href="#act-${act.n}" data-jump="${act.n}" aria-label="Act ${act.n}: ${esc(act.nav)}">
              <span class="actnav__num" aria-hidden="true">${act.numeral}</span>
              <span class="actnav__label" aria-hidden="true">${esc(act.nav)}</span>
            </a>
          </li>`)}
      </ol>
    </nav>
    <a class="btn btn--cv" href="${esc(person.links.cv)}" download>
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 2v8m0 0 3.2-3.2M8 10 4.8 6.8M3 13.5h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="btn__long">Download CV</span><span class="btn__short" aria-hidden="true">CV</span>
    </a>`

  slatebar.innerHTML = `
    <span class="slatebar__act" id="slate-act"></span>
    <span class="slatebar__reel">${each(acts, () => '<i><b></b></i>')}</span>
    <span class="slatebar__who">${esc(person.name)} · ${esc(person.city)}</span>`

  const links = [...topbar.querySelectorAll('.actnav__link')]
  const slateAct = slatebar.querySelector('#slate-act')
  const reel = [...slatebar.querySelectorAll('.slatebar__reel b')]
  const lastFill = reel.map(() => -1)

  topbar.addEventListener('click', event => {
    const link = event.target.closest('[data-jump]')
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return
    event.preventDefault()
    onJump(Number(link.dataset.jump))
  })

  return {
    setCurrent(n) {
      links.forEach((link, i) => {
        if (i + 1 === n) link.setAttribute('aria-current', 'true')
        else link.removeAttribute('aria-current')
      })
      const act = acts[n - 1]
      slateAct.textContent = `Act ${act.numeral} / VI · ${act.title}`
      document.documentElement.dataset.act = String(n)
    },
    setProgress(values, current) {
      values.forEach((p, i) => {
        const fill = i + 1 < current ? 1 : i + 1 > current ? 0 : Math.round(p * 50) / 50
        if (fill !== lastFill[i]) {
          lastFill[i] = fill
          reel[i].style.transform = `scaleX(${fill})`
        }
      })
    },
  }
}
