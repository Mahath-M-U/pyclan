import { formatMs } from '../../explorer/engine'
import type { RunResult, Step, StepCall } from '../../explorer/engine'
import type { Platform } from '../../explorer/platform'
import type { Graph, PrincipalId, RoleId, SimNode } from '../../explorer/types'
import type { Trace } from '../../lib/trace'
import { markChanges } from './changes'
import type { InspectGroup, InspectRow } from './types'

/** What one request carries, was allowed to do, changed and cost, up to the step on show. */
export interface CloudRun {
  result: RunResult
  trace?: Trace
  /** The step on show. */
  at: number
}

const WHO: Record<StepCall['who'], string> = {
  person: 'A person, signed in',
  app: 'The app, as its own identity',
  service: 'The provider’s own service agent',
  network: 'Anything on the private network',
}

/** How the caller proves who it is, in this cloud's own words. */
function proof(p: Platform, node: SimNode, c: StepCall): InspectRow {
  const row = (value: string, note?: string): InspectRow => ({ key: 'Token type', value, note })
  if (!c.needs.length) {
    if (node.kind === 'memorystore' || node.kind === 'files') return row('None', 'Who can reach it is set by the network, not by IAM.')
    return row('None checked here', 'This hop is open, or it relies on your app’s own sign-in.')
  }
  if (p.id === 'aws') return row('AWS Signature Version 4', 'The request itself is signed. No bearer token is sent.')
  if (p.id === 'azure') return row('Microsoft Entra ID access token', 'Sent as a Bearer token.')
  // Cloud Run and functions check an ID token. Google APIs take an access token.
  return node.kind === 'run' || node.kind === 'functions' ? row('Google-signed ID token', 'Sent as a Bearer token.') : row('OAuth 2.0 access token', 'Sent as a Bearer token.')
}

/**
 * Permissions the catalogue does not list, checked on the role pages of
 * cloud.google.com: Cloud Storage, Secret Manager and Document AI access control.
 */
const MORE: Record<RoleId, string> = {
  'roles/storage.objectCreator': 'storage.objects.create',
  'roles/secretmanager.secretVersionAdder': 'secretmanager.versions.add',
  'roles/documentai.apiUser': 'documentai.processors.processOnline',
}

const REQUEST_LINE = /^(GET|POST|PUT|PATCH|DELETE|HEAD) (\S+)/

/** The method and address of what was sent at a step, from the same sample messages the step details show. */
function sentLines(trace: Trace | undefined, i: number): InspectRow[] {
  const wire = trace?.steps[i]?.wires.find((w) => w.from !== w.to && w.tag !== 'Answer' && w.tag !== 'No success')
  if (!wire) return []
  const [first, ...rest] = wire.lines
  const line = REQUEST_LINE.exec(first)
  if (!line) return [{ key: wire.tag === 'Query' ? 'Query' : 'Call', value: first, code: true, note: 'Sample, illustrative.' }]
  const host = rest.find((l) => l.startsWith('Host: '))
  return [
    { key: 'Method', value: line[1], code: true },
    { key: 'Path', value: line[2], code: true, note: 'Sample, illustrative.' },
    ...(host ? [{ key: 'Host', value: host.slice(6), code: true }] : []),
  ]
}

function namer(p: Platform, graph: Graph) {
  return (id: string) => {
    const n = graph.nodes.find((x) => x.id === id)
    if (!n) return id
    const same = graph.nodes.filter((x) => x.kind === n.kind)
    return same.length > 1 ? `${p.catalog[n.kind].name} ${same.indexOf(n) + 1}` : p.catalog[n.kind].name
  }
}

const roleTitle = (p: Platform, r: RoleId) => p.roles.find((x) => x.id === r)?.title ?? r

/** The check made at one hop: what was asked for, who held it, and what settled it. */
function decision(p: Platform, graph: Graph, node: SimNode, s: Step) {
  const c = s.call!
  const id: PrincipalId | undefined = p.principals.find((x) => x.email === c.caller)?.id
  const held = graph.nodes.filter((n) => n.kind === 'iam').flatMap((n) => n.config.bindings ?? []).filter((b) => b.principal === id)
  const action = c.action ? p.actions[c.action] : undefined
  const groups = (action ? action.roles : p.requiredRoles(node, c.op === 'write' && node.kind === 'storage')) ?? []
  const needed = groups.map((g) => g[0])
  const granting = groups.map((g) => g.find((r) => held.some((b) => b.role === r))).filter((r): r is RoleId => !!r)
  const permission = action?.permission ?? (needed.map((r) => p.permission[r] ?? MORE[r]).filter(Boolean).join(', ') || undefined)
  return { c, held, needed, granting, permission, denied: s.status === 'denied', checked: c.needs.length > 0, known: !!id }
}

