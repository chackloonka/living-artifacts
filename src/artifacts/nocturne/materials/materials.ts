import * as THREE from 'three'
import { palette } from '../config'
import { nocturneUniforms as U } from './uniforms'
import { wingFragment, wingVertex } from './glsl/wing'
import { lensFragment, lensVertex } from './glsl/lens'
import { bladeFragment, bladeVertex } from './glsl/blade'
import {
  haloFragment,
  haloVertex,
  particleVertex,
  planeVertex,
  pointFragment,
  starFragment,
  starVertex,
  threadFragment,
  threadVertex,
  waveFragment,
} from './glsl/fx'

/**
 * Material factories. Every material references the same uniform objects from
 * `nocturneUniforms`, so one GSAP tween updates all of them at once.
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

/** uniforms every shader with the Nocturne prelude needs */
const base = {
  uTime: U.uTime,
  uManifest: U.uManifest,
  uMotion: U.uMotion,
  uBeatPhase: U.uBeatPhase,
  uLivingPhase: U.uLivingPhase,
  uLivingWave: U.uLivingWave,
  uWaveB: U.uWaveB,
}

export const getWingMaterial = () =>
  cached('wing', () => {
    const m = new THREE.ShaderMaterial({
      vertexShader: wingVertex,
      fragmentShader: wingFragment,
      uniforms: {
        ...base,
        uWingsA: U.uWingsA,
        uWingsB: U.uWingsB,
        uRim: { value: color(palette.rim) },
        uRimLight: { value: color(palette.rimLight) },
        uMembrane: { value: color(palette.membrane) },
        uPink: { value: color(palette.membranePink) },
        uTurq: { value: color(palette.turquoise) },
        uTeal: { value: color(palette.teal) },
        uPeach: { value: color(palette.peach) },
        uVein: { value: color(palette.vein) },
        uGold: U.uGold,
      },
      side: THREE.DoubleSide,
    })
    m.alphaToCoverage = true
    return m
  })

export const getLensMaterial = () =>
  cached('lens', () => {
    const m = new THREE.ShaderMaterial({
      vertexShader: lensVertex,
      fragmentShader: lensFragment,
      uniforms: {
        ...base,
        uResonators: U.uResonators,
        uAwaken: U.uAwaken,
        uRose: { value: color(palette.lensRose) },
        uRoseDeep: { value: color(palette.lensRoseDeep) },
        uLavender: { value: color(palette.lensLavender) },
        uLavenderDeep: { value: color(palette.lensLavenderDeep) },
        uLattice: { value: color(palette.lattice) },
        uGold: U.uGold,
      },
      side: THREE.DoubleSide,
    })
    m.alphaToCoverage = true
    return m
  })

export const getBladeMaterial = () =>
  cached('blade', () =>
    new THREE.ShaderMaterial({
      vertexShader: bladeVertex,
      fragmentShader: bladeFragment,
      uniforms: { ...base, uStems: U.uStems, uGold: U.uGold },
      side: THREE.DoubleSide,
    }),
  )

export const getThreadMaterial = () =>
  cached('thread', () =>
    new THREE.ShaderMaterial({
      vertexShader: threadVertex,
      fragmentShader: threadFragment,
      uniforms: { ...base, uThreads: U.uThreads, uGold: U.uGold },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export const getStarMaterial = () =>
  cached('star', () =>
    new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      uniforms: {
        ...base,
        uAwaken: U.uAwaken,
        uGold: U.uGold,
        uGoldDeep: { value: color(palette.goldDeep) },
        uGoldPale: U.uGoldPale,
      },
    }),
  )

export const getHaloMaterial = () =>
  cached('halo', () =>
    new THREE.ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      uniforms: {
        ...base,
        uAwaken: U.uAwaken,
        uResonators: U.uResonators,
        uGold: U.uGold,
        uGoldPale: U.uGoldPale,
        uViolet: { value: color('#9b6bff') },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export type WaveKind = 'harmonic' | 'resonance' | 'living'

const livingAmp = { value: 0 }
/** the living waves only exist once manifested */
export const syncLivingAmp = () => (livingAmp.value = U.uManifest.value)

export const getWaveMaterial = (kind: WaveKind) =>
  cached(`wave-${kind}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: planeVertex,
      fragmentShader: waveFragment,
      uniforms: {
        ...base,
        uProgress: kind === 'harmonic' ? U.uWaveA : kind === 'resonance' ? U.uWaveB : U.uLivingWave,
        uAmp: kind === 'living' ? livingAmp : { value: 1 },
        uMaxRadius: { value: kind === 'harmonic' ? 4.2 : 7.2 },
        uStrength: { value: kind === 'harmonic' ? 0.4 : kind === 'resonance' ? 0.6 : 0.07 },
        uColor: { value: color(kind === 'resonance' ? palette.gold : '#b48cff') },
        uColorB: { value: color(kind === 'harmonic' ? palette.gold : '#c58dff') },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export const getParticleMaterial = () =>
  cached('particles', () =>
    new THREE.ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: pointFragment,
      uniforms: {
        ...base,
        uAwaken: U.uAwaken,
        uScatter: U.uScatter,
        uOrbitPhase: U.uOrbitPhase,
        uPixelRatio: U.uPixelRatio,
        uSize: { value: 6 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
