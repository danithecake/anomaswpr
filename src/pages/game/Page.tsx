import { useUnit } from 'effector-react'
import { useCallback } from 'react'
import { PlayArea } from '@widgets'
import {
  GRID_DEFAULT_DIFFICULTY,
  cellFlagRequestedEvent,
  cellRevealRequestedEvent,
  isGridDifficulty,
} from '@entities'
import type { Position } from '@entities'
import { useParams } from '@shared'
import type { GameRouteParams } from '@shared'

export const GamePage: FC<object> = () => {
  const routeParams = useParams<GameRouteParams>()
  const difficulty = isGridDifficulty(routeParams.difficulty)
    ? routeParams.difficulty
    : GRID_DEFAULT_DIFFICULTY
  const requestCellReveal = useUnit(cellRevealRequestedEvent)
  const requestCellFlag = useUnit(cellFlagRequestedEvent)

  const handleCellClick = useCallback(
    (position: Position) => {
      requestCellReveal(position)
    },
    [requestCellReveal]
  )

  const handleCellFlag = useCallback(
    (position: Position) => {
      requestCellFlag(position)
    },
    [requestCellFlag]
  )

  return (
    <PlayArea
      difficulty={difficulty}
      onCellClick={handleCellClick}
      onCellFlag={handleCellFlag}
    />
  )
}
