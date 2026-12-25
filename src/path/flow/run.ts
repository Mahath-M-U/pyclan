import type { FlowDef } from '../tasks/types'
import type { FlowRun, RunScript, Span, SpanDef, Status, Without } from './types'

/** Where a span sits in time, and where the last thing inside it ends. */
interface Timed {
  start: number
  end: number
}

/** A step of its own, apart from what is inside it. */
interface Own {
  span: Span
  /** The time it takes by itself. */
  ms: number
}

/** The order of a window that loses text: what was looked up goes first. */
const SHRINK = ['retrieved', 'history', 'tools', 'system', 'user']

/** The window of a call that was sent more or less than in the whole run. */
function windowOf(def: SpanDef, tokens: number): SpanDef['context'] {
  if (!def.context || !def.tokens || tokens === def.tokens.in) return def.context
  let over = def.tokens.in - tokens
  const parts = def.context.map((c) => ({ ...c }))
  if (over < 0) {
    const last = parts.filter((c) => c.part !== 'output').at(-1)
    if (last) last.tokens -= over
    return parts
  }
  for (const part of SHRINK) {
    for (const c of parts) {
      if (c.part !== part || over <= 0) continue
      const cut = Math.min(c.tokens, over)
      c.tokens -= cut
      over -= cut
      // Its text would claim something that is no longer all there.
      delete c.text
    }
  }
  return parts.filter((c) => c.tokens > 0)
}

/** Says for every span whether it ran, and with what. */
function statuses(script: RunScript, removed: number | undefined): Span[] {
  /** Keys that something has provided, and keys that are missing or cannot be trusted. */
  const good = new Set<string>()
  const bad = new Set<string>()
  /** The lines each untrusted key would have carried, so they are not shown as received. */
  const gone = new Map<string, { from: string; lines: string[] }>()
  const spoil = (def: SpanDef) => {
    for (const key of def.gives ?? []) gone.set(key, { from: def.name, lines: def.output })
  }

  return script.spans.map((def): Span => {
    if (def.stage === removed) {
      for (const key of def.gives ?? []) if (!good.has(key)) bad.add(key)
      spoil(def)
      return { ...def, start: 0, ms: 0, tokens: undefined, context: undefined, writes: undefined, output: [], status: 'removed', note: 'Taken out of the run.' }
    }

    const missing = (def.needs ?? []).filter((key) => bad.has(key))
    if (!missing.length) {
      for (const key of def.gives ?? []) {
        bad.delete(key)
        gone.delete(key)
        good.add(key)
      }
      return { ...def, start: 0, status: 'ok' }
    }

    const without: Without | undefined = missing.map((key) => def.without?.[key]).find(Boolean)
    const status: Status = without?.status ?? 'skipped'
    const ran = status !== 'skipped'
    const lost = new Set(missing.flatMap((key) => gone.get(key)?.lines ?? []))
    const from = [...new Set(missing.map((key) => gone.get(key)?.from ?? key))].join(', ')
    const input = without?.input ?? [...new Set(def.input.map((line) => (lost.has(line) ? `(nothing arrived from ${from})` : line)))]
    for (const key of def.gives ?? []) {
      bad.add(key)
      good.delete(key)
    }
    spoil(def)
    const tokens = ran ? (without?.tokens ?? def.tokens) : undefined
    return {
      ...def,
      start: 0,
      status,
      note: without?.note ?? `Not run. It needs what ${from} did not hand on.`,
      input,
      output: without?.output ?? [],
      ms: ran ? (without?.ms ?? def.ms) : (without?.ms ?? 0),
      tokens,
      context: ran ? windowOf(def, tokens?.in ?? def.tokens?.in ?? 0) : undefined,
      writes: without?.writes,
    }
  })
}

/**
 * Sets when each span starts and how long it lasts. Siblings run one after
 * another unless one starts `with` another, and a parent lasts as long as what
 * is inside it. Work done before the request has a clock of its own.
 */
function place(spans: Span[]): number {
  const byId = new Map<string, Own>(spans.map((span) => [span.id, { span, ms: span.ms }]))
  const offline = (s: Span): boolean => !!(s.offline || (s.parent && byId.has(s.parent) && offline(byId.get(s.parent)!.span)))
  for (const span of spans) span.offline = offline(span)

  const groups = new Map<string, Own[]>()
  for (const span of spans) {
    const key = span.parent && byId.has(span.parent) ? span.parent : span.offline ? ':offline' : ':request'
    groups.set(key, [...(groups.get(key) ?? []), byId.get(span.id)!])
  }

  const lay = (list: Own[], from: number): number => {
    const done = new Map<string, Timed>()
    let cursor = from
    for (const { span, ms } of list) {
      // A step that starts with another one starts where that one did.
      const beside = span.with ? (done.get(span.with)?.start ?? byId.get(span.with)?.span.start) : undefined
      const start = beside ?? cursor
      span.start = start
      const inside = groups.get(span.id)
      const last = inside ? lay(inside, start) : start
      span.ms = span.status === 'removed' ? 0 : Math.max(ms, last - start)
      const end = Math.max(start + span.ms, last)
      done.set(span.id, { start, end })
      cursor = Math.max(cursor, end)
    }
    return cursor
  }

  const request = lay(groups.get(':request') ?? [], 0)
  const before = lay(groups.get(':offline') ?? [], 0)
  return groups.has(':request') ? request : before
}

