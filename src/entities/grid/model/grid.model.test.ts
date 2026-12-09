import { allSettled, fork } from 'effector'
import { describe, expect, test } from 'vitest'
import { GRID_PRESETS, GRID_SIZE } from '../constants'
import { $grid, generateGridFx, initFx } from './grid.model'

describe('initFx', () => {
  test('creates an empty GRID_SIZE grid without anomalies', async () => {
    const scope = fork()

    await allSettled(initFx, { scope })

    const grid = scope.getState($grid)

    expect(grid).toHaveLength(GRID_SIZE.rows)
    grid.forEach((cells, row) => {
      expect(cells).toHaveLength(GRID_SIZE.cols)
      cells.forEach((cell, col) => {
        expect(cell.id).toBe(`${row}:${col}`)
        expect(cell.position).toEqual({ row, col })
        expect(cell.anomaly).toBe(false)
        expect(cell.adjacentAnomalies).toBe(0)
      })
    })
  })
})

describe('generateGridFx', () => {
  test('writes a generated grid with anomalies into $grid', async () => {
    const scope = fork()

    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.intermediate,
        firstClick: { row: 8, col: 8 },
      },
    })

    const grid = scope.getState($grid)

    expect(grid).toHaveLength(GRID_PRESETS.intermediate.rows)
    expect(grid[0]).toHaveLength(GRID_PRESETS.intermediate.cols)
    expect(grid.flat().filter((cell) => cell.anomaly)).toHaveLength(
      GRID_PRESETS.intermediate.anomalies
    )
    grid.flat().forEach((cell) => {
      expect(Number.isInteger(cell.adjacentAnomalies)).toBe(true)
      expect(cell.adjacentAnomalies).toBeGreaterThanOrEqual(0)
      expect(cell.adjacentAnomalies).toBeLessThanOrEqual(8)
    })
  })

  test('keeps the requested first click safe', async () => {
    const firstClick = { row: 8, col: 15 }
    const scope = fork()

    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.expert,
        firstClick,
      },
    })

    const grid = scope.getState($grid)

    for (let row = firstClick.row - 1; row <= firstClick.row + 1; row += 1) {
      for (let col = firstClick.col - 1; col <= firstClick.col + 1; col += 1) {
        expect(grid[row][col].anomaly).toBe(false)
      }
    }

    expect(grid[firstClick.row][firstClick.col].adjacentAnomalies).toBe(0)
  })
})
