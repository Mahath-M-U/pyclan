import type { DocLink } from '../explorer/types'
import type { Outcome, RunStep, StepIO } from '../process/types'

/** What every SAP process run is made of, and the book it is written in. */

export type ProcessId = 'o2c' | 'p2p' | 's2p' | 'r2r' | 'plan'

export type Account =
  | 'Receivables (customer)'
  | 'Customer down payments'
  | 'Unassigned receipts'
  | 'Sales revenue'
  | 'Cost of goods sold'
  | 'Cash discount granted'
  | 'Bad debt expense'
  | 'Scrap loss'
  | 'Inventory'
  | 'Raw materials'
  | 'Finished goods'
  | 'Work in process'
  | 'Material consumption'
  | 'Hours charged to the order'
  | 'Hours of the work centre'
  | 'Factory output'
  | 'Change in work in process'
  | 'Production variance'
  | 'GR/IR clearing'
  | 'Payables (supplier)'
  | 'Supplier down payments'
  | 'Cash discount taken'
  | 'Price differences'
  | 'Payment differences'
  | 'Cost centre expense'
  | 'Bank'
  | 'Bank clearing'
  | 'Operating expenses'
  | 'Office equipment'
  | 'Accrued liabilities'
  | 'Goods not yet invoiced'
  | 'Depreciation expense'
  | 'Accumulated depreciation'
  | 'Unrealised currency result'
  | 'Payables valuation'
  | 'Intercompany receivables'
  | 'Intercompany revenue'
  | 'Group: payables eliminated'
  | 'Group: receivables eliminated'
  | 'Group: revenue eliminated'
  | 'Group: costs eliminated'

/** The order accounts are listed in. */
export const ACCOUNT_ORDER: Account[] = [
  'Bank',
  'Bank clearing',
  'Unassigned receipts',
  'Receivables (customer)',
  'Customer down payments',
  'Intercompany receivables',
  'Supplier down payments',
  'Inventory',
  'Raw materials',
  'Work in process',
  'Finished goods',
  'Office equipment',
  'Accumulated depreciation',
  'GR/IR clearing',
  'Goods not yet invoiced',
  'Payables (supplier)',
  'Payables valuation',
  'Accrued liabilities',
  'Sales revenue',
  'Intercompany revenue',
  'Cost of goods sold',
  'Material consumption',
  'Hours charged to the order',
  'Hours of the work centre',
  'Factory output',
  'Change in work in process',
  'Production variance',
  'Cost centre expense',
  'Operating expenses',
  'Depreciation expense',
  'Price differences',
  'Payment differences',
  'Cash discount granted',
  'Cash discount taken',
  'Bad debt expense',
  'Scrap loss',
  'Unrealised currency result',
  'Group: payables eliminated',
  'Group: receivables eliminated',
  'Group: revenue eliminated',
  'Group: costs eliminated',
]

export interface Line {
  account: Account
  debit: number
  credit: number
}

export interface JournalEntry {
  step: string
  lines: Line[]
}

export interface BusinessDocument {
  type: string
  number: string
  note: string
}

export interface ProcessStep extends RunStep {
  /** The classic SAP GUI transaction, where one is commonly used. */
  transaction?: string
  /** A named SAP Fiori app, only where SAP names it. */
  app?: string
  /** The step as messages. The steps of the plain order and purchase are worded in trace.ts. */
  io?: StepIO
  /** What this step created and posted. */
  made?: BusinessDocument
  posted?: JournalEntry
}

export interface ProcessResult {
  process: ProcessId
  steps: ProcessStep[]
  documents: BusinessDocument[]
  journal: JournalEntry[]
  /** Account balances, debit positive. */
  balances: Partial<Record<Account, number>>
  outcome: Outcome
  summary: string
  /** Facts the challenges check. */
  facts: {
    deliveredQty: number
    billedAmount: number
    paid: boolean
    blockReasons: string[]
    released: boolean
    creditCase: boolean
    openQty: number
  }
}

export function balancesOf(journal: JournalEntry[]): Partial<Record<Account, number>> {
  const b: Partial<Record<Account, number>> = {}
  for (const e of journal) for (const l of e.lines) b[l.account] = (b[l.account] ?? 0) + l.debit - l.credit
  return b
}

type Posting = [account: Account, debit: number, credit: number]

interface NewStep extends Omit<ProcessStep, 'made' | 'posted'> {
  /** A document this step saves: its type, number and content. */
  makes?: [type: string, number: string, note: string]
  /** A journal entry this step posts: its name, then its lines. */
  posts?: [step: string, ...lines: Posting[]]
}

/** Writes down a run: each step with the document it saves and the entry it posts. */
export function openBook(process: ProcessId) {
  const steps: ProcessStep[] = []
  const documents: BusinessDocument[] = []
  const journal: JournalEntry[] = []
  return {
    step({ makes, posts, ...s }: NewStep) {
      let made: BusinessDocument | undefined
      let posted: JournalEntry | undefined
      if (makes) documents.push((made = { type: makes[0], number: makes[1], note: makes[2] }))
      if (posts) {
        const [step, ...lines] = posts
        posted = { step, lines: lines.filter(([, d, c]) => d !== 0 || c !== 0).map(([account, debit, credit]) => ({ account, debit, credit })) }
        if (posted.lines.length) journal.push(posted)
      }
      steps.push({ ...s, made, posted })
    },
    balance: (a: Account) => balancesOf(journal)[a] ?? 0,
    close(outcome: Outcome, summary: string, facts: Partial<ProcessResult['facts']> = {}): ProcessResult {
      return {
        process,
        steps,
        documents,
        journal,
        balances: balancesOf(journal),
        outcome,
        summary,
        facts: { deliveredQty: 0, billedAmount: 0, paid: false, blockReasons: [], released: false, creditCase: false, openQty: 0, ...facts },
      }
    },
  }
}

export type Book = ReturnType<typeof openBook>

/** A step in the few words its messages need. */
export const io = (module: string, input: string[], code: string, more: Partial<Omit<StepIO, 'module' | 'input' | 'code'>> = {}): StepIO => ({ module, input, code, ...more })

export const NO_POSTING: [string, string] = ['Accounting', 'Nothing is posted']
export type { DocLink }
