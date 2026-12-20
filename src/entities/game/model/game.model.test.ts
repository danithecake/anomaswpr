import { allSettled, fork } from 'effector'
import { describe, expect, test, vi } from 'vitest'
import {
  $grid,
  $gridConfig,
  $gridGenerated,
  createEmptyGrid,
  generateGrid,
  generateGridFx,
  initFx,
} from '@entities/grid/@x/game'
import type { GridMatrix, Position } from '@entities/grid/@x/game'
import { GRID_PRESETS } from '../constants'
import {
  $gameStatus,
  $pendingFirstClick,
  cellFlagRequestedEvent,
  cellRevealRequestedEvent,
} from './game.model'

const createFixtureGrid = (
  rows: number,
  cols: number,
  anomalies: Position[]
): GridMatrix => {
  const grid = createEmptyGrid({ rows, cols })
  const anomalyKeys = new Set(anomalies.map(({ row, col }) => `${row}:${col}`))

  grid.forEach((cells, row) =>
    cells.forEach((cell, col) => {
      cell.anomaly = anomalyKeys.has(`${row}:${col}`)
    })
  )

  grid.forEach((cells, row) =>
    cells.forEach((cell, col) => {
      let count = 0

      for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
        for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
          if (rowOffset === 0 && colOffset === 0) {
            continue
          }

          const neighbor = grid[row + rowOffset]?.[col + colOffset]

          if (neighbor?.anomaly) {
            count += 1
          }
        }
      }

      cell.adjacentAnomalies = count
    })
  )

  return grid
}

const createScope = (grid: GridMatrix, generated = true) =>
  fork({
    values: [
      [$grid, grid],
      [$gridGenerated, generated],
      [$gridConfig, GRID_PRESETS.beginner],
    ],
  })

