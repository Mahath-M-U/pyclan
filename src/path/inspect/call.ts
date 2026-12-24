import { callTrace, DEFAULT_CALL } from '../../integration/callTrace'
import type { CallSettings, Place } from '../../integration/callTrace'
import type { StyleId } from '../../integration/data'
import { planFor } from '../../integration/plan'
import type { LayerId, Plan } from '../../integration/plan'
import { styleTrace } from '../../integration/styleTraces'
import type { Trace, TraceStep, Wire } from '../../lib/trace'
import { markChanges } from './changes'
import type { InspectGroup, InspectRow } from './types'

/**
 * What the connect and style benches show of one call: the payload at each
 * point, what the system that refuses says, and over an outage what waits,
 * what is tried again and what is set aside. Messages and status codes come
 * from the integration traces. Clocks and counts are illustrative.
 */

/** Sample tokens in the traces are cut short already. Here they are named instead, so none reads as real. */
export const scrub = (line: string) => line.replace(/(eyJ|ya29\.|AKIA|ASIA|IQoJ|sk_live_|demo_key_|RVNE|AQEB|k3J9)[\w.+/=-]*(…[\w.=-]*)?/g, '<made-up token>')

const wireName = (w: Wire) => (w.from === w.to ? `${w.tag}, inside ${w.from}` : `${w.tag}: ${w.from} to ${w.to}`)

/** Each message as a row: who sent it to whom, its status, and its lines. */
export const wireRows = (wires: Wire[]): InspectRow[] =>
  wires.map((w) => ({ key: w.code ? `${wireName(w)} · ${w.code}` : wireName(w), value: w.lines.map(scrub).join('\n'), code: true, tone: w.tone === 'bad' ? 'bad' : undefined }))

/* ------------------------------------------------------------------ Connect: one call, layer by layer */

export interface CallStop {
  /** The status that comes back, such as 403 Forbidden, or No answer. */
  code: string
  /** Who says it. */
  by: string
  /** Where the system refuses, which can be later than the layer that is wrong. */
  at?: Place
  body: string[]
}

const call = (p: Plan, fault: CallSettings['fault']) => callTrace(p, { ...DEFAULT_CALL, fault })

/** What a system answers when one layer of the route is wrong. */
export function callStop(p: Plan, layer: LayerId): CallStop | undefined {
  if (layer === 'watch') return
  const step = call(p, layer).steps.find((s) => s.tone === 'bad')
  const wire = step?.wires.at(-1)
  return step && wire ? { code: step.code ?? 'Error', by: wire.from, at: step.at as Place, body: wire.lines.map(scrub) } : undefined
}

/** A case brings its own evidence, so what the bench says agrees with it. */
export function evidenceStop(e: { label: string; text: string }): CallStop {
  const status = e.text.match(/\b([45]\d\d)\b( [A-Z][a-z]+)?/)
  return { code: status ? status[0] : /timed out/i.test(e.text) ? 'No answer' : 'Error', by: e.label, body: e.text.split('\n') }
}

/** Whether sending it again can help, and what that looks like. */
export function retryRows(code?: string): InspectRow[] {
  if (!code) return [{ key: 'Tries', value: '1. It passed, so there is nothing to send again.', tone: 'good' }]
  const later = /^(429|5\d\d)/.test(code)
  if (later || /no answer/i.test(code))
    return [
      { key: 'Try 1', value: code, tone: 'bad' },
      { key: 'Try 2, after 1 s', value: code, tone: 'bad' },
      { key: 'Try 3, after 2 s', value: code, tone: 'bad', note: 'Illustrative pauses. Add a random part, so callers do not all come back at once.' },
      { key: 'Worth a retry?', value: later ? 'Yes, with growing pauses. Wait as long as Retry-After says.' : 'Only for a passing fault. A missing route fails every time.' },
      { key: 'After the last try', value: 'The caller gives up. Nothing keeps the work for later.' },
    ]
  return [
    { key: 'Try 1', value: code, tone: 'bad' },
    { key: 'Worth a retry?', value: 'No. The same request gets the same answer until the cause is repaired.', tone: 'main' },
  ]
}

