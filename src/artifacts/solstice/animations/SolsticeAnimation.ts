import gsap from 'gsap'
import { igniteSlot, timing as T } from '../config'
import type { SolsticeUniforms } from '../materials/uniforms'

export const sceneParams = { dolly: 0 }

/**
 * The Spell of Equilibrium as one reversible timeline.
 *
 *   absolute stillness → crystallisation → energy separation →
 *   lantern formation → ignition → equilibrium
 *
 * Played backwards: the lanterns dim, membranes fold inward, ribs retract,
 * the golden nuclei travel back along the connectors, the crystal dissolves
 * into frost, the filigree fades, and the last spark is trapped once more in
 * the frozen star.
 */
export function buildEquilibriumTimeline(u: SolsticeUniforms) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  const tween = (target: { value: number }, phase: { at: number; dur: number }, ease: string) =>
    tl.fromTo(target, { value: 0 }, { value: 1, duration: phase.dur, ease }, phase.at)

  tween(u.uAwaken, T.awaken, 'power2.in')
  tween(u.uScatter, T.scatter, 'power1.inOut')
  // frost spreading across glass: quick at first, slowing as it matures
  tween(u.uFrost, T.frost, 'sine.out')
  tween(u.uStreams, T.streams, 'sine.inOut')
  tween(u.uLanterns, T.lanterns, 'sine.inOut')
  // four ignitions at an even, deliberate pace
  tween(u.uIgnite, T.ignite, 'none')
  tween(u.uFiligree, T.filigree, 'sine.inOut')
  tween(u.uManifest, T.manifest, 'sine.inOut')

  tl.fromTo(sceneParams, { dolly: 0 }, { dolly: 1, duration: T.dolly.dur, ease: 'power2.inOut' }, T.dolly.at)
  return tl
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/**
 * Derives each lantern's ignition from the timeline: the flame lights, a warm
 * pulse travels back to the crystal, the core flashes on arrival and an
 * aurora ring rolls outward. The fourth ignition is the strongest.
 */
export function deriveIgnition(u: SolsticeUniforms) {
  const ig = u.uIgnite.value
  const slot = igniteSlot
  let flash = 0
  for (let i = 0; i < 4; i++) {
    const q = Math.min(Math.max((ig - i * slot) / slot, 0), 1)
    const ign = smooth(0, 0.35, q)
    const pulse = q > 0.35 && q < 1 ? (q - 0.35) / 0.65 : -1
    const since = ig - (i + 1) * slot
    const aurora = since > 0 ? Math.min(since / 0.22, 1) : 0
    if (since >= 0) flash += Math.exp(-since * 22) * (i === 3 ? 1.5 : 1)
    u.uIgn.value.setComponent(i, ign)
    u.uIgnPulse.value.setComponent(i, pulse)
    u.uAurora.value.setComponent(i, aurora >= 1 ? 0 : aurora)
  }
  u.uCoreFlash.value = flash
}
