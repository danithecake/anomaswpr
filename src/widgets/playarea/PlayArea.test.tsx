import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { PlayArea } from './PlayArea'

describe('PlayArea panzoom navigation', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/game/beginner')
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()
      }
    )
  })

  const renderPlayArea = (onCellClick = vi.fn()) => {
    const scope = fork()
    const view = render(
      <Provider value={scope}>
        <PlayArea difficulty="beginner" onCellClick={onCellClick} />
      </Provider>
    )

    return { ...view, scope, onCellClick }
  }

  test('renders panzoom grid and controls without a navigation query', async () => {
    const { onCellClick } = renderPlayArea()

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(81)
    })

    expect(screen.getByRole('group')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Pan' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'R' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '←' })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cell 0:0' }))

    expect(onCellClick).not.toHaveBeenCalled()
  })

  test('ignores the navigation query parameter for any value', async () => {
    for (const url of [
      '/game/beginner?navigation=panzoom',
      '/game/beginner?navigation=scroll',
      '/game/beginner?navigation=',
    ]) {
      window.history.replaceState({}, '', url)
      const { unmount, onCellClick } = renderPlayArea()

      await waitFor(() => {
        expect(
          screen.getAllByRole('button', { name: /^Cell / })
        ).toHaveLength(81)
      })

      expect(screen.getByRole('group')).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: 'Pan' })).toBeChecked()
      expect(
        screen.queryByRole('button', { name: '←' })
      ).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Cell 0:0' }))

      expect(onCellClick).not.toHaveBeenCalled()

      unmount()
    }
  })
})
