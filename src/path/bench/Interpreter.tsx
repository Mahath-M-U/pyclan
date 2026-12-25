import { Fragment, useId, useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useSessionState } from '../../lib/storage/session'
import { ActiveMark } from '../../motion/Motion'
import { Placeholder } from '../guide/Placeholder'
import { useGuide } from '../guide/guide'
import type { Player } from '../guide/guide'
import { Algorithm, Flowchart } from './AlgorithmView'
import { frameName } from './tracer'
import type { LineInfo, Moment, Name, Traced } from './tracer'
import { Bytecode, Memory, Steps } from './UnderHood'
import './hood.css'

/** What the program knows after the line of a moment has run. */
export const after = (t: Traced, at: number): Moment['frames'] => t.moments[at + 1]?.frames ?? (t.cut ? (t.moments[at]?.frames ?? []) : [{ name: '', names: t.final }])
export const printedBy = (t: Traced, at: number): string => (at < 0 ? '' : t.moments[at + 1] ? t.output.slice(0, t.moments[at + 1].out) : t.output)

const find = (frames: Moment['frames'], name: string): Name | undefined => {
  for (const f of frames.toReversed()) {
    const n = f.names.find((x) => x.name === name)
    if (n) return n
  }
}

/** Where this line runs: the innermost open function. */
const inner = (frames: Moment['frames']) => frames.at(-1)

interface Part {
  name: string
  value: string
}

/** One line as a picture: what it reads, what it does with it, and what comes out. */
function picture(t: Traced, at: number): { reads: Part[]; op: string; gives?: Part; bad?: boolean } | undefined {
  const m = t.moments[at]
  if (!m) return
  if (m.error) return { reads: [], op: m.error, gives: { name: 'the program', value: 'stops here' }, bad: true }
  const info: LineInfo | undefined = t.info[m.line]
  if (m.returns !== undefined) return { reads: [], op: 'return', gives: { name: `${inner(m.frames)?.name || 'function'}() gives`, value: m.returns } }
  if (!info) return
  const reads = info.reads.map((name) => ({ name, value: find(m.frames, name)?.value ?? 'not set yet' })).slice(0, 4)
  const next = t.moments[at + 1]
  // The line called a function of the program: what it gives is not known yet.
  const opened = next && next.frames.length > m.frames.length
  switch (info.kind) {
    case 'def':
      return { reads: [], op: info.op, gives: { name: info.targets[0], value: info.op === 'def' ? 'ready to be called' : 'a new kind of object' } }
    case 'print': {
      const out = printedBy(t, at).slice(m.out).trimEnd()
      return { reads, op: 'print()', gives: opened ? undefined : { name: 'terminal', value: out.length > 28 ? `${out.slice(0, 27)}…` : out || ' ' } }
    }
    case 'test': {
      const yes = !!next && next.line > m.line && next.line <= info.end!
      return { reads, op: info.op, gives: next || at === t.moments.length - 1 ? { name: 'the test is', value: yes ? 'True' : 'False' } : undefined }
    }
    case 'loop': {
      const on = !!next && next.line > m.line && next.line <= info.end!
      const name = info.targets.join(', ')
      return { reads, op: 'next item', gives: on ? { name, value: info.targets.map((x) => find(next.frames, x)?.value ?? '').join(', ') } : { name: 'the loop', value: 'is over' } }
    }
    case 'assign': {
      if (opened) return { reads, op: info.op }
      const target = info.targets[0]
      const now = target && find(after(t, at), target)
      return { reads, op: info.op, gives: now ? { name: target, value: now.value } : undefined }
    }
    case 'return':
      return { reads, op: 'return' }
    case 'call': {
      const changed = info.reads.map((name) => ({ name, now: find(after(t, at), name)?.value })).find((x) => x.now !== undefined && x.now !== find(m.frames, x.name)?.value)
      return { reads, op: info.op, gives: changed ? { name: `${changed.name} is now`, value: changed.now! } : undefined }
    }
  }
}

const Tile = ({ part, tone }: { part: Part; tone?: string }) => (
  <span className={`pb-tile mo-enter${tone ? ` ${tone}` : ''}`}>
    <small>{part.name}</small>
    <b>{part.value}</b>
  </span>
)

function LinePicture({ t, at }: { t: Traced; at: number }) {
  const p = picture(t, at)
  if (!p) return <p className="pb-empty">This line only holds the program together.</p>
  return (
    // Keyed by the step, so the dots run again for every line.
    <div key={at} className={`pb-flow${p.bad ? ' is-bad' : ''}`}>
      {p.reads.length > 0 && (
        <span className="pb-reads">
          {p.reads.map((r) => (
            <Tile key={r.name} part={r} />
          ))}
        </span>
      )}
      {p.op && (
        <>
          {p.reads.length > 0 && <i className="pb-wire" aria-hidden="true" />}
          <span className="pb-op">{p.op}</span>
        </>
      )}
      {p.gives && (
        <>
          {(p.op || p.reads.length > 0) && <i className="pb-wire is-late" aria-hidden="true" />}
          <Tile part={p.gives} tone="is-out" />
        </>
      )}
    </div>
  )
}

