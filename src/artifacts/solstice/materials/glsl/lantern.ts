import { common } from './common'
import { composition as C, lanternSpan } from '../../config'

const f = (n: number) => n.toFixed(4)

/**
 * Celestial lantern vessels.
 *
 * A lathe around the lantern's axis (lantern-local: x = outward), flattened
 * toward the picture plane. Two layers per lantern: the inner pink–lavender
 * membrane and the outer coral–magenta shell. Translucency comes from the
 * view angle (opaque contours, clear faces, like stained glass); the flame
 * inside lights both from within.
 *
 * Grid: position.x = s ∈ [0, 1] base → tip, position.y = θ ∈ [0, 2π].
 */
const profile = /* glsl */ `
const float U0 = ${f(C.lanternBase)};
const float U1 = ${f(C.lanternTip)};
const float HW = ${f(C.lanternWidth)};
const float DEPTH = ${f(C.lanternDepth)};
const float LSPAN = ${f(lanternSpan)};
float hwProfile(float s){ return HW * pow(max(sin(PI * pow(clamp(s, 0.0, 1.0), 1.6)), 0.0), 0.7); }
`

export const lanternVertex = /* glsl */ `
${common}
${profile}
uniform float uLanterns;
uniform float uIndex;
uniform float uDelay;
uniform float uLayer;
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vView;
varying float vS;
varying float vTh;
varying float vStage;

void main(){
  float L = localProgress(uLanterns, uDelay, LSPAN);
  float pm = localProgress(L, 0.45, 0.35);
  float po = localProgress(L, 0.6, 0.35);
  float stage = uLayer < 0.5 ? pm : po;

  float s = position.x;
  float th = position.y;
  float ign = dot(uIgn, oneHot(uIndex));

  // membranes unfold out of the calyx; the shell inflates with light
  float inflate = uLayer < 0.5 ? mix(0.1, 0.8, easeOutCubic(pm)) : mix(0.55, 1.0, easeOutBack(po));
  inflate *= 1.0 + 0.035 * sin(uTime * 0.8 + uIndex * 1.9 + uLayer * 0.7) * uManifest * uMotion + ign * 0.025;
  float reach = uLayer < 0.5 ? mix(0.35, 1.0, easeOutCubic(pm)) : mix(0.82, 1.0, easeOutCubic(po));

  float u = U0 + (U1 - U0) * s * reach;
  float hw = hwProfile(s) * inflate;
  float depth = uLayer < 0.5 ? DEPTH * 0.9 : DEPTH;
  vec3 P = vec3(u, hw * cos(th), hw * sin(th) * depth);

  float e = 0.01;
  float dh = (hwProfile(s + e) - hwProfile(s - e)) * inflate / (2.0 * e * (U1 - U0) * reach);
  vec3 n = normalize(vec3(-dh, cos(th), sin(th) / depth));

  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  gl_Position = projectionMatrix * mv;
  vLocal = P;
  vN = normalize(normalMatrix * n);
  vView = mv.xyz;
  vS = s;
  vTh = th;
  vStage = stage;
}
`

