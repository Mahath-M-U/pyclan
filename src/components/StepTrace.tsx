import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ListTree, Lock, Pause, Play, RotateCcw } from 'lucide-react'
import { ActiveMark, Reveal, TabPanel } from '../motion/Motion'
import { endsOf, wireFacts, wiresOf } from '../lib/trace'
import type { Payload, Tone, Trace, TraceStep, Wire } from '../lib/trace'
import type { TracePlayer } from '../lib/useTracePlayer'
import { CodeTip } from './CodeTip'
import { FlowSpeed } from './FlowSpeed'
import './steptrace.css'

export function Status({ code, tone = 'info' }: { code?: string; tone?: Tone }) {
  return code ? <span className={`st-code is-${tone}`}>{code}</span> : null
}

type Row = [string, ReactNode]

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="st-rows">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Full({ lines, label }: { lines: string[]; label: string }) {
  return (
    <details className="st-full">
      <summary>Show full message</summary>
      <pre tabIndex={0} aria-label={label}>
        {lines.join('\n')}
      </pre>
    </details>
  )
}

function WireCard({ w, n, of }: { w: Wire; n: number; of: number }) {
  const inside = w.from === w.to
  const label = `${w.tag}, ${inside ? `inside ${w.from}` : `${w.from} to ${w.to}`}`
  const status: Row[] = w.code ? [['Status', <Status key="status" code={w.code} tone={w.tone} />]] : []
  return (
    <article className="st-wire">
      <p className="st-wire-head">
        <span className="st-tag">
          {w.sealed && <Lock size={12} aria-hidden="true" />}
          {w.tag}
        </span>
        <span className="st-route">
          {inside ? (
            <>Inside {w.from}</>
          ) : (
            <>
              {w.from} <ArrowRight size={12} aria-label="to" /> {w.to}
            </>
          )}
        </span>
        {inside && <Status code={w.code} tone={w.tone} />}
      </p>
      {inside ? (
        // A check inside one system is a few words, so it is shown as it is.
        <pre tabIndex={0} aria-label={label}>
          {w.lines.join('\n')}
        </pre>
      ) : (
        <>
          <Rows rows={[...status, ...wireFacts(w)]} />
          <Full lines={w.lines} label={label} />
        </>
      )}
      <p className="st-meta">
        Message {n} of {of}
      </p>
    </article>
  )
}

function PayloadCard({ kind, p }: { kind: string; p: Payload }) {
  return (
    <section className="st-payload" aria-label={kind}>
      <p className="st-wire-head">
        <span className="st-tag">{kind}</span>
        {p.label !== kind && <span className="st-route">{p.label}</span>}
        <Status code={p.code} tone={p.tone} />
      </p>
      <pre tabIndex={0} aria-label={`${kind}: ${p.label}`}>
        {p.lines.join('\n')}
      </pre>
    </section>
  )
}

/** One end of the run: what kind of message went in or came out, with its text on request. */
function EndCard({ kind, p, w }: { kind: 'Input' | 'Output'; p: Payload; w?: Wire }) {
  const rows: Row[] = []
  if (p.code) rows.push(['Status', <Status key="status" code={p.code} tone={p.tone} />])
  if (w) rows.push(kind === 'Input' ? ['Sent to', w.to] : ['Answered by', w.from], ...wireFacts(w).filter(([k]) => k !== 'Host' && (kind === 'Input' || k !== 'Sent over')))
  rows.push(...(p.facts ?? []))
  return (
    <section className="st-payload" aria-label={kind}>
      <p className="st-wire-head">
        <span className="st-tag">{kind}</span>
        <span className="st-route">{p.label}</span>
      </p>
      {rows.length > 0 && <Rows rows={rows} />}
      <Full lines={p.lines} label={`${kind}: ${p.label}`} />
    </section>
  )
}

