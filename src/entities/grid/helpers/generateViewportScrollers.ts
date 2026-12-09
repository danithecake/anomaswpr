import { DeferredPromise } from '@shared'
import { GRID_SCROLL_INCREMENT } from '../constants'
import { Viewport } from '../types'

type ViewportScroller = {
  scroll: (options: ScrollToOptions) => Promise<void>
  increment: number
}

export async function* generateViewportScrollers(
  container: NonNullable<Viewport['container']>
) {
  const scroll: ViewportScroller['scroll'] = (options) => {
    const deferred = new DeferredPromise<void>()
    const position = {
      left: container.scrollLeft,
      top: container.scrollTop,
    }
    const onScroll = (): void => {
      if (
        (position.left !== container.scrollLeft &&
          container.scrollLeft === options.left) ||
        (position.top !== container.scrollTop &&
          container.scrollTop === options.top)
      ) {
        deferred.resolve()

        return
      }

      position.left = container.scrollLeft
      position.top = container.scrollTop
    }

    onScroll()

    void deferred.promise.finally(() =>
      container.removeEventListener('scroll', onScroll)
    )

    container.addEventListener('scroll', onScroll)
    container.scrollTo(options)

    return deferred.promise
  }

  yield {
    scroll,
    increment: GRID_SCROLL_INCREMENT.base,
  } as ViewportScroller

  while (true) {
    yield {
      scroll,
      increment: GRID_SCROLL_INCREMENT.medium,
    } as ViewportScroller
    await Promise.resolve()
  }
}
