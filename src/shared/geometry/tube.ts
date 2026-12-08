import * as THREE from 'three'
import type { Rng } from '../random'

/**
 * A botanical stem: a centripetal Catmull–Rom curve through hand-placed
 * control points, swept into a tube whose vertices remember the curve point
 * they belong to (aCenter) and their arc-length position (aT). The stem shader
 * uses those to grow the tube *along* its own path, taper the growing tip and
 * send energy pulses through it.
 */
export interface StemSpec {
  points: THREE.Vector3[]
  radius: (t: number) => number
  color: THREE.Color
  /** start of growth, in units of the driving uniform (0..1) */
  delay: number
  /** how much of the driving uniform the growth takes */
  span: number
  seed: number
  /** phase used to sync travelling energy pulses around the mandala */
  phase: number
  /** base emissive strength */
  glow: number
  /** squash the cross-section toward the picture plane (1 = round tube) */
  flatten?: number
}

interface BuiltCurve {
  spec: StemSpec
  curve: THREE.CatmullRomCurve3
  length: number
}

function buildCurves(specs: StemSpec[]): BuiltCurve[] {
  return specs.map((spec) => {
    const curve = new THREE.CatmullRomCurve3(spec.points, false, 'centripetal', 0.5)
    curve.arcLengthDivisions = Math.max(200, spec.points.length * 24)
    return { spec, curve, length: curve.getLength() }
  })
}

export function buildStemGeometry(specs: StemSpec[], radial: number, density: number) {
  const curves = buildCurves(specs)

  const position: number[] = []
  const normal: number[] = []
  const center: number[] = []
  const tArr: number[] = []
  const stem: number[] = []
  const len: number[] = []
  const glow: number[] = []
  const color: number[] = []
  const index: number[] = []

  const P = new THREE.Vector3()
  const n = new THREE.Vector3()
  let base = 0

  for (const { spec, curve, length } of curves) {
    const segs = Math.max(14, Math.ceil(length * density))
    const frames = curve.computeFrenetFrames(segs, false)

    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      curve.getPointAt(t, P)
      const N = frames.normals[i]
      const B = frames.binormals[i]
      const r = spec.radius(t)
      const flat = spec.flatten ?? 1
      for (let j = 0; j <= radial; j++) {
        const v = (j / radial) * Math.PI * 2
        const sin = Math.sin(v)
        const cos = -Math.cos(v)
        n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize()
        position.push(P.x + r * n.x, P.y + r * n.y, P.z + r * n.z * flat)
        if (flat !== 1) n.z /= flat
        n.normalize()
        normal.push(n.x, n.y, n.z)
        center.push(P.x, P.y, P.z)
        tArr.push(t)
        stem.push(spec.delay, spec.span, spec.seed, spec.phase)
        len.push(length)
        glow.push(spec.glow)
        color.push(spec.color.r, spec.color.g, spec.color.b)
      }
    }

    for (let i = 1; i <= segs; i++) {
      for (let j = 1; j <= radial; j++) {
        const a = base + (radial + 1) * (i - 1) + (j - 1)
        const b = base + (radial + 1) * i + (j - 1)
        const c = base + (radial + 1) * i + j
        const d = base + (radial + 1) * (i - 1) + j
        index.push(a, b, d, b, c, d)
      }
    }
    base += (segs + 1) * (radial + 1)
  }

  const g = new THREE.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(tArr, 1))
  g.setAttribute('aStem', new THREE.Float32BufferAttribute(stem, 4))
  g.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1))
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1))
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(color, 3))
  g.computeBoundingSphere()
  return g
}

/** Points scattered along the stems; they ignite as growth and pulses pass. */
export function buildSparkleGeometry(specs: StemSpec[], density: number, rng: Rng) {
  const curves = buildCurves(specs)
  const position: number[] = []
  const tArr: number[] = []
  const stem: number[] = []
  const len: number[] = []
  const rand: number[] = []
  const P = new THREE.Vector3()

  for (const { spec, curve, length } of curves) {
    const count = Math.max(2, Math.round(length * density))
    for (let i = 0; i < count; i++) {
      const t = rng()
      curve.getPointAt(t, P)
      const r = spec.radius(t) * 1.6
      const a = rng() * Math.PI * 2
      position.push(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, P.z + (rng() - 0.3) * r * 2)
      tArr.push(t)
      stem.push(spec.delay, spec.span, spec.seed, spec.phase)
      len.push(length)
      rand.push(rng(), rng())
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(tArr, 1))
  g.setAttribute('aStem', new THREE.Float32BufferAttribute(stem, 4))
  g.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1))
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rand, 2))
  g.computeBoundingSphere()
  return g
}
