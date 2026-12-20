import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CSSProperties } from 'react'
import { expect, fn } from 'storybook/test'
import { CELL_BOX, VIEWPORT_CELL_OUTER_BASE } from '../constants'
import type { GridCell } from '../types'
import { Cell } from './Cell'

const closedCell: GridCell = {
  id: '1:2',
  position: { row: 1, col: 2 },
  anomaly: false,
  adjacentAnomalies: 0,
  state: 'closed',
}

const cellLayout = {
  '--cell-size': `${VIEWPORT_CELL_OUTER_BASE}px`,
  '--cell-margin': `${CELL_BOX.gap.outter}px`,
  '--cell-border-width': `${CELL_BOX.border}px`,
} as CSSProperties

const meta = {
  component: Cell,
  tags: ['ai-generated'],
  parameters: {
    layout: 'centered',
  },
  args: {
    cell: closedCell,
    onClick: fn(),
  },
  decorators: [
    (Story) => (
      <div style={cellLayout}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Cell>

export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const cell = canvas.getByRole('button', { name: 'Cell 1:2, closed' })

    await expect(cell).toBeVisible()
    await expect(getComputedStyle(cell).width).toBe('40px')
    await expect(getComputedStyle(cell).height).toBe('40px')
    await userEvent.click(cell)
    await expect(args.onClick).toHaveBeenCalledWith({ row: 1, col: 2 })
  },
}

export const OpenedEmpty: Story = {
  args: {
    cell: { ...closedCell, state: 'opened', adjacentAnomalies: 0 },
  },
}

export const OpenedWithNumber: Story = {
  args: {
    cell: { ...closedCell, state: 'opened', adjacentAnomalies: 3 },
  },
}

export const Flagged: Story = {
  args: {
    cell: {
      ...closedCell,
      state: 'flagged',
      anomaly: true,
      adjacentAnomalies: 4,
    },
  },
}

export const AnomalyOpened: Story = {
  args: {
    cell: {
      ...closedCell,
      state: 'opened',
      anomaly: true,
      adjacentAnomalies: 2,
    },
  },
}
