import { common } from './common'

/**
 * Outer leaves. Each leaf starts as a tightly rolled, folded point at its
 * attachment, swells, unrolls its tip and opens its two halves into a gently
 * arched blade. Reversing the progress curls it back up.
 */
export const leafVertex = /* glsl */ `
${common}
uniform float uLeaves;
attribute vec4 aLeafA; // pivot.xyz, rotation
attribute vec4 aLeafB; // length, width, bend, tilt
attribute vec4 aLeafC; // delay, span, seed, reach
attribute vec4 aLeafD; // color.rgb, phase

varying vec2 vSW;
varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vEmerge;
varying float vPulse;
varying float vSeed;

vec3 leafPoint(float s, float w, float L, float W, float bend, float tilt, float unfold, float sway){
  s = clamp(s, 0.0, 1.0);
  float hw = W * pow(max(sin(PI * pow(s, 0.72)), 0.0), 0.85);
  float th0 = mix(1.3, tilt, unfold) + sway;
  float kap = mix(5.4, 0.42, unfold) / max(L, 0.03);
  float sig = s * L;
  float th = th0 - kap * sig;
  float y; float z;
  if (abs(kap) < 1e-3){ y = sig * cos(th0); z = sig * sin(th0); }
  else { y = (sin(th0) - sin(th)) / kap; z = (cos(th) - cos(th0)) / kap; }
  vec2 nrm = vec2(-sin(th), cos(th));
  float fold = mix(1.2, 0.24, unfold) + sway * 0.6;
  float off = abs(w) * hw;
  float x = sign(w) * off * cos(fold) + bend * s * s * L;
  float up = off * sin(fold);
  return vec3(x, y + nrm.x * up, z + nrm.y * up);
}

void main(){
  float s = position.x;
  float w = position.y;
  float p = localProgress(uLeaves, aLeafC.x, aLeafC.y);
  float grow = easeOutCubic(smoothstep(0.0, 0.45, p));
  float unfold = easeInOutCubic(smoothstep(0.16, 1.0, p));

  float ph = pulsePos(aLeafD.w);
  float pulse = exp(-sq((ph - aLeafC.w) / 0.09)) * uManifest;

  float life = uManifest * uMotion;
  float sway = sin(uTime * 0.75 + aLeafC.z * 6.283) * 0.07 * life + pulse * 0.05;

  float L = aLeafB.x * max(grow, 0.001);
  float W = aLeafB.y * max(grow, 0.001);
  float bend = aLeafB.z * unfold;
  float tilt = aLeafB.w;

  vec3 q  = leafPoint(s, w, L, W, bend, tilt, unfold, sway);
  float e = 0.012;
  vec3 qs = leafPoint(s + e, w, L, W, bend, tilt, unfold, sway) - leafPoint(s - e, w, L, W, bend, tilt, unfold, sway);
  vec3 qw = leafPoint(s, w + e, L, W, bend, tilt, unfold, sway) - leafPoint(s, w - e, L, W, bend, tilt, unfold, sway);
  vec3 n = normalize(cross(qw, qs) + vec3(0.0, 0.0, 1e-5));

  float c = cos(aLeafA.w); float sn = sin(aLeafA.w);
  mat2 R = mat2(c, sn, -sn, c);
  q.xy = R * q.xy;
  n.xy = R * n.xy;
  q += aLeafA.xyz;
  // leaves drift a touch with the breathing of the stems
  q.z += sin(uTime * 0.55 + aLeafC.z * 6.2831) * 0.05 * life;

  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normalize(normalMatrix * n);
  vView = mv.xyz;
  vSW = vec2(s, w);
  vColor = aLeafD.rgb;
  vEmerge = (1.0 - smoothstep(0.75, 1.0, p)) * step(0.0001, p);
  vPulse = pulse;
  vSeed = aLeafC.z;
}
`

export const leafFragment = /* glsl */ `
${common}
uniform vec3 uVein;
uniform vec3 uEnergyWarm;

varying vec2 vSW;
varying vec3 vN;
varying vec3 vView;
varying vec3 vColor;
varying float vEmerge;
varying float vPulse;
varying float vSeed;

void main(){
  float s = vSW.x;
  float w = vSW.y;
  float aw = abs(w);
  vec3 base = vColor;

  vec3 col = mix(base * 0.55, base, smoothstep(0.0, 0.35, s));
  // lighter pencil strokes toward the margins, like the drawing
  col = mix(col, base * 1.3 + vec3(0.05, 0.03, 0.02), smoothstep(0.55, 0.95, aw) * 0.55);
  float hatch = sin(w * 22.0 + s * 4.0 + noise2(vec2(s * 26.0, w * 3.0 + vSeed * 10.0)) * 3.0);
  col *= 0.9 + 0.1 * hatch;

  // veins: midrib + arched side veins
  float mid = exp(-w * w / 0.0035) * smoothstep(0.02, 0.12, s) * (1.0 - smoothstep(0.82, 1.0, s));
  float side = pow(abs(sin((s - aw * 0.42) * PI * 5.5)), 30.0) * (1.0 - aw) * smoothstep(0.1, 0.25, s) * (1.0 - smoothstep(0.78, 0.95, s));
  float vein = max(mid, side * 0.75);

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.4);

  vec3 lit = col * (0.4 + 0.6 * wrap) + col * 0.42;
  lit += thinFilm(ndv, uTime * 0.03 + vSeed * 4.0) * fres * 0.25;
  lit += base * fres * 0.7;

  float energy = 0.35 + vEmerge * 2.2 + vPulse * 1.6;
  lit += uVein * vein * energy;
  lit += uEnergyWarm * vEmerge * 0.25 * (1.0 - s);

  float alpha = mix(0.9, 1.0, smoothstep(0.7, 0.95, aw));
  gl_FragColor = vec4(lit, alpha);
  #include <colorspace_fragment>
}
`
