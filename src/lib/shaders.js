// GLSL for the atmosphere canvas (WebGL 1, so it runs everywhere).
//
// LIGHT is this project's own work: one fullscreen pass that lights whichever
// act is on screen (and the next one while two share the viewport).
//
// The RIBBON and EMBER shaders are adapted from V2_RIBBON / F2_RIBBON and
// V2_SPARK / F2_SPARK in src/gl/shaders2.js of Gireesh Kumar Reddy's
// cinematic-portofilo repository: ported from WebGL 2 and a 3D room to WebGL 1
// and flat stage space, and regraded from red to tungsten amber with a teal tail.
//
// NOTE: these live in template literals. A stray backtick in a comment would end
// the string, so comments in the GLSL never use one.

const PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`

export const VERT_FULL = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`

export const FRAG_LIGHT = `${PRECISION}
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
// Two stages can share the viewport while one act hands over to the next.
// s0: scene id, top, height (fractions of the canvas), lit 0..1
// s1: focus x, focus y (fractions of the stage), two scene parameters
// s2: four more scene parameters
uniform vec4 uS0[2];
uniform vec4 uS1[2];
uniform vec4 uS2[2];

const vec3 AMBER = vec3(1.0, 0.60, 0.24);
const vec3 HOT = vec3(1.0, 0.85, 0.62);
const vec3 TEAL = vec3(0.06, 0.42, 0.44);
const float PI = 3.14159265;

float hash(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float a = 0.5;
  float s = 0.0;
  for(int i = 0; i < 4; i++){
    s += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return s;
}
float blob(vec2 d, float k){ return exp(-dot(d, d) * k); }

// Act I. A spot swings in from the dark and finds him; a backlight blooms.
vec3 opening(vec2 p, vec2 F, float lit){
  float t = uTime;
  float haze = fbm(p * 2.3 + vec2(t * 0.03, -t * 0.018));
  float l1 = smoothstep(0.02, 0.60, lit);
  float l2 = smoothstep(0.25, 0.95, lit);
  float breathe = 0.92 + 0.08 * sin(t * 0.6);

  vec2 O = F + vec2(0.62, -0.95);
  float miss = (1.0 - l1) * (1.0 - l1);
  vec2 G = F + vec2(-1.15 * miss, 0.10) + uPtr * vec2(0.03, 0.02);
  vec2 dir = normalize(G - O);
  vec2 v = p - O;
  float along = dot(v, dir);
  float perp = abs(v.x * dir.y - v.y * dir.x);
  float w = 0.05 + along * 0.21;
  float cone = smoothstep(w, w * 0.15, perp) * smoothstep(0.0, 0.3, along) * exp(-along * 0.85);

  vec3 c = mix(AMBER, HOT, 0.35) * cone * (0.07 + 0.16 * haze) * l1 * breathe;
  c += AMBER * blob((p - F) * vec2(1.0, 0.62), 7.5) * 0.40 * l2 * breathe;
  c += AMBER * blob((p - vec2(F.x, 1.02)) * vec2(0.7, 3.2), 3.5) * 0.14 * l2;
  c += TEAL * blob((p - (F + vec2(-0.80, 0.40))) * vec2(0.9, 1.4), 3.0) * 0.16 * l2 * (0.6 + 0.4 * haze);
  return c;
}

// Act II. A warm core behind him; the room blushes wherever the ribbon head is.
// a = (wake, burst), b = (head x, head y, ribbon life, 0)
vec3 toolkit(vec2 p, vec2 F, float lit, vec2 a, vec4 b){
  float t = uTime;
  float haze = fbm(p * 2.0 + vec2(-t * 0.02, t * 0.015));
  vec2 q = p - F;
  vec3 c = AMBER * blob(q * vec2(0.9, 0.62), 7.0) * (0.22 * a.x + 0.55 * a.y);
  // a faint ring around the core, tilted like a floor circle seen from the front
  float r = length(q * vec2(1.0, 2.6) - vec2(0.0, 0.62));
  c += AMBER * exp(-pow((r - 0.46) / 0.012, 2.0)) * 0.10 * a.x;
  vec2 h = p - b.xy;
  c += AMBER * blob(h, 16.0) * 0.16 * b.z;
  c += AMBER * exp(-pow((p.x - b.x) * 2.6, 2.0)) * exp(-pow((p.y - 0.99) * 9.0, 2.0)) * 0.16 * b.z;
  c += TEAL * (0.35 + 0.65 * haze) * smoothstep(0.35, 1.2, length(q)) * 0.05 * a.x;
  return c;
}

// Act III. The dial glows, and a beam leaves the hub along the hand.
// a = (hand angle in radians, clockwise from twelve; dial radius in stage heights)
vec3 clock(vec2 p, vec2 F, float lit, vec2 a){
  vec2 q = p - F;
  float d = length(q);
  float R = max(a.y, 0.05);
  float glow = exp(-d * d / (R * R) * 1.5) * 0.20;
  float ring = exp(-pow((d - R * 1.03) / (R * 0.06), 2.0)) * 0.09;
  float ang = atan(q.x, -q.y);
  float da = abs(mod(ang - a.x + PI, 2.0 * PI) - PI);
  float beam = exp(-da * da * 24.0) * smoothstep(R * 2.1, R * 0.15, d) * smoothstep(0.0, R * 0.12, d);
  float haze = fbm(p * 2.6 + vec2(uTime * 0.02, 0.0));
  vec3 c = AMBER * (glow + ring) * lit;
  c += mix(AMBER, HOT, 0.5) * beam * (0.20 + 0.14 * haze) * lit;
  c += TEAL * blob((p - (F + vec2(-R * 1.9, R * 0.9))) * vec2(0.9, 1.2), 2.2) * 0.14 * lit;
  return c;
}

// Act IV. Footlights: a pool on the stage floor and three soft fans rising to the screens.
vec3 projects(vec2 p, vec2 F, float asp, float lit){
  float t = uTime;
  float haze = fbm(p * 2.2 + vec2(t * 0.025, -t * 0.02));
  vec3 c = AMBER * blob((p - vec2(F.x, 1.04)) * vec2(0.66, 2.7), 3.2) * 0.44 * lit;
  for(int i = -1; i <= 1; i++){
    float fi = float(i);
    vec2 O = vec2(F.x + fi * asp * 0.30, 1.10);
    vec2 dir = normalize(vec2(F.x + fi * asp * 0.17, 0.12) - O);
    vec2 v = p - O;
    float along = dot(v, dir);
    float perp = abs(v.x * dir.y - v.y * dir.x);
    float w = 0.03 + along * 0.17;
    float fan = smoothstep(w, w * 0.1, perp) * smoothstep(0.0, 0.2, along) * exp(-along * 1.7);
    c += mix(AMBER, HOT, 0.3) * fan * (0.10 + 0.14 * haze) * lit * (0.9 + 0.1 * sin(t * 0.5 + fi));
  }
  c += AMBER * blob((p - F) * vec2(1.0, 0.7), 8.0) * 0.18 * lit;
  c += TEAL * (0.4 + 0.6 * haze) * smoothstep(0.6, 0.0, p.y) * 0.05 * lit;
  return c;
}

// Act V. Window light, large and soft, from the side his portrait is keyed from.
vec3 about(vec2 p, vec2 F, float lit){
  float haze = fbm(p * 1.8 + vec2(uTime * 0.02, uTime * 0.012));
  vec3 c = AMBER * blob((p - (F + vec2(-0.20, -0.08))) * vec2(0.9, 0.72), 4.6) * 0.32 * (0.75 + 0.25 * haze) * lit;
  c += AMBER * blob((p - vec2(F.x, 1.05)) * vec2(0.7, 2.6), 2.0) * 0.12 * lit;
  c += TEAL * blob((p - (F + vec2(0.55, 0.30))) * vec2(0.9, 1.1), 2.0) * 0.12 * lit;
  return c;
}

// Act VI. Fog drifting across a backlit band; the wordmark surfaces through it.
vec3 finale(vec2 p, vec2 F, float lit){
  float t = uTime;
  vec2 w = p * 1.5 + vec2(t * 0.035, t * 0.008);
  float n = fbm(w + fbm(w * 1.3 - vec2(t * 0.02, 0.0)) * 0.9);
  float fog = smoothstep(0.40 + 0.25 * (1.0 - lit), 0.80, n);
  float band = exp(-pow((p.y - F.y) / 0.24, 2.0));
  vec3 c = AMBER * band * (0.02 + 0.40 * fog) * lit;
  c += mix(AMBER, HOT, 0.4) * blob((p - F) * vec2(0.45, 1.5), 3.4) * 0.10 * lit;
  c += TEAL * (1.0 - band) * fog * 0.09 * lit;
  return c;
}

vec3 shade(vec4 s0, vec4 s1, vec4 s2, vec2 uv, float asp){
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 F = vec2(s1.x * asp, s1.y);
  float lit = s0.w;
  float id = s0.x;
  // The lights are sized in stage heights. On a narrow frame that would wash
  // the whole screen, so everything shrinks toward the focus instead.
  float k = mix(0.56, 1.0, smoothstep(0.5, 1.25, asp));
  vec2 ps = F + (p - F) / k;
  if(id < 1.5) return opening(ps, F, lit);
  if(id < 2.5) return toolkit(ps, F, lit, s1.zw, vec4(F + (s2.xy - F) / k, s2.zw));
  if(id < 3.5) return clock(p, F, lit, s1.zw);
  if(id < 4.5) return projects(ps, F, asp / k, lit);
  if(id < 5.5) return about(ps, F, lit);
  return finale(ps, F, lit);
}

void main(){
  vec2 px = gl_FragCoord.xy;
  float x = px.x / uRes.x;
  float yTop = 1.0 - px.y / uRes.y;
  vec3 col = vec3(0.0);
  for(int i = 0; i < 2; i++){
    vec4 s0 = uS0[i];
    if(s0.x > 0.5){
      float y = (yTop - s0.y) / s0.z;
      if(y >= 0.0 && y < 1.0){
        col = shade(s0, uS1[i], uS2[i], vec2(x, y), uRes.x / (uRes.y * s0.z));
      }
    }
  }
  col = 1.0 - exp(-col * 1.15);
  col += (hash(px + fract(uTime) * 61.0) - 0.5) / 160.0;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`

