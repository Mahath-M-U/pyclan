import { ACTIONS } from './actions'
import type { ActionInfo } from './actions'
import { CATALOG, COMPUTE_KINDS, DOCS, PRINCIPALS, REGIONS, STORAGE_CLASS_INFO } from './catalog'
import type { ActionId, DocLink, Graph, Kind, PrincipalId, RoleId, SimNode } from './types'

/**
 * Simulation engine. Pure and synchronous: it works out every step, log
 * line, trace span and cost line for one request up front, and the UI then
 * animates the result. Nothing here waits in real time.
 *
 * Latencies are illustrative, not measurements. Where Google documents a
 * duration (for example Cloud SQL failover), the step links to that page.
 */

export type StepStatus = 'ok' | 'denied' | 'failed' | 'warning' | 'info'

export interface Step {
  id: number
  nodeId: string
  fromId?: string
  status: StepStatus
  title: string
  why: string
  /** Simulated real-world duration of this step, in milliseconds. */
  realMs: number
  realLabel: string
  /** How long the UI spends animating it (stepped scale, never real time). */
  animMs: number
  /** When the step starts, in simulated milliseconds since the request began. */
  t: number
  doc?: DocLink
  simplified?: string
  async?: boolean
}

export interface LogEntry {
  t: number
  severity: 'INFO' | 'NOTICE' | 'WARNING' | 'ERROR'
  resource: string
  message: string
}

export interface Span {
  id: number
  parent?: number
  name: string
  nodeId: string
  start: number
  duration: number
  status: 'ok' | 'error'
  async: boolean
  depth: number
}

export interface CostLine {
  nodeId: string
  label: string
  units: number
  note: string
}

export interface StandingCost {
  nodeId: string
  label: string
  note: string
}

export type Continent = 'Americas' | 'Europe' | 'Asia'

export interface RunOptions {
  startId: string
  runAs: PrincipalId
  userContinent: Continent
  zoneOutage: string | null
  question: string
}

export interface RunFacts {
  grounded: boolean
  retrieved: number
  usedSecret: boolean
  usedMemory: boolean
  usedBigQuery: boolean
  toolCalls: number
  subAgents: number
  cacheHit: boolean
  ingested: number
  failedOver: boolean
  /** The direct action the user took, if not asking a question. */
  action?: ActionId
  actionOk: boolean
}

export interface RunResult {
  outcome: 'success' | 'denied' | 'failed'
  summary: string
  answer?: string
  steps: Step[]
  logs: LogEntry[]
  spans: Span[]
  cost: CostLine[]
  standing: StandingCost[]
  /** Whether the user (or uploader) got a successful response, even if background work failed. */
  responseOk: boolean
  /** Time until the user (or uploader) gets a response. */
  responseMs: number
  /** Time until background work (queues, retries) finishes. */
  totalMs: number
  visited: string[]
  denied: { nodeId: string; principal: PrincipalId; roles: RoleId[] }[]
  failed: string[]
  facts: RunFacts
}

// ---------------------------------------------------------------- time

/** Stepped animation scale agreed with the user: fast steps flash, slow ones linger, nothing waits for real. */
export function animMs(realMs: number): number {
  if (realMs <= 100) return 300
  if (realMs <= 1000) return 700
  if (realMs <= 60_000) return 1200
  if (realMs <= 3_600_000) return 2000
  return 4500
}

export function formatMs(ms: number): string {
  if (ms < 1) return '< 1 ms'
  if (ms < 1000) return `${Math.round(ms)} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)} min`
  if (ms < 86_400_000) return `${(ms / 3_600_000).toFixed(1)} h`
  return `${Math.round(ms / 86_400_000)} days`
}

// ---------------------------------------------------------------- dummy data

const DOC_NAME = 'handbook.pdf'
const CHUNKS = [
  'Returns: items can be returned within 30 days with a receipt (handbook.pdf, page 4).',
  'Refunds go back to the original payment method within 5 working days (page 4).',
  'Sale items can be exchanged but not refunded (page 5).',
]
const INGEST_PAGES = 12
const INGEST_CHUNKS = 48

// ---------------------------------------------------------------- IAM

type Caller = PrincipalId | 'service-agent' | 'network'

const PERMISSION: Partial<Record<RoleId, string>> = {
  'roles/run.invoker': 'run.routes.invoke',
  'roles/storage.objectViewer': 'storage.objects.get',
  'roles/storage.objectAdmin': 'storage.objects.create',
  'roles/cloudsql.client': 'cloudsql.instances.connect',
  'roles/datastore.user': 'datastore.entities.get',
  'roles/bigquery.jobUser': 'bigquery.jobs.create',
  'roles/bigquery.dataViewer': 'bigquery.tables.getData',
  'roles/pubsub.publisher': 'pubsub.topics.publish',
  'roles/cloudtasks.enqueuer': 'cloudtasks.tasks.create',
  'roles/workflows.invoker': 'workflows.executions.create',
  'roles/secretmanager.secretAccessor': 'secretmanager.versions.access',
  'roles/aiplatform.user': 'aiplatform.endpoints.predict',
}

const IAM_DOC: Partial<Record<Kind, DocLink>> = {
  run: DOCS.runAccess,
  functions: DOCS.runAccess,
  storage: DOCS.storageRoles,
  bigquery: DOCS.bigqueryAccess,
  secret: DOCS.secretAccess,
  gemini: DOCS.aiAccess,
  embeddings: DOCS.aiAccess,
  vectorsearch: DOCS.aiAccess,
  agent: DOCS.aiAccess,
}

/** Each inner list is "any one of these roles"; every inner list must be satisfied. */
function requiredRoles(node: SimNode, upload: boolean): RoleId[][] | null {
  switch (node.kind) {
    case 'run':
    case 'functions':
      return node.config.auth === 'public' ? null : [['roles/run.invoker']]
    case 'storage':
      return upload
        ? [['roles/storage.objectCreator', 'roles/storage.objectAdmin', 'roles/storage.admin']]
        : [['roles/storage.objectViewer', 'roles/storage.objectAdmin', 'roles/storage.admin']]
    case 'sql':
      return [['roles/cloudsql.client']]
    case 'firestore':
      return [['roles/datastore.user']]
    case 'bigquery':
      return [['roles/bigquery.jobUser'], ['roles/bigquery.dataViewer']]
    case 'pubsub':
      return [['roles/pubsub.publisher']]
    case 'tasks':
      return [['roles/cloudtasks.enqueuer']]
    case 'workflows':
      return [['roles/workflows.invoker']]
    case 'secret':
      return [['roles/secretmanager.secretAccessor']]
    case 'gemini':
    case 'embeddings':
    case 'vectorsearch':
    case 'agent':
      return [['roles/aiplatform.user']]
    case 'docai':
      return [['roles/documentai.apiUser']]
    default:
      return null
  }
}

