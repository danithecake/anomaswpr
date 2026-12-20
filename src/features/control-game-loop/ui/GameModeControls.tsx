import clsx from 'clsx'
import { useGame } from '@entities'
import type { GameInteractionMode } from '@entities'

const INTERACTION_MODES: Array<{
  value: GameInteractionMode
  label: string
}> = [
  { value: 'pan', label: 'Pan' },
  { value: 'reveal', label: 'Reveal' },
  { value: 'flag', label: 'Flag' },
]

export const GameModeControls: FC = () => {
  const game = useGame()

  return (
    <fieldset className="pointer-events-auto">
      <legend>Interaction mode</legend>
      {INTERACTION_MODES.map(({ value, label }) => {
        const isActive = game.mode === value
        const isDisabled =
          value !== 'pan' &&
          (game.isOverview || game.gameStatus !== 'playing')

        return (
          <label
            key={value}
            className={clsx(
              'border',
              isActive ? 'bg-subtle' : 'border-transparent',
              isDisabled && 'opacity-50'
            )}
          >
            <input
              type="radio"
              name="grid-interaction-mode"
              value={value}
              checked={isActive}
              disabled={isDisabled}
              onChange={() => {
                if (!isDisabled) {
                  game.setInteractionMode(value)
                }
              }}
            />
            {label}
          </label>
        )
      })}
    </fieldset>
  )
}
