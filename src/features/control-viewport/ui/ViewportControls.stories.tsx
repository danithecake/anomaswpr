import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { ViewportControls } from './ViewportControls'

const meta = {
  component: ViewportControls,
  tags: ['ai-generated'],
} satisfies Meta<typeof ViewportControls>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: '+' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: '−' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'R' })).toBeVisible()
  },
}
