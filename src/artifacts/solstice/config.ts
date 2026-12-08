/**
 * Solstice — artistic parameters.
 *
 * The equilibrium of fire and ice: a frozen crystalline heart, four warm
 * celestial lanterns at the cardinal points. Palette, layout and
 * choreography live here.
 */

export const palette = {
  // ice
  ice: '#6fd0f4',
  icePale: '#d6f4ff',
  iceDeep: '#26a8e6',
  iceEdge: '#a8c8d6',
  opal: '#f2f8ff',

  // lanterns
  coral: '#f0645a',
  magenta: '#e04fd4',
  pink: '#f3a6d2',
  lavender: '#a48ee6',
  lavenderDeep: '#6c58c4',
  cream: '#ffe6a8',
  gold: '#ffc867',
  champagne: '#f6dca0',
  finial: '#a3382a',

  // connectors
  violet: '#3c2a74',
  violetBud: '#6166b8',

  // filigree
  steel: '#8fb3c4',
  steelFaint: '#6c8796',
  rose: '#d99ab8',
} as const

/** Composition (world units, lantern finials reach r ≈ 5.2). */
export const composition = {
  /** lantern axis: base (calyx) and outer tip */
  lanternBase: 1.45,
  lanternTip: 4.25,
  lanternWidth: 0.88,
  /** flattening of the lantern vessels toward the picture plane */
  lanternDepth: 0.55,
  frostLength: 3.9,
  seed: 20251221,
}

/**
 * Choreography (seconds at timeScale = 1). Returning plays it backwards:
 * lanterns dim, membranes fold, ribs retract, the golden nuclei travel back
 * along the connectors, the crystal dissolves into frost and everything
 * converges in the frozen star.
 */
export const timing = {
  awaken: { at: 0.0, dur: 2.0 },
  scatter: { at: 0.8, dur: 5.4 },
  frost: { at: 1.0, dur: 4.4 },
  streams: { at: 4.4, dur: 2.4 },
  lanterns: { at: 5.9, dur: 4.6 },
  ignite: { at: 10.2, dur: 4.2 },
  filigree: { at: 10.8, dur: 3.4 },
  manifest: { at: 13.4, dur: 1.8 },
  dolly: { at: 0.8, dur: 8.0 },
  castSpeed: 1,
  retractSpeed: 1.55,
  reducedMotionSpeed: 2.4,
  toggleCooldownMs: 450,
}

export const phaseMarks = {
  crystallising: timing.frost.at,
  separating: timing.streams.at,
  forming: timing.lanterns.at,
  igniting: timing.ignite.at,
}

/** lantern formation: each lantern starts this much later (in uLanterns units) */
export const lanternStagger = 0.15
export const lanternSpan = 0.55

/**
 * Ignition slots (in uIgnite units): lantern i ignites at i·slot, its pulse
 * reaches the core at (i + 1)·slot; the last ring has finished by 1.
 */
export const igniteSlot = 0.1875

export const solsticeLife = {
  rotationSpeed: 0.01,
  breathe: 0.008,
  floatAmp: 0.045,
}
