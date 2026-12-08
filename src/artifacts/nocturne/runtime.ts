import * as THREE from 'three'
import { SpellDirector } from '../../engine/SpellDirector'
import type { ArtifactRuntime } from '../../engine/types'
import { phaseMarks, timing } from './config'
import { buildResonanceTimeline, sceneParams } from './animations/timeline'
import { nocturneUniforms as U } from './materials/uniforms'
import { syncLivingAmp } from './materials/materials'

const director = new SpellDirector({
  timeline: buildResonanceTimeline(U),
  phases: [
    { state: 'EXPANDING', at: phaseMarks.expanding },
    { state: 'MANIFESTING', at: phaseMarks.manifesting },
    { state: 'RESONATING', at: phaseMarks.resonating },
  ],
  castSpeed: timing.castSpeed,
  retractSpeed: timing.retractSpeed,
  reducedMotionSpeed: timing.reducedMotionSpeed,
  toggleCooldownMs: timing.toggleCooldownMs,
  onReducedMotion: (reduced) => {
    U.uMotion.value = reduced ? 0.25 : 1
  },
})

/** seconds between living pulses once manifested */
const LIVING_PERIOD = 7.5

export const nocturneRuntime: ArtifactRuntime = {
  director,
  dolly: () => sceneParams.dolly,
  manifest: () => U.uManifest.value,
  motion: () => U.uMotion.value,
  warmth: () => U.uAwaken.value * (1 - U.uStems.value),
  targetRadius: () =>
    THREE.MathUtils.lerp(1.0, 5.2, Math.min(1, U.uResonators.value * 0.3 + U.uStems.value * 0.35 + U.uWingsA.value * 0.35)),
  frame({ dt, time, pixelRatio }) {
    const motion = U.uMotion.value
    U.uTime.value = time
    U.uPixelRatio.value = pixelRatio
    // the heart quickens as it awakens and settles once alive
    const bpm = 38 + U.uAwaken.value * 34 - U.uManifest.value * 18
    U.uBeatPhase.value += dt * (bpm / 60) * (0.5 + 0.5 * motion)
    U.uOrbitPhase.value += dt * (0.5 + U.uAwaken.value * 2.2) * (0.4 + 0.6 * motion)
    // periodic living pulses
    U.uLivingPhase.value += (dt / LIVING_PERIOD) * (0.5 + 0.5 * motion)
    U.uLivingWave.value = U.uLivingPhase.value % 1
    syncLivingAmp()
  },
}
