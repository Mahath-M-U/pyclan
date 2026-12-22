import { useState } from 'react'
import { ArrowRight, Check, CircleDollarSign, Hammer, Info, ListTree, PencilRuler, X } from 'lucide-react'
import { CodeBlock } from '../components/CodeBlock'
import { RunTabs } from '../components/StepTrace'
import { ToggleGroup } from '../components/ToggleGroup'
import { TabIcon } from '../layout/TabIcon'
import { useTracePlayer } from '../lib/useTracePlayer'
import { DEFAULT_CALL } from './callTrace'
import type { CallSettings, Fault } from './callTrace'
import { CallSteps } from './CallSteps'
import { STYLES } from './data'
import type { StyleId } from './data'
import { DEFAULT_FLOW } from './engine'
import { settled } from './ends'
import { secured } from './fields'
import { planFor } from './plan'
import { openSimulator } from './session'
import { Source } from './shared'
import { GUIDES } from './styleGuides'
import { styleTrace, TROUBLES } from './styleTraces'
import type { TracedStyle } from './styleTraces'

export type GuideView = 'about' | 'steps' | 'design' | 'run' | 'build'

const icon = { size: 15, 'aria-hidden': true } as const
const VIEWS = [
  { id: 'about', label: 'Overview', icon: <Info {...icon} /> },
  { id: 'steps', label: 'Step by step', icon: <ListTree {...icon} /> },
  { id: 'design', label: 'Design it', icon: <PencilRuler {...icon} /> },
  { id: 'run', label: 'Run it', icon: <CircleDollarSign {...icon} /> },
  { id: 'build', label: 'Build it', icon: <Hammer {...icon} /> },
] satisfies { id: GuideView; label: string; icon: React.ReactNode }[]

export const GuideViews = ({ view, onView }: { view: GuideView; onView: (v: GuideView) => void }) => <ToggleGroup label="Part of the guide" options={VIEWS} on={[view]} onToggle={onView} />

/** A pair that shows each style well: from, to. */
const PAIRS: Record<CallSettings['style'], [string, string]> = {
  api: ['aws-functions', 'sap-s4private'],
  events: ['sap-s4private', 'gcp-run'],
  cdc: ['sap-s4private', 'gcp-bigquery'],
  batch: ['infor-ln', 'aws-storage'],
}

function FaultSelect({ children, value, onChange }: { children: React.ReactNode; value: string; onChange: (v: string) => void }) {
  return (
    <label className="con-option sim-fault">
      <span className="con-option-label">What goes wrong</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  )
}

function CallRun({ id }: { id: CallSettings['style'] }) {
  const [fault, setFault] = useState<Fault>('none')
  const p = planFor(...PAIRS[id], { access: 'write' })!
  return (
    <>
      <p className="sim-note">
        The example: {p.from.name} to {p.to.name}, with every layer between them.
      </p>
      <div className="style-run-bar">
        <button type="button" className="button button-outline" onClick={() => openSimulator(settled(secured(DEFAULT_FLOW, { style: id, idempotent: true, deadLetter: true }), p), { title: STYLES.find((x) => x.id === id)!.name, tryThis: 'choose other services, or break a layer.' }, 'call')}>
          <TabIcon id="simulator" />
          Try other services
        </button>
      </div>
      <CallSteps p={p} c={{ ...DEFAULT_CALL, style: id, fault }} onFault={setFault} />
    </>
  )
}

