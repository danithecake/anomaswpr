import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { fork } from 'effector'
import { Provider } from 'effector-react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { AppRoute, Route } from '@shared'
import { GamePage } from './Page'

describe('GamePage', () => {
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

  const renderGamePage = async () => {
    const scope = fork()
    const view = render(
      <Provider value={scope}>
        <Route path={AppRoute.Game} component={GamePage} />
      </Provider>
    )

    await waitFor(() => {
      expect(
        screen.getAllByRole('button', { name: /^Cell / })
      ).toHaveLength(81)
    })

    return { ...view, scope }
  }

  test('reveals the first clicked cell without page-level generation', async () => {
    await renderGamePage()
    const cellLabel = /^Cell 0:0,/

    expect(
      screen.getByRole('button', { name: cellLabel })
    ).toHaveAccessibleName('Cell 0:0, closed')

    fireEvent.click(screen.getByRole('radio', { name: 'Reveal' }))
    fireEvent.click(screen.getByRole('button', { name: cellLabel }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: cellLabel })
      ).toHaveAccessibleName(/^Cell 0:0, opened/)
    })
  })

  test('flags and unflags a closed cell in flag mode', async () => {
    await renderGamePage()
    const cellLabel = /^Cell 0:0,/

    fireEvent.click(screen.getByRole('radio', { name: 'Flag' }))
    fireEvent.click(screen.getByRole('button', { name: cellLabel }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: cellLabel })
      ).toHaveAccessibleName('Cell 0:0, flagged')
    })

    fireEvent.click(screen.getByRole('button', { name: cellLabel }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: cellLabel })
      ).toHaveAccessibleName('Cell 0:0, closed')
    })
  })
})
