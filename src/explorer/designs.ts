import { runSimulation } from './engine'
import { spaceStarterGraph } from './graphSpacing'
import { DESIGN_SPECS } from './designSpecs'
import type { DesignSpec, Part } from './designSpecs'
import { DESIGN_CATEGORIES, nodeMaker } from './platform'
import type { DesignCategory, DesignSize, Pattern, Platform } from './platform'
import { taskGraph } from './scenarios'
import type { Binding, Graph, Kind, NodeConfig, SimNode } from './types'

/**
 * Builds the starter designs every platform shares: one for each component on
 * its own, and the groups and systems in designSpecs.ts.
 */

type Base = Omit<Platform, 'challenges'>

export const SIZE_LABEL: Record<DesignSize, { one: string; many: string }> = {
  component: { one: 'Single component', many: 'Single components' },
  group: { one: 'Component group', many: 'Component groups' },
  system: { one: 'Full design', many: 'Full designs' },
}

/** The component whose icon stands for a category. */
export const CATEGORY_KIND: Record<DesignCategory, Kind> = {
  'AI assistants and search': 'gemini',
  'AI agents': 'agent',
  'Web apps and sites': 'cdn',
  'APIs and compute': 'run',
  'Events and workflows': 'pubsub',
  'Files and documents': 'storage',
  'Databases and caching': 'sql',
  'Data and analytics': 'bigquery',
  'Security and access': 'iam',
  'Resilience and scale': 'lb',
}

const CATEGORY_OF: Record<Exclude<Kind, 'client'>, DesignCategory> = {
  gemini: 'AI assistants and search',
  embeddings: 'AI assistants and search',
  vectorsearch: 'AI assistants and search',
  agent: 'AI agents',
  lb: 'Web apps and sites',
  cdn: 'Web apps and sites',
  apigw: 'APIs and compute',
  run: 'APIs and compute',
  functions: 'APIs and compute',
  gke: 'APIs and compute',
  gce: 'APIs and compute',
  pubsub: 'Events and workflows',
  tasks: 'Events and workflows',
  workflows: 'Events and workflows',
  storage: 'Files and documents',
  files: 'Files and documents',
  docai: 'Files and documents',
  sql: 'Databases and caching',
  firestore: 'Databases and caching',
  memorystore: 'Databases and caching',
  bigquery: 'Data and analytics',
  spark: 'Data and analytics',
  bi: 'Data and analytics',
  scheduler: 'Events and workflows',
  dns: 'Web apps and sites',
  waf: 'Security and access',
  secret: 'Security and access',
  iam: 'Security and access',
}

// ---------------------------------------------------------------- layout

const COLUMN = 280
const ROW = 164
const LEFT = 40
const TOP = 40

function place(columns: Part[][]): { part: Part; x: number; y: number }[] {
  const tallest = Math.max(...columns.map((c) => c.length))
  return columns.flatMap((col, c) => col.map((part, r) => ({ part, x: LEFT + c * COLUMN, y: TOP + ((tallest - col.length) / 2 + r) * ROW })))
}

/** Cloud CDN works through a load balancer; on AWS and Azure the CDN calls its origins itself. */
function withCdnBalancer(spec: DesignSpec): { columns: Part[][]; links: [string, string][] } {
  const links = spec.links.split(' ').map((l) => l.split('>') as [string, string])
  const parts = new Map(spec.columns.flat().map((p) => [p.id, p]))
  const cdn = spec.columns.flat().find((p) => p.kind === 'cdn')
  if (!cdn || links.every(([from, to]) => from !== cdn.id || parts.get(to)?.kind === 'lb')) return { columns: spec.columns, links }
  const at = spec.columns.findIndex((c) => c.includes(cdn)) + 1
  const lb: Part = { id: 'lb', kind: 'lb' }
  return {
    columns: [...spec.columns.slice(0, at), [lb], ...spec.columns.slice(at)],
    links: [[cdn.id, lb.id], ...links.map(([from, to]): [string, string] => [from === cdn.id ? lb.id : from, to])],
  }
}

// ---------------------------------------------------------------- access

/** Whether a service checks IAM, given what calls it. */
function auth(p: Base, part: Part): NodeConfig {
  if (!part.access) return {}
  if (part.access === 'behind') {
    // A CDN that calls its origin as itself can reach a function that stays private.
    return { auth: part.kind === 'functions' && p.id === 'aws' ? 'iam' : 'public' }
  }
  // Google Cloud gateways, topics and queues call a service with an identity that needs a grant.
  // On AWS and Azure that caller is allowed by the function's own policy or keys, not by a grant.
  if (part.access === 'internal') return { auth: p.id === 'gcp' ? 'iam' : 'public' }
  return { auth: 'iam' }
}

