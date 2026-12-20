import clsx from 'clsx'
import { useGrid } from '@entities'
import type { GridInteractionMode } from '@entities'

const INTERACTION_MODES: Array<{
  value: GridInteractionMode
  label: string
}> = [
  { value: 'pan', label: 'Pan' },
  { value: 'reveal', label: 'Reveal' },
  { value: 'flag', label: 'Flag' },
]

export const GameModeControls: FC = () => {
  const grid = useGrid()

  return (
    <fieldset className="pointer-events-auto">
      <legend>Interaction mode</legend>
      {INTERACTION_MODES.map(({ value, label }) => {
        const isActive = grid.mode === value
        const isDisabled =
          value !== 'pan' &&
          (grid.isOverview || grid.gameStatus !== 'playing')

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
                  grid.setInteractionMode(value)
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
