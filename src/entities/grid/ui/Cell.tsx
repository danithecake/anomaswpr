import clsx from 'clsx'
import { useCallback } from 'react'
import type { GridCell, Position } from '../types'
import cssModule from './Cell.module.css'

type CellProps = {
  cell: GridCell
  onClick?: (position: Position) => void
}

const getAriaLabel = (cell: GridCell): string => {
  const base = `Cell ${cell.position.row}:${cell.position.col}`

  if (cell.state === 'flagged') {
    return `${base}, flagged`
  }

  if (cell.state === 'opened') {
    return cell.anomaly
      ? `${base}, opened, anomaly`
      : `${base}, opened, number ${cell.adjacentAnomalies}`
  }

  return `${base}, closed`
}

export const Cell: FC<CellProps> = ({ cell, onClick }) => {
  const handleClick = useCallback(() => {
    onClick?.(cell.position)
  }, [cell.position, onClick])

  const isOpened = cell.state === 'opened'
  const isFlagged = cell.state === 'flagged'
  const isOpenedAnomaly = isOpened && cell.anomaly
  const showNumber = isOpened && !cell.anomaly && cell.adjacentAnomalies > 0

  return (
    <div className={cssModule.container}>
      <button
        type="button"
        className={clsx(
          cssModule.content,
          isOpened && !isOpenedAnomaly && 'bg-subtle',
          isOpenedAnomaly && 'bg-text-primary',
          isOpened && cssModule.opened,
          isFlagged && cssModule.flagged
        )}
        onClick={handleClick}
        aria-label={getAriaLabel(cell)}
      >
        {isFlagged && (
          <span className="text-accent" aria-hidden="true">
            ⚑
          </span>
        )}
        {isOpenedAnomaly && (
          <span className={cssModule.anomalyGlyph} aria-hidden="true">
            ✳
          </span>
        )}
        {showNumber && (
          <span className="text-primary">{cell.adjacentAnomalies}</span>
        )}
      </button>
    </div>
  )
}
