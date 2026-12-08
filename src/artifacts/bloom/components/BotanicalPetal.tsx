import { useEffect, useMemo } from 'react'
import type { PetalSpec } from '../geometry/composition'
import { buildSurfaceGrid, setInstanced } from '../../../shared/geometry/surface'
import { getPetalMaterial } from '../materials/materials'
import { useQuality } from '../../../engine/QualityContext'

/**
 * One ring of petals of the central flower, instanced. Each petal unfolds,
 * bends and curls independently from its own delay inside `uBloom`.
 */
export function BotanicalPetal({ petals, layer }: { petals: PetalSpec[]; layer: 0 | 1 }) {
  const q = useQuality()
  const geometry = useMemo(() => {
    const g = buildSurfaceGrid(q.petalGrid[0], q.petalGrid[1])
    const ring = petals.filter((p) => p.layer === layer)
    const A: number[] = []
    const B: number[] = []
    for (const p of ring) {
      A.push(p.rotation, p.layer, p.delay, p.seed)
      B.push(p.length, p.width, p.z, p.offset)
    }
    setInstanced(g, 'aPetal', A, 4)
    setInstanced(g, 'aPetalShape', B, 4)
    g.instanceCount = ring.length
    return g
  }, [petals, layer, q])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh
      geometry={geometry}
      material={getPetalMaterial(layer)}
      frustumCulled={false}
      renderOrder={layer === 0 ? 4 : 5}
    />
  )
}
