import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { GridPanZoom } from '@entities'
import { useGrid } from '@entities'
import { GridPanZoomControls } from './GridPanZoomControls'

vi.mock('@entities', () => ({
  useGrid: vi.fn(),
}))

const mockedUseGrid = vi.mocked(useGrid)

const createPanZoom = (
  overrides: Partial<GridPanZoom> = {}
): GridPanZoom => ({
  viewport: { width: 400, height: 300 },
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

describe('GridPanZoomControls', () => {
  beforeEach(() => {
    mockedUseGrid.mockReturnValue(createPanZoom())
  })

  test('renders zoom buttons and a native radio group in two control rows', () => {
    const { container } = render(<GridPanZoomControls />)

    expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '−' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()

    const group = screen.getByRole('group')
    expect(group.tagName).toBe('FIELDSET')
    expect(group.querySelector('legend')).toHaveTextContent('Interaction mode')
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('radio', { name: 'Pan' })).toBeChecked()

    const root = container.firstElementChild
    expect(root).toHaveClass('pointer-events-none')
    expect(root).toHaveClass('h-min', 'w-min', 'max-w-full')
    expect(root?.children).toHaveLength(2)
    expect(root?.children[0]).toHaveClass('pointer-events-auto')
    expect(root?.children[1]).toHaveClass('pointer-events-auto')
  })

  test('invokes zoom, reset and interaction mode actions', () => {
    const panZoom = createPanZoom()
    mockedUseGrid.mockReturnValue(panZoom)
    render(<GridPanZoomControls />)

    fireEvent.click(screen.getByRole('button', { name: '+' }))
    fireEvent.click(screen.getByRole('button', { name: '−' }))
    fireEvent.click(screen.getByRole('button', { name: 'R' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Flag' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Reveal' }))

    expect(panZoom.zoomIn).toHaveBeenCalledTimes(1)
    expect(panZoom.zoomOut).toHaveBeenCalledTimes(1)
    expect(panZoom.reset).toHaveBeenCalledTimes(1)
    expect(panZoom.setInteractionMode).toHaveBeenCalledWith('flag')
    expect(panZoom.setInteractionMode).toHaveBeenCalledWith('reveal')
  })

  test('hides zoom buttons when scaling is unavailable on xl screens', () => {
    mockedUseGrid.mockReturnValue(
      createPanZoom({
        isZoomEnabled: false,
        limits: { minScale: 1, maxScale: 1, initialScale: 1 },
      })
    )
    render(<GridPanZoomControls />)

    expect(
      screen.queryByRole('button', { name: '+' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '−' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()
  })

  test('keeps zoom buttons available with lg 24px to 40px limits', () => {
    mockedUseGrid.mockReturnValue(
      createPanZoom({
        isZoomEnabled: true,
        limits: { minScale: 0.6, maxScale: 1, initialScale: 1 },
      })
    )
    render(<GridPanZoomControls />)

    expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '−' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()
  })

  test('disables reveal and flag while the overview scale is active', () => {
    const panZoom = createPanZoom({
      mode: 'pan',
      isOverview: true,
      canInteractWithCells: false,
      isZoomEnabled: true,
      camera: { scale: 0.5, offset: { x: 0, y: 0 } },
    })
    mockedUseGrid.mockReturnValue(panZoom)
    render(<GridPanZoomControls />)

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
    expect(panZoom.setInteractionMode).not.toHaveBeenCalled()
  })

  test.each(['won', 'lost'] as const)(
    'disables reveal and flag with reduced opacity when the game is %s',
    (gameStatus) => {
      const panZoom = createPanZoom({ gameStatus, mode: 'pan' })
      mockedUseGrid.mockReturnValue(panZoom)
      render(<GridPanZoomControls />)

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
      expect(panZoom.setInteractionMode).not.toHaveBeenCalled()
    }
  )

  test('highlights the active mode option with a subtle background and border', () => {
    mockedUseGrid.mockReturnValue(createPanZoom({ mode: 'reveal' }))
    render(<GridPanZoomControls />)

    const panRadio = screen.getByRole('radio', { name: 'Pan' })
    const revealRadio = screen.getByRole('radio', { name: 'Reveal' })
    const flagRadio = screen.getByRole('radio', { name: 'Flag' })

    expect(revealRadio).toBeChecked()
    expect(revealRadio.closest('label')).toHaveClass('bg-subtle', 'border')
    expect(panRadio.closest('label')).not.toHaveClass('bg-subtle')
    expect(flagRadio.closest('label')).not.toHaveClass('bg-subtle')
  })
})