const seedRandom = (seed: number) => {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

describe('cellRevealRequestedEvent', () => {
  test('opens a closed numbered cell without changing other cells', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)
    const cellToOpen: Position = { row: 0, col: 0 }
    const cell = grid[cellToOpen.row][cellToOpen.col]
    cell.adjacentAnomalies = 1

    await allSettled(cellRevealRequestedEvent, { scope, params: cellToOpen })

    const nextGrid = scope.getState($grid)

    expect(nextGrid).not.toBe(grid)
    expect(nextGrid[cellToOpen.row][cellToOpen.col].state).toBe('opened')
    expect(nextGrid[1][1].state).toBe('closed')
    expect(nextGrid[0][1].state).toBe('closed')
    expect(nextGrid[1][0].state).toBe('closed')
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('ignores opened cells', async () => {
    const grid = createFixtureGrid(2, 2, [])
    grid[0][0].state = 'opened'
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($grid)).toBe(grid)
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('ignores flagged cells', async () => {
    const grid = createFixtureGrid(2, 2, [])
    grid[0][0].state = 'flagged'
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($grid)).toBe(grid)
    expect(scope.getState($grid)[0][0].state).toBe('flagged')
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('ignores reveal requests after the game has been won', async () => {
    const grid = createFixtureGrid(3, 3, [{ row: 2, col: 2 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })
    const wonGrid = scope.getState($grid)
    expect(scope.getState($gameStatus)).toBe('won')

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 2, col: 2 },
    })

    expect(scope.getState($grid)).toBe(wonGrid)
    expect(scope.getState($gameStatus)).toBe('won')
  })

  test('first reveal generates the grid with the clicked position as firstClick and opens it', async () => {
    const anomalies = Array.from({ length: 5 }, (_, row) => ({ row, col: 2 }))
    const generatedGrid = createFixtureGrid(5, 5, anomalies)
    const generate = vi.fn(() => generatedGrid)
    const scope = fork({
      values: [
        [$grid, createEmptyGrid({ rows: 5, cols: 5 })],
        [$gridGenerated, false],
        [$gridConfig, GRID_PRESETS.beginner],
      ],
      handlers: [[generateGridFx, generate]],
    })
    const firstClick: Position = { row: 0, col: 0 }

    await allSettled(cellRevealRequestedEvent, { scope, params: firstClick })

    expect(generate).toHaveBeenCalledTimes(1)
    expect(generate).toHaveBeenCalledWith({
      ...GRID_PRESETS.beginner,
      firstClick,
    })
    expect(scope.getState($gridGenerated)).toBe(true)
    expect(scope.getState($pendingFirstClick)).toBeNull()
    expect(scope.getState($grid)[0][0].state).toBe('opened')
    expect(scope.getState($grid)[0][4].state).toBe('closed')
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('does not generate twice on repeated first-click requests before generation resolves', async () => {
    const anomalies = Array.from({ length: 5 }, (_, row) => ({ row, col: 2 }))
    const generatedGrid = createFixtureGrid(5, 5, anomalies)
    const generate = vi.fn(() => generatedGrid)
    const scope = fork({
      values: [
        [$grid, createEmptyGrid({ rows: 5, cols: 5 })],
        [$gridGenerated, false],
        [$gridConfig, GRID_PRESETS.beginner],
      ],
      handlers: [[generateGridFx, generate]],
    })

    await Promise.all([
      allSettled(cellRevealRequestedEvent, {
        scope,
        params: { row: 0, col: 0 },
      }),
      allSettled(cellRevealRequestedEvent, {
        scope,
        params: { row: 0, col: 1 },
      }),
    ])

    expect(generate).toHaveBeenCalledTimes(1)
    expect(scope.getState($grid)[0][0].state).toBe('opened')
  })

  test('does not regenerate the field on subsequent reveal requests', async () => {
    const anomalies = Array.from({ length: 5 }, (_, row) => ({ row, col: 2 }))
    const generatedGrid = createFixtureGrid(5, 5, anomalies)
    const generate = vi.fn(() => generatedGrid)
    const scope = fork({
      values: [
        [$grid, createEmptyGrid({ rows: 5, cols: 5 })],
        [$gridGenerated, false],
        [$gridConfig, GRID_PRESETS.beginner],
      ],
      handlers: [[generateGridFx, generate]],
    })

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })
    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 1 },
    })

    expect(generate).toHaveBeenCalledTimes(1)
    expect(scope.getState($grid)[0][1].state).toBe('opened')
  })

  test('reveals an anomaly, opens it and marks the game as lost', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)
    const anomalyPosition: Position = { row: 1, col: 1 }

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: anomalyPosition,
    })

    const nextGrid = scope.getState($grid)

    expect(nextGrid[1][1].state).toBe('opened')
    expect(nextGrid[0][0].state).toBe('closed')
    expect(scope.getState($gameStatus)).toBe('lost')
  })

  test('does not change a lost game on further reveal or flag requests', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 1, col: 1 },
    })
    const lostGrid = scope.getState($grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })
    await allSettled(cellFlagRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($grid)).toBe(lostGrid)
    expect(scope.getState($gameStatus)).toBe('lost')
  })

  test('reveals the zero area and its border through the cascade', async () => {
    const grid = createFixtureGrid(4, 4, [{ row: 3, col: 3 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    const nextGrid = scope.getState($grid)

    nextGrid.forEach((cells, row) =>
      cells.forEach((cell, col) => {
        if (row === 3 && col === 3) {
          expect(cell.state).toBe('closed')
        } else {
          expect(cell.state).toBe('opened')
        }
      })
    )
    expect(scope.getState($gameStatus)).toBe('won')
  })

  test('opens only the clicked cell when it has a positive number', async () => {
    const grid = createFixtureGrid(3, 3, [{ row: 1, col: 1 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 2, col: 2 },
    })

    const nextGrid = scope.getState($grid)

    expect(nextGrid[2][2].state).toBe('opened')
    expect(nextGrid[0][0].state).toBe('closed')
    expect(nextGrid[1][1].state).toBe('closed')
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('marks the game as won when the cascade opens the last safe cells', async () => {
    const grid = createFixtureGrid(3, 3, [{ row: 2, col: 2 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($gameStatus)).toBe('won')
  })
})

describe('cellFlagRequestedEvent', () => {
  test('toggles a closed cell between closed and flagged', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)
    const position: Position = { row: 0, col: 0 }

    await allSettled(cellFlagRequestedEvent, { scope, params: position })

    const flaggedGrid = scope.getState($grid)
    expect(flaggedGrid[0][0].state).toBe('flagged')
    expect(flaggedGrid[1][1].state).toBe('closed')
    expect(flaggedGrid).not.toBe(grid)

    await allSettled(cellFlagRequestedEvent, { scope, params: position })

    expect(scope.getState($grid)[0][0].state).toBe('closed')
    expect(scope.getState($gameStatus)).toBe('playing')
  })

  test('ignores opened cells', async () => {
    const grid = createFixtureGrid(2, 2, [])
    grid[0][0].state = 'opened'
    const scope = createScope(grid)

    await allSettled(cellFlagRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($grid)).toBe(grid)
    expect(scope.getState($grid)[0][0].state).toBe('opened')
  })

  test('ignores flag requests after the game has ended', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 1, col: 1 },
    })
    const lostGrid = scope.getState($grid)

    await allSettled(cellFlagRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    expect(scope.getState($grid)).toBe(lostGrid)
    expect(scope.getState($gameStatus)).toBe('lost')
  })

  test('keeps flagged cells closed when revealing the field', async () => {
    const grid = createFixtureGrid(3, 3, [])
    const scope = createScope(grid)

    await allSettled(cellFlagRequestedEvent, {
      scope,
      params: { row: 1, col: 1 },
    })
    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 0, col: 0 },
    })

    const nextGrid = scope.getState($grid)

    expect(nextGrid[1][1].state).toBe('flagged')
    expect(nextGrid[0][0].state).toBe('opened')
  })
})

