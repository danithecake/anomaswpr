export type TPosition = {
  col: number
  row: number
} // int

export type TScroll = {
  position: TPosition
  limit: TPosition
}

export type TViewport = {
  container: HTMLDivElement | null
  cols: number // int
  rows: number // int
  width: number // px
  height: number // px
  cell: number // px
}

export type TCell = {
  id: string
  position: TPosition
  anomaly: boolean
  adjacentAnomalies: number // int
}

export type TGrid = TCell[][]

export type TGridDifficulty = 'beginner' | 'intermediate' | 'expert'

export type TGridConfig = {
  rows: number // int
  cols: number // int
  anomalies: number // int
}

export type TRandomSource = () => number

export type TGridGenerationOptions = TGridConfig & {
  firstClick: TPosition
  random?: TRandomSource
}
