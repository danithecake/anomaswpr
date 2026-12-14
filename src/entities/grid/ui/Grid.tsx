import { useUnit } from 'effector-react'
import { useEffect } from 'react'
import { GRID_PRESETS } from '../constants'
import { initGridFx } from '../model'
import type { GridDifficulty, GridNavigationMode, Position } from '../types'
import { PanZoomGrid } from './PanZoomGrid'
import { ScrollGrid } from './ScrollGrid'

type GridProps = {
  difficulty: GridDifficulty
  navigation?: GridNavigationMode
  onCellClick: (position: Position) => void
  onCellFlag?: (position: Position) => void
}

export const Grid: FC<GridProps> = ({
  difficulty,
  navigation = 'scroll',
  onCellClick,
  onCellFlag,
}) => {
  const preset = GRID_PRESETS[difficulty]
  const initGrid = useUnit(initGridFx)

  useEffect(() => {
    void initGrid(preset)
  }, [initGrid, preset])

  if (navigation === 'panzoom') {
    return (
      <PanZoomGrid
        rows={preset.rows}
        cols={preset.cols}
        onCellClick={onCellClick}
        onCellFlag={onCellFlag}
      />
    )
  }

  return (
    <ScrollGrid
      rows={preset.rows}
      cols={preset.cols}
      onCellClick={onCellClick}
    />
  )
}
