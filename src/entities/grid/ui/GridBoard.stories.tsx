import type { Meta, StoryObj } from '@storybook/react-vite'
import { VIEWPORT_CELL_OUTER_BASE } from '../constants'
import { createEmptyGrid } from '../helpers'
import type { GridCell, GridMatrix } from '../types'
import { GridBoard } from './GridBoard'

const createBoard = (): GridMatrix => createEmptyGrid({ rows: 3, cols: 3 })

const updateCell = (
  grid: GridMatrix,
  id: string,
  patch: Partial<GridCell>
): GridMatrix =>
  grid.map((cells) =>
    cells.map((cell) => (cell.id === id ? { ...cell, ...patch } : cell))
  )

const closedGrid = createBoard()

const openedGrid = updateCell(
  updateCell(closedGrid, '0:0', { state: 'opened', adjacentAnomalies: 2 }),
  '1:1',
  { state: 'opened', adjacentAnomalies: 0 }
)

const flaggedGrid = updateCell(
  updateCell(closedGrid, '2:1', { state: 'flagged' }),
  '0:2',
  { state: 'flagged' }
)

const anomalyGrid = updateCell(closedGrid, '1:2', {
  state: 'opened',
  anomaly: true,
})

const meta = {
  component: GridBoard,
  tags: ['ai-generated'],
  args: {
    grid: closedGrid,
    cellSize: VIEWPORT_CELL_OUTER_BASE,
  },
  decorators: [
    (Story) => (
      <div className="w-max">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GridBoard>

export default meta
type Story = StoryObj<typeof meta>

export const ClosedBoard: Story = {}

export const OpenedBoard: Story = {
  args: { grid: openedGrid },
}

export const FlaggedBoard: Story = {
  args: { grid: flaggedGrid },
}

export const AnomalyOpenedBoard: Story = {
  args: { grid: anomalyGrid },
}
