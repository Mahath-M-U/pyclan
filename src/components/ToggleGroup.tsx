import { useId } from 'react'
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
  /** Lets the selected background spring between options. */
  animateSelection?: boolean | 'elastic'
}

/** A joined row of buttons; the selected ones have accent text on a raised, neutral fill. One or several can be on. */
export function ToggleGroup<T extends string>({ label, options, on, onToggle, locked, animateSelection = false }: ToggleGroupProps<T>) {
  const group = useId()
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      {options.map((o) => {
        const why = locked?.(o.id)
        return (
          <button key={o.id} type="button" aria-pressed={on.includes(o.id)} disabled={!!why} title={why} onClick={() => onToggle(o.id)}>
            {animateSelection && <ActiveMark on={on.includes(o.id)} group={group} className="toggle-selection-mark" elastic={animateSelection === 'elastic'} />}
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