export function principalLabel(p: Caller): string {
  if (p === 'service-agent') return 'the Cloud Storage service agent'
  if (p === 'network') return 'a client on the VPC network'
  const found = PRINCIPALS.find((x) => x.id === p)
  return found ? found.email : p
}

// ---------------------------------------------------------------- helpers

function continentOf(region?: string): Continent | undefined {
  return REGIONS.find((r) => r.id === region)?.continent
}

export function zoneOf(node: SimNode): string | undefined {
  if (!['gce', 'gke', 'sql', 'memorystore'].includes(node.kind)) return undefined
  return node.config.zone ?? (node.config.region ? `${node.config.region}-a` : undefined)
}

function regionOfZone(zone: string): string {
  return zone.slice(0, zone.lastIndexOf('-'))
}

/** Kinds that run your code: their outgoing calls use the app's service account. */
function actsAsServiceAccount(kind: Kind): boolean {
  return COMPUTE_KINDS.includes(kind) || kind === 'pubsub' || kind === 'tasks'
}

const RESOURCE: Record<Kind, string> = {
  client: 'client',
  iam: 'iam',
  lb: 'http_load_balancer',
  cdn: 'http_load_balancer',
  apigw: 'apigateway.googleapis.com/Gateway',
  run: 'cloud_run_revision',
  functions: 'cloud_run_revision',
  gke: 'k8s_container',
  gce: 'gce_instance',
  storage: 'gcs_bucket',
  sql: 'cloudsql_database',
  firestore: 'firestore_instance',
  memorystore: 'redis_instance',
  bigquery: 'bigquery_resource',
  pubsub: 'pubsub_topic',
  tasks: 'cloud_tasks_queue',
  workflows: 'workflows.googleapis.com/Workflow',
  secret: 'secretmanager.googleapis.com/Secret',
  gemini: 'aiplatform.googleapis.com/PublisherModel',
  embeddings: 'aiplatform.googleapis.com/PublisherModel',
  vectorsearch: 'aiplatform.googleapis.com/IndexEndpoint',
  agent: 'aiplatform.googleapis.com/ReasoningEngine',
  docai: 'documentai.googleapis.com/Processor',
}

const LEAF_KINDS: Kind[] = ['storage', 'sql', 'firestore', 'memorystore', 'secret', 'embeddings', 'vectorsearch', 'bigquery', 'docai', 'gemini']

type Mode = 'default' | 'plan' | 'report' | 'upload'

interface Ctx {
  caller: Caller
  parentId?: string
  t: number
  depth: number
  path: string[]
  parentSpan?: number
  async: boolean
}

interface Res {
  ok: boolean
  ms: number
  /** A cache answered: skip the remaining work in the caller. */
  short?: boolean
}

// ---------------------------------------------------------------- runner

class Runner {
  steps: Step[] = []
  logs: LogEntry[] = []
  spans: Span[] = []
  cost: CostLine[] = []
  visited = new Set<string>()
  denied: RunResult['denied'] = []
  failed: string[] = []
  asyncEnd = 0
  answer: string | undefined
  vector = false
  chunks: string[] = []
  rows = false
  ingest = false
  ingestedText = false
  facts: RunFacts = {
    grounded: false,
    retrieved: 0,
    usedSecret: false,
    usedMemory: false,
    usedBigQuery: false,
    toolCalls: 0,
    subAgents: 0,
    cacheHit: false,
    ingested: 0,
    failedOver: false,
    actionOk: false,
  }
  private nodes: Map<string, SimNode>
  private bindings: { principal: PrincipalId; role: RoleId }[]
  private hasIam: boolean
  private graph: Graph
  private opts: RunOptions

  constructor(graph: Graph, opts: RunOptions) {
    this.graph = graph
    this.opts = opts
    this.nodes = new Map(graph.nodes.map((n) => [n.id, n]))
    const iamNodes = graph.nodes.filter((n) => n.kind === 'iam')
    this.hasIam = iamNodes.length > 0
    this.bindings = iamNodes.flatMap((n) => n.config.bindings ?? [])
  }

  node(id: string): SimNode {
    const n = this.nodes.get(id)
    if (!n) throw new Error(`Unknown node ${id}`)
    return n
  }

  name(id: string): string {
    return CATALOG[this.node(id).kind].name
  }

  children(id: string): SimNode[] {
    const order = (n: SimNode) => {
      // While ingesting, read the uploaded file before parsing it.
      if (this.ingest && n.kind === 'storage') return 2.5
      return CATALOG[n.kind].callOrder
    }
    return this.graph.edges
      .filter((e) => e.from === id)
      .map((e) => this.nodes.get(e.to))
      .filter((n): n is SimNode => !!n && n.kind !== 'iam' && n.kind !== 'client')
      .sort((a, b) => order(a) - order(b) || a.y - b.y || a.x - b.x)
  }

  has(p: Caller, role: RoleId): boolean {
    return this.bindings.some((b) => b.principal === p && b.role === role)
  }

  step(s: Omit<Step, 'id' | 'animMs' | 'realLabel'> & { realLabel?: string }) {
    const full: Step = {
      ...s,
      id: this.steps.length,
      animMs: animMs(s.realMs),
      realLabel: s.realLabel ?? formatMs(s.realMs),
    }
    this.steps.push(full)
    const severity: LogEntry['severity'] =
      s.status === 'denied' || s.status === 'failed' ? 'ERROR' : s.status === 'warning' ? 'WARNING' : 'INFO'
    this.logs.push({ t: s.t, severity, resource: RESOURCE[this.node(s.nodeId).kind], message: s.title })
  }

  log(t: number, severity: LogEntry['severity'], nodeId: string, message: string) {
    this.logs.push({ t, severity, resource: RESOURCE[this.node(nodeId).kind], message })
  }

  span(name: string, nodeId: string, start: number, ctx: Ctx): number {
    const id = this.spans.length
    this.spans.push({ id, parent: ctx.parentSpan, name, nodeId, start, duration: 0, status: 'ok', async: ctx.async, depth: ctx.depth })
    return id
  }

  addCost(nodeId: string, units: number, note: string) {
    this.cost.push({ nodeId, label: this.name(nodeId), units, note })
  }

  hop(parentId: string | undefined, n: SimNode): { ms: number; note: string } {
    const here = continentOf(n.config.region)
    if (!here) return { ms: 0, note: '' }
    if (!parentId || this.node(parentId).kind === 'client') {
      if (here !== this.opts.userContinent)
        return { ms: 150, note: ` Users in ${this.opts.userContinent} reach a region in ${here}, which adds a long network round trip.` }
      return { ms: 20, note: '' }
    }
    const there = continentOf(this.node(parentId).config.region)
    if (!there) return { ms: 0, note: '' }
    if (there !== here)
      return { ms: 120, note: ` The caller is in ${there} and this service is in ${here}, so each call crosses continents.` }
    if (this.node(parentId).config.region !== n.config.region)
      return { ms: 25, note: ' The caller is in another region on the same continent.' }
    return { ms: 0, note: '' }
  }

