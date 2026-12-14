import { act, render, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { GRID_PRESETS } from '../constants'
import { createEmptyGrid } from '../helpers'
import { $grid, initGridFx } from '../model'
import type { GridDifficulty, GridNavigationMode } from '../types'
import { Grid } from './Grid'

describe('Grid navigation lifecycle', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()
      }
    )
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({
      width: 1600,
      height: 400,
    } as DOMRect)
  })

  const renderGrid = async (
    difficulty: GridDifficulty,
    navigation: GridNavigationMode
  ) => {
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
      navigation,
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

  test('does not reinitialize grid when navigation changes', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      'beginner',
      'scroll'
    )

    const initialGrid = scope.getState($grid)
    expect(getInitCalls()).toBe(1)
    expect(initialGrid).toHaveLength(GRID_PRESETS.beginner.rows)

    for (const navigation of ['panzoom', 'scroll'] as const) {
      rerender(
        <Provider value={scope}>
          <Grid {...props} navigation={navigation} />
        </Provider>
      )
      await act(async () => {
        await Promise.resolve()
      })
      expect(getInitCalls()).toBe(1)
      expect(scope.getState($grid)).toBe(initialGrid)
    }
  })

  test('reinitializes grid when difficulty changes', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      'beginner',
      'panzoom'
    )
    const initialGrid = scope.getState($grid)

    rerender(
      <Provider value={scope}>
        <Grid {...props} difficulty="expert" navigation="panzoom" />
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