/** The request as it stands at a hop: the last message sent up to this step, and the identity behind it. */
function requestRows(p: Platform, graph: Graph, run: CloudRun): InspectRow[] {
  const { result, trace, at } = run
  const name = namer(p, graph)
  const step = result.steps[at]
  const i = result.steps.slice(0, at + 1).findLastIndex((s) => s.call)
  const rows: InspectRow[] = [{ key: 'Step', value: `${at + 1} of ${result.steps.length}`, note: step.title, tone: 'main' }]
  if (i < 0) {
    rows.push({ key: 'Sent by', value: 'Users', note: 'Nothing has left the browser yet.' })
    return rows
  }
  const s = result.steps[i]
  const c = s.call!
  // The last step is the answer coming back, which no component records as a call of its own.
  const back = at === result.steps.length - 1 && !step.call && result.responseOk
  const node = graph.nodes.find((n) => n.id === s.nodeId)
  if (!node) return rows
  const lines = [...result.steps.slice(0, i + 1).keys()].reverse().map((k) => sentLines(trace, k)).find((l) => l.length)
  return [
    ...rows,
    // The same row on the way back, so it is not shown once as new and once more as gone.
    { key: 'Hop', value: `${c.from ? name(c.from) : 'Users'} to ${name(s.nodeId)}`, note: back ? 'The last call made. The answer goes back the same way.' : undefined },
    ...(lines ?? []),
    { key: 'Principal', value: c.caller, code: true },
    { key: 'Identity', value: WHO[c.who] },
    proof(p, node, c),
  ]
}

function iamRows(p: Platform, graph: Graph, run: CloudRun): InspectRow[] {
  const name = namer(p, graph)
  const checks = run.result.steps.slice(0, run.at + 1).flatMap((s, i, all) => {
    const node = graph.nodes.find((n) => n.id === s.nodeId)
    // One line for each call, not one for each remark a component made about it. A refusal always counts.
    if (!node || !s.call || node.kind === 'client' || (s.status !== 'denied' && all.findIndex((x) => x.call === s.call) !== i)) return []
    return [{ s, i, d: decision(p, graph, node, s) }]
  })
  const last = checks.at(-1)
  if (!last) return []
  const { s, d } = last
  const now: InspectRow[] = [{ key: 'Checked at', value: name(s.nodeId), tone: 'main' }]
  if (!d.checked) {
    now.push({ key: 'Decision', value: 'No role is checked here', note: d.c.who === 'service' || d.c.who === 'network' ? 'The simulator treats this caller as already allowed.' : 'Anyone who can reach it gets through.' })
  } else {
    now.push({ key: 'Role needed', value: d.c.needs.join(', and ') })
    if (d.permission) now.push({ key: 'Permission', value: d.permission, code: true })
    if (d.denied) now.push({ key: 'Decision', value: 'Missing: refused', tone: 'bad', note: s.why })
    else if (!d.known) now.push({ key: 'Decision', value: 'Allowed', tone: 'good', note: 'The simulator treats the provider’s own agent as already granted.' })
    else {
      const by = d.granting.map((r) => roleTitle(p, r)).join(', and ')
      const wider = d.granting.some((r) => !d.needed.includes(r))
      now.push({ key: 'Decision', value: 'Granted', tone: 'good', note: by ? `${by} is granted on IAM and covers this.${wider ? ' It also allows more than this call needs.' : ''}` : undefined })
    }
    if (d.known) now.push({ key: 'Caller holds', value: d.held.length ? d.held.map((b) => roleTitle(p, b.role)).join(', ') : 'No grants', note: 'Every grant on the IAM component for this principal.' })
  }
  const before = checks.map(({ s: x, i, d: e }): InspectRow => ({
    key: `${i + 1}. ${name(x.nodeId)}`,
    value: !e.checked ? 'No check' : e.denied ? `Refused: needs ${e.c.needs.join(', and ')}` : `Allowed: ${e.c.needs.join(', and ')}`,
    tone: !e.checked ? undefined : e.denied ? 'bad' : 'good',
  }))
  return [...now, ...before]
}

