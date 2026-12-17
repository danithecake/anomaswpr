import clsx from 'clsx'
import { useUnit } from 'effector-react'
import { useCallback, useEffect } from 'react'
import {
  GRID_PRESETS,
  PANZOOM_CELL_OUTER_BASE,
  PANZOOM_SCENE_MARGIN,
} from '../constants'
import { useGridPanZoom, usePanZoomViewport } from '../hooks'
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
  const grid = useUnit($grid)
  const initGrid = useUnit(initGridFx)
  const panZoom = useGridPanZoom()
  const { containerRef, isPanning } = usePanZoomViewport(preset)

  useEffect(() => {
    void initGrid(preset)
  }, [initGrid, preset])

  const handleCellClick = useCallback(
    (position: Position) => {
      if (!panZoom.canInteractWithCells) {
        return
      }

      if (panZoom.mode === 'reveal') {
        onCellClick(position)
        return
      }

      if (panZoom.mode === 'flag') {
        onCellFlag?.(position)
      }
    },
    [
      panZoom.canInteractWithCells,
      panZoom.mode,
      onCellClick,
      onCellFlag,
    ]
  )

  const transform = `translate3d(${panZoom.camera.offset.x}px, ${panZoom.camera.offset.y}px, 0) scale(${panZoom.camera.scale})`

  return (
    <div
      ref={containerRef}
      className={clsx(
        cssModule.viewport,
        panZoom.mode === 'pan' && cssModule.viewportPan,
        isPanning && cssModule.viewportPanning
      )}
      data-interaction-mode={panZoom.mode}
    >
      <div
        className={cssModule.scene}
        style={{ transform, padding: PANZOOM_SCENE_MARGIN }}
      >
        <GridBoard
          grid={grid}
          cellSize={PANZOOM_CELL_OUTER_BASE}
          onCellClick={handleCellClick}
        />
      </div>
    </div>
  )
}
