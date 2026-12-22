import { Banknote, FileCheck2, FileSearch, FileText, NotebookPen, PackageCheck, ScrollText, ShoppingCart, Truck, Undo2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ProcessResult } from './engine'
import { ACCOUNT_ORDER } from './model'
import type { BusinessDocument } from './model'

/** What a run leaves behind: its documents, its journal entries, and its accounts. */

const LOOK: [RegExp, LucideIcon][] = [
  [/return|reversal|cancel|credit memo/i, Undo2],
  [/payment|receipt of money|clearing/i, Banknote],
  [/journal|accrual/i, NotebookPen],
  [/requisition|request|quotation/i, FileSearch],
  [/contract/i, ScrollText],
  [/sales order|purchase order/i, ShoppingCart],
  [/material document|entry sheet/i, PackageCheck],
  [/delivery/i, Truck],
  [/billing|invoice|ERS/i, FileCheck2],
]
const iconOf = (d: BusinessDocument) => LOOK.find(([r]) => r.test(d.type))?.[1] ?? FileText

export function Documents({ r, open }: { r: ProcessResult; open: (i: number) => void }) {
  if (!r.documents.length) return <p className="sim-note">No document has been created.</p>
  return (
    <>
      <p className="sim-note">Each document refers to the one before it. Choose one to open the step that created it.</p>
      <ol className="pd">
        {r.documents.map((d, i) => {
          const Icon = iconOf(d)
          return (
            <li key={i}>
              <button type="button" className="pd-card" onClick={() => open(r.steps.findIndex((s) => s.made === d))}>
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                <strong>{d.type}</strong>
                <code>{d.number}</code>
                <span>{d.note}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}

const NOTHING = 'Nothing has posted to accounting. Orders, contracts and approvals post nothing.'

export function Journal({ r }: { r: ProcessResult }) {
  if (!r.journal.length) return <p className="sim-note">{NOTHING}</p>
  return (
    <div className="gcp-table-wrap">
      <table className="gcp-table sap-journal">
        <thead>
          <tr>
            <th scope="col">Step</th>
            <th scope="col">Account</th>
            <th scope="col">Debit</th>
            <th scope="col">Credit</th>
          </tr>
        </thead>
        <tbody>
          {r.journal.flatMap((e, i) =>
            e.lines.map((l, j) => (
              <tr key={`${i}-${j}`} className={j === 0 ? 'sap-entry-start' : undefined}>
                {j === 0 ? <th scope="row" rowSpan={e.lines.length}>{e.step}</th> : null}
                <td>{l.account}</td>
                <td>{l.debit || ''}</td>
                <td>{l.credit || ''}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}

export function Accounts({ r }: { r: ProcessResult }) {
  if (!r.journal.length) return <p className="sim-note">{NOTHING}</p>
  const lines = r.journal.flatMap((e) => e.lines)
  return (
    <>
      <p className="sim-note">Debits are on the left and credits on the right. A clearing account such as GR/IR should end at zero when goods and invoice match.</p>
      <ul className="ta">
        {ACCOUNT_ORDER.filter((a) => r.balances[a] !== undefined).map((a) => {
          const own = lines.filter((l) => l.account === a)
          const v = Math.round((r.balances[a] ?? 0) * 100) / 100
          return (
            <li key={a}>
              <h4>{a}</h4>
              <div className="ta-sides">
                <div>
                  <small>Debit</small>
                  {own.filter((l) => l.debit).map((l, i) => <span key={i}>{l.debit}</span>)}
                </div>
                <div>
                  <small>Credit</small>
                  {own.filter((l) => l.credit).map((l, i) => <span key={i}>{l.credit}</span>)}
                </div>
              </div>
              <p className="ta-end">
                Balance <strong>{v === 0 ? '0, cleared' : v > 0 ? `${v} debit` : `${-v} credit`}</strong>
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}
