import { getWaveMaterial } from '../materials/materials'

/**
 * Circular energy waves. The first rolls outward when the seed awakens; the
 * second, softer one marks full manifestation. Played backwards they become
 * waves contracting into the seed.
 */
export function EnergyPulse() {
  return (
    <group>
      <mesh material={getWaveMaterial('wave')} position={[0, 0, 0.05]} renderOrder={9}>
        <planeGeometry args={[16, 16]} />
      </mesh>
      <mesh material={getWaveMaterial('wave2')} position={[0, 0, -0.1]} renderOrder={9}>
        <planeGeometry args={[14, 14]} />
      </mesh>
    </group>
  )
}
