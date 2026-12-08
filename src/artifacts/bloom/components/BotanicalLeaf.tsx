import { useEffect, useMemo } from 'react'
import type { LeafSpec } from '../geometry/composition'
import { buildSurfaceGrid, setInstanced } from '../../../shared/geometry/surface'
import { getLeafMaterial } from '../materials/materials'
import { useQuality } from '../../../engine/QualityContext'

/**
 * A group of leaves rendered as one instanced draw call. Shape, rolling,
 * folding and unfolding are all computed in the leaf vertex shader.
 */
export function BotanicalLeaf({ leaves }: { leaves: LeafSpec[] }) {
  const q = useQuality()
  const geometry = useMemo(() => {
    const g = buildSurfaceGrid(q.leafGrid[0], q.leafGrid[1])
    const A: number[] = []
    const B: number[] = []
    const C: number[] = []
    const D: number[] = []
    for (const l of leaves) {
      A.push(l.pivot.x, l.pivot.y, l.pivot.z, l.rotation)
      B.push(l.length, l.width, l.bend, l.tilt)
      C.push(l.delay, l.span, l.seed, l.reach)
      D.push(l.color.r, l.color.g, l.color.b, l.phase)
    }
    setInstanced(g, 'aLeafA', A, 4)
    setInstanced(g, 'aLeafB', B, 4)
    setInstanced(g, 'aLeafC', C, 4)
    setInstanced(g, 'aLeafD', D, 4)
    g.instanceCount = leaves.length
    return g
  }, [leaves, q])

  useEffect(() => () => geometry.dispose(), [geometry])

  return <mesh geometry={geometry} material={getLeafMaterial()} frustumCulled={false} renderOrder={3} />
}
