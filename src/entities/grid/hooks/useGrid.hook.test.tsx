import { act, renderHook } from '@testing-library/react'
import { allSettled, fork } from 'effector'
import { Provider } from 'effector-react'
import type { PropsWithChildren } from 'react'
import { describe, expect, test } from 'vitest'
import {
  GRID_PRESETS,
  PANZOOM_CELL_VISIBLE_BASE,
  PANZOOM_CELL_VISIBLE_MAX,
  PANZOOM_CELL_VISIBLE_MIN,
} from '../constants'
import { createEmptyGrid } from '../helpers'
import {
  $gameStatus,
  $grid,
  $gridGenerated,
  $panZoomState,
  cellRevealRequestedEvent,
  panZoomViewportUpdatedEvent,
} from '../model'
import type { GridMatrix, Position } from '../types'
import { useGrid } from './useGrid.hook'

const createWrapper = (scope: ReturnType<typeof fork>) => {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider value={scope}>{children}</Provider>
  )

  return Wrapper
}

const createAnomalyGrid = (anomaly: Position): GridMatrix => {
  const grid = createEmptyGrid({ rows: 2, cols: 2 })

  grid[anomaly.row][anomaly.col].anomaly = true

  return grid
}

describe('useGrid', () => {
  test('applies zoom buttons around the viewport center and enforces overview gating', async () => {
    const scope = fork()
    const wrapper = createWrapper(scope)

    await allSettled(panZoomViewportUpdatedEvent, {
      scope,
      params: {
        viewport: { width: 400, height: 300 },
        config: GRID_PRESETS.expert,
        cellSizeLimits: {
          minCellSize: PANZOOM_CELL_VISIBLE_MIN,
          maxCellSize: PANZOOM_CELL_VISIBLE_MAX,
        },
      },
    })

    const { result } = renderHook(() => useGrid(), { wrapper })

    expect(result.current.mode).toBe('pan')
    expect(result.current.isOverview).toBe(false)
    expect(result.current.canInteractWithCells).toBe(true)
    expect(result.current.isZoomEnabled).toBe(true)

    act(() => {
      result.current.zoomIn()
    })

    const zoomed = scope.getState($panZoomState).camera

    expect(zoomed.scale).toBeCloseTo(1.25, 10)

    act(() => {
      result.current.zoomOut()
    })

    expect(scope.getState($panZoomState).camera.scale).toBeCloseTo(1, 10)

    act(() => {
      result.current.zoomOut()
    })

    const overviewState = scope.getState($panZoomState)

    expect(overviewState.camera.scale).toBeLessThan(1)
    expect(overviewState.mode).toBe('pan')

    act(() => {
      result.current.setInteractionMode('reveal')
    })

    expect(scope.getState($panZoomState).mode).toBe('pan')
    expect(result.current.isOverview).toBe(true)
    expect(result.current.canInteractWithCells).toBe(false)
  })

  test('resets camera and switches interaction mode through public actions', async () => {
    const scope = fork()
    const wrapper = createWrapper(scope)

    await allSettled(panZoomViewportUpdatedEvent, {
      scope,
      params: {
        viewport: { width: 400, height: 300 },
        config: GRID_PRESETS.expert,
        cellSizeLimits: {
          minCellSize: PANZOOM_CELL_VISIBLE_MIN,
          maxCellSize: PANZOOM_CELL_VISIBLE_MAX,
        },
      },
    })

    const { result } = renderHook(() => useGrid(), { wrapper })
    const initialCamera = result.current.camera

    act(() => {
      result.current.setInteractionMode('flag')
      result.current.zoomIn()
    })
    expect(result.current.mode).toBe('flag')
    expect(result.current.camera.scale).toBeCloseTo(1.25, 10)

    act(() => {
      result.current.reset()
    })
    expect(scope.getState($panZoomState).camera).toEqual(initialCamera)
    expect(scope.getState($panZoomState).mode).toBe('flag')
  })

  test('reports zoom as disabled when cell limits are fixed at 40px', async () => {
    const scope = fork()
    const wrapper = createWrapper(scope)

    await allSettled(panZoomViewportUpdatedEvent, {
      scope,
      params: {
        viewport: { width: 1280, height: 800 },
        config: GRID_PRESETS.expert,
        cellSizeLimits: {
          minCellSize: PANZOOM_CELL_VISIBLE_BASE,
          maxCellSize: PANZOOM_CELL_VISIBLE_BASE,
        },
      },
    })

    const { result } = renderHook(() => useGrid(), { wrapper })

    expect(result.current.isZoomEnabled).toBe(false)
    expect(result.current.limits).toEqual({
      minScale: 1,
      maxScale: 1,
      initialScale: 1,
    })

    act(() => {
      result.current.zoomIn()
    })

    expect(scope.getState($panZoomState).camera.scale).toBe(1)
  })

  test('exposes playing game status by default', () => {
    const scope = fork()
    const wrapper = createWrapper(scope)

    const { result } = renderHook(() => useGrid(), { wrapper })

    expect(result.current.gameStatus).toBe('playing')
  })

  test('updates exposed game status when revealing an anomaly ends the game', async () => {
    const anomaly: Position = { row: 0, col: 1 }
    const grid = createAnomalyGrid(anomaly)
    const scope = fork({
      values: [
        [$grid, grid],
        [$gridGenerated, true],
        [$gameStatus, 'playing'],
      ],
    })
    const wrapper = createWrapper(scope)

    const { result } = renderHook(() => useGrid(), { wrapper })

    expect(result.current.gameStatus).toBe('playing')

    await act(async () => {
      await allSettled(cellRevealRequestedEvent, { scope, params: anomaly })
    })

    expect(result.current.gameStatus).toBe('lost')
    expect(scope.getState($gameStatus)).toBe('lost')
  })
})