interface LayerLook {
  layer: LayerId
  /** Set when the call stops at this layer. */
  stop?: CallStop
  /** Say why and how to repair it. Left out where that would answer a question of the lesson. */
  explain?: boolean
  /** Why the payload is not shown. */
  closed?: string
}

/** The state of one layer of a route: what crosses it, what comes back, and whether to try again. */
export function layerState(p: Plan, { layer, stop, explain, closed }: LayerLook): InspectGroup[] {
  const l = p.layers.find((x) => x.id === layer)!
  const steps = call(p, 'none').steps.filter((s) => (layer === 'watch' ? s.at === 'watch' : s.at === layer))
  const wires = steps.flatMap((s) => s.wires)
  // Where the call stops, the success the healthy route would get never happened: show what went out, then the refusal.
  const sent: InspectRow[] = stop
    ? [...wireRows(wires.filter((w) => !w.code)), { key: `Refused by ${stop.by} · ${stop.code}`, value: stop.body.join('\n'), code: true, tone: 'bad' }]
    : wireRows(wires)
  const answered = steps.at(-1)?.code
  const answer: InspectRow[] = stop
    ? [
        { key: 'Status', value: stop.code, tone: 'bad' },
        { key: 'Said by', value: stop.by },
        { key: 'Body', value: stop.body.join('\n'), code: true },
        ...(explain
          ? ([
              { key: 'What you see', value: l.fail.sign },
              { key: 'Usual cause', value: l.fail.cause },
              { key: 'Repair', value: l.fail.fix },
            ] satisfies InspectRow[])
          : []),
      ]
    : closed
      ? []
      : [{ key: 'Status', value: answered ?? 'Passed', tone: 'good' }, ...(steps.at(-1) ? [{ key: 'What happened', value: steps.at(-1)!.title }] : [])]
  return [
    {
      id: 'payload',
      title: 'Payload',
      empty: closed ?? `Nothing extra is sent for “${l.name}”. ${l.what}`,
      rows: closed ? [] : sent,
    },
    { id: 'answer', title: 'Answer', empty: closed ?? 'No answer to show.', rows: answer },
    { id: 'retries', title: 'Retries', empty: closed ?? 'Nothing to retry.', rows: closed && !stop ? [] : retryRows(stop?.code) },
  ]
}

/* ------------------------------------------------------------------ Styles: one change, and an outage */

export interface Moment {
  clock: string
  /** Which of the three places on the road it is at. */
  where: 0 | 1 | 2
  title: string
  text: string
  code?: string
  tone: 'ok' | 'warn' | 'bad'
  wires: Wire[]
  /** What is counted over time, such as orders waiting. */
  count: number
  waiting: number
  delivered: number
  failed: number
  /** Tries made at this moment: when, and what came back. */
  tries?: [string, string][]
  /** A message that is set aside at this moment. */
  dead?: [string, string]
  /** The place that is down at this moment. */
  down?: 1 | 2
}

export interface StyleRun {
  road: [name: string, what: string][]
  /** What the bars over time count. Absent when nothing is down. */
  chart?: string
  moments: Moment[]
  /** Something stands between the two that can keep what waits. */
  holds: boolean
  /** What the queue tab says while nothing waits. */
  queue: string
  /** What the dead letter tab says while nothing is in it. */
  dead: string
  /** How this style tries again. */
  retry: InspectRow[]
  /** What is waiting is called this. */
  unit: string
}

type Counts = Partial<Pick<Moment, 'waiting' | 'delivered' | 'failed' | 'tries' | 'dead' | 'down' | 'code' | 'tone' | 'title' | 'text' | 'wires'>>

