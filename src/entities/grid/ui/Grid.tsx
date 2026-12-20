import clsx from 'clsx'
import { useUnit } from 'effector-react'
import { useCallback, useEffect } from 'react'
import {
  VIEWPORT_CELL_OUTER_BASE,
  VIEWPORT_SCENE_MARGIN,
} from '../constants'
import { useViewport } from '../hooks'
import { $grid, $viewport, initGridFx } from '../model'
import type { GridPreset, Position } from '../types'
import cssModule from './Grid.module.css'
import { GridBoard } from './GridBoard'

type GridProps = {
  preset: GridPreset
  onCellClick: (position: Position) => void
  onCellFlag?: (position: Position) => void
}

export const Grid: FC<GridProps> = ({
  preset,
  onCellClick,
  onCellFlag,
}) => {
  const gridMatrix = useUnit($grid)
  const initGrid = useUnit(initGridFx)
  const viewport = useUnit($viewport)
  const { containerRef, isPanning } = useViewport(preset)

  useEffect(() => {
    void initGrid(preset)
  }, [initGrid, preset])

  const handleCellClick = useCallback(
    (position: Position) => {
      if (viewport.camera.scale < 1) {
        return
      }

      if (viewport.mode === 'reveal') {
        onCellClick(position)
        return
      }

      if (viewport.mode === 'flag') {
        onCellFlag?.(position)
      }
    },
    [viewport.camera.scale, viewport.mode, onCellClick, onCellFlag]
  )

  const transform = `translate3d(${viewport.camera.offset.x}px, ${viewport.camera.offset.y}px, 0) scale(${viewport.camera.scale})`

  return (
    <div
      ref={containerRef}
      className={clsx(
        cssModule.viewport,
        viewport.mode === 'pan' && cssModule.viewportPan,
        isPanning && cssModule.viewportPanning
      )}
      data-interaction-mode={viewport.mode}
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
