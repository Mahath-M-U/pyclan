import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'

/**
 * A small info button that shows a page's notes on hover, focus or click,
 * so the notes stay one tap away without taking room above the content.
 * `keep` leaves the notes in the HTML while they are closed, so search and answer
 * engines can read them. Only the style sheet hides them, because some programs
 * that read a page without its styles skip anything marked `hidden`.
 */
export function InfoTip({ label = 'About this page', keep = false, children }: { label?: string; keep?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const id = useId()
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setPinned(false)
      }
    }
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false)
        setPinned(false)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <span className="infotip" ref={box} onMouseEnter={() => setOpen(true)} onMouseLeave={() => !pinned && setOpen(false)}>
      <button
        type="button"
        className="infotip-button"
        aria-expanded={open}
        aria-controls={open || keep ? id : undefined}
        onClick={() => {
          setPinned(!pinned || !open)
          setOpen(!pinned || !open)
        }}
        onFocus={() => setOpen(true)}
      >
        <Info aria-hidden="true" />
        <span>{label}</span>
      </button>
      {(open || keep) && (
        <span id={id} role="note" className="infotip-panel mo-enter" data-closed={open ? undefined : ''}>
          {children}
        </span>
      )}
    </span>
  )
}
