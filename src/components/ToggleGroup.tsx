import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ActiveMark } from '../motion/Motion'

interface ToggleGroupProps<T extends string> {
  /** What the buttons choose, for screen readers. */
  label: string
  options: { id: T; label: string; icon?: ReactNode }[]
  /** The selected options. */
  on: T[]
  onToggle: (id: T) => void
  /** Options that cannot change right now, and why. */
  locked?: (id: T) => string | undefined
  /** Lets the selected background spring between options. 'rubber' stretches it
   *  across to the new one like a rubber band; it suits groups with one choice. */
  animateSelection?: boolean | 'elastic' | 'rubber'
}

/** Puts the band behind the pressed button. The edge facing the new button leads
 *  and the other follows late and overshoots, which the stylesheet times. */
function placeBand(band: HTMLElement | null, animate: boolean) {
  const button = band?.parentElement?.querySelector<HTMLElement>('button[aria-pressed="true"]')
  if (!band?.parentElement || !button) return
  const was = parseFloat(band.style.left)
  const left = button.offsetLeft
  const top = `${button.offsetTop}px`
  // Stretch only when the buttons share a row.
  band.dataset.to = animate && band.style.top === top && was !== left ? (left > was ? 'right' : 'left') : ''
  band.style.top = top
  band.style.height = `${button.offsetHeight}px`
  band.style.left = `${left}px`
  band.style.right = `${band.parentElement.clientWidth - left - button.offsetWidth}px`
}

function RubberBand({ selected }: { selected: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => placeBand(ref.current, true), [selected])

  // Fonts loading and the window resizing move the buttons; follow without a stretch.
  useLayoutEffect(() => {
    const group = ref.current?.parentElement
    if (!group) return
    const observer = new ResizeObserver(() => placeBand(ref.current, false))
    observer.observe(group)
    return () => observer.disconnect()
  }, [])

  return <span ref={ref} className="toggle-band" aria-hidden="true" />
}

/** A joined row of buttons; the selected ones have accent text on a raised, neutral fill. One or several can be on. */
export function ToggleGroup<T extends string>({ label, options, on, onToggle, locked, animateSelection = false }: ToggleGroupProps<T>) {
  const group = useId()
  return (
    <div className={animateSelection === 'rubber' ? 'toggle-group has-band' : 'toggle-group'} role="group" aria-label={label}>
      {animateSelection === 'rubber' && <RubberBand selected={on[0]} />}
      {options.map((o) => {
        const why = locked?.(o.id)
        return (
          <button key={o.id} type="button" aria-pressed={on.includes(o.id)} disabled={!!why} title={why} onClick={() => onToggle(o.id)}>
            {animateSelection && animateSelection !== 'rubber' && <ActiveMark on={on.includes(o.id)} group={group} className="toggle-selection-mark" elastic={animateSelection === 'elastic'} />}
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
