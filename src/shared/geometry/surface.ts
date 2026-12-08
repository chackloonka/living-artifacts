import * as THREE from 'three'

/**
 * A parametric (s, w) grid shared by every petal and leaf. The actual shape —
 * outline, curvature, folding, curling — is computed in the vertex shader from
 * per-instance parameters, so one geometry serves the whole flower and every
 * leaf can unfold independently in a single draw call.
 *
 *  position.x = s ∈ [0, 1]   (base → tip)
 *  position.y = w ∈ [-1, 1]  (left edge → right edge)
 */
export function buildSurfaceGrid(segS: number, segW: number) {
  const g = new THREE.InstancedBufferGeometry()
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segS; i++) {
    // denser near the tip, where curling happens
    const s = 1 - Math.pow(1 - i / segS, 1.25)
    for (let j = 0; j <= segW; j++) {
      const w = (j / segW) * 2 - 1
      pos.push(s, w, 0)
    }
  }
  for (let i = 0; i < segS; i++) {
    for (let j = 0; j < segW; j++) {
      const a = i * (segW + 1) + j
      const b = a + segW + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  g.setIndex(idx)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

export function setInstanced(
  g: THREE.InstancedBufferGeometry,
  name: string,
  data: number[],
  itemSize: number,
) {
  g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data), itemSize))
}