  /** Checks roles for a principal and records a denied step if any group is missing. */
  iamOk(n: SimNode, caller: Caller, roles: RoleId[][], t: number, ctx: Ctx): boolean {
    if (caller === 'service-agent' || caller === 'network') return true
    const missing = roles.filter((group) => !group.some((r) => this.has(caller, r)))
    if (!missing.length) return true
    const needed = missing.map((g) => g[0])
    const who = principalLabel(caller)
    const perm = PERMISSION[needed[0]]
    const why = this.hasIam
      ? `IAM found no binding that gives ${who} ${needed.map(roleTitle).join(' and ')} (${needed.join(', ')}). Grant it on the IAM component to allow this call. Least privilege means granting only this role, not Owner or Editor.`
      : `There is no IAM component on the canvas, so nobody has been granted anything. Add IAM and grant ${who} ${needed.map(roleTitle).join(' and ')}.`
    this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'denied', t, realMs: 30, title: `Permission denied for ${shortWho(caller)}`, why, doc: IAM_DOC[n.kind] ?? DOCS.iamOverview, async: ctx.async })
    if (perm) this.log(t, 'ERROR', n.id, `PERMISSION_DENIED: Permission '${perm}' denied for ${who}`)
    this.denied.push({ nodeId: n.id, principal: caller as PrincipalId, roles: needed })
    return false
  }

  /** A single direct operation on one component, such as a download or a query. */
  op(target: SimNode, action: ActionInfo, ctx: Ctx): Res {
    this.visited.add(target.id)
    const start = ctx.t
    let t = ctx.t
    const spanId = this.span(action.permission ?? action.title, target.id, start, ctx)
    const finish = (res: Res): Res => {
      const span = this.spans[spanId]
      span.duration = Math.max(res.ms, 1)
      if (!res.ok) span.status = 'error'
      return res
    }
    const hop = this.hop(ctx.parentId, target)
    t += hop.ms
    if (action.roles) {
      const principal: Caller = action.rolesFor === 'app' ? 'sa:app' : ctx.caller
      if (action.rolesFor === 'app')
        this.step({ nodeId: target.id, fromId: ctx.parentId, status: 'info', t, realMs: 0, realLabel: 'no delay', title: 'The app signs the URL as its service account', why: 'The URL carries the signer’s access, so IAM checks the app service account, not the person who opens the link.', doc: DOCS.saPermissions, async: ctx.async })
      if (!this.iamOk(target, principal, action.roles, t, ctx)) {
        this.failed.push(target.id)
        return finish({ ok: false, ms: t - start + 30 })
      }
    }
    const out = this.outage(target, t)
    if (out && !out.ok) {
      this.failed.push(target.id)
      return finish({ ok: false, ms: t - start })
    }
    if (out) t += out.ms
    if (target.config.fail) {
      this.step({ nodeId: target.id, fromId: ctx.parentId, status: 'failed', t, realMs: 50, title: '503 UNAVAILABLE: the service returned an error', why: 'You switched on failure for this component, so the operation fails.', async: ctx.async })
      this.failed.push(target.id)
      return finish({ ok: false, ms: t - start + 50 })
    }
    let why = action.why + hop.note
    let status: StepStatus = 'ok'
    if (target.kind === 'storage' && (action.id === 'storage.download' || action.id === 'storage.signedUrl')) {
      const cls = STORAGE_CLASS_INFO[target.config.storageClass ?? 'STANDARD']
      if (cls.retrievalFee) {
        status = 'warning'
        why += ` This object is in ${cls.label}, so the download adds a retrieval fee.`
      }
    }
    this.step({ nodeId: target.id, fromId: ctx.parentId, status, t, realMs: action.realMs, realLabel: action.realLabel, title: action.done, why, doc: action.doc, simplified: action.simplified, async: ctx.async })
    if (action.permission) this.log(t, 'INFO', target.id, `${action.permission} allowed for ${principalLabel(action.rolesFor === 'app' ? 'sa:app' : ctx.caller)}`)
    this.addCost(target.id, 0.1, action.title)
    return finish({ ok: true, ms: t - start + action.realMs })
  }

  // -------------------------------------------------- zone outage

  /** Returns null if the node is unaffected, or the outcome of the outage. */
  outage(n: SimNode, t: number): { ok: boolean; ms: number } | null {
    const zone = this.opts.zoneOutage
    if (!zone) return null
    const region = regionOfZone(zone)
    const nodeZone = zoneOf(n)
    const id = n.id
    switch (n.kind) {
      case 'gce':
        if (nodeZone !== zone) return null
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', title: 'VM unavailable: its zone is down', why: `This VM runs only in ${zone}. A single VM has no copy in another zone, so it is down until the zone recovers. Spreading VMs across zones in a managed instance group avoids this.`, doc: DOCS.regionsZones })
        return { ok: false, ms: 0 }
      case 'gke':
        if (n.config.clusterType === 'regional') {
          if (n.config.region !== region) return null
          this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', title: 'Regional cluster keeps serving', why: 'A regional cluster runs control plane replicas and nodes in several zones, so losing one zone does not take the cluster down.', doc: DOCS.gkeRegional, simplified: 'Pods that were on nodes in the failed zone are rescheduled; the simulator skips that.' })
          return { ok: true, ms: 0 }
        }
        if (nodeZone !== zone) return null
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', title: 'Zonal cluster unavailable', why: `A zonal cluster has its control plane and nodes in ${zone}, so it is unavailable while that zone is down. A regional cluster would keep serving.`, doc: DOCS.gkeRegional })
        return { ok: false, ms: 0 }
      case 'sql':
        if (nodeZone !== zone) return null
        if (n.config.ha) {
          this.facts.failedOver = true
          this.step({ nodeId: id, status: 'warning', t, realMs: 60_000, realLabel: 'about 60 s (documented)', title: 'Failover to the standby in another zone', why: 'The primary zone is down, so Cloud SQL promotes the standby in the second zone. Google documents that the instance is unavailable for about sixty seconds during failover, and open connections drop.', doc: DOCS.sqlHa })
          return { ok: true, ms: 60_000 }
        }
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', title: 'Database unavailable: no standby', why: `Without high availability the instance lives only in ${zone}, so there is nothing to fail over to. Turning on high availability adds a standby in another zone.`, doc: DOCS.sqlHa })
        return { ok: false, ms: 0 }
      case 'memorystore':
        if (nodeZone !== zone) return null
        if (n.config.tier === 'standard') {
          this.facts.failedOver = true
          this.step({ nodeId: id, status: 'warning', t, realMs: 15_000, realLabel: 'short interruption', title: 'Failover to the replica', why: 'Standard tier keeps a replica in another zone and fails over to it when the primary fails.', doc: DOCS.redisTiers, simplified: 'Google does not state a failover duration on this page; the time shown is illustrative.' })
          return { ok: true, ms: 15_000 }
        }
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', title: 'Cache unavailable: Basic tier has no replica', why: 'Basic tier is a single node with no replica and no automatic failover, so the cache is down while its zone is down.', doc: DOCS.redisTiers })
        return { ok: false, ms: 0 }
      case 'run':
      case 'functions':
        if (n.config.region !== region) return null
        this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', title: 'Traffic routed to healthy zones', why: 'Cloud Run is regional: Google documents that if a zone fails, traffic is routed to the other zones in the region.', doc: DOCS.runZonal })
        return { ok: true, ms: 0 }
      case 'storage':
        if (n.config.region !== region || (n.config.locationType ?? 'region') !== 'region') return null
        this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', title: 'Bucket still available', why: 'Data stored in a region is redundant across multiple zones in that region, so one zone failing does not lose access.', doc: DOCS.storageLocations })
        return { ok: true, ms: 0 }
      default:
        return null
    }
  }

  // -------------------------------------------------- visiting

  visit(id: string, ctx: Ctx, mode: Mode = 'default'): Res {
    const n = this.node(id)
    const info = CATALOG[n.kind]
    // Only services that call others can loop; reading the same bucket twice is fine.
    const caller = !LEAF_KINDS.includes(n.kind)
    if ((caller && ctx.path.includes(id)) || ctx.depth > 14) {
      this.step({ nodeId: id, fromId: ctx.parentId, status: 'warning', t: ctx.t, realMs: 0, title: `Loop detected at ${info.name}`, why: 'This connection leads back to a service already in this request, so the simulator stops here instead of calling it forever.' })
      return { ok: true, ms: 0 }
    }
    this.visited.add(id)
    const start = ctx.t
    let t = ctx.t
    const spanId = this.span(spanName(n, mode, this.ingest), id, start, ctx)
    const finish = (res: Res): Res => {
      const span = this.spans[spanId]
      span.duration = Math.max(res.ms, 1)
      if (!res.ok) span.status = 'error'
      return res
    }

    // Network hop to reach this service.
    const hop = this.hop(ctx.parentId, n)
    t += hop.ms

    // IAM check for the caller.
    const roles = requiredRoles(n, mode === 'upload')
    if (roles && !this.iamOk(n, ctx.caller, roles, t, ctx)) return finish({ ok: false, ms: hop.ms + 30 })

    // Zone outage.
    const out = this.outage(n, t)
    if (out && !out.ok) {
      this.failed.push(id)
      return finish({ ok: false, ms: t - start })
    }
    if (out) t += out.ms

    // Failure injection.
    if (n.config.fail) {
      const gem = n.kind === 'gemini' || n.kind === 'embeddings'
      const title = gem ? '429 RESOURCE_EXHAUSTED: quota or rate limit reached' : '503 UNAVAILABLE: the service returned an error'
      const why = gem
        ? 'You switched on failure for this component. Model endpoints return 429 when a project exceeds its quota or the shared capacity is busy. Callers should retry with backoff, or put requests on a queue such as Cloud Tasks.'
        : 'You switched on failure for this component, so it returns an error. Callers decide what happens next: retry, fall back, or report the error.'
      this.step({ nodeId: id, fromId: ctx.parentId, status: 'failed', t, realMs: 50 + hop.ms, title, why, doc: gem ? DOCS.genai : undefined, async: ctx.async })
      this.failed.push(id)
      return finish({ ok: false, ms: t - start + 50 })
    }

    const res = this.work(n, { ...ctx, t, parentSpan: spanId, path: [...ctx.path, id] }, mode, hop.note)
    return finish({ ...res, ms: t - start + res.ms })
  }

  /** Calls each child in order; stops on a failure unless the child is optional. */
  callChildren(n: SimNode, ctx: Ctx, kids: SimNode[]): Res {
    let ms = 0
    let cacheMiss: SimNode | undefined
    const caller: Caller = actsAsServiceAccount(n.kind) ? 'sa:app' : ctx.caller
    for (const kid of kids) {
      const res = this.visit(kid.id, { ...ctx, caller, parentId: n.id, t: ctx.t + ms, depth: ctx.depth + 1 })
      ms += res.ms
      if (kid.kind === 'memorystore' && !this.facts.cacheHit && res.ok) cacheMiss = kid
      if (res.short) return { ok: true, ms, short: true }
      if (!res.ok) {
        if (kid.kind === 'memorystore') {
          this.step({ nodeId: n.id, status: 'warning', t: ctx.t + ms, realMs: 0, realLabel: 'no delay', title: 'Cache unavailable, continuing without it', why: 'A cache should make the app faster, not be required for it to work, so the app carries on and does the full work.' })
          continue
        }
        return { ok: false, ms }
      }
    }
    if (cacheMiss && this.answer) {
      this.step({ nodeId: cacheMiss.id, fromId: n.id, status: 'ok', t: ctx.t + ms, realMs: 1, title: 'Stores the answer in the cache', why: 'The next user who asks the same question gets this answer from memory, skipping the model call.' })
      ms += 1
    }
    return { ok: true, ms }
  }

  work(n: SimNode, ctx: Ctx, mode: Mode, hopNote: string): Res {
    const id = n.id
    const from = ctx.parentId
    const a = ctx.async
    const kids = this.children(id)
    switch (n.kind) {
      case 'client': {
        const actionId = n.config.action ?? 'ask'
        if (actionId !== 'ask') return this.clientAction(n, ctx, kids, ACTIONS[actionId])
        this.step({ nodeId: id, status: 'info', t: ctx.t, realMs: 0, realLabel: 'start', title: `${shortWho(this.opts.runAs)} asks: “${this.opts.question}”`, why: `The request runs as ${principalLabel(this.opts.runAs)}. Services check this identity against IAM.` })
        if (!kids.length) {
          this.step({ nodeId: id, status: 'warning', t: ctx.t, realMs: 0, title: 'Users are not connected to anything', why: 'Connect Users to an entry point such as a load balancer or a Cloud Run service.' })
          return { ok: false, ms: 0 }
        }
        return this.callChildren(n, ctx, kids.slice(0, 1))
      }
      case 'lb': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 5, title: 'Load balancer picks a healthy backend', why: 'One global address receives the request and forwards it to a backend that passes health checks.' + hopNote, doc: DOCS.lb, simplified: 'The load balancer forwards the user’s request; requiring sign-in in front of a backend is done with Identity-Aware Proxy, which the simulator does not model.', async: a })
        this.addCost(id, 0.5, 'Data processed by the load balancer')
        return this.addMs(5, this.callChildren(n, { ...ctx, t: ctx.t + 5 }, kids))
      }
      case 'cdn': {
        if (n.config.cache === 'hit') {
          this.facts.cacheHit = true
          this.answer = 'Cached response served from the edge.'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, title: 'Cache hit at the edge', why: 'The response was already cached at an edge location near the user, so it is served without reaching your backend.' + hopNote, doc: DOCS.cdn, async: a })
          this.addCost(id, 0.2, 'Bytes served from cache')
          return { ok: true, ms: 10, short: true }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 5, title: 'Cache miss: forwarding to the origin', why: 'Nothing cached for this request yet, so Cloud CDN fetches it from the backend and may cache the response.', doc: DOCS.cdn, async: a })
        this.addCost(id, 0.3, 'Cache fill from the origin')
        return this.addMs(5, this.callChildren(n, { ...ctx, t: ctx.t + 5 }, kids))
      }
      case 'apigw': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, title: 'API Gateway checks the API config and routes the call', why: 'The gateway matches the path in its API config and calls the backend as its own service account.' + hopNote, doc: DOCS.apigw, async: a })
        this.addCost(id, 0.3, 'API calls')
        return this.addMs(10, this.callChildren(n, { ...ctx, t: ctx.t + 10 }, kids))
      }
      case 'run':
      case 'functions':
      case 'gke':
      case 'gce': {
        let ms = 0
        if ((n.kind === 'run' || n.kind === 'functions') && (n.config.minInstances ?? 0) === 0) {
          this.step({ nodeId: id, fromId: from, status: 'warning', t: ctx.t, realMs: 1500, realLabel: '≈ 1–2 s (illustrative)', title: 'Cold start: starting a container', why: 'Minimum instances is 0, so no instance was running. Cloud Run starts one before handling the request. Setting minimum instances to 1 keeps one warm, which removes this wait but is billed while idle.' + hopNote, doc: DOCS.runMin, simplified: 'Real cold starts depend on image size and startup code.', async: a })
          ms += 1500
        } else {
          const what = n.kind === 'gce' ? 'The VM’s web server' : n.kind === 'gke' ? 'A pod' : 'A warm instance'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, title: `${CATALOG[n.kind].name} receives the request`, why: `${what} is already running, so it starts handling the request straight away.` + hopNote, doc: CATALOG[n.kind].docs[0], async: a })
          ms += 20
        }
        this.addCost(id, 1, n.kind === 'gce' || n.kind === 'gke' ? 'Share of machine time' : 'Request and CPU time')
        const res = this.callChildren(n, { ...ctx, t: ctx.t + ms }, kids)
        ms += res.ms
        if (!res.ok) {
          this.step({ nodeId: id, status: 'failed', t: ctx.t + ms, realMs: 5, title: 'Returns an error to its caller', why: 'A service it depends on failed or refused the call, and this code has no fallback, so the request fails.', async: a })
          return { ok: false, ms: ms + 5 }
        }
        return { ok: true, ms, short: res.short }
      }
      case 'workflows': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 30, title: 'Workflow execution starts', why: `It will run ${kids.length} step${kids.length === 1 ? '' : 's'} in order, calling each connected service as the app's service account.`, doc: DOCS.workflows, async: a })
        this.addCost(id, 0.2 * Math.max(kids.length, 1), 'Steps executed')
        return this.addMs(30, this.callChildren(n, { ...ctx, t: ctx.t + 30 }, kids))
      }
      case 'memorystore': {
        if (n.config.cache === 'hit') {
          this.facts.cacheHit = true
          this.answer = 'Answer returned from the cache (stored after an earlier identical question).'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 1, title: 'Cache hit: answer found in Redis', why: 'The same question was answered recently, so the stored answer is returned and the rest of the pipeline is skipped. Access to Redis is controlled by the network, not by IAM.', doc: DOCS.redisTiers, async: a })
          this.addCost(id, 0.05, 'Share of cache capacity')
          return { ok: true, ms: 1, short: true }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 1, title: 'Cache miss', why: 'No stored answer for this question yet, so the app does the full work.', doc: DOCS.redisTiers, async: a })
        this.addCost(id, 0.05, 'Share of cache capacity')
        return { ok: true, ms: 1 }
      }
      case 'secret': {
        this.facts.usedSecret = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 15, title: 'Reads the latest secret version', why: 'The app loads its API key at run time instead of keeping it in code. Every access is recorded in audit logs.', doc: DOCS.secret, async: a })
        this.addCost(id, 0.05, 'Access operation')
        return { ok: true, ms: 15 }
      }
      case 'storage': {
        if (mode === 'upload') {
          this.ingest = true
          this.step({ nodeId: id, status: 'ok', t: ctx.t, realMs: 300, title: `${shortWho(this.opts.runAs)} uploads ${DOC_NAME}`, why: `Writing an object needs Storage Object Admin (or a role with create permission). The file is stored in the ${STORAGE_CLASS_INFO[n.config.storageClass ?? 'STANDARD'].label} class.`, doc: DOCS.storageRoles })
          this.addCost(id, 0.1, 'Write operation')
          return this.storageEvents(n, { ...ctx, t: ctx.t + 300 }, kids, 300)
        }
        const cls = STORAGE_CLASS_INFO[n.config.storageClass ?? 'STANDARD']
        const fee = cls.retrievalFee
          ? ` ${cls.label} adds a retrieval fee for every read and has a ${cls.minDays}-day minimum storage duration, so reading it on every request is the wrong class for this pattern.`
          : ''
        this.step({ nodeId: id, fromId: from, status: fee ? 'warning' : 'ok', t: ctx.t, realMs: 40, realLabel: 'milliseconds', title: `Reads ${this.ingest ? DOC_NAME : 'the source document'} (${cls.label})`, why: `Every storage class returns data in milliseconds.${fee}` + hopNote, doc: DOCS.storageClasses, async: a })
        this.ingestedText = this.ingestedText || this.ingest
        this.addCost(id, cls.retrievalFee ? 0.1 + { NEARLINE: 1, COLDLINE: 2, ARCHIVE: 5 }[n.config.storageClass as 'NEARLINE'] : 0.1, cls.retrievalFee ? `Read operation plus ${cls.label} retrieval fee (relative)` : 'Read operation')
        return { ok: true, ms: 40 }
      }
      case 'docai': {
        if (!this.ingest) {
          this.step({ nodeId: id, fromId: from, status: 'warning', t: ctx.t, realMs: 0, title: 'Nothing to parse', why: 'Document AI processes uploaded documents. Start the run from a Cloud Storage upload to send it a file.', async: a })
          return { ok: true, ms: 0 }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 8000, realLabel: 'seconds (illustrative)', title: `Extracts text from ${INGEST_PAGES} pages`, why: `The processor runs OCR and layout parsing, then the code splits the text into ${INGEST_CHUNKS} chunks ready to embed.`, doc: DOCS.docai, async: a })
        this.ingestedText = true
        this.addCost(id, INGEST_PAGES * 0.5, `${INGEST_PAGES} pages processed`)
        return { ok: true, ms: 8000 }
      }
      case 'embeddings': {
        if (this.ingest) {
          const note = this.ingestedText ? '' : ' No parser ran first, so this assumes the file was already plain text.'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 3000, realLabel: 'seconds (illustrative)', title: `Embeds ${INGEST_CHUNKS} chunks`, why: 'Each chunk becomes a vector. Documents and questions must use the same embedding model so their vectors can be compared.' + note, doc: DOCS.embeddings, async: a })
          this.vector = true
          this.addCost(id, 2, `${INGEST_CHUNKS} chunks embedded`)
          return { ok: true, ms: 3000 }
        }
        this.vector = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 150, title: 'Turns the question into a vector', why: 'The question is embedded with the same model used for the documents, so its vector lands near passages with a similar meaning.' + hopNote, doc: DOCS.embeddings, async: a })
        this.addCost(id, 0.1, 'Question tokens embedded')
        return { ok: true, ms: 150 }
      }
      case 'vectorsearch': {
        if (!this.vector) {
          this.step({ nodeId: id, fromId: from, status: 'failed', t: ctx.t, realMs: 10, title: 'No vector to search with', why: 'Vector Search compares vectors, not text. Connect Text embeddings so it runs before Vector Search.', doc: DOCS.vectorSearch, async: a })
          this.failed.push(id)
          return { ok: false, ms: 10 }
        }
        if (this.ingest) {
          this.facts.ingested = INGEST_CHUNKS
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 2000, realLabel: 'seconds (illustrative)', title: `Upserts ${INGEST_CHUNKS} vectors into the index`, why: 'The new vectors are added to the index, with an ID that points back to each chunk’s text, so questions can find them.', doc: DOCS.vectorSearch, simplified: 'How fast updates become searchable depends on whether the index uses batch or streaming updates.', async: a })
          this.addCost(id, 0.5, 'Index update')
          return { ok: true, ms: 2000 }
        }
        this.chunks = CHUNKS
        this.facts.retrieved = CHUNKS.length
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 30, title: 'Finds the 3 nearest passages', why: `Approximate nearest-neighbour search returns the IDs of the closest vectors; the app looks up their text. Top match: “${CHUNKS[0]}”` + hopNote, doc: DOCS.vectorSearch, async: a })
        this.addCost(id, 0.3, 'Query against the deployed index')
        return { ok: true, ms: 30 }
      }
      case 'firestore': {
        this.facts.usedMemory = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 15, title: 'Loads the conversation history', why: 'Two earlier turns from this session are read so the model can follow up on them, and this turn is saved for next time.' + hopNote, doc: DOCS.firestoreLocations, async: a })
        this.addCost(id, 0.2, 'Document reads and writes')
        return { ok: true, ms: 15 }
      }
      case 'sql': {
        this.rows = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, title: 'Runs a query on the database', why: 'Returns the order and account rows the app needs.' + hopNote, doc: DOCS.sqlHa, simplified: 'The IAM role only allows connecting; the database user and password (or IAM database authentication) are also needed.', async: a })
        this.addCost(id, 0.3, 'Share of instance time')
        return { ok: true, ms: 10 }
      }
      case 'bigquery': {
        this.rows = true
        this.facts.usedBigQuery = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 2000, realLabel: 'seconds (illustrative)', title: 'Runs a SQL query (scans 1.2 GB)', why: 'A query job reads only the columns it selects and returns 12 rows of sales by region. On-demand pricing charges by bytes scanned.' + hopNote, doc: DOCS.bigqueryIntro, async: a })
        this.addCost(id, 3, 'Bytes scanned (on-demand)')
        return { ok: true, ms: 2000 }
      }
      case 'gemini':
        return this.gemini(n, ctx, mode, hopNote)
      case 'agent':
        return this.agent(n, ctx, kids, hopNote)
      case 'pubsub': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, title: 'Publishes a message and gets an ID back', why: 'The publisher does not wait for subscribers. Pub/Sub stores the message and delivers it to each subscription in the background.', doc: DOCS.pubsub, async: a })
        this.addCost(id, 0.1, 'Message published')
        this.deliverAsync(n, ctx.t + 20, kids, ctx)
        return { ok: true, ms: 20 }
      }
      case 'tasks': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, title: 'Adds a task to the queue', why: 'The caller returns at once. Cloud Tasks sends the task to its handler at the rate the queue allows, and retries if the handler fails.', doc: DOCS.tasks, async: a })
        this.addCost(id, 0.05, 'Task operations')
        this.deliverAsync(n, ctx.t + 20, kids, ctx)
        return { ok: true, ms: 20 }
      }
      default:
        return { ok: true, ms: 0 }
    }
  }

  clientAction(n: SimNode, ctx: Ctx, kids: SimNode[], action: ActionInfo): Res {
    this.facts.action = action.id
    const who = shortWho(this.opts.runAs)
    this.step({ nodeId: n.id, status: 'info', t: ctx.t, realMs: 0, realLabel: 'start', title: `${who} wants to: ${action.title[0].toLowerCase()}${action.title.slice(1)}`, why: `This runs as ${principalLabel(this.opts.runAs)}.${action.mode === 'op' ? '' : ' ' + action.why}`, doc: action.mode === 'op' ? undefined : action.doc })
    const target = kids.find((k) => k.kind === action.kind)
    if (!target) {
      this.step({ nodeId: n.id, status: 'warning', t: ctx.t, realMs: 0, title: `Connect Users to ${CATALOG[action.kind].name}`, why: `To ${action.title.toLowerCase()}, Users must be connected to a ${CATALOG[action.kind].name} component.` })
      return { ok: false, ms: 0 }
    }
    const sub: Ctx = { ...ctx, parentId: n.id, depth: 1, path: [n.id] }
    let res: Res
    if (action.mode === 'op') res = this.op(target, action, sub)
    else res = this.visit(target.id, sub, action.mode === 'upload' ? 'upload' : 'default')
    this.facts.actionOk = res.ok
    return res
  }

  addMs(ms: number, res: Res): Res {
    return { ...res, ms: res.ms + ms }
  }

  gemini(n: SimNode, ctx: Ctx, mode: Mode, hopNote: string): Res {
    const pro = n.config.model === 'pro'
    const label = pro ? 'a larger Pro model' : 'a Flash model'
    if (mode === 'plan') {
      const ms = pro ? 2500 : 800
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title: 'Model decides which tools to call', why: `The agent sends the question and its tool descriptions to ${label}. The model replies with structured function calls; it does not run them. The agent's code runs each tool and sends the results back.`, doc: DOCS.functionCalling, async: ctx.async })
      this.addCost(n.id, pro ? 6 : 1.5, 'Planning tokens')
      return { ok: true, ms }
    }
    if (mode === 'report') {
      const ms = pro ? 2500 : 900
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title: 'Sub-agent writes its report for the lead agent', why: `${label} turns this sub-agent's tool results into a short report. The report goes back to the lead agent as a tool result, not to the user.`, doc: DOCS.agents, async: ctx.async })
      this.addCost(n.id, pro ? 8 : 2, 'Report tokens')
      return { ok: true, ms }
    }
    const ms = pro ? 4000 : 1200
    let status: StepStatus = 'ok'
    let title: string
    let why: string
    if (this.chunks.length) {
      this.facts.grounded = true
      this.answer = `You can return items within 30 days with a receipt; refunds go back to the original payment method. Sale items can be exchanged but not refunded. [Sources: ${DOC_NAME}, pages 4–5]`
      title = 'Writes a grounded answer with citations'
      why = `The prompt includes the 3 retrieved passages and tells ${label} to answer only from them and cite them. This is retrieval-augmented generation (RAG).`
    } else if (this.rows) {
      this.facts.grounded = true
      this.answer = 'Sales grew in every region last quarter; Asia led with the largest increase. (Built from the 12 query rows.)'
      title = 'Answers from the query results'
      why = `The query rows are added to the prompt, so ${label} summarises real data instead of guessing.`
    } else {
      status = 'warning'
      this.answer = 'A general answer from the model’s training data. It may sound confident and still be wrong for your business.'
      title = 'Answers without any of your data'
      why = 'Nothing was retrieved before this call, so the model can only use what it learned in training. It may make up a plausible but wrong answer. Add embeddings and Vector Search before it to ground the answer.'
    }
    if (this.facts.usedMemory) why += ' Earlier turns from Firestore are included, so follow-up questions make sense.'
    this.step({ nodeId: n.id, fromId: ctx.parentId, status, t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title, why: why + hopNote, doc: DOCS.genai, simplified: 'Real response times depend on the model, prompt size and output length.', async: ctx.async })
    this.addCost(n.id, pro ? 16 : 4, `${pro ? 'Pro' : 'Flash'} input and output tokens`)
    return { ok: true, ms }
  }

  agent(n: SimNode, ctx: Ctx, kids: SimNode[], hopNote: string): Res {
    const model = kids.find((k) => k.kind === 'gemini')
    if (ctx.depth > 1 && this.node(ctx.parentId ?? n.id).kind === 'agent') this.facts.subAgents += 1
    if (!model) {
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'failed', t: ctx.t, realMs: 10, title: 'Agent has no model', why: 'An agent needs a model to decide what to do. Connect a Gemini model to this agent.', doc: DOCS.agents, async: ctx.async })
      this.failed.push(n.id)
      return { ok: false, ms: 10 }
    }
    const tools = kids.filter((k) => k.id !== model.id)
    this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: 30, title: `Agent starts (${tools.length} tool${tools.length === 1 ? '' : 's'} available)`, why: 'Agent Runtime runs the agent code. Each connected service is offered to the model as a tool or a sub-agent.' + hopNote, doc: DOCS.agents, async: ctx.async })
    this.addCost(n.id, 1, 'Agent compute time')
    let ms = 30
    const sub: Ctx = { ...ctx, caller: 'sa:app', parentId: n.id, depth: ctx.depth + 1 }
    const plan = this.visit(model.id, { ...sub, t: ctx.t + ms }, 'plan')
    ms += plan.ms
    if (!plan.ok) {
      this.step({ nodeId: n.id, status: 'failed', t: ctx.t + ms, realMs: 5, title: 'Agent stops: the model call failed', why: 'Without the model’s plan the agent cannot continue. Retrying with backoff, or queueing work, helps with rate limits.', async: ctx.async })
      return { ok: false, ms: ms + 5 }
    }
    for (const tool of tools) {
      this.facts.toolCalls += 1
      const res = this.visit(tool.id, { ...sub, t: ctx.t + ms })
      ms += res.ms
      if (res.short) return { ok: true, ms, short: true }
      if (!res.ok) {
        this.step({ nodeId: n.id, status: 'warning', t: ctx.t + ms, realMs: 5, title: `Tool ${CATALOG[tool.kind].name} failed`, why: 'The error is passed back to the model as the tool result, so the final answer says that part could not be done.', async: ctx.async })
        this.log(ctx.t + ms, 'WARNING', n.id, `Tool call to ${CATALOG[tool.kind].name} failed`)
        ms += 5
      }
    }
    const isSub = !!ctx.parentId && this.node(ctx.parentId).kind === 'agent'
    const final = this.visit(model.id, { ...sub, t: ctx.t + ms }, isSub ? 'report' : 'default')
    ms += final.ms
    if (final.ok && tools.length && !isSub) this.answer = `${this.answer ?? ''} (The agent made ${tools.length} tool call${tools.length === 1 ? '' : 's'} before answering.)`.trim()
    return { ok: final.ok, ms }
  }

  storageEvents(n: SimNode, ctx: Ctx, kids: SimNode[], offset: number): Res {
    for (const kid of kids) {
      const toTopic = kid.kind === 'pubsub'
      this.step({ nodeId: kid.id, fromId: n.id, status: 'ok', t: ctx.t, realMs: 100, realLabel: 'well under a second (illustrative)', title: toTopic ? 'Sends an OBJECT_FINALIZE notification' : 'Event trigger fires for the new object', why: toTopic ? 'Cloud Storage publishes a notification when an object is created. Its service agent needs permission to publish to the topic.' : 'An event trigger delivers the new-object event, calling the target as the trigger’s service account.', doc: DOCS.storageNotifications, async: true })
      this.visit(kid.id, { ...ctx, caller: toTopic ? 'service-agent' : 'sa:app', parentId: n.id, t: ctx.t + 100, depth: ctx.depth + 1, async: true, path: [...ctx.path, n.id] })
    }
    return { ok: true, ms: offset - offset }
  }

  deliverAsync(n: SimNode, t: number, kids: SimNode[], ctx: Ctx) {
    const queue = n.kind === 'tasks'
    for (const kid of kids) {
      const deliverAt = t + (queue ? 100 : 50)
      const res = this.visit(kid.id, { ...ctx, caller: 'sa:app', parentId: n.id, t: deliverAt, depth: ctx.depth + 1, async: true, path: [...ctx.path, n.id] })
      let end = deliverAt + res.ms
      if (!res.ok) {
        const backoff = queue || n.config.retry === 'backoff'
        const delays = backoff ? [10_000, 20_000, 40_000] : [0, 0, 0]
        for (const [i, d] of delays.entries()) {
          end += d
          this.step({
            nodeId: n.id,
            fromId: kid.id,
            status: 'warning',
            t: end,
            realMs: d,
            realLabel: d ? formatMs(d) : 'immediately',
            title: queue ? `Retry ${i + 1}: handler failed, task retried` : `Redelivery ${i + 1}: message not acknowledged`,
            why: queue
              ? 'The handler did not return a 2xx response, so Cloud Tasks retries it using the queue’s retry settings, waiting longer each time.'
              : backoff
                ? 'The subscriber did not acknowledge the message, so Pub/Sub redelivers it with exponential backoff (default minimum 10 s, maximum 600 s).'
                : 'The subscriber did not acknowledge the message. With the default retry policy Pub/Sub redelivers it immediately, which can hammer a struggling service. An exponential backoff policy spaces the retries out.',
            doc: queue ? DOCS.tasks : DOCS.pubsubRetry,
            simplified: 'Only three retries are shown. Real retries continue until the limit or expiry, or a dead-letter topic takes the message.',
            async: true,
          })
        }
      }
      this.asyncEnd = Math.max(this.asyncEnd, end)
    }
  }
}

