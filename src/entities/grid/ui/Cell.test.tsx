import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { GridCell } from '../types'
import { Cell } from './Cell'
import cssModule from './Cell.module.css'

const cell: GridCell = {
  id: '1:2',
  position: { row: 1, col: 2 },
  anomaly: false,
  adjacentAnomalies: 0,
}

describe('Cell', () => {
  test('calls onClick with the cell position', () => {
    const onClick = vi.fn()

    render(<Cell cell={cell} onClick={onClick} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cell 1:2' }))

    expect(onClick).toHaveBeenCalledWith({ row: 1, col: 2 })
  })

  test('does not fail when there is no click handler', () => {
    render(<Cell cell={cell} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cell 1:2' }))
  })

  test('marks anomaly cells with the accent class', () => {
    render(<Cell cell={{ ...cell, anomaly: true }} />)

    expect(screen.getByRole('button', { name: 'Cell 1:2' })).toHaveClass(
      cssModule.anomaly
    )
  })

  test('does not mark regular cells with the anomaly class', () => {
    render(<Cell cell={cell} />)

    expect(screen.getByRole('button', { name: 'Cell 1:2' })).not.toHaveClass(
      cssModule.anomaly
    )
  })
})
