import { common } from './common'

/**
 * Nocturnal wings.
 *
 * One (along, across) sheet per wing, instanced eight times. "along" runs up
 * the hinge — the edge facing the mandala's cleft, ending in the spike —
 * "across" runs out over the membrane. Folded, the membrane is rolled tightly
 * around the hinge like a sleeping bat wing; unfolding unrolls it. The
 * outline, rim, bands, tufts and veins are all drawn in the fragment shader
 * from the wing's rest-space shape, so they fold with the membrane.
 */

const shape = /* glsl */ `
const vec2 HA = vec2(3.1, 0.55);       // hinge start (wing base, cleft side)
const vec2 HK = vec2(0.873, 0.488);    // hinge direction → spike
const vec2 HN = vec2(0.488, -0.873);   // across the membrane
const vec2 PIVOT = vec2(3.0, 0.05);    // where the wing is born

const vec2 WA = vec2(3.1, 0.55);
const vec2 WT = vec2(4.8, 1.5);
const vec2 WN1 = vec2(4.05, 0.78);
const vec2 WP2 = vec2(4.47, 0.39);
const vec2 WO1 = vec2(4.05, -0.66);
const vec2 WO2 = vec2(3.62, -1.07);
const vec2 WC = vec2(3.05, -1.06);
const vec2 WB = vec2(2.95, -0.5);
`

export const wingVertex = /* glsl */ `
${common}
${shape}
uniform float uWingsA;
uniform float uWingsB;
attribute vec4 aWing;   // angle, mirror, delay, seed

varying vec2 vRest;
varying vec2 vAA;
varying vec3 vN;
varying vec3 vView;
varying float vR;
varying float vOpen;
varying float vExt;
varying float vSeed;
varying float vMirror;

float gExt;
float gBeta;
float gCurv;
float gFlutter;

vec3 wingPoint(float al, float ac){
  float alN = clamp((al + 1.0) / 3.0, 0.0, 1.0);
  float acN = clamp(ac / 1.45, 0.0, 1.0);

  // roll the membrane around the hinge; outer parts roll further
  float x = (sin(gBeta + gCurv * ac) - sin(gBeta)) / gCurv;
  float z = (cos(gBeta) - cos(gBeta + gCurv * ac)) / gCurv;

  // living flutter: a slow wave runs up the membrane
  z += sin(al * 2.1 - uTime * 1.15 + aWing.w * 4.0) * 0.06 * acN * gFlutter;

  vec2 q = HA + HK * al + HN * x;

  // extension — the spike leads, the outer edges follow
  float e = clamp(gExt * 1.35 - 0.35 * acN * (1.0 - 0.5 * alN), 0.0, 1.0);
  e = easeOutCubic(e);
  q = PIVOT + (q - PIVOT) * max(e, 0.002);
  z *= e;

  return vec3(lobeToWorld(q, aWing.x, aWing.y), z - 0.06);
}

void main(){
  float extRaw = localProgress(uWingsA, aWing.z, 0.55);
  float open = easeInOutCubic(localProgress(uWingsB, aWing.z, 0.6));
  gExt = extRaw;

  float r0 = length(lobeToWorld(vec2(3.8, 0.1), aWing.x, aWing.y));
  float res = resonanceAt(r0);
  gFlutter = uManifest * uMotion;
  gBeta = mix(1.18, 0.07, open)
        + (sin(uTime * 0.85 + aWing.w * 6.2831) * 0.07 + beat(uBeatPhase - 0.35) * 0.035) * gFlutter
        + res * 0.16;
  gCurv = max(mix(1.75, 0.2, open) / 1.45, 0.02);

  vec3 P = wingPoint(position.x, position.y);
  float eps = 0.02;
  vec3 Pa = wingPoint(position.x + eps, position.y);
  vec3 Pc = wingPoint(position.x, position.y + eps);
  vec3 n = normalize(cross(Pc - P, Pa - P) + vec3(0.0, 0.0, 1e-5)) * aWing.y;

  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  gl_Position = projectionMatrix * mv;

  vRest = HA + HK * position.x + HN * position.y;
  vAA = position.xy;
  vN = normalize(normalMatrix * n);
  vView = mv.xyz;
  vR = length(P.xy);
  vOpen = open;
  vExt = extRaw;
  vSeed = aWing.w;
  vMirror = aWing.y;
}
`

