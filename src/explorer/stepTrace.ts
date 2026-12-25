import type { Tone, Trace, TraceStep, Wire } from '../lib/trace'
import { SAMPLE, actionOp, carried, cloudOp, failure, withMethod } from '../platforms/wire'
import type { Exchange, Family, Sample, Trouble } from '../platforms/wire'
import type { Continent, RunResult, Step } from './engine'
import type { Platform } from './platform'
import type { ActionId, Graph, Kind, SimNode } from './types'

/** What the reader sent, as they chose it. */
export interface Sent {
  question: string
  action: ActionId
  startId: string
  runAs: string
  continent: Continent
  outage: string
}

const TONE: Record<Step['status'], Tone> = { ok: 'ok', denied: 'bad', failed: 'bad', warning: 'warn', info: 'info' }
/** The step where a component gives up because something behind it failed. */
const passesBack = (s: Step) => s.title.startsWith('Returns an error') || s.title.startsWith('Agent stops')
/** They pass the call on, so their answer comes only after everything behind them is done. */
const PASSES_ON: Kind[] = ['waf', 'lb', 'cdn', 'apigw', 'run', 'functions', 'gke', 'gce', 'agent']

/**
 * The same run as messages: for each step of the engine the request with its
 * sign-in, what the component checked, and its answer with the status. One
 * trace step for each engine step, so both can be followed side by side.
 */
