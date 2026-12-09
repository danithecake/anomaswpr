import { useUnit } from 'effector-react'
import { useCallback } from 'react'
import { PlayArea } from '@widgets'
import {
  GRID_DEFAULT_DIFFICULTY,
  generateGridFx,
  isGridDifficulty,
} from '@entities'
import type { Position } from '@entities'
import { useParams } from '@shared'
import type { GameRouteParams } from '@shared'
import { getGridGenerationOptions } from './helpers'

export const GamePage: FC<object> = () => {
  const routeParams = useParams<GameRouteParams>()
  const difficulty = isGridDifficulty(routeParams.difficulty)
    ? routeParams.difficulty
    : GRID_DEFAULT_DIFFICULTY
  const generateGrid = useUnit(generateGridFx)

  const handleCellClick = useCallback(
    (firstClick: Position) => {
      void generateGrid(getGridGenerationOptions(difficulty, firstClick))
    },
    [difficulty, generateGrid]
  )

  return (
    <div className="mx-auto max-w-max">
      <PlayArea difficulty={difficulty} onCellClick={handleCellClick} />
    </div>
  )
}