/** A moment built on a step of a trace, with the clock and the counts that this run adds. */
const at = (step: TraceStep, clock: string, where: 0 | 1 | 2, more: Counts = {}): Moment => ({
  clock,
  where,
  title: step.title,
  text: step.text,
  code: step.code,
  tone: step.tone === 'info' ? 'ok' : step.tone,
  wires: step.wires,
  count: 0,
  waiting: 0,
  delivered: 0,
  failed: 0,
  ...more,
})

/** A moment that no trace has: what goes on around the one change that is followed. */
const then = (clock: string, where: 0 | 1 | 2, title: string, text: string, more: Counts = {}): Moment => ({ clock, where, title, text, tone: 'ok', wires: [], count: 0, waiting: 0, delivered: 0, failed: 0, ...more })

const counted = (moments: Moment[], of: 'waiting' | 'failed') => moments.map((m) => ({ ...m, count: m[of] }))

const NONE = 'Nothing is down, so nothing is tried twice.'
const rows = (...pairs: [string, string][]): InspectRow[] => pairs.map(([key, value]) => ({ key, value }))

/** The two ends of the four styles that are one record from the shop to the ERP. */
const shopPlan = (read: boolean) => planFor('gcp-run', 'sap-s4cloud', { access: read ? 'read' : 'write' })!

const ROAD = (middle: string, what: string): StyleRun['road'] => [
  ['The shop', 'Cloud Run'],
  [middle, what],
  ['The ERP', 'SAP S/4HANA Cloud'],
]

/** The steps of a callTrace that carry the record. Signing in and the network belong to the connect lessons. */
function parts(style: CallSettings['style'], fault: CallSettings['fault'] = 'none', read = false) {
  const t: Trace = callTrace(shopPlan(read), { ...DEFAULT_CALL, style, fault })
  const of = (place: Place) => t.steps.filter((s) => s.at === place)
  return { start: t.steps[0], send: of('entry')[0], to: of('to'), middle: of('middle'), from: of('from') }
}

function api(down: boolean): StyleRun {
  const up = parts('api', 'none', true)
  const run: Omit<StyleRun, 'moments'> = {
    road: ROAD('A direct call', 'HTTPS'),
    queue: 'There is no queue. A direct call has nowhere to wait.',
    dead: 'There is no dead letter queue. A call that fails is gone, unless the caller keeps it.',
    retry: rows(['Who tries again', 'The caller itself'], ['How long it can wait', 'Seconds. Somebody is looking at the screen.']),
    holds: false,
    unit: 'call',
  }
  if (!down)
    return {
      ...run,
      retry: rows(['Tries', NONE]),
      moments: [
        at(up.start, '10:00:00.00', 0, { title: 'The shop asks and waits', waiting: 1 }),
        at(up.send, '10:00:00.05', 1, { waiting: 1 }),
        at(up.to[0], '10:00:00.40', 2, { waiting: 1 }),
        then('10:00:00.45', 0, 'The shop has its answer', 'The data is as current as this moment. Nothing was copied, and nothing is stored in between.', { delivered: 1, code: up.to[0].code, wires: up.to[0].wires }),
      ],
    }
  const bad = parts('api', 'down', true)
  return {
    ...run,
    chart: 'Calls that failed',
    moments: counted(
      [
        at(bad.send, '10:00:00', 1, { waiting: 1, down: 2 }),
        at(bad.to[0], '10:00:00', 2, { waiting: 1, down: 2, tries: [['Try 1, 10:00:00', bad.to[0].code!]] }),
        at(bad.from[0], '10:00:03', 0, { failed: 1, down: 2, tries: [['Try 2, 10:00:01', bad.to[0].code!], ['Try 3, 10:00:03', bad.to[0].code!]] }),
        then('10:10:00', 0, 'More customers ask, and get the same', 'Every call waits for its timeout or its error. The shop is only as available as the ERP.', { failed: 4, down: 2, tone: 'bad', code: 'Failed', wires: bad.to[0].wires }),
        then('10:20:00', 0, 'Still nobody can be answered', 'An outage of an hour is longer than any caller can wait. Show an error, or an older copy with its date.', { failed: 9, down: 2, tone: 'bad', code: 'Failed', wires: bad.to[0].wires }),
        then('10:40:00', 2, 'The ERP is back', 'New calls work again. The calls that failed do not come back by themselves.', { failed: 9, delivered: 1, code: up.to[0].code, wires: up.to[0].wires }),
      ],
      'failed',
    ),
  }
}

