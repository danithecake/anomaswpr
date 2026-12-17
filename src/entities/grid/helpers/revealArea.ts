import type { GridMatrix, Position } from '../types'

const NEIGHBOR_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

const getCellKey = ({ row, col }: Position): string => `${row}:${col}`

export const revealArea = (grid: GridMatrix, start: Position): Position[] => {
  const startCell = grid[start.row]?.[start.col]

  if (!startCell || startCell.state !== 'closed' || startCell.anomaly) {
    return []
  }

  if (startCell.adjacentAnomalies > 0) {
    return [{ row: start.row, col: start.col }]
  }

  const positions: Position[] = []
  const included = new Set<string>()
  const visited = new Set<string>([getCellKey(start)])
  const queue: Position[] = [{ row: start.row, col: start.col }]

  const include = (position: Position) => {
    const key = getCellKey(position)

    if (!included.has(key)) {
      included.add(key)
      positions.push(position)
    }
  }

  let head = 0

  while (head < queue.length) {
    const current = queue[head]
    head += 1

    const currentCell = grid[current.row]?.[current.col]

    if (!currentCell) {
      continue
    }

    if (currentCell.state === 'closed') {
      include({ row: current.row, col: current.col })
    }

    for (const [rowOffset, colOffset] of NEIGHBOR_OFFSETS) {
      const row = current.row + rowOffset
      const col = current.col + colOffset
      const neighbor = grid[row]?.[col]

      if (!neighbor || neighbor.state === 'flagged' || neighbor.anomaly) {
        continue
      }

      if (neighbor.adjacentAnomalies === 0) {
        const key = getCellKey({ row, col })

        if (!visited.has(key)) {
          visited.add(key)
          queue.push({ row, col })
        }

        continue
      }

      include({ row, col })
    }
  }

  return positions
}
