import { common } from './common'

/**
 * Central-flower petals. The (s, w) grid is bent into a petal entirely on
 * the GPU: closed petals stand upright and curl over the heart like a bud,
 * open petals relax into a shallow, slightly flaring bowl.
 */
export const petalVertex = /* glsl */ `
${common}
uniform float uBloom;
attribute vec4 aPetal;       // rotation, layer, delay, seed
attribute vec4 aPetalShape;  // length, width, z, offset

varying vec2 vSW;
varying vec3 vN;
varying vec3 vView;
varying float vLayer;
varying float vOpen;
varying float vR;
varying float vSeed;

float halfWidth(float s, float layer, float W){
  s = clamp(s, 0.0, 1.0);
  if (layer < 0.5) return W * pow(max(sin(PI * pow(s, 0.8)), 0.0), 0.8);
  return W * pow(s, 0.42) * sqrt(max(1.0 - pow(s, 3.2), 0.0));
}

vec3 petalPoint(float s, float w, float L, float W, float layer, float open, float sway){
  float hw = halfWidth(s, layer, W);
  float th0 = mix(1.45, layer < 0.5 ? 0.14 : 0.34, open) + sway;
  float kap = mix(0.75, -0.45, open) / max(L, 0.04);
  float sig = clamp(s, 0.0, 1.0) * L;
  float th = th0 + kap * sig;
  float y; float z;
  if (abs(kap) < 1e-3){ y = sig * cos(th0); z = sig * sin(th0); }
  else { y = (sin(th) - sin(th0)) / kap; z = (cos(th0) - cos(th)) / kap; }
  vec2 nrm = vec2(-sin(th), cos(th));
  float cup = mix(0.9, layer < 0.5 ? 0.25 : 0.42, open);
  float x = w * hw * mix(0.62, 1.0, open);
  float c = cup * w * w * hw;
  return vec3(x, y + nrm.x * c, z + nrm.y * c);
}

void main(){
  float s = position.x;
  float w = position.y;
  float layer = aPetal.y;

  float p = localProgress(uBloom, aPetal.z, 0.55);
  float size = easeOutCubic(smoothstep(0.0, 0.42, p));
  float o = smoothstep(0.16, 1.0, p);
  float open = easeOutCubic(o) + 0.06 * sin(PI * o);

  float life = uManifest * uMotion;
  float sway = (sin(uTime * 0.9 + aPetal.w * 6.283) * 0.04 + sin(uTime * 0.37 + aPetal.w * 17.0) * 0.03) * life;

  float L = aPetalShape.x * max(size, 0.001);
  float W = aPetalShape.y * max(size, 0.001);

  vec3 q  = petalPoint(s, w, L, W, layer, open, sway);
  float e = 0.012;
  vec3 qs = petalPoint(s + e, w, L, W, layer, open, sway) - petalPoint(s - e, w, L, W, layer, open, sway);
  vec3 qw = petalPoint(s, w + e, L, W, layer, open, sway) - petalPoint(s, w - e, L, W, layer, open, sway);
  vec3 n = normalize(cross(qw, qs) + vec3(0.0, 0.0, 1e-5));

  q.y += aPetalShape.w * size;
  float c = cos(aPetal.x); float sn = sin(aPetal.x);
  mat2 R = mat2(c, sn, -sn, c);
  q.xy = R * q.xy;
  n.xy = R * n.xy;
  q.z += aPetalShape.z;

  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normalize(normalMatrix * n);
  vView = mv.xyz;
  vSW = vec2(s, w);
  vLayer = layer;
  vOpen = open * step(0.0001, p);
  vR = length(q.xy);
  vSeed = aPetal.w;
}
`

export const petalFragment = /* glsl */ `
${common}
uniform float uAwaken;
uniform float uBloom;
uniform vec3 uFront;
uniform vec3 uBack;
uniform vec3 uOutline;
uniform vec3 uEye;
uniform vec3 uEyeRim;
uniform vec3 uCore;

varying vec2 vSW;
varying vec3 vN;
varying vec3 vView;
varying float vLayer;
varying float vOpen;
varying float vR;
varying float vSeed;

void main(){
  float s = vSW.x;
  float w = vSW.y;
  bool front = vLayer > 0.5;

  vec3 body = front ? uFront : uBack;
  vec3 col = mix(body * 0.42, body, smoothstep(0.0, 0.65, s));
  // coloured-pencil strokes running along the petal
  col *= 0.9 + 0.12 * noise2(vec2(w * 9.0 + vSeed * 20.0, s * 2.5));

  float edge = max(smoothstep(0.8, 0.97, abs(w)), smoothstep(0.92, 0.995, s));
  col = mix(col, uOutline, edge * 0.85);

  float glowMask = 0.0;
  if (front){
    // navy teardrop "eye", pointed toward the heart
    float es = (s - 0.57) / 0.23;
    float ew = w / (0.42 * smoothstep(0.3, 0.64, s) + 1e-3);
    float e = es * es + ew * ew;
    float eye = 1.0 - smoothstep(0.82, 1.0, e);
    float rim = smoothstep(0.7, 0.92, e) * (1.0 - smoothstep(1.05, 1.5, e)) * smoothstep(0.26, 0.4, s);
    col = mix(col, uEyeRim, rim * 0.9);
    col = mix(col, uEye, eye);
    float hl = exp(-((s - 0.66) * (s - 0.66) / 0.003 + (w - 0.12) * (w - 0.12) / 0.006));
    col += vec3(0.5, 0.7, 1.0) * hl * 0.35;
    glowMask = rim;
  } else {
    float vein = exp(-w * w / 0.004) * smoothstep(0.08, 0.3, s) * (1.0 - smoothstep(0.7, 0.95, s));
    col = mix(col, body * 1.6, vein * 0.6);
  }

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.5);

  vec3 lit = col * (0.4 + 0.65 * wrap);
  // translucency: the heart's light glows through the petal bases
  float heart = exp(-vR * 2.2) * (0.6 + uAwaken * 0.6) * (1.0 - 0.45 * uBloom);
  lit += mix(uCore, body, 0.7) * heart * 0.4;
  lit += col * 0.18; // gentle self-luminance on the dark ground
  lit += thinFilm(ndv, uTime * 0.05 + vSeed * 2.0 + s) * fres * 0.22;
  lit += body * fres * 0.3;
  lit += uEyeRim * glowMask * 0.35 * (0.6 + 0.4 * sin(uTime * 1.3 + vSeed * 6.28)) * uManifest;
  // bud glow while the petal is still closed
  lit += uCore * (1.0 - vOpen) * 0.35 * smoothstep(0.0, 0.3, s);

  float alpha = mix(0.88, 1.0, edge) ;
  gl_FragColor = vec4(lit, alpha);
  #include <colorspace_fragment>
}
`