/**
 * The grants a design needs, and no others: run it with none, add what the
 * simulator says was refused, and repeat until nothing is. A role added later
 * can cover an earlier one, so any that turned out not to matter are dropped.
 */
function neededGrants(p: Platform, nodes: SimNode[], edges: Graph['edges']): Binding[] {
  const refused = (bindings: Binding[]) => {
    const iam: SimNode = { id: 'iam', kind: 'iam', x: 0, y: 0, config: { bindings } }
    // A design can begin in more than one place: people open a page, and a clock starts a job.
    const starts = nodes.filter((n, i) => i === 0 || n.kind === 'client' || n.kind === 'scheduler')
    return starts.flatMap((n) => runSimulation(p, { nodes: [...nodes, iam], edges }, { startId: n.id, runAs: 'user:asha', userContinent: 'Americas', zoneOutage: null, question: '' }).denied)
  }
  const found: Binding[] = []
  for (let denied = refused(found), tries = 0; denied.length && tries < 40; denied = refused(found), tries++) {
    for (const d of denied)
      for (const role of d.roles) if (!found.some((b) => b.principal === d.principal && b.role === role)) found.push({ principal: d.principal, role })
  }
  return found.reduce<Binding[]>((kept, b) => {
    const without = kept.filter((x) => x !== b)
    return refused(without).length ? kept : without
  }, found)
}

// ---------------------------------------------------------------- building

function build(p: Platform, spec: DesignSpec): Pattern {
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, k: string) => p.catalog[k as Kind].name)
  const make = nodeMaker(p.catalog)
  const { columns, links } = p.id === 'gcp' ? withCdnBalancer(spec) : { columns: spec.columns, links: spec.links.split(' ').map((l) => l.split('>')) }
  const nodes = place(columns).map(({ part, x, y }) => make(part.id, part.kind, x, y, { ...part.config, ...auth(p, part) }))
  const edges = links.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))
  const bindings = neededGrants(p, nodes, edges)
  if (bindings.length) nodes.push(make('iam', 'iam', LEFT + COLUMN, Math.max(...nodes.map((n) => n.y)) + ROW, { bindings }))
  return {
    id: spec.id,
    title: spec.title,
    category: spec.category,
    size: spec.size,
    uses: spec.uses,
    summary: fill(spec.summary),
    tryThis: fill(spec.tryThis),
    bestPractices: spec.bestPractices.map(fill),
    graph: { nodes, edges },
  }
}

/** One component with only what it needs to run, described by the component library. */
function single(p: Platform, kind: Exclude<Kind, 'client'>): Pattern | null {
  const info = p.catalog[kind]
  const demo = p.demos.find((d) => d.id === `demo:${kind}`)
  const action = Object.values(p.actions).find((a) => a.kind === kind)
  const graph = demo?.graph() ?? (action && taskGraph(p, action, true))
  if (!graph) return null
  return {
    id: `component-${kind}`,
    title: info.name,
    category: CATEGORY_OF[kind],
    size: 'component',
    summary: info.summary,
    tryThis: demo?.tryThis ?? (action?.roles ? 'Run it as Ben, who has nothing granted, and compare.' : 'Run it as anyone: access is controlled by the network, not IAM.'),
    bestPractices: info.keyChoices.map((c) => `${c.name}: ${c.detail}`),
    graph,
  }
}

const SIZE_ORDER: DesignSize[] = ['component', 'group', 'system']

/** Adds the shared designs to a platform's own, ordered by category and then from small to large. */
export function withSharedDesigns(base: Base): Base {
  const demos = base.demos.map((demo) => ({ ...demo, graph: () => spaceStarterGraph(demo.graph()) }))
  const p: Platform = { ...base, demos, challenges: [] }
  const singles = (Object.keys(CATEGORY_OF) as Exclude<Kind, 'client'>[]).map((k) => single(p, k)).filter((d): d is Pattern => !!d)
  const patterns = base.patterns.map((pattern) => ({ ...pattern, graph: spaceStarterGraph(pattern.graph) }))
  const all = [...singles, ...patterns, ...DESIGN_SPECS.map((s) => build(p, s))]
  all.sort((a, b) => DESIGN_CATEGORIES.indexOf(a.category) - DESIGN_CATEGORIES.indexOf(b.category) || SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size))
  return { ...base, demos, patterns: all }
}

// ---------------------------------------------------------------- reuse

/** The component groups a full design is made from. */
export function groupsIn(design: Pattern, all: Pattern[]): Pattern[] {
  return all.filter((g) => design.uses?.includes(g.id))
}

/** The full designs made with a component group. */
export function systemsWith(group: Pattern, all: Pattern[]): Pattern[] {
  return all.filter((d) => d.uses?.includes(group.id))
}