// Stage space: x runs 0..aspect, y runs 0..1 downward, inside one stage.
const TO_CLIP = `
uniform float uAsp;
uniform vec2 uSlot;   // top and height of the stage, as fractions of the canvas
vec4 toClip(vec2 p){
  return vec4(p.x / uAsp * 2.0 - 1.0, 1.0 - 2.0 * (uSlot.x + p.y * uSlot.y), 0.0, 1.0);
}
`

export const VERT_RIBBON = `
attribute vec3 aPos;      // x, y in stage space; z is depth (-1 far .. 1 near)
attribute vec2 aSide;     // x: -1..1 across the strip, y: age along the trail
${TO_CLIP}
varying float vAcross;
varying float vAge;
varying float vZ;
void main(){
  vAcross = aSide.x;
  vAge = aSide.y;
  vZ = aPos.z;
  gl_Position = toClip(aPos.xy);
}
`

export const FRAG_RIBBON = `${PRECISION}
varying float vAcross;
varying float vAge;      // 0 at the hot head, 1 at the dying tail
varying float vZ;
uniform float uIntensity;
uniform float uTime;
void main(){
  float x = abs(vAcross);
  float core = exp(-x * x * 40.0);
  float glow = exp(-x * x * 3.6);
  float bloom = exp(-x * x * 1.1);

  // A light-painting cools as it ages: white-hot head, tungsten body, and a
  // tail that sinks into teal before it goes out.
  float heat = 1.0 - vAge;
  float fade = 0.34 + 0.66 * pow(heat, 1.35);
  fade *= smoothstep(1.0, 0.93, vAge);
  vec3 body = mix(vec3(0.05, 0.30, 0.31), vec3(1.0, 0.55, 0.17), smoothstep(0.05, 0.55, heat));
  vec3 hot = mix(vec3(1.0, 0.70, 0.36), vec3(1.0, 0.93, 0.80), smoothstep(0.25, 0.0, vAge));

  float flow = 0.80 + 0.20 * sin(vAge * 46.0 + uTime * 3.4);

  vec3 col = body * (glow * 1.1 + bloom * 0.35) + hot * core * 2.0;
  float a = (glow * 0.7 + core * 1.35 + bloom * 0.22) * fade * uIntensity * flow;
  float headness = smoothstep(0.045, 0.0, vAge);
  a += core * headness * 1.6 * uIntensity;
  a += exp(-x * x * 1.6) * headness * 0.55 * uIntensity;
  // far stretches of the stroke sit back; near ones come forward
  a *= clamp(0.62 + vZ * 0.38, 0.25, 1.0);
  gl_FragColor = vec4(col * a, a);
}
`

