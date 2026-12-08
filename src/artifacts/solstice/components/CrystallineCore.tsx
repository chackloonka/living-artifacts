import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useArtifactActive } from '../../../engine/QualityContext'
import { getHaloMaterial, getIceMaterial } from '../materials/SolsticeMaterials'
import { solsticeUniforms as U } from '../materials/uniforms'

/**
 * The frozen star: layered translucent bipyramids crossing at the centre, a
 * small faceted heart, and a golden spark trapped inside. The cold shell and
 * the warm spark pulse on different clocks.
 */
export function CrystallineCore() {
  const active = useArtifactActive()
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    const point = new THREE.OctahedronGeometry(1, 0)
    const heart = new THREE.IcosahedronGeometry(1, 0)
    return { point, heart }
  }, [])
  useEffect(() => () => {
    geo.point.dispose()
    geo.heart.dispose()
  }, [geo])

  useFrame(() => {
    const g = group.current
    if (!active || !g) return
    const t = U.uTime.value
    const awaken = U.uAwaken.value
    const settle = U.uFrost.value
    const s = (1 + awaken * 0.45 - settle * 0.3) * (1 + U.uCoreFlash.value * 0.06)
    g.scale.setScalar(s)
    g.rotation.z = Math.sin(t * 0.17) * 0.06 * U.uMotion.value
    g.rotation.y = Math.sin(t * 0.23) * 0.25 * U.uMotion.value
  })

  const ice = getIceMaterial()
  const rays = [
    { a: 0, l: 0.5, w: 0.085 },
    { a: Math.PI / 2, l: 0.5, w: 0.085 },
    { a: Math.PI / 4, l: 0.36, w: 0.07 },
    { a: (3 * Math.PI) / 4, l: 0.36, w: 0.07 },
  ]
  return (
    <group position={[0, 0, 0.18]}>
      <group ref={group}>
        {rays.map((r, k) => (
          <mesh key={k} geometry={geo.point} material={ice} rotation={[0, 0, r.a]} scale={[r.l, r.w, r.w * 0.8]} renderOrder={9} />
        ))}
        <mesh geometry={geo.heart} material={ice} scale={0.11} rotation={[0.4, 0.3, 0.2]} renderOrder={9} />
        <mesh geometry={geo.heart} material={ice} scale={0.17} rotation={[1.1, 0.7, 0.5]} renderOrder={9} />
      </group>
      <Billboard>
        <mesh material={getHaloMaterial()} renderOrder={10}>
          <planeGeometry args={[2.6, 2.6]} />
        </mesh>
      </Billboard>
    </group>
  )
}
