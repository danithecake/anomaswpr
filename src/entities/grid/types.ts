export type Position = {
  col: number
  row: number
} // int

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
