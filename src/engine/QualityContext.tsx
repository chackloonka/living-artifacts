import { createContext, useContext } from 'react'
import { qualityPresets, type QualitySettings } from './config'

export const QualityContext = createContext<QualitySettings>(qualityPresets.high)
export const useQuality = () => useContext(QualityContext)

/**
 * Whether the artifact rendering this subtree is the one on stage. Hidden,
 * pre-warmed artifacts use it to skip their per-frame work.
 */
export const ArtifactActiveContext = createContext(true)
export const useArtifactActive = () => useContext(ArtifactActiveContext)
