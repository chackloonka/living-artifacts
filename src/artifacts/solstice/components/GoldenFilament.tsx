import { useEffect, useMemo } from 'react'
import { buildStemGeometry } from '../../../shared/geometry/tube'
import { useQuality } from '../../../engine/QualityContext'
import { streamSpecs } from '../geometry/composition'
import { getStrandMaterial } from '../materials/SolsticeMaterials'

/**
 * The warm light leaving the core in four streams. It carries the lanterns'
 * nuclei out, brings the ignition pulses home, and circulates once alive.
 */
export function GoldenFilament() {
  const q = useQuality()
  const geometry = useMemo(() => buildStemGeometry(streamSpecs(), Math.max(5, q.tubeRadial - 4), q.tubeDensity), [q])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getStrandMaterial('streams')} frustumCulled={false} renderOrder={2} />
}
