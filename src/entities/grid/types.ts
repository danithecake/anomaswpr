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

export type PanZoomConfig = {
  rows: number // int
  cols: number // int
}

export type PanZoomLimits = {
  minScale: number
  maxScale: number
  initialScale: number
}

export type PanZoomCellSizeLimits = {
  minCellSize: number // px visible
  maxCellSize: number // px visible
}

export type WheelDeltaLike = {
  deltaY: number
  deltaMode: number
}

export type Scroll = {
  position: Position
  limit: Position
}

export type Viewport = {
  container: HTMLDivElement | null
  cols: number // int
  rows: number // int
  width: number // px
  height: number // px
  cell: number // px
}

export type GridCell = {
  id: string
  position: Position
  anomaly: boolean
  adjacentAnomalies: number // int
}

export type GridMatrix = GridCell[][]

export type GridDifficulty = 'beginner' | 'intermediate' | 'expert'

export type GridNavigationMode = 'scroll' | 'panzoom'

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
