// Abhishek Kumar: a portfolio in six acts.
// Builds the page from the content module, then hands it to the director.

import '@fontsource/league-gothic/latin-400.css'
import '@fontsource/newsreader/latin-400.css'
import '@fontsource/newsreader/latin-400-italic.css'
import '@fontsource/newsreader/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/base.css'
import './styles/acts.css'
import './styles/roll.css'

import { buildChrome } from './chrome.js'
import { createAtmosphere } from './lib/atmosphere.js'
import { createDirector } from './lib/director.js'
import { opening } from './acts/opening.js'
import { toolkit } from './acts/toolkit.js'
import { clock } from './acts/clock.js'
import { projects } from './acts/projects.js'
import { about } from './acts/about.js'
import { finale } from './acts/finale.js'

const root = document.documentElement
const mods = [opening, toolkit, clock, projects, about, finale]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
if (reduced) root.classList.add('reduced')

// ---- markup ---------------------------------------------------------------
document.getElementById('film').innerHTML = mods.map(mod => mod.render()).join('')

// ---- film grain: one small noise tile, tiled and shifted by CSS -----------
function grainTile(size = 160) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  if (!c) return
  const image = c.createImageData(size, size)
  let seed = 20261203
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const v = seed / 4294967296
    const tone = v > 0.5 ? 255 : 0
    image.data[i] = image.data[i + 1] = image.data[i + 2] = tone
    image.data[i + 3] = Math.abs(v - 0.5) * 2 * 46
  }
  c.putImageData(image, 0, 0)
  root.style.setProperty('--grain', `url(${canvas.toDataURL('image/png')})`)
}
grainTile()

// ---- atmosphere (WebGL), with a CSS fallback ---------------------------------
const atmosphere = createAtmosphere(document.getElementById('atmosphere'))
if (!atmosphere) root.classList.add('no-gl')

// ---- chrome, director, acts ----------------------------------------------
let director = null
const chrome = buildChrome({ onJump: n => director.goTo(n) })
director = createDirector({ mods, atmosphere, reduced, chrome })
director.acts.forEach(act => act.mod.mount?.(act, director.ctx))

// The film starts once its typefaces are in, so the wordmark is measured and
// revealed in the right face. A slow network only delays it briefly.
const faces = ['400 80px "League Gothic"', 'italic 400 20px "Newsreader"', '400 12px "IBM Plex Mono"']
const fonts = document.fonts ? Promise.all(faces.map(face => document.fonts.load(face))) : Promise.resolve()
const patience = new Promise(resolve => setTimeout(resolve, 2500))
Promise.race([fonts, patience])
  .catch(() => {})
  .then(() => {
    director.start()
    root.classList.add('is-ready')
  })
document.fonts?.ready.then(() => director.measure())
window.addEventListener('load', () => director.measure())
