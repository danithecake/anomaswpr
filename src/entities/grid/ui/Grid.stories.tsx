import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Grid } from './Grid'

const meta = {
  component: Grid,
  tags: ['ai-generated'],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    preset: { rows: 9, cols: 9, anomalies: 10 },
    onCellClick: fn(),
  },
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

export const Beginner: Story = {
  play: async ({ canvas }) => {
    const cells = await canvas.findAllByRole('button', { name: /^Cell / })

    await expect(cells).toHaveLength(81)
    await expect(
      canvas.getByRole('button', { name: 'Cell 0:0, closed' })
    ).toBeVisible()
  },
}

export const Intermediate: Story = {
  args: {
    preset: { rows: 16, cols: 16, anomalies: 40 },
  },
}

export const Expert: Story = {
  args: {
    preset: { rows: 16, cols: 30, anomalies: 99 },
  },
}
