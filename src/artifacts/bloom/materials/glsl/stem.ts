import { common } from './common'

export const stemVertex = /* glsl */ `
${common}
uniform float uDrive;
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
varying float vGlow;
varying vec4 vStem;

void main(){
  float local = localProgress(uDrive, aStem.x, aStem.y);
  float tip = growEase(local);

  // The tube is rebuilt around its own centre line: vertices behind the tip
  // keep their radius, the last few centimetres taper to a point, and
  // everything beyond the tip collapses onto the curve.
  float taper = smoothstep(0.0, min(0.24 / aLen, 0.35), tip - aT);
  float alive = step(0.0001, local);

  float ph = pulsePos(aStem.w);
  float swell = exp(-sq((aT - ph) * aLen / 0.3)) * uManifest;

  vec3 offset = (position - aCenter) * taper * alive * (1.0 + swell * 0.35);
  vec3 p = aCenter + stemSway(aT, aStem.z) + offset;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  vN = normalize(normalMatrix * normal);
  vView = mv.xyz;
  vColor = aColor;
  vT = aT;
  vTip = tip;
  vLocal = local;
  vLen = aLen;
  vGlow = aGlow;
  vStem = aStem;
}
`

export const stemFragment = /* glsl */ `
${common}
uniform vec3 uEnergy;

varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vT;
varying float vTip;
varying float vLocal;
varying float vLen;
varying float vGlow;
varying vec4 vStem;

void main(){
  if (vLocal <= 0.0 || vT > vTip + 0.002) discard;

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, N), V), 0.0, 1.0), 28.0) * 0.4;
  float fres = pow(1.0 - ndv, 2.2);

  // hand-drawn pressure variation along the stroke
  vec3 base = vColor * (0.86 + 0.28 * noise2(vec2(vT * vLen * 9.0, vStem.z * 50.0)));

  vec3 col = base * (0.22 + 0.5 * wrap) + base * vGlow * 0.3;
  col += thinFilm(ndv, uTime * 0.04 + vStem.z * 3.0) * fres * 0.22;
  col += base * fres * 0.55;
  col += vec3(spec) * 0.6;

  // the growing tip carries the spell's energy
  float growing = 1.0 - smoothstep(0.88, 1.0, vLocal);
  float tipD = max(vTip - vT, 0.0) * vLen;
  float tipGlow = exp(-tipD * tipD / 0.035) * growing;
  float flow = pow(max(0.5 + 0.5 * sin(tipD * 9.0 - uTime * 7.0), 0.0), 6.0) * exp(-tipD * 0.9) * growing;

  // once manifested, slow pulses travel from the heart outward
  float pd = (vT - pulsePos(vStem.w)) * vLen;
  float pulse = exp(-pd * pd / 0.12) * uManifest;

  vec3 energy = mix(uEnergy, base * 2.2 + 0.15, 0.4);
  col += energy * (tipGlow * 3.4 + flow * 0.55 + pulse * 1.3);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export const sparkleVertex = /* glsl */ `
${common}
uniform float uDrive;
uniform float uPixelRatio;
uniform float uSize;
uniform vec3 uEnergy;
uniform vec3 uEnergyWarm;
attribute float aT;
attribute vec4 aStem;
attribute float aLen;
attribute vec2 aRand;
varying float vA;
varying vec3 vCol;

void main(){
  float local = localProgress(uDrive, aStem.x, aStem.y);
  float tip = growEase(local);
  float visible = step(aT, tip) * step(0.0001, local);
  float growing = 1.0 - smoothstep(0.88, 1.0, local);
  float tipD = (tip - aT) * aLen;
  float fresh = exp(-tipD * tipD / 0.3) * growing;
  float pd = (aT - pulsePos(aStem.w)) * aLen;
  float pulse = exp(-pd * pd / 0.25) * uManifest;
  float tw = pow(max(0.5 + 0.5 * sin(uTime * (1.5 + aRand.x * 3.0) + aRand.y * 40.0), 0.0), 6.0);

  vA = visible * (fresh * 1.1 + pulse * 0.55 + tw * 0.06 * uManifest);

  vec3 p = position + stemSway(aT, aStem.z);
  p.z += fresh * 0.12 * aRand.x;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.45 + aRand.x) * uPixelRatio * (10.0 / -mv.z) * step(0.003, vA);
  vCol = mix(uEnergy, uEnergyWarm, aRand.y * 0.8);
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
