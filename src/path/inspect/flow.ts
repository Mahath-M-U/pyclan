import type { Drive } from '../flow/run'
import type { FlowRun, RunScript, Segment, Span, SpanKind } from '../flow/types'
import type { FlowDef } from '../tasks/types'
import { markChanges } from './changes'
import type { InspectGroup, InspectRow } from './types'

/** The script made from the flow alone, for a workflow that has none written. It has no tokens, calls or memory to show. */
export const isPlain = (script: RunScript, flow: FlowDef) => script.spans.every((s) => s.kind === 'code' && s.name === flow.stages[s.stage]?.name)

const PARTS: [Segment['part'], string][] = [
  ['system', 'Instructions'],
  ['tools', 'Tool definitions'],
  ['history', 'History'],
  ['retrieved', 'Retrieved text'],
  ['user', 'User message'],
  ['output', 'Answer'],
]

const CALLS: SpanKind[] = ['tool', 'retrieval', 'http', 'db', 'queue', 'rerank', 'embedding']

const count = (n: number) => n.toLocaleString('en-US')
const ran = (s: Span) => s.status !== 'removed' && s.status !== 'skipped'

/** The model's window in the picture: room to spare over the largest call of the run. */
const windowOf = (run: FlowRun) => {
  // Only calls with a window count: indexing a whole manual is not one request.
  const largest = Math.max(0, ...run.spans.map((s) => s.context?.reduce((n, c) => n + c.tokens, 0) ?? 0))
  return Math.max(8000, Math.ceil((largest * 1.3) / 4000) * 4000)
}

function contextGroup(run: FlowRun, seen: Span[]): InspectGroup {
  const call = seen.findLast((s) => s.context?.length)
  const used = PARTS.filter(([part]) => run.spans.some((s) => s.context?.some((c) => c.part === part)))
  const of = (part: Segment['part']) => call?.context?.filter((c) => c.part === part) ?? []
  const sum = (part: Segment['part']) => of(part).reduce((n, c) => n + c.tokens, 0)
  const size = windowOf(run)
  return {
    id: 'context',
    title: 'Context',
    empty: 'No model call yet. The window fills when the model is called.',
    bar: call ? { total: size, unit: 'tokens', parts: used.map(([part, label]) => ({ label, value: sum(part) })) } : undefined,
    rows: call
      ? [
          ...used.flatMap(([part, label]): InspectRow[] => {
            if (!of(part).length) return []
            const text = of(part).some((c) => c.text)
            const value = text ? of(part).map((c) => c.text ?? `${count(c.tokens)} tokens`).join('\n') : `${count(sum(part))} tokens`
            // A part with no text has its size as its value, so there is no second line to say it again.
            return [{ key: label, value, code: text, note: text ? `${count(sum(part))} tokens` : undefined }]
          }),
          { key: 'Window size', value: `${count(size)} tokens`, note: 'Illustrative.' },
        ]
      : [],
  }
}

/** What has been said: to and from the model where there is one, and otherwise what each step handed on. */
function messageGroup(script: RunScript, run: FlowRun, seen: Span[], over: boolean): InspectGroup {
  const talks = run.spans.some((s) => s.kind === 'llm')
  const rows: InspectRow[] = seen.length ? [{ key: talks ? 'User' : 'Request', value: script.request }] : []
  for (const s of seen) {
    if (!ran(s) || s.kind === 'agent') continue
    if (talks) {
      if (s.kind === 'llm') rows.push({ key: 'Sent to the model', value: s.input.join('\n'), code: true }, { key: 'Model replied', value: s.output.join('\n'), code: true })
      else if (s.kind === 'human') rows.push({ key: 'Person', value: s.output.join('\n') })
    } else rows.push({ key: s.name, value: s.output.join('\n') })
  }
  if (over) rows.push({ key: 'Answer', value: run.result, tone: 'main' })
  return { id: 'messages', title: talks ? 'Messages' : 'Data passed', empty: 'Nothing has been sent yet.', rows }
}

function callGroup(seen: Span[]): InspectGroup {
  return {
    id: 'calls',
    title: 'Tool calls',
    empty: 'No call yet.',
    rows: seen
      .filter((s) => CALLS.includes(s.kind))
      .map((s) => ({
        key: s.name,
        value: ran(s) ? s.output.join('\n') : 'Did not run',
        code: true,
        tone: ran(s) && s.status !== 'error' ? undefined : ('bad' as const),
        note: s.input[0] ? `Sent: ${s.input[0]}` : undefined,
      })),
  }
}

function stateGroup(flow: FlowDef, run: FlowRun, seen: Span[]): InspectGroup {
  const writes = run.spans.some((s) => s.writes?.length)
  const last = seen.at(-1)
  const rows: InspectRow[] = []
  if (last) {
    const stages = new Set(run.spans.map((s) => s.stage))
    const finished = [...stages].filter((i) => run.spans.findLastIndex((s) => s.stage === i) < seen.length).length
    rows.push({ key: 'Now', value: flow.stages[last.stage]?.name ?? last.name, tone: 'main' }, { key: 'Stages finished', value: `${finished} of ${stages.size}` })
    const tokens = seen.reduce((n, s) => n + (s.offline ? 0 : (s.tokens?.in ?? 0) + (s.tokens?.out ?? 0)), 0)
    if (run.tokens.in + run.tokens.out) rows.push({ key: 'Tokens so far', value: count(tokens), note: 'Illustrative.' })
    if (run.llmCalls) rows.push({ key: 'Model calls so far', value: String(seen.filter((s) => !s.offline && s.kind === 'llm' && ran(s)).length) })
  }
  /** A later write to the same place takes the earlier one's place. */
  const held = new Map<string, string>()
  for (const s of seen) for (const w of s.writes ?? []) held.set(`${w.store}: ${w.key}`, w.value)
  rows.push(...[...held].map(([key, value]) => ({ key, value, code: true })))
  return { id: 'state', title: writes ? 'Memory' : 'State', empty: 'Nothing is held yet.', rows }
}

/** What the run holds once span `at` is done. Only the parts that this run ever fills are drawn. */
function groupsAt(flow: FlowDef, script: RunScript, run: FlowRun, at: number): InspectGroup[] {
  const seen = run.spans.slice(0, at + 1)
  return [
    ...(run.spans.some((s) => s.context?.length) ? [contextGroup(run, seen)] : []),
    messageGroup(script, run, seen, at >= run.spans.length - 1),
    ...(run.spans.some((s) => CALLS.includes(s.kind)) ? [callGroup(seen)] : []),
    stateGroup(flow, run, seen),
  ]
}

/** The Inspector's groups at span `at`, with what that span added or changed marked. */
export function flowGroups(flow: FlowDef, script: RunScript, run: FlowRun, at: number): InspectGroup[] {
  return markChanges(at < 0 ? undefined : groupsAt(flow, script, run, at - 1), groupsAt(flow, script, run, at))
}

/**
 * A run whose spans name no tile still moves the diagram: every part of the
 * stage at work is lit, and the stages before it are done.
 */
export function stageDrive(drive: Drive, run: FlowRun, at: number): Drive {
  if (run.spans.some((s) => s.tile !== undefined) || at < 0) return drive
  const tiles = (stage: number) => [...'abcdef'].map((l) => `${stage + 1}.${l}`)
  const here = run.spans[at].stage
  const past = [...new Set(run.spans.slice(0, at).filter(ran).map((s) => s.stage))].filter((s) => s !== here)
  return { now: run.spans[at].status === 'removed' ? [] : tiles(here), past: past.flatMap(tiles), out: drive.out }
}
