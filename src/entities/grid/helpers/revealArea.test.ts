import { describe, expect, test } from 'vitest'
import type { GridMatrix, Position } from '../types'
import { createEmptyGrid } from './createEmptyGrid'
import { revealArea } from './revealArea'

const keyOf = (position: Position) => `${position.row}:${position.col}`

const buildGrid = (
  rows: number,
  cols: number,
  configure?: (grid: GridMatrix) => void
): GridMatrix => {
  const grid = createEmptyGrid({ rows, cols })
  configure?.(grid)
  return grid
}

const keys = (positions: Position[]) => positions.map(keyOf).sort()

describe('revealArea', () => {
  test('opens the connected zero area and numeric border from a corner without leaving the grid', () => {
    const grid = buildGrid(4, 4, (fixture) => {
      fixture[3][3].anomaly = true
      fixture[2][2].adjacentAnomalies = 1
      fixture[2][3].adjacentAnomalies = 1
      fixture[3][2].adjacentAnomalies = 1
    })

    const result = revealArea(grid, { row: 0, col: 0 })

    const expected = grid
      .flat()
      .filter((cell) => !cell.anomaly)
      .map((cell) => cell.id)
      .sort()

    expect(keys(result)).toEqual(expected)
    expect(result.some((position) => position.row < 0 || position.col < 0)).toBe(
      false
    )
    expect(new Set(keys(result)).size).toBe(result.length)
  })

  test('stops at numbered cells and does not cross their border', () => {
    const grid = buildGrid(3, 5, (fixture) => {
      for (let row = 0; row < 3; row += 1) {
        fixture[row][2].adjacentAnomalies = 1
      }
    })

    const result = revealArea(grid, { row: 0, col: 0 })

    expect(keys(result)).toEqual(
      [
        '0:0',
        '0:1',
        '0:2',
        '1:0',
        '1:1',
        '1:2',
        '2:0',
        '2:1',
        '2:2',
      ].sort()
    )
  })

  test('skips flagged cells and leaves them closed', () => {
    const grid = buildGrid(3, 3, (fixture) => {
      fixture[1][1].state = 'flagged'
    })

    const result = revealArea(grid, { row: 0, col: 0 })

    expect(keys(result)).not.toContain('1:1')
    expect(result).toHaveLength(8)
  })

  test('never includes anomaly cells in the revealed area', () => {
    const grid = buildGrid(3, 3, (fixture) => {
      fixture[2][2].anomaly = true
    })

    const result = revealArea(grid, { row: 0, col: 0 })

    expect(keys(result)).not.toContain('2:2')
    expect(result).toHaveLength(8)
  })

  test('returns only the start cell when the start cell has a number', () => {
    const grid = buildGrid(3, 3, (fixture) => {
      fixture[1][1].adjacentAnomalies = 2
    })

    expect(revealArea(grid, { row: 1, col: 1 })).toEqual([
      { row: 1, col: 1 },
    ])
  })

  test('returns an empty array for invalid starts', () => {
    const grid = buildGrid(3, 3, (fixture) => {
      fixture[0][0].state = 'flagged'
      fixture[0][1].state = 'opened'
      fixture[0][2].anomaly = true
    })

    expect(revealArea(grid, { row: 0, col: 0 })).toEqual([])
    expect(revealArea(grid, { row: 0, col: 1 })).toEqual([])
    expect(revealArea(grid, { row: 0, col: 2 })).toEqual([])
    expect(revealArea(grid, { row: -1, col: 0 })).toEqual([])
  })

  test('produces a deterministic order for identical grids', () => {
    const makeGrid = () => buildGrid(4, 4)

    expect(revealArea(makeGrid(), { row: 0, col: 0 })).toEqual(
      revealArea(makeGrid(), { row: 0, col: 0 })
    )
  })
})
