import { useId } from 'react'
import type { CSSProperties } from 'react'

export interface Stop {
  value: number
  /** Under the stop, so a few characters. */
  short: string
  /** The whole choice, shown above the slider and read out by screen readers. */
  label: string
}

interface StopSliderProps {
  label: string
  value: number
  stops: Stop[]
  onChange: (v: number) => void
  className?: string
}

/**
 * A slider that rests only on its marked stops, evenly spaced whatever their
 * values. The range input does the work, so dragging, clicking a stop or its
 * label, and the arrow keys all behave as usual; it is invisible and lies over
 * the drawn track, whose thumb can then glide between stops.
 */
export function StopSlider({ label, value, stops, onChange, className = '' }: StopSliderProps) {
  const id = useId()
  const at = Math.max(0, stops.findIndex((s) => s.value === value))
  const share = (i: number) => ({ '--at': i / (stops.length - 1) }) as CSSProperties
  return (
    <div className={`stops ${className}`}>
      <div className="stops-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} aria-live="off">
          {stops[at].label}
        </output>
      </div>
      <div className="stops-body" style={share(at)}>
        <input id={id} type="range" min={0} max={stops.length - 1} step={1} value={at} aria-valuetext={stops[at].label} onChange={(e) => onChange(stops[Number(e.target.value)].value)} />
        <div className="stops-rail" aria-hidden="true">
          <span className="stops-fill" />
          {stops.map((s, i) => (
            <span key={s.value} className={`stops-stop${i <= at ? ' is-passed' : ''}${i === at ? ' is-on' : ''}`} style={share(i)}>
              <span>{s.short}</span>
            </span>
          ))}
          <span className="stops-thumb" />
        </div>
      </div>
    </div>
  )
}
