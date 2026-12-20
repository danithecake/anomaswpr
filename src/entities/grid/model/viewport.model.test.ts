import { allSettled, fork } from 'effector'
import { describe, expect, test } from 'vitest'
import {
  GRID_PRESETS,
  VIEWPORT_CELL_VISIBLE_BASE,
  VIEWPORT_CELL_VISIBLE_MAX,
  VIEWPORT_CELL_VISIBLE_MIN,
  VIEWPORT_MAX_SCALE,
} from '../constants'
import {
  createInitialViewportCamera,
  getViewportLimits,
  getViewportSceneSize,
} from '../helpers'
import type {
  ViewportCellSizeLimits,
  ViewportConfig,
  Size,
} from '../types'
import {
  $viewport,
  gridInteractionModeSelectedEvent,
  panRequestedEvent,
  viewportResetRequestedEvent,
  viewportSessionStartedEvent,
  viewportUpdatedEvent,
  zoomRequestedEvent,
} from './viewport.model'

const expert = GRID_PRESETS.expert
const beginner = GRID_PRESETS.beginner

const defaultCellLimits: ViewportCellSizeLimits = {
  minCellSize: VIEWPORT_CELL_VISIBLE_MIN,
  maxCellSize: VIEWPORT_CELL_VISIBLE_MAX,
}

const desktopCellLimits: ViewportCellSizeLimits = {
  minCellSize: VIEWPORT_CELL_VISIBLE_BASE,
  maxCellSize: VIEWPORT_CELL_VISIBLE_BASE,
}

const initialize = async (
  scope: ReturnType<typeof fork>,
  config: ViewportConfig = beginner,
  view: Size = { width: 400, height: 300 },
  cellSizeLimits: ViewportCellSizeLimits = defaultCellLimits
): Promise<void> => {
  await allSettled(viewportUpdatedEvent, {
    scope,
    params: { view, config, cellSizeLimits },
  })
}

describe('viewport model initialization', () => {
  test('ignores zero viewport and initializes on first positive measurement', async () => {
    const scope = fork()

    await allSettled(viewportUpdatedEvent, {
      scope,
      params: {
        view: { width: 0, height: 0 },
        config: expert,
        cellSizeLimits: defaultCellLimits,
      },
    })

    const ignoredState = scope.getState($viewport)

    expect(ignoredState.config).toBeNull()
    expect(Number.isFinite(ignoredState.camera.scale)).toBe(true)

    await initialize(scope, expert)

    const state = scope.getState($viewport)
    const scene = getViewportSceneSize(expert)
    const limits = getViewportLimits(defaultCellLimits)
    const expectedCamera = createInitialViewportCamera(
      { width: 400, height: 300 },
      scene,
      limits
    )

    expect(state.view).toEqual({ width: 400, height: 300 })
    expect(state.scene).toEqual(scene)
    expect(state.limits).toEqual(limits)
    expect(state.camera).toEqual(expectedCamera)
    expect(state.camera.offset).toEqual({ x: 0, y: 0 })
    expect(state.mode).toBe('pan')
  })

  test('starts in pan mode for any initial scale', async () => {
    const cases = [
      { cellSizeLimits: defaultCellLimits, expectedScale: 1 },
      {
        cellSizeLimits: { minCellSize: 64, maxCellSize: 64 },
        expectedScale: 1.6,
      },
      {
        cellSizeLimits: { minCellSize: 16, maxCellSize: 24 },
        expectedScale: 0.6,
      },
    ]

    for (const { cellSizeLimits, expectedScale } of cases) {
      const scope = fork()

      await initialize(
        scope,
        expert,
        { width: 400, height: 300 },
        cellSizeLimits
      )

      const state = scope.getState($viewport)

      expect(state.camera.scale).toBeCloseTo(expectedScale, 10)
      expect(state.mode).toBe('pan')
    }
  })

  test('starts with fixed 40px visible cells even on a large viewport', async () => {
    const scope = fork()

    await initialize(scope, beginner, { width: 1920, height: 1080 })

    const state = scope.getState($viewport)

    expect(state.camera.scale).toBe(1)
    expect(state.camera.offset).toEqual({ x: 708, y: 288 })
  })

  test('allows 24px to 40px cells when cell limits report the lg breakpoint', async () => {
    const scope = fork()

    await initialize(scope, expert, { width: 1100, height: 800 }, {
      minCellSize: 24,
      maxCellSize: 40,
    })

    const state = scope.getState($viewport)

    expect(state.limits).toEqual({
      minScale: 0.6,
      maxScale: 1,
      initialScale: 1,
    })

    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 0.5, anchor: { x: 550, y: 400 } },
    })
    expect(scope.getState($viewport).camera.scale).toBeCloseTo(0.6, 10)
  })

  test('locks scale to 1 when cell limits report the xl breakpoint', async () => {
    const scope = fork()

    await initialize(
      scope,
      expert,
      { width: 1280, height: 800 },
      desktopCellLimits
    )

    const state = scope.getState($viewport)

    expect(state.limits).toEqual({
      minScale: 1,
      maxScale: 1,
      initialScale: 1,
    })

    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 2, anchor: { x: 200, y: 150 } },
    })

    expect(scope.getState($viewport)).toBe(state)
  })

  test('resets session state on re-entry', async () => {
    const scope = fork()

    await initialize(scope, expert)

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'pan',
    })
    await allSettled(viewportSessionStartedEvent, { scope })

    const state = scope.getState($viewport)

    expect(state.config).toBeNull()
    expect(state.view).toEqual({ width: 0, height: 0 })
    expect(state.mode).toBe('pan')
    expect(state.camera).toEqual({ scale: 1, offset: { x: 0, y: 0 } })
    expect(state.cellSizeLimits).toEqual(defaultCellLimits)
  })
})

