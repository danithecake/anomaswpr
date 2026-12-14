import { act, render, screen, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { PlayArea } from './PlayArea'

describe('PlayArea navigation query', () => {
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

  test('reactively switches renderer and controls from the navigation query', async () => {
    const scope = fork()
    const { rerender } = render(
      <Provider value={scope}>
        <PlayArea difficulty="beginner" onCellClick={vi.fn()} />
      </Provider>
    )

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(81)
    })
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()

    act(() => {
      window.history.pushState({}, '', '/game/beginner?navigation=panzoom')
    })

    await waitFor(() => {
      expect(screen.getByRole('group')).toBeInTheDocument()
    })
    expect(screen.getAllByRole('button', { name: /^Cell / })).toHaveLength(81)

    act(() => {
      window.history.pushState({}, '', '/game/beginner?navigation=scroll')
    })

    await waitFor(() => {
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })
    expect(screen.getAllByRole('button', { name: /^Cell / })).toHaveLength(81)

    act(() => {
      window.history.pushState({}, '', '/game/expert?navigation=panzoom')
    })
    rerender(
      <Provider value={scope}>
        <PlayArea difficulty="expert" onCellClick={vi.fn()} />
      </Provider>
    )

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(16 * 30)
    })
  })
})
