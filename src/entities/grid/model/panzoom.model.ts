import { createEvent, createStore } from 'effector'
import { PANZOOM_CELL_VISIBLE_MAX, PANZOOM_CELL_VISIBLE_MIN } from '../constants'
import {
  createInitialPanZoomCamera,
  getPanZoomLimits,
  getPanZoomSceneSize,
  panPanZoomCamera,
  resizePanZoomCamera,
  zoomCameraAt,
} from '../helpers'
import type {
  Camera,
  GridInteractionMode,
  PanZoomCellSizeLimits,
  PanZoomConfig,
  PanZoomLimits,
  Point,
  Size,
} from '../types'

export type PanZoomState = {
  config: PanZoomConfig | null
  viewport: Size
  scene: Size
  cellSizeLimits: PanZoomCellSizeLimits
  limits: PanZoomLimits
  camera: Camera
  mode: GridInteractionMode
}

const DEFAULT_CELL_SIZE_LIMITS: PanZoomCellSizeLimits = {
  minCellSize: PANZOOM_CELL_VISIBLE_MIN,
  maxCellSize: PANZOOM_CELL_VISIBLE_MAX,
}

const createInitialState = (): PanZoomState => ({
  config: null,
  viewport: { width: 0, height: 0 },
  scene: { width: 0, height: 0 },
  cellSizeLimits: DEFAULT_CELL_SIZE_LIMITS,
  limits: getPanZoomLimits(DEFAULT_CELL_SIZE_LIMITS),
  camera: { scale: 1, offset: { x: 0, y: 0 } },
  mode: 'reveal',
})

const isPositiveSize = (size: Size): boolean =>
  Number.isFinite(size.width) &&
  Number.isFinite(size.height) &&
  size.width > 0 &&
  size.height > 0

const isPositiveNumber = (value: number): boolean =>
  Number.isFinite(value) && value > 0

type ViewportUpdatePayload = {
  viewport: Size
  config: PanZoomConfig
  cellSizeLimits: PanZoomCellSizeLimits
}

export const panZoomSessionStarted = createEvent<void>()
export const panZoomViewportUpdated = createEvent<ViewportUpdatePayload>()
export const panZoomPanRequested = createEvent<Point>()
export const panZoomZoomRequested = createEvent<{
  scale: number
  anchor: Point
}>()
export const panZoomResetRequested = createEvent<void>()
export const gridInteractionModeSelected = createEvent<GridInteractionMode>()

const applyViewportUpdate = (
  state: PanZoomState,
  { viewport, config, cellSizeLimits }: ViewportUpdatePayload
): PanZoomState => {
  if (!isPositiveSize(viewport)) {
    return state
  }

  const scene = getPanZoomSceneSize(config)
  const limits = getPanZoomLimits(cellSizeLimits)
  const isSameConfig =
    state.config !== null &&
    state.config.rows === config.rows &&
    state.config.cols === config.cols
  const isInitialized = isPositiveSize(state.viewport)
  const shouldInitialize = !isSameConfig || !isInitialized

  if (shouldInitialize) {
    const camera = createInitialPanZoomCamera(viewport, scene, limits)

    return {
      config: { rows: config.rows, cols: config.cols },
      viewport: { ...viewport },
      scene,
      cellSizeLimits: { ...cellSizeLimits },
      limits,
      camera,
      mode: camera.scale < 1 ? 'pan' : 'reveal',
    }
  }

  const camera = resizePanZoomCamera(
    state.camera,
    state.viewport,
    viewport,
    scene,
    limits
  )

  return {
    config: { rows: config.rows, cols: config.cols },
    viewport: { ...viewport },
    scene,
    cellSizeLimits: { ...cellSizeLimits },
    limits,
    camera,
    mode: camera.scale < 1 ? 'pan' : state.mode,
  }
}

const applyPan = (state: PanZoomState, delta: Point): PanZoomState => {
  if (state.mode !== 'pan' || state.config === null) {
    return state
  }

  if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
    return state
  }

  const camera = panPanZoomCamera(
    state.camera,
    delta,
    state.viewport,
    state.scene,
    state.limits
  )

  if (
    camera.scale === state.camera.scale &&
    camera.offset.x === state.camera.offset.x &&
    camera.offset.y === state.camera.offset.y
  ) {
    return state
  }

  return { ...state, camera }
}

const applyZoom = (
  state: PanZoomState,
  { scale, anchor }: { scale: number; anchor: Point }
): PanZoomState => {
  if (state.config === null || !isPositiveSize(state.viewport)) {
    return state
  }

  if (
    !isPositiveNumber(scale) ||
    !Number.isFinite(anchor.x) ||
    !Number.isFinite(anchor.y)
  ) {
    return state
  }

  const camera = zoomCameraAt(
    state.camera,
    scale,
    anchor,
    state.viewport,
    state.scene,
    state.limits
  )
  const mode = camera.scale < 1 ? 'pan' : state.mode

  if (
    camera.scale === state.camera.scale &&
    camera.offset.x === state.camera.offset.x &&
    camera.offset.y === state.camera.offset.y &&
    mode === state.mode
  ) {
    return state
  }

  return { ...state, camera, mode }
}

const applyReset = (state: PanZoomState): PanZoomState => {
  if (state.config === null || !isPositiveSize(state.viewport)) {
    return state
  }

  const camera = createInitialPanZoomCamera(
    state.viewport,
    state.scene,
    state.limits
  )
  const mode = camera.scale < 1 ? 'pan' : state.mode

  return { ...state, camera, mode }
}

const applyInteractionMode = (
  state: PanZoomState,
  mode: GridInteractionMode
): PanZoomState => {
  if (state.mode === mode) {
    return state
  }

  if (mode !== 'pan' && state.camera.scale < 1) {
    return state
  }

  return { ...state, mode }
}

export const $panZoomState = createStore<PanZoomState>(createInitialState())
  .on(panZoomSessionStarted, () => createInitialState())
  .on(panZoomViewportUpdated, applyViewportUpdate)
  .on(panZoomPanRequested, applyPan)
  .on(panZoomZoomRequested, applyZoom)
  .on(panZoomResetRequested, applyReset)
  .on(gridInteractionModeSelected, applyInteractionMode)

export const $panZoomCamera = $panZoomState.map((state) => state.camera)
export const $panZoomLimits = $panZoomState.map((state) => state.limits)
export const $panZoomViewport = $panZoomState.map((state) => state.viewport)
export const $panZoomScene = $panZoomState.map((state) => state.scene)
export const $gridInteractionMode = $panZoomState.map((state) => state.mode)
