import { createEffect, createStore } from 'effector'
import { GRID_SIZE } from '../constants'
import { generateGrid } from '../helpers'
import { TCell, TGrid, TGridGenerationOptions } from '../types'

export const initFx = createEffect<void, TGrid, Error>(() =>
  Array.from({ length: GRID_SIZE.rows }, (_, row) =>
    Array.from({ length: GRID_SIZE.cols }, (_, col): TCell => ({
      id: `${row}:${col}`,
      position: { col, row },
      anomaly: false,
      adjacentAnomalies: 0,
    }))
  )
)

export const generateGridFx = createEffect<
  TGridGenerationOptions,
  TGrid,
  Error
>((options) => generateGrid(options))

export const $grid = createStore<TGrid>([])
  .on(initFx.doneData, (_, payload) => payload)
  .on(generateGridFx.doneData, (_, payload) => payload)
