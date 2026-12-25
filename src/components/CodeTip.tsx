import { useEffect, useId, useRef } from 'react'
import { Info, TriangleAlert } from 'lucide-react'
import './code-tip.css'

export interface CodeNote {
  /** warn: the code differs between releases. info: good to know. */
  tone: 'warn' | 'info'
  text: string
}

const GAP = 8

/**
 * A small icon beside a code, with a note on hover, keyboard focus or tap.
 * The note is a popover, so a scrolling table or panel cannot cut it off.
 */
export function CodeTip({ note, of }: { note: CodeNote; of: string }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const closing = useRef<number | undefined>(undefined)
  const Icon = note.tone === 'warn' ? TriangleAlert : Info

  const place = () => {
    const [b, t] = [button.current, tip.current]
    if (!b || !t?.matches(':popover-open')) return
    const at = b.getBoundingClientRect()
    const left = at.left + at.width / 2 - t.offsetWidth / 2
    const above = at.top - t.offsetHeight - GAP
    t.style.left = `${Math.max(GAP, Math.min(left, document.documentElement.clientWidth - t.offsetWidth - GAP))}px`
    t.style.top = `${above >= GAP ? above : at.bottom + GAP}px`
  }
  const show = () => {
    window.clearTimeout(closing.current)
    if (!tip.current || tip.current.matches(':popover-open')) return
    tip.current.showPopover()
    place()
  }
  const hide = () => {
    window.clearTimeout(closing.current)
    if (tip.current?.matches(':popover-open')) tip.current.hidePopover()
  }
  // A short wait lets the pointer cross the gap, so the text can be selected.
  const hideSoon = () => {
    window.clearTimeout(closing.current)
    closing.current = window.setTimeout(hide, 150)
  }

  // The note is placed on the screen, so it has to follow its icon when something scrolls.
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('scroll', place, true)
    window.addEventListener('keydown', key)
    return () => {
      window.clearTimeout(closing.current)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('keydown', key)
    }
  }, [])

  return (
    <span className="code-tip" onMouseEnter={show} onMouseLeave={hideSoon}>
      <button ref={button} type="button" className={`code-tip-icon is-${note.tone}`} aria-label={`${note.tone === 'warn' ? 'Warning' : 'Note'} about ${of}`} aria-describedby={id} onFocus={show} onBlur={hide} onClick={show}>
        <Icon size={15} aria-hidden="true" />
      </button>
      <span ref={tip} id={id} role="tooltip" popover="manual" className="code-tip-text">
        {note.text}
      </span>
    </span>
  )
}