function events(down: boolean): StyleRun {
  const up = parts('events')
  const run: Omit<StyleRun, 'moments'> = {
    road: ROAD('A queue', 'Pub/Sub'),
    queue: 'The queue is empty.',
    dead: 'Nothing is set aside. A message lands here after its last allowed try.',
    retry: rows(['Who tries again', 'The queue hands the message out again'], ['Pauses', 'Grow after each failure'], ['Watch', 'Allow enough tries to outlast an outage, or good messages are set aside']),
    holds: true,
    unit: 'order',
  }
  const [publish, take, done] = up.middle
  if (!down)
    return {
      ...run,
      retry: rows(['Tries', NONE]),
      moments: [
        at(publish, '10:00:00.0', 1, { waiting: 1, text: `${publish.text} The shop goes on with its work.` }),
        at(take, '10:00:00.3', 1, { waiting: 1 }),
        at(up.send, '10:00:00.4', 2, { waiting: 1 }),
        at(up.to[0], '10:00:01.1', 2, { waiting: 1 }),
        at(done, '10:00:01.2', 1, { delivered: 1 }),
      ],
    }
  const bad = parts('events', 'down')
  const wrong = parts('events', 'invalid')
  const [, , waits, after] = bad.middle
  return {
    ...run,
    chart: 'Orders waiting in the queue',
    moments: counted(
      [
        at(publish, '10:00:00', 1, { waiting: 1, down: 2, text: 'The shop publishes the order and goes on at once. It does not know that the ERP is down.' }),
        at(bad.to[0], '10:00:01', 2, { waiting: 1, down: 2, tries: [['Try 1, 10:00:01', bad.to[0].code!]] }),
        at(waits, '10:00:03', 1, { waiting: 1, down: 2, tries: [['Try 2, 10:00:03', bad.to[0].code!]] }),
        then('10:10:00', 1, 'More orders arrive, and the queue fills', 'The shop takes orders as before. Each one is stored until the ERP can take it. One of them has a product number that the ERP does not know.', { waiting: 4, down: 2, tone: 'warn', code: 'Waiting', tries: [['Try 6, 10:10', bad.to[0].code!]], wires: publish.wires }),
        then('10:30:00', 1, 'The queue is long, and nothing is lost', 'The number to watch is the age of the oldest message. It says how far behind the ERP is.', { waiting: 10, down: 2, tone: 'warn', code: 'Waiting', tries: [['Try 8, 10:30', bad.to[0].code!]] }),
        at(bad.to[1], '10:40:00', 2, { title: 'The ERP is back, and the next try works', waiting: 9, delivered: 1, tries: [['Try 9, 10:40', bad.to[1].code!]] }),
        at(after, '10:41:00', 1, { title: 'The queue drains', text: 'The worker takes a few at a time, so the ERP is not flooded. Order can change on the way, so each order is booked by its own key.', waiting: 1, delivered: 9 }),
        at(wrong.middle[2], '10:42:00', 1, { delivered: 9, dead: ['order 2044', `${wrong.to[0].code}: unknown product number`], tries: [['Order 2044, try 5 of 5', wrong.to[0].code!]], wires: [...wrong.to[0].wires, ...wrong.middle[2].wires] }),
      ],
      'waiting',
    ),
  }
}

