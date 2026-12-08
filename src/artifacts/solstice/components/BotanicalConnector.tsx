import { useEffect, useMemo } from 'react'
import { buildStemGeometry } from '../../../shared/geometry/tube'
import { useQuality } from '../../../engine/QualityContext'
import { connectorSpecs } from '../geometry/composition'
import { getStrandMaterial } from '../materials/SolsticeMaterials'

/** Dark violet twisting channels from the frozen core to each lantern's calyx. */
export function BotanicalConnector() {
  const q = useQuality()
  const geometry = useMemo(() => buildStemGeometry(connectorSpecs(), Math.max(5, q.tubeRadial - 4), q.tubeDensity), [q])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getStrandMaterial('streams')} frustumCulled={false} renderOrder={2} />
}
