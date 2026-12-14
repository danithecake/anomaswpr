import { useUnit } from 'effector-react'
import { useCallback, useEffect } from 'react'
import { useWindowResize } from '@shared'
import { GRID_BOX } from '../constants'
import { useViewportContainer } from '../hooks'
import { $grid, $viewport, calcViewportFx } from '../model'
import type { Position } from '../types'
import { GridBoard } from './GridBoard'

type ScrollGridProps = {
  rows: number
  cols: number
  onCellClick: (position: Position) => void
}

export const ScrollGrid: FC<ScrollGridProps> = ({
  rows,
  cols,
  onCellClick,
}) => {
  const grid = useUnit($grid)
  const viewport = useUnit($viewport)
  const container = useViewportContainer()
  const calcViewport = useUnit(calcViewportFx)

  const handleWindowResize = useCallback(() => {
    void calcViewport({
      bounds: document.body.getBoundingClientRect(),
      rows,
      cols,
    })
  }, [calcViewport, rows, cols])

  useWindowResize(handleWindowResize)
  useEffect(() => {
    handleWindowResize()
  }, [handleWindowResize])
  useEffect(() => {
    container.current?.scrollTo?.(0, 0)
  }, [container, viewport])

  return (
    <GridBoard
      grid={grid}
      cellSize={viewport.cell}
      viewportWidth={viewport.width}
      viewportHeight={viewport.height}
      viewportId="grid-viewport"
      containerRef={container}
      onCellClick={onCellClick}
      outerStyle={{ margin: GRID_BOX.gap.outter }}
    />
  )
}
