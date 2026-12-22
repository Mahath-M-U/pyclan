import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'

/**
 * A small info button that shows a page's notes on hover, focus or click,
 * so the notes stay one tap away without taking room above the content.
 */
export function InfoTip({ label = 'About this page', children }: { label?: string; children: ReactNode }) {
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
        aria-controls={open ? id : undefined}
        onClick={() => {
          setPinned(!pinned || !open)
          setOpen(!pinned || !open)
        }}
        onFocus={() => setOpen(true)}
      >
        <Info aria-hidden="true" />
        <span>{label}</span>
      </button>
      <AnimatePresence>
        {open && (
          <m.span
            key="panel"
            id={id}
            role="note"
            className="infotip-panel"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
          >
            {children}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  )
}
