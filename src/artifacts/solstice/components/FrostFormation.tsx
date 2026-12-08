import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { setInstanced } from '../../../shared/geometry/surface'
import { useQuality } from '../../../engine/QualityContext'
import { ARMS, inclusions } from '../geometry/composition'
import { getBubbleMaterial, getFrostMaterial } from '../materials/SolsticeMaterials'

function buildArmSheet(segU: number, segV: number) {
  const g = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(4.7, 2.5, segU, segV)
  plane.translate(4.7 / 2 - 0.6, 0, 0)
  g.index = plane.index
  g.setAttribute('position', plane.getAttribute('position'))
  return g
}

/** The four diagonal frost formations and the inclusions suspended in them. */
export function FrostFormation() {
  const q = useQuality()
  const sheet = useMemo(() => {
    const g = buildArmSheet(q.petalGrid[0] * 2, q.petalGrid[1] * 2)
    setInstanced(g, 'aArm', ARMS.flatMap((a) => [a.angle, a.depth, a.seed, 0]), 4)
    g.instanceCount = ARMS.length
    return g
  }, [q])
  const bubbles = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(1, 2)
    const g = new THREE.InstancedBufferGeometry()
    g.index = ico.index
    g.setAttribute('position', ico.getAttribute('position'))
    g.setAttribute('normal', ico.getAttribute('normal'))
    const { inc, t } = inclusions()
    setInstanced(g, 'aInc', inc, 4)
    setInstanced(g, 'aIncT', t, 2)
    g.instanceCount = inc.length / 4
    return g
  }, [])
  useEffect(() => () => sheet.dispose(), [sheet])
  useEffect(() => () => bubbles.dispose(), [bubbles])

  return (
    <>
      <mesh geometry={sheet} material={getFrostMaterial()} frustumCulled={false} renderOrder={3} />
      <mesh geometry={bubbles} material={getBubbleMaterial()} frustumCulled={false} renderOrder={4} />
    </>
  )
}
