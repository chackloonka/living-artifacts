import * as THREE from 'three'
import { composition as C, palette } from '../config'
import { jitter, mulberry32, type Rng } from '../../../shared/random'
import type { StemSpec } from '../../../shared/geometry/tube'

/**
 * Reconstruction of the hand-drawn mandala.
 *
 * The drawing is read as eight paisley "lobes" arranged at 22.5° + 45°·k and
 * mirrored in pairs, so every two neighbouring lobes form a heart whose cleft
 * points along a cardinal axis. Each lobe carries:
 *   – a main stem that rises along the cleft side, arches over the top and
 *     coils into a large volute (with a blue accent arc inside it),
 *   – a smaller counter-turning spiral near its base,
 *   – a dark-green pigtail tendril,
 *   – a sheaf of thin stems ending in a salmon bud,
 *   – a mint hook with a red seed floating outside,
 *   – a fan of orange / dark-red leaves on its outer side.
 * Diagonal gaps and heart clefts get shared leaves and hooks.
 *
 * Lobe-local coordinates: u = outward along the lobe axis, v = toward the
 * heart cleft, z = toward the viewer.
 */

export interface LeafSpec {
  pivot: THREE.Vector3
  /** in-plane rotation that maps leaf-local +y onto its direction */
  rotation: number
  length: number
  width: number
  bend: number
  tilt: number
  color: THREE.Color
  delay: number
  span: number
  seed: number
  /** 0..1 radial reach, used to sync with the energy pulse in the stems */
  reach: number
  phase: number
}

export interface DotSpec {
  position: THREE.Vector3
  size: number
  delay: number
  span: number
  color: THREE.Color
}

export interface LobeSpec {
  index: number
  order: number
  angle: number
  stems: StemSpec[]
  leaves: LeafSpec[]
  dots: DotSpec[]
}

export interface PetalSpec {
  rotation: number
  layer: 0 | 1
  delay: number
  seed: number
  length: number
  width: number
  z: number
  offset: number
}

export interface Composition {
  lobes: LobeSpec[]
  petals: PetalSpec[]
  centerStems: StemSpec[]
}

type UVZ = [number, number, number]

const deg = Math.PI / 180
const col = (hex: string) => new THREE.Color(hex)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Points of a spiral in lobe-local space. Angle measured in the (v, u) plane. */
function spiral(
  cu: number,
  cv: number,
  a0: number,
  a1: number,
  r0: number,
  r1: number,
  z0: number,
  z1: number,
  stepsPerTurn = 30,
): UVZ[] {
  const turns = Math.abs(a1 - a0) / 360
  const steps = Math.max(6, Math.ceil(turns * stepsPerTurn))
  const out: UVZ[] = []
  for (let i = 1; i <= steps; i++) {
    const f = i / steps
    const a = (a0 + (a1 - a0) * f) * deg
    const r = lerp(r0, r1, Math.pow(f, 0.85))
    out.push([cu + r * Math.sin(a), cv + r * Math.cos(a), lerp(z0, z1, f)])
  }
  return out
}

class LobeFrame {
  axis: THREE.Vector2
  cleft: THREE.Vector2
  cleftSign: number
  constructor(public angle: number, private scale: number) {
    this.axis = new THREE.Vector2(Math.cos(angle), Math.sin(angle))
    const cleftAngle = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2)
    this.cleftSign = Math.sign(cleftAngle - angle) || 1
    this.cleft = new THREE.Vector2(-Math.sin(angle), Math.cos(angle)).multiplyScalar(this.cleftSign)
  }
  point([u, v, z]: UVZ) {
    const s = this.scale
    return new THREE.Vector3(
      (this.axis.x * u + this.cleft.x * v) * s,
      (this.axis.y * u + this.cleft.y * v) * s,
      z,
    )
  }
  points(list: UVZ[]) {
    return list.map((p) => this.point(p))
  }
  /** rotation for an instanced surface pointing at `psi` from the axis (positive → cleft) */
  rotation(psiDeg: number) {
    const p = psiDeg * deg
    const dx = this.axis.x * Math.cos(p) + this.cleft.x * Math.sin(p)
    const dy = this.axis.y * Math.cos(p) + this.cleft.y * Math.sin(p)
    return Math.atan2(-dx, dy)
  }
  /** maps a "bend toward the cleft" amount to the leaf's local +x */
  bendSign(psiDeg: number) {
    const r = this.rotation(psiDeg)
    const xAxis = new THREE.Vector2(Math.cos(r), Math.sin(r))
    return Math.sign(xAxis.dot(this.cleft)) || 1
  }
}

