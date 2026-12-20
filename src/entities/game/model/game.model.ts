import { createEvent, createStore, sample } from 'effector'
import {
  $grid,
  $gridConfig,
  $gridGenerated,
  generateGridFx,
  initFx,
  revealArea,
} from '@entities/grid/@x/game'
import type {
  GridConfig,
  GridGenerationOptions,
  GridMatrix,
  Position,
} from '@entities/grid/@x/game'
import type { GameStatus } from '../types'

type GridRevealResult = {
  grid: GridMatrix
  status: GameStatus
}

type FirstRevealRequestedPayload = {
  position: Position
  config: GridConfig
}

export const cellRevealRequestedEvent = createEvent<Position>()
export const cellFlagRequestedEvent = createEvent<Position>()

const cellRevealedEvent = createEvent<GridRevealResult>()
const firstRevealRequestedEvent = createEvent<FirstRevealRequestedPayload>()

export const $gameStatus = createStore<GameStatus>('playing')
  .on(initFx, () => 'playing')
  .on(cellRevealedEvent, (_, { status }) => status)

export const $pendingFirstClick = createStore<Position | null>(null)
  .on(initFx, () => null)
  .on(firstRevealRequestedEvent, (_, { position }) => position)
  .on(generateGridFx.fail, () => null)
  .on(cellRevealedEvent, () => null)

const getCellKey = ({ row, col }: Position): string => `${row}:${col}`

const applyOpenedPositions = (
  grid: GridMatrix,
  positions: Position[]
): GridMatrix => {
  if (positions.length === 0) {
    return grid
  }

  const openedKeys = new Set(positions.map(getCellKey))

  return grid.map((cells, row) =>
    cells.map((cell, col) =>
      openedKeys.has(getCellKey({ row, col }))
        ? { ...cell, state: 'opened' }
        : cell
    )
  )
}

const isWon = (grid: GridMatrix): boolean => {
  const cells = grid.flat()

  if (cells.length === 0) {
    return false
  }

  const safeCells = cells.filter((cell) => !cell.anomaly)

  return (
    safeCells.length > 0 &&
    safeCells.every((cell) => cell.state === 'opened')
  )
}

const revealPosition = (
  grid: GridMatrix,
  position: Position
): GridRevealResult => {
  const cell = grid[position.row]?.[position.col]

  if (!cell || cell.state !== 'closed') {
    return { grid, status: 'playing' }
  }

  if (cell.anomaly) {
    return {
      grid: applyOpenedPositions(grid, [position]),
      status: 'lost',
    }
  }

  const positions =
    cell.adjacentAnomalies === 0
      ? revealArea(grid, position)
      : [position]
  const nextGrid = applyOpenedPositions(grid, positions)

  return {
    grid: nextGrid,
    status: isWon(nextGrid) ? 'won' : 'playing',
  }
}

const toggleFlag = (grid: GridMatrix, position: Position): GridMatrix =>
  grid.map((cells, row) =>
    cells.map((cell, col) => {
      if (row !== position.row || col !== position.col) {
        return cell
      }

      return {
        ...cell,
        state: cell.state === 'closed' ? 'flagged' : 'closed',
      }
    })
  )

sample({
  clock: cellRevealRequestedEvent,
  source: {
    grid: $grid,
    status: $gameStatus,
    generated: $gridGenerated,
  },
  filter: ({ grid, status, generated }, position) => {
    if (!generated || status !== 'playing') {
      return false
    }

    const cell = grid[position.row]?.[position.col]

    return cell !== undefined && cell.state === 'closed'
  },
  fn: ({ grid }, position) => revealPosition(grid, position),
  target: cellRevealedEvent,
})

sample({
  clock: cellRevealRequestedEvent,
  source: {
    config: $gridConfig,
    generated: $gridGenerated,
    status: $gameStatus,
    pending: $pendingFirstClick,
  },
  filter: ({ generated, status, pending }) =>
    !generated && status === 'playing' && pending === null,
  fn: ({ config }, position): FirstRevealRequestedPayload => ({
    position,
    config,
  }),
  target: firstRevealRequestedEvent,
})

sample({
  clock: firstRevealRequestedEvent,
  fn: ({ config, position }): GridGenerationOptions => ({
    ...config,
    firstClick: position,
  }),
  target: generateGridFx,
})

sample({
  clock: generateGridFx.done,
  source: {
    pending: $pendingFirstClick,
    status: $gameStatus,
  },
  filter: ({ pending, status }) => pending !== null && status === 'playing',
  fn: ({ pending }, { result }) =>
    revealPosition(result, pending as Position),
  target: cellRevealedEvent,
})

sample({
  clock: cellFlagRequestedEvent,
  source: {
    grid: $grid,
    status: $gameStatus,
  },
  filter: ({ grid, status }, position) => {
    if (status !== 'playing') {
      return false
    }

    const cell = grid[position.row]?.[position.col]

    return (
      cell !== undefined &&
      (cell.state === 'closed' || cell.state === 'flagged')
    )
  },
  fn: ({ grid }, position) => toggleFlag(grid, position),
  target: $grid,
})

$grid.on(cellRevealedEvent, (_, { grid }) => grid)
