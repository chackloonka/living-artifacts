import * as THREE from 'three'
import { palette } from '../config'

/**
 * Nocturne's shared uniforms. GSAP tweens the `.value` fields of the
 * choreography uniforms; the runtime integrates the phases every frame.
 */
export const nocturneUniforms = {
  uTime: { value: 0 },
  /** energy gathering in the resonance core */
  uAwaken: { value: 0 },
  /** particles leaving the nucleus */
  uScatter: { value: 0 },
  /** the eight inner resonators growing out of the core */
  uResonators: { value: 0 },
  /** stems growing along their curves */
  uStems: { value: 0 },
  /** wings extending — spikes first */
  uWingsA: { value: 0 },
  /** membranes unfolding */
  uWingsB: { value: 0 },
  /** resonance threads appearing */
  uThreads: { value: 0 },
  /** harmonic wave of the awakening */
  uWaveA: { value: 0 },
  /** the great resonance pulse */
  uWaveB: { value: 0 },
  /** living state */
  uManifest: { value: 0 },
  uMotion: { value: 1 },
  /** integrated heartbeat of the core (one beat per unit) */
  uBeatPhase: { value: 0 },
  /** integrated phase of the periodic living pulses */
  uLivingPhase: { value: 0 },
  /** progress of the current living wave (0..1) */
  uLivingWave: { value: 0 },
  uOrbitPhase: { value: 0 },
  uPixelRatio: { value: 1 },
  uGold: { value: new THREE.Color(palette.gold) },
  uGoldPale: { value: new THREE.Color(palette.goldPale) },
}

export type NocturneUniforms = typeof nocturneUniforms
