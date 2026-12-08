type Timeline = ReturnType<typeof import('gsap').gsap.timeline>

/**
 * Every artifact moves through the same arc — dormant → transformation →
 * manifested → returning — but names its own intermediate phases.
 */
export type SpellState =
  | 'DORMANT'
  | 'AWAKENING'
  | 'BLOOMING'
  | 'EXPANDING'
  | 'MANIFESTING'
  | 'RESONATING'
  | 'CRYSTALLISING'
  | 'SEPARATING'
  | 'FORMING'
  | 'IGNITING'
  | 'MANIFESTED'
  | 'RETRACTING'

export interface PhaseMark {
  /** state while the playhead is at or after `at` (and before the next mark) */
  state: SpellState
  at: number
}

export interface DirectorOptions {
  /** the artifact's whole transformation as one reversible timeline */
  timeline: Timeline
  /** phases after AWAKENING, in timeline order */
  phases: PhaseMark[]
  castSpeed: number
  retractSpeed: number
  reducedMotionSpeed: number
  toggleCooldownMs: number
  /** writes the reduced-motion amount into the artifact's uniforms */
  onReducedMotion?: (reduced: boolean) => void
}

type Listener = (state: SpellState) => void

/**
 * The shared spell state machine.
 *
 *   DORMANT ──cast──▶ AWAKENING ─▶ …artifact phases… ─▶ MANIFESTED
 *      ▲                                                    │
 *      └──────────────────── RETRACTING ◀─────return────────┘
 *
 * State is derived from the timeline's playhead and direction, so it can
 * never disagree with what is on screen. A touch during a transition simply
 * reverses the spell.
 */
export class SpellDirector {
  readonly tl: Timeline
  private state: SpellState = 'DORMANT'
  private listeners = new Set<Listener>()
  private lastToggle = 0
  private reducedMotion = false

  constructor(private opts: DirectorOptions) {
    this.tl = opts.timeline
    this.tl.eventCallback('onUpdate', () => this.sync())
    this.tl.eventCallback('onComplete', () => this.sync())
    this.tl.eventCallback('onReverseComplete', () => this.sync())
  }

  getState = () => this.state

  subscribe = (fn: Listener) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  setReducedMotion(reduced: boolean) {
    this.reducedMotion = reduced
    this.opts.onReducedMotion?.(reduced)
  }

  /** The one interaction: cast when dormant, return when manifested. */
  toggle() {
    const now = performance.now()
    if (now - this.lastToggle < this.opts.toggleCooldownMs) return
    this.lastToggle = now

    const speed = this.reducedMotion ? this.opts.reducedMotionSpeed : 1
    const goingForward = this.state === 'DORMANT' || this.state === 'RETRACTING'
    if (goingForward) this.tl.timeScale(this.opts.castSpeed * speed).play()
    else this.tl.timeScale(this.opts.retractSpeed * speed).reverse()
    this.sync()
  }

  /**
   * Fold back into the core before travelling to another artifact. Resolves
   * once dormant, within roughly `within` seconds.
   */
  retract(within: number): Promise<void> {
    if (this.tl.time() <= 0.0001) {
      this.tl.pause(0)
      this.sync()
      return Promise.resolve()
    }
    return new Promise((resolve) => {
      const unsub = this.subscribe((s) => {
        if (s === 'DORMANT') {
          unsub()
          resolve()
        }
      })
      const speed = Math.max(this.opts.retractSpeed, this.tl.time() / within)
      this.tl.timeScale(speed).reverse()
      this.sync()
    })
  }

  /** Jump straight to a state (used by ?state= for art direction). */
  jump(to: 'DORMANT' | 'MANIFESTED') {
    this.tl.pause(to === 'DORMANT' ? 0 : this.tl.duration())
    this.sync()
  }

  private derive(): SpellState {
    const t = this.tl.time()
    const end = this.tl.duration()
    if (this.tl.isActive() && this.tl.reversed()) return 'RETRACTING'
    if (t <= 0.0001) return 'DORMANT'
    if (t >= end - 0.0001) return 'MANIFESTED'
    if (this.tl.reversed()) return 'RETRACTING'
    let state: SpellState = 'AWAKENING'
    for (const p of this.opts.phases) if (t >= p.at) state = p.state
    return state
  }

  private sync() {
    const next = this.derive()
    if (next === this.state) return
    this.state = next
    this.listeners.forEach((fn) => fn(next))
  }
}
