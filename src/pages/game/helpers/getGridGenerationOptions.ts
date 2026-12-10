import { GRID_PRESETS } from '@entities'
import type { GridDifficulty, GridGenerationOptions, Position } from '@entities'

export const getGridGenerationOptions = (
  difficulty: GridDifficulty,
  firstClick: Position
): GridGenerationOptions => ({
  ...GRID_PRESETS[difficulty],
  firstClick,
})
