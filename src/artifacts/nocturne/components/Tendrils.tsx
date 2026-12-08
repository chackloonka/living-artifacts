import { useEffect, useMemo } from 'react'
import { buildStemGeometry } from '../../../shared/geometry/tube'
import { useQuality } from '../../../engine/QualityContext'
import { bladeSpecs, threadSpecs } from '../geometry/composition'
import { getBladeMaterial, getThreadMaterial } from '../materials/materials'

/** Slender green stems fanning from the heart toward every wing — one draw call. */
export function Tendrils() {
  const q = useQuality()
  const specs = useMemo(() => bladeSpecs(), [])
  const geometry = useMemo(() => buildStemGeometry(specs, Math.max(5, q.tubeRadial - 3), q.tubeDensity), [specs, q])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getBladeMaterial()} frustumCulled={false} renderOrder={2} />
}

/** Nearly invisible threads that only show when energy runs through them. */
export function ResonanceThreads() {
  const specs = useMemo(() => threadSpecs(), [])
  const geometry = useMemo(() => buildStemGeometry(specs, 4, 30), [specs])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={getThreadMaterial()} frustumCulled={false} renderOrder={5} />
}
