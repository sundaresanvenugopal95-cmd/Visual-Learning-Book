import { useCallback, useLayoutEffect, useState } from 'react'

/**
 * Observe the rendered size of an element.
 *
 * A callback ref is used instead of a ref object because the target element is
 * often rendered only after async data has loaded. An effect with an empty
 * dependency array would otherwise run while the ref is still null and never
 * measure the element that appears later.
 */
export function useElementSize<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  const ref = useCallback((node: T | null) => {
    setElement(node)
  }, [])

  useLayoutEffect(() => {
    if (!element) return

    const update = () => {
      const rect = element.getBoundingClientRect()
      setSize((current) =>
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height },
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return { ref, ...size }
}
