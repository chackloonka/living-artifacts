/** GLSL shared by every artifact: noise, easing, staggering, iridescence. */
export const common = /* glsl */ `
#define PI 3.141592653589793
uniform float uTime;
uniform float uManifest;
uniform float uMotion;

float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise2(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise2(p); p *= 2.03; a *= 0.5; } return v; }

float easeOutCubic(float x){ return 1.0 - pow(1.0 - x, 3.0); }
float easeInOutCubic(float x){ return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }
float easeOutBack(float x){ float c1 = 1.70158; float c3 = c1 + 1.0; float k = x - 1.0; return 1.0 + c3 * k * k * k + c1 * k * k; }
float sq(float x){ return x * x; }

/** local progress of one element inside a staggered group */
float localProgress(float drive, float delay, float span){ return clamp((drive - delay) / max(span, 1e-4), 0.0, 1.0); }

/** growth easing — accelerates out of the node, settles into the coil */
float growEase(float x){ return mix(x, x * x * (3.0 - 2.0 * x), 0.55); }

/** thin-film iridescence */
vec3 thinFilm(float cosTheta, float shift){
  float t = cosTheta * 1.6 + shift;
  return 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + t));
}
`