export const lanternFragment = /* glsl */ `
${common}
uniform float uIndex;
uniform float uLayer;
uniform float uStreams;
uniform vec3 uCoral;
uniform vec3 uMagenta;
uniform vec3 uPink;
uniform vec3 uLavender;
uniform vec3 uCream;
uniform vec3 uGold;
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vView;
varying float vS;
varying float vTh;
varying float vStage;

void main(){
  if (vStage <= 0.0) discard;
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  float ndv = abs(dot(N, V));
  float fres = 1.0 - ndv;
  float ign = dot(uIgn, oneHot(uIndex)) * (1.0 + 0.08 * sin(uTime * (1.1 + uIndex * 0.13) + uIndex) * uManifest);

  // fine branching veins, like the pencil texture in the shell
  vec2 vc = vec2(vS * 9.0, vTh * 2.2 + uLayer * 3.0 + uIndex * 1.7);
  float ridge = 1.0 - abs(2.0 * noise2(vc) - 1.0);
  float ridge2 = 1.0 - abs(2.0 * noise2(vc * 2.3 + 5.0) - 1.0);
  float veins = max(smoothstep(0.9, 0.98, ridge), smoothstep(0.92, 0.99, ridge2) * 0.6);

  // warm light diffusing from the nucleus
  vec2 fl = vec2(vLocal.x - 3.25, vLocal.y);
  float glow = exp(-dot(fl, fl) / 0.55);
  float lit = ign + 0.2 * smoothstep(0.85, 1.0, uStreams);

  vec3 col;
  float alpha;
  if (uLayer < 0.5) {
    // inner membrane: cream heart, pink body, lavender contours
    col = mix(uPink, uLavender, smoothstep(0.25, 0.85, fres));
    col = mix(col, uCream, glow * 0.8);
    col = mix(col, uLavender * 0.75, veins * 0.6);
    alpha = 0.08 + 0.6 * pow(fres, 1.4) + veins * 0.18;
  } else {
    // outer shell: coral on one flank, magenta on the other
    float side = smoothstep(-0.5, 0.5, cos(vTh));
    col = mix(uCoral, uMagenta, side);
    col = mix(col, uPink, (1.0 - fres) * 0.35);
    col = mix(col, uMagenta, veins * 0.6);
    // magenta pigment speckled through the glass
    float speck = smoothstep(0.62, 0.8, noise2(vc * 3.7 + 11.0)) * smoothstep(0.2, 0.6, fres + 0.2);
    col = mix(col, uMagenta, speck * 0.8);
    alpha = 0.04 + 0.85 * pow(fres, 1.8) + veins * 0.22 + speck * 0.22;
  }

  vec3 c = col * (0.55 + 0.25 * ndv);
  c += uGold * glow * lit * (uLayer < 0.5 ? 0.4 : 0.15);
  alpha += glow * lit * 0.08;

  // pulses and aurora rings brush the glass
  c += mix(uGold, uPink, 0.4) * auroraAt(vLocal.x) * 0.18;
  c += thinFilm(ndv, vS + uTime * 0.03 + uIndex) * fres * 0.08 * uManifest;

  alpha *= smoothstep(0.0, 0.3, vStage);
  alpha = clamp(alpha, 0.0, 0.9);
  gl_FragColor = vec4(c * alpha, alpha);
  #include <colorspace_fragment>
}
`

/** The golden flame-like nucleus suspended in each lantern. */
export const flameVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const flameFragment = /* glsl */ `
${common}
uniform float uIndex;
uniform float uStreams;
uniform vec3 uGold;
uniform vec3 uCream;
varying vec2 vUv;
void main(){
  float ign = dot(uIgn, oneHot(uIndex));
  float arrived = smoothstep(0.85, 1.0, uStreams);
  float energy = arrived * 0.3 + ign * 1.0;
  if (energy <= 0.001) discard;

  float x = vUv.x;   // along the lantern axis (outward)
  float t = uTime * (0.7 + 0.3 * uMotion);
  float y = vUv.y + (noise2(vec2(x * 3.0 - t * 0.9, t * 0.3 + uIndex)) - 0.5) * 0.09 * (x + 0.45) * (0.4 + 0.6 * uManifest);
  float width = 0.15 * (1.0 - smoothstep(-0.35, 0.55, x)) + 0.012;
  float body = exp(-sq(y / width)) * smoothstep(-0.45, -0.2, x) * (1.0 - smoothstep(0.35, 0.6, x));
  // three delicate golden strands curling up through the flame
  float strands = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.0;
    float cy = k * 0.09 * (1.0 - smoothstep(-0.4, 0.5, x)) + sin(x * 9.0 + k * 2.0 + t * 0.6) * 0.012;
    strands = max(strands, exp(-sq((y - cy) / 0.006)) * smoothstep(-0.5, -0.25, x) * (1.0 - smoothstep(0.45, 0.62, x)));
  }
  float core = exp(-(sq((x + 0.12) / 0.12) + sq(y / 0.05)));
  vec3 col = uGold * (body * 0.5 + strands * 0.6) + uCream * core * 1.4;
  col *= energy * (0.85 + 0.15 * sin(t * 2.3 + uIndex * 3.0));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`