function StepBody({ s, first, of }: { s: TraceStep; first: number; of: number }) {
  return (
    <>
      <h3>{s.title}</h3>
      <p className="st-sub">{s.sub}</p>
      <p className="st-text">{s.text}</p>
      {s.wires.map((w, i) => (
        <WireCard key={i} w={w} n={first + i} of={of} />
      ))}
      {s.facts.length > 0 && (
        <dl className="st-facts">
          {s.facts.map(([k, v, note]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                {v}
                {note && <CodeTip note={note} of={v} />}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {s.also && (
        <details className="st-also">
          <summary>{s.also.title}</summary>
          {s.also.parts.map((p) => (
            <PayloadCard key={p.label} kind={p.label} p={p} />
          ))}
        </details>
      )}
      {s.simplified && <p className="sim-step-simplified">Simplified: {s.simplified}</p>}
      {s.docs?.map((d) => (
        <a key={d.url} className="sim-doc" href={d.url} target="_blank" rel="noreferrer">
          {d.label}
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ))}
    </>
  )
}

interface StepTraceProps {
  trace: Trace
  /** The open step; null shows the overview. */
  at: number | null
  onAt: (i: number | null) => void
  /** How many steps have played; the rest are not listed yet. All of them if left out. */
  shown?: number
  /** Something to do in the open step, such as breaking the part it is about. */
  action?: ReactNode
}

/**
 * A run in full: an overview with the input, the output and every step, and
 * a page for each step with the exact messages and their status.
 */
export function StepTrace({ trace, at, onAt, shown = trace.steps.length, action }: StepTraceProps) {
  const top = useRef<HTMLElement>(null)
  const s = at === null ? undefined : trace.steps[at]
  const count = trace.steps.length
  const total = wiresOf(trace).length
  const ends = endsOf(trace)
  const first = at === null ? 0 : trace.steps.slice(0, at).reduce((n, x) => n + x.wires.length, 0) + 1

  // Opened from a message on another tab: that button is gone, so the reader is brought to the step it opened.
  useEffect(() => {
    const el = top.current
    if (at === null || !el || document.activeElement !== document.body || !el.offsetParent) return
    el.focus({ preventScroll: true })
    if (el.getBoundingClientRect().top < 90) el.scrollIntoView({ block: 'start', behavior: 'instant' })
    // Only when the panel appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A new step starts at its top, wherever the last one was scrolled to.
  useEffect(() => {
    if (top.current) top.current.scrollTop = 0
  }, [at])

  return (
    <section className="st" ref={top} tabIndex={-1} aria-label={s ? 'Step details' : 'Overview of the run'}>
      <header className="st-head">
        <h2>{s ? 'Step details' : 'Overview'}</h2>
        {s ? (
          <button type="button" className="button button-outline" onClick={() => onAt(null)}>
            <ChevronLeft size={15} aria-hidden="true" />
            Overview
          </button>
        ) : (
          <button type="button" className="button button-outline" onClick={() => onAt(0)} disabled={!shown}>
            <ListTree size={15} aria-hidden="true" />
            Step details
          </button>
        )}
      </header>

      {s ? (
        <div key={at} className="st-body" aria-live="polite">
          <Reveal>
            <p className="st-count">
              Step {at! + 1} of {count}
              <Status code={s.code} tone={s.tone} />
            </p>
            <StepBody s={s} first={first} of={total} />
            {action && <div className="st-action">{action}</div>}
          </Reveal>
          <nav className="st-nav" aria-label="Steps">
            <button type="button" className="button button-outline" disabled={at === 0} onClick={() => onAt(at! - 1)}>
              <ArrowLeft size={15} aria-hidden="true" />
              Back
            </button>
            <progress max={count} value={at! + 1} aria-label="Place in the run" />
            <button type="button" className="button button-outline" disabled={at! + 1 >= Math.min(count, shown)} onClick={() => onAt(at! + 1)}>
              Next
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </nav>
        </div>
      ) : (
        <div className="st-body">
          <EndCard kind="Input" p={trace.input} w={ends.out} />
          {shown >= count && <EndCard kind="Output" p={trace.output} w={ends.back} />}
          <h3 className="st-list-title">Steps</h3>
          <ol className="st-list">
            {trace.steps.slice(0, shown).map((x, i) => (
              <li key={i}>
                <button type="button" className={`st-row is-${x.tone}`} onClick={() => onAt(i)}>
                  <span className="st-num">{i + 1}</span>
                  <span className="st-row-text">
                    <strong>{x.title}</strong>
                    <small>
                      {x.sub}
                      {x.background && ' · in the background'}
                      {x.time && ` · ${x.time}`}
                    </small>
                  </span>
                  <Status code={x.code} tone={x.tone} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}

/** Play, pause and speed for a run that has a player. */
export function TraceControls({ player, count, label = 'Send it', onPlay }: { player: TracePlayer; count: number; label?: string; /** Also done when it starts to play. */ onPlay?: () => void }) {
  const { at, playing, play, pause, speed, setSpeed } = player
  const ended = at !== null && at >= count - 1 && !playing
  return (
    <div className="st-controls">
      <button
        type="button"
        className="button button-accent"
        onClick={() => {
          if (playing) return pause()
          play()
          onPlay?.()
        }}
      >
        {playing ? <Pause size={15} aria-hidden="true" /> : ended ? <RotateCcw size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        {playing ? 'Pause' : ended ? 'Play again' : at !== null ? 'Go on' : label}
      </button>
      <FlowSpeed className="flow-speed" value={speed} onChange={setSpeed} />
    </div>
  )
}

interface SequenceFlowProps {
  trace: Trace
  at: number | null
  onAt: (i: number) => void
  shown?: number
  /** Every message as a faint, unnamed arrow: who talks to whom, before anything is sent. */
  ghost?: boolean
}

const ACTOR_WIDTH = 136

/** Every message in order, between the systems that send and receive it. Each row opens its step. */
export function SequenceFlow({ trace, at, onAt, shown = trace.steps.length, ghost }: SequenceFlowProps) {
  const rows = wiresOf(trace).filter((r) => ghost || r.step < shown)
  const actors = [...new Set(wiresOf(trace).flatMap(({ w }) => [w.from, w.to]))]
  const cols = { gridTemplateColumns: `repeat(${actors.length}, minmax(${ACTOR_WIDTH}px, 1fr))` }
  const box = useRef<HTMLDivElement>(null)
  // Bring the systems of the open step into view when the chart is wider than the page.
  const lane = at === null ? -1 : Math.min(...(trace.steps[at]?.wires ?? []).flatMap((w) => [actors.indexOf(w.from), actors.indexOf(w.to)]))
  const lanes = actors.length
  useEffect(() => {
    const el = box.current
    if (!el || !Number.isFinite(lane) || lane < 0 || el.scrollWidth <= el.clientWidth) return
    el.scrollLeft = Math.max(0, (lane - 0.5) * (el.scrollWidth / lanes))
  }, [at, lane, lanes])
  return (
    <div className="sq" ref={box} tabIndex={0} role="region" aria-label="Every message in order">
      <div className="sq-inner" style={{ minWidth: actors.length * ACTOR_WIDTH }}>
        <div className="sq-actors" style={cols} aria-hidden="true">
          {actors.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
        <div className="sq-body">
          <div className="sq-lines" style={cols} aria-hidden="true">
            {actors.map((a) => (
              <i key={a} />
            ))}
          </div>
          <ol>
            {rows.map(({ w, step }, i) => {
              const [a, b] = [actors.indexOf(w.from), actors.indexOf(w.to)]
              const span = Math.abs(a - b) + 1
              const place = { gridColumn: `${Math.min(a, b) + 1} / span ${span}` }
              // A request is best known by its first line; the rest by what they are.
              const label = ghost ? `Message ${step + 1}` : /^(Request|Query|Delivery)$/.test(w.tag) ? w.lines[0] : w.tag === 'Input' && w.how ? w.how.replace(/^(Transaction|Session|Fiori app) /, '') : w.tag
              return (
                <li key={i}>
                  <button type="button" disabled={ghost} className={`sq-row is-${ghost ? 'ghost' : (w.tone ?? 'info')}`} style={cols} aria-pressed={at === step} aria-label={ghost ? `${label}, ${w.from} to ${w.to}, not sent yet` : `Step ${step + 1}, ${w.tag}, ${a === b ? `inside ${w.from}` : `${w.from} to ${w.to}`}: ${w.code ?? label}`} onClick={() => onAt(step)}>
                    {a === b ? (
                      <span className="sq-self" style={place}>
                        <span>{ghost ? label : (w.code ?? w.tag)}</span>
                      </span>
                    ) : (
                      <span className={`sq-arrow${b < a ? ' is-back' : ''}`} style={{ ...place, paddingInline: `calc(100% / ${span * 2})` }}>
                        <span className="sq-label">{ghost ? label : (w.code ?? label)}</span>
                        <i aria-hidden="true" />
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </div>
  )
}

interface RunProps {
  trace: Trace
  player: TracePlayer
}

/** A run step by step, for simulators without a picture of their own. */
export function TraceRun({ trace, player, label }: RunProps & { label?: string }) {
  return (
    <div className="st-run">
      <TraceControls player={player} count={trace.steps.length} label={label} />
      <StepTrace trace={trace} at={player.at} onAt={player.open} />
    </div>
  )
}

/**
 * Every message on a chart. Where there is room, the chosen step is shown
 * beside it; where there is not, `onOpen` moves to the page with the steps.
 */
export function Messages({ trace, player, onOpen }: RunProps & { onOpen: () => void }) {
  const side = useRef<HTMLDivElement>(null)
  return (
    <div className="st-split">
      <p className="sim-note">Every message in order, from top to bottom. Choose one to read it in full.</p>
      <div className="st-split-in">
        <SequenceFlow
          trace={trace}
          at={player.at}
          onAt={(i) => {
            player.open(i)
            if (side.current && !side.current.offsetParent) onOpen()
          }}
        />
        <div className="st-split-side" ref={side}>
          <StepTrace trace={trace} at={player.at} onAt={player.open} />
        </div>
      </div>
    </div>
  )
}

type RunView = 'steps' | 'messages'
const RUN_VIEWS: { id: RunView; label: string }[] = [
  { id: 'steps', label: 'Step by step' },
  { id: 'messages', label: 'All messages' },
]

/** A run in two tabs: the steps (or what `children` shows instead), and every message. */
export function RunTabs({ trace, player, label, children }: RunProps & { label?: string; children?: ReactNode }) {
  const [view, setView] = useState<RunView>('steps')
  const group = useId()
  return (
    <div className="st-tabbed">
      <div className="sim-tabs" role="tablist" aria-label="Run details">
        {RUN_VIEWS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={view === t.id} className="sim-tab" onClick={() => setView(t.id)}>
            {t.label}
            <ActiveMark on={view === t.id} group={group} className="tab-mark" />
          </button>
        ))}
      </div>
      <TabPanel id={view}>
        {view === 'messages' ? <Messages trace={trace} player={player} onOpen={() => setView('steps')} /> : (children ?? <TraceRun trace={trace} player={player} label={label} />)}
      </TabPanel>
    </div>
  )
}
