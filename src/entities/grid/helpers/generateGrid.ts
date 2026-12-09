import type { GridMatrix, GridGenerationOptions } from '../types'

const assertInteger = (value: number, name: string): void => {
  if (!Number.isInteger(value)) {
    throw new RangeError(`${name} must be an integer, received ${value}`)
  }
}

const assertPositive = (value: number, name: string): void => {
  assertInteger(value, name)

  if (value <= 0) {
    throw new RangeError(`${name} must be greater than 0, received ${value}`)
  }
}

const assertNonNegative = (value: number, name: string): void => {
  assertInteger(value, name)

  if (value < 0) {
    throw new RangeError(`${name} must not be negative, received ${value}`)
  }
}

const assertInRange = (
  value: number,
  name: string,
  limit: number,
  limitName: string
): void => {
  assertInteger(value, name)

  if (value < 0 || value > limit - 1) {
    throw new RangeError(
      `${name} must be within [0, ${limit - 1}] of ${limitName}, received ${value}`
    )
  }
}

const countAdjacentAnomalies = (grid: GridMatrix, row: number, col: number) => {
  let count = 0

  for (
    let neighborRow = Math.max(0, row - 1);
    neighborRow <= Math.min(grid.length - 1, row + 1);
    neighborRow += 1
  ) {
    for (
      let neighborCol = Math.max(0, col - 1);
      neighborCol <= Math.min(grid[neighborRow].length - 1, col + 1);
      neighborCol += 1
    ) {
      if (neighborRow === row && neighborCol === col) {
        continue
      }

      if (grid[neighborRow][neighborCol].anomaly) {
        count += 1
      }
    }
  }

  return count
}

export const generateGrid = ({
  rows,
  cols,
  anomalies,
  firstClick,
  random = Math.random,
}: GridGenerationOptions): GridMatrix => {
  assertPositive(rows, 'rows')
  assertPositive(cols, 'cols')
  assertNonNegative(anomalies, 'anomalies')
  assertInRange(firstClick.row, 'firstClick.row', rows, 'rows')
  assertInRange(firstClick.col, 'firstClick.col', cols, 'cols')

  const protectedKeys = new Set<string>()

  for (
    let row = Math.max(0, firstClick.row - 1);
    row <= Math.min(rows - 1, firstClick.row + 1);
    row += 1
  ) {
    for (
      let col = Math.max(0, firstClick.col - 1);
      col <= Math.min(cols - 1, firstClick.col + 1);
      col += 1
    ) {
      protectedKeys.add(`${row}:${col}`)
    }
  }

  const eligible: number[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (!protectedKeys.has(`${row}:${col}`)) {
        eligible.push(row * cols + col)
      }
    }
  }

  if (anomalies > eligible.length) {
    throw new RangeError(
      `anomalies must not exceed the eligible cell count, received ${anomalies} of ${eligible.length}`
    )
  }

  const shuffled = [...eligible]

  for (
    let shuffleIndex = shuffled.length - 1;
    shuffleIndex > 0;
    shuffleIndex -= 1
  ) {
    const swapIndex = Math.max(
      0,
      Math.min(shuffleIndex, Math.floor(random() * (shuffleIndex + 1)))
    )
    const swapValue = shuffled[swapIndex]

    shuffled[swapIndex] = shuffled[shuffleIndex]
    shuffled[shuffleIndex] = swapValue
  }

  const anomalyIndices = new Set(shuffled.slice(0, anomalies))

  const grid: GridMatrix = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      id: `${row}:${col}`,
      position: { col, row },
      anomaly: anomalyIndices.has(row * cols + col),
      adjacentAnomalies: 0,
    }))
  )

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      grid[row][col].adjacentAnomalies = countAdjacentAnomalies(grid, row, col)
    }
  }

  return grid
}
