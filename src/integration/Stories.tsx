import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleCheck } from 'lucide-react'
import { ActiveMark, Reveal } from '../motion/Motion'
import { navigate } from '../lib/router'
import { CASES } from './challenges'
import type { IntegrationCase } from './challenges'
import { changeBetween } from './change'
import type { Change } from './change'
import { CONNECT_CASES } from './connectCases'
import type { ConnectCase } from './connectCases'
import { runFlow } from './engine'
import type { FlowResult, FlowSettings } from './engine'
import { FlowForm } from './FlowForm'
import { FlowFacts, FlowReview } from './FlowReview'
import { FlowScene } from './FlowScene'
import { LayerCase } from './LayerCase'
import { session } from './session'
import { ServiceName } from './ServiceParts'
import { serviceOf } from './services'

const LEVELS: IntegrationCase['level'][] = ['Beginner', 'Intermediate', 'Advanced']
type Group = ConnectCase['group'] | 'Data flows'
const GROUPS: { id: Group; what: string }[] = [
  { id: 'Build it', what: 'Two services have to be joined. Choose what goes in each layer, and learn why the other choices fail.' },
  { id: 'Find the fault', what: 'A connection broke. Read the logs, point at the layer, and choose the fix.' },
  { id: 'Data flows', what: 'The connection works. Now choose how the data moves, so that it survives an outage.' },
]

interface Item {
  id: string
  group: Group
  level: IntegrationCase['level']
  title: string
  brief: string
}

/** Easier cases first, in every list and for "Next case". */
const ORDERED: Item[] = GROUPS.flatMap(({ id }) => [...CONNECT_CASES, ...CASES.map((c) => ({ ...c, group: 'Data flows' as const }))].filter((c) => c.group === id).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)))

function Level({ level }: { level: IntegrationCase['level'] }) {
  return (
    <span className="case-level">
      <span className="case-level-dots" aria-hidden="true">
        {LEVELS.map((l, i) => (
          <i key={l} className={i <= LEVELS.indexOf(level) ? 'is-on' : ''} />
        ))}
      </span>
      {level}
    </span>
  )
}

/** The next case still to solve, starting after this one and going round. */
function nextCase(id: string): Item | undefined {
  const at = ORDERED.findIndex((c) => c.id === id)
  return [...ORDERED.slice(at + 1), ...ORDERED.slice(0, at)].find((c) => !session.solved.has(c.id))
}

const openFindings = (r: FlowResult) => r.findings.filter((f) => f.level !== 'good').length

function Solved({ c, s }: { c: IntegrationCase; s: FlowSettings }) {
  const [before, after] = [runFlow(c.start), runFlow(s)]
  const n = (x: number) => x.toLocaleString('en-US')
  const rows = [
    ['Freshness', before.freshness, after.freshness],
    ['Records lost', n(before.lost), n(after.lost)],
    ['Could arrive twice', n(before.duplicates), n(after.duplicates)],
    ['Left to fix in the review', String(openFindings(before)), String(openFindings(after))],
  ].filter(([, a, b]) => a !== b)
  const next = nextCase(c.id)
  return (
    <Reveal>
      <div className="case-solved">
        <p className="case-solved-title">
          <CircleCheck size={20} aria-hidden="true" />
          Solved. Every check passes.
        </p>
        <p>{c.takeaway}</p>
        {rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th scope="col">What changed</th>
                <th scope="col">Before</th>
                <th scope="col">Now</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, a, b]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {next ? (
          <a className="button button-accent" href={`/integration/challenges/${next.id}`}>
            Next: {next.title}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        ) : (
          <p>
            <strong>That was the last one: all {ORDERED.length} cases are solved.</strong> <a href="/integration/simulator/traffic">Build your own flow in the simulator</a>
          </p>
        )}
      </div>
    </Reveal>
  )
}

