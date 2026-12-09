import { MouseEventHandler, useCallback } from 'react'
import { GridScroller } from '@features'
import { Grid } from '@entities'
import type { GridDifficulty, Position } from '@entities'

type PlayAreaProps = {
  difficulty: GridDifficulty
  onCellClick: (position: Position) => void
}

export const PlayArea: FC<PlayAreaProps> = ({ difficulty, onCellClick }) => {
  const handleContextMenu = useCallback<MouseEventHandler>((evt) => {
    evt.preventDefault()
  }, [])

  return (
    <div className="relative flex" onContextMenu={handleContextMenu}>
      <div className="relative z-0 w-full h-full">
        <Grid difficulty={difficulty} onCellClick={onCellClick} />
      </div>
      <GridScroller />
    </div>
  )
}
