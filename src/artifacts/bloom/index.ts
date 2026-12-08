import type { ArtifactDefinition } from '../../engine/types'
import { BloomArtifact } from './BloomArtifact'
import { bloomLife } from './config'
import { bloomRuntime } from './runtime'

export const bloom: ArtifactDefinition = {
  id: 'bloom',
  number: '001',
  name: 'Bloom',
  subtitle: 'The Art of Blooming',
  prompts: { cast: 'Touch to awaken', release: 'Touch to return' },
  announcements: {
    DORMANT: 'A glowing seed rests in the dark.',
    AWAKENING: 'The seed is awakening.',
    BLOOMING: 'The central flower is blooming.',
    EXPANDING: 'Stems and leaves are growing outward.',
    MANIFESTED: 'The botanical spell is fully manifested.',
    RETRACTING: 'The spell is returning to its seed.',
  },
  atmosphere: {
    background: '#020406',
    core: '#061017',
    mist: [0.006, 0.02, 0.02],
    mistFine: [0.0015, 0.004, 0.005],
    glow: [0.008, 0.026, 0.02],
    warm: [0.06, 0.05, 0.03],
    travelColor: '#56d9f0',
    travelColorAlt: '#8ff2c8',
  },
  life: bloomLife,
  fitRadius: 6.4,
  runtime: bloomRuntime,
  Scene: BloomArtifact,
}
