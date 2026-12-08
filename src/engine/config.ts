/** Settings shared by every artifact in the collection. */

/** Pointer & drag feel shared by every artifact. */
export const interaction = {
  parallax: { x: 0.9, y: 0.6 },
  dragLimit: 0.75, // rad
  dragReturn: 1.6, // spring speed back to rest
}

/** Travel between artifacts (seconds). */
export const travel = {
  /** the current artifact folds back into its core within about this long */
  retractWithin: 2.2,
  leave: 1.05,
  enter: 1.45,
  /** world units the core travels vertically when leaving / entering */
  distance: 7.5,
  /** ignore wheel input until it has been quiet this long after a move */
  wheelQuietMs: 380,
  wheelThreshold: 40,
  swipeMinPx: 60,
}

export type DeviceTier = 'high' | 'low'

export interface QualitySettings {
  tier: DeviceTier
  dpr: [number, number]
  particles: number
  tubeRadial: number
  tubeDensity: number // segments per world unit
  sparkleDensity: number // sparkles per world unit of stem
  petalGrid: [number, number]
  leafGrid: [number, number]
  bloomLevels: number
  multisampling: number
  grain: boolean
}

export const qualityPresets: Record<DeviceTier, QualitySettings> = {
  high: {
    tier: 'high',
    dpr: [1, 2],
    particles: 950,
    tubeRadial: 10,
    tubeDensity: 70,
    sparkleDensity: 9,
    petalGrid: [28, 14],
    leafGrid: [26, 10],
    bloomLevels: 8,
    multisampling: 4,
    grain: true,
  },
  low: {
    tier: 'low',
    dpr: [1, 1.5],
    particles: 420,
    tubeRadial: 7,
    tubeDensity: 40,
    sparkleDensity: 5,
    petalGrid: [18, 8],
    leafGrid: [16, 6],
    bloomLevels: 5,
    multisampling: 0,
    grain: false,
  },
}
