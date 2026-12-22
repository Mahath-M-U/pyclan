import { Landmark } from 'lucide-react'
import type { ProcessResult } from './engine'

/** What reaches the ledger, in order. Each card opens the step that sent it. */
export function Finance({ r, open }: { r: ProcessResult; open: (i: number) => void }) {
  const sent = r.steps.flatMap((s, i) => (s.finance ? [{ ...s.finance, i }] : []))
  if (!sent.length) return <p className="sim-note">Nothing has reached Financials. Orders, contracts and approvals post nothing.</p>
  return (
    <>
      <p className="sim-note">Accounts are left out, because each company’s own mapping scheme decides them. Choose one to open the step that sent it.</p>
      <ol className="pd">
        {sent.map((x) => (
          <li key={x.i}>
            <button type="button" className="pd-card" onClick={() => open(x.i)}>
              <Landmark size={20} strokeWidth={1.7} aria-hidden="true" />
              <strong>{x.step}</strong>
              <span>{x.what}</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  )
}
