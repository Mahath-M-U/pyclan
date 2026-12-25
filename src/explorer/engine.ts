import type { ActionInfo, Platform, StorageClassInfo } from './platform'
import type { ActionId, DocLink, Graph, Kind, PrincipalId, RoleId, SimNode } from './types'

/**
 * Simulation engine. Pure and synchronous: it works out every step, log
 * line, trace span and cost line for one request up front, and the UI then
 * animates the result. Nothing here waits in real time.
 *
 * Latencies are illustrative, not measurements. Where a provider documents a
 * duration (for example a database failover), the step links to that page.
 *
 * The engine is shared by every platform. A Platform supplies names, roles,
 * documentation links and the wording of steps that behave differently.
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
  /** The call this step answers, for the messages shown in its details. */
  call?: StepCall
}

export interface StepCall {
  /** Who calls: a component’s id. Absent for the start of a run. */
  from?: string
  /** The identity the call runs as. */
  caller: string
  /** Whether that identity is a person, the app, or the provider’s own service. */
  who: 'person' | 'app' | 'service' | 'network'
  /** What it asks for: read, write, plan, hit. */
  op: string
  action?: ActionId
  /** The roles the target wants, by name. Empty when it checks none. */
  needs: string[]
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
  /** A web firewall refused the request because a rule matched. */
  blocked: boolean
  /** People saw a dashboard: from the warehouse, or from the copy the tool keeps. */
  board?: 'live' | 'copy'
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

export function principalLabel(pl: Platform, p: Caller): string {
  if (p === 'service-agent') return pl.serviceAgentLabel
  if (p === 'network') return 'a client on the private network'
  const found = pl.principals.find((x) => x.id === p)
  return found ? found.email : p
}

// ---------------------------------------------------------------- helpers

export function zoneOf(p: Platform, node: SimNode): string | undefined {
  if (!['gce', 'gke', 'sql', 'memorystore', 'files'].includes(node.kind)) return undefined
  // A regional file system is reached through every zone, so no single one is its home.
  if (node.kind === 'files' && node.config.ha) return undefined
  return node.config.zone ?? (node.config.region ? p.zoneId(node.config.region, 0) : undefined)
}

/** Kinds that run your code: their outgoing calls use the app's identity. */
function actsAsServiceAccount(p: Platform, kind: Kind): boolean {
  return p.computeKinds.includes(kind) || ['pubsub', 'tasks', 'scheduler', 'spark', 'bi'].includes(kind)
}

export function storageClassOf(p: Platform, id?: string): StorageClassInfo {
  return p.storageClasses.find((c) => c.id === id) ?? p.storageClasses.find((c) => c.id === p.defaultStorageClass) ?? p.storageClasses[0]
}

function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m)
}

