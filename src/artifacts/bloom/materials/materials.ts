import * as THREE from 'three'
import { composition, palette } from '../config'
import { spellUniforms as U } from './uniforms'
import { pointFragment, sparkleVertex, stemFragment, stemVertex } from './glsl/stem'
import { petalFragment, petalVertex } from './glsl/petal'
import { leafFragment, leafVertex } from './glsl/leaf'
import {
  calyxFragment,
  calyxVertex,
  dotFragment,
  dotVertex,
  haloFragment,
  haloVertex,
  particleVertex,
  planeVertex,
  seedFragment,
  seedVertex,
  waveFragment,
} from './glsl/fx'

/**
 * Material factories. Every material references the *same* uniform objects
 * from `spellUniforms`, so a single GSAP tween updates all of them at once.
 * Materials are created once and cached.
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
}

export type StemDrive = 'growth' | 'bloom'
const driveUniform = (d: StemDrive) => (d === 'growth' ? U.uGrowth : U.uBloom)

export const getStemMaterial = (drive: StemDrive) =>
  cached(`stem-${drive}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: stemVertex,
      fragmentShader: stemFragment,
      uniforms: { ...base, uDrive: driveUniform(drive), uEnergy: U.uEnergy },
      side: THREE.DoubleSide,
    }),
  )

export const getSparkleMaterial = (drive: StemDrive) =>
  cached(`sparkle-${drive}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: sparkleVertex,
      fragmentShader: pointFragment,
      uniforms: {
        ...base,
        uDrive: driveUniform(drive),
        uPixelRatio: U.uPixelRatio,
        uSize: { value: 7 },
        uEnergy: U.uEnergy,
        uEnergyWarm: U.uEnergyWarm,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export const getPetalMaterial = (layer: 0 | 1) =>
  cached(`petal-${layer}`, () =>
    new THREE.ShaderMaterial({
      vertexShader: petalVertex,
      fragmentShader: petalFragment,
      uniforms: {
        ...base,
        uBloom: U.uBloom,
        uAwaken: U.uAwaken,
        uFront: { value: color(palette.petalFront) },
        uBack: { value: color(palette.petalBack) },
        uOutline: { value: color(palette.petalOutline) },
        uEye: { value: color(palette.petalEye) },
        uEyeRim: { value: color(palette.petalEyeRim) },
        uCore: { value: color(palette.core) },
      },
      side: THREE.DoubleSide,
      transparent: true,
    }),
  )

export const getLeafMaterial = () =>
  cached('leaf', () =>
    new THREE.ShaderMaterial({
      vertexShader: leafVertex,
      fragmentShader: leafFragment,
      uniforms: {
        ...base,
        uLeaves: U.uLeaves,
        uVein: { value: color(palette.leafVein) },
        uEnergyWarm: U.uEnergyWarm,
      },
      side: THREE.DoubleSide,
      transparent: true,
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
        uBloom: U.uBloom,
        uCore: { value: color(palette.core) },
        uOuter: { value: color(palette.coreOuter) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export const getSeedMaterial = () =>
  cached('seed', () =>
    new THREE.ShaderMaterial({
      vertexShader: seedVertex,
      fragmentShader: seedFragment,
      uniforms: {
        ...base,
        uAwaken: U.uAwaken,
        uBloom: U.uBloom,
        uCore: { value: color(palette.core) },
        uOuter: { value: color(palette.coreOuter) },
      },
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

export const getWaveMaterial = (key: 'wave' | 'wave2') =>
  cached(key, () =>
    new THREE.ShaderMaterial({
      vertexShader: planeVertex,
      fragmentShader: waveFragment,
      uniforms: {
        ...base,
        uProgress: key === 'wave' ? U.uWave : U.uWave2,
        uMaxRadius: { value: key === 'wave' ? 7.5 : 6.5 },
        uStrength: { value: key === 'wave' ? 0.6 : 0.35 },
        uColor: { value: color(key === 'wave' ? palette.coreOuter : palette.mint) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )

export const getCalyxMaterial = () =>
  cached('calyx', () =>
    new THREE.ShaderMaterial({
      vertexShader: calyxVertex,
      fragmentShader: calyxFragment,
      uniforms: {
        ...base,
        uGrowth: U.uGrowth,
        uBloom: U.uBloom,
        uStartAngle: { value: (composition.lobeStartAngle * Math.PI) / 180 },
        uColor: { value: color(palette.calyx) },
      },
      transparent: true,
      depthWrite: false,
    }),
  )

export const getDotMaterial = () =>
  cached('dots', () =>
    new THREE.ShaderMaterial({
      vertexShader: dotVertex,
      fragmentShader: dotFragment,
      uniforms: { ...base, uGrowth: U.uGrowth },
    }),
  )
