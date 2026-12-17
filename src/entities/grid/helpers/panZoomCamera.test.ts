import { describe, expect, test } from 'vitest'
import {
  PANZOOM_CELL_OUTER_BASE,
  PANZOOM_CELL_VISIBLE_BASE,
  PANZOOM_CELL_VISIBLE_MAX,
  PANZOOM_CELL_VISIBLE_MIN,
  PANZOOM_GRID_FRAME_GUTTER,
  PANZOOM_MAX_SCALE,
  PANZOOM_MIN_SCALE,
  PANZOOM_SCENE_MARGIN,
  PANZOOM_WHEEL_SENSITIVITY,
  GRID_PRESETS,
} from '../constants'
import type { Camera, PanZoomCellSizeLimits } from '../types'
import {
  clampPanZoomCamera,
  createInitialPanZoomCamera,
  getPanZoomLimits,
  getPanZoomSceneSize,
  normalizeWheelDelta,
  panPanZoomCamera,
  resizePanZoomCamera,
  zoomCameraAt,
} from './panZoomCamera'

const expectClose = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1e-6)
}

const defaultCellLimits: PanZoomCellSizeLimits = {
  minCellSize: PANZOOM_CELL_VISIBLE_MIN,
  maxCellSize: PANZOOM_CELL_VISIBLE_MAX,
}

const desktopCellLimits: PanZoomCellSizeLimits = {
  minCellSize: PANZOOM_CELL_VISIBLE_BASE,
  maxCellSize: PANZOOM_CELL_VISIBLE_BASE,
}

describe('getPanZoomSceneSize', () => {
  test('includes frame gutter and float extent in scene dimensions', () => {
    const scene = getPanZoomSceneSize(GRID_PRESETS.expert)

    expect(PANZOOM_CELL_OUTER_BASE).toBe(44)
    expect(PANZOOM_GRID_FRAME_GUTTER).toBe(12)
    expect(PANZOOM_SCENE_MARGIN).toBe(48)
    expect(scene.width).toBe(
      GRID_PRESETS.expert.cols * PANZOOM_CELL_OUTER_BASE +
        PANZOOM_GRID_FRAME_GUTTER +
        PANZOOM_SCENE_MARGIN * 2
    )
    expect(scene.height).toBe(
      GRID_PRESETS.expert.rows * PANZOOM_CELL_OUTER_BASE +
        PANZOOM_GRID_FRAME_GUTTER +
        PANZOOM_SCENE_MARGIN * 2
    )
    expect(scene).toEqual({ width: 1428, height: 812 })
  })
})

describe('getPanZoomLimits', () => {
  test('maps default visible cell bounds to scale limits', () => {
    const limits = getPanZoomLimits(defaultCellLimits)

    expect(PANZOOM_MIN_SCALE).toBeCloseTo(24 / 40, 10)
    expect(PANZOOM_MAX_SCALE).toBeCloseTo(64 / 40, 10)
    expect(limits.minScale).toBeCloseTo(0.6, 10)
    expect(limits.maxScale).toBeCloseTo(1.6, 10)
    expect(limits.initialScale).toBe(1)
  })

  test('allows 24px to 40px cells on lg screens', () => {
    const limits = getPanZoomLimits({
      minCellSize: 24,
      maxCellSize: 40,
    })

    expect(limits).toEqual({
      minScale: 0.6,
      maxScale: 1,
      initialScale: 1,
    })
  })

  test('locks scale to 1 on xl screens with fixed 40px cells', () => {
    const limits = getPanZoomLimits(desktopCellLimits)

    expect(limits).toEqual({
      minScale: 1,
      maxScale: 1,
      initialScale: 1,
    })
  })

  test('returns finite ordered limits for invalid cell ranges', () => {
    const limits = getPanZoomLimits({
      minCellSize: Number.NaN,
      maxCellSize: -10,
    })

    expect(Number.isFinite(limits.minScale)).toBe(true)
    expect(Number.isFinite(limits.initialScale)).toBe(true)
    expect(Number.isFinite(limits.maxScale)).toBe(true)
    expect(limits.minScale).toBeLessThanOrEqual(limits.initialScale)
    expect(limits.initialScale).toBeLessThanOrEqual(limits.maxScale)
  })

  test('swaps cell size bounds when min exceeds max', () => {
    const limits = getPanZoomLimits({
      minCellSize: PANZOOM_CELL_VISIBLE_MAX,
      maxCellSize: PANZOOM_CELL_VISIBLE_MIN,
    })

    expect(limits).toEqual({
      minScale: 0.6,
      maxScale: 1.6,
      initialScale: 1,
    })
  })
})

