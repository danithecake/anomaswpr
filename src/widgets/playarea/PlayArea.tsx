import { MouseEventHandler, useCallback } from 'react'
import { GameModeControls, ViewportControls } from '@features'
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
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 flex h-min w-min max-w-full -translate-x-1/2 flex-col items-center">
        <ViewportControls />
        <GameModeControls />
      </div>
    </div>
  )
}
