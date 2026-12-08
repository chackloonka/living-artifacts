import { BotanicalConnector } from './components/BotanicalConnector'
import { CelestialLantern } from './components/CelestialLantern'
import { CrystallineCore } from './components/CrystallineCore'
import { EtherealFiligree } from './components/EtherealFiligree'
import { FrostFormation } from './components/FrostFormation'
import { FrostParticles } from './components/FrostParticles'
import { GoldenFilament } from './components/GoldenFilament'

/** Artifact 003 — Solstice, the Spell of Equilibrium. */
export function SolsticeArtifact() {
  return (
    <>
      <EtherealFiligree />
      <FrostFormation />
      <BotanicalConnector />
      <GoldenFilament />
      {[0, 1, 2, 3].map((i) => (
        <CelestialLantern key={i} index={i} />
      ))}
      <CrystallineCore />
      <FrostParticles />
    </>
  )
}
