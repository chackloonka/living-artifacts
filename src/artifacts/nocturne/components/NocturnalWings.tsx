import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { setInstanced } from '../../../shared/geometry/surface'
import { useQuality } from '../../../engine/QualityContext'
import { wingInstances } from '../geometry/composition'
import { getWingMaterial } from '../materials/materials'

/** the (along, across) sheet every wing folds — see glsl/wing.ts */
function buildWingSheet(segA: number, segC: number) {
  const g = new THREE.InstancedBufferGeometry()
  const pos: number[] = []
  const idx: number[] = []
  const a0 = -1.05
  const a1 = 2.05
  const c0 = -0.12
  const c1 = 1.6
  for (let i = 0; i <= segA; i++) {
    for (let j = 0; j <= segC; j++) {
      pos.push(a0 + ((a1 - a0) * i) / segA, c0 + ((c1 - c0) * j) / segC, 0)
    }
  }
  for (let i = 0; i < segA; i++) {
    for (let j = 0; j < segC; j++) {
      const a = i * (segC + 1) + j
      const b = a + segC + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  g.setIndex(idx)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

/** Eight nocturnal wings in one draw call. */
export function NocturnalWings() {
  const q = useQuality()
  const geometry = useMemo(() => {
    const g = buildWingSheet(Math.round(q.petalGrid[0] * 1.6), Math.round(q.petalGrid[1] * 1.9))
    const data = wingInstances()
    setInstanced(g, 'aWing', data, 4)
    g.instanceCount = data.length / 4
    return g
  }, [q])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getWingMaterial()} frustumCulled={false} renderOrder={1} />
}
