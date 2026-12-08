import { common } from './common'

/* ───────────────────────────── resonance core ───────────────────────────── */

export const starVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vView;
varying vec3 vP;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vP = position;
  gl_Position = projectionMatrix * mv;
}
`

export const starFragment = /* glsl */ `
${common}
uniform float uAwaken;
uniform vec3 uGold;
uniform vec3 uGoldDeep;
uniform vec3 uGoldPale;
varying vec3 vN;
varying vec3 vView;
varying vec3 vP;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.4, 0.6, 0.7));
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, N), V), 0.0, 1.0), 24.0);
  float b = beat(uBeatPhase);
  float r = length(vP.xy);
  vec3 col = mix(uGoldDeep, uGold, ndv) * (0.7 + 0.5 * clamp(dot(N, L), 0.0, 1.0));
  col += uGoldPale * spec * 0.9;
  col += uGoldPale * exp(-r * r * 60.0) * (0.3 + b * 0.6);
  col *= 0.8 + b * (0.25 + uAwaken * 0.4) + uAwaken * 0.3;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export const haloVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const haloFragment = /* glsl */ `
${common}
uniform float uAwaken;
uniform float uResonators;
uniform vec3 uGold;
uniform vec3 uGoldPale;
uniform vec3 uViolet;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float b = beat(uBeatPhase);
  float dormant = 1.0 - smoothstep(0.0, 0.6, uResonators);
  float intensity = (0.75 + b * 0.5) * (1.0 + uAwaken * 1.8) * mix(0.45, 1.0, dormant);

  float core = exp(-r * r * 140.0);
  float glow = exp(-r * 7.0) * 0.5 + exp(-r * r * 16.0) * 0.3;
  // a four-pointed glint follows the star
  float glint = exp(-abs(p.x) * 60.0) * exp(-abs(p.y) * 3.5) + exp(-abs(p.y) * 60.0) * exp(-abs(p.x) * 3.5);
  // concentric harmonics folding inward while the spell gathers
  float rings = pow(max(0.5 + 0.5 * sin(r * 38.0 - uTime * 6.0), 0.0), 10.0) * exp(-r * 3.5) * uAwaken * dormant;

  vec3 col = uGoldPale * core * 1.4 + mix(uViolet, uGold, 0.6) * glow * 0.7 + uGold * glint * 0.3 * (0.6 + b);
  col += mix(uViolet, uGold, 0.5) * rings * 0.9;
  col *= intensity * (1.0 - smoothstep(0.7, 1.0, r));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── harmonic waves ───────────────────────────── */

export const planeVertex = /* glsl */ `
varying vec2 vP;
void main(){
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const waveFragment = /* glsl */ `
${common}
uniform float uProgress;
uniform float uAmp;
uniform float uMaxRadius;
uniform float uStrength;
uniform vec3 uColor;
uniform vec3 uColorB;
varying vec2 vP;
void main(){
  float pr = clamp(uProgress, 0.0, 1.0);
  float r = octRadius(vP);
  float R = pr * uMaxRadius;
  float width = 0.05 + pr * 0.2;
  float band = exp(-sq((r - R) / width));
  // a fainter echo ring trails behind — the harmonic
  float echo = exp(-sq((r - R * 0.82) / (width * 0.7))) * 0.4;
  float a = atan(vP.y, vP.x);
  float n = 0.7 + 0.3 * noise2(vec2(a * 6.0, uTime * 0.5 + r));
  float fade = max(sin(PI * pr), 0.0) * uAmp;
  vec3 col = mix(uColor, uColorB, smoothstep(0.0, 1.0, pr)) * (band + echo) * n * fade * uStrength;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── resonance threads ───────────────────────────── */

export const threadVertex = /* glsl */ `
${common}
uniform float uThreads;
attribute vec3 aCenter;
attribute float aT;
attribute vec4 aStem;
attribute float aLen;
attribute vec3 aColor;
varying float vT;
varying float vLen;
varying float vSeed;
varying float vR;
varying vec3 vColor;
varying float vShow;
void main(){
  float sway = sin(uTime * 0.4 + aStem.z * 9.0 + aT * 3.0) * 0.03 * uManifest * uMotion;
  vec3 p = position + vec3(0.0, 0.0, sway);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vT = aT;
  vLen = aLen;
  vSeed = aStem.z;
  vR = length(aCenter.xy);
  vColor = aColor;
  vShow = localProgress(uThreads, aStem.x, aStem.y);
}
`

export const threadFragment = /* glsl */ `
${common}
uniform vec3 uGold;
varying float vT;
varying float vLen;
varying float vSeed;
varying float vR;
varying vec3 vColor;
varying float vShow;
void main(){
  // threads dissolve into noise (and condense from it)
  float n = noise2(vec2(vT * vLen * 5.0, vSeed * 40.0)) * 0.7 + noise2(vec2(vT * vLen * 23.0, vSeed * 13.0)) * 0.3;
  float show = smoothstep(n - 0.08, n + 0.08, vShow * 1.15 - 0.05);
  if (show <= 0.001) discard;

  float res = resonanceAt(vR);
  float bead = exp(-sq((vT - fract(uTime * 0.07 + vSeed)) * vLen / 0.35)) * uManifest;
  // nearly invisible until energy passes through
  float a = 0.02 + res * 1.1 + bead * 0.35 + (1.0 - smoothstep(0.7, 1.0, vShow)) * 0.6;
  vec3 col = mix(vColor, uGold, clamp(res * 0.8 + bead * 0.4, 0.0, 1.0)) * a * show;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── particles ───────────────────────────── */

export const particleVertex = /* glsl */ `
${common}
uniform float uAwaken;
uniform float uScatter;
uniform float uOrbitPhase;
uniform float uPixelRatio;
uniform float uSize;
attribute vec4 aRand;
varying float vA;
varying vec3 vCol;

void main(){
  float r1 = aRand.x; float r2 = aRand.y; float r3 = aRand.z; float r4 = aRand.w;

  // dormant: the nucleus — tight orbits around the star
  float ao = r3 * 6.2831 + uOrbitPhase * (0.5 + r2 * 0.8) * (r4 < 0.5 ? 1.0 : -1.0);
  float ro = (0.24 + r1 * 0.5) * (1.0 - 0.25 * uAwaken);
  float zo = sin(ao * 2.0 + r4 * 6.2831) * ro * 0.3;

  // manifested: a slow field drifting through the wings
  float af = r3 * 6.2831 + uTime * 0.02 * (0.4 + r2) + (1.0 + r2 * 1.2) * 6.2831;
  float rf = 0.8 + pow(r1, 0.6) * 5.6;
  float zf = (r2 - 0.5) * 3.0 + sin(uTime * 0.27 + r4 * 6.28) * 0.25;

  // each mote spirals out along its own path — and back into the nucleus
  float e = smoothstep(r4 * 0.4, r4 * 0.4 + 0.6, uScatter);
  float ee = e * e * (3.0 - 2.0 * e);
  float ang = mix(ao, af, ee);
  float rad = mix(ro, rf, pow(ee, 0.8));
  vec3 p = vec3(cos(ang) * rad, sin(ang) * rad, mix(zo, zf, ee));

  // the resonance rings push motes outward as they pass
  p.xy *= 1.0 + resonanceAt(rad) * 0.04;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float tw = 0.55 + 0.45 * sin(uTime * (0.7 + r2 * 2.0) + r1 * 30.0);
  float lit = mix(r2 < 0.25 ? 1.0 : 0.1, 1.0, uAwaken);
  float b = beat(uBeatPhase - r1 * 0.2);
  float dormantA = (0.45 + uAwaken * 1.0 + b * 0.25) * lit * (1.0 - ee);
  float fieldA = (0.1 + 0.15 * r4) * ee * (0.4 + 0.6 * uScatter) * step(0.35, r1 * r2 + r4 * 0.5);
  float travel = sin(PI * e) * 0.3 * step(0.45, r2);
  vA = (dormantA + fieldA + travel + resonanceAt(rad) * 0.4 * ee) * tw;

  float size = mix(0.65 + r2 * 0.55, 0.5 + r2 * 1.2, ee) * (1.0 + travel * 0.4);
  gl_PointSize = uSize * size * uPixelRatio * (10.0 / -mv.z);

  vec3 gold = vec3(1.0, 0.76, 0.38);
  vec3 violet = vec3(0.66, 0.42, 1.0);
  vec3 rose = vec3(1.0, 0.5, 0.78);
  vec3 ice = vec3(0.5, 0.85, 1.0);
  vCol = r1 < 0.4 ? gold : (r1 < 0.75 ? violet : (r1 < 0.92 ? rose : ice));
}
`

export const pointFragment = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float a = exp(-d * 4.5) + exp(-d * 30.0) * 0.8;
  gl_FragColor = vec4(vCol * a * vA * 1.6, 1.0);
  #include <colorspace_fragment>
}
`
