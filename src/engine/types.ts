import type { ComponentType } from 'react'
import type { SpellDirector } from './SpellDirector'

/** Everything the engine hands an artifact each frame. */
export interface FrameContext {
  dt: number
  time: number
  pixelRatio: number
  aspect: number
}

/**
 * Atmosphere of an artifact's realm. Colours are sRGB hex; the mist / glow /
 * warm tints are linear RGB added on top of the dark ground.
 */
export interface Atmosphere {
  background: string
  core: string
  mist: [number, number, number]
  mistFine: [number, number, number]
  /** halo the manifested sculpture casts on its surroundings */
  glow: [number, number, number]
  /** warmth while the spell is gathering */
  warm: [number, number, number]
  /** colour of the motes it dissolves into when travelling */
  travelColor: string
  travelColorAlt: string
}

/** Idle life applied by the engine to the sculpture once manifested. */
export interface LifeSettings {
  rotationSpeed: number
  breathe: number
  floatAmp: number
}

/**
 * The live, per-artifact runtime: its state machine plus the few numbers the
 * shared engine needs to read every frame. Artifacts keep all geometry,
 * materials and choreography private.
 */
export interface ArtifactRuntime {
  director: SpellDirector
  /** 0 = dormant view, 1 = whole sculpture framed */
  dolly(): number
  /** idle-life amount (0 dormant … 1 manifested) */
  manifest(): number
  /** reduced-motion scale (1 normal) */
  motion(): number
  /** how strongly the spell is gathering, for the atmosphere */
  warmth(): number
  /** radius of the touch target right now */
  targetRadius(): number
  /** per-frame uniform upkeep — only called while the artifact is on stage */
  frame(ctx: FrameContext): void
}

export interface ArtifactDefinition {
  id: string
  /** collection number, e.g. "002" */
  number: string
  name: string
  subtitle: string
  prompts: { cast: string; release: string }
  /** screen-reader descriptions per state */
  announcements: Partial<Record<string, string>>
  atmosphere: Atmosphere
  life: LifeSettings
  /** world radius the camera frames when manifested */
  fitRadius: number
  runtime: ArtifactRuntime
  Scene: ComponentType
}
