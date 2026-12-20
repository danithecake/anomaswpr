import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { allSettled, fork } from 'effector'
import { Provider } from 'effector-react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { GRID_PRESETS } from '../constants'
import { createEmptyGrid } from '../helpers'
import {
  $grid,
  gridInteractionModeSelectedEvent,
  initGridFx,
  panZoomZoomRequestedEvent,
} from '../model'
import type { GridDifficulty } from '../types'
import { Grid } from './Grid'
import cssModule from './Grid.module.css'

const buildRect = (width: number, height: number): DOMRect => ({
  x: 0,
  y: 0,
  left: 0,
  right: width,
  top: 0,
  bottom: height,
  width,
  height,
  toJSON: () => ({}),
})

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

describe('Grid panzoom rendering and interaction', () => {
  let observerCallback: ResizeObserverCallback | null

  beforeEach(() => {
    observerCallback = null
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()

        constructor(callback: ResizeObserverCallback) {
          observerCallback = callback
        }
      }
    )
  })

  const renderGrid = async (difficulty: GridDifficulty) => {
    const scope = fork()
    const onCellClick = vi.fn()
    const onCellFlag = vi.fn()
    const preset = GRID_PRESETS[difficulty]

    const Wrapper = ({ children }: PropsWithChildren) => (
      <Provider value={scope}>{children}</Provider>
    )
    const view = render(
      <Wrapper>
        <Grid
          difficulty={difficulty}
          onCellClick={onCellClick}
          onCellFlag={onCellFlag}
        />
      </Wrapper>
    )

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(preset.rows * preset.cols)
    })

    act(() => {
      observerCallback?.(
        [
          {
            contentRect: buildRect(400, 300),
          } as ResizeObserverEntry,
        ] as ResizeObserverEntry[],
        {} as ResizeObserver
      )
    })

    return { ...view, scope, onCellClick, onCellFlag }
  }

  const selectMode = async (
    scope: ReturnType<typeof fork>,
    mode: 'pan' | 'reveal' | 'flag'
  ): Promise<void> => {
    await act(async () => {
      await allSettled(gridInteractionModeSelectedEvent, {
        scope,
        params: mode,
      })
    })
  }

  test('renders the full HTML board inside a transformed scene with the float layer', async () => {
    const preset = GRID_PRESETS.expert
    const { container } = await renderGrid('expert')

    const cells = screen.getAllByRole('button', { name: /^Cell / })
    expect(cells).toHaveLength(preset.rows * preset.cols)

    const scene = container.querySelector<HTMLElement>(
      `.${cssModule.scene}`
    )
    expect(scene).toBeInTheDocument()
    expect(scene?.querySelector('.animate-isometric-float')).toBeInTheDocument()
    expect(scene).toHaveStyle({
      transform: 'translate3d(0px, 0px, 0) scale(1)',
    })
    expect(scene).toHaveStyle({ padding: '48px' })

    const viewport = container.querySelector(`.${cssModule.viewport}`)
    expect(viewport).toHaveAttribute('data-interaction-mode', 'pan')
    expect(viewport?.className).toContain(cssModule.viewportPan)
  })

  test('toggles pan mode classes and camera transform updates', async () => {
    const { container, scope } = await renderGrid('expert')
    const viewport = container.querySelector(`.${cssModule.viewport}`)

    await selectMode(scope, 'reveal')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'reveal')
    expect(viewport?.className).not.toContain(cssModule.viewportPan)

    await selectMode(scope, 'pan')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'pan')
    expect(viewport?.className).toContain(cssModule.viewportPan)

    act(() => {
      void allSettled(panZoomZoomRequestedEvent, {
        scope,
        params: { scale: 1.25, anchor: { x: 200, y: 150 } },
      })
    })

    const scene = container.querySelector<HTMLElement>(
      `.${cssModule.scene}`
    )
    expect(scene?.style.transform).toContain('scale(1.25)')
  })

  test('gates cell callbacks by interaction mode and overview scale', async () => {
    const { scope, onCellClick, onCellFlag } = await renderGrid('beginner')
    const cell = screen.getByRole('button', { name: /^Cell 0:0,/ })

    fireEvent.click(cell)
    expect(onCellClick).not.toHaveBeenCalled()
    expect(onCellFlag).not.toHaveBeenCalled()

    await selectMode(scope, 'reveal')
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellClick).toHaveBeenCalledWith({ row: 0, col: 0 })
    expect(onCellFlag).not.toHaveBeenCalled()

    await selectMode(scope, 'flag')
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledWith({ row: 0, col: 0 })

    await selectMode(scope, 'pan')
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)

    await selectMode(scope, 'reveal')
    await act(async () => {
      await allSettled(panZoomZoomRequestedEvent, {
        scope,
        params: { scale: 0.5, anchor: { x: 200, y: 150 } },
      })
    })
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
  })

  test('routes reveal clicks to onCellClick and ignores clicks in pan mode', async () => {
    const { scope, onCellClick, onCellFlag } = await renderGrid('beginner')
    const cell = screen.getByRole('button', { name: /^Cell 0:0,/ })

    fireEvent.click(cell)
    expect(onCellClick).not.toHaveBeenCalled()

    await selectMode(scope, 'reveal')
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellClick).toHaveBeenCalledWith({ row: 0, col: 0 })
    expect(onCellFlag).not.toHaveBeenCalled()
  })

  test('routes flag clicks to onCellFlag without calling onCellClick', async () => {
    const { scope, onCellClick, onCellFlag } = await renderGrid('beginner')
    const cell = screen.getByRole('button', { name: /^Cell 0:0,/ })

    await selectMode(scope, 'flag')
    fireEvent.click(cell)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledWith({ row: 0, col: 0 })
    expect(onCellClick).not.toHaveBeenCalled()

    await selectMode(scope, 'pan')
    fireEvent.click(cell)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
    expect(onCellClick).not.toHaveBeenCalled()
  })

  test('suppresses synthetic click after pointercancel in pan mode', async () => {
    const { container, scope, onCellClick } = await renderGrid('beginner')
    const viewport = container.querySelector(
      `.${cssModule.viewport}`
    ) as HTMLDivElement
    const cell = screen.getByRole('button', { name: /^Cell 0:0,/ })

    await selectMode(scope, 'pan')

    act(() => {
      const pointerDown = new MouseEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: 100,
        clientY: 100,
      })
      Object.defineProperties(pointerDown, {
        pointerId: { value: 1 },
        pointerType: { value: 'mouse' },
        isPrimary: { value: true },
      })
      viewport.dispatchEvent(pointerDown)

      const pointerCancel = new MouseEvent('pointercancel', {
        bubbles: true,
        cancelable: true,
        clientX: 100,
        clientY: 100,
      })
      Object.defineProperties(pointerCancel, {
        pointerId: { value: 1 },
        pointerType: { value: 'mouse' },
        isPrimary: { value: true },
      })
      viewport.dispatchEvent(pointerCancel)
    })

    await selectMode(scope, 'reveal')
    fireEvent.click(cell)
    expect(onCellClick).not.toHaveBeenCalled()
  })
})
