import { useGrid } from '@entities'
import { Button } from '@shared'

export const ViewportControls: FC = () => {
  const grid = useGrid()

  return (
    <div className="pointer-events-auto flex gap-2">
      {grid.isZoomEnabled && (
        <>
          <Button label="+" onClick={grid.zoomIn} />
          <Button label="−" onClick={grid.zoomOut} />
        </>
      )}
      <Button label="R" onClick={grid.reset} />
    </div>
  )
}
