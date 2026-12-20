import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { Game } from '@entities'
import { useGame } from '@entities'
import { ViewportControls } from './ViewportControls'

vi.mock('@entities', () => ({
  useGame: vi.fn(),
}))

const mockedUseGame = vi.mocked(useGame)

const createGame = (overrides: Partial<Game> = {}): Game => ({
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

describe('ViewportControls', () => {
  beforeEach(() => {
    mockedUseGame.mockReturnValue(createGame())
  })

  test('renders zoom controls in a pointer-events row', () => {
    const { container } = render(<ViewportControls />)

    expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '−' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()

    const root = container.firstElementChild
    expect(root).toHaveClass('pointer-events-auto')
    expect(root).toHaveClass('flex', 'gap-2')
  })

  test('invokes zoom and reset actions', () => {
    const game = createGame()
    mockedUseGame.mockReturnValue(game)
    render(<ViewportControls />)

    fireEvent.click(screen.getByRole('button', { name: '+' }))
    fireEvent.click(screen.getByRole('button', { name: '−' }))
    fireEvent.click(screen.getByRole('button', { name: 'R' }))

    expect(game.zoomIn).toHaveBeenCalledTimes(1)
    expect(game.zoomOut).toHaveBeenCalledTimes(1)
    expect(game.reset).toHaveBeenCalledTimes(1)
  })

  test('hides zoom buttons when scaling is unavailable on xl screens', () => {
    mockedUseGame.mockReturnValue(
      createGame({
        isZoomEnabled: false,
        limits: { minScale: 1, maxScale: 1, initialScale: 1 },
      })
    )
    render(<ViewportControls />)

    expect(
      screen.queryByRole('button', { name: '+' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '−' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()
  })

  test('keeps zoom buttons available with lg 24px to 40px limits', () => {
    mockedUseGame.mockReturnValue(
      createGame({
        isZoomEnabled: true,
        limits: { minScale: 0.6, maxScale: 1, initialScale: 1 },
      })
    )
    render(<ViewportControls />)

    expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '−' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()
  })
})