function roleTitle(r: RoleId): string {
  return r.replace('roles/', '')
}

function shortWho(p: Caller): string {
  if (p === 'sa:app') return 'the app service account'
  if (p === 'service-agent' || p === 'network') return principalLabel(p)
  return PRINCIPALS.find((x) => x.id === p)?.label.split(' ')[0] ?? p
}

function spanName(n: SimNode, mode: string, ingest: boolean): string {
  switch (n.kind) {
    case 'client':
      return 'request'
    case 'run':
    case 'functions':
      return ingest ? 'POST /ingest' : 'POST /chat'
    case 'storage':
      return mode === 'upload' ? 'storage.objects.insert' : 'storage.objects.get'
    case 'gemini':
      return mode === 'plan' ? 'generateContent (plan)' : 'generateContent'
    case 'embeddings':
      return 'embedContent'
    case 'vectorsearch':
      return ingest ? 'upsertDatapoints' : 'findNeighbors'
    case 'bigquery':
      return 'jobs.query'
    case 'pubsub':
      return 'topics.publish'
    case 'tasks':
      return 'tasks.create'
    case 'secret':
      return 'versions.access'
    case 'firestore':
      return 'documents.get'
    case 'agent':
      return 'agent.query'
    default:
      return CATALOG[n.kind].name
  }
}

