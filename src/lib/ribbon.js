// The travelling ribbon of light in act two: a light-painting stroke.
//
// Adapted from src/scene2/ribbon.js (and the Sparks class in
// src/scene2/particles.js) in Gireesh Kumar Reddy's cinematic-portofilo
// repository. The idea is his: a parametric HEAD travels the room on an orbit
// with slower, incommensurate drifts layered on, and the strip is rebuilt every
// frame from where the head has been over the last few seconds, so the stroke
// closes loops and crosses itself and never visibly repeats.
//
// What changed here: the path lives in flat stage space (x: 0..aspect, y: 0..1
// down) around the figure instead of a 3D room, depth is kept only as a value
// that thins and dims the far side of the orbit, and the buffers are WebGL 1.

const SEGMENTS = 220
// Long enough that the history spans most of a lap, which is what lets the line
// close loops. A short trail reads as a comet, not a light-painting.
const TRAIL_SECONDS = 7.5

export class Ribbon {
  constructor(gl) {
    this.gl = gl
    this.count = SEGMENTS
    this.verts = new Float32Array(SEGMENTS * 2 * 3)
    this.headPos = [0, 0, 0]

    this.posBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW)

    // x: -1..1 across the strip, y: age along the trail (0 = the hot head)
    const side = new Float32Array(SEGMENTS * 2 * 2)
    for (let i = 0; i < SEGMENTS; i++) {
      const age = i / (SEGMENTS - 1)
      side[i * 4 + 0] = -1
      side[i * 4 + 1] = age
      side[i * 4 + 2] = 1
      side[i * 4 + 3] = age
    }
    this.sideBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sideBuf)
    gl.bufferData(gl.ARRAY_BUFFER, side, gl.STATIC_DRAW)
  }

  /** Where the light is at scene-time t. `core` is the figure, `asp` the stage aspect. */
  head(t, core, asp) {
    const th = t * 0.72
    // base orbit around the figure, wide enough to pass behind the cards. On a
    // narrow frame the orbit takes more of the width, or he would hide all of it.
    const narrow = Math.min(1, Math.max(0, (1.3 - asp) / 0.8))
    const rx = asp * (0.25 + 0.19 * narrow + (0.11 - 0.03 * narrow) * Math.sin(t * 0.21 + 1.2))
    let x = core[0] + Math.cos(th) * rx
    // ranges low as often as it rides at shoulder height
    let y = core[1] + 0.16 - 0.15 * narrow + 0.20 * Math.sin(t * 0.131 + 0.9) + 0.055 * Math.sin(th * 2.0 + 0.5)
    let z = Math.sin(th)
    // slow large drifts: these turn a tidy ellipse into a stroke that dives to a
    // corner, climbs and re-loops
    x += asp * 0.13 * Math.sin(t * 0.093 + 2.0)
    y += 0.085 * Math.sin(t * 0.117 + 0.7)
    z += 0.3 * Math.sin(t * 0.071 + 3.1)
    return [x, y, z]
  }

  /**
   * Rebuild the trail for this frame.
   * @param {number} t      scene seconds
   * @param {number} width  half-width of the stroke, in stage heights
   * @param {number} draw   0..1, how much trail exists yet (the line draws itself)
   * @param {number} entry  0..1, early on the head is blended in from off frame left
   */
  update(t, width, draw, entry, core, asp) {
    const v = this.verts
    const length = TRAIL_SECONDS * Math.max(draw, 0.001)
    for (let i = 0; i < SEGMENTS; i++) {
      const age = i / (SEGMENTS - 1)
      const ts = t - age * length
      let p = this.head(ts, core, asp)
      if (entry < 1) {
        const k = 1 - entry
        p = [p[0] * (1 - k) + -0.35 * k, p[1] * (1 - k) + 0.86 * k, p[2] * (1 - k) + 0.4 * k]
      }
      const q = this.head(ts - 0.05, core, asp)
      let tx = p[0] - q[0]
      let ty = p[1] - q[1]
      const len = Math.hypot(tx, ty) || 1
      tx /= len
      ty /= len

      // broad at the head, thinning as it cools, with a slow ripple along it;
      // the near side of the orbit is drawn wider than the far side
      const taper = (1.15 - age * 0.55) * (0.85 + 0.15 * Math.sin(ts * 3.1))
      const w = width * taper * (0.78 + 0.3 * p[2])
        * Math.min(1, (1 - age) * 14) // no blunt tail end
        * Math.min(1, age * 60 + 0.25) // fine right at the head
      const nx = -ty * w
      const ny = tx * w

      v[i * 6 + 0] = p[0] + nx
      v[i * 6 + 1] = p[1] + ny
      v[i * 6 + 2] = p[2]
      v[i * 6 + 3] = p[0] - nx
      v[i * 6 + 4] = p[1] - ny
      v[i * 6 + 5] = p[2]
      if (i === 0) this.headPos = p
    }
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, v)
  }

  draw(aPos, aSide) {
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sideBuf)
    gl.enableVertexAttribArray(aSide)
    gl.vertexAttribPointer(aSide, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, SEGMENTS * 2)
  }
}

/**
 * Embers. All motion happens in the vertex shader from a per-point seed, so the
 * CPU never touches them after upload: one draw call and no per-frame work.
 */
export class Embers {
  constructor(gl, count = 260) {
    this.gl = gl
    this.count = count
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count * 3)
    let s = 12345
    const rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296
      return s / 4294967296
    }
    for (let i = 0; i < count; i++) {
      // gathered toward the figure rather than spread evenly, so the room has a
      // centre of gravity instead of an even fog
      const side = rnd() < 0.5 ? -1 : 1
      pos[i * 3] = side * Math.pow(rnd(), 0.75)
      pos[i * 3 + 1] = rnd()
      pos[i * 3 + 2] = Math.pow(rnd(), 1.6)
      seed[i * 3] = rnd()
      seed[i * 3 + 1] = Math.pow(rnd(), 2.4) // mostly small, a few large
      seed[i * 3 + 2] = 0.5 + rnd()
    }
    this.posBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW)
    this.seedBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.seedBuf)
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW)
  }

  draw(aPos, aSeed, n = this.count) {
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.seedBuf)
    gl.enableVertexAttribArray(aSeed)
    gl.vertexAttribPointer(aSeed, 3, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, Math.min(n, this.count))
  }
}
