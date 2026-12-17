import clsx from 'clsx'
import { useGrid } from '@entities'
import type { GridInteractionMode } from '@entities'
import { Button } from '@shared'

const INTERACTION_MODES: Array<{
  value: GridInteractionMode
  label: string
}> = [
  { value: 'pan', label: 'Pan' },
  { value: 'reveal', label: 'Reveal' },
  { value: 'flag', label: 'Flag' },
]

export const GridPanZoomControls: FC = () => {
  const panZoom = useGrid()

  return (
    <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 flex h-min w-min max-w-full -translate-x-1/2 flex-col items-center">
      <div className="pointer-events-auto flex gap-2">
        {panZoom.isZoomEnabled && (
          <>
            <Button label="+" onClick={panZoom.zoomIn} />
            <Button label="−" onClick={panZoom.zoomOut} />
          </>
        )}
        <Button label="R" onClick={panZoom.reset} />
      </div>
      <fieldset className="pointer-events-auto">
        <legend>Interaction mode</legend>
        {INTERACTION_MODES.map(({ value, label }) => {
          const isActive = panZoom.mode === value
          const isDisabled =
            value !== 'pan' &&
            (panZoom.isOverview || panZoom.gameStatus !== 'playing')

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
                    panZoom.setInteractionMode(value)
                  }
                }}
              />
              {label}
            </label>
          )
        })}
      </fieldset>
    </div>
  )
}