function cdc(down: boolean): StyleRun {
  const up = parts('cdc')
  const run: Omit<StyleRun, 'moments'> = {
    road: ROAD('A change log', 'Replication tool'),
    queue: 'The reader is up to date with the log.',
    dead: 'Change capture has no dead letter queue. A change that fails holds up the ones behind it.',
    retry: rows(['Who tries again', 'The replication tool, from its saved position'], ['How long it can wait', 'As long as the source keeps its log']),
    holds: true,
    unit: 'change',
  }
  const [log, moved] = up.middle
  if (!down)
    return {
      ...run,
      retry: rows(['Tries', NONE]),
      moments: [at(log, '10:00:00', 1, { waiting: 1 }), at(up.send, '10:00:05', 2, { waiting: 1 }), at(up.to[0], '10:01:00', 2, { waiting: 1 }), at(moved, '10:01:00', 1, { delivered: 1 })],
    }
  const bad = parts('cdc', 'down')
  const [, waits, caught] = bad.middle
  return {
    ...run,
    chart: 'Changes not yet applied',
    moments: counted(
      [
        at(log, '10:00:00', 1, { waiting: 1, down: 2 }),
        at(bad.to[0], '10:00:05', 2, { waiting: 1, down: 2, tries: [['Try 1, 10:00:05', bad.to[0].code!]] }),
        at(waits, '10:01:00', 1, { waiting: 1, down: 2, tries: [['Try 2, 10:01', bad.to[0].code!]] }),
        then('10:10:00', 0, 'Changes keep being committed', 'The shop works as before. Every change adds to the log, and the reader falls further behind.', { waiting: 4, down: 2, tone: 'warn', code: 'Behind', wires: log.wires }),
        then('10:30:00', 1, 'The log keeps growing', 'Watch how far behind the reader is, and how long the source keeps its log. Past that time, changes are gone.', { waiting: 10, down: 2, tone: 'warn', code: 'Behind' }),
        at(bad.to[1], '10:40:00', 2, { title: 'The ERP is back, and the next try works', waiting: 9, delivered: 1, tries: [['Try 3, 10:40', bad.to[1].code!]] }),
        at(caught, '10:42:00', 1, { title: 'The reader catches up', text: 'The changes are applied in the order they were made, and the saved position moves to the end of the log.', delivered: 10 }),
      ],
      'waiting',
    ),
  }
}

function batch(down: boolean): StyleRun {
  const up = parts('batch')
  const run: Omit<StyleRun, 'moments'> = {
    road: ROAD('A nightly file', 'Load job'),
    queue: 'No rows are waiting.',
    dead: 'A batch has no dead letter queue. The file is kept, and the run is started again.',
    retry: rows(['Who tries again', 'The job scheduler, or a person'], ['What is repeated', 'The whole run, from the same file']),
    holds: true,
    unit: 'row',
  }
  const [extract, totals] = up.middle
  const saved = then('10:00:00', 0, 'An order is saved', 'Nothing else happens. The order waits in the shop’s table for the nightly run.', { waiting: 1, code: 'Saved' })
  if (!down)
    return {
      ...run,
      retry: rows(['Tries', NONE]),
      moments: [saved, at(extract, '02:00:00', 1, { waiting: 41667 }), at(up.to[0], '02:10:00', 2, { waiting: 41667 }), at(totals, '02:20:00', 1, { delivered: 41667 })],
    }
  const bad = parts('batch', 'down')
  const [, again, done] = bad.middle
  return {
    ...run,
    chart: 'Rows not yet in the ERP',
    moments: counted(
      [
        { ...saved, down: undefined },
        at(extract, '02:00:00', 1, { waiting: 41667, down: 2 }),
        at(bad.to[0], '02:10:00', 2, { waiting: 41667, down: 2, title: 'The load fails', tries: [['Run 1, 02:10', bad.to[0].code!]] }),
        at(again, '02:11:00', 1, { waiting: 41667, down: 2, text: `${again.text} The users of the ERP see yesterday’s orders until then.` }),
        at(bad.to[1], '06:00:00', 2, { title: 'The second run works', waiting: 41667, tries: [['Run 2, 06:00', bad.to[1].code!]] }),
        at(done, '06:12:00', 1, { delivered: 41667 }),
      ],
      'waiting',
    ),
  }
}

