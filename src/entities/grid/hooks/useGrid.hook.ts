import { useUnit } from 'effector-react'
import { useCallback } from 'react'
import { VIEWPORT_ZOOM_STEP } from '../constants'
import {
  $gameStatus,
  $viewport,
  gridInteractionModeSelectedEvent,
  panRequestedEvent,
  viewportResetRequestedEvent,
  zoomRequestedEvent,
} from '../model'
import type {
  Camera,
  GameStatus,
  GridInteractionMode,
  ViewportLimits,
  Point,
  Size,
} from '../types'

export type Grid = {
  view: Size
  scene: Size
  limits: ViewportLimits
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

export const useGrid = (): Grid => {
  const state = useUnit($viewport)
  const gameStatus = useUnit($gameStatus)
  const pan = useUnit(panRequestedEvent)
  const zoomAtRequested = useUnit(zoomRequestedEvent)
  const reset = useUnit(viewportResetRequestedEvent)
  const selectInteractionMode = useUnit(gridInteractionModeSelectedEvent)

  const zoomAt = useCallback(
    (scale: number, anchor: Point) => {
      zoomAtRequested({ scale, anchor })
    },
    [zoomAtRequested]
  )
  const zoomIn = useCallback(() => {
    zoomAtRequested({
      scale: state.camera.scale * VIEWPORT_ZOOM_STEP,
      anchor: {
        x: state.view.width / 2,
        y: state.view.height / 2,
      },
    })
  }, [
    zoomAtRequested,
    state.camera.scale,
    state.view.width,
    state.view.height,
  ])
  const zoomOut = useCallback(() => {
    zoomAtRequested({
      scale: state.camera.scale / VIEWPORT_ZOOM_STEP,
      anchor: {
        x: state.view.width / 2,
        y: state.view.height / 2,
      },
    })
  }, [
    zoomAtRequested,
    state.camera.scale,
    state.view.width,
    state.view.height,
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
    view: state.view,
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
