import { act, render, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { GRID_PRESETS } from '../constants'
import { createEmptyGrid } from '../helpers'
import { $grid, initGridFx } from '../model'
import type { GridDifficulty } from '../types'
import { Grid } from './Grid'

describe('Grid lifecycle', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()
      }
    )
  })

  const renderGrid = async (difficulty: GridDifficulty) => {
    let initCalls = 0
    const scope = fork({
      handlers: [
        [
          initGridFx,
          (config: { rows: number; cols: number }) => {
            initCalls += 1
            return createEmptyGrid(config)
          },
        ],
      ],
    })
    const props = {
      difficulty,
      onCellClick: vi.fn(),
    }
    const view = render(
      <Provider value={scope}>
        <Grid {...props} />
      </Provider>
    )

    await act(async () => {
      await Promise.resolve()
    })

    return {
      ...view,
      scope,
      props,
      getInitCalls: () => initCalls,
    }
  }

  test('does not reinitialize grid when rerendered with the same difficulty', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      'beginner'
    )

    const initialGrid = scope.getState($grid)
    expect(getInitCalls()).toBe(1)
    expect(initialGrid).toHaveLength(GRID_PRESETS.beginner.rows)

    rerender(
      <Provider value={scope}>
        <Grid {...props} />
      </Provider>
    )
    await act(async () => {
      await Promise.resolve()
    })
    expect(getInitCalls()).toBe(1)
    expect(scope.getState($grid)).toBe(initialGrid)
  })

  test('reinitializes grid when difficulty changes', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      'beginner'
    )
    const initialGrid = scope.getState($grid)

    rerender(
      <Provider value={scope}>
        <Grid {...props} difficulty="expert" />
      </Provider>
    )

    await waitFor(() => {
      expect(getInitCalls()).toBe(2)
    })
    expect(scope.getState($grid)).not.toBe(initialGrid)
    expect(scope.getState($grid)).toHaveLength(GRID_PRESETS.expert.rows)
    expect(scope.getState($grid)[0]).toHaveLength(GRID_PRESETS.expert.cols)
  })
})
