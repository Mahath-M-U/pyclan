import { useRef } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { ArrowDownWideNarrow, Binary, Bot, Braces, BrainCircuit, Database, Globe, Inbox, NotebookPen, Search, ShieldCheck, UserCheck, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Changed } from '../../motion/Changed'
import { Placeholder } from '../guide/Placeholder'
import type { FlowRun, Segment, Span, SpanKind, Status } from './types'
import './trace.css'

export interface TraceViewProps {
  run: FlowRun
  /** The span on show, or -1 before the run. */
  at: number
  onOpen: (i: number) => void
  /** The whole run, to compare a run without a stage with. */
  compare?: FlowRun
}

/** What each kind of step is called, its icon and its colour. */
const KINDS: Record<SpanKind, [label: string, icon: LucideIcon, color: string]> = {
  agent: ['Agent', Bot, 'var(--coral-text)'],
  llm: ['Model call', BrainCircuit, 'var(--cat-oop)'],
  embedding: ['Embedding', Binary, 'var(--cat-data)'],
  retrieval: ['Search', Search, 'var(--cat-projects)'],
  rerank: ['Re-rank', ArrowDownWideNarrow, 'var(--cat-data)'],
  tool: ['Tool', Wrench, 'var(--cat-files)'],
  memory: ['Memory', NotebookPen, 'var(--cat-functions)'],
  guard: ['Check', ShieldCheck, 'var(--cat-basics)'],
  human: ['Person', UserCheck, 'var(--cat-functions)'],
  queue: ['Queue', Inbox, 'var(--cat-files)'],
  db: ['Database', Database, 'var(--cat-data)'],
  http: ['HTTP call', Globe, 'var(--cat-projects)'],
  code: ['Code', Braces, 'var(--ink-soft)'],
}

const STATUS: Record<Status, string> = { ok: 'OK', degraded: 'Degraded', error: 'Error', skipped: 'Not run', removed: 'Taken out' }

const PART: Record<Segment['part'], [label: string, color: string]> = {
  system: ['Instructions', 'var(--cat-oop)'],
  tools: ['Tool definitions', 'var(--cat-files)'],
  history: ['History', 'var(--cat-functions)'],
  retrieved: ['Retrieved text', 'var(--cat-projects)'],
  user: ['User message', 'var(--cat-data)'],
  output: ['Answer', 'var(--cat-basics)'],
}

/** Operations of OpenTelemetry's conventions for generative AI, and the attribute that holds what follows them in a span name. */
const OPERATIONS: Record<string, string> = {
  chat: 'gen_ai.request.model',
  embeddings: 'gen_ai.request.model',
  execute_tool: 'gen_ai.tool.name',
  invoke_agent: 'gen_ai.agent.name',
  retrieval: 'gen_ai.data_source.id',
  search_memory: '',
  create_memory: '',
  upsert_memory: '',
}

const SPEC = 'https://github.com/open-telemetry/semantic-conventions-genai'

const count = (n: number) => n.toLocaleString('en-US')
const time = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : ms < 60000 ? `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s` : `${(ms / 60000).toFixed(1)} min`)
const gap = (now: number, was: number, say: (n: number) => string) => (now === was ? '' : `${now > was ? '+' : '−'}${say(Math.abs(now - was))}`)
const operationOf = (name: string) => name.split(' ')[0]

/** The span's own attributes, after the ones that follow from its name and tokens. */
function attributes(span: Span): [string, string][] {
  const all = new Map<string, string>()
  const [op, ...rest] = span.name.split(' ')
  if (op in OPERATIONS) {
    all.set('gen_ai.operation.name', op)
    if (OPERATIONS[op] && rest.length) all.set(OPERATIONS[op], rest.join(' '))
  }
  if (span.tokens && (span.kind === 'llm' || span.kind === 'embedding')) {
    all.set('gen_ai.usage.input_tokens', String(span.tokens.in))
    if (span.kind === 'llm') all.set('gen_ai.usage.output_tokens', String(span.tokens.out))
    if (span.tokens.cached) all.set('gen_ai.usage.cache_read.input_tokens', String(span.tokens.cached))
  }
  for (const [key, value] of span.attrs ?? []) all.set(key, value)
  return [...all]
}

