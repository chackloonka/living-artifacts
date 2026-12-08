import type { ArtifactDefinition } from '../engine/types'
import { bloom } from './bloom'
import { nocturne } from './nocturne'
import { solstice } from './solstice'

/**
 * The collection, in exhibition order. Adding an artwork means writing its
 * module under `artifacts/<id>/` and adding it here — nothing else changes.
 */
export const artifacts: ArtifactDefinition[] = [bloom, nocturne, solstice]