// ---------------------------------------------------------------- public API

export function standingCosts(graph: Graph): StandingCost[] {
  const out: StandingCost[] = []
  for (const n of graph.nodes) {
    const name = CATALOG[n.kind].name
    if ((n.kind === 'run' || n.kind === 'functions') && n.config.minInstances === 1)
      out.push({ nodeId: n.id, label: name, note: 'One warm instance is billed even with no traffic.' })
    if (n.kind === 'sql') out.push({ nodeId: n.id, label: name, note: n.config.ha ? 'Billed while running; the standby roughly doubles the instance cost.' : 'Billed while running, with or without queries.' })
    if (n.kind === 'memorystore') out.push({ nodeId: n.id, label: name, note: 'Capacity is billed per hour.' })
    if (n.kind === 'vectorsearch') out.push({ nodeId: n.id, label: name, note: 'A deployed index is billed per node hour, even when idle.' })
    if (n.kind === 'gce' || n.kind === 'gke') out.push({ nodeId: n.id, label: name, note: 'Machines are billed while they run.' })
    if (n.kind === 'lb') out.push({ nodeId: n.id, label: name, note: 'Forwarding rules are billed while they exist.' })
    if (n.kind === 'storage') out.push({ nodeId: n.id, label: name, note: `Stored data in ${STORAGE_CLASS_INFO[n.config.storageClass ?? 'STANDARD'].label}: ${STORAGE_CLASS_INFO[n.config.storageClass ?? 'STANDARD'].relativeAtRest} the Standard price per GB-month.` })
  }
  return out
}

