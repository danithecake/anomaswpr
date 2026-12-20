import path from 'path'
import { fileURLToPath } from 'url'
import { FlatCompat } from '@eslint/eslintrc'
import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const compat = new FlatCompat({
  baseDirectory: __dirname,
  resolvePluginsRelativeTo: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
})

const publicApiConfig = compat
  .extends('@feature-sliced/eslint-config/rules/public-api')
  .map((config) => {
    const ruleName = 'import/no-internal-modules'
    const rule = config.rules?.[ruleName]

    if (!rule) {
      return config
    }

    const [severity, options] = rule

    return {
      ...config,
      rules: {
        ...config.rules,
        [ruleName]: [
          severity,
          {
            ...options,
            // This is a public React entry point, not an internal module.
            allow: [
              ...options.allow,
              'react-dom/client',
              '@testing-library/jest-dom/vitest',
            ],
          },
        ],
      },
    }
  })

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommendedTypeChecked,
    ],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  ...compat.extends('@feature-sliced/eslint-config/rules/import-order'),
  ...publicApiConfig,
  ...compat.extends('@feature-sliced/eslint-config/rules/layers-slices'),
  storybook.configs['flat/recommended']
)