/**
 * Works out one run, whole or without the stage at `removed`. The spans come
 * back in the order of the script, which is the order a player steps through.
 * Time, tokens and model calls are those of the request: what was done before
 * it is not counted, unless that is all there is.
 */
export function runFlow(script: RunScript, removed?: number): FlowRun {
  const spans = statuses(script, removed)
  const result = removed === undefined ? script.answer : (script.lost[removed] ?? script.answer)

  // Where the answer is quoted by an outer step, it has to say what the run really ended with.
  if (result !== script.answer) {
    for (const span of spans) {
      if (span.status !== 'ok' || !span.output.includes(script.answer)) continue
      span.output = span.output.map((line) => (line === script.answer ? result : line))
      span.status = 'degraded'
      span.note = 'It ran, but what it hands back is no longer the same.'
    }
  }

  const total = place(spans)
  const online = spans.some((s) => !s.offline)
  const counted = spans.filter((s) => !online || !s.offline)
  const sum = (part: 'in' | 'out' | 'cached') => counted.reduce((n, s) => n + (s.tokens?.[part] ?? 0), 0)
  return {
    spans,
    total,
    tokens: { in: sum('in'), out: sum('out'), cached: sum('cached') },
    llmCalls: counted.filter((s) => s.kind === 'llm' && s.status !== 'removed' && s.status !== 'skipped').length,
    result,
    ok: spans.every((s) => s.status === 'ok') && result === script.answer,
  }
}

/** The tiles a diagram lights, fills in and takes out. */
export interface Drive {
  now: string[]
  past: string[]
  out: string[]
  /** The run is over and its result has arrived. */
  done?: boolean
}

const LETTERS = [...'abcdef']

/**
 * What the diagram shows while the run stands at span `at`, or -1 before it.
 * Tiles are named by stage and place, as in "2.b"; the blueprint diagram knows
 * these names too.
 */
export function driveOf(run: FlowRun, at: number): Drive {
  const tile = (s: Span) => (s.tile === undefined ? [] : [`${s.stage + 1}.${LETTERS[s.tile]}`])
  const ran = (s: Span) => s.status !== 'removed' && s.status !== 'skipped'
  const here = run.spans[at]
  // What started at the same moment is at work at the same moment, within one stage.
  const together = here ? run.spans.filter((s) => s === here || (s.stage === here.stage && (s.with === here.id || here.with === s.id))) : []
  const now = [...new Set(together.filter(ran).flatMap(tile))]
  // A stage that was taken out loses every part, also the ones without a span.
  const out = [...new Set(run.spans.filter((s) => s.status === 'removed').map((s) => s.stage))].flatMap((stage) => LETTERS.map((l) => `${stage + 1}.${l}`))
  const past = [...new Set(run.spans.slice(0, Math.max(0, at)).filter(ran).flatMap(tile))].filter((id) => !now.includes(id))
  return { now, past, out }
}

/** A plain run for a workflow that has no script: one step of code for each stage, saying only what the flow says. */
export function plainScript(flow: FlowDef): RunScript {
  const { stages } = flow
  const first = flow.sample ?? flow.start
  const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
  const outputOf = (i: number) => stages[i].example?.split(' | ') ?? [stages[i].what]
  return {
    request: first,
    answer: flow.end,
    spans: stages.map((s, i): SpanDef => ({
      id: `s${i + 1}`,
      stage: i,
      kind: 'code',
      name: s.name,
      ms: 100,
      input: i ? outputOf(i - 1) : [first],
      output: outputOf(i),
      attrs: [['does', s.what], ...(s.parts ? [['uses', s.parts] as [string, string]] : [])],
      needs: i ? [`step ${i}`] : undefined,
      gives: [`step ${i + 1}`],
      without: i
        ? {
            [`step ${i}`]: {
              status: 'degraded',
              input: ['(an earlier stage did not hand on its result)'],
              output: ['It works with less than it needs. What it hands on is incomplete.'],
              note: `It ran without all of what comes before ${s.name}.`,
            },
          }
        : undefined,
    })),
    lost: stages.map((s) => `It still ends with “${flow.end}”, but this never happened: ${lower(s.what)}`),
  }
}