describe('initFx', () => {
  test('resets won status, generated flag and pending first click', async () => {
    const grid = createFixtureGrid(2, 3, [{ row: 1, col: 2 }])
    const scope = fork({
      values: [
        [$grid, grid],
        [$gridGenerated, true],
        [$gameStatus, 'won'],
        [$pendingFirstClick, { row: 1, col: 1 }],
        [$gridConfig, GRID_PRESETS.beginner],
      ],
    })

    await allSettled(initFx, { scope, params: GRID_PRESETS.beginner })

    expect(scope.getState($gameStatus)).toBe('playing')
    expect(scope.getState($gridGenerated)).toBe(false)
    expect(scope.getState($pendingFirstClick)).toBeNull()
    expect(
      scope.getState($grid).flat().every((cell) => cell.state === 'closed')
    ).toBe(true)
  })

  test('resets a lost game so reveal works again after restart', async () => {
    const grid = createFixtureGrid(2, 2, [{ row: 1, col: 1 }])
    const scope = createScope(grid)

    await allSettled(cellRevealRequestedEvent, {
      scope,
      params: { row: 1, col: 1 },
    })
    await allSettled(initFx, { scope, params: GRID_PRESETS.beginner })

    expect(scope.getState($gameStatus)).toBe('playing')
    expect(scope.getState($gridGenerated)).toBe(false)
    expect(scope.getState($grid).flat().every((cell) => cell.state === 'closed')).toBe(
      true
    )
  })

  test('real first-click generation opens the clicked safe cell', async () => {
    const scope = fork({
      values: [
        [$grid, createEmptyGrid({ rows: 9, cols: 9 })],
        [$gridGenerated, false],
        [$gridConfig, GRID_PRESETS.beginner],
      ],
      handlers: [
        [
          generateGridFx,
          (options: Parameters<typeof generateGrid>[0]) =>
            generateGrid({ ...options, random: seedRandom(7) }),
        ],
      ],
    })
    const firstClick: Position = { row: 4, col: 4 }

    await allSettled(cellRevealRequestedEvent, { scope, params: firstClick })

    expect(scope.getState($gridGenerated)).toBe(true)
    expect(scope.getState($grid)[4][4].state).toBe('opened')
    expect(scope.getState($grid)[4][4].anomaly).toBe(false)
  })
})

describe('GRID_PRESETS', () => {
  test('defines the FAQ difficulty presets', () => {
    expect(GRID_PRESETS.beginner).toEqual({ rows: 9, cols: 9, anomalies: 10 })
    expect(GRID_PRESETS.intermediate).toEqual({
      rows: 16,
      cols: 16,
      anomalies: 40,
    })
    expect(GRID_PRESETS.expert).toEqual({ rows: 16, cols: 30, anomalies: 99 })
  })
})
