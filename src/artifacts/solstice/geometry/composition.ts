import * as THREE from 'three'
import type { StemSpec } from '../../../shared/geometry/tube'
import { mulberry32, range, type Rng } from '../../../shared/random'
import { composition as C, lanternSpan, lanternStagger, palette } from '../config'

/**
 * Solstice layout. Lanterns sit on the cardinal points and are indexed in the
 * order they form and ignite — clockwise from the top. Frost arms run along
 * the diagonals. Lantern pieces are built in lantern-local space (x = outward)
 * so each lantern can sway on its own.
 */

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)
const col = (hex: string) => new THREE.Color(hex)

/** lantern i's direction: top, right, bottom, left */
export const LANTERN_ANGLES = [Math.PI / 2, 0, -Math.PI / 2, Math.PI]

/** diagonal frost arms; alternate arms lean toward / away from the viewer */
export const ARMS = [45, 135, 225, 315].map((d, k) => ({
  angle: (d * Math.PI) / 180,
  depth: k % 2 === 0 ? 1 : -1,
  seed: (k + 1) * 0.173,
}))

/* ───────────────────────────── lanterns ───────────────────────────── */

export function hwProfile(s: number) {
  const x = Math.min(Math.max(s, 0), 1)
  return C.lanternWidth * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(x, 1.6)), 0), 0.7)
}
const uAt = (s: number) => C.lanternBase + (C.lanternTip - C.lanternBase) * s

/** a sub-stage of lantern i's formation, mapped into uLanterns units */
function stage(i: number, from: number, to: number) {
  return { delay: i * lanternStagger + from * lanternSpan, span: (to - from) * lanternSpan }
}

const thin = (r: number) => () => r
const leaf = (w: number) => (t: number) => 0.004 + w * Math.pow(Math.max(Math.sin(Math.PI * t), 0), 0.6)

/** golden filaments, lavender ribs, violet calyx and the ornamental finial of lantern i */
export function lanternStrands(i: number): StemSpec[] {
  const rng = mulberry32(C.seed + 10 + i)
  const specs: StemSpec[] = []
  const S = (n: number, a = 0.04, b = 0.93) => Array.from({ length: n }, (_, k) => a + ((b - a) * k) / (n - 1))
  const gold = col(palette.champagne)

  // 1 — golden filaments establish the structure
  const fil = (pts: THREE.Vector3[], k: number) =>
    specs.push({ points: pts, radius: thin(0.007), color: gold, ...stage(i, 0.02 + k * 0.03, 0.4), seed: rng(), phase: i, glow: 1 })
  fil([V(uAt(0.0), 0), V(uAt(0.5), 0, 0.02), V(uAt(0.92), 0)], 0)
  ;[-0.5, -0.22, 0.22, 0.5].forEach((f, k) =>
    fil(S(8).map((s) => V(uAt(s), hwProfile(s) * f * 0.62, hwProfile(s) * 0.08)), k + 1),
  )
  // crossing filaments: the lattice inside the vessel
  ;[1, -1].forEach((m, k) =>
    fil(S(9, 0.08, 0.88).map((s) => V(uAt(s), m * hwProfile(s) * 0.4 * Math.sin(Math.PI * (s - 0.5)), hwProfile(s) * 0.15)), k + 4),
  )

  // 2 — lavender ribs grow around them (meridians of the inner membrane)
  ;[15, 50, 90, 130, 165].forEach((deg, k) => {
    const th = (deg * Math.PI) / 180
    specs.push({
      points: S(10, 0.02, 0.97).map((s) =>
        V(uAt(s), hwProfile(s) * 0.8 * Math.cos(th), hwProfile(s) * 0.8 * C.lanternDepth * 0.9 * Math.sin(th)),
      ),
      radius: thin(k === 2 ? 0.012 : 0.015),
      color: col(k % 2 === 0 ? palette.lavender : palette.lavenderDeep),
      ...stage(i, 0.2 + k * 0.03, 0.62),
      seed: rng(),
      phase: i,
      glow: 0,
    })
  })

  // the violet calyx cradling the base
  const bud = col(palette.violetBud)
  ;[
    [V(1.3, 0), V(1.75, 0, 0.03), V(2.2, 0)],
    [V(1.38, 0.02), V(1.7, 0.16, 0.02), V(2.0, 0.3)],
    [V(1.38, -0.02), V(1.7, -0.16, 0.02), V(2.0, -0.3)],
  ].forEach((pts, k) =>
    specs.push({
      points: pts,
      radius: leaf(k === 0 ? 0.11 : 0.085),
      color: bud,
      ...stage(i, 0.0 + k * 0.04, 0.3),
      seed: rng(),
      phase: i,
      glow: 0,
      flatten: 0.35,
    }),
  )

  // 5 — the ornamental finial: a tiny lace cage beyond the tip
  const fin = col(palette.finial)
  const u0 = C.lanternTip + 0.02
  for (let k = 0; k < 6; k++) {
    const th = (k / 6) * Math.PI * 2
    specs.push({
      points: S(9, 0, 1).map((t) => {
        const r = 0.19 * Math.pow(Math.max(Math.sin(Math.PI * t), 0), 0.8)
        return V(u0 + 0.9 * t, r * Math.cos(th), r * Math.sin(th) * 0.8)
      }),
      radius: thin(0.006),
      color: fin,
      ...stage(i, 0.8 + k * 0.015, 1.0),
      seed: rng(),
      phase: i,
      glow: 0,
    })
  }
  specs.push({
    points: [V(u0 - 0.06, 0.07), V(u0 + 0.02, 0), V(u0 - 0.06, -0.07)],
    radius: thin(0.014),
    color: fin,
    ...stage(i, 0.78, 0.9),
    seed: rng(),
    phase: i,
    glow: 0,
  })
  specs.push({
    points: [V(u0 + 0.88, 0), V(u0 + 0.98, 0.04), V(u0 + 1.02, 0)],
    radius: thin(0.009),
    color: fin,
    ...stage(i, 0.95, 1.0),
    seed: rng(),
    phase: i,
    glow: 0,
  })
  return specs
}

