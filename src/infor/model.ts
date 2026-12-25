import type { Outcome, RunStep, StepIO } from '../process/types'

/** What every Infor LN run is made of. Accounts are left out: each company's mapping scheme decides them. */

export type ProcessId = 'o2c' | 'p2p' | 's2p' | 'r2r' | 'plan'

/** Something that reaches Financials. */
export interface Integration {
  step: string
  what: string
}

export interface ProcessStep extends RunStep {
  /** The LN session, as named in Infor's documentation. */
  session?: string
  /** The step as messages. The steps of the plain order procedures are worded in trace.ts. */
  io?: StepIO
  finance?: Integration
}

export interface ProcessResult {
  process: ProcessId
  steps: ProcessStep[]
  /** What reaches Financials, and from which step. */
  integrations: Integration[]
  outcome: Outcome
  summary: string
  facts: {
    approved: boolean
    shipped: boolean
    invoicePosted: boolean
    invoiceApproved: boolean
    selectedForPayment: boolean
    paid: boolean
    history: boolean
    blockedAt: string | null
  }
}

export const MAPPING = 'Which ledger accounts and dimensions it posts to is decided by your company’s integration mapping scheme, so this page does not show accounts.'

export const SO = 'SAL000123'
export const PO = 'PUR000456'
export const INV = 'SLI 00000789'
export const PINV = 'PIN 00000321'

/** Writes down a run, step by step. */
export function openRun(process: ProcessId) {
  const steps: ProcessStep[] = []
  const facts: ProcessResult['facts'] = { approved: false, shipped: false, invoicePosted: false, invoiceApproved: false, selectedForPayment: false, paid: false, history: false, blockedAt: null }
  return {
    facts,
    step: (s: ProcessStep) => void steps.push(s),
    stop: (outcome: Outcome, summary: string): ProcessResult => ({ process, steps, integrations: steps.flatMap((s) => (s.finance ? [s.finance] : [])), outcome, summary, facts }),
  }
}

/** A step in the few words its messages need. */
export const io = (module: string, input: string[], code: string, more: Partial<Omit<StepIO, 'module' | 'input' | 'code'>> = {}): StepIO => ({ module, input, code, ...more })

export const NOTHING: [string, string] = ['Financials', 'Nothing is sent']
