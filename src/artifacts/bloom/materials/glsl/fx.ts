import { common } from './common'

/* ───────────────────────────── seed / core ───────────────────────────── */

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
uniform float uBloom;
uniform vec3 uCore;
uniform vec3 uOuter;
varying vec2 vUv;

void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float dormant = 1.0 - smoothstep(0.0, 0.5, uBloom);
  float breathe = 0.82 + 0.18 * sin(uTime * 1.55) * mix(0.4, 1.0, dormant);
  float intensity = breathe * (1.0 + uAwaken * 2.4) * mix(1.0, 0.3, smoothstep(0.0, 0.75, uBloom));

  float core = exp(-r * r * 160.0);
  float glow = exp(-r * 7.5) * 0.55 + exp(-r * r * 18.0) * 0.35;
  // energy folding inward while the spell gathers
  float rings = pow(max(0.5 + 0.5 * sin(r * 42.0 + uTime * 9.0), 0.0), 10.0) * exp(-r * 4.0) * uAwaken * dormant;

  vec3 col = uCore * core * 3.0 + uOuter * glow + mix(uOuter, uCore, 0.5) * rings * 0.9;
  col *= intensity * (1.0 - smoothstep(0.75, 1.0, r));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export const seedVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vView;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

export const seedFragment = /* glsl */ `
${common}
uniform float uAwaken;
uniform float uBloom;
uniform vec3 uCore;
uniform vec3 uOuter;
varying vec3 vN;
varying vec3 vView;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(-vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.0);
  float pulse = 0.85 + 0.15 * sin(uTime * 1.55);
  vec3 col = mix(uCore * 1.6, uOuter * 1.4, fres) + thinFilm(ndv, uTime * 0.1) * fres * 0.6;
  col *= pulse * (1.0 + uAwaken * 1.6) * mix(1.0, 0.6, uBloom);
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

  // dormant: tight tilted orbits around the seed
  float ao = r3 * 6.2831 + uOrbitPhase * (0.6 + r2 * 0.9);
  float ro = (0.26 + r1 * 0.62) * (1.0 - 0.3 * uAwaken);
  float zo = sin(ao + r4 * 6.2831) * ro * (0.25 + r4 * 0.6);

  // manifested: a slow, sparse field drifting around the sculpture
  float af = r3 * 6.2831 + uTime * 0.025 * (0.4 + r2) + (1.0 + r2 * 1.5) * 6.2831;
  float rf = 0.9 + pow(r1, 0.65) * 5.4;
  float zf = (r2 - 0.5) * 3.2 + sin(uTime * 0.31 + r4 * 6.28) * 0.25;

  // staggered release → each mote spirals along its own path; retracting
  // runs the same paths backwards, so the energy spirals home
  float e = smoothstep(r4 * 0.4, r4 * 0.4 + 0.6, uScatter);
  float ee = e * e * (3.0 - 2.0 * e);
  float ang = mix(ao, af, ee);
  float rad = mix(ro, rf, pow(ee, 0.8));
  vec3 p = vec3(cos(ang) * rad, sin(ang) * rad, mix(zo, zf, ee));
  p.y += sin(uTime * 0.21 + r3 * 20.0) * 0.12 * ee;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float tw = 0.55 + 0.45 * sin(uTime * (0.8 + r2 * 2.2) + r1 * 30.0);
  // only a few motes are lit while dormant; awakening ignites the rest
  float lit = mix(r2 < 0.22 ? 1.0 : 0.08, 1.0, uAwaken);
  float dormantA = (0.5 + uAwaken * 1.1) * lit * (1.0 - ee);
  float fieldA = (0.1 + 0.16 * r4) * ee * (0.4 + 0.6 * smoothstep(0.0, 1.0, uScatter)) * step(0.35, r1 * r2 + r4 * 0.5);
  float travel = sin(PI * e) * 0.32 * step(0.45, r2); // some motes flare in flight
  vA = (dormantA + fieldA + travel) * tw;

  float size = mix(0.7 + r2 * 0.6, 0.5 + r2 * 1.3, ee) * (1.0 + travel * 0.4);
  gl_PointSize = uSize * size * uPixelRatio * (10.0 / -mv.z);

  vec3 gold = vec3(1.0, 0.8, 0.5);
  vec3 mint = vec3(0.55, 1.0, 0.8);
  vec3 turq = vec3(0.4, 0.88, 1.0);
  vec3 ember = vec3(1.0, 0.45, 0.25);
  vCol = r1 < 0.3 ? gold : (r1 < 0.6 ? mint : (r1 < 0.88 ? turq : ember));
}
`

