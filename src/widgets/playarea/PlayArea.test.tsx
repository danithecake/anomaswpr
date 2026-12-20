import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { PlayArea } from './PlayArea'

describe('PlayArea viewport navigation', () => {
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

  const renderPlayArea = (
    onCellClick = vi.fn(),
    onCellFlag = vi.fn()
  ) => {
    const scope = fork()
    const view = render(
      <Provider value={scope}>
        <PlayArea
          difficulty="beginner"
          onCellClick={onCellClick}
          onCellFlag={onCellFlag}
        />
      </Provider>
    )

    return { ...view, scope, onCellClick, onCellFlag }
  }

  test('renders viewport grid and controls without a navigation query', async () => {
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

    fireEvent.click(screen.getByRole('button', { name: /^Cell 0:0,/ }))

    expect(onCellClick).not.toHaveBeenCalled()
  })

  test('ignores the navigation query parameter for any value', async () => {
    for (const url of [
      '/game/beginner?navigation=viewport',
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

      fireEvent.click(screen.getByRole('button', { name: /^Cell 0:0,/ }))

      expect(onCellClick).not.toHaveBeenCalled()

      unmount()
    }
  })

  test('forwards cell clicks in reveal mode and flags in flag mode', async () => {
    const { onCellClick, onCellFlag } = renderPlayArea()

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(81)
    })

    const cell = () =>
      screen.getByRole('button', { name: /^Cell 0:0,/ })

    fireEvent.click(screen.getByRole('radio', { name: 'Reveal' }))
    fireEvent.click(cell())

    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellClick).toHaveBeenCalledWith({ row: 0, col: 0 })
    expect(onCellFlag).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('radio', { name: 'Flag' }))
    fireEvent.click(cell())

    expect(onCellFlag).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledWith({ row: 0, col: 0 })
    expect(onCellClick).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('radio', { name: 'Pan' }))
    fireEvent.click(cell())

    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(onCellFlag).toHaveBeenCalledTimes(1)
  })
})
