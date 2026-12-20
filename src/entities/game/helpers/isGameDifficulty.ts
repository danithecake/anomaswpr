import { GAME_DIFFICULTIES } from '../constants'
import type { GameDifficulty } from '../types'

export const isGameDifficulty = (value: unknown): value is GameDifficulty =>
  typeof value === 'string' &&
  (GAME_DIFFICULTIES as readonly string[]).includes(value)
