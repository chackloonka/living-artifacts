import { common } from './common'

/* ───────────────────────────── crystalline core ───────────────────────────── */

export const iceVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vView;
varying vec3 vObj;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vObj = position;
  gl_Position = projectionMatrix * mv;
}
`

export const iceFragment = /* glsl */ `
${common}
uniform float uAwaken;
uniform vec3 uIce;
uniform vec3 uIcePale;
uniform vec3 uGold;
varying vec3 vN;
varying vec3 vView;
varying vec3 vObj;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(-vView);
  float ndv = abs(dot(N, V));
  float fres = 1.0 - ndv;
  // the cold exterior breathes on its own slow rhythm
  float cold = 0.85 + 0.15 * sin(uTime * 0.9);
  // fine internal crystalline planes
  float planes = smoothstep(0.92, 1.0, abs(sin(dot(vObj, vec3(31.0, 17.0, 5.0)))))
               + smoothstep(0.94, 1.0, abs(sin(dot(vObj, vec3(-13.0, 29.0, 7.0)))));
  vec3 col = uIcePale * pow(fres, 1.6) * 0.8 + uIce * 0.07 + uIcePale * planes * 0.08;
  col += thinFilm(ndv, uTime * 0.05) * pow(fres, 3.0) * 0.18;
  // the trapped spark warms the heart of the crystal
  col += uGold * (1.0 - fres) * 0.12 * (0.6 + uAwaken);
  col *= cold * (1.0 + uAwaken * 0.4);
  col += mix(uIcePale, uGold, 0.3) * uCoreFlash * (0.5 + planes * 0.8);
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
uniform float uFrost;
uniform vec3 uGold;
uniform vec3 uIce;
uniform vec3 uIcePale;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  // warm and cold pulse independently
  float warm = 0.75 + 0.25 * sin(uTime * 2.1 + 1.0);
  float cold = 0.8 + 0.2 * sin(uTime * 0.9);
  float still = 1.0 - smoothstep(0.0, 0.6, uFrost);

  float spark = exp(-r * r * 900.0) * 2.2 + exp(-r * r * 160.0) * 0.6;
  float coldGlow = exp(-r * 6.0) * 0.35 + exp(-sq((r - 0.22) / 0.05)) * 0.12 * still;
  vec3 col = uGold * spark * warm * (1.0 + uAwaken * 0.8);
  col += mix(uIce, uIcePale, 0.4) * coldGlow * cold * mix(0.5, 1.0, still) * (1.0 + uAwaken);
  col += mix(uIcePale, uGold, 0.35) * uCoreFlash * exp(-r * 4.0) * 0.9;
  col *= 1.0 - smoothstep(0.7, 1.0, r);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── inclusions ───────────────────────────── */

export const bubbleVertex = /* glsl */ `
${common}
uniform float uFrost;
attribute vec4 aInc;    // position, size
attribute vec2 aIncT;   // growth-path reveal, seed
varying vec3 vN;
varying vec3 vView;
varying float vShow;
varying float vR;
void main(){
  float F = uFrost * 4.4;
  float show = smoothstep(aIncT.x + 0.2, aIncT.x + 0.7, F);
  vec3 c = aInc.xyz;
  c.xy += vec2(sin(uTime * 0.4 + aIncT.y * 30.0), cos(uTime * 0.33 + aIncT.y * 20.0)) * 0.02 * uManifest * uMotion;
  vec3 p = c + position * aInc.w * easeOutBack(show) * (show > 0.0 ? 1.0 : 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vShow = show;
  vR = length(c.xy);
}
`

