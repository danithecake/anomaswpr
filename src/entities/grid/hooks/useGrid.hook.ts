import { useUnit } from 'effector-react'
import { useCallback } from 'react'
import { PANZOOM_ZOOM_STEP } from '../constants'
import {
  $gameStatus,
  $panZoomState,
  gridInteractionModeSelectedEvent,
  panZoomPanRequestedEvent,
  panZoomResetRequestedEvent,
  panZoomZoomRequestedEvent,
} from '../model'
import type {
  Camera,
  GameStatus,
  GridInteractionMode,
  PanZoomLimits,
  Point,
  Size,
} from '../types'

export type GridPanZoom = {
  viewport: Size
  scene: Size
  limits: PanZoomLimits
  camera: Camera
  mode: GridInteractionMode
  isOverview: boolean
  canInteractWithCells: boolean
  isZoomEnabled: boolean
  gameStatus: GameStatus
  pan: (delta: Point) => void
  zoomAt: (scale: number, anchor: Point) => void
  zoomIn: () => void
  zoomOut: () => void
  reset: () => void
  setInteractionMode: (mode: GridInteractionMode) => void
}

export const useGrid = (): GridPanZoom => {
  const state = useUnit($panZoomState)
  const gameStatus = useUnit($gameStatus)
  const pan = useUnit(panZoomPanRequestedEvent)
  const zoomAtRequested = useUnit(panZoomZoomRequestedEvent)
  const reset = useUnit(panZoomResetRequestedEvent)
  const selectInteractionMode = useUnit(gridInteractionModeSelectedEvent)

  const zoomAt = useCallback(
    (scale: number, anchor: Point) => {
      zoomAtRequested({ scale, anchor })
    },
    [zoomAtRequested]
  )
  const zoomIn = useCallback(() => {
    zoomAtRequested({
      scale: state.camera.scale * PANZOOM_ZOOM_STEP,
      anchor: {
        x: state.viewport.width / 2,
        y: state.viewport.height / 2,
      },
    })
  }, [
    zoomAtRequested,
    state.camera.scale,
    state.viewport.width,
    state.viewport.height,
  ])
  const zoomOut = useCallback(() => {
    zoomAtRequested({
      scale: state.camera.scale / PANZOOM_ZOOM_STEP,
      anchor: {
        x: state.viewport.width / 2,
        y: state.viewport.height / 2,
      },
    })
  }, [
    zoomAtRequested,
    state.camera.scale,
    state.viewport.width,
    state.viewport.height,
  ])
  const setInteractionMode = useCallback(
    (mode: GridInteractionMode) => {
      selectInteractionMode(mode)
    },
    [selectInteractionMode]
  )
  const isOverview = state.camera.scale < 1
  const isZoomEnabled = state.limits.maxScale > state.limits.minScale

  return {
    viewport: state.viewport,
    scene: state.scene,
    limits: state.limits,
    camera: state.camera,
    mode: state.mode,
    isOverview,
    canInteractWithCells: !isOverview,
    isZoomEnabled,
    gameStatus,
    pan,
    zoomAt,
    zoomIn,
    zoomOut,
    reset,
    setInteractionMode,
  }
}