/* ───────────────────────────── energy wave ───────────────────────────── */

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
uniform float uMaxRadius;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vP;
void main(){
  float r = length(vP);
  float a = atan(vP.y, vP.x);
  float R = uProgress * uMaxRadius;
  float width = 0.05 + uProgress * 0.22;
  float band = exp(-sq((r - R) / width));
  float trail = exp(-max(R - r, 0.0) * 1.8) * step(r, R) * 0.08;
  float n = 0.65 + 0.35 * noise2(vec2(a * 5.0, uTime * 0.6 + r));
  float fade = max(sin(PI * clamp(uProgress, 0.0, 1.0)), 0.0);
  vec3 col = uColor * (band + trail) * n * fade * uStrength;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── calyx star ───────────────────────────── */

export const calyxVertex = /* glsl */ `
varying vec2 vP;
varying vec3 vView;
void main(){
  vP = position.xy;
  vec3 p = position;
  p.z = -0.2 - 0.06 * length(p.xy);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

export const calyxFragment = /* glsl */ `
${common}
uniform float uGrowth;
uniform float uBloom;
uniform float uStartAngle;
uniform vec3 uColor;
varying vec2 vP;
void main(){
  float r = length(vP);
  float a = atan(vP.y, vP.x);
  float body = smoothstep(0.25, 0.85, uBloom);
  float reach = smoothstep(0.0, 0.3, uGrowth);
  float peak = pow(max(0.5 + 0.5 * cos(8.0 * (a - uStartAngle)), 0.0), 5.0);
  float R = 0.95 * body + peak * 1.0 * reach * body;
  float d = R - r;
  if (d < 0.0 || body <= 0.0) discard;

  vec3 col = uColor * (0.18 + 0.55 * smoothstep(0.2, 1.9, r));
  col += uColor * (1.0 - smoothstep(0.0, 0.045, d)) * 1.1;
  float vein = pow(max(0.5 + 0.5 * cos(8.0 * (a - uStartAngle)), 0.0), 80.0) * smoothstep(0.5, 1.0, r);
  col += uColor * vein * 0.8;
  float growing = reach * (1.0 - uManifest);
  col += uColor * pow(max(0.5 + 0.5 * sin(r * 13.0 - uTime * 5.0), 0.0), 8.0) * growing * 0.5;
  col += uColor * 0.25 * (0.5 + 0.5 * sin(uTime * 0.8 - r * 3.0)) * uManifest * smoothstep(0.8, 1.9, r);

  float alpha = 0.78 * smoothstep(0.0, 0.03, d) + 0.2;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── seed dots ───────────────────────────── */

export const dotVertex = /* glsl */ `
${common}
uniform float uGrowth;
attribute vec4 aDot;   // position.xyz, size
attribute vec2 aDotT;  // delay, span
attribute vec3 aDotColor;
varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vFresh;
void main(){
  float p = localProgress(uGrowth, aDotT.x, aDotT.y);
  float s = p <= 0.0 ? 0.0 : easeOutBack(p) * aDot.w;
  s *= 1.0 + 0.12 * sin(uTime * 2.0 + aDot.x * 7.0) * uManifest;
  vec3 q = aDot.xyz + position * s;
  q.z += sin(uTime * 0.55 + aDot.x * 3.0) * 0.06 * uManifest * uMotion;
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vColor = aDotColor;
  vFresh = 1.0 - smoothstep(0.5, 1.0, p);
}
`

export const dotFragment = /* glsl */ `
${common}
varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vFresh;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(-vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  vec3 col = vColor * (0.7 + 0.6 * ndv) + vColor * pow(1.0 - ndv, 2.0) * 1.2;
  col *= 1.0 + vFresh * 2.5 + 0.4 * uManifest;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`
