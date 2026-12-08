import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../../../shared/random'
import { useQuality } from '../../../engine/QualityContext'
import { getParticleMaterial } from '../materials/materials'

/** Violet and golden motes: the nucleus while dormant, a drifting field once alive. */
export function NightMotes() {
  const { particles } = useQuality()
  const geometry = useMemo(() => {
    const count = Math.round(particles * 0.8)
    const rng = mulberry32(202)
    const g = new THREE.BufferGeometry()
    const rand = new Float32Array(count * 4)
    for (let i = 0; i < rand.length; i++) rand[i] = rng()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
    return g
  }, [particles])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry} material={getParticleMaterial()} frustumCulled={false} renderOrder={10} />
}
