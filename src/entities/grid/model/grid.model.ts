import { createEffect, createStore } from 'effector'
import { GRID_SIZE } from '../constants'
import { generateGrid } from '../helpers'
import { GridCell, GridMatrix, GridGenerationOptions } from '../types'

export const initFx = createEffect<void, GridMatrix, Error>(() =>
  Array.from({ length: GRID_SIZE.rows }, (_, row) =>
    Array.from({ length: GRID_SIZE.cols }, (_, col): GridCell => ({
      id: `${row}:${col}`,
      position: { col, row },
      anomaly: false,
      adjacentAnomalies: 0,
    }))
  )
)

export const generateGridFx = createEffect<
  GridGenerationOptions,
  GridMatrix,
  Error
>((options) => generateGrid(options))

export const $grid = createStore<GridMatrix>([])
  .on(initFx.doneData, (_, payload) => payload)
  .on(generateGridFx.doneData, (_, payload) => payload)
