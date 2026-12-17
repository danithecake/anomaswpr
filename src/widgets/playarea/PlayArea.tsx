import { MouseEventHandler, useCallback } from 'react'
import { GridPanZoomControls } from '@features'
import { Grid } from '@entities'
import type { GridDifficulty, Position } from '@entities'

type PlayAreaProps = {
  difficulty: GridDifficulty
  onCellClick: (position: Position) => void
  onCellFlag?: (position: Position) => void
}

export const PlayArea: FC<PlayAreaProps> = ({
  difficulty,
  onCellClick,
  onCellFlag,
}) => {
  const handleContextMenu = useCallback<MouseEventHandler>((evt) => {
    evt.preventDefault()
  }, [])

  return (
    <div
      className="relative w-dvw h-dvh overflow-hidden"
      onContextMenu={handleContextMenu}
    >
      <Grid
        difficulty={difficulty}
        onCellClick={onCellClick}
        onCellFlag={onCellFlag}
      />
      <GridPanZoomControls />
    </div>
  )
}