function CaseView({ c }: { c: IntegrationCase }) {
  const [s, setS] = useState<FlowSettings>(session.drafts[c.id] ?? c.start)
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const [hints, setHints] = useState<Set<number>>(new Set())
  const [change, setChange] = useState<Change>()
  const title = useRef<HTMLHeadingElement>(null)
  const r = runFlow(s)
  const passed = checked?.filter(Boolean).length ?? 0
  const solved = !!checked && passed === checked.length

  // The button that opened the case is gone, so the reader continues from its title.
  useEffect(() => {
    const el = title.current
    if (!el) return
    el.focus({ preventScroll: true })
    if (el.getBoundingClientRect().top < 80) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 140) })
  }, [])

  const update = (patch: Partial<FlowSettings>) => {
    const next = { ...s, ...patch }
    session.drafts[c.id] = next
    setS(next)
    setChecked(null)
    setChange(changeBetween(r, runFlow(next)))
  }

  return (
    <div className="flow-lab">
      <section className="gcp-ch-brief flow-lab-form" aria-labelledby="int-case-title">
        <p className="sim-inspect-cat case-meta">
          Data flows <Level level={c.level} />
          {session.solved.has(c.id) && <span className="case-done">Solved</span>}
        </p>
        <h2 id="int-case-title" ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <p>{c.brief}</p>
        <ol className="gcp-ch-checks">
          {c.checks.map((k, i) => {
            const state = checked ? (checked[i] ? 'pass' : 'fail') : 'todo'
            return (
              <li key={k.label} className={`is-${state}`}>
                <span key={state} className="gcp-ch-mark case-mark" aria-hidden="true">
                  {state === 'pass' ? '✓' : state === 'fail' ? '✕' : '○'}
                </span>
                <span>
                  {k.label}
                  <span className="visually-hidden">{state === 'pass' ? ': passed' : state === 'fail' ? ': not yet' : ''}</span>
                  {hints.has(i) ? (
                    <span className="gcp-ch-hint">Hint: {k.hint}</span>
                  ) : (
                    state === 'fail' && (
                      <button type="button" className="text-button case-hint" onClick={() => setHints((h) => new Set(h).add(i))}>
                        Show a hint
                        <span className="visually-hidden"> for: {k.label}</span>
                      </button>
                    )
                  )}
                </span>
              </li>
            )
          })}
        </ol>
        <FlowForm s={s} editable={c.editable} onChange={update} />
        <div className="gcp-ch-actions">
          <button
            type="button"
            className="button button-accent"
            onClick={() => {
              const res = c.checks.map((k) => k.test(r, s))
              if (res.every(Boolean)) session.solved.add(c.id)
              setChecked(res)
            }}
          >
            Check my flow
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              delete session.drafts[c.id]
              setS(c.start)
              setChecked(null)
              setHints(new Set())
              setChange(undefined)
            }}
          >
            Start over
          </button>
        </div>
        <div aria-live="polite">
          {checked && !solved && (
            <p className="gcp-ch-result is-fail">
              {passed} of {checked.length} checks pass. Change something and check again.
            </p>
          )}
          {solved && <Solved c={c} s={s} />}
        </div>
      </section>
      <div className="flow-lab-scene">
        <FlowScene s={s} r={r} onChange={update} editable={c.editable} />
      </div>
      <div className="flow-lab-review">
        <FlowFacts s={s} r={r} />
        <FlowReview r={r} change={change} />
      </div>
    </div>
  )
}

/** The cases as a list, or one of them: /integration/challenges/outage. */
export function Stories({ open }: { open?: string }) {
  const item = ORDERED.find((x) => x.id === open)
  const [group, setGroup] = useState<Group>(item?.group ?? 'Build it')
  // "All cases" returns to the list this case came from, also after "Next case".
  const [last, setLast] = useState(open)
  if (open !== last) {
    setLast(open)
    if (item) setGroup(item.group)
  }
  if (item) {
    const connect = CONNECT_CASES.find((x) => x.id === item.id)
    return (
      <div>
        <a className="case-back" href="/integration/challenges">
          <ArrowLeft size={16} aria-hidden="true" />
          All cases
        </a>
        {connect ? <LayerCase key={item.id} c={connect} next={nextCase(item.id)} /> : <CaseView key={item.id} c={CASES.find((x) => x.id === item.id)!} />}
      </div>
    )
  }
  const done = ORDERED.filter((x) => session.solved.has(x.id)).length
  return (
    <div>
      <div className="case-head">
        <nav className="gcp-tabs" aria-label="Case types">
          {GROUPS.map((g) => (
            <button key={g.id} type="button" className="gcp-tab cmp-tab" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>
              {g.id} <span className="sim-count">{ORDERED.filter((x) => x.group === g.id).length}</span>
              <ActiveMark on={group === g.id} group="integration-cases" className="tab-mark" />
            </button>
          ))}
        </nav>
        <div className="case-progress">
          <span>
            {done} of {ORDERED.length} solved
          </span>
          <progress max={ORDERED.length} value={done} aria-label="Cases solved" />
        </div>
      </div>
      <p className="case-what">{GROUPS.find((g) => g.id === group)!.what}</p>
      <div className="sap-ideas case-list">
        {ORDERED.filter((x) => x.group === group).map((x) => {
          const solved = session.solved.has(x.id)
          const connect = CONNECT_CASES.find((c) => c.id === x.id)
          return (
            <article key={x.id} className={`gcp-pattern${solved ? ' is-solved' : ''}`}>
              <p className="gcp-pattern-tag case-meta">
                <Level level={x.level} />
                {solved && (
                  <span className="case-done">
                    <CircleCheck size={14} aria-hidden="true" />
                    Solved
                  </span>
                )}
              </p>
              <h3>{x.title}</h3>
              {connect && (
                <p className="case-route">
                  <ServiceName s={serviceOf(connect.from)!} />
                  <ArrowRight size={15} aria-label="to" />
                  <ServiceName s={serviceOf(connect.to)!} />
                </p>
              )}
              <p>{x.brief}</p>
              <button type="button" className="button button-outline" onClick={() => navigate(`/integration/challenges/${x.id}`)}>
                {solved ? 'Open again' : session.drafts[x.id] ? 'Continue' : 'Open the case'}
                <span className="visually-hidden">: {x.title}</span>
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}
