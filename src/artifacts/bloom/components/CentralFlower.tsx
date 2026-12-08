import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Composition } from '../geometry/composition'
import { getCalyxMaterial } from '../materials/materials'
import { BotanicalPetal } from './BotanicalPetal'
import { BotanicalStem } from './BotanicalStem'

/**
 * The turquoise heart of the drawing: an emerald star-shaped calyx behind,
 * two rings of petals (pointed back petals, rounded front petals with navy
 * eyes), the lavender looped star and the red spirograph rosette on top.
 */
export function CentralFlower({ composition }: { composition: Composition }) {
  const calyx = useMemo(() => new THREE.RingGeometry(0.001, 2.05, 160, 10), [])
  useEffect(() => () => calyx.dispose(), [calyx])

  return (
    <group name="central-flower">
      <mesh geometry={calyx} material={getCalyxMaterial()} renderOrder={1} />
      <BotanicalPetal petals={composition.petals} layer={0} />
      <BotanicalPetal petals={composition.petals} layer={1} />
      <BotanicalStem specs={composition.centerStems} drive="bloom" />
    </group>
  )
}
