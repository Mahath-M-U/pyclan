import type { ProcessResult as LnResult } from '../../infor/engine'
import { MAPPING } from '../../infor/model'
import type { Trace, TraceStep } from '../../lib/trace'
import type { AnyRun } from '../../process/ProcessRun'
import type { Outcome, StepStatus } from '../../process/types'
import type { ProcessResult as SapResult } from '../../sap/engine'
import type { InspectGroup, InspectRow } from './types'

/**
 * What an ERP holds after some steps of a run: the documents it saved, what
 * reached accounting, how much stock moved, and where things stand. All of it
 * is read from the run and its messages; nothing is made up here.
 */

const OUTCOME: Record<Outcome, [string, InspectRow['tone']]> = { complete: ['Complete', 'good'], open: ['Still open', undefined], blocked: ['Blocked', 'bad'], stopped: ['Stopped', 'bad'] }
const STEP: Record<StepStatus, string> = { done: 'done', info: 'noted', blocked: 'blocked', stopped: 'stopped', skipped: 'not done' }

const cents = (n: number) => Math.round(n * 100) / 100
const signed = (n: number, unit: string) => `${n > 0 ? '+' : ''}${n} ${unit}`

/** The lines of one kind of message in a step. */
const linesOf = (s: TraceStep, tag: string) => s.wires.filter((w) => w.tag === tag).flatMap((w) => w.lines)
const partOf = (s: TraceStep) => s.facts.find(([k]) => k === 'Works in')?.[1]

const isSap = (r: SapResult | LnResult): r is SapResult => 'journal' in r

/** A change line such as "Purchase invoice:  PIN 00000321" names a document. */
const NUMBERED = /^([A-Z][A-Za-z ]+?):\s+([A-Z]{3} ?\d{5,8})(?:, (.*))?$/
const LABELLED = /^([^:]+):\s+(.*)$/

function documentsOf(r: SapResult | LnResult, trace: Trace, at: number): InspectRow[] {
  if (isSap(r)) return r.steps.slice(0, at + 1).flatMap((s): InspectRow[] => (s.made ? [{ key: s.made.type, value: s.made.number, code: true, note: s.made.note }] : []))
  const seen = new Set<string>()
  return trace.steps.slice(0, at + 1).flatMap((s) =>
    linesOf(s, 'Change').flatMap((line): InspectRow[] => {
      const m = line.match(NUMBERED)
      if (!m || seen.has(m[2])) return []
      seen.add(m[2])
      return [{ key: m[1], value: m[2], code: true, note: m[3] ?? s.title }]
    }),
  )
}

function postingsOf(r: SapResult | LnResult, at: number): InspectRow[] {
  if (!isSap(r)) {
    const sent = r.steps.slice(0, at + 1).flatMap((s): InspectRow[] => (s.finance ? [{ key: s.finance.step, value: 'Sent to Financials', note: s.finance.what.replace(MAPPING, '').trim() || undefined }] : []))
    return sent.length ? [{ key: 'Ledger accounts', value: 'Set by your company', tone: 'main', note: 'The integration mapping scheme decides them, so none are shown.' }, ...sent] : []
  }
  const entries = r.steps.slice(0, at + 1).flatMap((s) => (s.posted ? [s.posted] : []))
  const lines = entries.flatMap((e) => e.lines.map((l) => ({ ...l, step: e.step })))
  if (!lines.length) return []
  const debit = cents(lines.reduce((n, l) => n + l.debit, 0))
  const credit = cents(lines.reduce((n, l) => n + l.credit, 0))
  return [
    { key: 'Debit and credit', value: `${debit} = ${credit}`, tone: debit === credit ? 'good' : 'bad', note: debit === credit ? 'Every entry so far balances.' : 'These do not balance.' },
    ...lines.map((l): InspectRow => ({ key: l.account, value: l.debit ? `Debit ${l.debit}` : `Credit ${l.credit}`, note: l.step })),
  ]
}

type Bucket = 'Free to use' | 'In quality inspection' | 'Blocked'

