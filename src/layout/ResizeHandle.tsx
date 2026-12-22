import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

interface ResizeHandleProps {
  /** Current width in pixels. */
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  /** Width restored by a double click or the Home key. */
  initial: number
  /** What is being resized, such as "sidebar". */
  label: string
  /** Which side of the handle the resized panel sits on. Defaults to left. */
  side?: 'left' | 'right'
}

/**
 * A thin vertical bar that resizes the column to its left: drag it, or
 * focus it and use the arrow keys. The width lives only in this page
 * visit; nothing is stored.
 */
export function ResizeHandle({ value, onChange, min, max, initial, label, side = 'left' }: ResizeHandleProps) {
  const dir = side === 'right' ? -1 : 1
  const start = useRef<{ x: number; w: number } | null>(null)
  const clamp = (w: number) => Math.round(Math.min(max, Math.max(min, w)))

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, w: value }
    document.body.classList.add('is-resizing')
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) onChange(clamp(start.current.w + dir * (e.clientX - start.current.x)))
  }
  const end = () => {
    start.current = null
    document.body.classList.remove('is-resizing')
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 48 : 16
    if (e.key === 'ArrowLeft') onChange(clamp(value - dir * step))
    else if (e.key === 'ArrowRight') onChange(clamp(value + dir * step))
    else if (e.key === 'Home') onChange(initial)
    else return
    e.preventDefault()
  }

  return (
    <div
      className="resize-handle"
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label}`}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={`Drag to resize the ${label}. Double-click to reset.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={() => onChange(initial)}
      onKeyDown={onKeyDown}
    />
  )
}