export function runTrace(p: Platform, graph: Graph, r: RunResult, sent: Sent): Trace {
  const node = (id: string) => graph.nodes.find((n) => n.id === id)!
  const name = (id: string) => {
    const n = node(id)
    const same = graph.nodes.filter((x) => x.kind === n.kind)
    return same.length > 1 ? `${p.catalog[n.kind].name} ${same.indexOf(n) + 1}` : p.catalog[n.kind].name
  }
  const start = node(sent.startId)
  const firstKind = graph.edges.filter((e) => e.from === start.id).map((e) => node(e.to)?.kind)
  /** Opening a dashboard or starting a job is a request too, but not a question. */
  const opens = start.kind === 'client' && sent.action === 'ask' ? (firstKind.includes('bi') ? 'Open the sales dashboard' : firstKind.includes('spark') ? 'Submit the job “sales by region”' : undefined) : undefined
  const asks = start.kind === 'client' && sent.action === 'ask' && !opens
  const clock = start.kind === 'scheduler'
  /** DNS only names the address. The request itself comes from whoever asked for the name. */
  const sender = (id?: string): string | undefined => {
    if (!id || node(id).kind !== 'dns') return id
    return sender(r.steps.find((s) => s.nodeId === id && s.call?.from)?.call?.from)
  }
  const file = 'handbook.pdf'
  const sample: Sample = asks ? { question: sent.question, answer: r.answer ?? 'An answer.', file } : { ...SAMPLE, file }
  const passages = ['Items can be returned within 30 days with a receipt (handbook.pdf, page 4).']

  /** How the caller proves itself, in one line of the request. */
  const auth = (s: Step) => {
    const c = s.call!
    if (c.action === 'storage.signedUrl') return []
    if (!c.needs.length) return node(s.nodeId).kind === 'client' ? [] : ['Authorization: Bearer (your app’s own sign-in, if it asks for one)']
    const whose = c.who === 'app' ? p.terms.app : c.who === 'service' ? p.serviceAgentLabel : c.caller
    return [p.id === 'aws' ? `Authorization: AWS4-HMAC-SHA256 Credential=ASIA…, Signature=5b1f… (${whose})` : `Authorization: Bearer ${p.id === 'gcp' ? 'ya29.…' : 'eyJ0eXAi…'} (${whose})`]
  }

  /** The request and answer a component would exchange for this step. */
  const exchange = (s: Step, seenPassages: boolean): Exchange | undefined => {
    const n = node(s.nodeId)
    const c = s.call!
    const from = c.from ? node(c.from).kind : undefined
    if (p.computeKinds.includes(n.kind) && from && ['storage', 'pubsub', 'tasks', 'scheduler'].includes(from)) return delivery(p, n, from, name(n.id))
    const op = c.action ? actionOp(p.id, c.action, n.kind) : cloudOp(p.id, n.kind, c.op)
    const x = op?.({ ...sample, ...(seenPassages && asks ? { passages } : {}) })
    if (x && n.kind === 'waf' && n.config.traffic === 'attack') return { ...x, req: ["GET /search?q=' OR 1=1 -- HTTP/1.1", ...x.req.slice(1).filter((l) => l.startsWith('Host:'))] }
    return x && withMethod(x, sent.action)
  }

  let grounded = false
  const steps: TraceStep[] = r.steps.map((s, i) => {
    const n = node(s.nodeId)
    const who = name(s.nodeId)
    const region = n.config.region
    const base = { title: s.title, sub: who, text: s.why, tone: TONE[s.status], time: s.realLabel, background: s.async, docs: s.doc ? [s.doc] : undefined, simplified: s.simplified, at: s.nodeId }
    const facts: [string, string][] = []
    const from = sender(s.call?.from ?? s.fromId)
    const inside = (tag: string, lines: string[], code?: string, tone: Tone = TONE[s.status]): Wire => ({ tag, from: who, to: who, lines, code, tone })
    const between = (tag: string, a: string, b: string, lines: string[], family: Family, more: Partial<Wire> = {}): Wire => ({ tag, from: a, to: b, lines: lines.length ? lines : ['(no body)'], tone: 'info', sealed: family !== 'file', how: carried(family), ...more })
    const done = (wires: Wire[], code?: string): TraceStep => {
      if (s.call?.caller) facts.unshift(['Runs as', s.call.caller])
      if (s.call?.needs.length) facts.push([p.id === 'aws' ? 'Needs the action' : 'Needs the role', s.call.needs.join(', and ')])
      if (region) facts.push(['Where', `${region}${from && from !== s.nodeId && node(from).config.region && node(from).config.region !== region ? `, called from ${node(from).config.region}` : ''}`])
      facts.push(['Time', s.realLabel])
      const cost = r.cost.find((c) => c.nodeId === s.nodeId && s.status !== 'denied' && s.status !== 'failed')
      if (cost && s.call) facts.push(['What it costs', cost.note])
      return { ...base, code, wires, facts }
    }

    // The last step: the answer goes back through everything that passed the call on.
    if (i === r.steps.length - 1 && s.nodeId === start.id && n.kind === 'client' && s.status === 'ok') {
      const chain = [start.id]
      for (;;) {
        const next = r.steps.find((x) => sender(x.call?.from) === chain.at(-1) && !x.async && PASSES_ON.includes(node(x.nodeId).kind) && !chain.includes(x.nodeId))
        if (!next) break
        chain.push(next.nodeId)
      }
      const direct = r.steps.find((x) => x.call?.from === start.id)
      const body = r.answer ? JSON.stringify({ answer: r.answer }, null, 2).split('\n') : ['The answer from the step before.']
      // A method the reader chose answers with its own status and body, such as 204 and nothing for a DELETE.
      const app = chain.length > 1 ? cloudOp(p.id, node(chain[1]).kind)?.(sample) : undefined
      const chosen = app && withMethod(app, sent.action)
      const back = chosen && chosen !== app ? { code: chosen.code, lines: chosen.res } : { code: '200 OK', lines: ['Content-Type: application/json', '', ...body] }
      const hops = chain.length > 1 ? chain.slice(1).reverse().map((id, k) => between('Answer', name(id), name(chain[chain.length - 2 - k]), back.lines, 'http', { code: back.code, tone: 'ok' })) : [inside('Answer', [direct ? `From ${name(direct.nodeId)}, unchanged.` : 'Done.'], 'Received')]
      return done(hops, chain.length > 1 ? back.code : 'Received')
    }

    // Where the run begins, and notes about how the parts are joined.
    if (n.kind === 'client') return done([inside('Request', asks ? [`“${sent.question}”`] : [opens ?? p.actions[sent.action]?.title ?? sent.action], s.status === 'info' ? 'Start' : 'Not connected')], s.status === 'info' ? undefined : 'Not connected')

    if (n.kind === 'scheduler' && s.status === 'info') return done([inside('Clock', CLOCK, 'Fires', 'info')], 'Start')

    const c = s.call
    if (!c) {
      // An event from storage, a retry, or a remark of the component about itself.
      if (s.fromId && node(s.fromId).kind === 'storage' && s.status === 'ok') return done([between('Event', name(s.fromId), who, objectEvent(p.id, file), 'http', { tone: 'ok', code: 'Sent' })], 'Sent')
      if (s.async && s.fromId && s.status === 'warning') return done([between('No success', name(s.fromId), who, ['The last answer was not a success, or there was none.'], 'http', { tone: 'bad', code: 'Failed' }), inside('Retry', [s.title, s.realMs ? `waited: ${s.realLabel}` : 'waited: not at all', 'the message is kept'], 'Try again', 'warn')], 'Try again')
      return done([inside('Note', [s.title])])
    }

    const ex = exchange(s, grounded && n.kind === 'gemini')
    if (n.kind === 'vectorsearch' && s.status === 'ok') grounded = true
    const caller = from ? name(from) : 'Users'
    const lines = ex?.req.flatMap((l) => (l === '{auth}' ? auth(s) : [l])) ?? []
    const family = ex?.family ?? 'http'
    const request = ex && between(ex.family === 'sql' ? 'Query' : ex.family === 'file' ? 'File call' : 'Request', caller, who, lines, family)
    const check = c.needs.length ? inside('Check', [`who:   ${c.caller}`, `needs: ${c.needs.join(', and ')}`, `found: ${s.status === 'denied' ? 'not granted' : 'granted'}`], s.status === 'denied' ? 'Denied' : 'Allowed', s.status === 'denied' ? 'bad' : 'ok') : undefined

    if (passesBack(s)) {
      const f = { code: '502 Bad Gateway', res: ['Content-Type: application/json', '', '{', '  "error": "A service behind this one failed",', '  "request_id": "7f3c9a2e"', '}'] }
      facts.push(['This status means', 'This service is fine, but something it depends on is not'])
      return done([between('Answer', who, caller, f.res, 'http', { code: f.code, tone: 'bad' })], f.code)
    }
    if (s.status === 'denied' || s.status === 'failed') {
      const trouble: Trouble = s.status === 'denied' || n.kind === 'waf' ? 'refused' : s.title.includes('429') ? 'busy' : s.title.includes('No vector') || s.title.includes('no model') ? 'invalid' : 'down'
      const f = n.kind === 'dns' ? { code: 'NXDOMAIN', res: ['shop.example. has no address record'] } : n.kind === 'waf' && s.title.startsWith('403') ? { code: '403 Forbidden', res: ['Content-Type: text/html', '', 'The request is blocked.'] } : failure(family, trouble, s.status === 'denied' ? `this ${p.catalog[n.kind].name} resource` : undefined)
      facts.push(['Try again?', n.kind === 'waf' ? 'No. The same request matches the same rule.' : { refused: 'No. Grant the role first.', busy: 'Yes, with growing pauses', invalid: 'No. Fix the design first.', down: 'Yes, with growing pauses', signin: 'No' }[trouble]])
      return done([...(request ? [request] : []), ...(check ? [check] : []), between('Answer', who, caller, f.res, family, { code: f.code, tone: 'bad' })], f.code)
    }
    // A remark before or after the call itself, such as a failover or a signature.
    const own = r.steps.filter((x) => x.call === c && !passesBack(x))
    const main = ((PASSES_ON.includes(n.kind) && own.find((x) => x.status === 'ok')) || own.at(-1)) === s
    const restore = s.title.startsWith('Restores') ? cloudOp(p.id, 'storage', 'restore')?.(sample) : undefined
    if (restore) return done([between('Request', caller, who, restore.req.flatMap((l) => (l === '{auth}' ? auth(s) : [l])), restore.family), between('Answer', who, caller, restore.res, restore.family, { code: restore.code, tone: 'ok' })], restore.code)
    if (!main || !ex) return done([inside(s.status === 'info' ? 'Note' : 'Check', [s.title], s.status !== 'warning' ? undefined : s.realMs ? 'Waiting' : 'Goes on')])

    if (ex.note) facts.push(['Good to know', ex.note])
    if (PASSES_ON.includes(n.kind) && !c.action && !(n.kind === 'cdn' && n.config.cache === 'hit')) return done([...(request ? [request] : []), ...(check ? [check] : []), inside('Work', [s.title, 'The answer follows when everything behind this is done.'], s.status === 'warning' ? 'Starting' : 'Working')], s.status === 'warning' ? 'Starting' : 'Working')
    return done([...(request ? [request] : []), ...(check ? [check] : []), between('Answer', who, caller, ex.res, family, { code: ex.code, tone: 'ok' })], ex.code)
  })

  const last = steps.findLast((s) => s.tone === 'bad' && !s.background)
  const facts: [string, string][] = [['Runs as', `${sent.runAs}, ${sent.continent}`], ...(sent.outage ? [['Zone down', sent.outage] as [string, string]] : [])]
  const settings = [`Runs as: ${sent.runAs}`, `Users in: ${sent.continent}`, ...(sent.outage ? [`Zone down: ${sent.outage}`] : [])]
  const input = clock
    ? { label: 'The time', lines: CLOCK, facts: facts.slice(1) }
    : { label: start.kind === 'storage' ? 'A new file' : asks ? 'A question' : opens ? 'A click' : 'One operation', lines: [start.kind === 'storage' ? `${file}, 12 pages` : asks ? sent.question : (opens ?? p.actions[sent.action]?.title ?? sent.action), '', ...settings], facts }
  const code = r.responseOk ? (steps.at(-1)?.code === '200 OK' || asks ? '200 OK' : (steps.findLast((s) => s.code && /^\d/.test(s.code) && !s.background)?.code ?? 'Done')) : (last?.code ?? 'Not sent')
  return {
    input,
    output: { label: clock ? 'What the run log says' : r.responseOk ? 'What comes back' : 'What the user sees', lines: [...(r.responseOk && r.answer ? [r.answer, ''] : []), r.summary], code, tone: !r.responseOk ? 'bad' : r.outcome === 'success' ? 'ok' : 'warn' },
    steps,
  }
}

