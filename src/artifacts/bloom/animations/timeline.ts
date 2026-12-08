import gsap from 'gsap'
import { timing as T } from '../config'
import type { SpellUniforms } from '../materials/uniforms'

/** Non-uniform values the scene reads every frame (camera dolly etc.). */
export const sceneParams = {
  /** 0 = intimate view of the seed, 1 = whole sculpture framed */
  dolly: 0,
}

/**
 * The whole spell is one reversible GSAP timeline. Casting plays it forward,
 * returning plays the very same timeline backwards — leaves curl, stems
 * retract along their curves, petals fold and particles spiral home in exact
 * reverse order, and interrupting at any moment is seamless.
 */
export function buildSpellTimeline(u: SpellUniforms) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })

  const tween = (
    target: { value: number },
    phase: { at: number; dur: number },
    ease: string,
  ) => tl.fromTo(target, { value: 0 }, { value: 1, duration: phase.dur, ease }, phase.at)

  // Phase 2 — awakening: energy gathers in the seed, a wave rolls outward
  tween(u.uAwaken, T.awaken, 'power2.in')
  tween(u.uWave, T.wave, 'power2.out')
  // Phase 3 — central bloom (per-petal stagger lives in the shader)
  tween(u.uBloom, T.bloom, 'sine.inOut')
  // Phase 4 — stems draw themselves along their curves
  tween(u.uGrowth, T.growth, 'sine.inOut')
  // Phase 5 — leaves manifest
  tween(u.uLeaves, T.leaves, 'sine.inOut')
  // particles leave the seed's orbit
  tween(u.uScatter, T.scatter, 'power1.inOut')
  // Phase 6 — full manifestation
  tween(u.uWave2, T.wave2, 'power1.out')
  tween(u.uManifest, T.manifest, 'sine.inOut')

  tl.fromTo(sceneParams, { dolly: 0 }, { dolly: 1, duration: T.dolly.dur, ease: 'power2.inOut' }, T.dolly.at)

  return tl
}