export const bubbleFragment = /* glsl */ `
${common}
uniform vec3 uIceEdge;
uniform vec3 uIcePale;
uniform vec3 uGold;
varying vec3 vN;
varying vec3 vView;
varying float vShow;
varying float vR;
void main(){
  if (vShow <= 0.0) discard;
  float ndv = abs(dot(normalize(vN), normalize(-vView)));
  float ring = smoothstep(0.35, 0.85, 1.0 - ndv);
  vec3 col = uIceEdge * ring * 0.75 + uIcePale * 0.05;
  col += mix(uIcePale, uGold, 0.3) * (uCoreFlash * exp(-vR * 0.6) + auroraAt(vR) * 0.3) * 0.8;
  gl_FragColor = vec4(col * vShow, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── particles ───────────────────────────── */

export const moteVertex = /* glsl */ `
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
  // stillness: frost motes suspended around the frozen star, barely drifting
  float ao = r3 * 6.2831 + uOrbitPhase * (0.15 + r2 * 0.25) * (r4 < 0.5 ? 1.0 : -1.0);
  float ro = 0.28 + r1 * 0.55;
  vec3 still = vec3(cos(ao) * ro, sin(ao) * ro, (r4 - 0.5) * 0.5);
  // equilibrium: a sparse, slow field
  float af = r3 * 6.2831 + uTime * 0.012 * (0.4 + r2);
  float rf = 0.9 + pow(r1, 0.6) * 5.6;
  vec3 field = vec3(cos(af) * rf, sin(af) * rf, (r2 - 0.5) * 3.0 + sin(uTime * 0.2 + r4 * 6.28) * 0.2);
  float e = smoothstep(r4 * 0.4, r4 * 0.4 + 0.6, uScatter);
  float ee = e * e * (3.0 - 2.0 * e);
  vec3 p = mix(still, field, ee);
  // a gentle crystalline swirl while travelling
  float sw = sin(PI * e) * 0.6;
  p.xy = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xy;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.6 + 0.4 * sin(uTime * (0.5 + r2 * 1.6) + r1 * 30.0);
  float gold = step(0.86, r1);
  vA = ((0.5 + uAwaken * 0.6) * (1.0 - ee) + (0.08 + 0.12 * r4) * ee * step(0.3, r2 + r4 * 0.4) + auroraAt(length(p.xy)) * 0.3 * ee) * tw;
  gl_PointSize = uSize * mix(0.55 + r2 * 0.5, 0.45 + r2 * 1.0, ee) * uPixelRatio * (10.0 / -mv.z);
  vCol = gold > 0.5 ? vec3(1.0, 0.78, 0.42) : mix(vec3(0.75, 0.92, 1.0), vec3(0.95, 0.97, 1.0), r3);
}
`

export const sparkleVertex = /* glsl */ `
${common}
uniform float uFrost;
uniform float uPixelRatio;
uniform float uSize;
attribute vec2 aG;      // growth-path length, seed
varying float vA;
varying vec3 vCol;
void main(){
  float F = uFrost * 4.4;
  float growing = step(0.001, uFrost) * (1.0 - smoothstep(0.92, 1.0, uFrost));
  float front = exp(-sq((aG.x - F) / 0.22)) * growing;
  // equilibrium: a few motes suspended inside the crystal, glinting
  float glint = pow(max(sin(uTime * (0.6 + aG.y) + aG.y * 40.0), 0.0), 12.0) * uManifest * step(0.7, aG.y);
  vec3 p = position;
  p.z += front * 0.15 * aG.y;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vA = front * 0.9 + glint * 0.5;
  gl_PointSize = uSize * (0.4 + aG.y * 0.8) * uPixelRatio * (10.0 / -mv.z) * step(0.003, vA);
  vCol = mix(vec3(0.8, 0.95, 1.0), vec3(1.0), aG.y);
}
`

export const pointFragment = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  // a faint four-pointed glint, like frost catching light
  float star4 = exp(-abs(c.x) * 14.0) * exp(-abs(c.y) * 2.5) + exp(-abs(c.y) * 14.0) * exp(-abs(c.x) * 2.5);
  float a = exp(-d * 6.0) + exp(-d * 30.0) * 0.8 + star4 * 0.35;
  gl_FragColor = vec4(vCol * a * vA * 1.5, 1.0);
  #include <colorspace_fragment>
}
`

/* ───────────────────────────── aurora ───────────────────────────── */

export const auroraVertex = /* glsl */ `
varying vec2 vP;
void main(){
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const auroraFragment = /* glsl */ `
${common}
varying vec2 vP;
void main(){
  float r = length(vP);
  float e = auroraAt(r);
  if (e <= 0.001) discard;
  float a = atan(vP.y, vP.x);
  // curtains: vertical folds drifting around the ring
  float curtain = 0.5 + 0.5 * fbm(vec2(a * 3.0 + uTime * 0.15, r * 0.8 - uTime * 0.2));
  vec3 teal = vec3(0.35, 0.95, 0.85);
  vec3 violet = vec3(0.55, 0.4, 1.0);
  vec3 rose = vec3(1.0, 0.55, 0.8);
  vec3 col = mix(mix(teal, violet, curtain), rose, smoothstep(0.6, 1.0, sin(a * 2.0 + r) * 0.5 + 0.5) * 0.4);
  gl_FragColor = vec4(col * e * curtain * 0.16, 1.0);
  #include <colorspace_fragment>
}
`
