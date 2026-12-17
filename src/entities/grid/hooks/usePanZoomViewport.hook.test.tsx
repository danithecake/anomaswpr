import { act, renderHook } from '@testing-library/react'
import { allSettled, fork } from 'effector'
import { Provider } from 'effector-react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Mock } from 'vitest'
import { GRID_PRESETS, PANZOOM_WHEEL_SENSITIVITY } from '../constants'
import {
  $panZoomState,
  gridInteractionModeSelected,
} from '../model'
import type { PanZoomConfig } from '../types'
import { usePanZoomViewport } from './usePanZoomViewport.hook'

type ResizeObserverCallbackRef = {
  callback: ResizeObserverCallback | null
  observe: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
}

type PointerEventInit = {
  pointerId?: number
  pointerType?: string
  isPrimary?: boolean
  button?: number
  clientX?: number
  clientY?: number
}

const expectClose = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1e-6)
}

const buildRect = (width: number, height: number): DOMRect => ({
  x: 0,
  y: 0,
  left: 0,
  top: 0,
  right: width,
  bottom: height,
  width,
  height,
  toJSON: () => ({}),
})

describe('usePanZoomViewport', () => {
  let observerRef: ResizeObserverCallbackRef
  let rafCallbacks: Map<number, FrameRequestCallback>
  let nextRafId: number
  let requestAnimationFrameMock: ReturnType<typeof vi.fn>
  let cancelAnimationFrameMock: ReturnType<typeof vi.fn>
  let setPointerCaptureSpy: Mock<() => void>
  let releasePointerCaptureSpy: Mock<() => void>

  beforeEach(() => {
    observerRef = {
      callback: null,
      observe: vi.fn(),
      disconnect: vi.fn(),
    }
    rafCallbacks = new Map()
    nextRafId = 1
    requestAnimationFrameMock = vi.fn((callback: FrameRequestCallback) => {
      const id = nextRafId
      nextRafId += 1
      rafCallbacks.set(id, callback)
      return id
    })
    cancelAnimationFrameMock = vi.fn((id: number) => {
      rafCallbacks.delete(id)
    })

    vi.stubGlobal('requestAnimationFrame', requestAnimationFrameMock)
    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameMock)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observerRef.observe
        disconnect = observerRef.disconnect

        constructor(callback: ResizeObserverCallback) {
          observerRef.callback = callback
        }
      }
    )
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  const flushFrames = (): void => {
    const frames = Array.from(rafCallbacks.entries())
    rafCallbacks.clear()
    frames.forEach(([, callback]) => callback(0))
  }

  const createElement = (
    width = 400,
    height = 300
  ): HTMLDivElement => {
    const element = document.createElement('div')
    element.getBoundingClientRect = vi.fn(() => buildRect(width, height))
    setPointerCaptureSpy = vi.fn()
    releasePointerCaptureSpy = vi.fn()
    element.setPointerCapture = setPointerCaptureSpy
    element.hasPointerCapture = vi.fn(() => true)
    element.releasePointerCapture = releasePointerCaptureSpy
    document.body.appendChild(element)
    return element
  }

  const emitResize = (width: number, height: number): void => {
    act(() => {
      observerRef.callback?.(
        [
          {
            contentRect: buildRect(width, height),
          } as ResizeObserverEntry,
        ] as ResizeObserverEntry[],
        {} as ResizeObserver
      )
    })
  }

  const setup = (
    config: PanZoomConfig = GRID_PRESETS.expert,
    viewport = { width: 400, height: 300 }
  ) => {
    const scope = fork()
    const Wrapper = ({ children }: PropsWithChildren) => (
      <Provider value={scope}>{children}</Provider>
    )
    const { result, unmount } = renderHook(
      () => usePanZoomViewport(config),
      { wrapper: Wrapper }
    )
    const element = createElement(viewport.width, viewport.height)
    act(() => {
      result.current.containerRef(element)
    })
    emitResize(viewport.width, viewport.height)
    return { scope, result, element, unmount }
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

  const dispatchPointer = (
    element: HTMLElement,
    type: string,
    init: PointerEventInit = {}
  ): MouseEvent => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: init.button ?? 0,
      clientX: init.clientX ?? 0,
      clientY: init.clientY ?? 0,
    })
    Object.defineProperties(event, {
      pointerId: { value: init.pointerId ?? 1 },
      pointerType: { value: init.pointerType ?? 'mouse' },
      isPrimary: { value: init.isPrimary ?? true },
    })
    element.dispatchEvent(event)
    return event
  }

  const dispatchWheel = (
    element: HTMLElement,
    init: {
      deltaY: number
      deltaMode?: number
      clientX?: number
      clientY?: number
      ctrlKey?: boolean
      metaKey?: boolean
    }
  ): WheelEvent => {
    const event = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: init.deltaY,
      deltaMode: init.deltaMode ?? 0,
      clientX: init.clientX ?? 0,
      clientY: init.clientY ?? 0,
      ctrlKey: init.ctrlKey ?? false,
      metaKey: init.metaKey ?? false,
    })
    element.dispatchEvent(event)
    return event
  }

  test('ignores zero measurements and initializes on the first positive resize', () => {
    const scope = fork()
    const Wrapper = ({ children }: PropsWithChildren) => (
      <Provider value={scope}>{children}</Provider>
    )
    const { result } = renderHook(
      () => usePanZoomViewport(GRID_PRESETS.expert),
      { wrapper: Wrapper }
    )

    act(() => {
      result.current.containerRef(createElement())
    })
    emitResize(0, 0)

    const zeroState = scope.getState($panZoomState)
    expect(zeroState.config).toBeNull()
    expect(Number.isFinite(zeroState.camera.scale)).toBe(true)

    emitResize(400, 300)

    const state = scope.getState($panZoomState)
    expect(state.viewport).toEqual({ width: 400, height: 300 })
    expect(observerRef.observe).toHaveBeenCalledTimes(1)
  })

  test('coalesces wheel events into one rAF update and preserves cursor anchor', () => {
    const { scope, element } = setup()
    const initial = scope.getState($panZoomState).camera
    const anchor = { x: 200, y: 150 }
    const scenePointBefore = {
      x: (anchor.x - initial.offset.x) / initial.scale,
      y: (anchor.y - initial.offset.y) / initial.scale,
    }

    let firstEvent: WheelEvent
    let secondEvent: WheelEvent
    act(() => {
      firstEvent = dispatchWheel(element, {
        deltaY: -100,
        clientX: anchor.x,
        clientY: anchor.y,
      })
      secondEvent = dispatchWheel(element, {
        deltaY: -50,
        clientX: anchor.x,
        clientY: anchor.y,
      })
    })

    expect(firstEvent!.defaultPrevented).toBe(true)
    expect(secondEvent!.defaultPrevented).toBe(true)
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(1)

    act(() => {
      flushFrames()
    })

    const camera = scope.getState($panZoomState).camera
    expectClose(
      camera.scale,
      Math.exp(50 * PANZOOM_WHEEL_SENSITIVITY)
    )
    const scenePointAfter = {
      x: (anchor.x - camera.offset.x) / camera.scale,
      y: (anchor.y - camera.offset.y) / camera.scale,
    }
    expectClose(scenePointAfter.x, scenePointBefore.x)
    expectClose(scenePointAfter.y, scenePointBefore.y)
  })

  test('leaves ctrl and meta wheel untouched in reveal but handles it in pan', async () => {
    const { scope, element } = setup()
    const initialScale = scope.getState($panZoomState).camera.scale
    await selectMode(scope, 'reveal')

    let revealEvent: WheelEvent
    act(() => {
      revealEvent = dispatchWheel(element, {
        deltaY: -80,
        ctrlKey: true,
        clientX: 200,
        clientY: 150,
      })
    })

    expect(revealEvent!.defaultPrevented).toBe(false)
    expect(requestAnimationFrameMock).not.toHaveBeenCalled()

    await selectMode(scope, 'pan')

    let panEvent: WheelEvent
    act(() => {
      panEvent = dispatchWheel(element, {
        deltaY: -80,
        metaKey: true,
        clientX: 200,
        clientY: 150,
      })
    })
    expect(panEvent!.defaultPrevented).toBe(true)
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(1)

    act(() => {
      flushFrames()
    })
    expect(scope.getState($panZoomState).camera.scale).toBeGreaterThan(
      initialScale
    )
  })

  test('disables wheel and pinch zoom when computed styles report xl fixed 40px cells', async () => {
    vi.stubGlobal(
      'getComputedStyle',
      () =>
        ({
          getPropertyValue: (property: string) =>
            property === '--panzoom-cell-min-size' ||
            property === '--panzoom-cell-max-size'
              ? '40px'
              : '',
        }) as CSSStyleDeclaration
    )
    const { scope, element } = setup()

    expect(scope.getState($panZoomState).limits).toEqual({
      minScale: 1,
      maxScale: 1,
      initialScale: 1,
    })

    let wheelEvent: WheelEvent
    act(() => {
      wheelEvent = dispatchWheel(element, {
        deltaY: -50,
        clientX: 200,
        clientY: 150,
      })
    })
    expect(wheelEvent!.defaultPrevented).toBe(false)
    expect(requestAnimationFrameMock).not.toHaveBeenCalled()

    await selectMode(scope, 'pan')
    act(() => {
      wheelEvent = dispatchWheel(element, {
        deltaY: -50,
        ctrlKey: true,
        clientX: 200,
        clientY: 150,
      })
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointerdown', {
        pointerId: 2,
        pointerType: 'touch',
        isPrimary: false,
        clientX: 200,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        pointerType: 'touch',
        clientX: 300,
        clientY: 100,
      })
      flushFrames()
    })
    expect(wheelEvent!.defaultPrevented).toBe(false)
    expect(requestAnimationFrameMock).not.toHaveBeenCalled()
    expect(scope.getState($panZoomState).camera.scale).toBe(1)
  })

  test('reads lg cell limits from computed styles and limits zoom to 24px cells', () => {
    vi.stubGlobal(
      'getComputedStyle',
      () =>
        ({
          getPropertyValue: (property: string) =>
            property === '--panzoom-cell-min-size'
              ? '24px'
              : property === '--panzoom-cell-max-size'
                ? '40px'
                : '',
        }) as CSSStyleDeclaration
    )
    const { scope, element } = setup()

    expect(scope.getState($panZoomState).limits).toEqual({
      minScale: 0.6,
      maxScale: 1,
      initialScale: 1,
    })

    act(() => {
      dispatchWheel(element, {
        deltaY: -50,
        clientX: 200,
        clientY: 150,
      })
      flushFrames()
    })
    expect(scope.getState($panZoomState).camera.scale).toBe(1)

    act(() => {
      dispatchWheel(element, {
        deltaY: 1000,
        clientX: 200,
        clientY: 150,
      })
      flushFrames()
    })
    expect(scope.getState($panZoomState).camera.scale).toBeCloseTo(0.6, 10)
  })

  test('does not pan on pointer drag in reveal or flag modes', async () => {
    const { scope, element } = setup()
    const initialCamera = scope.getState($panZoomState).camera

    await selectMode(scope, 'reveal')
    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 180,
        clientY: 150,
      })
      dispatchPointer(element, 'pointerup', {
        pointerId: 1,
        clientX: 180,
        clientY: 150,
      })
      flushFrames()
    })

    expect(requestAnimationFrameMock).not.toHaveBeenCalled()
    expect(scope.getState($panZoomState).camera).toEqual(initialCamera)

    await selectMode(scope, 'flag')
    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 2,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        clientX: 180,
        clientY: 150,
      })
      dispatchPointer(element, 'pointerup', {
        pointerId: 2,
        clientX: 180,
        clientY: 150,
      })
      flushFrames()
    })

    expect(requestAnimationFrameMock).not.toHaveBeenCalled()
    expect(scope.getState($panZoomState).camera).toEqual(initialCamera)
  })

  test('pans in pan mode with pointer capture and one rAF update per frame', async () => {
    const { scope, result, element } = setup()
    const initialCamera = scope.getState($panZoomState).camera
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      })
    })
    expect(setPointerCaptureSpy).toHaveBeenCalledWith(1)
    expect(result.current.isPanning).toBe(true)

    act(() => {
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 70,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 40,
        clientY: 80,
      })
    })
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(1)

    act(() => {
      flushFrames()
      dispatchPointer(element, 'pointerup', {
        pointerId: 1,
        clientX: 40,
        clientY: 80,
      })
    })

    const camera = scope.getState($panZoomState).camera
    expectClose(camera.offset.x, initialCamera.offset.x - 60)
    expectClose(camera.offset.y, initialCamera.offset.y - 20)
    expect(releasePointerCaptureSpy).toHaveBeenCalledWith(1)
    expect(result.current.isPanning).toBe(false)
  })

  test('pinch scales around the initial centroid without two-finger pan', async () => {
    const { scope, element } = setup()
    const initialCamera = scope.getState($panZoomState).camera
    const anchor = { x: 150, y: 100 }
    const scenePointBefore = {
      x: (anchor.x - initialCamera.offset.x) / initialCamera.scale,
      y: (anchor.y - initialCamera.offset.y) / initialCamera.scale,
    }
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointerdown', {
        pointerId: 2,
        pointerType: 'touch',
        isPrimary: false,
        clientX: 200,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        pointerType: 'touch',
        clientX: 300,
        clientY: 100,
      })
    })
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(1)

    act(() => {
      flushFrames()
    })

    const camera = scope.getState($panZoomState).camera
    expect(camera.scale).toBeGreaterThan(initialCamera.scale)
    const scenePointAfter = {
      x: (anchor.x - camera.offset.x) / camera.scale,
      y: (anchor.y - camera.offset.y) / camera.scale,
    }
    expectClose(scenePointAfter.x, scenePointBefore.x)
    expectClose(scenePointAfter.y, scenePointBefore.y)

    const cameraAfterPinch = scope.getState($panZoomState).camera
    act(() => {
      dispatchPointer(element, 'pointerup', {
        pointerId: 2,
        pointerType: 'touch',
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 180,
        clientY: 180,
      })
      flushFrames()
    })
    expect(scope.getState($panZoomState).camera).toEqual(cameraAfterPinch)

    act(() => {
      dispatchPointer(element, 'pointerup', {
        pointerId: 1,
        pointerType: 'touch',
      })
      dispatchPointer(element, 'pointerdown', {
        pointerId: 3,
        pointerType: 'touch',
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 3,
        pointerType: 'touch',
        clientX: 120,
        clientY: 110,
      })
      flushFrames()
    })
    expect(scope.getState($panZoomState).camera.offset.x).not.toBe(
      cameraAfterPinch.offset.x
    )
  })

  test('ignores centroid movement during pinch and waits for positive start distance', async () => {
    const { scope, element } = setup()
    const initialCamera = scope.getState($panZoomState).camera
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointerdown', {
        pointerId: 2,
        pointerType: 'touch',
        isPrimary: false,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        pointerType: 'touch',
        clientX: 200,
        clientY: 100,
      })
    })

    expect(requestAnimationFrameMock).not.toHaveBeenCalled()
    const cameraAfterZeroDistance = scope.getState($panZoomState).camera
    expect(Number.isFinite(cameraAfterZeroDistance.scale)).toBe(true)

    act(() => {
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 150,
        clientY: 150,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        pointerType: 'touch',
        clientX: 250,
        clientY: 150,
      })
      flushFrames()
    })

    expect(scope.getState($panZoomState).camera).toEqual(initialCamera)
  })

  test('cancels gesture updates and suppresses click on pointercancel', async () => {
    const { scope, element } = setup()
    const initialCamera = scope.getState($panZoomState).camera
    const button = document.createElement('button')
    const clickSpy = vi.fn()
    button.addEventListener('click', clickSpy)
    element.appendChild(button)
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 200,
        clientY: 150,
      })
      dispatchPointer(element, 'pointercancel', {
        pointerId: 1,
        clientX: 200,
        clientY: 150,
      })
    })

    expect(cancelAnimationFrameMock).toHaveBeenCalledTimes(1)
    expect(releasePointerCaptureSpy).toHaveBeenCalledWith(1)
    act(() => {
      flushFrames()
      button.click()
    })
    expect(scope.getState($panZoomState).camera).toEqual(initialCamera)
    expect(clickSpy).not.toHaveBeenCalled()
  })

  test('cancels gesture on lost capture, mode change and resize', async () => {
    const { scope, result, element } = setup()
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 140,
        clientY: 120,
      })
      dispatchPointer(element, 'lostpointercapture', {
        pointerId: 1,
        clientX: 140,
        clientY: 120,
      })
    })
    expect(result.current.isPanning).toBe(false)
    expect(releasePointerCaptureSpy).toHaveBeenCalled()

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 2,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 2,
        clientX: 140,
        clientY: 120,
      })
    })
    await selectMode(scope, 'reveal')
    expect(result.current.isPanning).toBe(false)

    await selectMode(scope, 'pan')
    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 3,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 3,
        clientX: 140,
        clientY: 120,
      })
    })
    emitResize(520, 360)
    expect(result.current.isPanning).toBe(false)
  })

  test('cleans up observer, frame, capture and listeners on unmount', async () => {
    const { scope, element, unmount } = setup()
    await selectMode(scope, 'pan')

    act(() => {
      dispatchPointer(element, 'pointerdown', {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      })
      dispatchPointer(element, 'pointermove', {
        pointerId: 1,
        clientX: 140,
        clientY: 120,
      })
    })

    unmount()

    expect(observerRef.disconnect).toHaveBeenCalledTimes(1)
    expect(releasePointerCaptureSpy).toHaveBeenCalledWith(1)
    expect(scope.getState($panZoomState).config).toBeNull()
    const callsBeforeWheel = requestAnimationFrameMock.mock.calls.length
    act(() => {
      dispatchWheel(element, { deltaY: -100, clientX: 100, clientY: 100 })
    })
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(callsBeforeWheel)
  })
})
