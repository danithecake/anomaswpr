import { Event, createEffect, createEvent, createStore, sample } from 'effector'
import {
  CELL_SIZE,
  CELL_BOX,
  GRID_BOX,
  GRID_DEFAULT_DIFFICULTY,
  GRID_PRESETS,
} from '../constants'
import { generateViewportScrollers } from '../helpers'
import { Scroll, Viewport } from '../types'
import { $gridConfig } from './grid.model'

type ViewportCalcParams = {
  bounds: DOMRect
  rows: number
  cols: number
}

export const attachViewportContainerEvent = createEvent<Viewport['container']>()

export const calcViewportFx = createEffect<ViewportCalcParams, Viewport, Error>(
  ({ bounds, rows, cols }) => {
    const gutter = {
      inner: (GRID_BOX.border + GRID_BOX.gap.inner) * 2,
      outter: GRID_BOX.gap.outter * 2,
    } as {
      inner: number
      outter: number
      full: number
    } // px

    gutter.full = gutter.inner + gutter.outter

    const viewport = {
      container: null,
      width: bounds.width - gutter.full,
      height: bounds.height - gutter.full,
    } as Viewport

    const isLandscapeView = viewport.width > viewport.height
    const cell = {
      gutter: (CELL_BOX.border + CELL_BOX.gap.outter) * 2,
    } as {
      gutter: number
      size: number
    } // px

    cell.size = Math.max(
      CELL_SIZE.min,
      Math.min(
        CELL_SIZE.max,
        Math.ceil(
          isLandscapeView ? viewport.width / cols : viewport.height / rows
        ) + cell.gutter
      )
    )
    viewport.cols = Math.min(Math.floor(viewport.width / cell.size), cols)
    viewport.rows = Math.min(Math.floor(viewport.height / cell.size), rows)
    viewport.width = viewport.cols * cell.size + gutter.inner
    viewport.height = viewport.rows * cell.size + gutter.inner
    viewport.cell = cell.size

    return viewport
  }
)

export const $viewport = createStore<Viewport>({
  container: null,
  cols: GRID_PRESETS[GRID_DEFAULT_DIFFICULTY].cols,
  rows: GRID_PRESETS[GRID_DEFAULT_DIFFICULTY].rows,
  width: 0,
  height: 0,
  cell: 0,
})
  .on(calcViewportFx.doneData, (source, payload) => ({
    ...payload,
    container: source.container,
  }))
  .on(attachViewportContainerEvent, (source, payload) => ({
    ...source,
    container: payload,
  }))

type ScrollFxPayload = {
  aborter: AbortController
  container: NonNullable<Viewport['container']>
  cell: Viewport['cell']
  position: Scroll['position']
  limit: Scroll['limit']
  unit: keyof Scroll['position']
  reversed?: boolean
}

const scrollFx = createEffect<ScrollFxPayload, Scroll['position'], void>(
  async ({
    aborter,
    container,
    cell,
    position,
    limit,
    unit,
    reversed = false,
  }) => {
    for await (const scroller of generateViewportScrollers(container)) {
      if (aborter.signal.aborted) {
        break
      }

      position[unit] = Math.max(
        0,
        Math.min(
          limit[unit],
          position[unit] + scroller.increment * (reversed ? -1 : 1)
        )
      )

      await scroller.scroll({
        left: position.col * cell,
        top: position.row * cell,
        behavior: 'smooth',
      })

      if (position[unit] === 0 || position[unit] === limit[unit]) {
        break
      }
    }

    return position
  }
)

const stopScrollFx = createEffect<AbortController, void, Error>((aborter) =>
  aborter.abort()
)

export const $scroll = createStore<Scroll>({
  position: {
    col: 0,
    row: 0,
  },
  limit: {
    col: 0,
    row: 0,
  },
}).on(scrollFx.doneData, (source, payload) => ({
  limit: source.limit,
  position: payload,
}))

sample({
  source: { viewport: $viewport, config: $gridConfig },
  clock: $viewport.updates,
  fn: ({ viewport, config }) => ({
    position: {
      col: 0,
      row: 0,
    },
    limit: {
      col: Math.max(0, config.cols - viewport.cols),
      row: Math.max(0, config.rows - viewport.rows),
    },
  }),
  target: $scroll,
})

export const scrollApi = {
  left: createEvent(),
  right: createEvent(),
  top: createEvent(),
  bottom: createEvent(),
  stop: createEvent(),
}

sample({
  source: {
    viewport: $viewport,
    scroll: $scroll,
  },
  clock: [
    scrollApi.left.map(() => ({
      unit: 'col',
      reversed: true,
    })),
    scrollApi.right.map(() => ({
      unit: 'col',
      reversed: false,
    })),
    scrollApi.top.map(() => ({
      unit: 'row',
      reversed: true,
    })),
    scrollApi.bottom.map(() => ({
      unit: 'row',
      reversed: false,
    })),
  ] as Event<Pick<ScrollFxPayload, 'unit' | 'reversed'>>[],
  filter: ({ viewport }) => !!viewport.container,
  fn: ({ viewport, scroll }, { unit, reversed }) => ({
    aborter: new AbortController(),
    container: viewport.container as ScrollFxPayload['container'],
    cell: viewport.cell,
    position: scroll.position,
    limit: scroll.limit,
    unit,
    reversed,
  }),
  target: scrollFx,
})

sample({
  source: scrollFx,
  clock: scrollApi.stop,
  fn: ({ aborter }) => aborter,
  target: stopScrollFx,
})
