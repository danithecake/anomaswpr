import { describe, expect, test } from 'vitest'
import { isGridDifficulty } from './isGridDifficulty'

describe('isGridDifficulty', () => {
  test('returns true for every known difficulty', () => {
    expect(isGridDifficulty('beginner')).toBe(true)
    expect(isGridDifficulty('intermediate')).toBe(true)
    expect(isGridDifficulty('expert')).toBe(true)
  })

  test('returns false for missing and unknown values', () => {
    expect(isGridDifficulty(undefined)).toBe(false)
    expect(isGridDifficulty(null)).toBe(false)
    expect(isGridDifficulty('')).toBe(false)
    expect(isGridDifficulty('hard')).toBe(false)
  })

  test('returns false for non-string values', () => {
    expect(isGridDifficulty(1)).toBe(false)
    expect(isGridDifficulty({ difficulty: 'beginner' })).toBe(false)
    expect(isGridDifficulty(['beginner'])).toBe(false)
  })
})
