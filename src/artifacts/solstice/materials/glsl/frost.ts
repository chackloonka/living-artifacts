import { common } from './common'

/**
 * Diagonal frost formations.
 *
 * Each arm is a flat sheet laid along a diagonal (u outward, v across) and
 * gently curved into depth. Its silhouette is a signed distance field: a
 * tapering spine with seven pairs of irregular thorns. Crystallisation is a
 * front travelling along the crystal's own growth paths — up the spine, then
 * out along each thorn — so edges *extend* rather than scale. Fine dendrites
 * run ahead of the front, the translucent surface follows, and the internal
 * frost texture develops behind it.
 */

const sdf = /* glsl */ `
const int THORNS = 7;
const vec4 TH[7] = vec4[7](         // base u, length, angle (rad), base radius
  vec4(0.35, 0.50, 1.22, 0.12),
  vec4(0.85, 0.80, 0.91, 0.15),
  vec4(1.35, 1.10, 0.77, 0.17),
  vec4(1.85, 1.00, 0.66, 0.15),
  vec4(2.35, 0.85, 0.56, 0.13),
  vec4(2.80, 0.62, 0.47, 0.10),
  vec4(3.20, 0.40, 0.38, 0.07)
);
const float ARM = 3.9;

float smin(float a, float b, float k){
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

/** signed distance to the frost arm, plus the growth-path length to that point */
vec2 frostField(vec2 p, float seed){
  vec2 q = vec2(p.x, abs(p.y));
  // tapering spine
  float uc = clamp(q.x, 0.0, ARM);
  float w = 0.5 * pow(max(1.0 - uc / ARM, 0.0), 0.9);
  float d = length(vec2(q.x - uc, q.y)) - w;
  float g = max(q.x, 0.0);
  float best = d;
  for (int k = 0; k < THORNS; k++) {
    vec4 t = TH[k];
    // each side of each arm is slightly different
    float L = t.y * (0.9 + 0.2 * hash11(float(k) * 7.0 + seed * 13.0 + step(0.0, p.y)));
    vec2 dir = vec2(cos(t.z), sin(t.z));
    vec2 b = vec2(t.x, 0.0);
    float h = clamp(dot(q - b, dir) / L, 0.0, 1.0);
    float dk = length(q - b - dir * L * h) - t.w * pow(1.0 - h, 1.25);
    if (dk < best) { best = dk; g = t.x + h * L * 1.1; }
    d = smin(d, dk, 0.07);
  }
  // irregular, hand-drawn edges
  d += (noise2(p * 7.0 + seed * 10.0) - 0.5) * 0.05;
  return vec2(d, g);
}
`

export const frostVertex = /* glsl */ `
${common}
uniform float uFrost;
attribute vec4 aArm;   // angle, depth sign, seed, unused
varying vec2 vP;
varying vec3 vN;
varying vec3 vView;
varying float vSeed;
varying float vR;

void main(){
  vec2 p = position.xy;
  float grow = smoothstep(0.0, 0.8, uFrost);
  // curved into depth; a soft ridge along the spine
  float z = aArm.y * 0.38 * sq(max(p.x, 0.0) / 3.9) + 0.07 * (1.0 - min(abs(p.y) / 0.6, 1.0));
  z *= grow;
  // equilibrium: a very slow, glassy undulation
  z += sin(uTime * 0.35 + p.x * 1.3 + aArm.z * 6.0) * 0.025 * uManifest * uMotion * p.x / 3.9;

  vec2 e1 = vec2(cos(aArm.x), sin(aArm.x));
  vec2 e2 = vec2(-e1.y, e1.x);
  vec3 P = vec3(e1 * p.x + e2 * p.y, z - 0.05);

  float dzdu = aArm.y * 0.76 * max(p.x, 0.0) / 15.21 * grow;
  float dzdv = -0.07 * sign(p.y) / 0.6 * step(abs(p.y), 0.6) * grow;
  vec3 nLocal = normalize(vec3(-dzdu, -dzdv, 1.0));
  vec3 n = vec3(e1 * nLocal.x + e2 * nLocal.y, nLocal.z);

  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  gl_Position = projectionMatrix * mv;
  vP = p;
  vN = normalize(normalMatrix * n);
  vView = mv.xyz;
  vSeed = aArm.z;
  vR = length(P.xy);
}
`

