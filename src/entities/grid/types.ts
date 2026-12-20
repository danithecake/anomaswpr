export type Position = {
  col: number
  row: number
} // int

export type Point = {
  x: number
  y: number
} // px

export type Size = {
  width: number
  height: number
} // px

export type Camera = {
  scale: number
  offset: Point
}

export type ViewportConfig = {
  rows: number // int
  cols: number // int
}

export type ViewportLimits = {
  minScale: number
  maxScale: number
  initialScale: number
}

export type ViewportCellSizeLimits = {
  minCellSize: number // px visible
  maxCellSize: number // px visible
}

export type WheelDeltaLike = {
  deltaY: number
  deltaMode: number
}

export type CellState = 'closed' | 'opened' | 'flagged'

export type GameStatus = 'playing' | 'won' | 'lost'

export type GridCell = {
  id: string
  position: Position
  anomaly: boolean
  adjacentAnomalies: number // int
  state: CellState
}

export type GridMatrix = GridCell[][]

export type GridDifficulty = 'beginner' | 'intermediate' | 'expert'

export type GridInteractionMode = 'pan' | 'reveal' | 'flag'

export type GridConfig = {
  rows: number // int
  cols: number // int
  anomalies: number // int
}

export type RandomSource = () => number

export type GridGenerationOptions = GridConfig & {
  firstClick: Position
  random?: RandomSource
}
