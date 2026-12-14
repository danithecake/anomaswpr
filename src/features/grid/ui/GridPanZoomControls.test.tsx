import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { GridPanZoom } from '@entities'
import { useGridPanZoom } from '@entities'
import { GridPanZoomControls } from './GridPanZoomControls'

vi.mock('@entities', () => ({
  useGridPanZoom: vi.fn(),
}))

const mockedUseGridPanZoom = vi.mocked(useGridPanZoom)

const createPanZoom = (
  overrides: Partial<GridPanZoom> = {}
): GridPanZoom => ({
  viewport: { width: 400, height: 300 },
  scene: { width: 1342, height: 726 },
  limits: { minScale: 0.5, maxScale: 76 / 44, initialScale: 1 },
  camera: { scale: 1, offset: { x: -471, y: -213 } },
  mode: 'reveal',
  isOverview: false,
  canInteractWithCells: true,
  isZoomEnabled: true,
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
    mockedUseGridPanZoom.mockReturnValue(createPanZoom())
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
    expect(screen.getByRole('radio', { name: 'Reveal' })).toBeChecked()

    const root = container.firstElementChild
    expect(root).toHaveClass('pointer-events-none')
    expect(root).toHaveClass('h-min', 'w-min', 'max-w-full')
    expect(root?.children).toHaveLength(2)
    expect(root?.children[0]).toHaveClass('pointer-events-auto')
    expect(root?.children[1]).toHaveClass('pointer-events-auto')
  })

  test('invokes zoom, reset and interaction mode actions', () => {
    const panZoom = createPanZoom()
    mockedUseGridPanZoom.mockReturnValue(panZoom)
    render(<GridPanZoomControls />)

    fireEvent.click(screen.getByRole('button', { name: '+' }))
    fireEvent.click(screen.getByRole('button', { name: '−' }))
    fireEvent.click(screen.getByRole('button', { name: 'R' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Flag' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Pan' }))

    expect(panZoom.zoomIn).toHaveBeenCalledTimes(1)
    expect(panZoom.zoomOut).toHaveBeenCalledTimes(1)
    expect(panZoom.reset).toHaveBeenCalledTimes(1)
    expect(panZoom.setInteractionMode).toHaveBeenCalledWith('flag')
    expect(panZoom.setInteractionMode).toHaveBeenCalledWith('pan')
  })

  test('hides zoom buttons when scaling is unavailable on xl screens', () => {
    mockedUseGridPanZoom.mockReturnValue(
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
    mockedUseGridPanZoom.mockReturnValue(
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
    mockedUseGridPanZoom.mockReturnValue(panZoom)
    render(<GridPanZoomControls />)

    const panRadio = screen.getByRole('radio', { name: 'Pan' })
    const revealRadio = screen.getByRole('radio', { name: 'Reveal' })
    const flagRadio = screen.getByRole('radio', { name: 'Flag' })

    expect(panRadio).toBeEnabled()
    expect(panRadio).toBeChecked()
    expect(revealRadio).toBeDisabled()
    expect(flagRadio).toBeDisabled()

    fireEvent.click(revealRadio)
    fireEvent.click(flagRadio)
    expect(panZoom.setInteractionMode).not.toHaveBeenCalled()
  })
})
