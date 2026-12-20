import { useUnit } from 'effector-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PANZOOM_CELL_VISIBLE_MAX,
  PANZOOM_CELL_VISIBLE_MIN,
  PANZOOM_WHEEL_SENSITIVITY,
} from '../constants'
import { normalizeWheelDelta } from '../helpers'
import {
  $panZoomState,
  panZoomPanRequestedEvent,
  panZoomSessionStartedEvent,
  panZoomViewportUpdatedEvent,
  panZoomZoomRequestedEvent,
} from '../model'
import type {
  PanZoomCellSizeLimits,
  PanZoomConfig,
  Point,
  Size,
} from '../types'

const DEFAULT_CELL_SIZE_LIMITS: PanZoomCellSizeLimits = {
  minCellSize: PANZOOM_CELL_VISIBLE_MIN,
  maxCellSize: PANZOOM_CELL_VISIBLE_MAX,
}

const readCellSizeLimits = (
  element: HTMLElement
): PanZoomCellSizeLimits => {
  const styles = getComputedStyle(element)
  const minCellSize = Number.parseFloat(
    styles.getPropertyValue('--panzoom-cell-min-size')
  )
  const maxCellSize = Number.parseFloat(
    styles.getPropertyValue('--panzoom-cell-max-size')
  )

  return {
    minCellSize:
      Number.isFinite(minCellSize) && minCellSize > 0
        ? minCellSize
        : DEFAULT_CELL_SIZE_LIMITS.minCellSize,
    maxCellSize:
      Number.isFinite(maxCellSize) && maxCellSize > 0
        ? maxCellSize
        : DEFAULT_CELL_SIZE_LIMITS.maxCellSize,
  }
}

type PointerGesture =
  | { kind: 'idle' }
  | { kind: 'drag'; pointerId: number; last: Point }
  | {
      kind: 'pinch'
      pointerIds: [number, number]
      startDistance: number
      startScale: number
      anchor: Point
    }
  | { kind: 'blocked' }

type PendingZoom =
  | { kind: 'wheel'; deltaYpx: number; anchor: Point }
  | { kind: 'pinch'; requestedScale: number; anchor: Point }

type PointerLikeEvent = {
  pointerId: number
  pointerType: string
  isPrimary?: boolean
  button: number
  clientX: number
  clientY: number
  preventDefault: () => void
}

const capturePointer = (element: HTMLDivElement, pointerId: number): void => {
  try {
    element.setPointerCapture(pointerId)
  } catch {
    // Pointer capture may be unavailable outside a real pointer lifecycle.
  }
}

const releasePointer = (element: HTMLDivElement, pointerId: number): void => {
  try {
    if (
      typeof element.hasPointerCapture !== 'function' ||
      element.hasPointerCapture(pointerId)
    ) {
      element.releasePointerCapture(pointerId)
    }
  } catch {
    // Releasing an already released pointer is harmless.
  }
}

const isPositiveSize = (size: Size): boolean =>
  Number.isFinite(size.width) &&
  Number.isFinite(size.height) &&
  size.width > 0 &&
  size.height > 0

