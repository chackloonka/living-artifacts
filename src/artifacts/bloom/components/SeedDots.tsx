import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { DotSpec } from '../geometry/composition'
import { setInstanced } from '../../../shared/geometry/surface'
import { getDotMaterial } from '../materials/materials'

/** The little red seeds hanging off the mint hooks. */
export function SeedDots({ dots }: { dots: DotSpec[] }) {
  const geometry = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry()
    g.copy(new THREE.IcosahedronGeometry(1, 2) as unknown as THREE.InstancedBufferGeometry)
    const A: number[] = []
    const T: number[] = []
    const C: number[] = []
    for (const d of dots) {
      A.push(d.position.x, d.position.y, d.position.z, d.size)
      T.push(d.delay, d.span)
      C.push(d.color.r, d.color.g, d.color.b)
    }
    setInstanced(g, 'aDot', A, 4)
    setInstanced(g, 'aDotT', T, 2)
    setInstanced(g, 'aDotColor', C, 3)
    g.instanceCount = dots.length
    return g
  }, [dots])

  useEffect(() => () => geometry.dispose(), [geometry])
  if (!dots.length) return null
  return <mesh geometry={geometry} material={getDotMaterial()} frustumCulled={false} renderOrder={3} />
}