/* ───────────────────────────── connectors & streams ───────────────────────────── */

function onCardinal(i: number, u: number, v: number, z = 0) {
  const a = LANTERN_ANGLES[i]
  return V(u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), z)
}

/** two dark violet strands twisting around each golden stream */
export function connectorSpecs(): StemSpec[] {
  const rng = mulberry32(C.seed + 20)
  const specs: StemSpec[] = []
  const violet = col(palette.violet)
  for (let i = 0; i < 4; i++) {
    for (let h = 0; h < 2; h++) {
      const pts: THREE.Vector3[] = []
      for (let k = 0; k <= 36; k++) {
        const t = k / 36
        const u = 0.26 + t * 1.12
        const ph = t * Math.PI * 2 * 3 + h * Math.PI
        const r = 0.032 * (0.6 + 0.4 * Math.sin(Math.PI * t))
        pts.push(onCardinal(i, u, Math.cos(ph) * r, Math.sin(ph) * r))
      }
      specs.push({ points: pts, radius: thin(0.011), color: violet, delay: 0.15 + h * 0.05, span: 0.75, seed: rng(), phase: i, glow: 0 })
    }
  }
  return specs
}

/** the golden light dividing into four streams along the cardinals */
export function streamSpecs(): StemSpec[] {
  const rng = mulberry32(C.seed + 21)
  return [0, 1, 2, 3].map((i) => ({
    points: [onCardinal(i, 0.1, 0), onCardinal(i, 0.8, 0, 0.01), onCardinal(i, 1.62, 0)],
    radius: thin(0.011),
    color: col(palette.gold),
    delay: 0,
    span: 0.88,
    seed: rng(),
    phase: i,
    glow: 1,
  }))
}

/* ───────────────────────────── filigree ───────────────────────────── */

export function filigreeSpecs(): StemSpec[] {
  const rng = mulberry32(C.seed + 30)
  const specs: StemSpec[] = []
  const steel = col(palette.steel)
  const faint = col(palette.steelFaint)
  const rose = col(palette.rose)
  const strokes = [
    [[2.9, 0.55], [3.3, 1.1], [3.7, 1.6], [4.05, 1.95]],
    [[3.3, 0.35], [3.9, 0.75], [4.3, 1.25], [4.4, 1.7]],
    [[2.6, 0.95], [2.9, 1.35], [3.0, 1.9], [2.85, 2.3]],
  ]
  const feathers = [
    [[3.6, 0.15], [4.6, 0.45], [5.6, 0.95]],
    [[3.9, -0.05], [5.0, 0.1], [6.0, 0.35]],
  ]
  for (const arm of ARMS) {
    const e1 = V(Math.cos(arm.angle), Math.sin(arm.angle))
    const e2 = V(-e1.y, e1.x)
    const at = (u: number, v: number, z: number) => e1.clone().multiplyScalar(u).addScaledVector(e2, v).setZ(z)
    for (const m of [1, -1]) {
      strokes.forEach((s) => {
        const z = range(rng, -0.35, 0.35)
        specs.push({
          points: s.map(([u, v], j) => at(u, v * m, z + j * 0.05)),
          radius: thin(0.007),
          color: steel,
          delay: rng() * 0.35,
          span: 0.6,
          seed: rng(),
          phase: -1,
          glow: 2,
        })
      })
      feathers.forEach((s) =>
        specs.push({
          points: s.map(([u, v]) => at(u, v * m, range(rng, -0.4, 0.2))),
          radius: thin(0.005),
          color: faint,
          delay: 0.2 + rng() * 0.3,
          span: 0.5,
          seed: rng(),
          phase: -1,
          glow: 2,
        }),
      )
    }
  }
  // faint rose arcs around each lantern, open toward the heart
  for (let i = 0; i < 4; i++) {
    const pts: THREE.Vector3[] = []
    for (let k = 0; k <= 16; k++) {
      const a = (-150 + (300 * k) / 16) * (Math.PI / 180)
      pts.push(onCardinal(i, 3.0 + Math.cos(a) * 1.45, Math.sin(a) * 1.15, -0.25))
    }
    specs.push({ points: pts, radius: thin(0.005), color: rose, delay: 0.3 + rng() * 0.2, span: 0.55, seed: rng(), phase: -1, glow: 2 })
  }
  return specs
}