const LEAF_KINDS: Kind[] = ['storage', 'files', 'sql', 'firestore', 'memorystore', 'secret', 'embeddings', 'vectorsearch', 'bigquery', 'docai', 'gemini']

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
    blocked: false,
    actionOk: false,
  }
  private nodes: Map<string, SimNode>
  private bindings: { principal: PrincipalId; role: RoleId }[]
  private hasIam: boolean
  private graph: Graph
  private opts: RunOptions
  p: Platform

  constructor(p: Platform, graph: Graph, opts: RunOptions) {
    this.p = p
    this.graph = graph
    this.opts = opts
    this.nodes = new Map(graph.nodes.map((n) => [n.id, n]))
    const iamNodes = graph.nodes.filter((n) => n.kind === 'iam')
    this.hasIam = iamNodes.length > 0
    this.bindings = iamNodes.flatMap((n) => n.config.bindings ?? [])
  }

  continentOf(region?: string): Continent | undefined {
    return this.p.regions.find((r) => r.id === region)?.continent
  }

  /** A component's name on this platform, such as "Cloud Run" or "AWS Lambda". */
  nm(kind: Kind): string {
    return this.p.catalog[kind].name
  }

  node(id: string): SimNode {
    const n = this.nodes.get(id)
    if (!n) throw new Error(`Unknown node ${id}`)
    return n
  }

  name(id: string): string {
    return this.p.catalog[this.node(id).kind].name
  }

  children(id: string): SimNode[] {
    const order = (n: SimNode) => {
      // While ingesting, read the uploaded file before parsing it.
      if (this.ingest && n.kind === 'storage') return 2.5
      return this.p.catalog[n.kind].callOrder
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

  /**
   * Records a step. A key lets the platform replace the wording (and doc,
   * timing) of steps that behave differently there; {name} placeholders in
   * its text are filled from vars, and note is appended to the explanation.
   */
  step(input: Omit<Step, 'id' | 'animMs' | 'realLabel'> & { realLabel?: string; key?: string; vars?: Record<string, string>; note?: string }) {
    const { key, vars = {}, note = '', ...base } = input
    const o = key ? this.p.copy[key] : undefined
    const s = o
      ? {
          ...base,
          title: o.title ? fill(o.title, vars) : base.title,
          why: (o.why ? fill(o.why, vars) : base.why) + note,
          doc: o.doc ?? base.doc,
          simplified: o.simplified !== undefined ? o.simplified || undefined : base.simplified,
          realMs: o.realMs ?? base.realMs,
          realLabel: o.realLabel ?? base.realLabel,
        }
      : { ...base, why: base.why + note }
    const full: Step = {
      ...s,
      id: this.steps.length,
      animMs: animMs(s.realMs),
      realLabel: s.realLabel ?? formatMs(s.realMs),
    }
    this.steps.push(full)
    const severity: LogEntry['severity'] =
      s.status === 'denied' || s.status === 'failed' ? 'ERROR' : s.status === 'warning' ? 'WARNING' : 'INFO'
    this.logs.push({ t: s.t, severity, resource: this.p.resource[this.node(s.nodeId).kind], message: s.title })
  }

  /** Notes who made the call, on the steps a component recorded about it. */
  private mark(since: number, id: string, ctx: Ctx, op: string, roles: RoleId[][] | null | undefined, action?: ActionId) {
    const c = ctx.caller
    const call: StepCall = {
      from: ctx.parentId,
      caller: principalLabel(this.p, c),
      who: c === 'sa:app' ? 'app' : c === 'service-agent' ? 'service' : c === 'network' ? 'network' : 'person',
      op,
      action,
      needs: (roles ?? []).map((g) => this.p.roles.find((x) => x.id === g[0])?.title ?? roleTitle(g[0])),
    }
    for (const s of this.steps.slice(since)) if (!s.call && s.nodeId === id && (s.fromId === ctx.parentId || !s.fromId)) s.call = call
  }

  /** What a visit asks a component to do. */
  private opOf(n: SimNode, mode: Mode): string {
    if (n.kind === 'storage') return mode === 'upload' ? 'write' : 'read'
    if (n.kind === 'gemini') return mode === 'plan' ? 'plan' : 'read'
    if (n.kind === 'bigquery') return mode === 'upload' ? 'write' : 'read'
    if (n.kind === 'vectorsearch') return this.ingest ? 'write' : 'read'
    if (n.kind === 'memorystore') return n.config.cache === 'hit' ? 'hit' : 'read'
    return n.kind === 'pubsub' || n.kind === 'tasks' ? 'write' : 'read'
  }

  log(t: number, severity: LogEntry['severity'], nodeId: string, message: string) {
    this.logs.push({ t, severity, resource: this.p.resource[this.node(nodeId).kind], message })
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
    const here = this.continentOf(n.config.region)
    if (!here) return { ms: 0, note: '' }
    // DNS and a web firewall answer near the user, so the way from there to a region is still the user’s.
    if (!parentId || ['client', 'dns', 'waf'].includes(this.node(parentId).kind)) {
      if (here !== this.opts.userContinent)
        return { ms: 150, note: ` Users in ${this.opts.userContinent} reach a region in ${here}, which adds a long network round trip.` }
      return { ms: 20, note: '' }
    }
    const there = this.continentOf(this.node(parentId).config.region)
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
    const who = principalLabel(this.p, caller)
    const perm = this.p.permission[needed[0]]
    const titles = needed.map((r) => this.p.roles.find((x) => x.id === r)?.title ?? roleTitle(r))
    const why = this.p.deniedWhy(who, titles, needed, this.hasIam)
    this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'denied', t, realMs: 30, title: `Permission denied for ${shortWho(this.p, caller)}`, why, doc: this.p.iamDoc[n.kind] ?? this.p.docs.iamOverview, async: ctx.async })
    if (perm) this.log(t, 'ERROR', n.id, this.p.deniedLog(perm, who))
    this.denied.push({ nodeId: n.id, principal: caller as PrincipalId, roles: needed })
    return false
  }

  /** A single direct operation on one component, such as a download or a query. */
  op(target: SimNode, action: ActionInfo, ctx: Ctx): Res {
    this.visited.add(target.id)
    const start = ctx.t
    let t = ctx.t
    const spanId = this.span(action.permission ?? action.title, target.id, start, ctx)
    const since = this.steps.length
    const finish = (res: Res): Res => {
      this.mark(since, target.id, action.rolesFor === 'app' ? { ...ctx, caller: 'sa:app' } : ctx, 'read', action.roles, action.id)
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
        this.step({ nodeId: target.id, fromId: ctx.parentId, status: 'info', t, realMs: 0, realLabel: 'no delay', key: 'op.sign', title: 'The app signs the URL as its service account', why: 'The URL carries the signer’s access, so IAM checks the app service account, not the person who opens the link.', doc: this.p.docs.saPermissions, async: ctx.async })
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
      this.step({ nodeId: target.id, fromId: ctx.parentId, status: 'failed', t, realMs: 50, key: 'fail.generic', title: '503 UNAVAILABLE: the service returned an error', why: 'You switched on failure for this component, so the operation fails.', async: ctx.async })
      this.failed.push(target.id)
      return finish({ ok: false, ms: t - start + 50 })
    }
    let why = action.why + hop.note
    let status: StepStatus = 'ok'
    if (target.kind === 'storage' && (action.id === 'storage.download' || action.id === 'storage.signedUrl')) {
      const cls = storageClassOf(this.p, target.config.storageClass)
      if (cls.restore) t += this.restore(target, cls, t, ctx)
      if (cls.retrievalFee) {
        status = 'warning'
        why += ` This object is in ${cls.label}, so the download adds a retrieval fee.`
      }
    }
    this.step({ nodeId: target.id, fromId: ctx.parentId, status, t, realMs: action.realMs, realLabel: action.realLabel, title: action.done, why, doc: action.doc, simplified: action.simplified, async: ctx.async })
    if (action.permission) this.log(t, 'INFO', target.id, `${action.permission} allowed for ${principalLabel(this.p, action.rolesFor === 'app' ? 'sa:app' : ctx.caller)}`)
    this.addCost(target.id, 0.1, action.title)
    return finish({ ok: true, ms: t - start + action.realMs })
  }

  /** Archive tiers that must be restored before a read: adds the wait and returns it. */
  restore(n: SimNode, cls: StorageClassInfo, t: number, ctx: Ctx): number {
    const r = cls.restore!
    this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'warning', t, realMs: r.ms, realLabel: r.label, key: 'restore', vars: { cls: cls.label }, title: `Restores the object from ${cls.label} first`, why: r.why, doc: r.doc, simplified: 'The simulator restores and reads in one go. In reality a read before the restore finishes is refused, and the app has to start the restore, wait, then read.', async: ctx.async })
    this.addCost(n.id, cls.retrievalUnits, `${cls.label} restore (relative)`)
    return r.ms
  }

  // -------------------------------------------------- zone outage

  /** Returns null if the node is unaffected, or the outcome of the outage. */
  outage(n: SimNode, t: number): { ok: boolean; ms: number } | null {
    const zone = this.opts.zoneOutage
    if (!zone) return null
    const region = this.p.regionOfZone(zone)
    const nodeZone = zoneOf(this.p, n)
    const id = n.id
    switch (n.kind) {
      case 'gce':
        if (nodeZone !== zone) return null
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', key: 'outage.gce', vars: { zone }, title: 'VM unavailable: its zone is down', why: `This VM runs only in ${zone}. A single VM has no copy in another zone, so it is down until the zone recovers. Spreading VMs across zones in a managed instance group avoids this.`, doc: this.p.docs.regionsZones })
        return { ok: false, ms: 0 }
      case 'gke':
        if (n.config.clusterType === 'regional') {
          if (n.config.region !== region) return null
          this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', key: 'outage.gke.regional', title: 'Regional cluster keeps serving', why: 'A regional cluster runs control plane replicas and nodes in several zones, so losing one zone does not take the cluster down.', doc: this.p.docs.gkeRegional, simplified: 'Pods that were on nodes in the failed zone are rescheduled; the simulator skips that.' })
          return { ok: true, ms: 0 }
        }
        if (nodeZone !== zone) return null
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', key: 'outage.gke.zonal', vars: { zone }, title: 'Zonal cluster unavailable', why: `A zonal cluster has its control plane and nodes in ${zone}, so it is unavailable while that zone is down. A regional cluster would keep serving.`, doc: this.p.docs.gkeRegional })
        return { ok: false, ms: 0 }
      case 'sql':
        if (nodeZone !== zone) return null
        if (n.config.ha) {
          this.facts.failedOver = true
          const failover = this.p.copy['outage.sql.ha']?.realMs ?? 60_000
          this.step({ nodeId: id, status: 'warning', t, realMs: 60_000, realLabel: 'about 60 s (documented)', key: 'outage.sql.ha', title: 'Failover to the standby in another zone', why: 'The primary zone is down, so Cloud SQL promotes the standby in the second zone. Google documents that the instance is unavailable for about sixty seconds during failover, and open connections drop.', doc: this.p.docs.sqlHa })
          return { ok: true, ms: failover }
        }
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', key: 'outage.sql.single', vars: { zone }, title: 'Database unavailable: no standby', why: `Without high availability the instance lives only in ${zone}, so there is nothing to fail over to. Turning on high availability adds a standby in another zone.`, doc: this.p.docs.sqlHa })
        return { ok: false, ms: 0 }
      case 'memorystore':
        if (nodeZone !== zone) return null
        if (n.config.tier === 'standard') {
          this.facts.failedOver = true
          const failover = this.p.copy['outage.cache.replica']?.realMs ?? 15_000
          this.step({ nodeId: id, status: 'warning', t, realMs: 15_000, realLabel: 'short interruption', key: 'outage.cache.replica', title: 'Failover to the replica', why: 'Standard tier keeps a replica in another zone and fails over to it when the primary fails.', doc: this.p.docs.redisTiers, simplified: 'Google does not state a failover duration on this page; the time shown is illustrative.' })
          return { ok: true, ms: failover }
        }
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', key: 'outage.cache.single', title: 'Cache unavailable: Basic tier has no replica', why: 'Basic tier is a single node with no replica and no automatic failover, so the cache is down while its zone is down.', doc: this.p.docs.redisTiers })
        return { ok: false, ms: 0 }
      case 'run':
      case 'functions':
        if (n.config.region !== region) return null
        this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', key: 'outage.run', title: 'Traffic routed to healthy zones', why: 'Cloud Run is regional: Google documents that if a zone fails, traffic is routed to the other zones in the region.', doc: this.p.docs.runZonal })
        return { ok: true, ms: 0 }
      case 'storage':
        if (n.config.region !== region || (n.config.locationType ?? 'region') !== 'region') return null
        this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', key: 'outage.storage', title: 'Bucket still available', why: 'Data stored in a region is redundant across multiple zones in that region, so one zone failing does not lose access.', doc: this.p.docs.storageLocations })
        return { ok: true, ms: 0 }
      case 'files':
        if (n.config.ha) {
          if (n.config.region !== region) return null
          this.step({ nodeId: id, status: 'info', t, realMs: 0, realLabel: 'no delay', key: 'outage.files.regional', title: 'File system still available', why: 'The files are kept in several zones of the region, so losing one zone does not lose access to them.', doc: this.p.catalog.files.docs[0] })
          return { ok: true, ms: 0 }
        }
        if (nodeZone !== zone) return null
        this.step({ nodeId: id, status: 'failed', t, realMs: 0, realLabel: 'until the zone recovers', key: 'outage.files.zonal', vars: { zone }, title: 'File system unavailable: its zone is down', why: `The files are kept only in ${zone}, so nothing can read them until the zone recovers. A regional choice keeps them in several zones.`, doc: this.p.catalog.files.docs[0] })
        return { ok: false, ms: 0 }
      default:
        return null
    }
  }

  // -------------------------------------------------- visiting

  visit(id: string, ctx: Ctx, mode: Mode = 'default'): Res {
    const n = this.node(id)
    const info = this.p.catalog[n.kind]
    // Only services that call others can loop; reading the same bucket twice is fine.
    const caller = !LEAF_KINDS.includes(n.kind)
    if ((caller && ctx.path.includes(id)) || ctx.depth > 14) {
      this.step({ nodeId: id, fromId: ctx.parentId, status: 'warning', t: ctx.t, realMs: 0, title: `Loop detected at ${info.name}`, why: 'This connection leads back to a service already in this request, so the simulator stops here instead of calling it forever.' })
      return { ok: true, ms: 0 }
    }
    this.visited.add(id)
    const start = ctx.t
    let t = ctx.t
    const spanId = this.span(spanName(this.p, n, mode, this.ingest), id, start, ctx)
    const since = this.steps.length
    const finish = (res: Res): Res => {
      this.mark(since, id, ctx, this.opOf(n, mode), this.p.requiredRoles(n, mode === 'upload'))
      const span = this.spans[spanId]
      span.duration = Math.max(res.ms, 1)
      if (!res.ok) span.status = 'error'
      return res
    }

    // Network hop to reach this service.
    const hop = this.hop(ctx.parentId, n)
    t += hop.ms

    // IAM check for the caller.
    const roles = this.p.requiredRoles(n, mode === 'upload')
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
        ? `You switched on failure for this component. Model endpoints return 429 when a project exceeds its quota or the shared capacity is busy. Callers should retry with backoff, or put requests on a queue such as ${this.nm('tasks')}.`
        : 'You switched on failure for this component, so it returns an error. Callers decide what happens next: retry, fall back, or report the error.'
      this.step({ nodeId: id, fromId: ctx.parentId, status: 'failed', t, realMs: 50 + hop.ms, key: gem ? 'fail.model' : 'fail.generic', title, why, doc: gem ? this.p.docs.genai : undefined, async: ctx.async })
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
    const caller: Caller = this.p.serviceCallerKinds?.includes(n.kind)
      ? 'service-agent'
      : actsAsServiceAccount(this.p, n.kind)
        ? 'sa:app'
        : ctx.caller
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
      this.step({ nodeId: cacheMiss.id, fromId: n.id, status: 'ok', t: ctx.t + ms, realMs: 1, call: { from: n.id, caller: principalLabel(this.p, 'sa:app'), who: 'app', op: 'write', needs: [] }, title: 'Stores the answer in the cache', why: 'The next user who asks the same question gets this answer from memory, skipping the model call.' })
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
        if (actionId !== 'ask') return this.clientAction(n, ctx, kids, this.p.actions[actionId])
        const opens = kids[0]?.kind === 'bi' ? 'opens the sales dashboard' : kids[0]?.kind === 'spark' ? 'submits the job “sales by region”' : `asks: “${this.opts.question}”`
        this.step({ nodeId: id, status: 'info', t: ctx.t, realMs: 0, realLabel: 'start', title: `${shortWho(this.p, this.opts.runAs)} ${opens}`, why: `The request runs as ${principalLabel(this.p, this.opts.runAs)}. Services check this identity against IAM.` })
        if (!kids.length) {
          this.step({ nodeId: id, status: 'warning', t: ctx.t, realMs: 0, title: 'Users are not connected to anything', why: `Connect Users to an entry point such as ${this.nm('lb')} or ${this.nm('run')}.` })
          return { ok: false, ms: 0 }
        }
        return this.callChildren(n, ctx, kids.slice(0, 1))
      }
      case 'lb': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 5, key: 'lb', note: hopNote, title: 'Load balancer picks a healthy backend', why: 'One global address receives the request and forwards it to a backend that passes health checks.', doc: this.p.docs.lb, simplified: 'The load balancer forwards the user’s request; requiring sign-in in front of a backend is done with Identity-Aware Proxy, which the simulator does not model.', async: a })
        this.addCost(id, 0.5, 'Data processed by the load balancer')
        return this.addMs(5, this.callChildren(n, { ...ctx, t: ctx.t + 5 }, kids))
      }
      case 'dns': {
        const next = kids[0]
        if (!next) {
          this.step({ nodeId: id, fromId: from, status: 'failed', t: ctx.t, realMs: 20, title: 'The name leads nowhere', why: `The zone has no record for this name yet. Connect ${this.nm('dns')} to what the name should point to, such as ${this.nm('lb')}.`, doc: this.p.catalog.dns.docs[0], async: a })
          this.failed.push(id)
          return { ok: false, ms: 20 }
        }
        const known = n.config.cache === 'hit'
        const ms = known ? 0 : 30
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: ms, realLabel: known ? 'no delay' : undefined, key: known ? 'dns.known' : 'dns', title: known ? 'The address is still remembered' : `The name shop.example is turned into the address of ${this.nm(next.kind)}`, why: known ? 'The computer asked for this name a short while ago and keeps the answer until its lifetime (TTL) is over, so nobody has to be asked.' : 'The browser asks which address belongs to the name. The name servers of the zone answer with the address and a lifetime (TTL), here 300 seconds. Until then the answer is remembered.', doc: this.p.catalog.dns.docs[0], simplified: 'Drawn in the path to show the order. The browser then calls the address itself: the request does not travel through DNS.', async: a })
        if (!known) this.addCost(id, 0.01, 'One DNS question')
        return this.addMs(ms, this.callChildren(n, { ...ctx, t: ctx.t + ms }, [next]))
      }
      case 'waf': {
        const next = kids[0]
        const simplified = `Drawn as its own box to show the order. In reality it is a set of rules attached to ${next ? this.nm(next.kind) : 'the service behind it'}, which asks it about each request.`
        this.addCost(id, 0.1, 'One request inspected')
        if (n.config.traffic === 'attack' && n.config.onMatch !== 'count') {
          this.facts.blocked = true
          this.step({ nodeId: id, fromId: from, status: 'failed', t: ctx.t, realMs: 2, key: 'waf.block', title: '403 Forbidden: a rule matched the request', why: 'The search field contains a piece of SQL, which a ready-made rule knows as an attack. The firewall answers by itself, so nothing behind it does any work.' + hopNote, doc: this.p.catalog.waf.docs[0], simplified, async: a })
          this.failed.push(id)
          return { ok: false, ms: 2 }
        }
        const counted = n.config.traffic === 'attack'
        this.step({ nodeId: id, fromId: from, status: counted ? 'warning' : 'ok', t: ctx.t, realMs: 2, key: counted ? 'waf.count' : 'waf.pass', title: counted ? 'A rule matched, but it only counts' : 'No rule matches, so the request goes on', why: (counted ? 'The search field contains a piece of SQL. In this mode the match is written to the log and the request goes on, so the attack reaches your app. Use it to test new rules, and then switch to blocking.' : 'The firewall compares the request with its rules: known attacks, blocked addresses and how many requests one address sends.') + hopNote, doc: this.p.catalog.waf.docs[0], simplified, async: a })
        return this.addMs(2, this.callChildren(n, { ...ctx, t: ctx.t + 2 }, kids.slice(0, 1)))
      }
      case 'scheduler':
        return this.scheduled(n, ctx, kids)
      case 'spark': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 200, key: 'spark.submit', title: 'Accepts the job and gives back an ID', why: 'The caller does not wait for the result. The job runs on its own machines and as its own identity.' + hopNote, doc: this.p.catalog.spark.docs[0], async: a })
        this.asyncEnd = Math.max(this.asyncEnd, ctx.t + 200 + this.sparkJob(n, { ...ctx, t: ctx.t + 200, async: true }, kids))
        return { ok: true, ms: 200 }
      }
      case 'bi': {
        this.addCost(id, 0.1, 'Share of licences or capacity')
        if (n.config.cache === 'hit' || !kids.length) {
          this.facts.board = 'copy'
          this.step({ nodeId: id, fromId: from, status: kids.length ? 'ok' : 'warning', t: ctx.t, realMs: 300, key: 'bi.copy', title: 'Draws the charts from its own copy', why: 'The tool keeps the rows from the last refresh. That is fast and asks the warehouse nothing, but the numbers are only as new as that refresh.' + (kids.length ? '' : ` Nothing is connected, so the copy is never refreshed. Connect ${this.nm('bigquery')}.`), doc: this.p.catalog.bi.docs[0], async: a })
          this.answer = 'Sales by region, as of the last refresh.'
          return { ok: true, ms: 300 }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 100, key: 'bi.live', title: 'Turns each chart into an SQL query', why: 'The report asks the data source each time somebody opens it. The numbers are current, and every reader causes queries.' + hopNote, doc: this.p.catalog.bi.docs[0], simplified: 'One query stands for all the charts on the page.', async: a })
        const res = this.callChildren(n, { ...ctx, t: ctx.t + 100 }, kids)
        if (!res.ok) {
          this.step({ nodeId: id, status: 'failed', t: ctx.t + 100 + res.ms, realMs: 5, title: 'Returns an error: the charts stay empty', why: 'The data source refused the query or did not answer. The page opens, and shows an error where the charts should be.', async: a })
          return { ok: false, ms: 105 + res.ms }
        }
        this.facts.board = 'live'
        this.answer = 'Sales by region, as of now.'
        return { ok: true, ms: 100 + res.ms }
      }
      case 'cdn': {
        if (n.config.cache === 'hit') {
          this.facts.cacheHit = true
          this.answer = 'Cached response served from the edge.'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, title: 'Cache hit at the edge', why: 'The response was already cached at an edge location near the user, so it is served without reaching your backend.' + hopNote, doc: this.p.docs.cdn, async: a })
          this.addCost(id, 0.2, 'Bytes served from cache')
          return { ok: true, ms: 10, short: true }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 5, key: 'cdn.miss', title: 'Cache miss: forwarding to the origin', why: `Nothing cached for this request yet, so ${this.nm('cdn')} fetches it from the backend and may cache the response.`, doc: this.p.docs.cdn, async: a })
        this.addCost(id, 0.3, 'Cache fill from the origin')
        return this.addMs(5, this.callChildren(n, { ...ctx, t: ctx.t + 5 }, kids))
      }
      case 'apigw': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, key: 'apigw', note: hopNote, title: 'API Gateway checks the API config and routes the call', why: 'The gateway matches the path in its API config and calls the backend as its own service account.', doc: this.p.docs.apigw, async: a })
        this.addCost(id, 0.3, 'API calls')
        return this.addMs(10, this.callChildren(n, { ...ctx, t: ctx.t + 10 }, kids))
      }
      case 'run':
      case 'functions':
      case 'gke':
      case 'gce': {
        let ms = 0
        if (this.p.coldStartKinds.includes(n.kind) && (n.config.minInstances ?? 0) === 0) {
          this.step({ nodeId: id, fromId: from, status: 'warning', t: ctx.t, realMs: 1500, realLabel: '≈ 1–2 s (illustrative)', key: `coldStart.${n.kind}`, note: hopNote, title: 'Cold start: starting a container', why: 'Minimum instances is 0, so no instance was running. Cloud Run starts one before handling the request. Setting minimum instances to 1 keeps one warm, which removes this wait but is billed while idle.', doc: this.p.docs.runMin, simplified: 'Real cold starts depend on image size and startup code.', async: a })
          ms += 1500
        } else {
          const what = n.kind === 'gce' ? 'The VM’s web server' : n.kind === 'gke' ? 'A pod' : 'A warm instance'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, key: `warm.${n.kind}`, note: hopNote, title: `${this.p.catalog[n.kind].name} receives the request`, why: `${what} is already running, so it starts handling the request straight away.`, doc: this.p.catalog[n.kind].docs[0], async: a })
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
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 30, title: 'Workflow execution starts', why: `It will run ${kids.length} step${kids.length === 1 ? '' : 's'} in order, calling each connected service as ${this.p.terms.app}.`, doc: this.p.docs.workflows, async: a })
        this.addCost(id, 0.2 * Math.max(kids.length, 1), 'Steps executed')
        return this.addMs(30, this.callChildren(n, { ...ctx, t: ctx.t + 30 }, kids))
      }
      case 'memorystore': {
        if (n.config.cache === 'hit') {
          this.facts.cacheHit = true
          this.answer = 'Answer returned from the cache (stored after an earlier identical question).'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 1, key: 'cache.hit', title: 'Cache hit: answer found in Redis', why: 'The same question was answered recently, so the stored answer is returned and the rest of the pipeline is skipped. Access to Redis is controlled by the network, not by IAM.', doc: this.p.docs.redisTiers, async: a })
          this.addCost(id, 0.05, 'Share of cache capacity')
          return { ok: true, ms: 1, short: true }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 1, title: 'Cache miss', why: 'No stored answer for this question yet, so the app does the full work.', doc: this.p.docs.redisTiers, async: a })
        this.addCost(id, 0.05, 'Share of cache capacity')
        return { ok: true, ms: 1 }
      }
      case 'secret': {
        this.facts.usedSecret = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 15, title: 'Reads the latest secret version', why: 'The app loads its API key at run time instead of keeping it in code. Every access is recorded in audit logs.', doc: this.p.docs.secret, async: a })
        this.addCost(id, 0.05, 'Access operation')
        return { ok: true, ms: 15 }
      }
      case 'storage': {
        if (mode === 'upload') {
          this.ingest = true
          const cls = storageClassOf(this.p, n.config.storageClass).label
          this.step({ nodeId: id, status: 'ok', t: ctx.t, realMs: 300, key: 'storage.upload', vars: { cls }, title: `${shortWho(this.p, this.opts.runAs)} uploads ${DOC_NAME}`, why: `Writing an object needs Storage Object Admin (or a role with create permission). The file is stored in the ${cls} class.`, doc: this.p.docs.storageRoles })
          this.addCost(id, 0.1, 'Write operation')
          return this.storageEvents(n, { ...ctx, t: ctx.t + 300 }, kids, 300)
        }
        const cls = storageClassOf(this.p, n.config.storageClass)
        const wait = cls.restore ? this.restore(n, cls, ctx.t, ctx) : 0
        const fee = cls.retrievalFee
          ? ` ${cls.label} adds a retrieval fee for every read and has a ${cls.minDays}-day minimum storage duration, so reading it on every request is the wrong class for this pattern.`
          : ''
        const speed = cls.restore
          ? 'Once restored, the object reads in milliseconds.'
          : this.p.storageClasses.some((x) => x.restore)
            ? 'This storage class returns data in milliseconds.'
            : 'Every storage class returns data in milliseconds.'
        this.step({ nodeId: id, fromId: from, status: fee ? 'warning' : 'ok', t: ctx.t + wait, realMs: 40, realLabel: 'milliseconds', title: `Reads ${this.ingest ? DOC_NAME : 'the source document'} (${cls.label})`, why: `${speed}${fee}` + hopNote, doc: this.p.docs.storageClasses, async: a })
        this.ingestedText = this.ingestedText || this.ingest
        this.addCost(id, cls.retrievalFee && !cls.restore ? 0.1 + cls.retrievalUnits : 0.1, cls.retrievalFee && !cls.restore ? `Read operation plus ${cls.label} retrieval fee (relative)` : 'Read operation')
        return { ok: true, ms: wait + 40 }
      }
      case 'files': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 3, realLabel: 'a few milliseconds', key: 'files', note: hopNote, title: 'Reads a file from the shared folder', why: 'The app opens the file by its path, as if it were on a local disk. Every machine that mounts the file system sees the same files.', doc: this.p.catalog.files.docs[0], async: a })
        this.addCost(id, 0.1, 'Share of file storage')
        return { ok: true, ms: 3 }
      }
      case 'docai': {
        if (!this.ingest) {
          this.step({ nodeId: id, fromId: from, status: 'warning', t: ctx.t, realMs: 0, title: 'Nothing to parse', why: `${this.nm('docai')} processes uploaded documents. Start the run from a ${this.nm('storage')} upload to send it a file.`, async: a })
          return { ok: true, ms: 0 }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 8000, realLabel: 'seconds (illustrative)', title: `Extracts text from ${INGEST_PAGES} pages`, why: `The processor runs OCR and layout parsing, then the code splits the text into ${INGEST_CHUNKS} chunks ready to embed.`, doc: this.p.docs.docai, async: a })
        this.ingestedText = true
        this.addCost(id, INGEST_PAGES * 0.5, `${INGEST_PAGES} pages processed`)
        return { ok: true, ms: 8000 }
      }
      case 'embeddings': {
        if (this.ingest) {
          const note = this.ingestedText ? '' : ' No parser ran first, so this assumes the file was already plain text.'
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 3000, realLabel: 'seconds (illustrative)', title: `Embeds ${INGEST_CHUNKS} chunks`, why: 'Each chunk becomes a vector. Documents and questions must use the same embedding model so their vectors can be compared.' + note, doc: this.p.docs.embeddings, async: a })
          this.vector = true
          this.addCost(id, 2, `${INGEST_CHUNKS} chunks embedded`)
          return { ok: true, ms: 3000 }
        }
        this.vector = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 150, title: 'Turns the question into a vector', why: 'The question is embedded with the same model used for the documents, so its vector lands near passages with a similar meaning.' + hopNote, doc: this.p.docs.embeddings, async: a })
        this.addCost(id, 0.1, 'Question tokens embedded')
        return { ok: true, ms: 150 }
      }
      case 'vectorsearch': {
        if (!this.vector) {
          this.step({ nodeId: id, fromId: from, status: 'failed', t: ctx.t, realMs: 10, title: 'No vector to search with', why: `${this.nm('vectorsearch')} compares vectors, not text. Connect ${this.nm('embeddings')} so it runs before ${this.nm('vectorsearch')}.`, doc: this.p.docs.vectorSearch, async: a })
          this.failed.push(id)
          return { ok: false, ms: 10 }
        }
        if (this.ingest) {
          this.facts.ingested = INGEST_CHUNKS
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 2000, realLabel: 'seconds (illustrative)', title: `Upserts ${INGEST_CHUNKS} vectors into the index`, why: 'The new vectors are added to the index, with an ID that points back to each chunk’s text, so questions can find them.', doc: this.p.docs.vectorSearch, simplified: 'How fast updates become searchable depends on whether the index uses batch or streaming updates.', async: a })
          this.addCost(id, 0.5, 'Index update')
          return { ok: true, ms: 2000 }
        }
        this.chunks = CHUNKS
        this.facts.retrieved = CHUNKS.length
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 30, title: 'Finds the 3 nearest passages', why: `Approximate nearest-neighbour search returns the IDs of the closest vectors; the app looks up their text. Top match: “${CHUNKS[0]}”` + hopNote, doc: this.p.docs.vectorSearch, async: a })
        this.addCost(id, 0.3, 'Query against the deployed index')
        return { ok: true, ms: 30 }
      }
      case 'firestore': {
        this.facts.usedMemory = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 15, title: 'Loads the conversation history', why: 'Two earlier turns from this session are read so the model can follow up on them, and this turn is saved for next time.' + hopNote, doc: this.p.docs.firestoreLocations, async: a })
        this.addCost(id, 0.2, 'Document reads and writes')
        return { ok: true, ms: 15 }
      }
      case 'sql': {
        this.rows = true
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 10, key: 'sql', note: hopNote, title: 'Runs a query on the database', why: 'Returns the order and account rows the app needs.', doc: this.p.docs.sqlHa, simplified: 'The IAM role only allows connecting; the database user and password (or IAM database authentication) are also needed.', async: a })
        this.addCost(id, 0.3, 'Share of instance time')
        return { ok: true, ms: 10 }
      }
      case 'bigquery': {
        this.rows = true
        this.facts.usedBigQuery = true
        if (mode === 'upload') {
          this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 5000, realLabel: 'seconds (illustrative)', key: 'bigquery.load', title: 'Stores the result as a table', why: 'The four sums per region are written into a table that reports and dashboards can read. The table is replaced as a whole, so a second run changes nothing.' + hopNote, doc: this.p.catalog.bigquery.docs[0], async: a })
          this.addCost(id, 0.2, 'Rows loaded')
          return { ok: true, ms: 5000 }
        }
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 2000, realLabel: 'seconds (illustrative)', key: 'bigquery', note: hopNote, title: 'Runs a SQL query (scans 1.2 GB)', why: 'A query job reads only the columns it selects and returns 12 rows of sales by region. On-demand pricing charges by bytes scanned.', doc: this.p.docs.bigqueryIntro, async: a })
        this.addCost(id, 3, 'Bytes scanned (on-demand)')
        return { ok: true, ms: 2000 }
      }
      case 'gemini':
        return this.gemini(n, ctx, mode, hopNote)
      case 'agent':
        return this.agent(n, ctx, kids, hopNote)
      case 'pubsub': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, key: 'pubsub', title: 'Publishes a message and gets an ID back', why: 'The publisher does not wait for subscribers. Pub/Sub stores the message and delivers it to each subscription in the background.', doc: this.p.docs.pubsub, async: a })
        this.addCost(id, 0.1, 'Message published')
        this.deliverAsync(n, ctx.t + 20, kids, ctx)
        return { ok: true, ms: 20 }
      }
      case 'tasks': {
        this.step({ nodeId: id, fromId: from, status: 'ok', t: ctx.t, realMs: 20, key: 'tasks', title: 'Adds a task to the queue', why: 'The caller returns at once. Cloud Tasks sends the task to its handler at the rate the queue allows, and retries if the handler fails.', doc: this.p.docs.tasks, async: a })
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
    const who = shortWho(this.p, this.opts.runAs)
    this.step({ nodeId: n.id, status: 'info', t: ctx.t, realMs: 0, realLabel: 'start', title: `${who} wants to: ${action.title[0].toLowerCase()}${action.title.slice(1)}`, why: `This runs as ${principalLabel(this.p, this.opts.runAs)}.${action.mode === 'op' ? '' : ' ' + action.why}`, doc: action.mode === 'op' ? undefined : action.doc })
    const target = kids.find((k) => k.kind === action.kind)
    if (!target) {
      this.step({ nodeId: n.id, status: 'warning', t: ctx.t, realMs: 0, title: `Connect Users to ${this.nm(action.kind)}`, why: `To ${action.title.toLowerCase()}, Users must be connected to a ${this.p.catalog[action.kind].name} component.` })
      return { ok: false, ms: 0 }
    }
    const sub: Ctx = { ...ctx, parentId: n.id, depth: 1, path: [n.id] }
    let res: Res
    if (action.mode === 'op') res = this.op(target, action, sub)
    else res = this.visit(target.id, sub, action.mode === 'upload' ? 'upload' : 'default')
    this.facts.actionOk = res.ok
    return res
  }

  /** The clock starts a job. Nobody is waiting for the answer, so what matters is whether it finished. */
  scheduled(n: SimNode, ctx: Ctx, kids: SimNode[]): Res {
    const id = n.id
    const doc = this.p.catalog.scheduler.docs[0]
    this.step({ nodeId: id, fromId: ctx.parentId, status: 'info', t: ctx.t, realMs: 0, realLabel: 'start', key: 'scheduler.start', title: 'It is 02:00: the schedule fires', why: 'The schedule “0 2 * * *” means 02:00 every day, in the time zone you set. It calls its target as the identity you gave it, and no person has to be signed in.', doc })
    this.addCost(id, 0.01, 'One run of the schedule')
    if (!kids.length) {
      this.step({ nodeId: id, status: 'warning', t: ctx.t, realMs: 0, title: 'The schedule has nothing to start', why: `Connect ${this.nm('scheduler')} to what should run, such as ${this.nm('spark')} or ${this.nm('workflows')}.`, doc })
      return { ok: false, ms: 0 }
    }
    let ms = 0
    for (const kid of kids) {
      // On AWS the schedule’s role starts code through its own API, not through the address that users call, so the check of that address does not apply.
      const caller: Caller = this.p.id === 'aws' && ['run', 'functions'].includes(kid.kind) ? 'service-agent' : 'sa:app'
      const res = this.visit(kid.id, { ...ctx, caller, parentId: id, t: ctx.t + ms, depth: ctx.depth + 1 })
      ms += res.ms
      if (!res.ok) {
        this.step({ nodeId: id, status: 'failed', t: ctx.t + ms, realMs: 0, realLabel: 'until the next run', key: 'scheduler.fail', title: 'This run failed', why: 'No person saw an error. Set how often to try again, and an alarm for the run that is missing.', doc })
        return { ok: false, ms }
      }
    }
    return { ok: true, ms }
  }

  /** The work of a Spark job in the background. Returns how long it took. */
  sparkJob(n: SimNode, ctx: Ctx, kids: SimNode[]): number {
    const id = n.id
    const sub: Ctx = { ...ctx, caller: 'sa:app', parentId: id, depth: ctx.depth + 1 }
    let ms = 0
    const step = (status: StepStatus, realMs: number, title: string, why: string, more: { key?: string; realLabel?: string } = {}) => {
      this.step({ nodeId: id, status, t: ctx.t + ms, realMs, title, why, doc: this.p.catalog.spark.docs[0], async: true, ...more })
      ms += realMs
    }
    step('ok', 60_000, 'Starts the workers', 'The job asks for machines, and gives them back when it ends. You pay while they run.', { key: 'spark.start', realLabel: 'seconds to a minute (illustrative)' })
    const source = kids.find((k) => k.kind === 'storage')
    const table = kids.find((k) => k.kind === 'bigquery')
    if (!source) {
      step('warning', 0, 'Nothing to read', `Connect ${this.nm('storage')}, where the files with the sales are.`)
      return ms
    }
    const read = this.visit(source.id, { ...sub, t: ctx.t + ms })
    ms += read.ms
    if (!read.ok) {
      step('failed', 0, 'The job fails: it cannot read its data', 'The job runs as its own identity. That needs access to the data, whatever the person who started it may do.')
      return ms
    }
    step('ok', 180_000, 'Adds up the sales on many workers', 'Each worker takes a part of the files and adds up its own rows. Then only the small sums travel between the workers. This step is called a shuffle.', { realLabel: 'minutes (illustrative)' })
    this.addCost(id, 12, 'Workers for 4 minutes')
    if (table) {
      const wrote = this.visit(table.id, { ...sub, t: ctx.t + ms }, 'upload')
      ms += wrote.ms
      if (!wrote.ok) step('failed', 0, 'The job fails: it cannot write its result', 'The reading and adding up is lost. Check the grants for the target table before a long job.')
      return ms
    }
    if (!this.iamOk(source, 'sa:app', this.p.requiredRoles(source, true) ?? [], ctx.t + ms, sub)) {
      step('failed', 0, 'The job fails: it cannot write its result', 'It could read the files, but writing needs a grant of its own.')
      return ms
    }
    this.step({ nodeId: source.id, fromId: id, status: 'ok', t: ctx.t + ms, realMs: 2000, realLabel: 'seconds (illustrative)', title: 'Stores the result as Parquet files', why: 'The four sums per region replace the files of the last run, so a second run changes nothing. A warehouse or a dashboard can read them from here.', doc: this.p.docs.storageRoles, async: true, call: { from: id, caller: principalLabel(this.p, 'sa:app'), who: 'app', op: 'write', needs: [] } })
    this.addCost(source.id, 0.1, 'Write operations')
    return ms + 2000
  }

  addMs(ms: number, res: Res): Res {
    return { ...res, ms: res.ms + ms }
  }

  gemini(n: SimNode, ctx: Ctx, mode: Mode, hopNote: string): Res {
    const pro = n.config.model === 'pro'
    const m = this.p.modelLabels
    const label = pro ? `a larger ${m.pro} model` : `a ${m.flash} model`
    if (mode === 'plan') {
      const ms = pro ? 2500 : 800
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title: 'Model decides which tools to call', why: `The agent sends the question and its tool descriptions to ${label}. The model replies with structured function calls; it does not run them. The agent's code runs each tool and sends the results back.`, doc: this.p.docs.functionCalling, async: ctx.async })
      this.addCost(n.id, pro ? 6 : 1.5, 'Planning tokens')
      return { ok: true, ms }
    }
    if (mode === 'report') {
      const ms = pro ? 2500 : 900
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title: 'Sub-agent writes its report for the lead agent', why: `${label} turns this sub-agent's tool results into a short report. The report goes back to the lead agent as a tool result, not to the user.`, doc: this.p.docs.agents, async: ctx.async })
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
      why = `Nothing was retrieved before this call, so the model can only use what it learned in training. It may make up a plausible but wrong answer. Add embeddings and ${this.nm('vectorsearch')} before it to ground the answer.`
    }
    if (this.facts.usedMemory) why += ` Earlier turns from ${this.nm('firestore')} are included, so follow-up questions make sense.`
    this.step({ nodeId: n.id, fromId: ctx.parentId, status, t: ctx.t, realMs: ms, realLabel: `${formatMs(ms)} (illustrative)`, title, why: why + hopNote, doc: this.p.docs.genai, simplified: 'Real response times depend on the model, prompt size and output length.', async: ctx.async })
    this.addCost(n.id, pro ? 16 : 4, `${pro ? m.proShort : m.flashShort} input and output tokens`)
    return { ok: true, ms }
  }

  agent(n: SimNode, ctx: Ctx, kids: SimNode[], hopNote: string): Res {
    const model = kids.find((k) => k.kind === 'gemini')
    if (ctx.depth > 1 && this.node(ctx.parentId ?? n.id).kind === 'agent') this.facts.subAgents += 1
    if (!model) {
      this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'failed', t: ctx.t, realMs: 10, title: 'Agent has no model', why: `An agent needs a model to decide what to do. Connect ${this.nm('gemini')} to this agent.`, doc: this.p.docs.agents, async: ctx.async })
      this.failed.push(n.id)
      return { ok: false, ms: 10 }
    }
    const tools = kids.filter((k) => k.id !== model.id)
    this.step({ nodeId: n.id, fromId: ctx.parentId, status: 'ok', t: ctx.t, realMs: 30, key: 'agent.start', vars: { n: String(tools.length) }, note: hopNote, title: `Agent starts (${tools.length} tool${tools.length === 1 ? '' : 's'} available)`, why: 'Agent Runtime runs the agent code. Each connected service is offered to the model as a tool or a sub-agent.', doc: this.p.docs.agents, async: ctx.async })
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
        this.step({ nodeId: n.id, status: 'warning', t: ctx.t + ms, realMs: 5, title: `Tool ${this.nm(tool.kind)} failed`, why: 'The error is passed back to the model as the tool result, so the final answer says that part could not be done.', async: ctx.async })
        this.log(ctx.t + ms, 'WARNING', n.id, `Tool call to ${this.nm(tool.kind)} failed`)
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
      this.step({ nodeId: kid.id, fromId: n.id, status: 'ok', t: ctx.t, realMs: 100, realLabel: 'well under a second (illustrative)', key: toTopic ? 'event.topic' : 'event.trigger', title: toTopic ? 'Sends an OBJECT_FINALIZE notification' : 'Event trigger fires for the new object', why: toTopic ? 'Cloud Storage publishes a notification when an object is created. Its service agent needs permission to publish to the topic.' : 'An event trigger delivers the new-object event, calling the target as the trigger’s service account.', doc: this.p.docs.storageNotifications, async: true })
      this.visit(kid.id, { ...ctx, caller: toTopic ? 'service-agent' : (this.p.asyncCaller ?? 'sa:app'), parentId: n.id, t: ctx.t + 100, depth: ctx.depth + 1, async: true, path: [...ctx.path, n.id] })
    }
    return { ok: true, ms: offset - offset }
  }

  deliverAsync(n: SimNode, t: number, kids: SimNode[], ctx: Ctx) {
    const queue = n.kind === 'tasks'
    for (const kid of kids) {
      const deliverAt = t + (queue ? 100 : 50)
      const res = this.visit(kid.id, { ...ctx, caller: this.p.asyncCaller ?? 'sa:app', parentId: n.id, t: deliverAt, depth: ctx.depth + 1, async: true, path: [...ctx.path, n.id] })
      let end = deliverAt + res.ms
      if (!res.ok) {
        const backoff = queue || n.config.retry === 'backoff'
        const key = queue ? 'retry.tasks' : backoff ? 'retry.pubsub.backoff' : 'retry.pubsub.immediate'
        const delays = this.p.retryDelays?.(n) ?? (backoff ? [10_000, 20_000, 40_000] : [0, 0, 0])
        for (const [i, d] of delays.entries()) {
          end += d
          this.step({
            key,
            vars: { i: String(i + 1) },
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
            doc: queue ? this.p.docs.tasks : this.p.docs.pubsubRetry,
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

function shortWho(pl: Platform, p: Caller): string {
  if (p === 'sa:app') return pl.terms.app
  if (p === 'service-agent' || p === 'network') return principalLabel(pl, p)
  return pl.principals.find((x) => x.id === p)?.label.split(' ')[0] ?? p
}

function spanName(p: Platform, n: SimNode, mode: string, ingest: boolean): string {
  const key = (() => {
    switch (n.kind) {
      case 'client':
        return 'request'
      case 'run':
      case 'functions':
        return ingest ? 'ingest' : 'chat'
      case 'storage':
        return mode === 'upload' ? 'storage.put' : 'storage.get'
      case 'gemini':
        return mode === 'plan' ? 'model.plan' : 'model'
      case 'bigquery':
        return mode === 'upload' ? 'bigquery.load' : 'bigquery'
      case 'vectorsearch':
        return ingest ? 'vector.upsert' : 'vector.query'
      default:
        return n.kind
    }
  })()
  const generic: Record<string, string> = { request: 'request', ingest: 'POST /ingest', chat: 'POST /chat' }
  return p.spanNames[key] ?? generic[key] ?? p.catalog[n.kind].name
}

// ---------------------------------------------------------------- public API

export function standingCosts(p: Platform, graph: Graph): StandingCost[] {
  const out: StandingCost[] = []
  for (const n of graph.nodes) {
    const name = p.catalog[n.kind].name
    const own = p.standingNote?.(n)
    if (own !== undefined) {
      if (own) out.push({ nodeId: n.id, label: name, note: own })
      continue
    }
    if ((n.kind === 'run' || n.kind === 'functions') && n.config.minInstances === 1)
      out.push({ nodeId: n.id, label: name, note: 'One warm instance is billed even with no traffic.' })
    if (n.kind === 'sql') out.push({ nodeId: n.id, label: name, note: n.config.ha ? 'Billed while running; the standby roughly doubles the instance cost.' : 'Billed while running, with or without queries.' })
    if (n.kind === 'memorystore') out.push({ nodeId: n.id, label: name, note: 'Capacity is billed per hour.' })
    if (n.kind === 'files') out.push({ nodeId: n.id, label: name, note: 'The capacity you set is billed for as long as the instance exists, full or empty.' })
    if (n.kind === 'vectorsearch') out.push({ nodeId: n.id, label: name, note: 'A deployed index is billed per node hour, even when idle.' })
    if (n.kind === 'gce' || n.kind === 'gke') out.push({ nodeId: n.id, label: name, note: 'Machines are billed while they run.' })
    if (n.kind === 'dns') out.push({ nodeId: n.id, label: name, note: 'Each zone is billed every month, asked for or not.' })
    if (n.kind === 'waf') out.push({ nodeId: n.id, label: name, note: 'The rules are billed while they exist, on top of each request.' })
    if (n.kind === 'bi') out.push({ nodeId: n.id, label: name, note: 'People who build or read reports usually need a licence, whether they open them or not.' })
    if (n.kind === 'lb') out.push({ nodeId: n.id, label: name, note: 'Forwarding rules are billed while they exist.' })
    if (n.kind === 'storage') {
      const cls = storageClassOf(p, n.config.storageClass)
      const base = storageClassOf(p, p.defaultStorageClass).label
      out.push({ nodeId: n.id, label: name, note: `Stored data in ${cls.label}: ${cls.relativeAtRest} the ${base} price per GB-month.` })
    }
  }
  return out
}

export function runSimulation(p: Platform, graph: Graph, opts: RunOptions): RunResult {
  const r = new Runner(p, graph, opts)
  const start = graph.nodes.find((n) => n.id === opts.startId)
  if (!start) throw new Error('Start node missing')
  const ctx: Ctx = { caller: opts.runAs, t: 0, depth: 0, path: [], async: false }
  const res = start.kind === 'storage' ? r.visit(start.id, ctx, 'upload') : r.visit(start.id, ctx)
  const responseMs = res.ms
  const totalMs = Math.max(responseMs, r.asyncEnd)

  let outcome: RunResult['outcome'] = 'success'
  if (r.denied.length) outcome = 'denied'
  else if (r.failed.length || !res.ok) outcome = 'failed'

  const who = shortWho(p, opts.runAs)
  let summary: string
  if (start.kind === 'storage') {
    summary = !res.ok
      ? `The upload did not complete for ${who}.`
      : r.facts.ingested
        ? `${who}'s upload was parsed, embedded and indexed: ${r.facts.ingested} chunks are now searchable.`
        : outcome === 'success'
          ? 'The upload finished, but nothing indexed it for search.'
          : 'The upload finished, but the background processing did not.'
  } else if (start.kind === 'scheduler') {
    summary = r.denied.length
      ? `The scheduled run was refused at ${[...new Set(r.denied.map((d) => p.catalog[graph.nodes.find((n) => n.id === d.nodeId)!.kind].name))].join(', ')}.`
      : outcome === 'success'
        ? 'The scheduled run finished, and nobody had to be there.'
        : 'The scheduled run did not finish.'
  } else if (r.facts.blocked) {
    summary = `${p.catalog.waf.name} stopped the request. Nothing behind it was touched.`
  } else if (r.facts.action) {
    const raw = p.actions[r.facts.action].title
    const title = raw[0].toLowerCase() + raw.slice(1)
    summary = res.ok ? `${who} could ${title}.` : r.denied.length ? `${who} was refused: ${title}.` : `${who} could not ${title}.`
  } else if (!res.ok) {
    summary = r.denied.length
      ? `${who}'s request was refused by IAM at ${r.denied.map((d) => p.catalog[graph.nodes.find((n) => n.id === d.nodeId)!.kind].name).join(', ')}.`
      : `${who}'s request failed.`
  } else {
    summary = r.facts.board
      ? `${who} sees the dashboard, with ${r.facts.board === 'live' ? 'numbers from this moment' : 'numbers from the last refresh'}.`
      : r.facts.cacheHit
      ? `${who} got an answer from the cache.`
      : r.facts.grounded
        ? `${who} got an answer grounded in your data.`
        : r.answer
          ? `${who} got an answer, but it was not grounded in your data.`
          : `${who}'s request completed.`
    if (outcome !== 'success') summary += ' Some background work failed.'
  }

  if (start.kind !== 'storage' && start.kind !== 'scheduler' && res.ok) {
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
    standing: standingCosts(p, graph),
    responseOk: res.ok,
    responseMs,
    totalMs,
    visited: [...r.visited],
    denied: r.denied,
    failed: r.failed,
    facts: r.facts,
  }
}

/** Zones a user can take down: the first three zones of every region on the canvas. */
export function outageZones(p: Platform, graph: Graph): string[] {
  const regions = new Set(graph.nodes.map((n) => n.config.region).filter((r): r is string => !!r))
  return [...regions].flatMap((r) => [0, 1, 2].map((i) => p.zoneId(r, i)))
}
