import { useGame } from '@entities'
import { Button } from '@shared'

export const ViewportControls: FC = () => {
  const game = useGame()

  return (
    <div className="pointer-events-auto flex gap-2">
      {game.isZoomEnabled && (
        <>
          <Button label="+" onClick={game.zoomIn} />
          <Button label="−" onClick={game.zoomOut} />
        </>
      )}
      <Button label="R" onClick={game.reset} />
    </div>
  )
}
