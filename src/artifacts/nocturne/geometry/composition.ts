import * as THREE from 'three'
import type { StemSpec } from '../../../shared/geometry/tube'
import { jitter, mulberry32, range } from '../../../shared/random'
import { composition as C, palette } from '../config'

/**
 * The mandala's layout. Everything is placed in a "lobe frame": u points out
 * along the wing's direction (22.5° + 45°·k), v points toward the nearest
 * cardinal cleft — so each pair of wings is a mirror image across its cleft,
 * exactly as drawn.
 */

const deg = THREE.MathUtils.degToRad

export interface Lobe {
  index: number
  angle: number
  /** +1 if the cleft is counter-clockwise of the lobe, −1 if clockwise */
  mirror: number
}

export function lobes(): Lobe[] {
  return Array.from({ length: C.wingCount }, (_, k) => ({
    index: k,
    angle: deg(C.wingStartAngle + 45 * k),
    mirror: k % 2 === 0 ? -1 : 1,
  }))
}

export function lobeToWorld(lobe: Lobe, u: number, v: number, z = 0) {
  const c = Math.cos(lobe.angle)
  const s = Math.sin(lobe.angle)
  return new THREE.Vector3(u * c - v * lobe.mirror * s, u * s + v * lobe.mirror * c, z)
}

/* ───────────────────────────── wings ───────────────────────────── */

/** per-instance (angle, mirror, delay, seed); they wake clockwise from the top */
export function wingInstances() {
  const rng = mulberry32(C.seed + 1)
  const order = [2, 1, 0, 7, 6, 5, 4, 3]
  const data: number[] = []
  for (const lobe of lobes()) {
    const j = order.indexOf(lobe.index)
    data.push(lobe.angle, lobe.mirror, j * 0.06, rng())
  }
  return data
}

/* ───────────────────────────── resonators ───────────────────────────── */

export function lensInstances() {
  const a: number[] = []
  const b: number[] = []
  const rng = mulberry32(C.seed + 2)
  for (let k = 0; k < 8; k++) {
    const cardinal = k % 2 === 0
    const angle = deg(45 * k)
    if (cardinal) {
      a.push(angle, 0.24, 1.08, 0.1)
      b.push(1, k * 0.015, 0.28, rng())
    } else {
      a.push(angle, 0.3, 1.62, 0.19)
      b.push(0, 0.16 + k * 0.015, 0.36, rng())
    }
  }
  return { a, b }
}

/* ───────────────────────────── stems ───────────────────────────── */

const bladeRadius = (w: number) => (t: number) =>
  0.004 + w * Math.pow(Math.max(Math.sin(Math.PI * Math.min(t * 1.08, 1)), 0), 0.65)

/** a curve through polar control points in the lobe frame */
function polarCurve(lobe: Lobe, r0: number, a0: number, r1: number, a1: number, bend: number, n = 6) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const s = i / n
    const e = s * s * (3 - 2 * s)
    const a = a0 + (a1 - a0) * (0.35 * s + 0.65 * e) + bend * Math.sin(Math.PI * s)
    const r = r0 + (r1 - r0) * s
    pts.push(lobeToWorld(lobe, r * Math.cos(a), r * Math.sin(a)))
  }
  return pts
}

