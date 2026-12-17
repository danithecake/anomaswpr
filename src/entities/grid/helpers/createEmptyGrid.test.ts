import { describe, expect, test } from 'vitest'
import type { GridCell } from '../types'
import { createEmptyGrid } from './createEmptyGrid'

describe('createEmptyGrid', () => {
  test('creates a matrix with the requested rows and cols', () => {
    const grid = createEmptyGrid({ rows: 4, cols: 6 })

    expect(grid).toHaveLength(4)
    grid.forEach((cells) => {
      expect(cells).toHaveLength(6)
    })
  })

  test('creates cells without anomalies and adjacent anomalies', () => {
    const grid = createEmptyGrid({ rows: 3, cols: 5 })

    grid.flat().forEach((cell) => {
      expect(cell.anomaly).toBe(false)
      expect(cell.adjacentAnomalies).toBe(0)
    })
  })

  test('creates every cell in the closed state', () => {
    const grid = createEmptyGrid({ rows: 3, cols: 5 })

    grid.flat().forEach((cell) => {
      expect(cell.state).toBe('closed')
    })
  })

  test('fills every cell with a unique id and its own position', () => {
    const grid = createEmptyGrid({ rows: 3, cols: 4 })
    const ids = new Set<string>()

    grid.forEach((cells, row) => {
      cells.forEach((cell, col) => {
        expect(cell.id).toBe(`${row}:${col}`)
        expect(cell.position).toEqual({ row, col })
        ids.add(cell.id)
      })
    })

    expect(ids.size).toBe(12)
  })

  test('creates independent cell objects', () => {
    const grid = createEmptyGrid({ rows: 2, cols: 2 })
    const [firstCell] = grid.flat()

    firstCell.anomaly = true

    const otherCells = grid
      .flat()
      .filter((cell: GridCell) => cell !== firstCell)

    expect(otherCells.every((cell) => cell.anomaly === false)).toBe(true)
  })
})