/** Stock as the change since the run began: the simulators do not say what was there before. */
function stockOf(r: SapResult | LnResult, trace: Trace, at: number): InspectRow[] {
  const held = new Map<Bucket, number>()
  const moves: InspectRow[] = []
  const add = (bucket: Bucket, n: number) => held.set(bucket, (held.get(bucket) ?? 0) + n)
  const unit = isSap(r) ? 'units' : 'pcs'

  if (isSap(r)) {
    // Goods that will be inspected arrive in stock that nobody can use yet.
    const inspected = r.steps.some((s) => s.io?.change?.some((c) => c.startsWith('Inspection stock')))
    for (const s of r.steps.slice(0, at + 1)) {
      const made = s.made
      const stock = s.posted?.lines.find((l) => l.account === 'Inventory')
      const n = Number(made?.note.match(/(\d+) units/)?.[1])
      if (made && stock && n && /^(Material document|Returns delivery|Return delivery)$/.test(made.type)) {
        const change = stock.debit ? n : -n
        const bucket: Bucket = made.type === 'Return delivery' && (held.get('Blocked') ?? 0) > 0 ? 'Blocked' : inspected && made.note.startsWith('Goods receipt') && !held.has('In quality inspection') ? 'In quality inspection' : 'Free to use'
        add(bucket, change)
        moves.push({ key: `${made.type} ${made.number}`, value: signed(change, unit), note: made.note })
      }
      for (const line of s.io?.change ?? []) {
        const m = line.match(/^Inspection stock → free stock: (\d+)(?:, blocked stock: (\d+))?/)
        if (!m) continue
        const [free, blocked] = [Number(m[1]), Number(m[2] ?? 0)]
        add('In quality inspection', -(free + blocked))
        add('Free to use', free)
        if (blocked) add('Blocked', blocked)
        moves.push({ key: s.title, value: blocked ? `${free} released, ${blocked} blocked` : `${free} released` })
      }
    }
  } else {
    trace.steps.slice(0, at + 1).forEach((s, i) => {
      const move = (bucket: Bucket, n: number) => {
        add(bucket, n)
        moves.push({ key: s.title, value: signed(n, unit) })
      }
      for (const line of linesOf(s, 'Change')) {
        const m = line.match(/^Stock \S+:\s+(\d+) pcs (more|less)/)
        if (m) move('Free to use', m[2] === 'more' ? Number(m[1]) : -Number(m[1]))
        const left = line.match(/^Rejected stock:\s+(\d+) pcs/)
        if (left) {
          const n = Number(left[1]) - (held.get('Blocked') ?? 0)
          if (n) move('Blocked', n)
        }
      }
      const rejected = Number(linesOf(s, 'Input').join('\n').match(/^Rejected:\s+(\d+) pcs/m)?.[1] ?? 0)
      if (rejected) {
        add('Free to use', -rejected)
        move('Blocked', rejected)
      }
      // The return order says how many come back; its own lines name no stock.
      if (r.steps[i]?.finance?.step === 'Receipt of the returned goods') {
        const back = Number(linesOf(s, 'Input').join('\n').match(/Quantity:\s+−(\d+) pcs/)?.[1] ?? 0)
        if (back) move('Free to use', back)
      }
    })
  }

  return [...[...held].map(([bucket, n]): InspectRow => ({ key: `TG11, ${bucket.toLowerCase()}`, value: signed(n, unit), tone: 'main', note: 'Change since this run began' })), ...moves]
}

/** Open amounts that a person in accounting would look at, from the journal so far. */
function openOf(r: SapResult, at: number): InspectRow[] {
  const WATCH = [
    ['Receivables (customer)', 'Customer owes us', 1],
    ['Payables (supplier)', 'We owe the supplier', -1],
    ['GR/IR clearing', 'GR/IR clearing', 1],
    ['Bank', 'Bank, change', 1],
  ] as const
  const lines = r.steps.slice(0, at + 1).flatMap((s) => s.posted?.lines ?? [])
  return WATCH.flatMap(([account, key, sign]): InspectRow[] => {
    const own = lines.filter((l) => l.account === account)
    if (!own.length) return []
    const n = cents(own.reduce((sum, l) => sum + l.debit - l.credit, 0) * sign)
    const clears = account === 'GR/IR clearing'
    return [{ key, value: clears ? (n === 0 ? '0, cleared' : `${Math.abs(n)} open`) : String(n), tone: clears && n === 0 ? 'good' : undefined }]
  })
}

function statusOf(r: SapResult | LnResult, trace: Trace, at: number): InspectRow[] {
  const all = r.steps.length
  const [label, tone] = OUTCOME[r.outcome]
  const over = at >= all - 1
  const rows: InspectRow[] = [{ key: 'Run', value: over ? label : at < 0 ? 'Starting' : `Step ${at + 1} of ${all}, ${STEP[r.steps[at].status]}`, tone: over ? tone : undefined, note: over ? r.summary : undefined }]
  if (isSap(r)) rows.push(...openOf(r, at))
  // What each part answered last, and the fields a step changed. A later value replaces an earlier one.
  const said = new Map<string, InspectRow>()
  for (const s of trace.steps.slice(0, at + 1)) {
    const part = partOf(s)
    if (part && s.code) said.set(part, { key: part, value: s.code, tone: s.tone === 'bad' ? 'bad' : undefined, note: s.title })
    for (const line of linesOf(s, 'Change')) {
      const m = line.match(LABELLED)
      if (!m || NUMBERED.test(line) || /^(Stock|Rejected stock)/.test(line)) continue
      said.set(m[1], { key: m[1], value: m[2], note: s.title })
    }
  }
  return [...rows, ...said.values()]
}

/** The groups after step `at` of the run; -1 is before the first step. */
export function erpInspect(run: AnyRun, trace: Trace, at: number): InspectGroup[] {
  // A bench runs one of the two kits, and each makes its own kind of result.
  const result = run as SapResult | LnResult
  const last = Math.min(at, result.steps.length - 1)
  const sap = isSap(result)
  // Some runs, such as a period close in LN, number nothing at all. Say so, and do not leave the reader waiting.
  const numbers = documentsOf(result, trace, result.steps.length - 1).length > 0
  return [
    { id: 'documents', title: 'Documents', empty: numbers ? 'No document has been saved yet.' : 'No step in this run gets a document number. Status shows what changes.', rows: documentsOf(result, trace, last) },
    { id: 'postings', title: sap ? 'Postings' : 'Financials', empty: sap ? 'Nothing has posted to accounting. Orders and approvals post nothing.' : 'Nothing has been sent to Financials.', rows: postingsOf(result, last) },
    { id: 'stock', title: 'Stock', empty: 'No goods have moved.', rows: stockOf(result, trace, last) },
    { id: 'status', title: 'Status', empty: 'Nothing has a status yet.', rows: statusOf(result, trace, last) },
  ]
}
