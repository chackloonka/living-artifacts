import { common } from './common'

/**
 * The eight inner resonators — vesica-shaped lenses filled with a lattice,
 * golden energy flowing along their axis on every heartbeat. Diagonal lenses
 * are rose with an orange lattice and a beaded tail; cardinal lenses are
 * slender, lavender, threaded on an orange axis.
 *
 * Grid: position.x = s ∈ [0, 1] (whole length incl. tail), position.y = w ∈ [-1, 1].
 */
export const lensVertex = /* glsl */ `
${common}
uniform float uResonators;
attribute vec4 aLens;    // angle, inner radius, body length, half width
attribute vec4 aLensB;   // kind (0 diagonal, 1 cardinal), delay, tail, seed

varying vec2 vL;       // (distance along body in world units, lateral in units of half width)
varying float vSl;     // 0..1 body, >1 tail
varying float vKind;
varying float vSeed;
varying float vGrow;
varying float vR;
varying float vLen;
varying vec3 vN;
varying vec3 vView;

void main(){
  float grow = localProgress(uResonators, aLensB.y, 0.6);
  float g = easeOutCubic(grow);
  float tail = aLensB.z;
  float sl = position.x * (1.0 + tail);
  float w = position.y;

  float body = pow(max(sin(PI * clamp(sl, 0.0, 1.0)), 0.0), 0.8);
  float hw = sl <= 1.0 ? aLens.w * body : aLens.w * 0.55;
  hw = max(hw, aLens.w * 0.06) * sqrt(g);

  vec2 dir = vec2(cos(aLens.x), sin(aLens.x));
  vec2 perp = vec2(-dir.y, dir.x);

  // the resonators hum with the core
  float hum = 1.0 + beat(uBeatPhase - sl * 0.4) * 0.05 * (0.4 + uManifest);
  float r = aLens.y + sl * aLens.z * g;
  vec2 xy = dir * r + perp * w * hw * hum;
  float z = 0.05 + 0.06 * (1.0 - w * w) * body * g;
  vec3 p = vec3(xy, z);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  vL = vec2(sl * aLens.z, w);
  vSl = sl;
  vKind = aLensB.x;
  vSeed = aLensB.w;
  vGrow = grow;
  vR = r;
  vLen = aLens.z;
  vN = normalize(normalMatrix * normalize(vec3(perp * w * 0.7, 1.0)));
  vView = mv.xyz;
}
`

export const lensFragment = /* glsl */ `
${common}
uniform vec3 uRose;
uniform vec3 uRoseDeep;
uniform vec3 uLavender;
uniform vec3 uLavenderDeep;
uniform vec3 uLattice;
uniform vec3 uGold;
uniform float uAwaken;

varying vec2 vL;
varying float vSl;
varying float vKind;
varying float vSeed;
varying float vGrow;
varying float vR;
varying float vLen;
varying vec3 vN;
varying vec3 vView;

void main(){
  if (vGrow <= 0.0) discard;
  float aw = abs(vL.y);
  float energy = beat(uBeatPhase - vSl * 0.45 - 0.05) * (0.35 + 0.65 * uManifest) * smoothstep(0.3, 1.0, vGrow);
  float res = resonanceAt(vR);
  vec3 col;

  if (vSl > 1.0) {
    // the tail: a fine orange axis, beaded on the diagonal lenses
    float x = (vSl - 1.0) * vLen;
    float line = 1.0 - smoothstep(0.08, 0.16, aw);
    float bead = 0.0;
    if (vKind < 0.5) {
      float k = fract(x / 0.11);
      bead = 1.0 - smoothstep(0.55, 0.8, length(vec2((k - 0.5) * 0.11, vL.y * 0.07)) / 0.035);
    } else {
      float tailLen = vLen * 0.25;
      bead = 1.0 - smoothstep(0.6, 0.9, length(vec2(x - tailLen * 0.9, vL.y * 0.04)) / 0.03);
    }
    float a = max(line * 0.85, bead);
    if (a < 0.05) discard;
    col = uLattice * (0.75 + energy * 1.4 + res * 1.2);
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
    return;
  }

  // lattice inside the vesica
  vec2 q = vec2(vL.x, vL.y * (vKind < 0.5 ? 0.2 : 0.12));
  float density = vKind < 0.5 ? 9.0 : 13.0;
  float l1 = abs(fract((q.x + q.y * 1.7) * density) - 0.5);
  float l2 = abs(fract((q.x - q.y * 1.7) * density) - 0.5);
  float lw = fwidth(q.x * density) * 1.2 + 0.1;
  float lattice = 1.0 - smoothstep(lw * 0.5, lw, min(l1, l2));

  vec3 fill = vKind < 0.5 ? uRose : uLavender;
  vec3 deep = vKind < 0.5 ? uRoseDeep : uLavenderDeep;
  vec3 lat = vKind < 0.5 ? uLattice : mix(uLavenderDeep, uLattice, 0.25);
  col = mix(fill, deep, smoothstep(0.55, 1.0, aw) * 0.8);
  col *= 0.75;
  col = mix(col, lat * 1.1, lattice);

  // outline
  float outline = smoothstep(0.82, 0.95, aw);
  col = mix(col, deep * 0.8, outline);

  // the cardinal lenses are threaded on an orange axis
  float axis = (1.0 - smoothstep(0.05, 0.12, aw)) * step(0.5, vKind);
  col = mix(col, uLattice, axis);

  vec3 N = normalize(vN);
  vec3 V = normalize(-vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  col *= 0.5 + 0.4 * ndv;
  col += thinFilm(ndv, vSeed + uTime * 0.04) * pow(1.0 - ndv, 2.0) * 0.12;

  // golden energy flows along the axis
  float core = exp(-aw * aw * 5.0);
  col += uGold * core * (energy * 0.9 + uAwaken * 0.12 + res * 0.8);
  // freshly grown resonators glow as they form
  col += uGold * (1.0 - smoothstep(0.6, 1.0, vGrow)) * core * 0.3;

  float alpha = 1.0 - smoothstep(0.95, 1.0, aw);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`
