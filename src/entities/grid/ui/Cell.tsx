import clsx from 'clsx'
import { useCallback } from 'react'
import type { GridCell, Position } from '../types'
import cssModule from './Cell.module.css'

type CellProps = {
  cell: GridCell
  onClick?: (position: Position) => void
}

export const Cell: FC<CellProps> = ({ cell, onClick }) => {
  const handleClick = useCallback(() => {
    onClick?.(cell.position)
  }, [cell.position, onClick])

  return (
    <div className={cssModule.container}>
      <button
        type="button"
        className={clsx(cssModule.content, cell.anomaly && cssModule.anomaly)}
        onClick={handleClick}
        aria-label={`Cell ${cell.position.row}:${cell.position.col}`}
      />
    </div>
  )
}
