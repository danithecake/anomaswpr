import { describe, expect, test } from 'vitest'
import { getGridNavigationMode } from './getGridNavigationMode'

describe('getGridNavigationMode', () => {
  test('returns panzoom when navigation has a single panzoom value', () => {
    expect(getGridNavigationMode('?navigation=panzoom')).toBe('panzoom')
    expect(getGridNavigationMode('navigation=panzoom')).toBe('panzoom')
    expect(getGridNavigationMode('?difficulty=expert&navigation=panzoom')).toBe(
      'panzoom'
    )
  })

  test('falls back to scroll for missing, explicit, repeated or unknown values', () => {
    expect(getGridNavigationMode('')).toBe('scroll')
    expect(getGridNavigationMode('?navigation=scroll')).toBe('scroll')
    expect(getGridNavigationMode('?navigation=panzoom&navigation=panzoom')).toBe(
      'scroll'
    )
    expect(getGridNavigationMode('?navigation=panzoom&navigation=scroll')).toBe(
      'scroll'
    )
    expect(getGridNavigationMode('?navigation=unknown')).toBe('scroll')
    expect(getGridNavigationMode('?navigation=')).toBe('scroll')
    expect(getGridNavigationMode('navigation=')).toBe('scroll')
    expect(getGridNavigationMode('?difficulty=expert&navigation=')).toBe(
      'scroll'
    )
  })
})
