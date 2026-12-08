import { common as shared } from '../../../../shared/shaders/common'

/** Nocturne's shader prelude: shared helpers plus its heartbeat and resonance. */
export const common = /* glsl */ `
${shared}
uniform float uBeatPhase;
uniform float uLivingPhase;
uniform float uLivingWave;
uniform float uWaveB;

/** the core's heartbeat — a soft double pulse once per phase unit */
float beat(float ph){
  float f = fract(ph);
  return exp(-f * 8.0) + 0.45 * exp(-abs(f - 0.2) * 26.0);
}

/** maps a wing-local point (u = outward, v = toward the cleft) into the plane */
vec2 lobeToWorld(vec2 q, float th, float m){
  vec2 e1 = vec2(cos(th), sin(th));
  vec2 e2 = m * vec2(-sin(th), cos(th));
  return q.x * e1 + q.y * e2;
}

/** octagonal radius — the harmonic rings follow the mandala's eightfold order */
float octRadius(vec2 p){
  vec2 a = abs(p);
  return max(max(a.x, a.y), (a.x + a.y) * 0.70710678);
}

/** energy of the resonance rings passing radius r */
float resonanceAt(float r){
  float R = uWaveB * 7.2;
  float great = exp(-sq((r - R) / 0.45)) * max(sin(PI * clamp(uWaveB, 0.0, 1.0)), 0.0);
  float R2 = uLivingWave * 7.6;
  float living = exp(-sq((r - R2) / 0.6)) * (1.0 - uLivingWave) * uManifest * 0.55;
  return great + living;
}
`
