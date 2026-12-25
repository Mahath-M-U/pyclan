import { useEffect, useRef } from 'react'

/**
 * Lets each [data-in] inside the element rise in once, as the reader scrolls to it. Only what is
 * below the screen when the page opens is hidden to wait, so nothing on screen blinks, and
 * without this script everything simply shows. The styles are in home.css.
 */
export function useScrollIn<T extends HTMLElement>() {
  const root = useRef<T>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const waiting = [...root.current!.querySelectorAll<HTMLElement>('[data-in]')].filter((item) => item.getBoundingClientRect().top > window.innerHeight)
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue
          ;(target as HTMLElement).dataset.in = 'go'
          seen.unobserve(target)
        }
      },
      { threshold: 0.12 },
    )
    for (const item of waiting) {
      item.dataset.in = 'wait'
      seen.observe(item)
    }
    return () => {
      seen.disconnect()
      for (const item of waiting) item.dataset.in = ''
    }
  }, [])

  return root
}
