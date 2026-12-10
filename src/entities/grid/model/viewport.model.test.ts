import { allSettled, fork } from 'effector'
import { describe, expect, test } from 'vitest'
import { CELL_SIZE, GRID_PRESETS } from '../constants'
import { initFx } from './grid.model'
import { $scroll, $viewport, calcViewportFx } from './viewport.model'

const createBounds = (width: number, height: number): DOMRect =>
  ({ width, height }) as DOMRect

describe('calcViewportFx', () => {
  test('clamps viewport cols and rows to the provided grid size', async () => {
    const scope = fork()
    const preset = GRID_PRESETS.beginner

    await allSettled(calcViewportFx, {
      scope,
      params: {
        bounds: createBounds(1600, 400),
        rows: preset.rows,
        cols: preset.cols,
      },
    })

    const viewport = scope.getState($viewport)

    expect(viewport.cols).toBe(preset.cols)
    expect(viewport.rows).toBe(preset.rows)
    expect(viewport.cols).toBeLessThanOrEqual(preset.cols)
    expect(viewport.rows).toBeLessThanOrEqual(preset.rows)
  })

  test('keeps the cell size within the configured range', async () => {
    const scope = fork()

    await allSettled(calcViewportFx, {
      scope,
      params: {
        bounds: createBounds(1600, 400),
        rows: GRID_PRESETS.expert.rows,
        cols: GRID_PRESETS.expert.cols,
      },
    })

    const viewport = scope.getState($viewport)

    expect(viewport.cell).toBeGreaterThanOrEqual(CELL_SIZE.min)
    expect(viewport.cell).toBeLessThanOrEqual(CELL_SIZE.max)
  })
})

describe('$scroll', () => {
  test('keeps the scroll limits empty while the whole preset fits', async () => {
    const scope = fork()
    const preset = GRID_PRESETS.beginner

    await allSettled(initFx, { scope, params: preset })
    await allSettled(calcViewportFx, {
      scope,
      params: {
        bounds: createBounds(1600, 400),
        rows: preset.rows,
        cols: preset.cols,
      },
    })

    expect(scope.getState($scroll)).toEqual({
      position: { col: 0, row: 0 },
      limit: { col: 0, row: 0 },
    })
  })

  test('limits scrolling by the visible part of the active preset', async () => {
    const scope = fork()
    const preset = GRID_PRESETS.expert

    await allSettled(initFx, { scope, params: preset })
    await allSettled(calcViewportFx, {
      scope,
      params: {
        bounds: createBounds(1000, 1000),
        rows: preset.rows,
        cols: preset.cols,
      },
    })

    const viewport = scope.getState($viewport)
    const scroll = scope.getState($scroll)

    expect(scroll.limit.col).toBe(Math.max(0, preset.cols - viewport.cols))
    expect(scroll.limit.row).toBe(Math.max(0, preset.rows - viewport.rows))
    expect(scroll.limit.col).toBe(3)
    expect(scroll.limit.row).toBe(0)
    expect(scroll.position).toEqual({ col: 0, row: 0 })
  })
})
