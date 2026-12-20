import { createEvent, createStore } from 'effector'
import {
  VIEWPORT_CELL_VISIBLE_MAX,
  VIEWPORT_CELL_VISIBLE_MIN,
} from '../constants'
import {
  createInitialViewportCamera,
  getViewportLimits,
  getViewportSceneSize,
  panViewportCamera,
  resizeViewportCamera,
  zoomCameraAt,
} from '../helpers'
import type {
  Camera,
  ViewportCellSizeLimits,
  ViewportConfig,
  ViewportLimits,
  Point,
  Size,
} from '../types'

export type ViewportMode = 'pan' | 'reveal' | 'flag'

export type ViewportState = {
  config: ViewportConfig | null
  view: Size
  scene: Size
  cellSizeLimits: ViewportCellSizeLimits
  limits: ViewportLimits
  camera: Camera
  mode: ViewportMode
}

const DEFAULT_CELL_SIZE_LIMITS: ViewportCellSizeLimits = {
  minCellSize: VIEWPORT_CELL_VISIBLE_MIN,
  maxCellSize: VIEWPORT_CELL_VISIBLE_MAX,
}

const createInitialState = (): ViewportState => ({
  config: null,
  view: { width: 0, height: 0 },
  scene: { width: 0, height: 0 },
  cellSizeLimits: DEFAULT_CELL_SIZE_LIMITS,
  limits: getViewportLimits(DEFAULT_CELL_SIZE_LIMITS),
  camera: { scale: 1, offset: { x: 0, y: 0 } },
  mode: 'pan',
})

const isPositiveSize = (size: Size): boolean =>
  Number.isFinite(size.width) &&
  Number.isFinite(size.height) &&
  size.width > 0 &&
  size.height > 0

const isPositiveNumber = (value: number): boolean =>
  Number.isFinite(value) && value > 0

type ViewportUpdatePayload = {
  view: Size
  config: ViewportConfig
  cellSizeLimits: ViewportCellSizeLimits
}

export const viewportSessionStartedEvent = createEvent<void>()
export const viewportUpdatedEvent = createEvent<ViewportUpdatePayload>()
export const panRequestedEvent = createEvent<Point>()
export const zoomRequestedEvent = createEvent<{
  scale: number
  anchor: Point
}>()
export const viewportResetRequestedEvent = createEvent<void>()
export const interactionModeSelectedEvent = createEvent<ViewportMode>()

export const $viewport = createStore<ViewportState>(createInitialState())
  .on(viewportSessionStartedEvent, () => createInitialState())
  .on(viewportUpdatedEvent, (state, { view, config, cellSizeLimits }) => {
    if (!isPositiveSize(view)) {
      return state
    }

    const scene = getViewportSceneSize(config)
    const limits = getViewportLimits(cellSizeLimits)
    const isSameConfig =
      state.config !== null &&
      state.config.rows === config.rows &&
      state.config.cols === config.cols
    const isInitialized = isPositiveSize(state.view)
    const shouldInitialize = !isSameConfig || !isInitialized

    if (shouldInitialize) {
      const camera = createInitialViewportCamera(view, scene, limits)

      return {
        config: { rows: config.rows, cols: config.cols },
        view: { ...view },
        scene,
        cellSizeLimits: { ...cellSizeLimits },
        limits,
        camera,
        mode: 'pan',
      }
    }

    const camera = resizeViewportCamera(
      state.camera,
      state.view,
      view,
      scene,
      limits
    )

    return {
      config: { rows: config.rows, cols: config.cols },
      view: { ...view },
      scene,
      cellSizeLimits: { ...cellSizeLimits },
      limits,
      camera,
      mode: camera.scale < 1 ? 'pan' : state.mode,
    }
  })
  .on(panRequestedEvent, (state, delta) => {
    if (state.mode !== 'pan' || state.config === null) {
      return state
    }

    if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
      return state
    }

    const camera = panViewportCamera(
      state.camera,
      delta,
      state.view,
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
  })
  .on(zoomRequestedEvent, (state, { scale, anchor }) => {
    if (state.config === null || !isPositiveSize(state.view)) {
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
      state.view,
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
  })
  .on(viewportResetRequestedEvent, (state) => {
    if (state.config === null || !isPositiveSize(state.view)) {
      return state
    }

    const camera = createInitialViewportCamera(
      state.view,
      state.scene,
      state.limits
    )
    const mode = camera.scale < 1 ? 'pan' : state.mode

    return { ...state, camera, mode }
  })
  .on(interactionModeSelectedEvent, (state, mode) => {
    if (state.mode === mode) {
      return state
    }

    if (mode !== 'pan' && state.camera.scale < 1) {
      return state
    }

    return { ...state, mode }
  })

export const $viewportCamera = $viewport.map((state) => state.camera)
export const $viewportLimits = $viewport.map((state) => state.limits)
export const $viewportView = $viewport.map((state) => state.view)
export const $viewportScene = $viewport.map((state) => state.scene)
export const $viewportInteractionMode = $viewport.map((state) => state.mode)