/** A schedule as it is written down. */
const CLOCK = ['schedule:  0 2 * * *', 'meaning:   02:00, every day', 'time zone: Etc/UTC', 'day:       2026-12-24']

/** What storage says about a new object, in each platform’s own form. */
function objectEvent(cloud: Platform['id'], file: string): string[] {
  const j = (v: unknown) => JSON.stringify(v, null, 2).split('\n')
  if (cloud === 'gcp') return j({ specversion: '1.0', type: 'google.cloud.storage.object.v1.finalized', source: '//storage.googleapis.com/projects/_/buckets/acme-orders', subject: `objects/${file}`, data: { bucket: 'acme-orders', name: file, contentType: 'application/pdf' } })
  if (cloud === 'aws') return j({ Records: [{ eventSource: 'aws:s3', eventName: 'ObjectCreated:Put', s3: { bucket: { name: 'acme-orders' }, object: { key: file, size: 1048576 } } }] })
  return j([{ eventType: 'Microsoft.Storage.BlobCreated', subject: `/blobServices/default/containers/incoming/blobs/${file}`, data: { api: 'PutBlob', contentType: 'application/pdf', url: `https://acmeorders.blob.core.windows.net/incoming/${file}` } }])
}

/** A message or event that arrives at your code. */
function delivery(p: Platform, n: SimNode, from: Kind, who: string): Exchange {
  const body = from === 'storage' ? objectEvent(p.id, 'handbook.pdf') : from === 'scheduler' ? ['{ "day": "2026-12-24" }'] : from === 'tasks' ? ['{ "order": "1000123" }'] : p.id === 'gcp' ? ['{ "message": {', '    "data": "eyJvcmRlciI6IjEwMDAxMjMifQ==",', '    "messageId": "13280042119930" },', '  "subscription": "projects/PROJECT_ID/subscriptions/orders-push" }'] : p.id === 'aws' ? ['{ "Records": [{', from === 'pubsub' ? '    "EventSource": "aws:sns",' : '    "eventSource": "aws:sqs",', '    "Sns": { "Message": "{\\"order\\":\\"1000123\\"}" } }] }'] : ['[{ "eventType": "order.created",', '   "data": { "order": "1000123" } }]']
  const direct = p.id === 'aws' && n.kind === 'functions'
  return {
    what: from === 'scheduler' ? 'Start the job' : 'Deliver the message',
    family: 'http',
    req: direct ? [`Invoke function: ${from === 'scheduler' ? 'report' : 'orders'}`, '{auth}', '', ...body] : [`POST /${from === 'scheduler' ? 'report' : 'events'} HTTP/1.1`, `Host: ${who.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.internal`, '{auth}', 'Content-Type: application/json', '', ...body],
    code: direct ? 'Success' : '204 No Content',
    res: [],
    note: from === 'scheduler' ? 'The day comes with the call, so a run that is repeated later still reports the right day.' : 'Any success means “I have it”. An error, or no answer in time, and it is delivered again.',
  }
}
