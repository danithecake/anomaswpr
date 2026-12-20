import clsx from 'clsx'
import { useUnit } from 'effector-react'
import { useCallback, useEffect } from 'react'
import {
  GRID_PRESETS,
  VIEWPORT_CELL_OUTER_BASE,
  VIEWPORT_SCENE_MARGIN,
} from '../constants'
import { useGrid, useViewport } from '../hooks'
import { $grid, initGridFx } from '../model'
import type { GridDifficulty, Position } from '../types'
import cssModule from './Grid.module.css'
import { GridBoard } from './GridBoard'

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
  const gridMatrix = useUnit($grid)
  const initGrid = useUnit(initGridFx)
  const grid = useGrid()
  const { containerRef, isPanning } = useViewport(preset)

  useEffect(() => {
    void initGrid(preset)
  }, [initGrid, preset])

  const handleCellClick = useCallback(
    (position: Position) => {
      if (!grid.canInteractWithCells) {
        return
      }

      if (grid.mode === 'reveal') {
        onCellClick(position)
        return
      }

      if (grid.mode === 'flag') {
        onCellFlag?.(position)
      }
    },
    [
      grid.canInteractWithCells,
      grid.mode,
      onCellClick,
      onCellFlag,
    ]
  )

  const transform = `translate3d(${grid.camera.offset.x}px, ${grid.camera.offset.y}px, 0) scale(${grid.camera.scale})`

  return (
    <div
      ref={containerRef}
      className={clsx(
        cssModule.viewport,
        grid.mode === 'pan' && cssModule.viewportPan,
        isPanning && cssModule.viewportPanning
      )}
      data-interaction-mode={grid.mode}
    >
      <div
        className={cssModule.scene}
        style={{ transform, padding: VIEWPORT_SCENE_MARGIN }}
      >
        <GridBoard
          grid={gridMatrix}
          cellSize={VIEWPORT_CELL_OUTER_BASE}
          onCellClick={handleCellClick}
        />
      </div>
    </div>
  )
}