/* ───────────────────────────── frost sampling ───────────────────────────── */

/** must mirror TH[] in glsl/frost.ts — base u, length, angle, base radius */
const THORNS: [number, number, number, number][] = [
  [0.35, 0.5, 1.22, 0.12],
  [0.85, 0.8, 0.91, 0.15],
  [1.35, 1.1, 0.77, 0.17],
  [1.85, 1.0, 0.66, 0.15],
  [2.35, 0.85, 0.56, 0.13],
  [2.8, 0.62, 0.47, 0.1],
  [3.2, 0.4, 0.38, 0.07],
]

function armToWorld(arm: (typeof ARMS)[number], u: number, v: number) {
  const c = Math.cos(arm.angle)
  const s = Math.sin(arm.angle)
  const z = arm.depth * 0.38 * (Math.max(u, 0) / C.frostLength) ** 2 + 0.07 * (1 - Math.min(Math.abs(v) / 0.6, 1)) - 0.05
  return V(u * c - v * s, u * s + v * c, z + 0.01)
}

/** a random point inside an arm, with its growth-path length */
function sampleArm(rng: Rng): [number, number, number] {
  const side = rng() < 0.5 ? 1 : -1
  if (rng() < 0.35) {
    const u = rng() * (C.frostLength - 0.3)
    const w = 0.5 * Math.pow(1 - u / C.frostLength, 0.9)
    return [u, side * (rng() * 2 - 1) * w * 0.8, u]
  }
  const [bu, L, ang, r] = THORNS[Math.floor(rng() * THORNS.length)]
  const h = rng()
  const j = (rng() * 2 - 1) * r * Math.pow(1 - h, 1.25) * 0.8
  const u = bu + Math.cos(ang) * L * h - Math.sin(ang) * j
  const v = Math.sin(ang) * L * h + Math.cos(ang) * j
  return [u, side * v, bu + h * L * 1.1]
}

/** frost sparkles that ride the crystallisation front */
export function frostSparkles(count: number) {
  const rng = mulberry32(C.seed + 40)
  const pos: number[] = []
  const g: number[] = []
  for (let n = 0; n < count; n++) {
    const arm = ARMS[n % 4]
    const [u, v, path] = sampleArm(rng)
    const p = armToWorld(arm, u, v)
    pos.push(p.x, p.y, p.z)
    g.push(path, rng())
  }
  return { pos, g }
}

/** small spherical inclusions: rows beside the connectors, pairs along the arms */
export function inclusions() {
  const rng = mulberry32(C.seed + 50)
  const inc: number[] = []
  const t: number[] = []
  for (let i = 0; i < 4; i++) {
    for (const side of [1, -1]) {
      ;[0.5, 0.76, 1.02, 1.3].forEach((u, k) => {
        const p = onCardinal(i, u, side * (0.2 + 0.03 * Math.sin(k * 2.0)), 0.04)
        inc.push(p.x, p.y, p.z, range(rng, 0.045, 0.065) * (1 - k * 0.08))
        t.push(u * 0.9, rng())
      })
    }
  }
  for (const arm of ARMS) {
    for (const side of [1, -1]) {
      ;[
        [0.75, 0.22],
        [1.15, 0.3],
        [1.6, 0.2],
        [2.05, 0.24],
      ].forEach(([u, v]) => {
        const p = armToWorld(arm, u, side * v)
        inc.push(p.x, p.y, p.z + 0.03, range(rng, 0.04, 0.06))
        t.push(u, rng())
      })
    }
  }
  return { inc, t }
}