/** A line that holds JSON is set out over several lines. */
function laidOut(line: string): string {
  if (line.length < 48 || !/^\s*[[{]/.test(line)) return line
  try {
    return JSON.stringify(JSON.parse(line), null, 2)
  } catch {
    return line
  }
}

const same = (a: Span, b: Span) => a.status === b.status && a.ms === b.ms && a.tokens?.in === b.tokens?.in && a.tokens?.out === b.tokens?.out && a.output.join('\n') === b.output.join('\n')

function Lines({ title, lines, none, faint }: { title: string; lines: string[]; none: string; faint?: boolean }) {
  return (
    <div className={`tr-io${faint ? ' is-was' : ''}`}>
      <h5>{title}</h5>
      {lines.length ? (
        <ol>
          {lines.map((line, i) => (
            <li key={i}>
              <code>{laidOut(line)}</code>
            </li>
          ))}
        </ol>
      ) : (
        <p>{none}</p>
      )}
    </div>
  )
}

/** What the window of a model call holds, as one bar and its parts. */
function Window({ parts }: { parts: Segment[] }) {
  return (
    <div className="tr-window">
      <h5>Context window</h5>
      <div className="tr-stack" aria-hidden="true">
        {parts.map((p, i) => (
          <i key={i} style={{ flexGrow: p.tokens, '--part': PART[p.part][1] } as CSSProperties} />
        ))}
      </div>
      <ul>
        {parts.map((p, i) => (
          <li key={i} style={{ '--part': PART[p.part][1] } as CSSProperties}>
            <span>{PART[p.part][0]}</span>
            <span>{count(p.tokens)} tokens</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Everything about one span: what went in, what came out, and what is recorded with it. */
function Detail({ span, was, depthName }: { span: Span; was?: Span; depthName?: string }) {
  const [label, Icon, color] = KINDS[span.kind]
  const attrs = attributes(span)
  const changed = was && !same(span, was)
  const ran = span.status !== 'removed' && span.status !== 'skipped'
  const facts: [string, string][] = [
    ['Starts at', time(span.start)],
    ['Takes', ran ? time(span.ms) : 'Did not run'],
    ...(span.tokens ? [['Tokens in', count(span.tokens.in)] as [string, string], ['Tokens out', count(span.tokens.out)] as [string, string]] : []),
    ...(span.tokens?.cached ? [['From cache', count(span.tokens.cached)] as [string, string]] : []),
    ...(depthName ? [['Inside', depthName] as [string, string]] : []),
  ]
  return (
    <div className="tr-detail mo-swap" style={{ '--kind': color } as CSSProperties}>
      <div className="tr-title">
        <span className="tr-icon" aria-hidden="true">
          <Icon size={16} />
        </span>
        <h4>{span.name}</h4>
        <span className="tr-kind">{label}</span>
        <span className={`tr-tag is-${span.status}`}>{STATUS[span.status]}</span>
      </div>
      {span.note && <p className={`tr-note is-${span.status}`}>{span.note}</p>}
      <dl className="tr-facts">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="tr-pair">
        <Lines title="Input" lines={span.input} none="Nothing was sent." />
        <Lines title="Output" lines={span.output} none={ran ? 'Nothing came back.' : 'No output. It did not run.'} />
      </div>
      {changed && (
        <div className="tr-pair">
          <p className="tr-was">
            In the whole run it took {time(was.ms)}
            {was.tokens ? ` and ${count(was.tokens.in + was.tokens.out)} tokens` : ''}.
          </p>
          {was.output.join('\n') !== span.output.join('\n') && <Lines title="Output in the whole run" lines={was.output} none="Nothing came back." faint />}
        </div>
      )}
      {span.context && span.context.length > 0 && <Window parts={span.context} />}
      {span.writes && span.writes.length > 0 && (
        <div className="tr-writes">
          <h5>Writes</h5>
          <ul>
            {span.writes.map((w, i) => (
              <li key={i}>
                <span className="tr-store">{w.store}</span>
                <code>{w.key}</code>
                <code>{w.value}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      {attrs.length > 0 && (
        <div className="tr-attrs">
          <h5>Attributes</h5>
          <dl>
            {attrs.map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}

/** A run as a tracing tool records it: a waterfall of spans, and the one that is chosen. */
export function TraceView({ run, at, onOpen, compare }: TraceViewProps) {
  const list = useRef<HTMLDivElement>(null)
  const byId = new Map(run.spans.map((s) => [s.id, s]))
  const was = new Map(compare?.spans.map((s) => [s.id, s]))
  const depthOf = (s: Span): number => (s.parent && byId.has(s.parent) ? 1 + depthOf(byId.get(s.parent)!) : 0)
  const shown = at >= 0 ? run.spans[Math.min(at, run.spans.length - 1)] : undefined

  // Work done before the request is its own group, on its own scale.
  const before = run.spans.filter((s) => s.offline)
  const request = run.spans.filter((s) => !s.offline)
  const groups = [
    { key: 'before', title: 'Done before the request', spans: before },
    { key: 'request', title: before.length ? 'The request' : '', spans: request },
  ].filter((g) => g.spans.length)
  const order = groups.flatMap((g) => g.spans.map((s) => run.spans.indexOf(s)))

  const move = (e: KeyboardEvent, i: number) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? order.length - 1 : step && order.indexOf(i) + step
    if (to === undefined || to < 0 || to >= order.length) return
    e.preventDefault()
    list.current?.querySelector<HTMLButtonElement>(`[data-span="${order[to]}"]`)?.focus()
    onOpen(order[to])
  }

  const tokens = run.tokens.in + run.tokens.out
  // A run that asks no model has nothing to count, so those two totals are left out rather than shown as 0.
  const hasTokens = tokens > 0 || (compare !== undefined && compare.tokens.in + compare.tokens.out > 0)
  const hasCalls = run.llmCalls > 0 || (compare !== undefined && compare.llmCalls > 0)
  const stats: [name: string, value: string, change: string, note?: string][] = [
    ['Total time', time(run.total), compare ? gap(run.total, compare.total, time) : ''],
  ]
  if (hasTokens) stats.push(['Tokens', count(tokens), compare ? gap(tokens, compare.tokens.in + compare.tokens.out, count) : '', tokens ? `${count(run.tokens.in)} in, ${count(run.tokens.out)} out${run.tokens.cached ? `, ${count(run.tokens.cached)} cached` : ''}` : undefined])
  if (hasCalls) stats.push(['Model calls', String(run.llmCalls), compare ? gap(run.llmCalls, compare.llmCalls, String) : ''])
  const off = run.spans.filter((s) => s.status !== 'ok').length

  return (
    <section className="bn-panel tr" data-guide="trace" data-guide-clear="" aria-label="Trace">
      <div className="bn-head">
        <h3>Trace</h3>
        <span>{at < 0 ? 'Nothing recorded yet' : `Span ${Math.min(at + 1, run.spans.length)} of ${run.spans.length}`}</span>
      </div>
      {!shown ? (
        <Placeholder state="idle" shape="rows" title="No trace yet" text="A run records every step here: how long it took, what it cost, and what went in and out." />
      ) : (
        <div className="mo-swap">
          <div className="tr-head">
            <dl>
              {stats.map(([name, value, change, note]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    <strong>
                      <Changed value={value} />
                    </strong>
                    {change && <span className="tr-delta">{change}</span>}
                    {note && <small>{note}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            <p>
              <span className={`tr-tag is-${off ? 'degraded' : 'ok'}`}>{off ? `${off} of ${run.spans.length} not as usual` : 'All spans OK'}</span>
              <span>{hasTokens ? 'Times and tokens are illustrative.' : 'Times are illustrative.'}</span>
            </p>
            {at >= run.spans.length - 1 && (
              <p className={`tr-result${run.ok ? '' : ' is-off'}`}>
                <b>Result</b> {run.result}
              </p>
            )}
          </div>

          <div className="tr-fall" ref={list}>
            {groups.map((g) => {
              const scale = Math.max(1, ...g.spans.map((s) => s.start + s.ms), ...g.spans.map((s) => (was.get(s.id)?.start ?? 0) + (was.get(s.id)?.ms ?? 0)))
              const end = Math.max(0, ...g.spans.map((s) => s.start + s.ms))
              return (
                <div key={g.key} className={`tr-group is-${g.key}`}>
                  <div className="tr-axis" aria-hidden="true">
                    <span>{g.title}</span>
                    <span className="tr-ticks">
                      <span>0</span>
                      <span>{time(scale / 2)}</span>
                      <span>{time(scale)}</span>
                    </span>
                  </div>
                  <ol aria-label={g.title ? `${g.title}, ${time(end)}` : 'Spans'}>
                    {g.spans.map((s) => {
                      const i = run.spans.indexOf(s)
                      const later = i > at
                      const [label, Icon, color] = KINDS[s.kind]
                      const old = was.get(s.id)
                      const moved = old && !same(s, old)
                      const ghost = moved && old.ms > 0 && (old.start !== s.start || old.ms !== s.ms)
                      const tokensOf = s.tokens ? s.tokens.in + s.tokens.out : 0
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            className={`tr-row is-${s.status}${later ? ' is-later' : ''}`}
                            style={{ '--kind': color, '--depth': depthOf(s) } as CSSProperties}
                            aria-current={s === shown ? 'true' : undefined}
                            data-span={i}
                            onClick={() => onOpen(i)}
                            onKeyDown={(e) => move(e, i)}
                          >
                            <span className="tr-name">
                              <span className="tr-icon" title={label}>
                                <Icon size={14} aria-hidden="true" />
                              </span>
                              <span className="visually-hidden">{label}: </span>
                              <span className="tr-op">{operationOf(s.name) in OPERATIONS ? <><b>{operationOf(s.name)}</b> {s.name.slice(operationOf(s.name).length + 1)}</> : s.name}</span>
                              {s.with && <span className="tr-beside">parallel</span>}
                            </span>
                            <span className="tr-track" aria-hidden="true">
                              {!later && ghost && <i className="tr-ghost" style={{ left: `${(old.start / scale) * 100}%`, width: `${(old.ms / scale) * 100}%` }} />}
                              {!later && !(ghost && s.ms === 0) && <i className="tr-bar" style={{ left: `min(${(s.start / scale) * 100}%, calc(100% - ${s.status === 'removed' || s.status === 'skipped' ? 14 : 3}px))`, width: `${(s.ms / scale) * 100}%` }} />}
                            </span>
                            <span className="tr-ms">{later ? '' : s.status === 'removed' || s.status === 'skipped' ? 'not run' : time(s.ms)}</span>
                            <span className="tr-tok">{!later && tokensOf > 0 ? `${count(tokensOf)} tok` : ''}</span>
                            <span className="tr-state">
                              {later ? (
                                <span className="visually-hidden">not reached yet</span>
                              ) : s.status === 'ok' && moved ? (
                                <span className="tr-tag is-changed">Changed</span>
                              ) : (
                                <span className={`tr-tag is-${s.status}`}>{STATUS[s.status]}</span>
                              )}
                            </span>
                            {!later && s.status !== 'ok' && s.note && <span className="tr-why">{s.note}</span>}
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )
            })}
          </div>

          <div aria-live="polite" aria-atomic="true" className="visually-hidden">
            {shown.name}, {STATUS[shown.status]}
          </div>
          <Detail key={`${shown.id} ${shown.status}`} span={shown} was={was.get(shown.id)} depthName={shown.parent ? byId.get(shown.parent)?.name : undefined} />
          {run.spans.some((s) => operationOf(s.name) in OPERATIONS) && (
            <p className="tr-spec">
              Span and attribute names follow the{' '}
              <a href={SPEC} target="_blank" rel="noreferrer">
                OpenTelemetry conventions for generative AI<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
              , which are still changing.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