function Names({ t, at, watch }: { t: Traced; at: number; watch?: string }) {
  const frames = after(t, at)
  const was = t.moments[at]?.frames ?? []
  const groups = frames.map((frame, depth) => ({
    frame,
    depth,
    rows: frame.names.map((n) => ({ ...n, depth, old: was[depth]?.name === frame.name ? was[depth].names.find((x) => x.name === n.name) : undefined })),
  }))
  // Two names for one and the same list or object: worth saying, because changing one changes both.
  const twin = (n: Name, depth: number) => {
    if (!n.same) return
    for (const g of groups) {
      const other = g.rows.find((x) => x.same === n.same && (x.name !== n.name || x.depth !== depth))
      if (other) return g.depth === depth ? other.name : `${other.name} in ${frameName(g.frame)}`
    }
  }
  return (
    <table className="pb-names">
      <caption className="visually-hidden">Names and their values after this line</caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Value</th>
          <th scope="col">Type</th>
        </tr>
      </thead>
      <tbody>
        {groups.map((g) => (
          <Fragment key={`${g.depth}${g.frame.name}`}>
            {frames.length > 1 && (
              <tr className="pb-frame">
                <th scope="rowgroup" colSpan={3}>
                  {frameName(g.frame)}
                </th>
              </tr>
            )}
            {g.rows.map((n) => {
              const other = twin(n, g.depth)
              return (
                <tr key={n.name} className={`${n.old?.value !== n.value ? 'is-new' : ''}${watch === n.name ? ' is-watched' : ''}`} data-guide={watch === n.name ? 'watched' : undefined}>
                  <th scope="row">{n.name}</th>
                  <td>
                    <code>{n.value}</code>
                    {other && <small>same object as {other}</small>}
                  </td>
                  <td>{n.type}</td>
                </tr>
              )
            })}
            {/* A frame that has only just begun would otherwise be a heading with nothing under it. */}
            {frames.length > 1 && !g.rows.length && (
              <tr>
                <td colSpan={3} className="pb-empty">
                  No names in this frame yet.
                </td>
              </tr>
            )}
          </Fragment>
        ))}
        {frames.length <= 1 && groups.every((g) => !g.rows.length) && (
          <tr>
            <td colSpan={3} className="pb-empty">
              No names yet.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

/**
 * As large as the panel lets it be: the content is zoomed to fill it, centred,
 * and scrolls only when it is too big even at its smallest.
 */
function Fit({ of, base, max, children }: { of: string; base: number; max: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    const panel = el?.parentElement
    if (!el || !panel) return
    let last = ''
    const size = () => {
      const s = getComputedStyle(panel)
      const w = panel.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
      // On a small screen the panel is as tall as its content, so only the width counts there.
      const h = s.getPropertyValue('--bounded').trim() === '1' ? panel.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) : 0
      if (w <= 0 || `${w} ${h}` === last) return
      last = `${w} ${h}`
      const natural = Math.min(w, base)
      el.style.zoom = '1'
      el.style.width = `${natural}px`
      const tall = el.offsetHeight
      const zoom = Math.max(0.85, Math.min(1.8, w / natural, h && tall ? h / tall : 1.4))
      el.style.zoom = String(zoom)
      el.style.width = `${Math.min(w / zoom, max)}px`
    }
    size()
    const watch = new ResizeObserver(size)
    watch.observe(panel)
    return () => watch.disconnect()
  }, [of, base, max])
  return (
    <div ref={box} className="pb-fit">
      {children}
    </div>
  )
}

const VIEWS = [
  ['run', 'Run'],
  ['memory', 'Memory'],
  ['algo', 'Algorithm'],
  ['flow', 'Flowchart'],
  ['code', 'Instructions'],
] as const
type View = (typeof VIEWS)[number][0]

interface InterpreterProps {
  traced?: Traced
  player: Player
  watch?: string
  source: string
  same: boolean
  /** Python is on its way, and there is no earlier run to show meanwhile. */
  loading: boolean
  /** The reader has to predict the output, or choose an answer, before it can run. */
  waiting: boolean
  onRun: () => void
}

/** The program from the inside, at one moment. One view at a time, each with the whole card. */
export function Interpreter({ traced, player, watch, source, same, loading, waiting, onRun }: InterpreterProps) {
  const { task } = useGuide()
  const uid = useId()
  const [picked, setPicked] = useSessionState<View | ''>(`py-view:${window.location.pathname}`, '')
  // Observe is about state and memory, so it opens there until the reader picks a view.
  const view: View = picked || (task.phase === 'observe' ? 'memory' : 'run')
  const count = traced?.moments.length ?? 0
  const at = player.at
  const line = traced?.moments[at]?.line
  const ran = traced && at >= 0 && traced.moments[at] ? traced : undefined
  const now = ran ? after(ran, at) : []
  const output = traced ? printedBy(traced, at) : ''
  const marked = same ? line : undefined

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = VIEWS.findIndex(([key]) => key === view)
    const last = VIEWS.length - 1
    const to = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1
    if (to < 0) return
    e.preventDefault()
    setPicked(VIEWS[to][0])
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus()
  }

  /** What stands in a view before there is a run to show: what it is for, and the way to it. */
  const empty = (title: string, text: string) => (
    <div className="pb-start">
      <span aria-hidden="true">
        <Play size={20} />
      </span>
      <h4>{title}</h4>
      <p>{text}</p>
      {waiting ? (
        <p>Predict the output first.</p>
      ) : (
        <button type="button" className="button button-outline" data-plays="" onClick={onRun}>
          Run the program
        </button>
      )}
    </div>
  )
  const wait = (shape: 'canvas' | 'cards' | 'table') => <Placeholder state="loading" shape={shape} title="Tracing the program" />

  return (
    <section className="pb-inside" aria-label="Visual interpreter">
      <header className="bn-head pb-head">
        <h3>Visual interpreter</h3>
        <div className="sim-tabs pb-views" role="tablist" aria-label="Views of the run" onKeyDown={onKeyDown}>
          {VIEWS.map(([key, label]) => (
            <button key={key} type="button" role="tab" id={`${uid}-${key}`} className="sim-tab" aria-selected={key === view} aria-controls={`${uid}-view`} tabIndex={key === view ? 0 : -1} onClick={() => setPicked(key)}>
              {label}
              <ActiveMark on={key === view} group={`${uid}-views`} className="tab-mark" />
            </button>
          ))}
        </div>
      </header>
      {/* The same scrubber for every view, so that they can be compared at one step. */}
      {(count > 0 || loading) && (
        <div className="pb-time" data-guide="time" data-plays="">
          <button type="button" disabled={!count} onClick={player.toggle} aria-label={player.running ? 'Pause the run' : 'Play the run'}>
            {player.running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
          <button type="button" disabled={at <= 0} onClick={() => player.open(at - 1)} aria-label="One line back">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <input type="range" min={0} max={Math.max(0, count - 1)} value={Math.max(0, at)} disabled={!count} onChange={(e) => player.open(Number(e.target.value))} aria-label="Step of the run" aria-valuetext={line ? `Step ${at + 1} of ${count}, line ${line}` : 'Not started'} />
          <button type="button" disabled={!count || at >= count - 1} onClick={() => player.open(at + 1)} aria-label="One line on">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          {count > 0 && (
            <span>
              {at < 0 ? 'Ready' : `Line ${line}`} · step {at + 1} of {count}
              {traced!.cut && '+'}
            </span>
          )}
        </div>
      )}
      <div key={view} className={`pb-view pb-hood-body is-${view}${picked ? ' mo-swap' : ''}`} role="tabpanel" id={`${uid}-view`} aria-labelledby={`${uid}-${view}`} tabIndex={0}>
        {view === 'algo' ? (
          <Fit of={source} base={360} max={900}>
            <Algorithm source={source} now={marked} />
          </Fit>
        ) : view === 'flow' ? (
          <Fit of={source} base={460} max={640}>
            <Flowchart source={source} now={marked} />
          </Fit>
        ) : view === 'code' ? (
          ran ? (
            <Fit of={`${line}`} base={400} max={820}>
              <Bytecode t={ran} at={at} />
            </Fit>
          ) : loading ? (
            wait('table')
          ) : (
            empty('See Python’s own instructions', 'The small steps that Python turns each line into.')
          )
        ) : view === 'memory' ? (
          ran ? (
            <Memory t={ran} at={at} now={now} watch={watch} />
          ) : loading ? (
            wait('cards')
          ) : (
            empty('See what is in memory', 'The call stack, the objects, and what each line reads and writes.')
          )
        ) : !ran && !loading ? (
          empty('Watch each line as it runs', 'What it reads, what it does and what comes out.')
        ) : (
          <div className="pb-runview">
            <div className="pb-picture" data-guide="picture">
              {ran ? <LinePicture t={ran} at={at} /> : wait('canvas')}
            </div>
            <div className="pb-runcols">
              <section aria-label="What Python does">
                <h4>What Python does</h4>
                {ran ? <Steps t={ran} at={at} now={now} output={output} /> : <Placeholder state="loading" shape="rows" />}
              </section>
              <section aria-label="Names and their values" data-guide="names">
                <h4>Names</h4>
                {ran ? <Names t={ran} at={at} watch={watch} /> : <Placeholder state="loading" shape="table" />}
              </section>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
