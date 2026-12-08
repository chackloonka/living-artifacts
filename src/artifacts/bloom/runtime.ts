import * as THREE from 'three'
import { SpellDirector } from '../../engine/SpellDirector'
import type { ArtifactRuntime } from '../../engine/types'
import { phaseMarks, timing } from './config'
import { buildSpellTimeline, sceneParams } from './animations/timeline'
import { spellUniforms as U } from './materials/uniforms'

const director = new SpellDirector({
  timeline: buildSpellTimeline(U),
  phases: [
    { state: 'BLOOMING', at: phaseMarks.blooming },
    { state: 'EXPANDING', at: phaseMarks.expanding },
  ],
  castSpeed: timing.castSpeed,
  retractSpeed: timing.retractSpeed,
  reducedMotionSpeed: timing.reducedMotionSpeed,
  toggleCooldownMs: timing.toggleCooldownMs,
  onReducedMotion: (reduced) => {
    U.uMotion.value = reduced ? 0.25 : 1
  },
})

export const bloomRuntime: ArtifactRuntime = {
  director,
  dolly: () => sceneParams.dolly,
  manifest: () => U.uManifest.value,
  motion: () => U.uMotion.value,
  warmth: () => U.uAwaken.value * (1 - U.uGrowth.value),
  targetRadius: () => THREE.MathUtils.lerp(1.15, 4.9, Math.min(1, U.uGrowth.value * 1.3)),
  frame({ dt, time, pixelRatio, aspect }) {
    U.uTime.value = time
    // integrate orbit speed so accelerating never makes the motes jump
    U.uOrbitPhase.value += dt * (0.55 + U.uAwaken.value * 2.6) * (0.4 + 0.6 * U.uMotion.value)
    U.uPixelRatio.value = pixelRatio
    U.uAspect.value = aspect
  },
}
