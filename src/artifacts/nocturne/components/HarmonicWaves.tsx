import { getWaveMaterial } from '../materials/materials'

/** Octagonal rings: the awakening's harmonic, the great resonance pulse and the living pulses. */
export function HarmonicWaves() {
  return (
    <group position={[0, 0, -0.12]}>
      <mesh material={getWaveMaterial('harmonic')} renderOrder={4}>
        <planeGeometry args={[10, 10]} />
      </mesh>
      <mesh material={getWaveMaterial('resonance')} renderOrder={4}>
        <planeGeometry args={[17, 17]} />
      </mesh>
      <mesh material={getWaveMaterial('living')} renderOrder={4}>
        <planeGeometry args={[17, 17]} />
      </mesh>
    </group>
  )
}
