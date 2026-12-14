import clsx from 'clsx'
import { CSSProperties, Ref } from 'react'
import { CELL_BOX, GRID_BOX } from '../constants'
import type { GridMatrix, Position } from '../types'
import { Cell } from './Cell'

type GridBoardProps = {
  grid: GridMatrix
  cellSize: number
  viewportWidth?: number
  viewportHeight?: number
  viewportId?: string
  containerRef?: Ref<HTMLDivElement>
  onCellClick?: (position: Position) => void
  outerClassName?: string
  outerStyle?: CSSProperties
}

export const GridBoard: FC<GridBoardProps> = ({
  grid,
  cellSize,
  viewportWidth,
  viewportHeight,
  viewportId,
  containerRef,
  onCellClick,
  outerClassName,
  outerStyle,
}) => {
  const hasViewportSize =
    viewportWidth !== undefined && viewportHeight !== undefined

  return (
    <div
      className={clsx('relative min-w-max min-h-max', outerClassName)}
      style={
        {
          '--isometric-float-min': '6px',
          '--isometric-float-max': '10px',
          '--grid-padding': `${GRID_BOX.gap.inner}px`,
          '--grid-border-width': `${GRID_BOX.border}px`,
          ...(hasViewportSize
            ? {
                '--viewport-width': `${viewportWidth}px`,
                '--viewport-height': `${viewportHeight}px`,
              }
            : {}),
          '--cell-size': `${cellSize}px`,
          '--cell-margin': `${CELL_BOX.gap.outter}px`,
          '--cell-padding': `${CELL_BOX.gap.inner}px`,
          '--cell-border-width': `${CELL_BOX.border}px`,
          ...outerStyle,
        } as CSSProperties
      }
    >
      <div
        className={clsx(
          'relative z-10',
          'min-w-max min-h-max overflow-hidden',
          'border-[length:var(--grid-border-width)] rounded-lg'
        )}
      >
        <div className="absolute z-10 top-0 h-[var(--grid-padding)] w-full bg-primary" />
        <div className="absolute z-10 right-0 h-full w-[var(--grid-padding)] bg-primary" />
        <div className="absolute z-10 bottom-0 h-[var(--grid-padding)] w-full bg-primary" />
        <div className="absolute z-10 left-0 h-full w-[var(--grid-padding)] bg-primary" />
        <div
          id={viewportId}
          ref={containerRef}
          className={clsx(
            'z-0',
            hasViewportSize
              ? 'w-[var(--viewport-width)] h-[var(--viewport-height)] overflow-hidden'
              : 'w-max',
            'flex flex-col justify-start',
            'p-[calc(var(--grid-padding)+var(--grid-border-width))]',
            'bg-primary box-border rounded-lg'
          )}
        >
          {grid.map((cells, row) => (
            <div key={`row-${row}`} className="flex min-h-min">
              {cells.map((cell) => (
                <Cell
                  key={`cell-${cell.id}`}
                  cell={cell}
                  onClick={onCellClick}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute inset-0 border rounded-lg animate-isometric-float" />
    </div>
  )
}
