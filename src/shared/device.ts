import { qualityPresets, type QualitySettings } from '../engine/config'

export function detectQuality(): QualitySettings {
  if (typeof window === 'undefined') return qualityPresets.high
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const small = Math.min(window.innerWidth, window.innerHeight) < 700
  const cores = navigator.hardwareConcurrency ?? 8
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const low = coarse || small || cores <= 4 || mem <= 4
  return low ? qualityPresets.low : qualityPresets.high
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
