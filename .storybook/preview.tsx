import { definePreview } from '@storybook/react-vite'
import '../src/app/index.css'

export default definePreview({
  addons: [],
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
    backgrounds: {
      options: {
        page: { name: 'bg-primary', value: 'var(--bg-primary)' },
        subtle: { name: 'bg-subtle', value: 'var(--bg-subtle)' },
      },
    },
  },
  initialGlobals: {
    backgrounds: { value: 'page' },
  },
});