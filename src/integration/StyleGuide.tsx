import { useState } from 'react'
import { Activity, ArrowRight, Check, Hammer, Info, ListTree, PencilRuler, ShieldCheck, X } from 'lucide-react'
import { CodeBlock } from '../components/CodeBlock'
import { PlatformIcon } from '../components/PlatformIcon'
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
  { id: 'build', label: 'Build it', icon: <Hammer {...icon} /> },
  { id: 'run', label: 'Operate it', icon: <Activity {...icon} /> },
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

interface TableProps {
  heads: string[]
  rows: React.ReactNode[][]
  label: string
  /** Keeps the first column in view while the rest scrolls. */
  pinned?: boolean
  /** Turns each row into a card on phones. Lists the columns that keep their heading there. */
  stacked?: string[]
}

/** Roles are written out because the display: block of a stacked table drops them in some browsers. */
function Table({ heads, rows, label, pinned, stacked }: TableProps) {
  return (
    <div className="gcp-table-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className={`gcp-table style-table${pinned ? ' is-pinned' : ''}${stacked ? ' is-stacked' : ''}`} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {heads.map((h) => (
              <th key={h} scope="col" role="columnheader">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((r, i) => (
            <tr key={i} role="row">
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" role="rowheader">
                    {c}
                  </th>
                ) : (
                  <td key={j} role="cell">
                    {stacked?.includes(heads[j]) && (
                      <span className="style-stack-label" aria-hidden="true">
                        {heads[j]}
                      </span>
                    )}
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const PLATFORM_ICONS: Record<string, 'gcp' | 'aws' | 'azure' | 'sap' | 'infor'> = { 'Google Cloud': 'gcp', AWS: 'aws', Azure: 'azure', SAP: 'sap', Infor: 'infor' }

/** Ticks last until the page is reloaded; nothing is stored. */
const ticked = new Set<string>()

function Checklist({ id }: { id: StyleId }) {
  const items = GUIDES[id].checklist
  const [, redraw] = useState(0)
  const done = items.filter((x) => ticked.has(id + x)).length
  return (
    <>
      <h4>Checklist before you go live</h4>
      <div className="style-progress">
        <progress max={items.length} value={done} aria-label="Points checked" />
        <span role="status">{done === items.length ? 'Every point is checked' : `${done} of ${items.length} checked`}</span>
      </div>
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
      <p className="sim-note">Your ticks are not saved: they are gone when you reload the page.</p>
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
        <h4>Decisions to make first</h4>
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
        <h4>Vendor limits to plan around</h4>
        <Table label="Vendor limits" stacked={[]} heads={['Limit', 'Value', 'Source']} rows={g.limits.map((l) => [l.what, l.value, <Source key="s" a={l.doc} />])} />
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
        <h4>Results, and how to respond</h4>
        <Table label="Status codes and results" stacked={['Do this']} heads={['You see', 'It means', 'Do this']} rows={g.codes.map((c) => [c.code, c.means, <>{c.todo} {c.doc && <Source a={c.doc} />}</>])} />
        <h4>What to monitor</h4>
        <dl className="style-decide">
          {g.watch.map((w) => (
            <div key={w.what}>
              <dt>{w.what}</dt>
              <dd>
                <span className="style-alarm">Raise an alarm at</span> {w.alarm}
              </dd>
            </div>
          ))}
        </dl>
        <p className="sim-note">The alarm values are pyclan’s starting points. Set your own after a few weeks of normal traffic.</p>
        <h4>Keep it secure</h4>
        <ul className="style-secure">
          {g.secure.map((x) => {
            const { text, doc } = typeof x === 'string' ? { text: x, doc: undefined } : x
            return (
              <li key={text}>
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  {text} {doc && <Source a={doc} />}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="sim-note">Advice without a link is pyclan’s own.</p>
      </>
    )
  return (
    <>
      <h4>Services you can build it with</h4>
      <ul className="style-services">
        {g.services.map((s) => (
          <li key={s.platform}>
            <strong>
              <PlatformIcon id={PLATFORM_ICONS[s.platform]} />
              {s.platform}
            </strong>
            {s.items.map((d) => (
              <Source key={d.label} a={d} />
            ))}
          </li>
        ))}
      </ul>
      <h4>An example to adapt</h4>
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
      <h4>Types to choose from</h4>
      <Table label="Types" stacked={['Pick it for']} heads={['Type', 'How it works', 'Pick it for']} rows={g.kinds.map((k) => [k.name, <>{k.what} {k.doc && <Source a={k.doc} />}</>, k.pick])} />
      <h4>Layers you need</h4>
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
