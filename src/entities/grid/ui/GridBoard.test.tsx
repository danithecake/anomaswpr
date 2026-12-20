import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { createEmptyGrid } from '../helpers'
import type { GridMatrix } from '../types'
import { GridBoard } from './GridBoard'

const rows = 3
const cols = 4
const grid: GridMatrix = createEmptyGrid({ rows, cols })

describe('GridBoard', () => {
  test('renders exactly rows times cols cell buttons without trailing spacers', () => {
    render(<GridBoard grid={grid} cellSize={44} />)

    const buttons = screen.getAllByRole('button')

    expect(buttons).toHaveLength(rows * cols)
    buttons.forEach((button) => {
      const row = button.parentElement?.parentElement
      expect(row?.children).toHaveLength(cols)
    })
  })

  test('keeps the decorative float layer and passes cell positions on click', () => {
    const onCellClick = vi.fn()
    const { container } = render(
      <GridBoard grid={grid} cellSize={44} onCellClick={onCellClick} />
    )

    expect(
      container.querySelector('.animate-isometric-float')
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cell 1:2, closed' }))
    expect(onCellClick).toHaveBeenCalledWith({ row: 1, col: 2 })
  })
})
