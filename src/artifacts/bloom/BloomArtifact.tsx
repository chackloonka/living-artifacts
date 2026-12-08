import { useMemo } from 'react'
import { getComposition } from './geometry/composition'
import { CentralFlower } from './components/CentralFlower'
import { EnergyPulse } from './components/EnergyPulse'
import { MagicParticles } from './components/MagicParticles'
import { RadialBranch } from './components/RadialBranch'
import { SpellCore } from './components/SpellCore'

/** Artifact 001 — the sculpture itself. Stagecraft is provided by the engine. */
export function BloomArtifact() {
  const composition = useMemo(() => getComposition(), [])
  return (
    <>
      <CentralFlower composition={composition} />
      {composition.lobes.map((lobe) => (
        <RadialBranch key={lobe.index} lobe={lobe} />
      ))}
      <SpellCore />
      <EnergyPulse />
      <MagicParticles />
    </>
  )
}
