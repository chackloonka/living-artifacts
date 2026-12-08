import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { artifacts } from '../artifacts/registry'
import { common } from '../shared/shaders/common'
import { collection, transit } from './navigation'
import type { GestureController } from './GestureController'

const vertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`

const fragment = /* glsl */ `
${common}
uniform float uAspect;
uniform float uWarmth;
uniform float uMistShift;
uniform vec2 uParallax;
uniform vec3 uBg;
uniform vec3 uBgCore;
uniform vec3 uMist;
uniform vec3 uMistFine;
uniform vec3 uGlow;
uniform vec3 uWarm;
varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) + uParallax * 0.03;
  float r = length(p);
  vec3 col = mix(uBgCore, uBg, smoothstep(0.0, 0.85, r));
  vec2 q = p + vec2(0.0, uMistShift);
  float mist = fbm(q * 2.2 + vec2(uTime * 0.012, -uTime * 0.008));
  float mist2 = fbm(q * 5.0 - vec2(uTime * 0.02, 0.0));
  col += uMist * mist * (1.0 - smoothstep(0.1, 0.9, r));
  col += uMistFine * mist2;
  // the sculpture lights its surroundings
  col += uGlow * exp(-r * r * 5.0) * uManifest;
  col += uWarm * exp(-r * r * 30.0) * uWarmth;
  col += (hash21(vUv * 1024.0 + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

const c = (hex: string) => new THREE.Color(hex)
const v = (a: [number, number, number]) => new THREE.Vector3(...a)

/**
 * The dark realm behind every artifact (one full-screen quad). Each artifact
 * defines its own atmosphere; travelling blends one realm into the next.
 */
export function Atmosphere({ gestures }: { gestures: GestureController }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uManifest: { value: 0 },
          uMotion: { value: 1 },
          uAspect: { value: 1 },
          uWarmth: { value: 0 },
          uMistShift: { value: 0 },
          uParallax: { value: new THREE.Vector2() },
          uBg: { value: new THREE.Color() },
          uBgCore: { value: new THREE.Color() },
          uMist: { value: new THREE.Vector3() },
          uMistFine: { value: new THREE.Vector3() },
          uGlow: { value: new THREE.Vector3() },
          uWarm: { value: new THREE.Vector3() },
        },
        depthWrite: false,
        depthTest: false,
      }),
    [],
  )
  const palettes = useMemo(
    () =>
      artifacts.map(({ atmosphere: a }) => ({
        bg: c(a.background),
        core: c(a.core),
        mist: v(a.mist),
        mistFine: v(a.mistFine),
        glow: v(a.glow),
        warm: v(a.warm),
      })),
    [],
  )

  useFrame((state) => {
    const u = material.uniforms
    const A = palettes[transit.from] ?? palettes[0]
    const B = palettes[transit.to] ?? A
    const m = collection.isIdle ? 0 : THREE.MathUtils.smoothstep(transit.mix, 0, 1)
    u.uBg.value.copy(A.bg).lerp(B.bg, m)
    u.uBgCore.value.copy(A.core).lerp(B.core, m)
    u.uMist.value.copy(A.mist).lerp(B.mist, m)
    u.uMistFine.value.copy(A.mistFine).lerp(B.mistFine, m)
    u.uGlow.value.copy(A.glow).lerp(B.glow, m)
    u.uWarm.value.copy(A.warm).lerp(B.warm, m)

    const rt = collection.active.runtime
    u.uTime.value = state.clock.elapsedTime
    u.uManifest.value = rt.manifest()
    u.uWarmth.value = rt.warmth()
    u.uMistShift.value = transit.mistShift
    u.uAspect.value = state.size.width / state.size.height
    u.uParallax.value.copy(gestures.look)
  })

  return (
    <mesh material={material} frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
