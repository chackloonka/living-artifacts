import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useArtifactActive } from '../../../engine/QualityContext'
import { starShape } from '../geometry/composition'
import { getHaloMaterial, getStarMaterial } from '../materials/materials'
import { nocturneUniforms as U } from '../materials/uniforms'

const beat = (ph: number) => {
  const f = ph - Math.floor(ph)
  return Math.exp(-f * 8) + 0.45 * Math.exp(-Math.abs(f - 0.2) * 26)
}

/**
 * The Resonance Core — a golden four-pointed star. Dormant, it beats slowly
 * in the dark; awakening quickens the beat; once the spell is alive every
 * heartbeat runs outward through resonators, stems and wings.
 */
export function ResonanceCore() {
  const active = useArtifactActive()
  const star = useRef<THREE.Mesh>(null)
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(starShape(), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 12,
    })
    g.center()
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(() => {
    const m = star.current
    if (!active || !m) return
    const t = U.uTime.value
    const b = beat(U.uBeatPhase.value)
    const awaken = U.uAwaken.value
    const size = 0.8 + 0.35 * Math.min(1, awaken * 1.2) - 0.15 * U.uManifest.value
    m.scale.setScalar(size * (1 + b * 0.07))
    m.rotation.z = Math.sin(t * 0.3) * 0.08 * U.uMotion.value + awaken * Math.PI * 0.5
  })

  return (
    <group position={[0, 0, 0.22]}>
      <mesh ref={star} geometry={geometry} material={getStarMaterial()} renderOrder={7} />
      <Billboard>
        <mesh material={getHaloMaterial()} renderOrder={8}>
          <planeGeometry args={[3.6, 3.6]} />
        </mesh>
      </Billboard>
    </group>
  )
}