function ipaas(down: boolean): StyleRun {
  const steps = styleTrace('ipaas', down ? 'down' : 'none').steps
  const run: Omit<StyleRun, 'moments'> = {
    road: [
      ['The shop', 'Web shop'],
      ['An integration platform', 'SAP Integration Suite'],
      ['The ERP', 'SAP S/4HANA'],
    ],
    queue: 'No message is waiting in the platform.',
    dead: 'No failed message. The platform parks what it cannot deliver, with its content and its error.',
    retry: rows(['Who tries again', 'The integration flow'], ['Pauses', 'As the flow is set up'], ['Where you see it', 'In the message monitor']),
    holds: true,
    unit: 'order',
  }
  const [shop, stored, names, mapped] = steps
  const first = [at(shop, '10:00:00.0', 0, { waiting: 0 }), at(stored, '10:00:00.2', 1, { waiting: 1 }), at(names, '10:00:00.4', 1, { waiting: 1 }), at(mapped, '10:00:00.6', 1, { waiting: 1 })]
  if (!down) return { ...run, retry: rows(['Tries', NONE]), moments: [...first, at(steps[4], '10:00:01.5', 2, { delivered: 1 }), at(steps[5], '10:00:01.8', 1, { delivered: 1 })] }
  const [retry, created] = [steps[4], steps[5]]
  const parked = styleTrace('ipaas', 'mapping').steps.at(-1)!
  return {
    ...run,
    chart: 'Orders waiting in the platform',
    moments: counted(
      [
        ...first.map((m) => ({ ...m, down: 2 as const })),
        at(retry, '10:00:01', 2, { waiting: 1, down: 2, tries: [['Try 1, 10:00:01', '503 Service Unavailable']] }),
        then('10:05:00', 1, 'More orders arrive and wait', 'The shop gets its quick yes each time. The platform holds the orders and tries again with pauses.', { waiting: 6, down: 2, tone: 'warn', code: 'Waiting', tries: [['Try 4, 10:05', '503 Service Unavailable']], wires: stored.wires }),
        at(created, '10:10:00', 2, { title: 'SAP is back and creates the orders', waiting: 1, delivered: 5, tries: [['Try 5, 10:10', created.code!]] }),
        at(parked, '10:11:00', 1, { title: 'One order is set aside', code: 'Set aside', delivered: 5, dead: ['order WEB-1000123', 'No Material for sku tg99'] }),
      ],
      'waiting',
    ),
  }
}

