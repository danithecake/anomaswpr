import { describe, expect, test } from 'vitest'
import { isGameDifficulty } from './isGameDifficulty'

describe('isGameDifficulty', () => {
  test('returns true for every known difficulty', () => {
    expect(isGameDifficulty('beginner')).toBe(true)
    expect(isGameDifficulty('intermediate')).toBe(true)
    expect(isGameDifficulty('expert')).toBe(true)
  })

  test('returns false for missing and unknown values', () => {
    expect(isGameDifficulty(undefined)).toBe(false)
    expect(isGameDifficulty(null)).toBe(false)
    expect(isGameDifficulty('')).toBe(false)
    expect(isGameDifficulty('hard')).toBe(false)
  })

  test('returns false for non-string values', () => {
    expect(isGameDifficulty(1)).toBe(false)
    expect(isGameDifficulty({ difficulty: 'beginner' })).toBe(false)
    expect(isGameDifficulty(['beginner'])).toBe(false)
  })
})