/** What a component holds or has done after its latest step. */
function holds(p: Platform, result: RunResult, node: SimNode, steps: Step[]): Omit<InspectRow, 'key'> {
  const last = steps.at(-1)!
  const note = last.title
  const bad = (value: string): Omit<InspectRow, 'key'> => ({ value, note, tone: 'bad' })
  const is = (value: string, tone?: InspectRow['tone']): Omit<InspectRow, 'key'> => ({ value, note, tone })
  if (steps.some((s) => s.status === 'denied')) return bad('Not reached: IAM refused the call')
  const failed = steps.some((s) => s.status === 'failed')
  const ingest = result.facts.ingested > 0 || result.steps[0]?.call?.op === 'write'
  const written = steps.some((s) => s.call?.op === 'write' && s.status === 'ok')
  if (failed && !['run', 'functions', 'gke', 'gce', 'agent', 'pubsub', 'tasks', 'dns', 'scheduler', 'spark'].includes(node.kind)) return bad('Unavailable or returned an error')
  switch (node.kind) {
    case 'run':
    case 'functions': {
      if (failed) return bad('Returned an error')
      const cold = p.coldStartKinds.includes(node.kind) && !node.config.minInstances
      if (cold) return is('Cold: 0 instances, so 1 was started', 'main')
      return is(node.config.minInstances ? 'Warm: at least 1 instance is kept running' : 'Warm: an instance was already running')
    }
    case 'gke':
    case 'gce':
      return failed ? bad('Down or returned an error') : is('Already running')
    case 'sql':
      if (steps.some((s) => s.status === 'warning')) return is('Failed over to the standby', 'main')
      return is(node.config.ha ? 'Read rows. A standby is waiting' : 'Read rows from its one zone')
    case 'memorystore':
      if (written) return is('Wrote the answer under this question', 'good')
      return is(node.config.cache === 'hit' ? 'Hit: a stored answer was found' : 'Miss: nothing stored yet')
    case 'firestore':
      return is('Read 2 earlier turns and saved this one', 'good')
    case 'secret':
      return is('Latest secret version read')
    case 'storage':
      return is(steps.some((s) => s.call?.op === 'write') ? 'File written to the bucket' : 'Object read', steps.some((s) => s.call?.op === 'write') ? 'good' : undefined)
    case 'files':
      return is('File read from the share')
    case 'pubsub':
    case 'tasks': {
      const retries = steps.filter((s) => s.status === 'warning' && s.async).length
      const what = node.kind === 'pubsub' ? 'message' : 'task'
      if (retries) return bad(`1 ${what} still held: handler failed, ${retries} retries so far`)
      return is(`1 ${what} stored for delivery`, 'good')
    }
    case 'embeddings':
      return is(ingest ? 'Turned the chunks into vectors' : 'Turned the question into a vector')
    case 'vectorsearch':
      return ingest ? is('New vectors written to the index', 'good') : is('Returned the nearest passages')
    case 'bigquery':
      return is('Query job ran. Nothing was written')
    case 'docai':
      return is(last.status === 'warning' ? 'Nothing to parse' : 'Text extracted and split into chunks')
    case 'gemini':
      return is(`${steps.length} model call${steps.length === 1 ? '' : 's'}. It keeps nothing between calls`)
    case 'agent':
      return failed ? bad('The run stopped') : is('Agent run in progress or done')
    case 'dns':
      return failed ? bad('No record for this name') : is(node.config.cache === 'hit' ? 'Not asked: the answer is still remembered' : 'Answered with the address and a TTL of 300 seconds')
    case 'waf':
      return is(node.config.traffic === 'attack' ? 'A rule matched. It only counts, so the request went on' : 'No rule matched')
    case 'scheduler':
      return failed ? bad('This run failed. The next one is tomorrow') : is('Fired at 02:00. The next run is tomorrow')
    case 'spark':
      return failed ? bad('The job failed') : is('Job accepted. The workers run in the background')
    case 'bi':
      return is(node.config.cache === 'hit' ? 'Drew the charts from its own copy' : 'Asked the data source for each chart')
    case 'cdn':
      return is(node.config.cache === 'hit' ? 'Served from the edge copy' : 'No copy at the edge, so it asked the origin')
    case 'lb':
      return is('Picked a healthy backend')
    case 'apigw':
      return is('Matched the route and called the backend')
    default:
      return is('Used')
  }
}