function identity(down: boolean): StyleRun {
  const [ask, show, hand, read] = styleTrace('identity', 'none').steps
  const run: Omit<StyleRun, 'moments'> = {
    road: [
      ['The app', 'Cloud Run'],
      ['The identity providers', 'Google Cloud, AWS STS'],
      ['The other system', 'Amazon S3'],
    ],
    queue: 'Nothing waits. This style carries no messages, only the right to call.',
    dead: 'There is no dead letter queue. A refused sign-in is an error the caller sees at once.',
    retry: rows(['Who tries again', 'The library that fetches credentials'], ['When it helps', 'Only once the provider answers again']),
    holds: false,
    unit: 'request',
  }
  if (!down) return { ...run, retry: rows(['Tries', NONE]), moments: [at(ask, '10:00:00.0', 1, { waiting: 1 }), at(show, '10:00:00.2', 1, { waiting: 1 }), at(hand, '10:00:00.4', 1, { waiting: 1 }), at(read, '10:00:00.6', 2, { delivered: 1 })] }
  const wire = (tag: string, from: string, to: string, lines: string[], code: string, tone: 'bad' | 'ok'): Wire => ({ tag, from, to, lines, code, tone })
  return {
    ...run,
    chart: 'Requests that failed',
    moments: counted(
      [
        at(hand, '09:30:00', 1, { title: 'The app holds credentials already', text: 'It signed in half an hour ago. The credentials last one hour, until 10:30.', delivered: 1 }),
        then('10:00:00', 1, 'The identity provider goes down', 'Nothing breaks yet. No system asks the provider about credentials that it already issued.', { down: 1, tone: 'warn', code: 'Provider down', delivered: 1 }),
        at(read, '10:05:00', 2, { title: 'Those who are in can work on', down: 1, delivered: 2 }),
        then('10:10:00', 1, 'A new copy of the app cannot sign in', 'The service scales out, and the new copy has no credentials yet. It cannot get a first token.', { down: 1, delivered: 2, failed: 1, tone: 'bad', code: 'No answer', tries: [['Try 1, 10:10', 'No answer']], wires: [wire('Request', 'Cloud Run app', 'Google Cloud identity', ['GET /computeMetadata/v1/instance/service-accounts/default/identity', 'waiting…', 'no token'], 'No answer', 'bad')] }),
        then('10:30:00', 2, 'The old credentials end', 'Now the copies that worked fail too. Short-lived credentials expire on time, provider or no provider.', { down: 1, delivered: 2, failed: 5, tone: 'bad', code: '400 Bad Request', tries: [['Try 2, 10:30', 'No answer']], wires: [wire('Answer', 'Amazon S3', 'Cloud Run app', ['<Error>', '  <Code>ExpiredToken</Code>', '</Error>'], '400 Bad Request', 'bad')] }),
        at(ask, '10:40:00', 1, { title: 'The provider is back, and sign-ins work again', delivered: 3, failed: 5, tries: [['Try 3, 10:40', '200 OK']] }),
      ],
      'failed',
    ),
  }
}

function query(down: boolean): StyleRun {
  const [sent, work, signIn, files, result] = styleTrace('query', 'none').steps
  const run: Omit<StyleRun, 'moments'> = {
    road: [
      ['The analyst', 'BigQuery'],
      ['A remote query', 'BigQuery Omni in AWS'],
      ['The data', 'Amazon S3'],
    ],
    queue: 'Nothing waits. Nothing is copied, so there is nothing to catch up on.',
    dead: 'There is no dead letter queue. A query that fails is simply run again.',
    retry: rows(['Who tries again', 'The analyst, or the report’s schedule'], ['What is lost', 'Nothing. The data never moved.']),
    holds: false,
    unit: 'query',
  }
  if (!down)
    return {
      ...run,
      retry: rows(['Tries', NONE]),
      moments: [at(sent, '10:00:00', 0, { waiting: 1 }), at(work, '10:00:01', 1, { waiting: 1 }), at(signIn, '10:00:02', 1, { waiting: 1 }), at(files, '10:00:04', 2, { waiting: 1 }), at(result, '10:00:05', 0, { delivered: 1 })],
    }
  const no = (from: string, to: string, lines: string[]): Wire => ({ tag: 'Answer', from, to, lines, code: 'No answer', tone: 'bad' })
  return {
    ...run,
    chart: 'Queries that failed',
    moments: counted(
      [
        at(sent, '10:00:00', 0, { waiting: 1, down: 2 }),
        at(work, '10:00:01', 1, { waiting: 1, down: 2 }),
        then('10:00:30', 2, 'The storage does not answer', 'The engine reads the files where they are. When they cannot be reached, there is no other copy to read.', { waiting: 1, down: 2, tone: 'bad', code: 'No answer', tries: [['Try 1, 10:00:30', 'No answer']], wires: [no('Amazon S3', 'Omni in AWS', ['GET s3://acme-orders/orders/', 'waiting…', 'no answer'])] }),
        then('10:00:31', 0, 'The query fails', 'The analyst gets an error and no rows. Nothing was copied, so nothing is out of date either.', { failed: 1, down: 2, tone: 'bad', code: 'Failed', wires: [no('BigQuery', 'Analyst', ['The query failed: the storage could not be read.'])] }),
        at(files, '10:40:00', 2, { title: 'The storage is back, and the query is run again', failed: 1, waiting: 1, tries: [['Try 2, 10:40', '200 OK']] }),
        at(result, '10:40:05', 0, { failed: 1, delivered: 1 }),
      ],
      'failed',
    ),
  }
}

