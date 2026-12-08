import { useEffect, useMemo } from 'react'
import { buildSurfaceGrid, setInstanced } from '../../../shared/geometry/surface'
import { useQuality } from '../../../engine/QualityContext'
import { lensInstances } from '../geometry/composition'
import { getLensMaterial } from '../materials/materials'

/** The eight inner resonators, instanced. */
export function Resonators() {
  const q = useQuality()
  const geometry = useMemo(() => {
    const g = buildSurfaceGrid(q.leafGrid[0], q.leafGrid[1])
    const { a, b } = lensInstances()
    setInstanced(g, 'aLens', a, 4)
    setInstanced(g, 'aLensB', b, 4)
    g.instanceCount = a.length / 4
    return g
  }, [q])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getLensMaterial()} frustumCulled={false} renderOrder={3} />
}
