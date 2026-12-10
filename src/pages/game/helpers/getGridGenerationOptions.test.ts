import { describe, expect, test } from 'vitest'
import { GRID_PRESETS } from '@entities'
import type { GridDifficulty } from '@entities'
import { getGridGenerationOptions } from './getGridGenerationOptions'

describe('getGridGenerationOptions', () => {
  test('returns each preset with the requested first click', () => {
    const presets = Object.entries(GRID_PRESETS) as [
      GridDifficulty,
      (typeof GRID_PRESETS)[GridDifficulty],
    ][]
    const firstClick = { row: 2, col: 3 }

    presets.forEach(([difficulty, preset]) => {
      expect(getGridGenerationOptions(difficulty, firstClick)).toEqual({
        rows: preset.rows,
        cols: preset.cols,
        anomalies: preset.anomalies,
        firstClick,
      })
    })
  })

  test('keeps the first click object reference', () => {
    const firstClick = { row: 0, col: 0 }

    expect(getGridGenerationOptions('beginner', firstClick).firstClick).toBe(
      firstClick
    )
  })
})
