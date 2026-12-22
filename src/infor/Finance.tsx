import { ArrowRight, Landmark } from 'lucide-react'
import { useState } from 'react'
import type { ProcessResult } from './engine'

/** What reaches the ledger, in order, with a link to the step that sent it. */
export function Finance({ r, open }: { r: ProcessResult; open: (i: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  const sent = r.steps.flatMap((s, i) => (s.finance ? [{ ...s.finance, i, role: s.role, title: s.title }] : []))
  const current = sent.find((x) => x.i === selected) ?? sent[0]

  return (
    <div className="finance-panel">
      <header className="finance-head">
        <h3><Landmark size={18} strokeWidth={1.7} aria-hidden="true" /> Financials <span className="sim-count">{sent.length}</span></h3>
        <p className="sim-note">Ledger accounts depend on each company’s integration mapping scheme.</p>
      </header>
      {current ? (
        <div className="finance-layout">
          <ol className="finance-events" aria-label="Financials events">
            {sent.map((x) => (
              <li key={x.i}>
                <button type="button" className="pc-item finance-event" aria-pressed={x.i === current.i} onClick={() => setSelected(x.i)}>
                  <span>Step {x.i + 1} · {x.role}</span>
                  <strong>{x.step}</strong>
                </button>
              </li>
            ))}
          </ol>
          <article className="finance-detail" aria-live="polite">
            <p className="sim-inspect-cat">Step {current.i + 1} · {current.role}</p>
            <h3>{current.step}</h3>
            <p>{current.what}</p>
            <div className="finance-origin">
              <span>Process step</span>
              <strong>{current.title}</strong>
              <button type="button" className="button button-outline" onClick={() => open(current.i)}>
                View step <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      ) : (
        <div className="finance-empty">
          <Landmark size={24} strokeWidth={1.6} aria-hidden="true" />
          <strong>Nothing has reached Financials</strong>
          <p className="sim-note">Orders, contracts and approvals post nothing.</p>
        </div>
      )}
    </div>
  )
}