export function bladeSpecs(): StemSpec[] {
  const rng = mulberry32(C.seed + 3)
  const specs: StemSpec[] = []
  const greens = [palette.stemDark, palette.stemMid, palette.stemLight].map((h) => new THREE.Color(h))

  for (const lobe of lobes()) {
    const n = C.bladesPerFan
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1)
      const dark = i % 2 === 1
      const r1 = dark ? range(rng, 1.9, 2.45) : range(rng, 2.55, 3.05)
      // fan out from the heart toward the wing base, the outermost close to the cleft
      const vEnd = -0.72 + 1.8 * f + jitter(rng, 0.06)
      const a1 = Math.atan2(vEnd, r1)
      const a0 = (f - 0.45) * 0.9
      // field lines: the fan bows outward on both flanks
      const bend = (0.1 + rng() * 0.12) * (f < 0.45 ? -1 : 1)
      const col = (dark ? greens[0] : rng() < 0.5 ? greens[1] : greens[2]).clone()
      col.offsetHSL(jitter(rng, 0.012), 0, jitter(rng, 0.03))
      specs.push({
        points: polarCurve(lobe, range(rng, 0.2, 0.34), a0, r1, a1, bend),
        radius: bladeRadius(dark ? range(rng, 0.03, 0.038) : range(rng, 0.036, 0.046)),
        color: col,
        delay: f * 0.12 + (dark ? 0 : 0.08) + rng() * 0.08,
        span: 0.62,
        seed: rng(),
        phase: lobe.index / 8,
        glow: 0,
        flatten: 0.3,
      })
    }
    // little dashes beside the claws
    for (let j = 0; j < 2; j++) {
      const s = lobeToWorld(lobe, 2.55 + 0.16 * j, -0.98 - 0.14 * j)
      const e = lobeToWorld(lobe, 2.83 + 0.16 * j, -1.06 - 0.14 * j)
      const m = s.clone().lerp(e, 0.5).add(lobeToWorld(lobe, 0, 0.03))
      specs.push({
        points: [s, m, e],
        radius: bladeRadius(0.022),
        color: greens[2].clone(),
        delay: 0.6 + j * 0.05,
        span: 0.3,
        seed: rng(),
        phase: lobe.index / 8,
        glow: 0,
        flatten: 0.3,
      })
    }
  }
  return specs
}

/* ───────────────────────────── threads ───────────────────────────── */

export function threadSpecs(): StemSpec[] {
  const rng = mulberry32(C.seed + 4)
  const specs: StemSpec[] = []
  const sage = new THREE.Color(palette.threadSage)
  const rose = new THREE.Color(palette.threadRose)
  const radius = () => 0.006

  // two interlaced squares — an eight-pointed star of faint lines through the wing bases
  for (let k = 0; k < 8; k++) {
    const a = deg(45 * k)
    const n = new THREE.Vector3(Math.cos(a), Math.sin(a), 0)
    const t = new THREE.Vector3(-n.y, n.x, 0)
    const d = 2.65
    const pts = [-1, -0.5, 0, 0.5, 1].map((s) =>
      n.clone().multiplyScalar(d - 0.12 * (1 - s * s)).addScaledVector(t, s * d),
    )
    specs.push({ points: pts, radius, color: sage, delay: rng() * 0.3, span: 0.7, seed: rng(), phase: 0, glow: 0 })
  }

  // rose lines that hug each wing's outer edge
  for (const lobe of lobes()) {
    const pts = [
      [3.0, -1.22],
      [3.55, -1.58],
      [4.35, -1.48],
      [4.95, -0.88],
      [5.25, 0.02],
    ].map(([u, v]) => lobeToWorld(lobe, u, v, -0.08))
    specs.push({ points: pts, radius, color: rose, delay: rng() * 0.3, span: 0.7, seed: rng(), phase: 0, glow: 0 })
  }
  return specs
}

/* ───────────────────────────── core ───────────────────────────── */

/** the golden four-pointed star at the heart */
export function starShape(outer = 0.34, inner = 0.075) {
  const shape = new THREE.Shape()
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const tip = new THREE.Vector2(Math.cos(a) * outer, Math.sin(a) * outer)
    const valley = new THREE.Vector2(Math.cos(a + Math.PI / 4) * inner, Math.sin(a + Math.PI / 4) * inner)
    if (i === 0) shape.moveTo(tip.x, tip.y)
    // concave flanks, like the drawn star
    const c1 = tip.clone().lerp(valley, 0.55).multiplyScalar(0.62)
    shape.quadraticCurveTo(c1.x, c1.y, valley.x, valley.y)
    const next = new THREE.Vector2(Math.cos(a + Math.PI / 2) * outer, Math.sin(a + Math.PI / 2) * outer)
    const c2 = next.clone().lerp(valley, 0.55).multiplyScalar(0.62)
    shape.quadraticCurveTo(c2.x, c2.y, next.x, next.y)
  }
  return shape
}
