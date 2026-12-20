import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Button } from './Button'

const meta = {
  component: Button,
  tags: ['ai-generated'],
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { label: 'Reset' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Reset' })
    ).toHaveTextContent('Reset')
  },
}

export const WithLeftIcon: Story = {
  args: {
    label: 'Zoom in',
    icon: { left: <span aria-hidden="true">+</span> },
  },
}

export const WithRightIcon: Story = {
  args: {
    label: 'Zoom out',
    icon: { right: <span aria-hidden="true">−</span> },
  },
}

export const IconOnly: Story = {
  args: {
    icon: { center: <span aria-hidden="true">+</span> },
  },
}

export const CssCheck: Story = {
  args: { label: 'Submit' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Submit' })
    const content = button.querySelector('span')

    if (!content) {
      throw new Error('Button content span is missing')
    }

    // ButtonBase content uses p-2 and rounded-lg from Tailwind.
    await expect(getComputedStyle(content).padding).toBe('8px')
    await expect(getComputedStyle(content).borderRadius).toBe('8px')
    // index.css sets the app font on html/body; inherited here if root CSS loaded.
    await expect(getComputedStyle(button).fontFamily).toContain('IBM Plex Sans')
  },
}
