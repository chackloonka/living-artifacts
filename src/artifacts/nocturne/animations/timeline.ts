import gsap from 'gsap'
import { timing as T } from '../config'
import type { NocturneUniforms } from '../materials/uniforms'

/** Non-uniform values the stage reads every frame. */
export const sceneParams = {
  dolly: 0,
}

/**
 * The Spell of Resonance as one reversible timeline.
 *
 *   dormant resonance → harmonic awakening → organic expansion →
 *   wing manifestation → resonance pulse → living state
 *
 * Played backwards it becomes the return to silence: threads dissolve,
 * membranes fold, stems retract, resonators collapse and the particles
 * spiral into the nucleus.
 */
export function buildResonanceTimeline(u: NocturneUniforms) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  const tween = (target: { value: number }, phase: { at: number; dur: number }, ease: string) =>
    tl.fromTo(target, { value: 0 }, { value: 1, duration: phase.dur, ease }, phase.at)

  // harmonic awakening — the core quickens, a harmonic ring rolls out
  tween(u.uAwaken, T.awaken, 'power2.in')
  tween(u.uWaveA, T.waveA, 'power2.out')
  tween(u.uScatter, T.scatter, 'power1.inOut')
  // organic expansion — resonators, then stems
  tween(u.uResonators, T.resonators, 'sine.inOut')
  tween(u.uStems, T.stems, 'sine.inOut')
  // wing manifestation — spikes extend, membranes unfold (per-wing rhythm in the shader)
  tween(u.uWingsA, T.wingsA, 'sine.inOut')
  tween(u.uWingsB, T.wingsB, 'sine.inOut')
  // resonance pulse — the great ring lights the threads
  tween(u.uWaveB, T.waveB, 'power1.out')
  tween(u.uThreads, T.threads, 'sine.inOut')
  // living state
  tween(u.uManifest, T.manifest, 'sine.inOut')

  tl.fromTo(sceneParams, { dolly: 0 }, { dolly: 1, duration: T.dolly.dur, ease: 'power2.inOut' }, T.dolly.at)
  return tl
}
