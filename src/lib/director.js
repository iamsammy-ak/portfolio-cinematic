// The director: decides which acts are on screen, when each one makes its
// entrance, and what the atmosphere canvas should light this frame.
//
// Entrances are triggered by TIME once a stage scrolls into view, so a fast
// flick cannot skip one and a slow drag cannot smear one. Scroll position only
// adds a gentle camera push, and dims a stage while text rolls over it.

import { clamp, damp, easeInOutCubic } from './ease.js'

const ENTRANCE_SECONDS = 2.3

export function createDirector({ mods, atmosphere, reduced, chrome }) {
  const root = document.documentElement
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  const fine = matchMedia('(hover: hover) and (pointer: fine)')

  const acts = mods.map((mod, i) => {
    const el = document.getElementById(`act-${i + 1}`)
    const stage = el.querySelector('.stage')
    return {
      n: i + 1,
      mod,
      el,
      stage,
      dimEl: stage.querySelector('.stage__dim'),
      roll: el.querySelector('.roll'),
      movers: [...stage.querySelectorAll('[data-depth]')].map(node => ({
        el: node,
        depth: Number(node.dataset.depth) || 0,
        push: Number(node.dataset.push) || 0,
        last: '',
      })),
      visible: false,
      entered: false,
      enterAt: 0,
      age: -1,
      lit: 0,
      p: 0,
      focus: [0.5, 0.4],
      dimMax: 0.8,
      lastDim: -1,
    }
  })

  let started = false
  let time = reduced ? 14 : 0
  let last = 0
  let raf = 0
  let current = 0
  let slowFrames = 0
  let countedFrames = 0

  // ---- measuring ---------------------------------------------------------
  function measure() {
    atmosphere?.resize()
    for (const act of acts) {
      const dimMax = parseFloat(getComputedStyle(act.stage).getPropertyValue('--dim-max'))
      act.dimMax = Number.isFinite(dimMax) ? dimMax : 0.85
      const focus = act.mod.measure?.(act)
      if (focus) act.focus = focus
      act.mod.resize?.(act)
    }
    request()
  }

  /** The centre of an element inside its stage, as fractions of the stage. */
  function pointIn(act, node, fx = 0.5, fy = 0.5) {
    const s = act.stage.getBoundingClientRect()
    const r = node.getBoundingClientRect()
    if (!s.width || !s.height) return null
    return [(r.left + r.width * fx - s.left) / s.width, (r.top + r.height * fy - s.top) / s.height]
  }

  // ---- entrances -----------------------------------------------------------
  function enter(act, now) {
    act.entered = true
    act.enterAt = now
    act.el.classList.add('is-in')
    act.mod.enter?.(act, ctx)
  }

  // How far the rolling text has covered the pinned frame behind it.
  function cover(act, H) {
    if (act.mod.cover) return act.mod.cover(act, H)
    if (!act.roll) return 0
    const top = act.roll.firstElementChild.getBoundingClientRect().top
    return clamp((H * 0.92 - top) / (H * 0.5))
  }

  const ctx = { time: 0, dt: 0, pointer, reduced, H: 0, W: 0, pointIn, request, paintRibbon: atmosphere ? atmosphere.paintRibbon : null }

  // ---- the frame -----------------------------------------------------------
  function frame(now) {
    raf = 0
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000) || 0.016)
    last = now
    if (!reduced) time += dt
    const H = window.innerHeight
    const W = window.innerWidth
    ctx.time = time
    ctx.dt = dt
    ctx.H = H
    ctx.W = W

    pointer.x = damp(pointer.x, pointer.tx, 4.5, dt)
    pointer.y = damp(pointer.y, pointer.ty, 4.5, dt)

    const slots = []
    let best = null
    let bestArea = -1

    for (const act of acts) {
      if (!act.visible) continue
      const sr = act.stage.getBoundingClientRect()
      const er = act.el.getBoundingClientRect()
      const area = Math.min(H, sr.bottom) - Math.max(0, sr.top)

      // which act owns the frame: the one the middle of the viewport is inside
      if (er.top <= H * 0.5 && er.bottom > H * 0.5) best = act
      if (area <= 0) continue

      if (!act.entered && started && sr.top < H * 0.5 && sr.bottom > H * 0.5) enter(act, now)
      act.age = act.entered ? (reduced ? 99 : (now - act.enterAt) / 1000) : -1
      act.lit = act.entered ? easeInOutCubic(clamp(act.age / ENTRANCE_SECONDS)) : 0

      const travel = er.height - sr.height
      act.p = travel > 1 ? clamp(-er.top / travel) : 0

      // the frame dims as it leaves, and while text rolls across it
      const leaving = clamp(-sr.top / (H * 0.7))
      const dim = Math.round(Math.max(leaving, cover(act, H) * act.dimMax) * 100) / 100
      if (dim !== act.lastDim) {
        act.lastDim = dim
        act.dimEl.style.opacity = dim
      }

      // pointer parallax by depth, plus the scroll push
      if (!reduced) {
        for (const m of act.movers) {
          const x = -pointer.x * m.depth * 22
          const y = -pointer.y * m.depth * 12
          const s = 1 + act.p * m.push
          const value = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`
          if (value !== m.last) {
            m.last = value
            m.el.style.transform = value
          }
        }
      }

      const slot = {
        scene: act.mod.scene,
        top: sr.top / H,
        height: sr.height / H,
        lit: act.lit,
        focus: act.focus,
        asp: sr.width / sr.height,
        area,
      }
      act.mod.frame?.(act, ctx, slot)
      if (area > bestArea) bestArea = area
      slots.push(slot)
    }

    slots.sort((a, b) => b.area - a.area)
    atmosphere?.render(time, pointer, slots)

    if (best && best.n !== current) {
      current = best.n
      chrome.setCurrent(current)
    }
    chrome.setProgress(acts.map(act => act.p), current)

    // If frames are slow once things have settled, give the canvas fewer pixels.
    if (atmosphere && !reduced && time > 3) {
      countedFrames += 1
      if (dt > 0.03) slowFrames += 1
      if (countedFrames >= 90) {
        if (slowFrames > 45) atmosphere.slower()
        countedFrames = 0
        slowFrames = 0
      }
    }

    if (!reduced && !document.hidden) raf = requestAnimationFrame(frame)
  }

  function request() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame)
  }

  // ---- visibility ----------------------------------------------------------
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const act = acts.find(a => a.el === entry.target)
      act.visible = entry.isIntersecting
      // CSS loops only run for acts on screen
      act.el.classList.toggle('is-visible', entry.isIntersecting)
    }
    request()
  })
  acts.forEach(act => seen.observe(act.el))

  // Blocks of rolling text arrive as one event when they scroll into view.
  const reveals = [...document.querySelectorAll('.reveal')]
  if (reduced) {
    reveals.forEach(node => node.classList.add('is-in'))
  } else {
    const revealer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-in')
          revealer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
    )
    reveals.forEach(node => revealer.observe(node))
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
    } else {
      last = performance.now()
      request()
    }
  })

  window.addEventListener('scroll', request, { passive: true })
  let resizeTimer = 0
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(measure, 120)
    request()
  })
  window.addEventListener(
    'pointermove',
    event => {
      if (reduced || event.pointerType !== 'mouse' || !fine.matches) return
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1
    },
    { passive: true },
  )

  // ---- jumping between acts: a cut through black ---------------------------
  const curtain = document.getElementById('curtain')
  function goTo(n, { focus = true } = {}) {
    const act = acts[n - 1]
    if (!act) return
    const land = () => {
      const top = act.el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top, behavior: 'instant' })
      history.replaceState(null, '', `#act-${n}`)
      if (focus) act.el.querySelector(`#act-${n}-title`)?.focus({ preventScroll: true })
      request()
    }
    if (reduced) {
      land()
      return
    }
    curtain.classList.add('is-on')
    setTimeout(() => {
      land()
      requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.remove('is-on')))
    }, 240)
  }

  function start() {
    started = true
    if (reduced) {
      const now = performance.now()
      acts.forEach(act => enter(act, now))
    }
    root.classList.add('is-rolling')
    measure()
    last = performance.now()
    request()
  }

  return { acts, start, goTo, measure, request, pointIn, ctx }
}
