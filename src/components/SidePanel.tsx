import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

interface SidePanelProps {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  /** Buttons that stay in view at the panel's foot. */
  foot?: ReactNode
}

/**
 * Choices that would crowd the page, in a panel that slides in from the
 * right. The page stays in sight behind it, so a change shows at once. Escape
 * or a click outside closes it.
 */
export function SidePanel({ title, open, onClose, children, foot }: SidePanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="side-panel" aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="side-panel-in">
        <header className="side-panel-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="side-panel-close" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="side-panel-body">{children}</div>
        {foot && <footer className="side-panel-foot">{foot}</footer>}
      </div>
    </dialog>
  )
}
