import type { ArtifactDefinition } from '../../engine/types'
import { SolsticeArtifact } from './SolsticeArtifact'
import { solsticeLife } from './config'
import { solsticeRuntime } from './runtime'

export const solstice: ArtifactDefinition = {
  id: 'solstice',
  number: '003',
  name: 'Solstice',
  subtitle: 'The Spell of Equilibrium',
  prompts: { cast: 'Touch to crystallise', release: 'Touch to still' },
  announcements: {
    DORMANT: 'A tiny frozen star floats in the dark, a golden spark trapped inside.',
    AWAKENING: 'The frozen star stirs.',
    CRYSTALLISING: 'Frost crystallises along the four diagonals.',
    SEPARATING: 'Golden light divides into four streams.',
    FORMING: 'Four celestial lanterns are forming.',
    IGNITING: 'The lanterns ignite one by one.',
    MANIFESTED: 'Fire and ice rest in equilibrium.',
    RETRACTING: 'The spell is returning to stillness.',
  },
  atmosphere: {
    background: '#02050a',
    core: '#081624',
    mist: [0.008, 0.016, 0.03],
    mistFine: [0.002, 0.004, 0.007],
    glow: [0.012, 0.022, 0.036],
    warm: [0.06, 0.04, 0.02],
    travelColor: '#cfeeff',
    travelColorAlt: '#ffd27a',
  },
  life: solsticeLife,
  fitRadius: 6.2,
  runtime: solsticeRuntime,
  Scene: SolsticeArtifact,
}
