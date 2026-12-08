import type { ArtifactDefinition } from '../../engine/types'
import { NocturneArtifact } from './NocturneArtifact'
import { nocturneLife } from './config'
import { nocturneRuntime } from './runtime'

export const nocturne: ArtifactDefinition = {
  id: 'nocturne',
  number: '002',
  name: 'Nocturne',
  subtitle: 'The Spell of Resonance',
  prompts: { cast: 'Touch to resonate', release: 'Touch to silence' },
  announcements: {
    DORMANT: 'A golden star rests in silence.',
    AWAKENING: 'The star begins to resonate.',
    EXPANDING: 'Resonators and stems grow out of the core.',
    MANIFESTING: 'Eight nocturnal wings are unfolding.',
    RESONATING: 'A resonance pulse travels through the threads.',
    MANIFESTED: 'The spell of resonance is alive.',
    RETRACTING: 'The resonance is returning to silence.',
  },
  atmosphere: {
    background: '#040209',
    core: '#120818',
    mist: [0.02, 0.006, 0.022],
    mistFine: [0.004, 0.0015, 0.005],
    glow: [0.03, 0.012, 0.03],
    warm: [0.07, 0.045, 0.02],
    travelColor: '#ffc45c',
    travelColorAlt: '#b48cff',
  },
  life: nocturneLife,
  fitRadius: 6.1,
  runtime: nocturneRuntime,
  Scene: NocturneArtifact,
}
