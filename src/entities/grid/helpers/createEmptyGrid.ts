import type { GridCell, GridConfig, GridMatrix } from '../types'

export const createEmptyGrid = ({
  rows,
  cols,
}: Pick<GridConfig, 'rows' | 'cols'>): GridMatrix =>
  Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col): GridCell => ({
      id: `${row}:${col}`,
      position: { col, row },
      anomaly: false,
      adjacentAnomalies: 0,
      state: 'closed',
    }))
  )
