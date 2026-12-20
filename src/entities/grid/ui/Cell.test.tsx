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
  state: 'closed',
}

describe('Cell', () => {
  test('calls onClick with the cell position', () => {
    const onClick = vi.fn()

    render(<Cell cell={cell} onClick={onClick} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cell 1:2, closed' }))

    expect(onClick).toHaveBeenCalledWith({ row: 1, col: 2 })
  })

  test('does not fail when there is no click handler', () => {
    render(<Cell cell={cell} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cell 1:2, closed' }))
  })

  test('prevents browser focus on mouse down', () => {
    render(<Cell cell={cell} />)

    const button = screen.getByRole('button', { name: 'Cell 1:2, closed' })
    const mouseDown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    button.dispatchEvent(mouseDown)

    expect(mouseDown.defaultPrevented).toBe(true)
  })

  test('renders a closed cell with no visible content', () => {
    render(<Cell cell={cell} />)

    const button = screen.getByRole('button', { name: 'Cell 1:2, closed' })

    expect(button).not.toHaveClass('bg-subtle')
    expect(button).not.toHaveClass('bg-text-primary')
    expect(button).not.toHaveClass(cssModule.opened)
    expect(button).not.toHaveClass(cssModule.flagged)
    expect(button).toHaveTextContent(/^$/)
  })

  test('renders an opened regular cell with the adjacent anomalies number', () => {
    render(<Cell cell={{ ...cell, state: 'opened', adjacentAnomalies: 3 }} />)

    const button = screen.getByRole('button', {
      name: 'Cell 1:2, opened, number 3',
    })
    const number = screen.getByText('3')

    expect(button).toHaveClass('bg-subtle')
    expect(button).toHaveClass(cssModule.opened)
    expect(number).toHaveClass('text-primary')
  })

  test('renders an opened empty cell with number 0 hidden', () => {
    render(<Cell cell={{ ...cell, state: 'opened', adjacentAnomalies: 0 }} />)

    const button = screen.getByRole('button', {
      name: 'Cell 1:2, opened, number 0',
    })

    expect(button).toHaveClass('bg-subtle')
    expect(button).toHaveClass(cssModule.opened)
    expect(button).toHaveTextContent(/^$/)
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  test('renders a flagged cell with the accent background and no icon or content', () => {
    render(
      <Cell
        cell={{
          ...cell,
          state: 'flagged',
          anomaly: true,
          adjacentAnomalies: 4,
        }}
      />
    )

    const button = screen.getByRole('button', { name: 'Cell 1:2, flagged' })

    expect(button).toHaveClass(cssModule.flagged)
    expect(button).toHaveClass('bg-accent')
    expect(button).not.toHaveClass(cssModule.opened)
    expect(button).not.toHaveClass('bg-subtle')
    expect(button).toHaveTextContent(/^$/)
    expect(screen.queryByText('⚑')).not.toBeInTheDocument()
    expect(button).not.toHaveTextContent('4')
    expect(button).not.toHaveTextContent('✳')
  })

  test('renders an anomaly cell opened after loss without an icon or content', () => {
    render(
      <Cell
        cell={{
          ...cell,
          state: 'opened',
          anomaly: true,
          adjacentAnomalies: 2,
        }}
      />
    )

    const button = screen.getByRole('button', {
      name: 'Cell 1:2, opened, anomaly',
    })

    expect(button).toHaveClass('bg-text-primary')
    expect(button).toHaveClass(cssModule.opened)
    expect(button).toHaveClass(cssModule.anomalyOpened)
    expect(button).not.toHaveClass('bg-subtle')
    expect(button).not.toHaveClass('bg-accent')
    expect(button).not.toHaveClass('anomaly')
    expect(cssModule).not.toHaveProperty('anomaly')
    expect(cssModule).not.toHaveProperty('anomalyGlyph')
    expect(button).toHaveTextContent(/^$/)
    expect(screen.queryByText('✳')).not.toBeInTheDocument()
    expect(button).not.toHaveTextContent('2')
  })

  test('does not visually mark a closed anomaly cell as an anomaly', () => {
    render(<Cell cell={{ ...cell, anomaly: true }} />)

    const button = screen.getByRole('button', { name: 'Cell 1:2, closed' })

    expect(button).not.toHaveClass('bg-text-primary')
    expect(button).not.toHaveClass('bg-accent')
    expect(button).toHaveTextContent(/^$/)
  })
})
