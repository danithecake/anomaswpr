import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { GameModeControls } from './GameModeControls'

const meta = {
  component: GameModeControls,
  tags: ['ai-generated'],
} satisfies Meta<typeof GameModeControls>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const revealRadio = canvas.getByRole('radio', { name: 'Reveal' })
    const flagRadio = canvas.getByRole('radio', { name: 'Flag' })

    await expect(canvas.getByRole('radio', { name: 'Pan' })).toBeChecked()

    await userEvent.click(revealRadio)

    await expect(revealRadio).toBeChecked()
    await expect(flagRadio).not.toBeChecked()

    await userEvent.click(flagRadio)

    await expect(flagRadio).toBeChecked()
    await expect(revealRadio).not.toBeChecked()
  },
}