function TracedRun({ id }: { id: TracedStyle }) {
  const [trouble, setTrouble] = useState('none')
  const trace = styleTrace(id, trouble)
  const player = useTracePlayer(id + trouble, trace.steps.length)
  return (
    <>
      <div className="style-run-bar">
        <FaultSelect value={trouble} onChange={setTrouble}>
          {TROUBLES[id].map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </FaultSelect>
      </div>
      <RunTabs trace={trace} player={player} />
    </>
  )
}

function Table({ heads, rows, label, pinned }: { heads: string[]; rows: React.ReactNode[][]; label: string; /** Keeps the first column in view while the rest scrolls. */ pinned?: boolean }) {
  return (
    <div className="gcp-table-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className={pinned ? 'gcp-table style-table is-pinned' : 'gcp-table style-table'}>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Ticks last until the page is reloaded; nothing is stored. */
const ticked = new Set<string>()

function Checklist({ id }: { id: StyleId }) {
  const items = GUIDES[id].checklist
  const [, redraw] = useState(0)
  const done = items.filter((x) => ticked.has(id + x)).length
  return (
    <>
      <h4>Before you go live</h4>
      <progress className="style-progress" max={items.length} value={done} aria-label="Points checked" />
      <ul className="style-checks">
        {items.map((x) => (
          <li key={x}>
            <label>
              <input
                type="checkbox"
                checked={ticked.has(id + x)}
                onChange={(e) => {
                  if (e.target.checked) ticked.add(id + x)
                  else ticked.delete(id + x)
                  redraw((n) => n + 1)
                }}
              />
              {x}
            </label>
          </li>
        ))}
      </ul>
      <p className="sim-note" role="status">
        {done === items.length ? 'Every point is checked.' : `${done} of ${items.length} checked. Your ticks are gone when you reload the page.`}
      </p>
    </>
  )
}

/** The parts of a guide after the overview. */
export function GuidePart({ id, view }: { id: StyleId; view: Exclude<GuideView, 'about'> }) {
  const g = GUIDES[id]
  if (view === 'steps') return id === 'ipaas' || id === 'identity' || id === 'query' ? <TracedRun key={id} id={id} /> : <CallRun key={id} id={id} />
  if (view === 'design')
    return (
      <>
        <h4>What to decide</h4>
        <dl className="style-decide">
          {g.decide.map((d) => (
            <div key={d.ask}>
              <dt>{d.ask}</dt>
              <dd>
                {d.answer} {d.doc && <Source a={d.doc} />}
              </dd>
            </div>
          ))}
        </dl>
        <h4>Limits to plan for</h4>
        <Table label="Limits" heads={['Limit', 'Value', 'Source']} rows={g.limits.map((l) => [l.what, l.value, <Source key="s" a={l.doc} />])} />
        <p className="sim-note">Read in December 2026. Vendors change limits, so check the source before you rely on one.</p>
        <h4>Common mistakes</h4>
        <ul className="style-mistakes">
          {g.mistakes.map((m) => (
            <li key={m.wrong}>
              <p>
                <X size={16} aria-label="Mistake:" />
                {m.wrong}
              </p>
              <p>
                <Check size={16} aria-label="Better:" />
                {m.right}
              </p>
            </li>
          ))}
        </ul>
      </>
    )
  if (view === 'run')
    return (
      <>
        <h4>What you get back, and what to do</h4>
        <Table label="Status codes and results" heads={['You see', 'It means', 'Do this']} rows={g.codes.map((c) => [<code key="c">{c.code}</code>, c.means, c.todo])} />
        <h4>What to watch</h4>
        <Table label="What to watch" heads={['Measure', 'Raise an alarm at']} rows={g.watch.map((w) => [w.what, w.alarm])} />
        <p className="sim-note">The alarm values are pyclan’s starting points. Set your own after a few weeks of normal traffic.</p>
        <h4>Keep it secure</h4>
        <ul>
          {g.secure.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </>
    )
  return (
    <>
      <h4>Services for it</h4>
      <Table
        label="Services on each platform"
        heads={['Platform', 'Services']}
        rows={g.services.map((s) => [
          s.platform,
          <span key="s" className="style-links">
            {s.items.map((d) => (
              <Source key={d.label} a={d} />
            ))}
          </span>,
        ])}
      />
      <h4>An example to start from</h4>
      <CodeBlock key={id} label={g.code.title} code={g.code.lines} plain={g.code.plain} />
      <Checklist key={`${id}-checks`} id={id} />
    </>
  )
}

/** Kinds and layers, shown inside the overview. */
export function KindsAndLayers({ id }: { id: StyleId }) {
  const g = GUIDES[id]
  return (
    <>
      <h4>The kinds there are</h4>
      <Table label="Kinds" heads={['Kind', 'How it works', 'Pick it for']} rows={g.kinds.map((k) => [k.name, k.what, k.pick])} />
      <h4>The layers it needs</h4>
      <ol className="style-layers">
        {g.layers.map(([name, what]) => (
          <li key={name}>
            <strong>{name}</strong>
            <span>{what}</span>
          </li>
        ))}
      </ol>
    </>
  )
}

/** All seven next to each other. */
export function CompareStyles() {
  return (
    <article className="gcp-detail comp-detail">
      <p className="sim-inspect-cat">Side by side</p>
      <h3>All seven styles compared</h3>
      <p className="gcp-detail-summary">Start with two questions: does someone wait for the answer, and how much data moves? They rule out most styles.</p>
      <Table
        label="The styles compared"
        pinned
        heads={['Style', 'How fresh', 'Who waits', 'How much', 'Target is down', 'Can it come twice?', 'Order', 'Success looks like']}
        rows={STYLES.map((s) => {
          const c = GUIDES[s.id].compare
          return [
            <a key="a" href={`/integration/styles/${s.id}`}>
              {s.name}
            </a>,
            c.fresh,
            c.waits,
            c.volume,
            c.down,
            c.twice,
            c.order,
            c.success,
          ]
        })}
      />
      <h4>They are used together</h4>
      <ul>
        <li>An order arrives through an API, and an event tells the other systems about it.</li>
        <li>Change capture feeds the warehouse, and a nightly file corrects what was missed.</li>
        <li>Identity federation is under all of them, because every call needs a sign-in.</li>
      </ul>
      <a className="button button-accent style-next" href="/integration/styles/match">
        Practise: match the style
        <ArrowRight size={16} aria-hidden="true" />
      </a>
    </article>
  )
}
