import type { CheckResult } from './evaluate'
import type { Challenge } from './platform'

/** What a challenge asks for, with its checks and how the last try went. */
export function ChallengeBrief({ ch, result, onCheck, onReset }: { ch: Challenge; result?: CheckResult; onCheck: () => void; onReset: () => void }) {
  return (
    <section className="gcp-ch-brief" aria-labelledby="gcp-ch-title">
      <div className="gcp-ch-text">
        <p className="sim-inspect-cat">
          {ch.group} · {ch.level}
        </p>
        <h2 id="gcp-ch-title">{ch.title}</h2>
        <p>{ch.brief}</p>
        {ch.runs.length > 0 && (
          <p className="sim-note">
            The check runs: {ch.runs.map((r) => r.label + (r.zoneOutage ? ` (${r.zoneOutage} down)` : '')).join('; ')}.
          </p>
        )}
        <p className="sim-note">
          Read more:{' '}
          {ch.learn.map((d, i) => (
            <span key={d.url}>
              {i > 0 && ', '}
              <a href={d.url} target="_blank" rel="noreferrer">
                {d.label}
              </a>
            </span>
          ))}
        </p>
      </div>

      <div className="gcp-ch-side">
        <ol className="gcp-ch-checks">
          {ch.checks.map((c, i) => {
            const state = result ? (result.passed[i] ? 'pass' : 'fail') : 'todo'
            return (
              <li key={c.label} className={`is-${state}`}>
                <span className="gcp-ch-mark" aria-hidden="true">
                  {state === 'pass' ? '✓' : state === 'fail' ? '✕' : '○'}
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
        <div className="gcp-ch-actions">
          <button type="button" className="button button-accent" onClick={onCheck}>
            Check my design
          </button>
          <button type="button" className="button button-outline" onClick={onReset}>
            Start over
          </button>
        </div>
        <div aria-live="polite">
          {result?.error && <p className="gcp-ch-result is-fail">{result.error}</p>}
          {result && !result.error && result.passed.every(Boolean) && <p className="gcp-ch-result is-pass">Solved. Every check passes.</p>}
          {result && !result.error && !result.passed.every(Boolean) && (
            <p className="gcp-ch-result is-fail">
              {result.passed.filter(Boolean).length} of {result.passed.length} checks pass. Run the design below to see where it stops.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
