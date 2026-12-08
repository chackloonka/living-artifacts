import { useEffect, useMemo } from 'react'
import { buildSparkleGeometry, buildStemGeometry, type StemSpec } from '../../../shared/geometry/tube'
import { getSparkleMaterial, getStemMaterial, type StemDrive } from '../materials/materials'
import { mulberry32 } from '../../../shared/random'
import { useQuality } from '../../../engine/QualityContext'

interface Props {
  specs: StemSpec[]
  /** which uniform makes these stems grow */
  drive: StemDrive
  /** scatter energy sparkles along the curves */
  sparkles?: boolean
  seed?: number
}

/**
 * A set of stems merged into one tube mesh (one draw call) that grows along
 * its curves on the GPU, plus optional sparkles riding the same curves.
 */
export function BotanicalStem({ specs, drive, sparkles = false, seed = 1 }: Props) {
  const q = useQuality()
  const tube = useMemo(() => buildStemGeometry(specs, q.tubeRadial, q.tubeDensity), [specs, q])
  const sparks = useMemo(
    () => (sparkles ? buildSparkleGeometry(specs, q.sparkleDensity, mulberry32(seed)) : null),
    [specs, sparkles, q, seed],
  )

  useEffect(() => () => tube.dispose(), [tube])
  useEffect(() => () => sparks?.dispose(), [sparks])

  return (
    <group>
      <mesh geometry={tube} material={getStemMaterial(drive)} frustumCulled={false} renderOrder={2} />
      {sparks && (
        <points geometry={sparks} material={getSparkleMaterial(drive)} frustumCulled={false} renderOrder={6} />
      )}
    </group>
  )
}