describe('createInitialPanZoomCamera', () => {
  test('aligns overflowing scene width to the left edge and centers it vertically', () => {
    const viewport = { width: 400, height: 300 }
    const scene = getPanZoomSceneSize(GRID_PRESETS.expert)
    const camera = createInitialPanZoomCamera(viewport, scene)

    expect(camera.scale).toBe(1)
    expect(camera.offset).toEqual({
      x: 0,
      y: (viewport.height - scene.height) / 2,
    })
  })

  test('aligns width to the left edge and centers height when only width overflows', () => {
    const viewport = { width: 400, height: 1000 }
    const scene = { width: 500, height: 100 }
    const camera = createInitialPanZoomCamera(viewport, scene)

    expect(camera.scale).toBe(1)
    expect(camera.offset).toEqual({ x: 0, y: 450 })
  })

  test('centers width and height when only height overflows', () => {
    const viewport = { width: 1000, height: 100 }
    const scene = { width: 100, height: 500 }
    const camera = createInitialPanZoomCamera(viewport, scene)

    expect(camera.scale).toBe(1)
    expect(camera.offset).toEqual({ x: 450, y: -200 })
  })

  test('centers a fitting scene in the viewport without fitting scale up', () => {
    const viewport = { width: 2000, height: 2000 }
    const scene = { width: 100, height: 100 }
    const camera = createInitialPanZoomCamera(viewport, scene)

    expect(camera.scale).toBe(1)
    expect(camera.offset).toEqual({ x: 950, y: 950 })
  })

  test('centers a scene scaled below 1 using the initial scale', () => {
    const viewport = { width: 400, height: 300 }
    const scene = { width: 100, height: 100 }
    const limits = getPanZoomLimits({
      minCellSize: 16,
      maxCellSize: 24,
    })
    const camera = createInitialPanZoomCamera(viewport, scene, limits)

    expect(camera.scale).toBeCloseTo(0.6, 10)
    expect(camera.offset).toEqual({ x: 170, y: 120 })
  })
})

describe('clampPanZoomCamera', () => {
  const viewport = { width: 400, height: 300 }
  const scene = { width: 1000, height: 800 }
  const limits = getPanZoomLimits(defaultCellLimits)

  test('clamps oversized scene offsets into allowed bounds', () => {
    const camera = clampPanZoomCamera(
      { scale: 1, offset: { x: 500, y: -2000 } },
      viewport,
      scene,
      limits
    )

    expect(camera.offset.x).toBe(0)
    expect(camera.offset.y).toBe(viewport.height - scene.height)
    expect(camera.offset.x).toBeGreaterThanOrEqual(viewport.width - 1000)
    expect(camera.offset.x).toBeLessThanOrEqual(0)
  })

  test('allows fitting axes to move only inside the viewport', () => {
    const sceneFittingWidth = { width: 100, height: 300 }
    const camera = panPanZoomCamera(
      { scale: 1, offset: { x: 150, y: 0 } },
      { x: 80, y: -70 },
      viewport,
      sceneFittingWidth,
      getPanZoomLimits(defaultCellLimits)
    )

    expect(camera.offset.x).toBe(230)
    expect(camera.offset.y).toBe(0)
  })

  test('returns a new camera without mutating the previous one', () => {
    const previous: Camera = { scale: 1, offset: { x: -100, y: -100 } }
    const next = panPanZoomCamera(
      previous,
      { x: 20, y: 10 },
      viewport,
      scene,
      limits
    )

    expect(next).not.toBe(previous)
    expect(next.offset).not.toBe(previous.offset)
    expect(previous.offset).toEqual({ x: -100, y: -100 })
  })

  test('falls back to a zero offset and clamped scale for a non-positive viewport', () => {
    const camera = clampPanZoomCamera(
      { scale: 99, offset: { x: 40, y: 40 } },
      { width: 0, height: 300 },
      scene,
      limits
    )

    expect(camera.offset).toEqual({ x: 0, y: 0 })
    expect(camera.scale).toBe(limits.maxScale)
  })
})

