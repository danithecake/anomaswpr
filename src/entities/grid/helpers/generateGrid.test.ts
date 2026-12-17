import { describe, expect, test } from 'vitest'
import { GRID_PRESETS } from '../constants'
import type { GridMatrix, Position } from '../types'
import { generateGrid } from './generateGrid'

const createSeededRandom = (seed: number) => {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0

    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

const recountAdjacentAnomalies = (
  grid: GridMatrix,
  row: number,
  col: number
) => {
  let count = 0

  for (let neighborRow = row - 1; neighborRow <= row + 1; neighborRow += 1) {
    for (let neighborCol = col - 1; neighborCol <= col + 1; neighborCol += 1) {
      if (neighborRow === row && neighborCol === col) {
        continue
      }

      if (
        grid[neighborRow] &&
        grid[neighborRow][neighborCol] &&
        grid[neighborRow][neighborCol].anomaly
      ) {
        count += 1
      }
    }
  }

  return count
}

const countAnomalies = (grid: GridMatrix) =>
  grid.flat().filter((cell) => cell.anomaly).length

const forEachProtected = (
  firstClick: Position,
  rows: number,
  cols: number,
  visit: (row: number, col: number) => void
) => {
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
      visit(row, col)
    }
  }
}

describe('generateGrid', () => {
  test('returns a grid with the configured shape and cell identity', () => {
    const grid = generateGrid({
      rows: 4,
      cols: 6,
      anomalies: 3,
      firstClick: { row: 1, col: 1 },
      random: createSeededRandom(1),
    })

    expect(grid).toHaveLength(4)

    grid.forEach((cells, row) => {
      expect(cells).toHaveLength(6)

      cells.forEach((cell, col) => {
        expect(cell.id).toBe(`${row}:${col}`)
        expect(cell.position).toEqual({ row, col })
      })
    })

    expect(grid.flat()).toHaveLength(24)
  })

  test('creates every generated cell in the closed state', () => {
    const grid = generateGrid({
      rows: 4,
      cols: 6,
      anomalies: 3,
      firstClick: { row: 1, col: 1 },
      random: createSeededRandom(1),
    })

    grid.flat().forEach((cell) => {
      expect(cell.state).toBe('closed')
    })
  })

  test('marks every cell with a boolean anomaly flag', () => {
    const grid = generateGrid({
      rows: 5,
      cols: 7,
      anomalies: 4,
      firstClick: { row: 2, col: 3 },
      random: createSeededRandom(2),
    })

    expect(grid.flat().every((cell) => typeof cell.anomaly === 'boolean')).toBe(
      true
    )
    expect(grid.flat()).toHaveLength(35)
  })

  test('marks exactly the configured number of anomalies for every preset', () => {
    Object.values(GRID_PRESETS).forEach((preset) => {
      const grid = generateGrid({
        ...preset,
        firstClick: {
          row: Math.floor(preset.rows / 2),
          col: Math.floor(preset.cols / 2),
        },
        random: createSeededRandom(42),
      })

      expect(countAnomalies(grid)).toBe(preset.anomalies)
    })
  })

  test('marks exactly the configured number of anomalies for a custom config', () => {
    const grid = generateGrid({
      rows: 13,
      cols: 17,
      anomalies: 21,
      firstClick: { row: 6, col: 8 },
      random: createSeededRandom(3),
    })

    expect(countAnomalies(grid)).toBe(21)
  })

  test('fills adjacentAnomalies with the exact number of neighbouring anomalies', () => {
    const grid = generateGrid({
      rows: 12,
      cols: 12,
      anomalies: 20,
      firstClick: { row: 5, col: 5 },
      random: createSeededRandom(7),
    })

    grid.forEach((cells, row) => {
      cells.forEach((cell, col) => {
        expect(Number.isInteger(cell.adjacentAnomalies)).toBe(true)
        expect(cell.adjacentAnomalies).toBeGreaterThanOrEqual(0)
        expect(cell.adjacentAnomalies).toBeLessThanOrEqual(8)
        expect(cell.adjacentAnomalies).toBe(
          recountAdjacentAnomalies(grid, row, col)
        )
      })
    })
  })

  test('counts only in-bounds neighbours for corner and edge cells', () => {
    const grid = generateGrid({
      rows: 6,
      cols: 6,
      anomalies: 6,
      firstClick: { row: 3, col: 3 },
      random: createSeededRandom(4),
    })

    const cornerNeighbours = [grid[0][1], grid[1][0], grid[1][1]]
    const edgeNeighbours = [
      grid[0][2],
      grid[0][4],
      grid[1][2],
      grid[1][3],
      grid[1][4],
    ]

    expect(grid[0][0].adjacentAnomalies).toBe(
      cornerNeighbours.filter((cell) => cell.anomaly).length
    )
    expect(grid[0][3].adjacentAnomalies).toBe(
      edgeNeighbours.filter((cell) => cell.anomaly).length
    )
  })

  test('protects the first click and its eight neighbours', () => {
    const firstClick = { row: 8, col: 15 }
    const grid = generateGrid({
      ...GRID_PRESETS.expert,
      firstClick,
      random: createSeededRandom(11),
    })

    forEachProtected(
      firstClick,
      GRID_PRESETS.expert.rows,
      GRID_PRESETS.expert.cols,
      (row, col) => {
        expect(grid[row][col].anomaly).toBe(false)
      }
    )

    expect(grid[firstClick.row][firstClick.col].adjacentAnomalies).toBe(0)
  })

  test('protects exactly four cells when the first click is in a corner', () => {
    const firstClick = { row: 0, col: 0 }
    const grid = generateGrid({
      rows: 9,
      cols: 9,
      anomalies: 77,
      firstClick,
      random: createSeededRandom(5),
    })

    const protectedKeys = new Set<string>()
    forEachProtected(firstClick, 9, 9, (row, col) => {
      protectedKeys.add(`${row}:${col}`)
    })

    expect(protectedKeys.size).toBe(4)
    grid.flat().forEach((cell) => {
      expect(cell.anomaly).toBe(!protectedKeys.has(cell.id))
    })
  })

  test('protects exactly six cells when the first click is on an edge', () => {
    const firstClick = { row: 0, col: 4 }
    const grid = generateGrid({
      rows: 9,
      cols: 9,
      anomalies: 75,
      firstClick,
      random: createSeededRandom(6),
    })

    const protectedKeys = new Set<string>()
    forEachProtected(firstClick, 9, 9, (row, col) => {
      protectedKeys.add(`${row}:${col}`)
    })

    expect(protectedKeys.size).toBe(6)
    grid.flat().forEach((cell) => {
      expect(cell.anomaly).toBe(!protectedKeys.has(cell.id))
    })
  })

  test('fills adjacentAnomalies for anomaly cells as well', () => {
    const grid = generateGrid({
      rows: 8,
      cols: 8,
      anomalies: 12,
      firstClick: { row: 4, col: 4 },
      random: createSeededRandom(8),
    })

    const anomalyCells = grid
      .flat()
      .filter((cell) => cell.anomaly && cell.id !== '4:4')

    expect(anomalyCells.length).toBeGreaterThan(0)

    anomalyCells.forEach((cell) => {
      expect(Number.isInteger(cell.adjacentAnomalies)).toBe(true)
      expect(cell.adjacentAnomalies).toBe(
        recountAdjacentAnomalies(grid, cell.position.row, cell.position.col)
      )
    })
  })

  test('returns a grid without anomalies when anomalies is 0', () => {
    const grid = generateGrid({
      rows: 5,
      cols: 5,
      anomalies: 0,
      firstClick: { row: 2, col: 2 },
      random: createSeededRandom(9),
    })

    expect(countAnomalies(grid)).toBe(0)
    grid.flat().forEach((cell) => {
      expect(cell.adjacentAnomalies).toBe(0)
    })
  })

  test('fills every eligible cell when anomalies equals the eligible count', () => {
    const firstClick = { row: 4, col: 4 }
    const grid = generateGrid({
      rows: 9,
      cols: 9,
      anomalies: 72,
      firstClick,
      random: createSeededRandom(13),
    })

    expect(countAnomalies(grid)).toBe(72)

    forEachProtected(firstClick, 9, 9, (row, col) => {
      expect(grid[row][col].anomaly).toBe(false)
    })

    expect(grid[firstClick.row][firstClick.col].adjacentAnomalies).toBe(0)
  })

  test('produces identical grids for identical seeded random sources', () => {
    const options = {
      rows: 10,
      cols: 10,
      anomalies: 15,
      firstClick: { row: 3, col: 6 },
    }

    const first = generateGrid({ ...options, random: createSeededRandom(21) })
    const second = generateGrid({ ...options, random: createSeededRandom(21) })

    expect(first).toEqual(second)
  })

  test('throws RangeError when anomalies exceed the eligible count', () => {
    expect(() =>
      generateGrid({
        rows: 9,
        cols: 9,
        anomalies: 73,
        firstClick: { row: 4, col: 4 },
      })
    ).toThrow(RangeError)
  })

  test('throws RangeError for invalid sizes', () => {
    const invalidSizes = [
      { rows: 0, cols: 9 },
      { rows: 9, cols: 0 },
      { rows: -1, cols: 9 },
      { rows: 9.5, cols: 9 },
      { rows: 9, cols: 9.5 },
    ]

    invalidSizes.forEach(({ rows, cols }) => {
      expect(() =>
        generateGrid({
          rows,
          cols,
          anomalies: 1,
          firstClick: { row: 0, col: 0 },
        })
      ).toThrow(RangeError)
    })
  })

  test('throws RangeError for an invalid anomaly count', () => {
    const invalidCounts = [-1, 1.5]

    invalidCounts.forEach((anomalies) => {
      expect(() =>
        generateGrid({
          rows: 9,
          cols: 9,
          anomalies,
          firstClick: { row: 4, col: 4 },
        })
      ).toThrow(RangeError)
    })
  })

  test('throws RangeError for an invalid first click', () => {
    const invalidPositions = [
      { row: -1, col: 0 },
      { row: 0, col: 9 },
      { row: 0.5, col: 0 },
      { row: 0, col: 0.5 },
    ]

    invalidPositions.forEach((firstClick) => {
      expect(() =>
        generateGrid({
          rows: 9,
          cols: 9,
          anomalies: 5,
          firstClick,
        })
      ).toThrow(RangeError)
    })
  })

  test('defines the FAQ difficulty presets', () => {
    expect(GRID_PRESETS.beginner).toEqual({ rows: 9, cols: 9, anomalies: 10 })
    expect(GRID_PRESETS.intermediate).toEqual({
      rows: 16,
      cols: 16,
      anomalies: 40,
    })
    expect(GRID_PRESETS.expert).toEqual({ rows: 16, cols: 30, anomalies: 99 })
  })

  test('spreads anomalies evenly across eligible cells over many seeded runs', () => {
    const { rows, cols, anomalies } = GRID_PRESETS.beginner
    const firstClick: Position = { row: 4, col: 4 }
    const runs = 2000
    const counts = new Map<string, number>()
    const expected = (runs * anomalies) / (rows * cols - 9)

    for (let seed = 1; seed <= runs; seed += 1) {
      const grid = generateGrid({
        rows,
        cols,
        anomalies,
        firstClick,
        random: createSeededRandom(seed),
      })

      grid.flat().forEach((cell) => {
        if (cell.anomaly) {
          counts.set(cell.id, (counts.get(cell.id) ?? 0) + 1)
        }
      })
    }

    expect(counts.size).toBe(rows * cols - 9)

    counts.forEach((count, id) => {
      expect(count, `cell ${id}`).toBeGreaterThan(expected * 0.5)
      expect(count, `cell ${id}`).toBeLessThan(expected * 1.5)
    })
  })
})
