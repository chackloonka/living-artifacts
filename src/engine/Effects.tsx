import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { useQuality } from './QualityContext'

/**
 * Post-processing kept deliberately restrained: bloom only catches what is
 * genuinely luminous (energy, tips, veins, the seed), a soft vignette and a
 * whisper of grain on capable devices.
 */
export function Effects() {
  const q = useQuality()
  const bloom = (
    <Bloom
      mipmapBlur
      intensity={0.9}
      luminanceThreshold={0.72}
      luminanceSmoothing={0.25}
      radius={0.72}
      levels={q.bloomLevels}
    />
  )
  if (q.grain) {
    return (
      <EffectComposer multisampling={q.multisampling}>
        {bloom}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.22} darkness={0.72} />
        <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.28} />
      </EffectComposer>
    )
  }
  return (
    <EffectComposer multisampling={q.multisampling}>
      {bloom}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.22} darkness={0.72} />
    </EffectComposer>
  )
}
