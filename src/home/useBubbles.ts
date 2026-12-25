import { useEffect } from 'react'
import type { RefObject } from 'react'

/** How far from the pointer a bubble still feels it, in pixels. */
const REACH = 340

/** The middle and radius of a bubble, without the pull it is under now. */
function restOf(bubble: HTMLElement) {
  const box = bubble.getBoundingClientRect()
  const [x = 0, y = 0] = getComputedStyle(bubble).translate.split(' ').map((n) => parseFloat(n) || 0)
  return { x: box.left + box.width / 2 - x, y: box.top + box.height / 2 - y, radius: box.width / 2 }
}

/**
 * Bubbles near the pointer float to it, grow and brighten. A click or tap on one pops it, and it
 * grows back. The bubbles sit behind the page and take no events, so the page listens for them.
 */
export function useBubbles(page: RefObject<HTMLElement | null>, off: boolean) {
  useEffect(() => {
    const root = page.current
    if (!root || off || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bubbles = [...root.querySelectorAll<HTMLElement>('.hero-ambient span')]
    let frame = 0

    const settle = () => {
      cancelAnimationFrame(frame)
      frame = 0
      for (const { style } of bubbles) style.translate = style.scale = style.opacity = ''
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        // Read them all, then write, so the page is measured once.
        const rests = bubbles.map(restOf)
        bubbles.forEach(({ style }, i) => {
          const x = event.clientX - rests[i].x
          const y = event.clientY - rests[i].y
          const near = Math.max(0, 1 - Math.hypot(x, y) / REACH)
          style.translate = near ? `${(x * near * 0.85).toFixed(1)}px ${(y * near * 0.85).toFixed(1)}px` : ''
          style.scale = near ? (1 + near * 0.4).toFixed(3) : ''
          style.opacity = near ? (0.7 + near * 0.3).toFixed(3) : ''
        })
      })
    }

    const pop = (event: MouseEvent) => {
      // Links, buttons and the solid cards are in front of the bubbles.
      if ((event.target as Element).closest('a, button, .home-demo, .home-path')) return
      const hit = bubbles.find((bubble) => {
        const box = bubble.getBoundingClientRect()
        return Math.hypot(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2) <= box.width / 2 + 10
      })
      if (!hit || hit.getAnimations().some((a) => a.id === 'pop')) return
      hit.animate(
        [
          { easing: 'ease-out' },
          { scale: 1.7, opacity: 0, offset: 0.18 },
          { scale: 0, opacity: 0, offset: 0.19 },
          { scale: 0, opacity: 0, offset: 0.55, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
          {},
        ],
        { duration: 1700, id: 'pop' },
      )
    }

    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', settle)
    root.addEventListener('click', pop)
    return () => {
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', settle)
      root.removeEventListener('click', pop)
      settle()
    }
  }, [page, off])
}
