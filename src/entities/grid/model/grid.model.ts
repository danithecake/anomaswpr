import { createEffect, createStore } from 'effector'
import { GRID_DEFAULT_DIFFICULTY, GRID_PRESETS } from '../constants'
import { createEmptyGrid, generateGrid } from '../helpers'
import { GridConfig, GridMatrix, GridGenerationOptions } from '../types'

export const initFx = createEffect<GridConfig, GridMatrix, Error>(
  ({ rows, cols }) => createEmptyGrid({ rows, cols })
)

export const generateGridFx = createEffect<
  GridGenerationOptions,
  GridMatrix,
  Error
>((options) => generateGrid(options))

export const $gridConfig = createStore<GridConfig>(
  GRID_PRESETS[GRID_DEFAULT_DIFFICULTY]
)
  .on(initFx, (_, config) => config)
  .on(generateGridFx, (current, options) => {
    if (
      current.rows === options.rows &&
      current.cols === options.cols &&
      current.anomalies === options.anomalies
    ) {
      return current
    }

    return {
      rows: options.rows,
      cols: options.cols,
      anomalies: options.anomalies,
    }
  })

export const $grid = createStore<GridMatrix>([])
  .on(initFx, (_, config) => createEmptyGrid(config))
  .on(generateGridFx.doneData, (_, payload) => payload)

export const $gridGenerated = createStore(false)
  .on(initFx, () => false)
  .on(generateGridFx.doneData, () => true)
