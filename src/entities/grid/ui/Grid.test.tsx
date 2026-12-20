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
import { createEmptyGrid } from '../helpers'
import {
  $grid,
  initGridFx,
  interactionModeSelectedEvent,
  zoomRequestedEvent,
} from '../model'
import type { GridPreset } from '../types'
import { Grid } from './Grid'
import cssModule from './Grid.module.css'

const beginnerPreset: GridPreset = { rows: 9, cols: 9, anomalies: 10 }
const expertPreset: GridPreset = { rows: 16, cols: 30, anomalies: 99 }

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

  const renderGrid = async (preset: GridPreset) => {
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
      preset,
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

  test('does not reinitialize grid when rerendered with the same preset', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      beginnerPreset
    )

    const initialGrid = scope.getState($grid)
    expect(getInitCalls()).toBe(1)
    expect(initialGrid).toHaveLength(beginnerPreset.rows)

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

  test('reinitializes grid when preset changes', async () => {
    const { rerender, scope, props, getInitCalls } = await renderGrid(
      beginnerPreset
    )
    const initialGrid = scope.getState($grid)

    rerender(
      <Provider value={scope}>
        <Grid {...props} preset={expertPreset} />
      </Provider>
    )

    await waitFor(() => {
      expect(getInitCalls()).toBe(2)
    })
    expect(scope.getState($grid)).not.toBe(initialGrid)
    expect(scope.getState($grid)).toHaveLength(expertPreset.rows)
    expect(scope.getState($grid)[0]).toHaveLength(expertPreset.cols)
  })
})

describe('Grid viewport rendering and interaction', () => {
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

  const renderGrid = async (preset: GridPreset) => {
    const scope = fork()
    const onCellClick = vi.fn()
    const onCellFlag = vi.fn()

    const Wrapper = ({ children }: PropsWithChildren) => (
      <Provider value={scope}>{children}</Provider>
    )
    const view = render(
      <Wrapper>
        <Grid
          preset={preset}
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
      await allSettled(interactionModeSelectedEvent, {
        scope,
        params: mode,
      })
    })
  }

  test('renders the full HTML board inside a transformed scene with the float layer', async () => {
    const preset = expertPreset
    const { container } = await renderGrid(expertPreset)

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
    const { container, scope } = await renderGrid(expertPreset)
    const viewport = container.querySelector(`.${cssModule.viewport}`)

    await selectMode(scope, 'reveal')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'reveal')
    expect(viewport?.className).not.toContain(cssModule.viewportPan)

    await selectMode(scope, 'pan')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'pan')
    expect(viewport?.className).toContain(cssModule.viewportPan)

    act(() => {
      void allSettled(zoomRequestedEvent, {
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
    const { scope, onCellClick, onCellFlag } = await renderGrid(beginnerPreset)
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
      await allSettled(zoomRequestedEvent, {
        scope,
        params: { scale: 0.5, anchor: { x: 200, y: 150 } },
      })
    })
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
  })

  test('routes reveal clicks to onCellClick and ignores clicks in pan mode', async () => {
    const { scope, onCellClick, onCellFlag } = await renderGrid(beginnerPreset)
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
    const { scope, onCellClick, onCellFlag } = await renderGrid(beginnerPreset)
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
    const { container, scope, onCellClick } = await renderGrid(beginnerPreset)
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
