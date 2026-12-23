import type { ReactNode } from 'react'

interface ToggleGroupProps<T extends string> {
  /** What the buttons choose, for screen readers. */
  label: string
  options: { id: T; label: string; icon?: ReactNode }[]
  /** The selected options. */
  on: T[]
  onToggle: (id: T) => void
  /** Options that cannot change right now, and why. */
  locked?: (id: T) => string | undefined
}

/** A joined row of buttons; the selected ones have accent text on a raised, neutral fill. One or several can be on. */
export function ToggleGroup<T extends string>({ label, options, on, onToggle, locked }: ToggleGroupProps<T>) {
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      {options.map((o) => {
        const why = locked?.(o.id)
        return (
          <button key={o.id} type="button" aria-pressed={on.includes(o.id)} disabled={!!why} title={why} onClick={() => onToggle(o.id)}>
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