describe('viewport model interaction mode', () => {
  test('switches to pan when scale drops below 1 and blocks reveal and flag', async () => {
    const scope = fork()

    await initialize(scope, expert)
    const initial = scope.getState($viewport)
    const overviewScale = initial.limits.minScale

    await allSettled(zoomRequestedEvent, {
      scope,
      params: {
        scale: overviewScale,
        anchor: { x: 200, y: 150 },
      },
    })

    const overview = scope.getState($viewport)

    expect(overview.camera.scale).toBeLessThan(1)
    expect(overview.mode).toBe('pan')

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'reveal',
    })
    expect(scope.getState($viewport).mode).toBe('pan')

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'flag',
    })
    expect(scope.getState($viewport).mode).toBe('pan')

    await allSettled(zoomRequestedEvent, {
      scope,
      params: {
        scale: 1,
        anchor: { x: 200, y: 150 },
      },
    })

    expect(scope.getState($viewport).camera.scale).toBeCloseTo(1, 10)
    expect(scope.getState($viewport).mode).toBe('pan')

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'reveal',
    })
    expect(scope.getState($viewport).mode).toBe('reveal')
  })

  test('keeps the selected mode on reset when scale is at least 1', async () => {
    const scope = fork()

    await initialize(scope, expert)
    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'flag',
    })
    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: VIEWPORT_MAX_SCALE, anchor: { x: 200, y: 150 } },
    })
    await allSettled(viewportResetRequestedEvent, { scope })

    const state = scope.getState($viewport)
    const scene = getViewportSceneSize(expert)

    expect(state.camera).toEqual(
      createInitialViewportCamera(
        { width: 400, height: 300 },
        scene,
        getViewportLimits(defaultCellLimits)
      )
    )
    expect(state.mode).toBe('flag')
  })

  test('resets camera, alignment and pan mode when preset changes', async () => {
    const scope = fork()

    await initialize(scope, expert, { width: 400, height: 300 })
    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'reveal',
    })
    await allSettled(panRequestedEvent, {
      scope,
      params: { x: 30, y: -20 },
    })

    const nextViewport = { width: 400, height: 300 }
    await initialize(scope, beginner, nextViewport)

    const state = scope.getState($viewport)
    const scene = getViewportSceneSize(beginner)

    expect(state.config).toEqual({
      rows: beginner.rows,
      cols: beginner.cols,
    })
    expect(state.camera).toEqual(
      createInitialViewportCamera(
        nextViewport,
        scene,
        getViewportLimits(defaultCellLimits)
      )
    )
    expect(state.mode).toBe('pan')
  })
})

describe('viewport model camera operations', () => {
  test('applies pan only in pan mode', async () => {
    const scope = fork()

    await initialize(scope, expert)
    const initial = scope.getState($viewport).camera

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'reveal',
    })
    await allSettled(panRequestedEvent, {
      scope,
      params: { x: -30, y: -20 },
    })

    expect(scope.getState($viewport).camera).toEqual(initial)

    await allSettled(gridInteractionModeSelectedEvent, {
      scope,
      params: 'pan',
    })
    await allSettled(panRequestedEvent, {
      scope,
      params: { x: -30, y: -20 },
    })

    const moved = scope.getState($viewport).camera

    expect(moved.offset.x).toBeCloseTo(initial.offset.x - 30, 10)
    expect(moved.offset.y).toBeCloseTo(initial.offset.y - 20, 10)
  })

  test('leaves camera state unchanged at zoom limits', async () => {
    const scope = fork()

    await initialize(scope, expert)
    const initial = scope.getState($viewport)

    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 1, anchor: { x: 200, y: 150 } },
    })

    expect(scope.getState($viewport)).toBe(initial)

    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 100, anchor: { x: 200, y: 150 } },
    })
    const zoomed = scope.getState($viewport)

    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 100, anchor: { x: 200, y: 150 } },
    })

    expect(scope.getState($viewport)).toBe(zoomed)
    expect(zoomed.camera.scale).toBe(VIEWPORT_MAX_SCALE)
  })

  test('preserves center focus during ordinary resize and keeps working scale', async () => {
    const scope = fork()
    const prevViewport = { width: 400, height: 300 }
    const nextViewport = { width: 500, height: 350 }

    await initialize(scope, expert, prevViewport)
    await allSettled(zoomRequestedEvent, {
      scope,
      params: { scale: 1.4, anchor: { x: 200, y: 150 } },
    })
    const prevState = scope.getState($viewport)
    const focusScene = {
      x:
        (prevViewport.width / 2 - prevState.camera.offset.x) /
        prevState.camera.scale,
      y:
        (prevViewport.height / 2 - prevState.camera.offset.y) /
        prevState.camera.scale,
    }

    await allSettled(viewportUpdatedEvent, {
      scope,
      params: {
        view: nextViewport,
        config: expert,
        cellSizeLimits: defaultCellLimits,
      },
    })

    const nextState = scope.getState($viewport)
    const nextCenterScene = {
      x:
        (nextViewport.width / 2 - nextState.camera.offset.x) /
        nextState.camera.scale,
      y:
        (nextViewport.height / 2 - nextState.camera.offset.y) /
        nextState.camera.scale,
    }

    expect(nextState.camera.scale).toBeCloseTo(prevState.camera.scale, 10)
    expect(Math.abs(nextCenterScene.x - focusScene.x)).toBeLessThanOrEqual(1e-6)
    expect(Math.abs(nextCenterScene.y - focusScene.y)).toBeLessThanOrEqual(1e-6)
  })
})