export function runSimulation(graph: Graph, opts: RunOptions): RunResult {
  const r = new Runner(graph, opts)
  const start = graph.nodes.find((n) => n.id === opts.startId)
  if (!start) throw new Error('Start node missing')
  const ctx: Ctx = { caller: opts.runAs, t: 0, depth: 0, path: [], async: false }
  const res = start.kind === 'storage' ? r.visit(start.id, ctx, 'upload') : r.visit(start.id, ctx)
  const responseMs = res.ms
  const totalMs = Math.max(responseMs, r.asyncEnd)

  let outcome: RunResult['outcome'] = 'success'
  if (r.denied.length) outcome = 'denied'
  else if (r.failed.length || !res.ok) outcome = 'failed'

  const who = shortWho(opts.runAs)
  let summary: string
  if (start.kind === 'storage') {
    summary = !res.ok
      ? `The upload did not complete for ${who}.`
      : r.facts.ingested
        ? `${who}'s upload was parsed, embedded and indexed: ${r.facts.ingested} chunks are now searchable.`
        : outcome === 'success'
          ? 'The upload finished, but nothing indexed it for search.'
          : 'The upload finished, but the background processing did not.'
  } else if (r.facts.action) {
    const raw = ACTIONS[r.facts.action as Exclude<ActionId, 'ask'>].title
    const title = raw[0].toLowerCase() + raw.slice(1)
    summary = res.ok ? `${who} could ${title}.` : r.denied.length ? `${who} was refused: ${title}.` : `${who} could not ${title}.`
  } else if (!res.ok) {
    summary = r.denied.length
      ? `${who}'s request was refused by IAM at ${r.denied.map((d) => CATALOG[graph.nodes.find((n) => n.id === d.nodeId)!.kind].name).join(', ')}.`
      : `${who}'s request failed.`
  } else {
    summary = r.facts.cacheHit
      ? `${who} got an answer from the cache.`
      : r.facts.grounded
        ? `${who} got an answer grounded in your data.`
        : r.answer
          ? `${who} got an answer, but it was not grounded in your data.`
          : `${who}'s request completed.`
    if (outcome !== 'success') summary += ' Some background work failed.'
  }

  if (start.kind !== 'storage' && res.ok) {
    r.steps.push({ id: r.steps.length, nodeId: start.id, status: 'ok', title: `${who} receives the response`, why: `Total time for the user: ${formatMs(responseMs)}.`, realMs: 0, realLabel: formatMs(responseMs), animMs: 300, t: responseMs })
  }

  r.logs.sort((a, b) => a.t - b.t)
  return {
    outcome,
    summary,
    answer: res.ok ? r.answer : undefined,
    steps: r.steps,
    logs: r.logs,
    spans: r.spans,
    cost: r.cost,
    standing: standingCosts(graph),
    responseOk: res.ok,
    responseMs,
    totalMs,
    visited: [...r.visited],
    denied: r.denied,
    failed: r.failed,
    facts: r.facts,
  }
}

/** Zones a user can take down: the "a" to "c" zones of every region on the canvas. */
export function outageZones(graph: Graph): string[] {
  const regions = new Set(graph.nodes.map((n) => n.config.region).filter((r): r is string => !!r))
  return [...regions].flatMap((r) => ['a', 'b', 'c'].map((z) => `${r}-${z}`))
}
