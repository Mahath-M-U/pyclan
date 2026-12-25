import type { Values } from '../process/types'
import type { ProcessKit } from '../process/ProcessRun'
import { LN_PROCESSES, runLn } from './engine'
import type { ProcessResult } from './engine'
import { Finance } from './Finance'
import { inforTrace } from './trace'

export const LN_KIT: ProcessKit<ProcessResult> = {
  processes: LN_PROCESSES,
  runs: {
    o2c: (s: Values) => runLn('o2c', s),
    p2p: (s: Values) => runLn('p2p', s),
    s2p: (s: Values) => runLn('s2p', s),
    r2r: (s: Values) => runLn('r2r', s),
    plan: (s: Values) => runLn('plan', s),
  },
  trace: inforTrace,
  panels: [{ id: 'finance', label: 'What reaches Financials', show: (r, open) => <Finance r={r} open={open} /> }],
}