const RUNS: Record<StyleId, (down: boolean) => StyleRun> = { api, events, cdc, batch, ipaas, identity, query }

export const styleRun = (style: StyleId, down: boolean): StyleRun => RUNS[style](down)

/** Orders are numbered, so the reader can follow one through the queue. */
const NAMED = 2041

function held(run: StyleRun, n: number): InspectGroup[] {
  const seen = run.moments.slice(0, n)
  const now = seen.at(-1)
  const dead = seen.flatMap((m) => (m.dead ? [m.dead] : []))
  const plural = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? run.unit : run.unit === 'query' ? 'queries' : `${run.unit}s`}`
  const waiting = run.holds ? (now?.waiting ?? 0) : 0
  const since = seen.findLast((m, i) => m.waiting > 0 && (i === 0 || seen[i - 1].waiting === 0))?.clock
  const queued = waiting > 0
  const names = queued && run.unit === 'order' ? Array.from({ length: Math.min(3, waiting) }, (_, i) => `order ${NAMED + now!.delivered + i}`) : []
  /** How every one of them stands. A count that stays at nothing is left out. */
  const counts: InspectRow[] = [
    ...(run.holds && seen.some((m) => m.waiting > 0) ? [{ key: 'Waiting now', value: plural(waiting), tone: 'main' } satisfies InspectRow] : []),
    ...(now?.delivered ? [{ key: 'Done', value: plural(now.delivered), tone: 'good' } satisfies InspectRow] : []),
    ...(now?.failed ? [{ key: 'Failed', value: plural(now.failed), tone: 'bad' } satisfies InspectRow] : []),
    ...(dead.length ? [{ key: 'Set aside', value: plural(dead.length), tone: 'bad' } satisfies InspectRow] : []),
  ]
  return [
    {
      id: 'payload',
      title: 'Payload',
      empty: 'No message crosses at this moment.',
      rows: wireRows(now?.wires ?? []),
    },
    {
      id: 'queue',
      title: 'Queue',
      empty: run.queue,
      rows: [...(run.holds ? [] : [{ key: 'Queue', value: run.queue } satisfies InspectRow]), ...counts, ...(queued && since ? [{ key: 'Oldest since', value: since }] : []), ...names.map((name) => ({ key: name, value: 'waits its turn' })), ...(names.length && waiting > names.length ? [{ key: 'Behind them', value: `${waiting - names.length} more` }] : [])],
    },
    { id: 'retries', title: 'Retries', empty: 'Nothing has been tried yet.', rows: [...run.retry, ...seen.flatMap((m) => m.tries ?? []).map(([when, got]): InspectRow => ({ key: when, value: got, tone: /^2/.test(got) ? 'good' : 'bad' }))] },
    { id: 'dead', title: 'Dead letter', empty: run.dead, rows: dead.map(([key, value]) => ({ key, value, tone: 'bad' })) },
  ]
}

/** What the run holds when moment `i` has happened. The payload stands on its own; the rest is marked where it changed. */
export function styleState(run: StyleRun, i: number): InspectGroup[] {
  const now = held(run, i + 1)
  const marked = markChanges(held(run, Math.max(0, i)), now)
  return marked.map((g, n) => (g.id === 'payload' || i === 0 ? now[n] : g))
}
