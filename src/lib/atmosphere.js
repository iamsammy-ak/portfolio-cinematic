// The atmosphere: one fixed WebGL canvas behind the page that lights whichever
// act is on screen. Typography, cards and the figure stay in the DOM above it.
//
// It draws at a reduced resolution on purpose. Light, haze and fog are soft, so
// they survive upscaling, and the fill cost on a phone stays small. If frames
// run slow the resolution steps down again.

import { VERT_FULL, FRAG_LIGHT, VERT_RIBBON, FRAG_RIBBON, VERT_EMBER, FRAG_EMBER } from './shaders.js'
import { Ribbon, Embers } from './ribbon.js'

const MAX_DPR = 1.5
const BUDGETS = [460_000, 300_000, 190_000, 120_000]

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Shader failed to compile: ${log}`)
  }
  return shader
}

function program(gl, vert, frag, attribs) {
  const prog = gl.createProgram()
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vert))
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, frag))
  attribs.forEach((name, i) => gl.bindAttribLocation(prog, i, name))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`Program failed to link: ${gl.getProgramInfoLog(prog)}`)
  const uniforms = {}
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(prog, i).name.replace(/\[0\]$/, '')
    uniforms[name] = gl.getUniformLocation(prog, name)
  }
  return { prog, u: uniforms }
}

/**
 * @returns {null | { render(time, pointer, slots): void, resize(): void, slower(): boolean }}
 * null when WebGL is unavailable; the page then lights itself with CSS.
 */
export function createAtmosphere(canvas) {
  const options = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }
  let gl = null
  try {
    gl = canvas.getContext('webgl', options) || canvas.getContext('experimental-webgl', options)
  } catch {
    gl = null
  }
  if (!gl) return null

  let light, ribbonProg, emberProg, quad, ribbon, embers
  function build() {
    light = program(gl, VERT_FULL, FRAG_LIGHT, ['aPos'])
    ribbonProg = program(gl, VERT_RIBBON, FRAG_RIBBON, ['aPos', 'aSide'])
    emberProg = program(gl, VERT_EMBER, FRAG_EMBER, ['aPos', 'aSeed'])
    quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    ribbon = new Ribbon(gl)
    embers = new Embers(gl, 260)
    gl.disable(gl.DEPTH_TEST)
  }
  try {
    build()
  } catch (error) {
    console.warn(error.message)
    return null
  }

  let level = 0
  let cssW = 0
  let cssH = 0
  let lost = false
  const s0 = new Float32Array(8)
  const s1 = new Float32Array(8)
  const s2 = new Float32Array(8)

  function resize() {
    cssW = canvas.clientWidth || window.innerWidth
    cssH = canvas.clientHeight || window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    const scale = Math.min(dpr, Math.sqrt(BUDGETS[level] / Math.max(1, cssW * cssH)))
    const w = Math.max(2, Math.round(cssW * scale))
    const h = Math.max(2, Math.round(cssH * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  /** Step the resolution down one level. Returns false when already at the floor. */
  function slower() {
    if (level >= BUDGETS.length - 1) return false
    level += 1
    resize()
    return true
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    document.documentElement.classList.add('no-gl')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      build()
      lost = false
      document.documentElement.classList.remove('no-gl')
    } catch {
      lost = true
    }
  })

  /**
   * @param {number} time     seconds
   * @param {{x:number,y:number}} pointer  -1..1
   * @param {Array} slots     up to two stages on screen:
   *   { scene, top, height, lit, focus:[x,y], a:[2], b:[4], asp, ribbon?, embers? }
   *   top and height are fractions of the viewport height.
   */
  function render(time, pointer, slots) {
    if (lost) return
    const W = canvas.width
    const H = canvas.height
    gl.viewport(0, 0, W, H)
    gl.disable(gl.BLEND)
    gl.disable(gl.SCISSOR_TEST)

    s0.fill(0)
    s1.fill(0)
    s2.fill(0)
    slots.slice(0, 2).forEach((slot, i) => {
      s0.set([slot.scene, slot.top, slot.height, slot.lit], i * 4)
      s1.set([slot.focus[0], slot.focus[1], slot.a?.[0] || 0, slot.a?.[1] || 0], i * 4)
      s2.set([slot.b?.[0] || 0, slot.b?.[1] || 0, slot.b?.[2] || 0, slot.b?.[3] || 0], i * 4)
    })

    gl.useProgram(light.prog)
    gl.uniform2f(light.u.uRes, W, H)
    gl.uniform1f(light.u.uTime, time)
    gl.uniform2f(light.u.uPtr, pointer.x, pointer.y)
    gl.uniform4fv(light.u.uS0, s0)
    gl.uniform4fv(light.u.uS1, s1)
    gl.uniform4fv(light.u.uS2, s2)
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.disableVertexAttribArray(1)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // Light added on top of the room: embers, then the ribbon. Each is clipped to
    // its own stage so it cannot spill into the neighbouring act.
    for (const slot of slots.slice(0, 2)) {
      if (!slot.embers && !slot.ribbon) continue
      const y0 = Math.round((1 - slot.top - slot.height) * H)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, Math.max(0, y0), W, Math.max(0, Math.min(H, Math.round(slot.height * H))))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      const core = [slot.focus[0] * slot.asp, slot.focus[1]]
      const head = slot.ribbon ? slot.ribbon.head : [-9, -9]

      if (slot.embers && slot.embers.life > 0.002) {
        gl.useProgram(emberProg.prog)
        gl.uniform1f(emberProg.u.uAsp, slot.asp)
        gl.uniform2f(emberProg.u.uSlot, slot.top, slot.height)
        gl.uniform1f(emberProg.u.uTime, time)
        gl.uniform1f(emberProg.u.uConverge, slot.embers.converge || 0)
        gl.uniform1f(emberProg.u.uLife, slot.embers.life)
        gl.uniform1f(emberProg.u.uPx, (slot.height * H) / 900)
        gl.uniform2f(emberProg.u.uPtr, pointer.x, pointer.y)
        gl.uniform2f(emberProg.u.uHead, head[0], head[1])
        gl.uniform2f(emberProg.u.uCore, core[0], core[1])
        embers.draw(0, 1, slot.embers.count || embers.count)
      }
      if (slot.ribbon && slot.ribbon.intensity > 0.002) {
        gl.useProgram(ribbonProg.prog)
        gl.uniform1f(ribbonProg.u.uAsp, slot.asp)
        gl.uniform2f(ribbonProg.u.uSlot, slot.top, slot.height)
        gl.uniform1f(ribbonProg.u.uTime, time)
        gl.uniform1f(ribbonProg.u.uIntensity, slot.ribbon.intensity)
        ribbon.draw(0, 1)
      }
    }
    gl.disable(gl.SCISSOR_TEST)
    gl.disable(gl.BLEND)
  }

  /** Rebuilds the ribbon trail for this frame and returns where its head is (stage space). */
  function paintRibbon(t, width, draw, entry, core, asp) {
    ribbon.update(t, width, draw, entry, core, asp)
    return ribbon.headPos
  }

  resize()
  return { render, resize, slower, paintRibbon }
}
