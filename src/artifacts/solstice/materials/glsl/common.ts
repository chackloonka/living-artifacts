import { common as shared } from '../../../../shared/shaders/common'

/** Solstice's shader prelude: shared helpers plus ignition and aurora. */
export const common = /* glsl */ `
${shared}
uniform vec4 uIgn;
uniform vec4 uIgnPulse;
uniform vec4 uAurora;
uniform float uCoreFlash;

vec4 oneHot(float i){ return vec4(equal(vec4(floor(i + 0.5)), vec4(0.0, 1.0, 2.0, 3.0))); }

/** radius of a lantern's returning pulse (flame at r ≈ 3.3 → core) */
float pulseRadius(float i){
  float p = dot(uIgnPulse, oneHot(i));
  return p < 0.0 ? -10.0 : mix(3.3, 0.0, p);
}

/** the aurora rings each ignition sends through the surrounding space */
float auroraAt(float r){
  float e = 0.0;
  for (int i = 0; i < 4; i++) {
    float a = uAurora[i];
    if (a <= 0.0 || a >= 1.0) continue;
    float R = a * 7.0;
    float strength = i == 3 ? 1.6 : 1.0;
    e += exp(-sq((r - R) / (0.5 + a * 0.6))) * max(sin(PI * a), 0.0) * strength;
  }
  return e;
}
`