export const wingFragment = /* glsl */ `
${common}
${shape}
uniform vec3 uRim;
uniform vec3 uRimLight;
uniform vec3 uMembrane;
uniform vec3 uPink;
uniform vec3 uTurq;
uniform vec3 uTeal;
uniform vec3 uPeach;
uniform vec3 uVein;
uniform vec3 uGold;

varying vec2 vRest;
varying vec2 vAA;
varying vec3 vN;
varying vec3 vView;
varying float vR;
varying float vOpen;
varying float vExt;
varying float vSeed;
varying float vMirror;

float sdSeg(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a; vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdWing(vec2 p){
  vec2 v[8] = vec2[8](WA, WT, WN1, WP2, WO1, WO2, WC, WB);
  float d = dot(p - v[0], p - v[0]);
  float s = 1.0;
  for (int i = 0, j = 7; i < 8; j = i, i++) {
    vec2 e = v[j] - v[i];
    vec2 w = p - v[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s *= -1.0;
  }
  return s * sqrt(d);
}

void main(){
  if (vExt <= 0.0) discard;
  vec2 p = vRest;

  // ── outline ───────────────────────────────────────────────
  float ang = atan(p.y - 0.05, p.x - 3.0);
  float sc = abs(sin(ang * 21.0 + vSeed * 3.0));
  float dR = min(min(sdSeg(p, WT, WN1), sdSeg(p, WN1, WP2)), min(sdSeg(p, WP2, WO1), sdSeg(p, WO1, WO2)));
  float nearRim = 1.0 - smoothstep(0.0, 0.25, dR);
  float d = sdWing(p) + 0.035 * (1.0 - sc) * nearRim;

  // little dark claws along the base
  float legs = sdSeg(p, WC, WC + vec2(-0.07, -0.17));
  vec2 eCB = WB - WC;
  vec2 outN = vec2(-0.984, -0.176);
  for (int i = 0; i < 4; i++) {
    float f = 0.1 + 0.2 * float(i);
    vec2 a = WC + eCB * f;
    legs = min(legs, sdSeg(p, a, a + outN * (0.12 + 0.04 * sin(float(i) * 2.1 + vSeed * 5.0)) + eCB * 0.05));
  }

  float fw = max(fwidth(d), 1e-4);
  float inside = 1.0 - smoothstep(-fw, fw, d);
  float lw = max(fwidth(legs), 1e-4);
  float legMask = (1.0 - smoothstep(0.02 - lw, 0.02 + lw, legs)) * smoothstep(0.35, 0.8, vOpen);
  float alpha = max(inside, legMask);
  if (alpha < 0.02) discard;

  // pencil grain, laid along the membrane
  float grain = noise2(vec2(dot(p, vec2(0.8, 0.6)) * 95.0, dot(p, vec2(-0.6, 0.8)) * 10.0 + vSeed * 30.0));

  // ── membrane ──────────────────────────────────────────────
  float toRim = 1.0 - smoothstep(0.0, 0.8, dR);
  vec3 col = mix(uPink, uMembrane, smoothstep(0.1, 0.85, toRim));

  // ribs and fine veins fanning from the base
  vec2 fp = p - vec2(2.8, 0.1);
  float phi = atan(fp.y, fp.x);
  float rho = length(fp);
  float ribD = abs(fract(phi / 0.36 + vSeed) - 0.5) * 0.36 * rho;
  float rib = (1.0 - smoothstep(0.006, 0.022, ribD)) * smoothstep(0.55, 0.9, rho);
  col = mix(col, uMembrane * 0.5, rib * 0.55);
  float fine = smoothstep(0.86, 1.0, sin(phi * 70.0 + 2.5 * noise2(vec2(rho * 4.0, phi * 9.0))));
  col *= 1.0 - 0.14 * fine * smoothstep(0.5, 0.9, rho);

  // turquoise flame tufts at the base of the membrane
  vec2 tp = p - vec2(2.68, 0.0);
  float phT = atan(tp.y, tp.x);
  float rhT = length(tp);
  float L = 0.66 + 0.26 * noise2(vec2(phT * 5.0, vSeed * 7.0));
  float fr = 0.5 + 0.5 * cos(phT * 34.0 + 2.2 * noise2(vec2(rhT * 3.0, phT * 6.0)) + rhT * 4.5);
  float flame = 1.0 - smoothstep(L - 0.22, L, rhT + 0.2 * (1.0 - fr));
  vec3 tuft = mix(uTeal, uTurq, 0.3 + 0.7 * fr * smoothstep(0.1, L, rhT + 0.15));
  col = mix(col, tuft, flame * 0.94);

  // peach band with little white circles along the lower edge
  vec2 dirOC = normalize(WC - WO2);
  vec2 inOC = vec2(-dirOC.y, dirOC.x) * -1.0;
  float dP = sdSeg(p, WO2, WC);
  float band = 1.0 - smoothstep(0.19, 0.22, dP);
  float s = dot(p - WO2, dirOC);
  float cell = floor(s / 0.13);
  vec2 cc = WO2 + dirOC * (cell + 0.5) * 0.13 + inOC * 0.105;
  float ring = 1.0 - smoothstep(0.008, 0.017, abs(length(p - cc) - 0.042));
  vec3 bandCol = mix(uPeach, vec3(0.95, 0.92, 0.88), ring * step(0.0, s) * step(s, length(WC - WO2)));
  bandCol = mix(bandCol, uRim, 1.0 - smoothstep(0.012, 0.026, abs(dP - 0.2)));
  col = mix(col, bandCol, band);

  // scalloped burgundy rim
  float rimW = 0.11 + 0.08 * sc;
  float rim = 1.0 - smoothstep(rimW - 0.015, rimW, dR);
  vec3 rimCol = mix(uRim, uRimLight, grain * 0.7);
  col = mix(col, rimCol, rim);

  // the spike — dark and solid toward its point
  float spike = smoothstep(1.0, 1.45, vAA.x) * (1.0 - smoothstep(0.35, 0.6, vAA.y));
  col = mix(col, rimCol, spike * 0.9);

  // hinge edge, base outline
  float dH = sdSeg(p, WA, WT);
  float edge = max(1.0 - smoothstep(0.025, 0.045, dH), 1.0 - smoothstep(0.014, 0.028, min(sdSeg(p, WC, WB), sdSeg(p, WB, WA))));
  col = mix(col, uRim, edge * 0.9);

  // orange vein along the spike
  float dv = sdSeg(vAA, vec2(0.0, 0.2), vec2(1.85, 0.05));
  float vein = 1.0 - smoothstep(0.012, 0.026, dv);
  col = mix(col, uVein * (0.8 + 0.4 * grain), vein);

  col = mix(col, uRim, legMask * (1.0 - inside));
  col *= 0.86 + 0.28 * grain;

  // ── light ─────────────────────────────────────────────────
  vec3 N = normalize(vN);
  // mirrored wings are reflections, so their winding flips
  bool back = gl_FrontFacing != (vMirror < 0.0);
  if (back) N = -N;
  vec3 V = normalize(-vView);
  vec3 Ld = normalize(vec3(-0.3, 0.5, 0.8));
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float wrap = clamp(dot(N, Ld) * 0.5 + 0.5, 0.0, 1.0);
  col *= 0.42 + 0.46 * wrap;
  if (back) col = mix(col, uRim * 0.6, 0.35);

  float membrane = (1.0 - rim) * (1.0 - band) * (1.0 - flame);
  col += mix(thinFilm(ndv, uTime * 0.05 + vSeed * 2.0), uTurq, 0.4) * pow(1.0 - ndv, 2.0) * 0.08 * membrane;

  // the unfolding edge carries the spell
  float unfolding = smoothstep(0.0, 0.15, vOpen) * (1.0 - smoothstep(0.75, 1.0, vOpen));
  col += uGold * nearRim * unfolding * 0.35;

  // golden energy rides the veins on every heartbeat, and the resonance rings light the wing
  float pulse = beat(uBeatPhase - 0.3 - vAA.x * 0.3) * uManifest;
  float res = resonanceAt(vR);
  col += uGold * (vein * (0.25 + pulse * 0.9) + rim * res * 0.5 + membrane * res * 0.22 + edge * res * 0.6);

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`
