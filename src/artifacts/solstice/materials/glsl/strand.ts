import { common } from './common'

/**
 * Every fine line in Solstice — golden filaments and streams, lavender ribs,
 * violet connectors, lantern finials and the ethereal filigree — is a tube
 * that grows along its own curve. aGlow selects the look:
 *   0 = coloured glass, 1 = golden energy, 2 = filigree (drawn additively).
 * aStem.w carries the lantern / cardinal index for ignition effects.
 */
export const strandVertex = /* glsl */ `
${common}
uniform float uDrive;
attribute vec3 aCenter;
attribute float aT;
attribute vec4 aStem;
attribute float aLen;
attribute float aGlow;
attribute vec3 aColor;

varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying vec3 vCenter;
varying float vT;
varying float vTip;
varying float vLocal;
varying float vLen;
varying float vKind;
varying vec4 vStem;

void main(){
  float local = localProgress(uDrive, aStem.x, aStem.y);
  float tip = growEase(local);
  float taper = smoothstep(0.0, min(0.12 / aLen, 0.3), tip - aT);
  float alive = step(0.0001, local);

  vec3 c = aCenter;
  if (aGlow > 1.5) c.z += sin(uTime * 0.3 + aStem.z * 9.0 + aT * 2.0) * 0.05 * uManifest * uMotion;
  vec3 p = c + (position - aCenter) * taper * alive;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vColor = aColor;
  vCenter = aCenter;
  vT = aT;
  vTip = tip;
  vLocal = local;
  vLen = aLen;
  vKind = aGlow;
  vStem = aStem;
}
`

export const strandFragment = /* glsl */ `
${common}
uniform vec3 uGold;
uniform vec3 uCream;
varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying vec3 vCenter;
varying float vT;
varying float vTip;
varying float vLocal;
varying float vLen;
varying float vKind;
varying vec4 vStem;

void main(){
  if (vLocal <= 0.0 || vT > vTip + 0.002) discard;
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);

  float idx = vStem.w;
  float ign = idx >= 0.0 ? dot(uIgn, oneHot(idx)) : 0.0;
  float r = length(vCenter.xy);
  float growing = 1.0 - smoothstep(0.85, 1.0, vLocal);
  float tipD = max(vTip - vT, 0.0) * vLen;
  float tipGlow = exp(-tipD * tipD / 0.02) * growing;
  float pulse = idx >= 0.0 ? exp(-sq((r - pulseRadius(idx)) / 0.22)) : 0.0;
  float aur = auroraAt(r);

  vec3 col;
  if (vKind > 1.5) {
    // filigree: magnetic field lines, briefly visible
    float flick = smoothstep(0.3, 0.7, noise2(vec2(vT * vLen * 0.5 + vStem.z * 20.0, uTime * 0.11 + vStem.z * 7.0)));
    float vis = mix(1.0, 0.15 + 0.85 * flick, uManifest);
    col = vColor * (0.2 * vis + aur * 1.4) + uGold * tipGlow * 0.6;
  } else if (vKind > 0.5) {
    // golden energy: a filament of captured sunlight
    float beads = exp(-sq((fract(vT * 1.0 - uTime * 0.16 * (mod(idx, 2.0) < 0.5 ? 1.0 : -1.0) + vStem.z) - 0.5) * vLen / 0.12)) * uManifest;
    col = uGold * (0.5 + 0.35 * wrap + ign * 0.55) + uCream * (tipGlow * 2.6 + pulse * 2.2 + beads * 0.9);
  } else {
    vec3 base = vColor;
    col = base * (0.35 + 0.5 * wrap) + base * pow(1.0 - ndv, 2.0) * 0.4;
    col += base * ign * 0.25 + uGold * (tipGlow * 1.2 + pulse * 0.9);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`
