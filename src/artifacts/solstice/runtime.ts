import * as THREE from 'three'
import { SpellDirector } from '../../engine/SpellDirector'
import type { ArtifactRuntime } from '../../engine/types'
import { phaseMarks, timing } from './config'
import { buildEquilibriumTimeline, deriveIgnition, sceneParams } from './animations/SolsticeAnimation'
import { solsticeUniforms as U } from './materials/uniforms'

const director = new SpellDirector({
  timeline: buildEquilibriumTimeline(U),
  phases: [
    { state: 'CRYSTALLISING', at: phaseMarks.crystallising },
    { state: 'SEPARATING', at: phaseMarks.separating },
    { state: 'FORMING', at: phaseMarks.forming },
    { state: 'IGNITING', at: phaseMarks.igniting },
  ],
  castSpeed: timing.castSpeed,
  retractSpeed: timing.retractSpeed,
  reducedMotionSpeed: timing.reducedMotionSpeed,
  toggleCooldownMs: timing.toggleCooldownMs,
  onReducedMotion: (reduced) => {
    U.uMotion.value = reduced ? 0.25 : 1
  },
})

export const solsticeRuntime: ArtifactRuntime = {
  director,
  dolly: () => sceneParams.dolly,
  manifest: () => U.uManifest.value,
  motion: () => U.uMotion.value,
  warmth: () => U.uAwaken.value * (1 - U.uFrost.value) * 0.6 + U.uCoreFlash.value * 0.15,
  targetRadius: () =>
    THREE.MathUtils.lerp(0.9, 5.2, Math.min(1, U.uFrost.value * 0.55 + U.uLanterns.value * 0.45)),
  frame({ dt, time, pixelRatio }) {
    U.uTime.value = time
    U.uPixelRatio.value = pixelRatio
    U.uOrbitPhase.value += dt * (0.4 + U.uAwaken.value * 1.4) * (0.4 + 0.6 * U.uMotion.value)
    deriveIgnition(U)
  },
}
