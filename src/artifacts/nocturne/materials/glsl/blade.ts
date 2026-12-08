import { common } from './common'

/**
 * Slender green stems. They grow along their curves like tendrils feeling
 * their way through a magnetic field: while growing, the tip searches; once
 * alive, every stem sways on its own clock, so the fans never move in step.
 */
export const bladeVertex = /* glsl */ `
${common}
uniform float uStems;
attribute vec3 aCenter;
attribute float aT;
attribute vec4 aStem;   // delay, span, seed, phase
attribute float aLen;
attribute float aGlow;
attribute vec3 aColor;

varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vT;
varying float vTip;
varying float vLocal;
varying float vLen;
varying float vSeed;
varying float vR;

void main(){
  float local = localProgress(uStems, aStem.x, aStem.y);
  float tip = growEase(local);
  float taper = smoothstep(0.0, min(0.3 / aLen, 0.4), tip - aT);
  float alive = step(0.0001, local);

  vec2 dir = normalize(aCenter.xy + vec2(1e-4));
  vec2 perp = vec2(-dir.y, dir.x);
  float seed = aStem.z;

  // field-seeking: the growing tip searches left and right
  float growing = 1.0 - smoothstep(0.85, 1.0, local);
  float seek = sin(uTime * (2.2 + seed * 1.4) + seed * 31.0) * 0.07 * growing * smoothstep(0.0, 0.3, tip - aT + 0.3) * aT;

  // living sway — each stem on its own frequency
  float a = uManifest * uMotion;
  float w1 = sin(uTime * (0.45 + seed * 0.5) + seed * 17.0 - aT * 2.6);
  float w2 = sin(uTime * (1.1 + seed * 0.7) + seed * 5.0 - aT * 5.3);
  float sway = (w1 * 0.06 + w2 * 0.018) * aT * aT * a;

  float res = resonanceAt(length(aCenter.xy));
  vec3 c = aCenter;
  c.xy += perp * (seek + sway) + dir * res * 0.05 * aT;
  c.z += w2 * 0.05 * aT * a;

  vec3 p = c + (position - aCenter) * taper * alive;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vColor = aColor;
  vT = aT;
  vTip = tip;
  vLocal = local;
  vLen = aLen;
  vSeed = seed;
  vR = length(aCenter.xy);
}
`

export const bladeFragment = /* glsl */ `
${common}
uniform vec3 uGold;

varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vT;
varying float vTip;
varying float vLocal;
varying float vLen;
varying float vSeed;
varying float vR;

void main(){
  if (vLocal <= 0.0 || vT > vTip + 0.002) discard;

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);

  // darker at the heart, lighter toward the tip, with pencil pressure
  vec3 base = vColor * mix(0.55, 1.15, smoothstep(0.0, 0.85, vT));
  base *= 0.82 + 0.3 * noise2(vec2(vT * vLen * 14.0, vSeed * 60.0));

  vec3 col = base * (0.28 + 0.42 * wrap);
  col += base * pow(1.0 - ndv, 2.0) * 0.4;

  // the growing tip carries the spell
  float growing = 1.0 - smoothstep(0.85, 1.0, vLocal);
  float tipD = max(vTip - vT, 0.0) * vLen;
  col += mix(uGold, vec3(0.6, 1.0, 0.7), 0.5) * exp(-tipD * tipD / 0.03) * growing * 2.2;

  // heartbeats travel outward along the stems, resonance rings brush past
  float pd = vT - fract(uBeatPhase * 0.5 - vSeed * 0.15) * 1.6 + 0.3;
  float pulse = exp(-sq(pd * vLen / 0.25)) * uManifest * 0.5;
  col += uGold * (pulse + resonanceAt(vR) * 0.45) * smoothstep(0.1, 0.5, vT);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`
