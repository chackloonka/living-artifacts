import { useEffect, useMemo } from 'react'
import { buildStemGeometry } from '../../../shared/geometry/tube'
import { filigreeSpecs } from '../geometry/composition'
import { getAuroraMaterial, getStrandMaterial } from '../materials/SolsticeMaterials'

/**
 * Weightless lines around the composition — magnetic fields made briefly
 * visible — and the aurora each ignition sends through the surrounding space.
 */
export function EtherealFiligree() {
  const geometry = useMemo(() => buildStemGeometry(filigreeSpecs(), 4, 26), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <>
      <mesh position={[0, 0, -0.4]} material={getAuroraMaterial()} renderOrder={1}>
        <planeGeometry args={[17, 17]} />
      </mesh>
      <mesh geometry={geometry} material={getStrandMaterial('filigree')} frustumCulled={false} renderOrder={5} />
    </>
  )
}
