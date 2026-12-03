// Easing and interpolation helpers.
// Adapted from src/lib/ease.js in Gireesh Kumar Reddy's cinematic-portofilo
// repository (see README, "Credits").

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)

export const lerp = (a, b, t) => a + (b - a) * t

/** Normalised progress of `t` across [a, b]. */
export const span = (t, a, b) => clamp((t - a) / (b - a))

export const easeOutCubic = t => 1 - (1 - t) ** 3
export const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Strong deceleration: the workhorse for elements settling into place. */
export const easeOutExpo = t => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))

export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Frame-rate independent approach toward a target. */
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt))

/** The signed shortest way round from angle `a` to angle `b`, in degrees. */
export const arc = (a, b) => ((((b - a) % 360) + 540) % 360) - 180
