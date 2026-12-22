import { useId, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ActiveMark } from '../motion/Motion'
import { ProcessForm } from './ProcessForm'
import { ProcessRun } from './ProcessRun'
import type { AnyRun, ProcessKit } from './ProcessRun'
import { ProcessMap } from './ProcessMap'
import type { RunProcess } from './ProcessMap'
import { caseOf, settingsOf } from './types'
import type { EdgeCase, ProcessDef, Values } from './types'

/** The usual way through a process as a row of icons. */
export function ProcessStrip({ p }: { p: ProcessDef }) {
  const main = p.map.nodes.filter((n) => n.main).sort((a, b) => a.col - b.col || a.lane - b.lane)
  // Six fit a card; the first and the last always show.
  const some = main.length <= 6 ? main : Array.from({ length: 6 }, (_, i) => main[Math.round((i * (main.length - 1)) / 5)])
  return (
    <span className="ps" aria-hidden="true">
      {some.map(({ id, icon: Icon }) => (
        <i key={id}>
          <Icon size={15} strokeWidth={1.8} />
        </i>
      ))}
    </span>
  )
}

interface CaseListProps {
  p: ProcessDef
  /** The case that is running. */
  current?: string
  /** Also offers the run without any exception. */
  usual?: { on: boolean; onPick: () => void }
  onPick: (c: EdgeCase) => void
}

/** The edge cases of a process, by the part of it where they happen. */
export function CaseList({ p, current, usual, onPick }: CaseListProps) {
  return (
    <div className="pc">
      {usual && (
        <button type="button" className="pc-item" aria-pressed={usual.on} onClick={usual.onPick}>
          <strong>The usual way</strong>
          <span>Nothing goes wrong.</span>
        </button>
      )}
      {[...new Set(p.cases.map((c) => c.group))].map((g) => {
        const cases = p.cases.filter((c) => c.group === g)
        return (
          <section key={g} aria-label={g}>
            <h4>
              {g} <span>{cases.length}</span>
            </h4>
            {cases.map((c) => (
              <button key={c.id} type="button" className="pc-item" aria-pressed={current === undefined ? undefined : current === c.id} onClick={() => onPick(c)}>
                <strong>{c.title}</strong>
                <span>{c.what}</span>
              </button>
            ))}
          </section>
        )
      })}
    </div>
  )
}

export interface ProcessStart {
  process: string
  settings: Values
}

interface ProcessSimulatorProps<R extends AnyRun> {
  kit: ProcessKit<R>
  start?: ProcessStart
  note: string
}

export function ProcessSimulator<R extends AnyRun>({ kit, start, note }: ProcessSimulatorProps<R>) {
  const [id, setId] = useState(start?.process ?? kit.processes[0].id)
  const [all, setAll] = useState<Record<string, Values>>(start ? { [start.process]: start.settings } : {})
  const [side, setSide] = useState<'settings' | 'cases'>('settings')
  const group = useId()
  const p = kit.processes.find((x) => x.id === id)!
  const values = all[id] ?? p.usual
  const set = (s: Values) => setAll({ ...all, [id]: s })
  const usual = p.fields.every((f) => values[f.key] === p.usual[f.key])
  const current = caseOf(p, values)
  return (
    <>
      <div className="pp" role="group" aria-label="Process">
        {kit.processes.map((x) => (
          <button key={x.id} type="button" className="pp-item" aria-pressed={x.id === id} onClick={() => setId(x.id)}>
            <ProcessStrip p={x} />
            <strong>{x.name}</strong>
            <span>{x.summary}</span>
            <small>{x.cases.length} edge cases</small>
          </button>
        ))}
      </div>
      <div className="sap-sim">
        <div className="sap-sim-controls pr-side">
          <div className="sim-tabs" role="tablist" aria-label="Choose what happens">
            {([['settings', 'Business scenario'], ['cases', 'Try an edge case']] as const).map(([t, label]) => (
              <button key={t} type="button" role="tab" aria-selected={side === t} className="sim-tab" onClick={() => setSide(t)}>
                {label}
                <ActiveMark on={side === t} group={group} className="tab-mark" />
              </button>
            ))}
          </div>
          {side === 'cases' ? (
            <CaseList key={id} p={p} current={current?.id ?? ''} usual={{ on: usual, onPick: () => set(p.usual) }} onPick={(c) => set(settingsOf(p, c))} />
          ) : (
            <>
              <ProcessForm p={p} run={kit.runs[id] as RunProcess} values={values} onChange={set} />
              <button type="button" className="button button-outline" disabled={usual} onClick={() => set(p.usual)}>
                Back to the usual way
              </button>
              <p className="sim-note">{note}</p>
            </>
          )}
        </div>
        <ProcessRun key={id} kit={kit} p={p} values={values} onCase={(c) => set(settingsOf(p, c))} />
      </div>
    </>
  )
}

interface ProcessGuideProps<R extends AnyRun> {
  kit: ProcessKit<R>
  id: string
  onRun: (s: ProcessStart) => void
}

/** For the Learn page: the picture of a process and its edge cases, each of which can be run. */
export function ProcessGuide<R extends AnyRun>({ kit, id, onRun }: ProcessGuideProps<R>) {
  const p = kit.processes.find((x) => x.id === id)!
  const run = kit.runs[id]
  return (
    <>
      <ProcessMap key={id} p={p} run={run as RunProcess} steps={run(p.usual).steps} />
      <button type="button" className="button button-accent" onClick={() => onRun({ process: id, settings: p.usual })}>
        Run it in the simulator <ArrowRight size={15} aria-hidden="true" />
      </button>
      <h3 className="sap-h3">What can go differently</h3>
      <p className="sim-note">{p.cases.length} edge cases. Choose one to run it.</p>
      <CaseList p={p} onPick={(c) => onRun({ process: id, settings: settingsOf(p, c) })} />
    </>
  )
}

/** For a starter design: its run, drawn on the process. */
export function ProcessPicture<R extends AnyRun>({ kit, start }: { kit: ProcessKit<R>; start: ProcessStart }) {
  const p = kit.processes.find((x) => x.id === start.process)!
  const run = kit.runs[start.process]
  return <ProcessMap key={start.process} p={p} run={run as RunProcess} steps={run(start.settings).steps} />
}
