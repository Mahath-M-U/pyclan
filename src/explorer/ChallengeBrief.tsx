import { Check, Circle, ClipboardCheck, RotateCcw, X } from 'lucide-react'
import { useId } from 'react'
import type { CheckResult } from './evaluate'
import type { Challenge } from './platform'

export interface ChallengeBriefProps {
  ch: Challenge
  result?: CheckResult
  onCheck: () => void
  onReset: () => void
}

/** The instructions and checks in the simulator's Challenge tab. */
export function ChallengeBrief({ ch, result, onCheck, onReset }: ChallengeBriefProps) {
  const id = useId()
  const checked = result?.error ? undefined : result
  const passed = checked?.passed.filter(Boolean).length ?? 0
  const total = ch.checks.length
  return (
    <section className="sim-challenge" aria-labelledby={`${id}-title`}>
      <header className="sim-challenge-heading">
        <p className="sim-inspect-cat">
          {ch.group} · {ch.level}
        </p>
        <h2 id={`${id}-title`}>{ch.title}</h2>
        <p>{ch.brief}</p>
      </header>

      <div className="sim-challenge-checklist">
        <div className="gcp-ch-check-head">
          <h3 id={`${id}-checks`}>Design checks</h3>
          <span>{checked ? `${passed} of ${total} passed` : `${total} checks`}</span>
        </div>
        <ol className="gcp-ch-checks" aria-labelledby={`${id}-checks`}>
          {ch.checks.map((c, i) => {
            const state = checked ? (checked.passed[i] ? 'pass' : 'fail') : 'todo'
            const Icon = state === 'pass' ? Check : state === 'fail' ? X : Circle
            return (
              <li key={c.label} className={`is-${state}`}>
                <span className="gcp-ch-mark" aria-hidden="true">
                  <Icon size={14} />
                </span>
                <span>
                  {c.label}
                  <span className="visually-hidden">{state === 'pass' ? ': passed' : state === 'fail' ? ': not yet' : ''}</span>
                  {state === 'fail' && <span className="gcp-ch-hint">Hint: {c.hint}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {(ch.runs.length > 0 || ch.learn.length > 0) && (
        <details className="sim-challenge-resources">
          <summary>{ch.runs.length && ch.learn.length ? 'Run details and sources' : ch.runs.length ? 'Run details' : 'Sources'}</summary>
          {ch.runs.length > 0 && (
            <p className="sim-note">
              The check runs: {ch.runs.map((r) => r.label + (r.zoneOutage ? ` (${r.zoneOutage} down)` : '')).join('; ')}.
            </p>
          )}
          {ch.learn.length > 0 && (
            <ul>
              {ch.learn.map((d) => (
                <li key={d.url}><a href={d.url} target="_blank" rel="noreferrer">{d.label}</a></li>
              ))}
            </ul>
          )}
        </details>
      )}

      <div className="sim-challenge-footer">
        <div className="gcp-ch-actions">
          <button type="button" className="button button-accent" onClick={onCheck}>
            <ClipboardCheck size={15} aria-hidden="true" />
            Check my design
          </button>
          <button type="button" className="button button-outline" onClick={onReset}>
            <RotateCcw size={15} aria-hidden="true" />
            Start over
          </button>
        </div>
        <div aria-live="polite">
          {result?.error && <p className="gcp-ch-result is-fail">{result.error}</p>}
          {checked && passed === total && <p className="gcp-ch-result is-pass">Solved. Every check passes.</p>}
          {checked && passed < total && (
            <p className="gcp-ch-result is-fail">
              Run the design to see where it stops, or use the hints above.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
