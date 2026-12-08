import * as THREE from 'three'
import { palette } from '../config'

/**
 * One shared uniform object drives the whole sculpture. GSAP tweens the
 * `.value` fields directly, so the choreography never touches React state.
 */
export const spellUniforms = {
  uTime: { value: 0 },
  /** energy accumulating in the seed */
  uAwaken: { value: 0 },
  /** central flower unfolding (per-petal stagger happens in the shader) */
  uBloom: { value: 0 },
  /** stems growing along their curves */
  uGrowth: { value: 0 },
  /** leaves emerging and unfolding */
  uLeaves: { value: 0 },
  /** particles leaving their orbit around the seed */
  uScatter: { value: 0 },
  /** first circular wave (awakening) */
  uWave: { value: 0 },
  /** second, softer wave (full manifestation) */
  uWave2: { value: 0 },
  /** idle life: breathing, swaying, travelling pulses */
  uManifest: { value: 0 },
  /** 1 normally, smaller for prefers-reduced-motion */
  uMotion: { value: 1 },
  /** integrated orbital phase of the seed particles */
  uOrbitPhase: { value: 0 },
  uPixelRatio: { value: 1 },
  uAspect: { value: 1 },
  uParallax: { value: new THREE.Vector2() },
  uEnergy: { value: new THREE.Color(palette.energy) },
  uEnergyWarm: { value: new THREE.Color(palette.energyWarm) },
}

export type SpellUniforms = typeof spellUniforms
