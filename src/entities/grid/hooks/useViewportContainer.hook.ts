import { useUnit } from 'effector-react'
import { RefObject, useEffect, useRef } from 'react'
import { attachViewportContainerEvent } from '../model'
import { Viewport } from '../types'

export const useViewportContainer: () => RefObject<
  Viewport['container']
> = () => {
  const container = useRef<Viewport['container']>(null)
  const attach = useUnit(attachViewportContainerEvent)

  useEffect(() => {
    attach(container.current)
  }, [container, attach])

  return container
}