// ADR-2: single entry point for panzoom viewport observation and gestures.
export const useViewport = (
  config: PanZoomConfig
): {
  containerRef: (node: HTMLDivElement | null) => void
  isPanning: boolean
} => {
  const { rows, cols } = config
  const panZoomState = useUnit($panZoomState)
  const panZoomPan = useUnit(panZoomPanRequestedEvent)
  const panZoomZoom = useUnit(panZoomZoomRequestedEvent)
  const startSession = useUnit(panZoomSessionStartedEvent)
  const updateViewport = useUnit(panZoomViewportUpdatedEvent)

  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [isPanning, setIsPanning] = useState(false)
  const containerRef = useCallback((node: HTMLDivElement | null) => {
    setElement(node)
  }, [])

  const stateRef = useRef({
    scale: panZoomState.camera.scale,
    mode: panZoomState.mode,
    viewportHeight: panZoomState.viewport.height,
    zoomEnabled:
      panZoomState.limits.maxScale > panZoomState.limits.minScale,
  })
  const configRef = useRef<PanZoomConfig>({ rows, cols })
  const cellSizeLimitsRef = useRef<PanZoomCellSizeLimits>(
    DEFAULT_CELL_SIZE_LIMITS
  )
  const lastViewportRef = useRef<Size | null>(null)
  const gestureRef = useRef<PointerGesture>({ kind: 'idle' })
  const pointersRef = useRef<Map<number, Point>>(new Map())
  const capturedRef = useRef<Set<number>>(new Set())
  const pendingPanRef = useRef<Point>({ x: 0, y: 0 })
  const pendingZoomRef = useRef<PendingZoom | null>(null)
  const rafRef = useRef<number | null>(null)
  const suppressClickRef = useRef(false)

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    pendingPanRef.current = { x: 0, y: 0 }
    pendingZoomRef.current = null
  }, [])

  const cancelActiveGesture = useCallback(
    (target: HTMLDivElement | null, suppressClick: boolean) => {
      gestureRef.current = { kind: 'idle' }
      pointersRef.current.clear()
      cancelFrame()

      if (suppressClick) {
        suppressClickRef.current = true
      }

      const capturedIds = Array.from(capturedRef.current)
      capturedRef.current.clear()

      if (target) {
        capturedIds.forEach((pointerId) => releasePointer(target, pointerId))
      }

      setIsPanning(false)
    },
    [cancelFrame]
  )

  const scheduleFrame = useCallback(() => {
    if (rafRef.current !== null) {
      return
    }

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null

      const panDelta = pendingPanRef.current
      pendingPanRef.current = { x: 0, y: 0 }
      const pendingZoom = pendingZoomRef.current
      pendingZoomRef.current = null

      if (panDelta.x !== 0 || panDelta.y !== 0) {
        panZoomPan(panDelta)
      }

      if (!pendingZoom) {
        return
      }

      const requestedScale =
        pendingZoom.kind === 'wheel'
          ? stateRef.current.scale *
            Math.exp(-pendingZoom.deltaYpx * PANZOOM_WHEEL_SENSITIVITY)
          : pendingZoom.requestedScale

      panZoomZoom({ scale: requestedScale, anchor: pendingZoom.anchor })
    })
  }, [panZoomPan, panZoomZoom])

  useEffect(() => {
    startSession()

    return () => {
      startSession()
    }
  }, [startSession])

  useEffect(() => {
    stateRef.current = {
      scale: panZoomState.camera.scale,
      mode: panZoomState.mode,
      viewportHeight: panZoomState.viewport.height,
      zoomEnabled:
        panZoomState.limits.maxScale > panZoomState.limits.minScale,
    }
  }, [
    panZoomState.camera.scale,
    panZoomState.mode,
    panZoomState.viewport.height,
    panZoomState.limits.maxScale,
    panZoomState.limits.minScale,
  ])

  useEffect(() => {
    const previous = configRef.current
    configRef.current = { rows, cols }

    if (previous.rows === rows && previous.cols === cols) {
      return
    }

    if (gestureRef.current.kind !== 'idle') {
      cancelActiveGesture(element, true)
    }

    const viewport = lastViewportRef.current

    if (viewport && isPositiveSize(viewport)) {
      updateViewport({
        viewport,
        config: { rows, cols },
        cellSizeLimits: cellSizeLimitsRef.current,
      })
    }
  }, [rows, cols, element, updateViewport, cancelActiveGesture])

  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1]

      if (!entry) {
        return
      }

      const viewport = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }

      if (!isPositiveSize(viewport)) {
        return
      }

      lastViewportRef.current = viewport
      cellSizeLimitsRef.current = readCellSizeLimits(element)
      const currentConfig = configRef.current

      if (gestureRef.current.kind !== 'idle') {
        cancelActiveGesture(element, true)
      }

      updateViewport({
        viewport,
        config: {
          rows: currentConfig.rows,
          cols: currentConfig.cols,
        },
        cellSizeLimits: cellSizeLimitsRef.current,
      })
    })

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [element, updateViewport, cancelActiveGesture])

  useEffect(() => {
    if (gestureRef.current.kind !== 'idle') {
      cancelActiveGesture(element, true)
    }
  }, [panZoomState.mode, element, cancelActiveGesture])

  useEffect(() => {
    if (!element) {
      return
    }

    const toViewportPoint = (clientX: number, clientY: number): Point => {
      const rect = element.getBoundingClientRect()

      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      }
    }

    const handlePointerDown = (event: PointerLikeEvent): void => {
      if (gestureRef.current.kind === 'idle') {
        suppressClickRef.current = false
      }

      if (stateRef.current.mode !== 'pan' || event.button !== 0) {
        return
      }

      if (gestureRef.current.kind === 'blocked') {
        return
      }

      if (gestureRef.current.kind === 'idle') {
        if (event.isPrimary === false) {
          return
        }

        const point = { x: event.clientX, y: event.clientY }
        gestureRef.current = {
          kind: 'drag',
          pointerId: event.pointerId,
          last: point,
        }
        pointersRef.current.set(event.pointerId, point)
        capturedRef.current.add(event.pointerId)
        capturePointer(element, event.pointerId)
        setIsPanning(true)
        return
      }

      if (gestureRef.current.kind === 'drag') {
        if (
          !stateRef.current.zoomEnabled ||
          event.pointerType !== 'touch' ||
          gestureRef.current.pointerId === event.pointerId
        ) {
          return
        }

        const firstId = gestureRef.current.pointerId
        const first =
          pointersRef.current.get(firstId) ?? gestureRef.current.last
        const second = { x: event.clientX, y: event.clientY }
        const distance = Math.hypot(second.x - first.x, second.y - first.y)
        const centroid = {
          x: (first.x + second.x) / 2,
          y: (first.y + second.y) / 2,
        }

        pointersRef.current.set(event.pointerId, second)
        capturedRef.current.add(event.pointerId)
        capturePointer(element, event.pointerId)
        pendingPanRef.current = { x: 0, y: 0 }
        gestureRef.current = {
          kind: 'pinch',
          pointerIds: [firstId, event.pointerId],
          startDistance: distance,
          startScale: stateRef.current.scale,
          anchor: toViewportPoint(centroid.x, centroid.y),
        }
      }
    }

    const handlePointerMove = (event: PointerLikeEvent): void => {
      const gesture = gestureRef.current

      if (gesture.kind === 'drag') {
        if (event.pointerId !== gesture.pointerId) {
          return
        }

        const current = { x: event.clientX, y: event.clientY }
        const delta = {
          x: current.x - gesture.last.x,
          y: current.y - gesture.last.y,
        }
        gesture.last = current
        pointersRef.current.set(event.pointerId, current)

        if (delta.x !== 0 || delta.y !== 0) {
          pendingPanRef.current = {
            x: pendingPanRef.current.x + delta.x,
            y: pendingPanRef.current.y + delta.y,
          }
          scheduleFrame()
        }
        return
      }

      if (gesture.kind === 'pinch') {
        if (!gesture.pointerIds.includes(event.pointerId)) {
          return
        }

        pointersRef.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        })
        const [firstId, secondId] = gesture.pointerIds
        const first = pointersRef.current.get(firstId)
        const second = pointersRef.current.get(secondId)

        if (!first || !second) {
          return
        }

        const distance = Math.hypot(second.x - first.x, second.y - first.y)

        if (distance <= 0) {
          return
        }

        if (gesture.startDistance <= 0) {
          gesture.startDistance = distance
          gesture.startScale = stateRef.current.scale
          return
        }

        pendingZoomRef.current = {
          kind: 'pinch',
          requestedScale:
            (gesture.startScale * distance) / gesture.startDistance,
          anchor: gesture.anchor,
        }
        scheduleFrame()
      }
    }

    const handlePointerUp = (event: PointerLikeEvent): void => {
      const gesture = gestureRef.current

      if (gesture.kind === 'drag' && event.pointerId === gesture.pointerId) {
        gestureRef.current = { kind: 'idle' }
        pointersRef.current.delete(event.pointerId)
        capturedRef.current.delete(event.pointerId)
        suppressClickRef.current = true
        setIsPanning(false)
        releasePointer(element, event.pointerId)
        return
      }

      if (
        gesture.kind === 'pinch' &&
        gesture.pointerIds.includes(event.pointerId)
      ) {
        capturedRef.current.delete(event.pointerId)
        pointersRef.current.delete(event.pointerId)
        suppressClickRef.current = true
        setIsPanning(false)
        gestureRef.current =
          pointersRef.current.size === 0 ? { kind: 'idle' } : { kind: 'blocked' }
        releasePointer(element, event.pointerId)
        return
      }

      if (gesture.kind === 'blocked' && pointersRef.current.has(event.pointerId)) {
        capturedRef.current.delete(event.pointerId)
        pointersRef.current.delete(event.pointerId)

        if (pointersRef.current.size === 0) {
          gestureRef.current = { kind: 'idle' }
        }

        releasePointer(element, event.pointerId)
      }
    }

    const handlePointerCancel = (event: PointerLikeEvent): void => {
      const gesture = gestureRef.current

      if (gesture.kind === 'idle') {
        return
      }

      const isActive =
        gesture.kind === 'drag'
          ? gesture.pointerId === event.pointerId
          : gesture.kind === 'pinch'
            ? gesture.pointerIds.includes(event.pointerId)
            : pointersRef.current.has(event.pointerId)

      if (isActive) {
        cancelActiveGesture(element, true)
      }
    }

    const handleLostPointerCapture = (event: PointerLikeEvent): void => {
      const gesture = gestureRef.current

      if (gesture.kind === 'idle') {
        return
      }

      const isActive =
        gesture.kind === 'drag'
          ? gesture.pointerId === event.pointerId
          : gesture.kind === 'pinch'
            ? gesture.pointerIds.includes(event.pointerId)
            : pointersRef.current.has(event.pointerId)

      if (isActive) {
        cancelActiveGesture(element, true)
      }
    }

    const handleWheel = (event: WheelEvent): void => {
      if (!stateRef.current.zoomEnabled) {
        return
      }

      const isModified = event.ctrlKey || event.metaKey

      if (isModified && stateRef.current.mode !== 'pan') {
        return
      }

      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const anchor = toViewportPoint(event.clientX, event.clientY)
      const viewportHeight =
        stateRef.current.viewportHeight || rect.height || element.clientHeight
      const deltaYpx = normalizeWheelDelta(
        { deltaY: event.deltaY, deltaMode: event.deltaMode },
        viewportHeight
      )

      pendingZoomRef.current = { kind: 'wheel', deltaYpx, anchor }
      scheduleFrame()
    }

    const handleClickCapture = (event: MouseEvent): void => {
      if (!suppressClickRef.current) {
        return
      }

      suppressClickRef.current = false
      event.preventDefault()
      event.stopPropagation()
    }

    element.addEventListener(
      'pointerdown',
      handlePointerDown as unknown as EventListener
    )
    element.addEventListener(
      'pointermove',
      handlePointerMove as unknown as EventListener
    )
    element.addEventListener(
      'pointerup',
      handlePointerUp as unknown as EventListener
    )
    element.addEventListener(
      'pointercancel',
      handlePointerCancel as unknown as EventListener
    )
    element.addEventListener(
      'lostpointercapture',
      handleLostPointerCapture as unknown as EventListener
    )
    element.addEventListener('wheel', handleWheel, { passive: false })
    element.addEventListener('click', handleClickCapture, true)

    return () => {
      element.removeEventListener(
        'pointerdown',
        handlePointerDown as unknown as EventListener
      )
      element.removeEventListener(
        'pointermove',
        handlePointerMove as unknown as EventListener
      )
      element.removeEventListener(
        'pointerup',
        handlePointerUp as unknown as EventListener
      )
      element.removeEventListener(
        'pointercancel',
        handlePointerCancel as unknown as EventListener
      )
      element.removeEventListener(
        'lostpointercapture',
        handleLostPointerCapture as unknown as EventListener
      )
      element.removeEventListener('wheel', handleWheel)
      element.removeEventListener('click', handleClickCapture, true)
      cancelActiveGesture(element, false)
    }
  }, [element, cancelActiveGesture, scheduleFrame])

  return { containerRef, isPanning }
}
