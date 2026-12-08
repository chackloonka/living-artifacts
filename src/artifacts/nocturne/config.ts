/**
 * Nocturne — artistic parameters.
 *
 * Palette, composition and choreography for Artifact 002. Geometry, materials
 * and the timeline all read from here.
 */

export const palette = {
  // resonance core
  gold: '#ffc45c',
  goldDeep: '#e07a1f',
  goldPale: '#fff0c8',

  // resonators
  lensRose: '#b06aae',
  lensRoseDeep: '#5e2457',
  lensLavender: '#a48fd8',
  lensLavenderDeep: '#4b3486',
  lattice: '#f08a2e',

  // stems
  stemDark: '#0f3a24',
  stemMid: '#1d6a3d',
  stemLight: '#3c9a5a',

  // wings
  rim: '#3e1628',
  rimLight: '#6e2c45',
  membrane: '#7b3c93',
  membranePink: '#df9ccb',
  turquoise: '#66cfe8',
  teal: '#1c5d78',
  peach: '#f0b48c',
  vein: '#f3892c',

  // threads
  threadRose: '#f0aac8',
  threadSage: '#a9c9bb',
} as const

/** Mandala composition (world units, wing spikes reach r ≈ 5). */
export const composition = {
  wingCount: 8,
  /** wings sit at 22.5° + 45°·k and mirror toward the nearest cardinal cleft */
  wingStartAngle: 22.5,
  bladesPerFan: 7,
  seed: 20251208,
}

/**
 * Choreography (seconds at timeScale = 1). Returning plays the same timeline
 * backwards, so the silence follows the exact reverse order: threads
 * dissolve, membranes fold, stems retract, resonators collapse, particles
 * spiral into the nucleus.
 */
export const timing = {
  awaken: { at: 0.0, dur: 2.4 },
  waveA: { at: 1.5, dur: 2.9 },
  scatter: { at: 1.2, dur: 6.0 },
  resonators: { at: 2.3, dur: 2.9 },
  stems: { at: 2.8, dur: 3.9 },
  wingsA: { at: 5.0, dur: 3.6 },
  wingsB: { at: 5.6, dur: 4.2 },
  waveB: { at: 9.3, dur: 2.9 },
  threads: { at: 9.5, dur: 2.3 },
  manifest: { at: 10.0, dur: 2.2 },
  dolly: { at: 0.9, dur: 7.8 },
  castSpeed: 1,
  retractSpeed: 1.5,
  reducedMotionSpeed: 2.2,
  toggleCooldownMs: 450,
}

export const phaseMarks = {
  expanding: timing.resonators.at,
  manifesting: timing.wingsA.at,
  resonating: timing.waveB.at,
}

/** Idle life once manifested. */
export const nocturneLife = {
  rotationSpeed: 0.012,
  breathe: 0.01,
  floatAmp: 0.05,
}