function stateRows(p: Platform, graph: Graph, run: CloudRun): InspectRow[] {
  const name = namer(p, graph)
  const seen = run.result.steps.slice(0, run.at + 1)
  const ids = [...new Set(seen.map((s) => s.nodeId))]
  const rows = ids.flatMap((id): InspectRow[] => {
    const node = graph.nodes.find((n) => n.id === id)
    if (!node || node.kind === 'client') return []
    return [{ key: name(id), ...holds(p, run.result, node, seen.filter((s) => s.nodeId === id)) }]
  })
  const done = run.at === run.result.steps.length - 1
  if (done && run.result.answer) rows.push({ key: 'Answer returned', value: run.result.answer, tone: 'good' })
  if (done && !run.result.responseOk) rows.push({ key: 'Answer returned', value: 'None. The request did not get through.', tone: 'bad' })
  return rows
}

/** Cost lines come in the order of the visits, so each call takes the next line of its component. */
function costRows(p: Platform, graph: Graph, run: CloudRun): InspectRow[] {
  const name = namer(p, graph)
  const taken = new Map<string, number>()
  const calls = new Set<StepCall>()
  let units = 0
  let until = 0
  const hops = run.result.steps.slice(0, run.at + 1).flatMap((s, i): InspectRow[] => {
    until = Math.max(until, s.t + s.realMs)
    const node = graph.nodes.find((n) => n.id === s.nodeId)
    if (!node || node.kind === 'client') return []
    let cost: RunResult['cost'][number] | undefined
    if (s.call && !calls.has(s.call) && s.status !== 'denied' && s.status !== 'failed') {
      calls.add(s.call)
      const n = taken.get(s.nodeId) ?? 0
      cost = run.result.cost.filter((c) => c.nodeId === s.nodeId)[n]
      taken.set(s.nodeId, n + 1)
    }
    units += cost?.units ?? 0
    return [{ key: `${i + 1}. ${name(s.nodeId)}`, value: `${s.realLabel}${s.async ? ', in the background' : ''}`, note: `Starts at ${formatMs(s.t)}.${cost ? ` ${cost.units.toFixed(2)} units: ${cost.note}.` : ''}` }]
  })
  if (!hops.length) return []
  return [
    { key: 'Time so far', value: formatMs(until), tone: 'main', note: 'Illustrative, unless a step says documented.' },
    { key: 'Cost so far', value: `${units.toFixed(2)} units`, tone: 'main', note: 'Illustrative. Units compare parts of a design. They are not prices.' },
    ...hops,
  ]
}

function groupsAt(p: Platform, graph: Graph, run: CloudRun): InspectGroup[] {
  return [
    { id: 'request', title: 'Request and identity', empty: 'Nothing has been sent.', rows: requestRows(p, graph, run) },
    { id: 'iam', title: 'IAM decision', empty: 'No component has checked the caller yet.', rows: iamRows(p, graph, run) },
    { id: 'state', title: 'Service state', empty: 'No service has been touched yet.', rows: stateRows(p, graph, run) },
    { id: 'cost', title: 'Latency and cost', empty: 'No hop has happened yet.', rows: costRows(p, graph, run) },
  ]
}

/** The four groups at the step on show, with what this step added or moved marked. */
export function cloudState(p: Platform, graph: Graph, run: CloudRun): InspectGroup[] {
  if (!run.result.steps[run.at]) return []
  const before = run.at > 0 ? groupsAt(p, graph, { ...run, at: run.at - 1 }) : undefined
  // The step counter always moves, so it says nothing to mark it.
  return markChanges(before, groupsAt(p, graph, run)).map((g) => (g.id === 'request' ? { ...g, rows: g.rows.filter((r) => r.key !== 'Step' || r.change !== 'gone').map((r) => (r.key === 'Step' ? { ...r, change: undefined } : r)) } : g))
}
