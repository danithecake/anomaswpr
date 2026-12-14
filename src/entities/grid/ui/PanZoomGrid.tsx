import clsx from 'clsx'
import { useUnit } from 'effector-react'
import { useCallback } from 'react'
import {
  PANZOOM_CELL_OUTER_BASE,
  PANZOOM_SCENE_MARGIN,
} from '../constants'
import { useGridPanZoom, usePanZoomViewport } from '../hooks'
import { $grid } from '../model'
import type { Position } from '../types'
import { GridBoard } from './GridBoard'
import cssModule from './PanZoomGrid.module.css'

type PanZoomGridProps = {
  rows: number
  cols: number
  onCellClick?: (position: Position) => void
  onCellFlag?: (position: Position) => void
}

export const PanZoomGrid: FC<PanZoomGridProps> = ({
  rows,
  cols,
  onCellClick,
  onCellFlag,
}) => {
  const grid = useUnit($grid)
  const panZoom = useGridPanZoom()
  const { containerRef, isPanning } = usePanZoomViewport({ rows, cols })

  const handleCellClick = useCallback(
    (position: Position) => {
      if (!panZoom.canInteractWithCells) {
        return
      }

      if (panZoom.mode === 'reveal') {
        onCellClick?.(position)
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
