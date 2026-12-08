import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type * as THREE from 'three'
import { getHaloMaterial, getSeedMaterial } from '../materials/materials'
import { spellUniforms as U } from '../materials/uniforms'

/**
 * The seed: a small luminous body wrapped in a breathing halo. While the spell
 * gathers it swells with light; as the flower opens it sinks into the heart
 * of the bloom and becomes the light shining through the petals.
 */
export function SpellCore() {
  const seed = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const m = seed.current
    if (!m) return
    const t = U.uTime.value
    const bloom = U.uBloom.value
    const breathe = 1 + Math.sin(t * 1.55) * 0.06 * (1 - bloom)
    const gather = 1 + U.uAwaken.value * 0.35 * (1 - bloom)
    m.scale.setScalar(0.17 * breathe * gather * (1 - 0.55 * Math.min(1, bloom * 1.4)))
  })

  return (
    <group position={[0, 0, 0.35]}>
      <mesh ref={seed} material={getSeedMaterial()} renderOrder={7}>
        <icosahedronGeometry args={[1, 3]} />
      </mesh>
      <Billboard>
        <mesh material={getHaloMaterial()} renderOrder={8}>
          <planeGeometry args={[4.2, 4.2]} />
        </mesh>
      </Billboard>
    </group>
  )
}
