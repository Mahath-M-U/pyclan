import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import type { Player } from '../guide/guide'
import type { LineInfo, Moment, Name, Traced } from './tracer'
import { UnderHood } from './UnderHood'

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
  <span className={`pb-tile${tone ? ` ${tone}` : ''}`}>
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
  // Two names for one and the same list or object: worth saying, because changing one changes both.
  const shared = new Map<number, string[]>()
  for (const f of frames) for (const n of f.names) if (n.same) shared.set(n.same, [...(shared.get(n.same) ?? []), n.name])
  const rows = frames.flatMap((f, depth) => f.names.map((n) => ({ ...n, depth, frame: f.name, old: was[depth]?.name === f.name ? was[depth].names.find((x) => x.name === n.name) : undefined })))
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
        {rows.map((n) => {
          const twins = n.same ? shared.get(n.same)!.filter((x) => x !== n.name) : []
          return (
            <tr key={`${n.depth}${n.name}`} className={`${n.old?.value !== n.value ? 'is-new' : ''}${watch === n.name ? ' is-watched' : ''}`} data-guide={watch === n.name ? 'watched' : undefined}>
              <th scope="row">
                {n.frame && <small>{n.frame}()</small>}
                {n.name}
              </th>
              <td>
                <code>{n.value}</code>
                {twins.length > 0 && <small>same object as {twins[0]}</small>}
              </td>
              <td>{n.type}</td>
            </tr>
          )
        })}
        {rows.length === 0 && (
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

/** The program from the inside, at one moment: what the line does, every name, and the way through it all. */
export function Interpreter({ traced, player, watch, source, same }: { traced?: Traced; player: Player; watch?: string; source: string; same: boolean }) {
  const count = traced?.moments.length ?? 0
  const at = player.at
  const line = traced?.moments[at]?.line
  return (
    <section className="pb-inside" aria-label="Visual interpreter">
      <header className="bn-head">
        <h3>Visual interpreter</h3>
        {count > 0 && (
          <span>
            {at < 0 ? 'Ready' : `Line ${line}`} · step {at + 1} of {count}
            {traced!.cut && '+'}
          </span>
        )}
      </header>
      <div className="pb-picture" data-guide="picture" data-guide-clear={traced ? true : undefined}>
        {traced && at >= 0 ? <LinePicture t={traced} at={at} /> : <p className="pb-empty">Each line shows here as it runs: what it reads, what it does, and what comes out.</p>}
      </div>
      {traced && count > 0 && (
        <div className="pb-time" data-guide="time">
          <button type="button" onClick={player.toggle} aria-label={player.playing ? 'Pause the run' : 'Play the run'}>
            {player.playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
          <button type="button" disabled={at <= 0} onClick={() => player.open(at - 1)} aria-label="One line back">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <input type="range" min={0} max={count - 1} value={Math.max(0, at)} onChange={(e) => player.open(Number(e.target.value))} aria-label="Step of the run" aria-valuetext={line ? `Step ${at + 1} of ${count}, line ${line}` : 'Not started'} />
          <button type="button" disabled={at >= count - 1} onClick={() => player.open(at + 1)} aria-label="One line on">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      <UnderHood traced={traced} at={at} now={traced && at >= 0 ? after(traced, at) : []} output={traced ? printedBy(traced, at) : ''} source={source} line={same ? line : undefined} />
      <div className="pb-table" data-guide="names" data-guide-clear={traced ? true : undefined}>
        {traced && at >= 0 ? <Names t={traced} at={at} watch={watch} /> : <p className="pb-empty">Names and their values appear here.</p>}
      </div>
    </section>
  )
}
