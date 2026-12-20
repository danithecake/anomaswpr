import type { Grid as GridState } from './hooks'
import { Grid as GridComponent } from './ui'

export { useGrid } from './hooks'
export const Grid = GridComponent
export type Grid = GridState
export { generateGrid, revealArea } from './helpers'
export {
  $gameStatus,
  cellFlagRequestedEvent,
  cellRevealRequestedEvent,
  generateGridFx,
} from './model'
export {
  GRID_PRESETS,
  GRID_DIFFICULTIES,
  GRID_DEFAULT_DIFFICULTY,
} from './constants'
export { isGridDifficulty } from './helpers'
export type {
  Camera,
  CellState,
  GameStatus,
  GridCell,
  GridConfig,
  GridDifficulty,
  GridGenerationOptions,
  GridInteractionMode,
  GridMatrix,
  ViewportCellSizeLimits,
  ViewportConfig,
  ViewportLimits,
  Point,
  Position,
  Size,
} from './types'
