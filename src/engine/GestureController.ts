import gsap from 'gsap'
import * as THREE from 'three'
import { interaction, travel } from './config'
import { collection, transit } from './navigation'

/**
 * One place that decides what a gesture means, so tapping, inspecting and
 * travelling never fight each other:
 *
 *  – tap (moves < 8 px)                → handled by the artwork's touch target
 *  – mouse drag / horizontal touch drag → tilt the sculpture to inspect depth
 *  – vertical touch swipe               → travel to the next / previous artifact
 *  – wheel / trackpad                   → travel, one step per gesture
 *  – ↑ ↓ / PageUp PageDown              → travel;  Space / Enter → cast / return
 */
export class GestureController {
  /** drag tilt the stage eases toward (radians) */
  readonly drag = { tx: 0, ty: 0, active: false }
  /** pointer position in −1..1 */
  readonly pointer = new THREE.Vector2()
  /** smoothed pointer used for parallax */
  readonly look = new THREE.Vector2()

  private start = { x: 0, y: 0, t: 0, lastX: 0, lastY: 0 }
  private pointerType = 'mouse'
  private axis: 'none' | 'h' | 'v' = 'none'
  private wheelAccum = 0
  private lastWheel = 0
  private wheelConsumed = false
  private cleanup: (() => void) | null = null

  constructor(private onToggle: () => void) {}

  attach(el: HTMLElement) {
    const down = (e: PointerEvent) => {
      this.drag.active = true
      this.pointerType = e.pointerType
      this.axis = 'none'
      this.start = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX, lastY: e.clientY }
    }

    const move = (e: PointerEvent) => {
      this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
      if (!this.drag.active) return
      const dx = e.clientX - this.start.x
      const dy = e.clientY - this.start.y
      const touch = this.pointerType !== 'mouse'

      if (this.axis === 'none' && Math.hypot(dx, dy) > 12) {
        this.axis = touch && Math.abs(dy) > Math.abs(dx) * 1.15 ? 'v' : 'h'
      }

      if (touch && this.axis === 'v') {
        // the realm follows the finger a little, like a page about to turn
        if (collection.isIdle) transit.pull = THREE.MathUtils.clamp(-dy * 0.006, -0.9, 0.9)
      } else if (this.axis !== 'none' || !touch) {
        const k = 3.2 / Math.min(window.innerWidth, window.innerHeight)
        const lim = interaction.dragLimit
        this.drag.ty = THREE.MathUtils.clamp(this.drag.ty + (e.clientX - this.start.lastX) * k, -lim, lim)
        this.drag.tx = THREE.MathUtils.clamp(this.drag.tx + (e.clientY - this.start.lastY) * k, -lim, lim)
      }
      this.start.lastX = e.clientX
      this.start.lastY = e.clientY
    }

    const up = (e: PointerEvent) => {
      if (!this.drag.active) return
      this.drag.active = false
      const dy = e.clientY - this.start.y
      const dx = e.clientX - this.start.x
      const dt = performance.now() - this.start.t
      if (this.axis === 'v') {
        const swipe = Math.abs(dy) > travel.swipeMinPx && (dt < 900 || Math.abs(dy) > 160)
        if (swipe && Math.abs(dy) > Math.abs(dx)) collection.navigate(dy < 0 ? 1 : -1)
        gsap.to(transit, { pull: 0, duration: 0.6, ease: 'elastic.out(1, 0.6)' })
      }
      this.axis = 'none'
    }

    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const now = performance.now()
      const quiet = now - this.lastWheel > travel.wheelQuietMs
      this.lastWheel = now
      if (quiet) {
        this.wheelAccum = 0
        this.wheelConsumed = false
      }
      if (this.wheelConsumed || !collection.isIdle) return
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
      this.wheelAccum += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      if (Math.abs(this.wheelAccum) > travel.wheelThreshold) {
        this.wheelConsumed = true // one journey per gesture, however long the inertia
        collection.navigate(this.wheelAccum > 0 ? 1 : -1)
      }
    }

    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const onButton = (document.activeElement as HTMLElement | null)?.tagName === 'BUTTON'
      switch (e.key) {
        case 'ArrowDown':
        case 'PageDown':
          e.preventDefault()
          collection.navigate(1)
          break
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          collection.navigate(-1)
          break
        case ' ':
        case 'Enter':
          if (onButton) return
          e.preventDefault()
          if (collection.isIdle) this.onToggle()
          break
      }
    }

    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    this.cleanup = () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }

  /** per-frame: spring the tilt back to rest and smooth the parallax */
  update(dt: number, motion: number) {
    if (!this.drag.active) {
      const k = Math.exp(-dt * interaction.dragReturn)
      this.drag.tx *= k
      this.drag.ty *= k
    }
    const par = motion > 0.5 ? 1 : 0.2
    this.look.x = THREE.MathUtils.damp(this.look.x, this.pointer.x * par, 2.2, dt)
    this.look.y = THREE.MathUtils.damp(this.look.y, this.pointer.y * par, 2.2, dt)
  }

  detach() {
    this.cleanup?.()
    this.cleanup = null
  }
}
