import type { GridNavigationMode } from '@entities'

export const getGridNavigationMode = (
  search: string
): GridNavigationMode => {
  const parameters = new URLSearchParams(search)
  const navigationValues = parameters.getAll('navigation')

  return navigationValues.length === 1 && navigationValues[0] === 'panzoom'
    ? 'panzoom'
    : 'scroll'
}
