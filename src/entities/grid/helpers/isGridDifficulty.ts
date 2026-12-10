import { GRID_DIFFICULTIES } from '../constants'
import type { GridDifficulty } from '../types'

export const isGridDifficulty = (value: unknown): value is GridDifficulty =>
  typeof value === 'string' &&
  (GRID_DIFFICULTIES as readonly string[]).includes(value)
