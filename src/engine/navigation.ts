import gsap from 'gsap'
import { artifacts } from '../artifacts/registry'
import { travel } from './config'

export type TravelPhase = 'idle' | 'retracting' | 'leaving' | 'entering'

export interface CollectionSnapshot {
  index: number
  phase: TravelPhase
}

/**
 * Numbers the stage reads every frame while travelling between realms.
 * Written by GSAP; never by React.
 */
export const transit = {
  from: 0,
  to: 0,
  /** +1 = towards the next artifact (content moves up), −1 = previous */
  dir: 1,
  /** 0 → 1 while the current core rises out of the realm */
  out: 0,
  /** 1 → 0 while the next core arrives */
  in: 0,
  /** atmosphere blend from `from` to `to` */
  mix: 0,
  /** vertical drift of the mist, accumulated across journeys */
  mistShift: 0,
  /** rubber-band offset when there is nowhere further to go */
  bump: 0,
  /** finger-following offset during a vertical touch gesture */
  pull: 0,
}

type Listener = () => void

/**
 * The collection: which artifact is on stage and the choreography of
 * travelling to another one —
 *   1. the current artifact folds back into its core,
 *   2. its core rises out of the realm and dissolves into motes,
 *   3. the atmosphere shifts,
 *   4. the next core arrives from the opposite side,
 *   5. it waits to be touched.
 */
class Collection {
  private snapshot: CollectionSnapshot = { index: 0, phase: 'idle' }
  private listeners = new Set<Listener>()
  private reduced = false

  getSnapshot = () => this.snapshot
  subscribe = (fn: Listener) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  get active() {
    return artifacts[this.snapshot.index]
  }

  get isIdle() {
    return this.snapshot.phase === 'idle'
  }

  setReducedMotion(reduced: boolean) {
    this.reduced = reduced
  }

  /** Start on a given artifact without travelling (deep links). */
  start(index: number) {
    const i = Math.max(0, Math.min(artifacts.length - 1, index))
    transit.from = transit.to = i
    this.set({ index: i, phase: 'idle' })
  }

  navigate(dir: 1 | -1) {
    if (!this.isIdle) return
    const target = this.snapshot.index + dir
    if (target < 0 || target >= artifacts.length) {
      this.bump(dir)
      return
    }
    void this.travelTo(target, dir)
  }

  goTo(index: number) {
    if (!this.isIdle || index === this.snapshot.index) return
    if (index < 0 || index >= artifacts.length) return
    void this.travelTo(index, index > this.snapshot.index ? 1 : -1)
  }

  private async travelTo(target: number, dir: 1 | -1) {
    const k = this.reduced ? 0.45 : 1
    const from = this.snapshot.index
    transit.from = from
    transit.to = target
    transit.dir = dir
    transit.out = 0
    transit.in = 0
    transit.mix = 0
    const mistBase = transit.mistShift

    this.set({ index: from, phase: 'retracting' })
    gsap.to(transit, { pull: 0, duration: 0.5, ease: 'power2.out' })
    await artifacts[from].runtime.director.retract(travel.retractWithin * k)

    this.set({ index: from, phase: 'leaving' })
    await gsap.to(transit, {
      out: 1,
      mix: 0.5,
      mistShift: mistBase + dir * 0.4,
      duration: travel.leave * k,
      ease: 'power2.in',
    })

    transit.in = 1
    this.set({ index: target, phase: 'entering' })
    await gsap.to(transit, {
      in: 0,
      mix: 1,
      mistShift: mistBase + dir * 0.8,
      duration: travel.enter * k,
      ease: 'power3.out',
    })

    transit.out = 0
    transit.mix = 0
    transit.from = target
    this.set({ index: target, phase: 'idle' })
  }

  private bump(dir: 1 | -1) {
    gsap.killTweensOf(transit, 'bump')
    gsap.fromTo(
      transit,
      { bump: 0 },
      { bump: dir, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1 },
    )
  }

  private set(next: CollectionSnapshot) {
    this.snapshot = next
    this.listeners.forEach((fn) => fn())
  }
}

export const collection = new Collection()
