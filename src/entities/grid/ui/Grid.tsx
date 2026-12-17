import { useUnit } from 'effector-react'
import { useEffect } from 'react'
import { GRID_PRESETS } from '../constants'
import { initGridFx } from '../model'
import type { GridDifficulty, Position } from '../types'
import { PanZoomGrid } from './PanZoomGrid'

type GridProps = {
  difficulty: GridDifficulty
  onCellClick: (position: Position) => void
  onCellFlag?: (position: Position) => void
}

export const Grid: FC<GridProps> = ({
  difficulty,
  onCellClick,
  onCellFlag,
}) => {
  const preset = GRID_PRESETS[difficulty]
  const initGrid = useUnit(initGridFx)

  useEffect(() => {
    void initGrid(preset)
  }, [initGrid, preset])

  return (
    <PanZoomGrid
      rows={preset.rows}
      cols={preset.cols}
      onCellClick={onCellClick}
      onCellFlag={onCellFlag}
    />
  )
}
