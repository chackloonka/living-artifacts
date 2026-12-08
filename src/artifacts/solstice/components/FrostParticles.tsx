import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../../../shared/random'
import { useQuality } from '../../../engine/QualityContext'
import { frostSparkles } from '../geometry/composition'
import { getMoteMaterial, getSparkleMaterial } from '../materials/SolsticeMaterials'

/**
 * Frost motes suspended around the frozen star (and drifting through the
 * realm once alive), plus sparkles that ride the crystallisation front —
 * forming the crystal, and dissolving it again on the way back.
 */
export function FrostParticles() {
  const { particles } = useQuality()
  const motes = useMemo(() => {
    const count = Math.round(particles * 0.6)
    const rng = mulberry32(303)
    const g = new THREE.BufferGeometry()
    const rand = new Float32Array(count * 4)
    for (let i = 0; i < rand.length; i++) rand[i] = rng()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
    return g
  }, [particles])
  const sparkles = useMemo(() => {
    const { pos, g: path } = frostSparkles(Math.round(particles * 0.7))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aG', new THREE.Float32BufferAttribute(path, 2))
    return g
  }, [particles])
  useEffect(() => () => motes.dispose(), [motes])
  useEffect(() => () => sparkles.dispose(), [sparkles])
  return (
    <>
      <points geometry={motes} material={getMoteMaterial()} frustumCulled={false} renderOrder={11} />
      <points geometry={sparkles} material={getSparkleMaterial()} frustumCulled={false} renderOrder={11} />
    </>
  )
}
