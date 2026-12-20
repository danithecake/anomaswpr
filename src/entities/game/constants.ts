import type { GridPreset } from '@entities/grid/@x/game'
import type { GameDifficulty } from './types'

export const GAME_DIFFICULTIES = [
  'beginner',
  'intermediate',
  'expert',
] as const satisfies readonly GameDifficulty[]

export const GAME_DEFAULT_DIFFICULTY: GameDifficulty = 'beginner'

export const GRID_PRESETS = {
  beginner: { rows: 9, cols: 9, anomalies: 10 },
  intermediate: { rows: 16, cols: 16, anomalies: 40 },
  expert: { rows: 16, cols: 30, anomalies: 99 },
} as const satisfies Record<GameDifficulty, GridPreset>
