import { MouseEventHandler, useCallback } from 'react'
import {
  GridPanZoomControls,
  GridScroller,
  getGridNavigationMode,
} from '@features'
import { Grid } from '@entities'
import type { GridDifficulty, Position } from '@entities'
import { useSearch } from '@shared'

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
  const search = useSearch()
  const navigation = getGridNavigationMode(search)
  const isPanZoom = navigation === 'panzoom'

  const handleContextMenu = useCallback<MouseEventHandler>((evt) => {
    evt.preventDefault()
  }, [])

  return (
    <div
      className={
        isPanZoom
          ? 'relative w-dvw h-dvh overflow-hidden'
          : 'relative flex mx-auto max-w-max'
      }
      onContextMenu={handleContextMenu}
    >
      <div className={isPanZoom ? 'contents' : 'relative z-0 w-full h-full'}>
        <Grid
          difficulty={difficulty}
          navigation={navigation}
          onCellClick={onCellClick}
          onCellFlag={onCellFlag}
        />
      </div>
      {isPanZoom ? <GridPanZoomControls /> : <GridScroller />}
    </div>
  )
}
