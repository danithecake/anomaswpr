import type { GridConfig, GridDifficulty } from './types'

export const CELL_SIZE = {
  min: 24,
  max: 32,
} as const // px

export const CELL_BOX = {
  gap: {
    outter: 2,
    inner: 1,
  },
  border: 1,
} as const // px

export const GRID_DIFFICULTIES = [
  'beginner',
  'intermediate',
  'expert',
] as const satisfies readonly GridDifficulty[]

export const GRID_DEFAULT_DIFFICULTY: GridDifficulty = 'beginner'

export const GRID_PRESETS = {
  beginner: { rows: 9, cols: 9, anomalies: 10 },
  intermediate: { rows: 16, cols: 16, anomalies: 40 },
  expert: { rows: 16, cols: 30, anomalies: 99 },
} as const satisfies Record<GridDifficulty, GridConfig>

export const GRID_BOX = {
  gap: {
    outter: 48,
    inner: 4,
  },
  border: 1,
} as const // px

export const GRID_SCROLL_INCREMENT = {
  base: 1,
  medium: 3,
} as const // int

// ADR-2: panzoom prototype geometry and gesture constants.
export const PANZOOM_CELL_VISIBLE_BASE = 40 // px
export const PANZOOM_CELL_VISIBLE_MIN = 24 // px
export const PANZOOM_CELL_VISIBLE_MAX = 64 // px
export const PANZOOM_CELL_OUTER_BASE =
  PANZOOM_CELL_VISIBLE_BASE + CELL_BOX.gap.outter * 2 // px
export const PANZOOM_MIN_SCALE =
  PANZOOM_CELL_VISIBLE_MIN / PANZOOM_CELL_VISIBLE_BASE
export const PANZOOM_MAX_SCALE =
  PANZOOM_CELL_VISIBLE_MAX / PANZOOM_CELL_VISIBLE_BASE
export const PANZOOM_ZOOM_STEP = 1.25
export const PANZOOM_WHEEL_SENSITIVITY = 0.0015
export const PANZOOM_SCENE_MARGIN = GRID_BOX.gap.outter // px
export const PANZOOM_GRID_FRAME_GUTTER =
  (GRID_BOX.border + GRID_BOX.gap.inner) * 2 + GRID_BOX.border * 2 // px