export const VERT_EMBER = `
attribute vec3 aPos;      // x: -1..1 around the figure, y: 0..1 down the stage, z: depth 0..1
attribute vec3 aSeed;     // phase, size, speed
${TO_CLIP}
uniform float uTime;
uniform float uConverge;
uniform float uLife;
uniform float uPx;        // canvas pixels per 1/900 of the stage height
uniform vec2 uPtr;
uniform vec2 uHead;       // where the ribbon head is, in stage space
uniform vec2 uCore;       // the figure, in stage space
varying float vGlow;
varying float vBlur;
void main(){
  float ph = aSeed.x * 6.283;
  vec2 p = vec2(uCore.x + aPos.x * uAsp * 0.60, fract(aPos.y - uTime * 0.005 * aSeed.z));
  p.x += sin(uTime * aSeed.z * 0.55 + ph) * 0.030 - uPtr.x * 0.03 * (0.2 + aPos.z);
  p.y += cos(uTime * aSeed.z * 0.42 + ph * 1.7) * 0.024 - uPtr.y * 0.018 * (0.2 + aPos.z);
  // while the energy gathers, embers are drawn toward the core
  p = mix(p, uCore, uConverge * 0.5);

  float near = 0.35 + aPos.z * 1.9;
  gl_PointSize = max(1.0, (1.2 + aSeed.y * 9.0) * near * uPx);
  vBlur = clamp(near * 0.42, 0.12, 1.0);

  // a slow density wave rolls through the field, so the dust arrives in drifts
  float wave = 0.5 + 0.5 * sin(p.x * 4.2 - uTime * 0.42 + ph * 0.3);
  float boost = 0.28 + 1.55 * wave * wave * wave;
  // and the stroke sheds sparks: embers near its head flare
  float d = length(p - uHead);
  boost += 1.7 * exp(-d * d * 34.0);
  // nothing glows right at the top and bottom of the frame, where points wrap
  float edge = smoothstep(0.0, 0.08, p.y) * smoothstep(1.0, 0.9, p.y);

  vGlow = uLife * (0.22 + aSeed.y * 0.85) * clamp(near, 0.2, 1.6) * boost * edge;
  gl_Position = toClip(p);
}
`

export const FRAG_EMBER = `${PRECISION}
varying float vGlow;
varying float vBlur;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c) * 2.0;
  // out-of-focus embers are wide and soft; the ones at the focal plane are tight
  float core = exp(-r * r / max(vBlur * 0.55, 0.05));
  float halo = exp(-r * r * 2.1);
  float a = (core * 0.55 + halo * 0.22) * vGlow;
  if(a <= 0.003) discard;
  vec3 col = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.88, 0.68), core);
  gl_FragColor = vec4(col * a, a);
}
`
