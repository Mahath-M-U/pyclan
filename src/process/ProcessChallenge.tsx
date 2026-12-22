import { CheckCircle2, Circle, RotateCcw, XCircle } from 'lucide-react'
import { useId, useState } from 'react'
import type { DocLink } from '../explorer/types'
import { ProcessForm } from './ProcessForm'
import { ProcessRun } from './ProcessRun'
import type { AnyRun, ProcessKit } from './ProcessRun'
import type { RunProcess } from './ProcessMap'
import type { Values } from './types'

interface Challenge<R> {
  group: string
  level: string
  title: string
  brief: string
  process: string
  start: Values
  editable: string[]
  checks: { label: string; hint: string; test: (result: R) => boolean }[]
  learn: DocLink[]
}

interface ProcessChallengeProps<R extends AnyRun> {
  kit: ProcessKit<R>
  challenge: Challenge<R>
  solved: boolean
  onSolved: () => void
}

/** A business case with its decisions and objectives beside the live process. */
export function ProcessChallenge<R extends AnyRun>({ kit, challenge: ch, solved, onSolved }: ProcessChallengeProps<R>) {
  const titleId = useId()
  const [settings, setSettings] = useState<Values>(ch.start)
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const p = kit.processes.find((x) => x.id === ch.process)!
  const run = kit.runs[p.id]
  const passed = checked?.filter(Boolean).length ?? 0
  const change = (values: Values) => {
    setSettings(values)
    setChecked(null)
  }
  const check = () => {
    const result = run(settings)
    const checks = ch.checks.map((c) => c.test(result))
    setChecked(checks)
    if (checks.every(Boolean)) onSolved()
  }

  return (
    <section className="pr-challenge" aria-labelledby={titleId}>
      <header className="pr-challenge-head">
        <p className="sim-inspect-cat">{ch.group} · {ch.level}{solved && ' · Solved'}</p>
        <h2 id={titleId}>{ch.title}</h2>
        <p className="pr-challenge-brief">{ch.brief}</p>
      </header>
      <div className="pr-challenge-layout">
        <aside className="pr-challenge-side" aria-label="Challenge controls">
          <div className="pr-challenge-goals">
            <h3>Objectives <span className="sim-count">{passed}/{ch.checks.length}</span></h3>
            <ol className="gcp-ch-checks">
              {ch.checks.map((c, i) => {
                const state = checked ? (checked[i] ? 'pass' : 'fail') : 'todo'
                const Mark = state === 'pass' ? CheckCircle2 : state === 'fail' ? XCircle : Circle
                return (
                  <li key={c.label} className={`is-${state}`}>
                    <Mark className="gcp-ch-mark" size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>
                      {c.label}
                      <span className="visually-hidden">{state === 'pass' ? ' (passed)' : state === 'fail' ? ' (not yet passed)' : ''}</span>
                      {state === 'fail' && <span className="gcp-ch-hint">Hint: {c.hint}</span>}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
          <ProcessForm p={p} run={run as RunProcess} values={settings} editable={ch.editable} onChange={change} />
          <div className="gcp-ch-actions">
            <button type="button" className="button button-accent" onClick={check}>Check</button>
            <button type="button" className="button button-outline" onClick={() => change(ch.start)}>
              <RotateCcw size={14} aria-hidden="true" /> Start over
            </button>
          </div>
          <div aria-live="polite">
            {checked && (passed === checked.length ? <p className="gcp-ch-result is-pass">Solved. Every check passes.</p> : <p className="gcp-ch-result is-fail">{passed} of {checked.length} checks pass. Review the process run to see where it stops.</p>)}
          </div>
          {ch.learn.length > 0 && (
            <div className="pr-challenge-links">
              <h3>Read more</h3>
              {ch.learn.map((d) => <a key={d.url} className="sim-doc" href={d.url} target="_blank" rel="noreferrer">{d.label}<span className="visually-hidden"> (opens in a new tab)</span></a>)}
            </div>
          )}
        </aside>
        <ProcessRun kit={kit} p={p} values={settings} />
      </div>
    </section>
  )
}
