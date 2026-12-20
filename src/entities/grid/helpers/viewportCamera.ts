import {
  VIEWPORT_CELL_OUTER_BASE,
  VIEWPORT_CELL_VISIBLE_BASE,
  VIEWPORT_CELL_VISIBLE_MAX,
  VIEWPORT_CELL_VISIBLE_MIN,
  VIEWPORT_GRID_FRAME_GUTTER,
  VIEWPORT_SCENE_MARGIN,
} from '../constants'
import type {
  Camera,
  ViewportCellSizeLimits,
  ViewportConfig,
  ViewportLimits,
  Point,
  Size,
  WheelDeltaLike,
} from '../types'

const isPositiveSize = (size: Size): boolean =>
  Number.isFinite(size.width) &&
  Number.isFinite(size.height) &&
  size.width > 0 &&
  size.height > 0

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

const DEFAULT_CELL_SIZE_LIMITS: ViewportCellSizeLimits = {
  minCellSize: VIEWPORT_CELL_VISIBLE_MIN,
  maxCellSize: VIEWPORT_CELL_VISIBLE_MAX,
}

const normalizeCellSizeLimits = (
  limits: ViewportCellSizeLimits = DEFAULT_CELL_SIZE_LIMITS
): ViewportCellSizeLimits => {
  const minCellSize =
    Number.isFinite(limits.minCellSize) && limits.minCellSize > 0
      ? limits.minCellSize
      : DEFAULT_CELL_SIZE_LIMITS.minCellSize
  const maxCellSize =
    Number.isFinite(limits.maxCellSize) && limits.maxCellSize > 0
      ? limits.maxCellSize
      : DEFAULT_CELL_SIZE_LIMITS.maxCellSize

  return minCellSize <= maxCellSize
    ? { minCellSize, maxCellSize }
    : { minCellSize: maxCellSize, maxCellSize: minCellSize }
}

export const getViewportSceneSize = (
  config: Pick<ViewportConfig, 'rows' | 'cols'>
): Size => {
  const baseFrameWidth =
    config.cols * VIEWPORT_CELL_OUTER_BASE + VIEWPORT_GRID_FRAME_GUTTER
  const baseFrameHeight =
    config.rows * VIEWPORT_CELL_OUTER_BASE + VIEWPORT_GRID_FRAME_GUTTER

  return {
    width: baseFrameWidth + VIEWPORT_SCENE_MARGIN * 2,
    height: baseFrameHeight + VIEWPORT_SCENE_MARGIN * 2,
  }
}

export const getViewportLimits = (
  cellSizeLimits: ViewportCellSizeLimits = DEFAULT_CELL_SIZE_LIMITS
): ViewportLimits => {
  const { minCellSize, maxCellSize } =
    normalizeCellSizeLimits(cellSizeLimits)
  const minScale = minCellSize / VIEWPORT_CELL_VISIBLE_BASE
  const maxScale = maxCellSize / VIEWPORT_CELL_VISIBLE_BASE

  return {
    minScale,
    maxScale,
    initialScale: clamp(1, minScale, maxScale),
  }
}

const clampAxis = (
  offset: number,
  viewportSize: number,
  scaledSceneSize: number
): number => {
  const boundary = viewportSize - scaledSceneSize

  return clamp(offset, Math.min(0, boundary), Math.max(0, boundary))
}

export const clampViewportCamera = (
  camera: Camera,
  viewport: Size,
  scene: Size,
  limits: ViewportLimits
): Camera => {
  const scale = clamp(camera.scale, limits.minScale, limits.maxScale)

  if (!isPositiveSize(viewport) || !isPositiveSize(scene)) {
    return {
      scale,
      offset: { x: 0, y: 0 },
    }
  }

  const scaledWidth = scene.width * scale
  const scaledHeight = scene.height * scale

  return {
    scale,
    offset: {
      x: clampAxis(camera.offset.x, viewport.width, scaledWidth),
      y: clampAxis(camera.offset.y, viewport.height, scaledHeight),
    },
  }
}

export const createInitialViewportCamera = (
  viewport: Size,
  scene: Size,
  limits: ViewportLimits = getViewportLimits()
): Camera => {
  if (!isPositiveSize(viewport) || !isPositiveSize(scene)) {
    return { scale: limits.initialScale, offset: { x: 0, y: 0 } }
  }

  const scale = limits.initialScale
  const scaledSceneWidth = scene.width * scale
  const scaledSceneHeight = scene.height * scale
  const offset = {
    x:
      scaledSceneWidth <= viewport.width
        ? (viewport.width - scaledSceneWidth) / 2
        : 0,
    y:
      scaledSceneHeight <= viewport.height
        ? (viewport.height - scaledSceneHeight) / 2
        : 0,
  }

  return clampViewportCamera(
    {
      scale,
      offset,
    },
    viewport,
    scene,
    limits
  )
}

export const panViewportCamera = (
  camera: Camera,
  delta: Point,
  viewport: Size,
  scene: Size,
  limits: ViewportLimits
): Camera =>
  clampViewportCamera(
    {
      scale: camera.scale,
      offset: {
        x: camera.offset.x + delta.x,
        y: camera.offset.y + delta.y,
      },
    },
    viewport,
    scene,
    limits
  )

export const zoomCameraAt = (
  camera: Camera,
  requestedScale: number,
  anchor: Point,
  viewport: Size,
  scene: Size,
  limits: ViewportLimits
): Camera => {
  const nextScale = clamp(
    requestedScale,
    limits.minScale,
    limits.maxScale
  )

  if (nextScale === camera.scale) {
    return clampViewportCamera(camera, viewport, scene, limits)
  }

  const sceneX = (anchor.x - camera.offset.x) / camera.scale
  const sceneY = (anchor.y - camera.offset.y) / camera.scale

  return clampViewportCamera(
    {
      scale: nextScale,
      offset: {
        x: anchor.x - sceneX * nextScale,
        y: anchor.y - sceneY * nextScale,
      },
    },
    viewport,
    scene,
    limits
  )
}

export const resizeViewportCamera = (
  prevCamera: Camera,
  prevViewport: Size,
  nextViewport: Size,
  nextScene: Size,
  nextLimits: ViewportLimits
): Camera => {
  if (!isPositiveSize(nextViewport) || !isPositiveSize(nextScene)) {
    return prevCamera
  }

  const nextScale = clamp(
    prevCamera.scale,
    nextLimits.minScale,
    nextLimits.maxScale
  )
  const focusSceneX =
    (prevViewport.width / 2 - prevCamera.offset.x) / prevCamera.scale
  const focusSceneY =
    (prevViewport.height / 2 - prevCamera.offset.y) / prevCamera.scale

  return clampViewportCamera(
    {
      scale: nextScale,
      offset: {
        x: nextViewport.width / 2 - focusSceneX * nextScale,
        y: nextViewport.height / 2 - focusSceneY * nextScale,
      },
    },
    nextViewport,
    nextScene,
    nextLimits
  )
}

export const normalizeWheelDelta = (
  delta: WheelDeltaLike,
  viewportHeight: number
): number => {
  const deltaY = Number.isFinite(delta.deltaY) ? delta.deltaY : 0

  if (delta.deltaMode === 1) {
    return deltaY * 16
  }

  if (delta.deltaMode === 2) {
    return deltaY * (Number.isFinite(viewportHeight) ? viewportHeight : 0)
  }

  return deltaY
}
