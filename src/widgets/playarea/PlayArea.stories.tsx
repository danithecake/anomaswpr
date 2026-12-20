import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { PlayArea } from './PlayArea'

const meta = {
  component: PlayArea,
  tags: ['ai-generated'],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    difficulty: 'beginner',
    onCellClick: fn(),
    onCellFlag: fn(),
  },
} satisfies Meta<typeof PlayArea>

export default meta
type Story = StoryObj<typeof meta>

export const Beginner: Story = {
  play: async ({ canvas }) => {
    const cells = await canvas.findAllByRole('button', { name: /^Cell / })

    await expect(cells).toHaveLength(81)
    await expect(
      canvas.getByRole('button', { name: 'Cell 0:0, closed' })
    ).toBeVisible()
    await expect(canvas.getByRole('radio', { name: 'Pan' })).toBeChecked()
    await expect(canvas.getByRole('button', { name: 'R' })).toBeVisible()
  },
}

export const Intermediate: Story = {
  args: { difficulty: 'intermediate' },
}

export const Expert: Story = {
  args: { difficulty: 'expert' },
}
