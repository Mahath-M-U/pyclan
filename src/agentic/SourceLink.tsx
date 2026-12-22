import { readDate } from './sources'
import type { Source } from './sources'

export function SourceLink({ s }: { s: Source }) {
  return (
    <li>
      <a href={s.url} target="_blank" rel="noreferrer">
        {s.label}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>{' '}
      <span className="ag-checked">read {readDate(s.checked)}</span>
    </li>
  )
}
