import * as THREE from 'three'
import { palette } from '../config'

/**
 * Solstice's shared uniforms. GSAP tweens the choreography values; the
 * runtime derives the per-lantern ignition state from `uIgnite` every frame.
 */
export const solsticeUniforms = {
  uTime: { value: 0 },
  uAwaken: { value: 0 },
  /** frost motes leaving the nucleus */
  uScatter: { value: 0 },
  /** crystallisation along the four diagonals */
  uFrost: { value: 0 },
  /** golden streams travelling out along the cardinals, connectors forming */
  uStreams: { value: 0 },
  /** lantern formation (per-lantern stagger in the shaders) */
  uLanterns: { value: 0 },
  /** sequential ignition of the four nuclei */
  uIgnite: { value: 0 },
  /** ethereal filigree */
  uFiligree: { value: 0 },
  uManifest: { value: 0 },
  uMotion: { value: 1 },
  uOrbitPhase: { value: 0 },
  uPixelRatio: { value: 1 },
  /** derived: flame intensity per lantern */
  uIgn: { value: new THREE.Vector4() },
  /** derived: position of each lantern's returning pulse (0 at the flame → 1 at the core, −1 = none) */
  uIgnPulse: { value: new THREE.Vector4(-1, -1, -1, -1) },
  /** derived: progress of each ignition's aurora ring (0 = none) */
  uAurora: { value: new THREE.Vector4() },
  /** derived: the crystal lighting up from within as a pulse arrives */
  uCoreFlash: { value: 0 },
  uGold: { value: new THREE.Color(palette.gold) },
  uIce: { value: new THREE.Color(palette.ice) },
  uIcePale: { value: new THREE.Color(palette.icePale) },
}

export type SolsticeUniforms = typeof solsticeUniforms