describe('zoomCameraAt', () => {
  test('keeps the scene point under the anchor when bounds do not clamp', () => {
    const viewport = { width: 400, height: 300 }
    const scene = { width: 1000, height: 1000 }
    const limits = getPanZoomLimits(defaultCellLimits)
    const camera: Camera = { scale: 1, offset: { x: -100, y: -100 } }
    const anchor = { x: 200, y: 150 }
    const scenePointBefore = {
      x: (anchor.x - camera.offset.x) / camera.scale,
      y: (anchor.y - camera.offset.y) / camera.scale,
    }

    const next = zoomCameraAt(
      camera,
      camera.scale * 1.25,
      anchor,
      viewport,
      scene,
      limits
    )
    const scenePointAfter = {
      x: (anchor.x - next.offset.x) / next.scale,
      y: (anchor.y - next.offset.y) / next.scale,
    }

    expectClose(scenePointAfter.x, scenePointBefore.x)
    expectClose(scenePointAfter.y, scenePointBefore.y)
    expectClose(next.scale, 1.25)
  })

  test('clamps requested scale to limits and still preserves anchor', () => {
    const viewport = { width: 279, height: 571 }
    const scene = getPanZoomSceneSize(GRID_PRESETS.expert)
    const limits = getPanZoomLimits(defaultCellLimits)
    const camera = createInitialPanZoomCamera(viewport, scene, limits)
    const anchor = {
      x: viewport.width / 2,
      y: viewport.height / 2,
    }
    const next = zoomCameraAt(
      camera,
      100,
      anchor,
      viewport,
      scene,
      limits
    )

    expect(next.scale).toBe(PANZOOM_MAX_SCALE)
    const scenePointBefore = {
      x: (anchor.x - camera.offset.x) / camera.scale,
      y: (anchor.y - camera.offset.y) / camera.scale,
    }
    const scenePointAfter = {
      x: (anchor.x - next.offset.x) / next.scale,
      y: (anchor.y - next.offset.y) / next.scale,
    }
    expectClose(scenePointAfter.x, scenePointBefore.x)
    expectClose(scenePointAfter.y, scenePointBefore.y)
  })

  test('returns the clamped camera when requested scale equals current scale', () => {
    const viewport = { width: 400, height: 300 }
    const scene = { width: 1000, height: 1000 }
    const limits = getPanZoomLimits(desktopCellLimits)
    const camera: Camera = { scale: 1, offset: { x: -100, y: -100 } }

    const next = zoomCameraAt(
      camera,
      2,
      { x: 200, y: 150 },
      viewport,
      scene,
      limits
    )

    expect(next).toEqual(camera)
  })
})

describe('resizePanZoomCamera', () => {
  test('keeps the scene point at the old viewport center before clamping', () => {
    const prevViewport = { width: 400, height: 300 }
    const nextViewport = { width: 500, height: 400 }
    const scene = { width: 1342, height: 726 }
    const limits = getPanZoomLimits(defaultCellLimits)
    const prevCamera: Camera = {
      scale: 1,
      offset: { x: -300, y: -200 },
    }
    const focusScene = {
      x: (prevViewport.width / 2 - prevCamera.offset.x) / prevCamera.scale,
      y: (prevViewport.height / 2 - prevCamera.offset.y) / prevCamera.scale,
    }
    const nextCamera = resizePanZoomCamera(
      prevCamera,
      prevViewport,
      nextViewport,
      scene,
      limits
    )
    const nextCenterScene = {
      x:
        (nextViewport.width / 2 - nextCamera.offset.x) / nextCamera.scale,
      y:
        (nextViewport.height / 2 - nextCamera.offset.y) / nextCamera.scale,
    }

    expect(nextCamera.scale).toBe(prevCamera.scale)
    expectClose(nextCenterScene.x, focusScene.x)
    expectClose(nextCenterScene.y, focusScene.y)
  })

  test('clamps working scale when the screen switches to fixed-cell mode', () => {
    const prevViewport = { width: 400, height: 300 }
    const nextViewport = { width: 1280, height: 800 }
    const scene = { width: 1342, height: 726 }
    const prevLimits = getPanZoomLimits(defaultCellLimits)
    const nextLimits = getPanZoomLimits(desktopCellLimits)
    const prevCamera: Camera = {
      scale: 1.5,
      offset: { x: -300, y: -200 },
    }
    const nextCamera = resizePanZoomCamera(
      prevCamera,
      prevViewport,
      nextViewport,
      scene,
      nextLimits
    )

    expect(prevLimits.maxScale).toBeGreaterThan(1)
    expect(nextCamera.scale).toBe(1)
  })
})

describe('normalizeWheelDelta', () => {
  test('converts line, page and pixel delta modes', () => {
    expect(normalizeWheelDelta({ deltaY: 3, deltaMode: 0 }, 500)).toBe(3)
    expect(normalizeWheelDelta({ deltaY: 3, deltaMode: 1 }, 500)).toBe(48)
    expect(normalizeWheelDelta({ deltaY: 2, deltaMode: 2 }, 500)).toBe(1000)
    expect(
      Math.exp(-10 * PANZOOM_WHEEL_SENSITIVITY)
    ).toBeCloseTo(Math.exp(-0.015), 10)
  })
})