function buildLobe(index: number, rng: Rng): LobeSpec {
  const v = C.variation
  const baseAngle = C.lobeStartAngle + (360 / C.lobeCount) * index
  const tmp = new LobeFrame(baseAngle * deg, 1)
  const angle = (baseAngle + tmp.cleftSign * C.lobeLean + jitter(rng, 1.2 * v)) * deg
  const scale = 1 + jitter(rng, 0.025 * v)
  const F = new LobeFrame(angle, scale)

  // radial choreography: clockwise from the upper-left lobe
  const order = (((112.5 - baseAngle) / 45) % 8 + 8) % 8
  const g0 = order * 0.035
  const phase = order / 8
  const even = index % 2 === 0

  const J = (a: number) => jitter(rng, a * v)
  const stems: StemSpec[] = []
  const leaves: LeafSpec[] = []
  const dots: DotSpec[] = []

  const stem = (
    pts: UVZ[],
    radius: (t: number) => number,
    color: string,
    delay: number,
    span: number,
    glow = 0.35,
  ) => {
    stems.push({
      points: F.points(pts),
      radius,
      color: col(color).offsetHSL(J(0.012), J(0.04), J(0.03)),
      delay: g0 + delay,
      span,
      seed: rng(),
      phase,
      glow,
    })
  }

  // ── main volute ────────────────────────────────────────────────────────
  const sc = [3.28 + J(0.05), -0.18 + J(0.03)] as const
  const main: UVZ[] = [
    [0.92, 0.02, -0.14],
    [1.45, 0.16, -0.06],
    [2.05, 0.37 + J(0.03), 0.04],
    [2.65, 0.56 + J(0.03), 0.12],
    [3.25, 0.64, 0.2],
    [3.76, 0.42, 0.25],
    [4.02 + J(0.05), -0.05, 0.28],
    [3.86, -0.56, 0.28],
    [3.45, -0.83, 0.27],
    [2.95, -0.76, 0.26],
    ...spiral(sc[0], sc[1], 235, 790 + J(25), 0.62, 0.08, 0.27, 0.62),
  ]
  stem(main, (t) => lerp(0.064, 0.014, Math.pow(t, 0.8)), palette.stem, 0, 0.6, 0.38)

  // blue crescent nested in the volute
  stem(
    spiral(sc[0], sc[1], 122, 242, 0.49, 0.45, 0.36, 0.34, 40),
    (t) => 0.007 + 0.036 * Math.pow(Math.sin(Math.PI * t), 0.75),
    palette.blueArc,
    0.44,
    0.28,
    0.55,
  )

  // ── counter-turning inner spiral ──────────────────────────────────────
  const ic = [2.28 + J(0.04), -0.42 + J(0.03)] as const
  stem(
    [
      [1.5, 0.19, -0.05],
      [1.82, 0.03, -0.01],
      [2.0, -0.23, 0.03],
      ...spiral(ic[0], ic[1], 303, 303 - 500 + J(30), 0.33, 0.06, 0.05, 0.3),
    ],
    (t) => lerp(0.036, 0.011, t) * Math.min(1, 0.35 + t * 12),
    palette.stem,
    0.17,
    0.36,
  )

  // ── dark pigtail tendril ──────────────────────────────────────────────
  const pc = [1.58, -0.5] as const
  stem(
    [
      [1.1, -0.17, -0.07],
      [1.32, -0.32, -0.05],
      [1.5, -0.4, -0.03],
      ...spiral(pc[0], pc[1], 40, 40 + 340, 0.11, 0.1, -0.02, 0.04, 22),
      [1.73, -0.58, 0.05],
      [1.9, -0.63, 0.05],
    ],
    (t) => lerp(0.02, 0.011, t),
    palette.tendril,
    0.12,
    0.26,
    0.25,
  )

  // ── sheaf of thin stems ending in a bud ───────────────────────────────
  const budTip: UVZ = [2.42, 0.2, 0.05]
  stem(
    [
      [1.12, 0.05, -0.08],
      [1.6, 0.1, -0.03],
      [2.05, 0.16, 0.02],
      budTip,
    ],
    (t) => lerp(0.016, 0.01, t),
    palette.stem,
    0.07,
    0.26,
  )
  stem(
    [
      [1.18, -0.05, -0.08],
      [1.62, -0.02, -0.04],
      [1.98, 0.05, 0.0],
      [2.2, 0.1, 0.02],
    ],
    (t) => lerp(0.012, 0.008, t),
    palette.stemDeep,
    0.1,
    0.22,
  )

  // ── mint hook + seed outside the lobe ─────────────────────────────────
  const hookStart: UVZ = [4.06, -1.1, 0.0]
  stem(
    [
      hookStart,
      [4.38, -1.02, 0.05],
      [4.57, -0.79, 0.08],
      [4.53, -0.56, 0.1],
      [4.39, -0.5, 0.11],
      [4.3, -0.6, 0.11],
    ],
    (t) => 0.005 + 0.012 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), 0.5),
    palette.mint,
    0.5,
    0.24,
    0.2,
  )
  dots.push({
    position: F.point([3.98, -1.15, 0.0]),
    size: 0.055,
    delay: g0 + 0.62,
    span: 0.12,
    color: col(palette.seedDot),
  })

  // cleft hook, one per heart
  if (!even) {
    stem(
      [
        [4.28, 1.5, 0.0],
        [4.62, 1.66, 0.04],
        [4.8, 1.93, 0.07],
        [4.7, 2.14, 0.08],
        [4.54, 2.08, 0.08],
      ],
      (t) => 0.005 + 0.012 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), 0.5),
      palette.mint,
      0.52,
      0.22,
      0.2,
    )
    dots.push({
      position: F.point([4.2, 1.44, 0.0]),
      size: 0.05,
      delay: g0 + 0.7,
      span: 0.12,
      color: col(palette.seedDot),
    })
  }

  // ── leaves ────────────────────────────────────────────────────────────
  const leaf = (
    pivot: UVZ,
    psi: number,
    length: number,
    width: number,
    bend: number,
    tilt: number,
    color: string,
    delay: number,
    span = 0.4,
  ) => {
    const p = psi + J(5)
    const reach = Math.hypot(pivot[0], pivot[1]) / 5
    leaves.push({
      pivot: F.point(pivot),
      rotation: F.rotation(p),
      length: length * (1 + J(0.1)),
      width: width * (1 + J(0.08)),
      bend: bend * F.bendSign(p),
      tilt: tilt + J(0.06),
      color: col(color).offsetHSL(J(0.015), J(0.05), J(0.04)),
      delay: g0 + delay,
      span,
      seed: rng(),
      reach,
      phase,
    })
  }

  const orange = () => (rng() > 0.45 ? palette.leafOrange : palette.leafVermilion)

  // bud at the tip of the sheaf
  leaf([budTip[0] - 0.02, budTip[1], 0.06], 3, 0.36, 0.1, 0.03, 0.25, palette.leafSalmon, 0.0, 0.3)
  // cleft leaf (pairs with the mirrored neighbour into a V)
  leaf([2.9, 0.88, -0.06], 12, 0.62, 0.16, 0.08, 0.16, palette.leafSalmon, 0.08)
  // fan on the outer side
  leaf([3.24, -1.12, -0.04], -6, 1.06, 0.2, 0.14, 0.2, orange(), 0.2)
  leaf([3.2, -1.16, -0.1], -24, 0.82, 0.19, -0.06, 0.3, palette.leafDark, 0.25)
  // crowning leaf beyond the volute
  leaf([4.15, 0.3, 0.05], 6, 0.96, 0.2, 0.12, 0.22, orange(), 0.3)

  // shared diagonal leaves (one lobe of each pair owns them)
  if (even) {
    const t = Math.tan(22.5 * deg)
    const onDiag = (r: number): UVZ => [r * Math.cos(22.5 * deg), -r * Math.cos(22.5 * deg) * t, 0]
    const inner = onDiag(2.42)
    const outer = onDiag(4.38)
    // psi of the diagonal direction, measured toward the cleft (negative = outer side)
    leaf([inner[0], inner[1], -0.12], -22.5, 0.7, 0.17, 0.06, 0.16, palette.leafSalmon, 0.1)
    leaf([outer[0], outer[1], 0.02], -22.5, 1.02, 0.21, -0.1, 0.24, orange(), 0.34)
    leaf([outer[0] - 0.55, outer[1] + 0.2, -0.14], -12, 0.66, 0.16, 0.05, 0.3, palette.leafDark, 0.3)
  }

  return { index, order, angle, stems, leaves, dots }
}

