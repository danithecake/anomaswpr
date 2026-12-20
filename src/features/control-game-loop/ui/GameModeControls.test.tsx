import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { Grid } from '@entities'
import { useGrid } from '@entities'
import { GameModeControls } from './GameModeControls'

vi.mock('@entities', () => ({
  useGrid: vi.fn(),
}))

const mockedUseGrid = vi.mocked(useGrid)

const createGrid = (overrides: Partial<Grid> = {}): Grid => ({
  view: { width: 400, height: 300 },
  scene: { width: 1342, height: 726 },
  limits: { minScale: 0.5, maxScale: 76 / 44, initialScale: 1 },
  camera: { scale: 1, offset: { x: -471, y: -213 } },
  mode: 'pan',
  isOverview: false,
  canInteractWithCells: true,
  isZoomEnabled: true,
  gameStatus: 'playing',
  pan: vi.fn(),
  zoomAt: vi.fn(),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  reset: vi.fn(),
  setInteractionMode: vi.fn(),
  ...overrides,
})

describe('GameModeControls', () => {
  beforeEach(() => {
    mockedUseGrid.mockReturnValue(createGrid())
  })

  test('renders a native radio group', () => {
    const { container } = render(<GameModeControls />)

    const group = screen.getByRole('group')
    expect(group.tagName).toBe('FIELDSET')
    expect(group.querySelector('legend')).toHaveTextContent('Interaction mode')
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('radio', { name: 'Pan' })).toBeChecked()
    expect(container.firstElementChild).toHaveClass('pointer-events-auto')
  })

  test('invokes interaction mode actions', () => {
    const grid = createGrid()
    mockedUseGrid.mockReturnValue(grid)
    render(<GameModeControls />)

    fireEvent.click(screen.getByRole('radio', { name: 'Flag' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Reveal' }))

    expect(grid.setInteractionMode).toHaveBeenCalledWith('flag')
    expect(grid.setInteractionMode).toHaveBeenCalledWith('reveal')
  })

  test('disables reveal and flag while the overview scale is active', () => {
    const grid = createGrid({
      mode: 'pan',
      isOverview: true,
      canInteractWithCells: false,
      isZoomEnabled: true,
      camera: { scale: 0.5, offset: { x: 0, y: 0 } },
    })
    mockedUseGrid.mockReturnValue(grid)
    render(<GameModeControls />)

    const panRadio = screen.getByRole('radio', { name: 'Pan' })
    const revealRadio = screen.getByRole('radio', { name: 'Reveal' })
    const flagRadio = screen.getByRole('radio', { name: 'Flag' })

    expect(panRadio).toBeEnabled()
    expect(panRadio).toBeChecked()
    expect(revealRadio).toBeDisabled()
    expect(flagRadio).toBeDisabled()
    expect(panRadio.closest('label')).not.toHaveClass('opacity-50')
    expect(revealRadio.closest('label')).toHaveClass('opacity-50')
    expect(flagRadio.closest('label')).toHaveClass('opacity-50')

    fireEvent.click(revealRadio)
    fireEvent.click(flagRadio)
    expect(grid.setInteractionMode).not.toHaveBeenCalled()
  })

  test.each(['won', 'lost'] as const)(
    'disables reveal and flag with reduced opacity when the game is %s',
    (gameStatus) => {
      const grid = createGrid({ gameStatus, mode: 'pan' })
      mockedUseGrid.mockReturnValue(grid)
      render(<GameModeControls />)

      const panRadio = screen.getByRole('radio', { name: 'Pan' })
      const revealRadio = screen.getByRole('radio', { name: 'Reveal' })
      const flagRadio = screen.getByRole('radio', { name: 'Flag' })

      expect(panRadio).toBeEnabled()
      expect(revealRadio).toBeDisabled()
      expect(flagRadio).toBeDisabled()
      expect(panRadio.closest('label')).not.toHaveClass('opacity-50')
      expect(revealRadio.closest('label')).toHaveClass('opacity-50')
      expect(flagRadio.closest('label')).toHaveClass('opacity-50')

      fireEvent.click(revealRadio)
      fireEvent.click(flagRadio)
      expect(grid.setInteractionMode).not.toHaveBeenCalled()
    }
  )

  test('highlights the active mode option with a subtle background and border', () => {
    mockedUseGrid.mockReturnValue(createGrid({ mode: 'reveal' }))
    render(<GameModeControls />)

    const panRadio = screen.getByRole('radio', { name: 'Pan' })
    const revealRadio = screen.getByRole('radio', { name: 'Reveal' })
    const flagRadio = screen.getByRole('radio', { name: 'Flag' })

    expect(revealRadio).toBeChecked()
    expect(revealRadio.closest('label')).toHaveClass('bg-subtle', 'border')
    expect(panRadio.closest('label')).not.toHaveClass('bg-subtle')
    expect(flagRadio.closest('label')).not.toHaveClass('bg-subtle')
  })
})
