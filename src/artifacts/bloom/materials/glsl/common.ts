import { common as shared } from '../../../../shared/shaders/common'

/** Bloom's shader prelude: shared helpers plus its own pulse and sway. */
export const common = /* glsl */ `
${shared}
/** where the travelling energy pulse currently is along a stem (0..1, with rest time) */
float pulsePos(float phase){ return fract(uTime * 0.085 - phase) * 1.8 - 0.4; }

/** organic idle motion of a stem point — anchored at the stem base */
vec3 stemSway(float t, float seed){
  float a = uManifest * uMotion;
  float w1 = sin(uTime * 0.55 + seed * 6.2831 + t * 2.4);
  float w2 = sin(uTime * 0.83 + seed * 3.1 + t * 4.1);
  return vec3(w2 * 0.022, w1 * 0.022, w1 * 0.07) * t * a;
}
`
