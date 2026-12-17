import { allSettled, fork } from 'effector'
import { describe, expect, test } from 'vitest'
import { GRID_DEFAULT_DIFFICULTY, GRID_PRESETS } from '../constants'
import {
  $grid,
  $gridConfig,
  $gridGenerated,
  generateGridFx,
  initFx,
} from './grid.model'

describe('initFx', () => {
  test('creates an empty grid of the requested preset without anomalies', async () => {
    const scope = fork()
    const preset = GRID_PRESETS.expert

    await allSettled(initFx, { scope, params: preset })

    const grid = scope.getState($grid)

    expect(grid).toHaveLength(preset.rows)
    grid.forEach((cells, row) => {
      expect(cells).toHaveLength(preset.cols)
      cells.forEach((cell, col) => {
        expect(cell.id).toBe(`${row}:${col}`)
        expect(cell.position).toEqual({ row, col })
        expect(cell.anomaly).toBe(false)
        expect(cell.adjacentAnomalies).toBe(0)
      })
    })
  })

  test('writes the requested preset into $gridConfig', async () => {
    const scope = fork()

    await allSettled(initFx, { scope, params: GRID_PRESETS.intermediate })

    expect(scope.getState($gridConfig)).toEqual(GRID_PRESETS.intermediate)
  })

  test('starts $gridConfig from the default preset', () => {
    const scope = fork()

    expect(scope.getState($gridConfig)).toEqual(
      GRID_PRESETS[GRID_DEFAULT_DIFFICULTY]
    )
  })
})

describe('$gridGenerated', () => {
  test('starts as false before any grid is generated', () => {
    const scope = fork()

    expect(scope.getState($gridGenerated)).toBe(false)
  })

  test('becomes true after generateGridFx completes', async () => {
    const scope = fork()

    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.beginner,
        firstClick: { row: 4, col: 4 },
      },
    })

    expect(scope.getState($gridGenerated)).toBe(true)
  })

  test('resets to false when initFx starts a new grid', async () => {
    const scope = fork()

    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.beginner,
        firstClick: { row: 4, col: 4 },
      },
    })
    await allSettled(initFx, { scope, params: GRID_PRESETS.expert })

    expect(scope.getState($gridGenerated)).toBe(false)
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

  test('updates $gridConfig when the generation preset changes', async () => {
    const scope = fork()

    await allSettled(initFx, { scope, params: GRID_PRESETS.beginner })
    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.expert,
        firstClick: { row: 8, col: 15 },
      },
    })

    expect(scope.getState($gridConfig)).toEqual(GRID_PRESETS.expert)
  })

  test('keeps the current $gridConfig when rows, cols and anomalies match', async () => {
    const scope = fork()

    await allSettled(initFx, { scope, params: GRID_PRESETS.beginner })
    const config = scope.getState($gridConfig)

    await allSettled(generateGridFx, {
      scope,
      params: {
        ...GRID_PRESETS.beginner,
        firstClick: { row: 4, col: 4 },
      },
    })

    expect(scope.getState($gridConfig)).toBe(config)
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