export const frostFragment = /* glsl */ `
${common}
${sdf}
uniform float uFrost;
uniform vec3 uIce;
uniform vec3 uIcePale;
uniform vec3 uIceDeep;
uniform vec3 uIceEdge;
uniform vec3 uOpal;
uniform vec3 uGold;
varying vec2 vP;
varying vec3 vN;
varying vec3 vView;
varying float vSeed;
varying float vR;

/** fine hexagonal ice dendrites — lines at 0° and ±60° to the spine */
float dendrites(vec2 p, float freq){
  float l = 0.0;
  for (int i = 0; i < 3; i++) {
    float a = float(i) * 1.0472;
    vec2 n = vec2(-sin(a), cos(a));
    float x = dot(p, n) * freq;
    float line = 1.0 - smoothstep(0.0, 0.07 + fwidth(x) * 1.2, abs(fract(x) - 0.5));
    // broken into short crystalline segments
    float along = dot(p, vec2(cos(a), sin(a)));
    line *= step(0.45, noise2(vec2(along * 4.0, floor(x) * 1.7 + vSeed * 9.0)));
    l = max(l, line);
  }
  return l;
}

void main(){
  vec2 f = frostField(vP, vSeed);
  float d = f.x;
  float g = f.y;
  float F = uFrost * 4.4;

  float fw = max(fwidth(d), 1e-4);
  float inside = 1.0 - smoothstep(-fw, fw, d);
  if (inside <= 0.0) discard;

  float ahead = 1.0 - smoothstep(F - 0.05, F + 0.55, g);    // fine patterns run ahead
  float surface = 1.0 - smoothstep(F - 0.7, F - 0.05, g);   // the surface follows
  float matured = 1.0 - smoothstep(F - 1.6, F - 0.6, g);    // texture develops behind
  if (ahead <= 0.0) discard;

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);

  // blotchy cyan pigment on pale ice, like the drawing
  float blot = fbm(vP * 2.6 + vSeed * 5.0);
  float speck = fbm(vP * 9.0 - vSeed * 3.0);
  vec3 col = mix(uIce, uIceDeep, smoothstep(0.4, 0.75, blot) * 0.85);
  col = mix(col, uIcePale, smoothstep(0.6, 0.85, speck) * 0.5);
  col = mix(col, uIceDeep * 1.2, smoothstep(0.55, 0.8, fbm(vP * 5.0 + 2.0)) * 0.6 * matured);

  float den = dendrites(vP, 7.0);
  float denFine = dendrites(vP * 1.9 + 3.1, 9.0);
  float lines = max(den, denFine * 0.6);

  // soft edge illumination and a steel-blue contour
  float edge = exp(-abs(d) * 38.0);
  float rim = pow(1.0 - ndv, 2.5);

  vec3 c = col * (0.38 + 0.3 * surface);
  c += uOpal * lines * (0.08 + 0.3 * (1.0 - surface)) * ahead;
  c += uIceEdge * edge * 0.45;
  c += uIcePale * rim * 0.25 * surface;

  // controlled iridescence; in equilibrium a slow reflection travels outward
  float sweep = exp(-sq(vP.x - fract(uTime * 0.045 + vSeed) * 5.5 + 0.5) * 1.6) * uManifest;
  c += thinFilm(ndv, vP.x * 0.25 + uTime * 0.02 + vSeed) * (0.05 + sweep * 0.22) * surface;

  // the crystal lights up from within when a lantern's pulse arrives
  float glowIn = uCoreFlash * exp(-vR * 0.55) + auroraAt(vR) * 0.35;
  c += mix(uIcePale, uGold, 0.25) * glowIn * (0.4 + lines * 0.9) * surface;

  // crystallisation front sparkles
  float front = exp(-sq((g - F) / 0.18)) * step(0.001, uFrost) * (1.0 - smoothstep(0.9, 1.0, uFrost));
  c += uOpal * front * 0.9;

  float alpha = inside * (surface * (0.42 + 0.25 * matured) + lines * ahead * 0.55 + edge * 0.6 * surface + front * 0.4);
  alpha = clamp(alpha, 0.0, 0.95);
  gl_FragColor = vec4(c * alpha, alpha);
  #include <colorspace_fragment>
}
`
