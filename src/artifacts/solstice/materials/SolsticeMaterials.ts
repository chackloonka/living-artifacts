import * as THREE from 'three'
import { lanternSpan, lanternStagger, palette } from '../config'
import { solsticeUniforms as U } from './uniforms'
import { frostFragment, frostVertex } from './glsl/frost'
import { flameFragment, flameVertex, lanternFragment, lanternVertex } from './glsl/lantern'
import { strandFragment, strandVertex } from './glsl/strand'
import {
  auroraFragment,
  auroraVertex,
  bubbleFragment,
  bubbleVertex,
  haloFragment,
  haloVertex,
  iceFragment,
  iceVertex,
  moteVertex,
  pointFragment,
  sparkleVertex,
} from './glsl/fx'

/**
 * Solstice materials: frost, lantern glass, golden energy. All share the same
 * uniform objects, so the choreography is a handful of GSAP tweens.
 */

const color = (hex: string) => new THREE.Color(hex)
const cache = new Map<string, THREE.Material>()
function cached<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined
  if (!m) {
    m = make()
    cache.set(key, m)
  }
  return m
}

const base = {
  uTime: U.uTime,
  uManifest: U.uManifest,
  uMotion: U.uMotion,
  uIgn: U.uIgn,
  uIgnPulse: U.uIgnPulse,
  uAurora: U.uAurora,
  uCoreFlash: U.uCoreFlash,
}

/** translucent, premultiplied, sorted after the opaque strands */
const glass = {
  transparent: true,
  depthWrite: false,
  premultipliedAlpha: true,
  side: THREE.DoubleSide,
} as const

const additive = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
} as const

export const getFrostMaterial = () =>
  cached('frost', () =>
    new THREE.ShaderMaterial({
      vertexShader: frostVertex,
      fragmentShader: frostFragment,
      uniforms: {
        ...base,
        uFrost: U.uFrost,
        uIce: U.uIce,
        uIcePale: U.uIcePale,
        uIceDeep: { value: color(palette.iceDeep) },
        uIceEdge: { value: color(palette.iceEdge) },
        uOpal: { value: color(palette.opal) },
        uGold: U.uGold,
      },
      ...glass,
    }),
  )

export const lanternDelay = (i: number) => i * lanternStagger

export const getLanternMaterial = (index: number, layer: 0 | 1) =>
  cached(`lantern-${index}-${layer}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: lanternVertex,
      fragmentShader: lanternFragment,
      uniforms: {
        ...base,
        uLanterns: U.uLanterns,
        uStreams: U.uStreams,
        uIndex: { value: index },
        uDelay: { value: lanternDelay(index) },
        uLayer: { value: layer },
        uCoral: { value: color(palette.coral) },
        uMagenta: { value: color(palette.magenta) },
        uPink: { value: color(palette.pink) },
        uLavender: { value: color(palette.lavender) },
        uCream: { value: color(palette.cream) },
        uGold: U.uGold,
      },
      ...glass,
    }),
  )

export const getFlameMaterial = (index: number) =>
  cached(`flame-${index}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: flameVertex,
      fragmentShader: flameFragment,
      uniforms: {
        ...base,
        uStreams: U.uStreams,
        uIndex: { value: index },
        uGold: U.uGold,
        uCream: { value: color(palette.cream) },
      },
      ...additive,
    }),
  )

export type StrandDrive = 'lanterns' | 'streams' | 'filigree'
const drive = (d: StrandDrive) => (d === 'lanterns' ? U.uLanterns : d === 'streams' ? U.uStreams : U.uFiligree)

export const getStrandMaterial = (d: StrandDrive) =>
  cached(`strand-${d}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: strandVertex,
      fragmentShader: strandFragment,
      uniforms: { ...base, uDrive: drive(d), uGold: U.uGold, uCream: { value: color(palette.cream) } },
      side: THREE.DoubleSide,
      ...(d === 'filigree' ? additive : {}),
    }),
  )

export const getIceMaterial = () =>
  cached('ice', () =>
    new THREE.ShaderMaterial({
      vertexShader: iceVertex,
      fragmentShader: iceFragment,
      uniforms: { ...base, uAwaken: U.uAwaken, uIce: U.uIce, uIcePale: U.uIcePale, uGold: U.uGold },
      ...additive,
    }),
  )

export const getHaloMaterial = () =>
  cached('halo', () =>
    new THREE.ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      uniforms: { ...base, uAwaken: U.uAwaken, uFrost: U.uFrost, uGold: U.uGold, uIce: U.uIce, uIcePale: U.uIcePale },
      ...additive,
    }),
  )

export const getBubbleMaterial = () =>
  cached('bubble', () =>
    new THREE.ShaderMaterial({
      vertexShader: bubbleVertex,
      fragmentShader: bubbleFragment,
      uniforms: {
        ...base,
        uFrost: U.uFrost,
        uIceEdge: { value: color(palette.iceEdge) },
        uIcePale: U.uIcePale,
        uGold: U.uGold,
      },
      ...additive,
    }),
  )

export const getMoteMaterial = () =>
  cached('motes', () =>
    new THREE.ShaderMaterial({
      vertexShader: moteVertex,
      fragmentShader: pointFragment,
      uniforms: {
        ...base,
        uAwaken: U.uAwaken,
        uScatter: U.uScatter,
        uOrbitPhase: U.uOrbitPhase,
        uPixelRatio: U.uPixelRatio,
        uSize: { value: 5.5 },
      },
      ...additive,
    }),
  )

export const getSparkleMaterial = () =>
  cached('sparkles', () =>
    new THREE.ShaderMaterial({
      vertexShader: sparkleVertex,
      fragmentShader: pointFragment,
      uniforms: { ...base, uFrost: U.uFrost, uPixelRatio: U.uPixelRatio, uSize: { value: 5 } },
      ...additive,
    }),
  )

export const getAuroraMaterial = () =>
  cached('aurora', () =>
    new THREE.ShaderMaterial({
      vertexShader: auroraVertex,
      fragmentShader: auroraFragment,
      uniforms: { ...base },
      ...additive,
    }),
  )

export { lanternSpan }
