import type { Values } from '../process/types'
import type { ProcessKit } from '../process/ProcessRun'
import { Accounts, Documents, Journal } from './Books'
import { SAP_PROCESSES, runSap } from './engine'
import type { ProcessResult } from './engine'
import { sapTrace } from './trace'

export const SAP_KIT: ProcessKit<ProcessResult> = {
  processes: SAP_PROCESSES,
  runs: {
    o2c: (s: Values) => runSap('o2c', s),
    p2p: (s: Values) => runSap('p2p', s),
    s2p: (s: Values) => runSap('s2p', s),
    r2r: (s: Values) => runSap('r2r', s),
    plan: (s: Values) => runSap('plan', s),
  },
  trace: sapTrace,
  panels: [
    { id: 'documents', label: 'Document flow', show: (r, open) => <Documents r={r} open={open} /> },
    { id: 'journal', label: 'Journal entries', show: (r) => <Journal r={r} /> },
    { id: 'balances', label: 'Balances', show: (r) => <Accounts r={r} /> },
  ],
}
