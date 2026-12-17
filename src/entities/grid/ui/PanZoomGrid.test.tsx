import { act, fireEvent, render, screen } from '@testing-library/react'
import { allSettled, fork } from 'effector'
import { Provider } from 'effector-react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { GRID_PRESETS } from '../constants'
import {
  gridInteractionModeSelected,
  initGridFx,
  panZoomZoomRequested,
} from '../model'
import type { GridConfig } from '../types'
import { PanZoomGrid } from './PanZoomGrid'
import cssModule from './PanZoomGrid.module.css'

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

describe('PanZoomGrid', () => {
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

  const renderGrid = async (config: GridConfig) => {
    const scope = fork()
    const onCellClick = vi.fn()
    const onCellFlag = vi.fn()

    await allSettled(initGridFx, { scope, params: config })

    const Wrapper = ({ children }: PropsWithChildren) => (
      <Provider value={scope}>{children}</Provider>
    )
    const view = render(
      <Wrapper>
        <PanZoomGrid
          rows={config.rows}
          cols={config.cols}
          onCellClick={onCellClick}
          onCellFlag={onCellFlag}
        />
      </Wrapper>
    )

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
      await allSettled(gridInteractionModeSelected, {
        scope,
        params: mode,
      })
    })
  }

  test('renders the full HTML board inside a transformed scene with the float layer', async () => {
    const preset = GRID_PRESETS.expert
    const { container } = await renderGrid(preset)

    const cells = screen.getAllByRole('button')
    expect(cells).toHaveLength(preset.rows * preset.cols)

    const scene = container.querySelector<HTMLElement>(
      `.${cssModule.scene}`
    )
    expect(scene).toBeInTheDocument()
    expect(scene?.querySelector('.animate-isometric-float')).toBeInTheDocument()
    expect(scene).toHaveStyle({
      transform: 'translate3d(-514px, -256px, 0) scale(1)',
    })
    expect(scene).toHaveStyle({ padding: '48px' })

    const viewport = container.querySelector(`.${cssModule.viewport}`)
    expect(viewport).toHaveAttribute('data-interaction-mode', 'pan')
    expect(viewport?.className).toContain(cssModule.viewportPan)
  })

  test('toggles pan mode classes and camera transform updates', async () => {
    const preset = GRID_PRESETS.expert
    const { container, scope } = await renderGrid(preset)
    const viewport = container.querySelector(`.${cssModule.viewport}`)

    await selectMode(scope, 'reveal')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'reveal')
    expect(viewport?.className).not.toContain(cssModule.viewportPan)

    await selectMode(scope, 'pan')
    expect(viewport).toHaveAttribute('data-interaction-mode', 'pan')
    expect(viewport?.className).toContain(cssModule.viewportPan)

    act(() => {
      void allSettled(panZoomZoomRequested, {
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
    const preset = GRID_PRESETS.beginner
    const { scope, onCellClick, onCellFlag } = await renderGrid(preset)
    const cell = screen.getByRole('button', { name: 'Cell 0:0' })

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
      await allSettled(panZoomZoomRequested, {
        scope,
        params: { scale: 0.5, anchor: { x: 200, y: 150 } },
      })
    })
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
  })

  test('suppresses synthetic click after pointercancel in pan mode', async () => {
    const preset = GRID_PRESETS.beginner
    const { container, scope, onCellClick } = await renderGrid(preset)
    const viewport = container.querySelector(
      `.${cssModule.viewport}`
    ) as HTMLDivElement
    const cell = screen.getByRole('button', { name: 'Cell 0:0' })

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
