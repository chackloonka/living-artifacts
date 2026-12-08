/**
 * Botanical Spell — artistic parameters.
 *
 * Everything an artist might want to tweak lives here: palette, composition,
 * choreography timings and idle "life" amounts. Geometry, materials and the
 * animation director all read from this file.
 */

export const palette = {
  background: '#020406',
  backgroundCore: '#061017',

  // central flower
  petalFront: '#4fd3ea',
  petalBack: '#2aa9c6',
  petalOutline: '#156f95',
  petalEye: '#17205e',
  petalEyeRim: '#3d86e0',
  lavender: '#b79bf0',
  lavenderLine: '#e8dcff',
  rosette: '#f0402a',

  // stems
  stem: '#22c46c',
  stemDeep: '#1f9a5a',
  tendril: '#2c8a52',
  blueArc: '#2f8ae0',
  mint: '#6fe0b0',
  calyx: '#22c77a',

  // leaves
  leafOrange: '#f25a26',
  leafVermilion: '#e4402a',
  leafSalmon: '#ea7a58',
  leafDark: '#7c2414',
  leafVein: '#ffb36b',
  seedDot: '#ff3d22',

  // light & energy
  energy: '#d9ffe9',
  energyWarm: '#ffd38a',
  core: '#fff3d6',
  coreOuter: '#56d9f0',
} as const

/** Mandala composition (world units, mandala radius ≈ 5). */
export const composition = {
  lobeCount: 8,
  /** angle of the first lobe, degrees — lobes sit at 22.5° + 45°·k */
  lobeStartAngle: 22.5,
  /** small rotation of every lobe toward its heart cleft (degrees) */
  lobeLean: 1.5,
  petalCount: 12,
  flowerRadius: 1.15,
  seed: 20240611,
  /** organic variation (0 = mechanically identical lobes) */
  variation: 1,
}

/**
 * Choreography (seconds at timeScale = 1).
 * `at` = start on the master timeline, `dur` = duration.
 */
export const timing = {
  awaken: { at: 0.0, dur: 1.9 },
  wave: { at: 0.95, dur: 2.6 },
  bloom: { at: 1.55, dur: 3.3 },
  growth: { at: 2.95, dur: 4.8 },
  leaves: { at: 4.7, dur: 3.7 },
  scatter: { at: 2.1, dur: 5.6 },
  wave2: { at: 7.3, dur: 2.6 },
  manifest: { at: 7.4, dur: 2.2 },
  dolly: { at: 1.0, dur: 6.8 },
  /** playback speed when casting / retracting */
  castSpeed: 1,
  retractSpeed: 1.45,
  /** reduced-motion users get a quicker, calmer transformation */
  reducedMotionSpeed: 2.2,
  /** ignore a second click that lands within this many ms */
  toggleCooldownMs: 450,
}

/** Labels that map timeline time → state machine state. */
export const phaseMarks = {
  blooming: timing.bloom.at,
  expanding: timing.growth.at,
}

/** Idle life once manifested. */
export const bloomLife = {
  rotationSpeed: 0.018, // rad / s
  breathe: 0.012,
  floatAmp: 0.05,
}

