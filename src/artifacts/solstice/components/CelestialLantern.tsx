import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { buildStemGeometry } from '../../../shared/geometry/tube'
import { useArtifactActive, useQuality } from '../../../engine/QualityContext'
import { composition as C } from '../config'
import { LANTERN_ANGLES, lanternStrands } from '../geometry/composition'
import { getFlameMaterial, getLanternMaterial, getStrandMaterial } from '../materials/SolsticeMaterials'
import { solsticeUniforms as U } from '../materials/uniforms'

/** (s, θ) lathe grid; the vessel's shape is computed in glsl/lantern.ts */
function buildLathe(segS: number, segT: number) {
  const g = new THREE.BufferGeometry()
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segS; i++) {
    for (let j = 0; j <= segT; j++) pos.push(i / segS, (j / segT) * Math.PI * 2, 0)
  }
  for (let i = 0; i < segS; i++) {
    for (let j = 0; j < segT; j++) {
      const a = i * (segT + 1) + j
      const b = a + segT + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  g.setIndex(idx)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

/**
 * One celestial lantern — a living glass vessel holding captured sunlight.
 * Built along its own axis and hinged at its calyx, so it can sway
 * independently: filaments, ribs, membranes, shell, finial and flame.
 */
export function CelestialLantern({ index }: { index: number }) {
  const active = useArtifactActive()
  const q = useQuality()
  const pivot = useRef<THREE.Group>(null)
  const lathe = useMemo(() => buildLathe(q.petalGrid[0] + 20, q.petalGrid[1] * 2 + 4), [q])
  const strands = useMemo(
    () => buildStemGeometry(lanternStrands(index), Math.max(5, q.tubeRadial - 3), q.tubeDensity),
    [index, q],
  )
  useEffect(() => () => lathe.dispose(), [lathe])
  useEffect(() => () => strands.dispose(), [strands])

  useFrame(() => {
    const p = pivot.current
    if (!active || !p) return
    const t = U.uTime.value
    const a = U.uManifest.value * U.uMotion.value
    // a slow, independent oscillation around the calyx
    p.rotation.z = Math.sin(t * 0.42 + index * 1.7) * 0.035 * a
    p.rotation.x = Math.sin(t * 0.31 + index * 2.3) * 0.08 * a
  })

  return (
    <group rotation={[0, 0, LANTERN_ANGLES[index]]}>
      <group ref={pivot} position={[C.lanternBase, 0, 0]}>
        <group position={[-C.lanternBase, 0, 0]}>
          <mesh geometry={strands} material={getStrandMaterial('lanterns')} frustumCulled={false} renderOrder={2} />
          <mesh position={[3.25, 0, 0.01]} material={getFlameMaterial(index)} renderOrder={6}>
            <planeGeometry args={[1.3, 0.9]} />
          </mesh>
          <mesh geometry={lathe} material={getLanternMaterial(index, 0)} frustumCulled={false} renderOrder={7} />
          <mesh geometry={lathe} material={getLanternMaterial(index, 1)} frustumCulled={false} renderOrder={8} />
        </group>
      </group>
    </group>
  )
}
