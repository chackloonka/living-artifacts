import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../../../shared/random'
import { getParticleMaterial } from '../materials/materials'
import { useQuality } from '../../../engine/QualityContext'

/**
 * Motes of light. Dormant, they orbit the seed; once cast, each one spirals
 * out along its own path into a sparse drifting field — and spirals back
 * home when the spell is returned.
 */
export function MagicParticles() {
  const { particles } = useQuality()
  const geometry = useMemo(() => {
    const rng = mulberry32(77)
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(particles * 3)
    const rand = new Float32Array(particles * 4)
    for (let i = 0; i < particles * 4; i++) rand[i] = rng()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
    return g
  }, [particles])

  useEffect(() => () => geometry.dispose(), [geometry])

  return <points geometry={geometry} material={getParticleMaterial()} frustumCulled={false} renderOrder={10} />
}