function buildPetals(rng: Rng): PetalSpec[] {
  const petals: PetalSpec[] = []
  const n = C.petalCount
  const v = C.variation
  for (let i = 0; i < n; i++) {
    // back layer: pointed petals, open first
    const a = (i / n) * Math.PI * 2 + jitter(rng, 0.02 * v)
    petals.push({
      rotation: a - Math.PI / 2,
      layer: 0,
      delay: ((i * 5) % n) / n * 0.2 + rng() * 0.03,
      seed: rng(),
      length: 1.22 * (1 + jitter(rng, 0.04 * v)),
      width: 0.36,
      z: 0.0,
      offset: 0.12,
    })
  }
  for (let i = 0; i < n; i++) {
    // front layer: rounded petals carrying the navy "eye"
    const a = ((i + 0.5) / n) * Math.PI * 2 + jitter(rng, 0.02 * v)
    petals.push({
      rotation: a - Math.PI / 2,
      layer: 1,
      delay: 0.16 + ((i * 7) % n) / n * 0.2 + rng() * 0.03,
      seed: rng(),
      length: 0.98 * (1 + jitter(rng, 0.04 * v)),
      width: 0.33,
      z: 0.1,
      offset: 0.07,
    })
  }
  return petals
}

function buildCenterStems(rng: Rng): StemSpec[] {
  const stems: StemSpec[] = []

  // lavender looped star — an 8-petal rose curve
  const rose: THREE.Vector3[] = []
  for (let i = 0; i <= 320; i++) {
    const th = (i / 320) * Math.PI * 2 + Math.PI / 8
    const r = 0.6 * Math.cos(4 * (th - Math.PI / 8))
    rose.push(new THREE.Vector3(r * Math.cos(th), r * Math.sin(th), 0.5 + Math.abs(r) * 0.12))
  }
  stems.push({
    points: rose,
    radius: () => 0.011,
    color: col(palette.lavender),
    delay: 0.32,
    span: 0.6,
    seed: rng(),
    phase: 0,
    glow: 0.7,
  })

  // fine radiating lines between the loops
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    const pts = [0.1, 0.3, 0.5, 0.68].map(
      (r) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.5 + r * 0.06),
    )
    stems.push({
      points: pts,
      radius: (t) => lerp(0.008, 0.004, t),
      color: col(palette.lavenderLine),
      delay: 0.38 + k * 0.012,
      span: 0.4,
      seed: rng(),
      phase: 0,
      glow: 0.9,
    })
  }

  // red spirograph rosette
  const ros: THREE.Vector3[] = []
  for (let i = 0; i <= 260; i++) {
    const t = (i / 260) * Math.PI * 2
    const x = 0.11 * Math.cos(t) + 0.075 * Math.cos(7 * t)
    const y = 0.11 * Math.sin(t) - 0.075 * Math.sin(7 * t)
    ros.push(new THREE.Vector3(x, y, 0.62))
  }
  stems.push({
    points: ros,
    radius: () => 0.013,
    color: col(palette.rosette),
    delay: 0.46,
    span: 0.5,
    seed: rng(),
    phase: 0,
    glow: 0.9,
  })
  return stems
}

let cached: Composition | null = null

export function getComposition(): Composition {
  if (cached) return cached
  const rng = mulberry32(C.seed)
  const lobes: LobeSpec[] = []
  for (let i = 0; i < C.lobeCount; i++) lobes.push(buildLobe(i, rng))
  cached = { lobes, petals: buildPetals(rng), centerStems: buildCenterStems(rng) }
  return cached
}

