import { Ban, Check, Clock, Square } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Messages, StepTrace, TraceControls } from '../components/StepTrace'
import type { Trace } from '../lib/trace'
import { useTracePlayer } from '../lib/useTracePlayer'
import { ActiveMark, TabPanel } from '../motion/Motion'
import { ProcessMap } from './ProcessMap'
import type { RunProcess } from './ProcessMap'
import { choicesOf } from './types'
import type { EdgeCase, Outcome, ProcessDef, RunStep, Values } from './types'

/** What the simulator needs to know about a system: its processes, how to run them, and what else to show. */
export interface Panel<R> {
  id: string
  label: string
  show: (r: R, open: (step: number) => void) => ReactNode
}

export interface AnyRun {
  steps: RunStep[]
  outcome: Outcome
  summary: string
}

export interface ProcessKit<R extends AnyRun> {
  processes: ProcessDef[]
  /** One function per process, always the same one, so pictures are only laid out once. */
  runs: Record<string, (s: Values) => R>
  trace: (r: R, choices: string[]) => Trace
  panels: Panel<R>[]
}

const OUTCOME: Record<Outcome, { label: string; icon: LucideIcon }> = {
  complete: { label: 'Complete', icon: Check },
  open: { label: 'Still open', icon: Clock },
  blocked: { label: 'Blocked', icon: Ban },
  stopped: { label: 'Stopped', icon: Square },
}

interface ProcessRunProps<R extends AnyRun> {
  kit: ProcessKit<R>
  p: ProcessDef
  values: Values
  onCase?: (c: EdgeCase) => void
}

/** One run: how it ended, the picture, and every step, message and document behind it. */
export function ProcessRun<R extends AnyRun>({ kit, p, values, onCase }: ProcessRunProps<R>) {
  const [panel, setPanel] = useState('process')
  const group = useId()
  const run = kit.runs[p.id]
  const result = run(values)
  const { label, icon: Mark } = OUTCOME[result.outcome]
  const trace = kit.trace(result, choicesOf(p, values))
  const player = useTracePlayer(p.id + JSON.stringify(values), trace.steps.length)
  const open = (i: number | null) => {
    player.open(i)
    setPanel('steps')
  }
  const tabs = [{ id: 'process', label: 'Process' }, { id: 'steps', label: 'Step by step' }, { id: 'messages', label: 'All messages' }, ...kit.panels]
  const extra = kit.panels.find((x) => x.id === panel)
  return (
    <section className="sim-results pr" aria-label="Process run">
      <div className={`pr-summary is-${result.outcome}`} aria-live="polite">
        <span className="pr-outcome">
          <Mark size={14} strokeWidth={2.4} aria-hidden="true" />
          {label}
        </span>
        <p>{result.summary}</p>
      </div>
      <TraceControls player={player} count={trace.steps.length} label="Play the process" />
      <div className="sim-tabs" role="tablist" aria-label="Run details">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} className="sim-tab" onClick={() => setPanel(t.id)}>
            {t.label}
            <ActiveMark on={panel === t.id} group={group} className="tab-mark" />
          </button>
        ))}
      </div>
      <TabPanel id={panel} order={tabs.map((t) => t.id)}>
        {panel === 'process' && <ProcessMap key={p.id} p={p} run={run as RunProcess} steps={result.steps} at={player.at} onStep={player.open} onCase={onCase} />}
        {panel === 'steps' && <StepTrace trace={trace} at={player.at} onAt={player.open} />}
        {panel === 'messages' && <Messages trace={trace} player={player} onOpen={() => setPanel('steps')} />}
        {extra?.show(result, open)}
      </TabPanel>
    </section>
  )
}
