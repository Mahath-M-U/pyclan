import { useId } from 'react'
import type { ReactNode } from 'react'
import { ActiveMark } from '../motion/Motion'

interface ChoiceProps<T extends string> {
  label: ReactNode
  value: T
  options: [T, string][]
  onChange: (v: T) => void
  disabled?: boolean
  className?: string
}

/** Fits as a row of toggle buttons: up to three short options. */
const fitsToggles = (options: [string, string][]) =>
  (options.length === 2 && options.every(([, l]) => l.length <= 26)) || (options.length === 3 && options.every(([, l]) => l.length <= 12))

/**
 * One setting with a few fixed options. Two or three short options show as a
 * toggle row, so the choice is visible at a glance; longer lists stay a
 * dropdown.
 */
export function Choice<T extends string>({ label, value, options, onChange, disabled, className = 'sim-field' }: ChoiceProps<T>) {
  const group = useId()
  if (fitsToggles(options)) {
    return (
      <fieldset className={`${className} seg-field`} disabled={disabled}>
        <legend>{label}</legend>
        <div className="seg">
          {options.map(([v, l]) => (
            <label key={v} className={value === v ? 'is-on' : ''}>
              <input type="radio" checked={value === v} onChange={() => onChange(v)} />
              {l}
              <ActiveMark on={value === v} group={group} className="seg-mark" />
            </label>
          ))}
        </div>
      </fieldset>
    )
  }
  return (
    <label className={className}>
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  )
}
