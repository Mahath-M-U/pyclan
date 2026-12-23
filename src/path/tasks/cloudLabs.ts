import { runSimulation } from '../../explorer/engine'
import type { RunResult } from '../../explorer/engine'
import type { ActionInfo, Challenge, Pattern, Platform } from '../../explorer/platform'
import { taskGraph } from '../../explorer/scenarios'
import { SIMILAR } from '../../explorer/similar'
import type { ComponentKind } from '../../explorer/tiers'
import type { Graph, Kind, RoleId } from '../../explorer/types'
import { mix } from './kit'

/** What the path runs in the cloud simulator: one request, one outage, or a design with a part taken out. */

const QUESTION = 'How long do I have to return an item?'
const PEOPLE = { asha: 'user:asha', ben: 'user:ben' } as const

const run = (p: Platform, graph: Graph, who: keyof typeof PEOPLE = 'asha', zone: string | null = null): RunResult | undefined => {
  const start = graph.nodes.find((n) => n.kind === 'client')
  return start && runSimulation(p, graph, { startId: start.id, runAs: PEOPLE[who], userContinent: 'Americas', zoneOutage: zone, question: QUESTION })
}

/** One person does one thing with exactly these roles. */
export function requestRun(p: Platform, action: ActionInfo, who: 'asha' | 'ben', roles: RoleId[]): { graph: Graph; result: RunResult } {
  const graph = taskGraph(p, action, false)
  // An agent brings the access its own model needs, so roles are added and nothing is taken away.
  graph.nodes.find((n) => n.kind === 'iam')!.config.bindings!.push(...roles.map((role) => ({ principal: action.rolesFor === 'app' ? ('sa:app' as const) : PEOPLE[who], role })))
  return { graph, result: run(p, graph, who)! }
}

export function outageRun(p: Platform, pattern: string, zone: string | null): { graph: Graph; result: RunResult } {
  const { graph } = p.patterns.find((x) => x.id === pattern)!
  return { graph, result: run(p, graph, 'asha', zone)! }
}

const works = (r?: RunResult) => !!r && r.responseOk && r.outcome === 'success'
const wentThrough = (g: Graph, r: RunResult, kind: Kind) => r.visited.some((id) => g.nodes.find((n) => n.id === id)?.kind === kind)

/** A design whose request needs this component, the smallest first. */
export function patternWith(p: Platform, kind: Kind): Pattern | undefined {
  return p.patterns
    .filter((pt) => pt.size !== 'component')
    .toSorted((a, b) => a.graph.nodes.length - b.graph.nodes.length)
    .find((pt) => {
      const r = run(p, pt.graph)
      if (!works(r) || !wentThrough(pt.graph, r!, kind)) return false
      const without = remove(pt.graph, kind)
      const broken = run(p, without)
      return !works(broken) || !wentThrough(without, broken!, kind)
    })
}

function remove(graph: Graph, kind: Kind): Graph {
  const gone = new Set(graph.nodes.filter((n) => n.kind === kind).map((n) => n.id))
  return structuredClone({ nodes: graph.nodes.filter((n) => !gone.has(n.id)), edges: graph.edges.filter((e) => !gone.has(e.from) && !gone.has(e.to)) })
}

const REBUILD = 'rebuild-'

/** "Put it back": a working design with one component taken out. */
function rebuild(p: Platform, kind: Kind): Challenge | undefined {
  const pt = patternWith(p, kind)
  if (!pt) return
  const { name, docs } = p.catalog[kind]
  const near = [...new Set(pt.graph.edges.flatMap((e) => {
    const [from, to] = [e.from, e.to].map((id) => pt.graph.nodes.find((n) => n.id === id)!)
    return from.kind === kind ? [to.kind] : to.kind === kind ? [from.kind] : []
  }))].map((k) => p.catalog[k].name)
  return {
    id: REBUILD + kind,
    track: 'Core cloud',
    group: name,
    level: 'Intermediate',
    title: `Put ${name} back`,
    brief: `${pt.title}: ${pt.summary} Someone took ${name} out, and requests no longer go the right way. Add it from Components and connect it again.`,
    starter: () => remove(pt.graph, kind),
    runs: [{ key: 'asha', label: 'Asha uses it', runAs: 'user:asha', userContinent: 'Americas', zoneOutage: null }],
    checks: [
      { label: `${name} is in the design`, hint: 'Find it in Components, or search for it there.', test: (c) => c.graph.nodes.some((n) => n.kind === kind) },
      { label: `Asha’s request goes through ${name}`, hint: `Connect it. It stood next to ${near.join(' and ')}.`, test: (c) => wentThrough(c.graph, c.runs.asha, kind) },
      { label: 'Asha gets her answer', hint: 'Run the design below to see which step stops it. A new component may need access on IAM.', test: (c) => works(c.runs.asha) },
    ],
    learn: docs.slice(0, 1),
  }
}

export const hasRebuild = (p: Platform, kind: Kind) => !!patternWith(p, kind)

export function challengeById(p: Platform, id: string): Challenge | undefined {
  return id.startsWith(REBUILD) ? rebuild(p, id.slice(REBUILD.length) as Kind) : p.challenges.find((c) => c.id === id)
}

/** For the checks in scripts: the design a "Put it back" task was cut from. */
export const rebuilt = (p: Platform, kind: Kind) => patternWith(p, kind)?.graph

/** A request that works and goes through this component, to watch before anything is built. */
export function sceneFor(p: Platform, kind: Kind): { title: string; text: string; graph: Graph } {
  const pt = patternWith(p, kind) ?? p.patterns.find((x) => x.size !== 'component' && x.graph.nodes.some((n) => n.kind === kind) && works(run(p, x.graph)))
  if (pt) return { title: pt.title, text: pt.summary, graph: pt.graph }
  // No design was drawn with it, but it can stand where another service that runs code does.
  for (const x of p.patterns.toSorted((a, b) => a.graph.nodes.length - b.graph.nodes.length)) {
    const graph = structuredClone(x.graph)
    const spot = graph.nodes.find((n) => n.kind === 'run')
    if (kind !== 'gce' || !spot) continue
    Object.assign(spot, { kind, config: { region: spot.config.region, zone: spot.config.region && p.zoneId(spot.config.region, 0) } })
    if (works(run(p, graph))) return { title: `${x.title}, on ${p.catalog.gce.name}`, text: x.summary, graph }
  }
  const all = Object.values(p.actions).filter((a) => a.rolesFor !== 'app' && a.roles?.length)
  const action = all.find((a) => a.kind === kind) ?? all.find((a) => a.kind === 'storage')!
  return { title: `${p.catalog[action.kind].name}: ${action.title}`, text: action.why, graph: taskGraph(p, action, true) }
}

/** The parts a challenge offers: those it talks about, those it has, and a few that look right and are not. */
export function partsFor(p: Platform, ch: Challenge): { offer: Kind[]; needs: Kind[] } {
  const graph = ch.starter()
  const here = new Set(graph.nodes.map((n) => n.kind))
  const kinds = (Object.keys(p.catalog) as Kind[]).filter((k) => k !== 'client')
  // The solution lives in the checks and their hints, by name.
  const text = ch.checks.map((c) => `${c.label} ${c.hint}`).join(' ')
  const named = kinds.filter((k) => mentions(p, text, k))
  const needs = named.filter((k) => !here.has(k))
  const near = needs.flatMap((k) => (SIMILAR[k as ComponentKind] ?? []).map((s) => s.kind as Kind))
  const base: Kind[] = [...needs, ...(here.has('iam') ? [] : (['iam'] as Kind[])), ...near, ...named, 'run', 'storage']
  return { offer: mix([...new Set(base)].slice(0, 7), ch.id), needs }
}

/** The kinds a sentence is about. Names are also written short, such as "Redis" for "Memorystore for Redis". */
export function mentions(p: Platform, text: string, kind: Kind): boolean {
  const short = p.catalog[kind].name.replace(/^(Amazon|AWS|Azure|Google|Cloud|Microsoft) /, '')
  return text.includes(p.catalog[kind].name) || (short.length > 3 && text.includes(short)) || (SAID[kind] ?? []).some((w) => new RegExp(`\\b${w}\\b`, 'i').test(text))
}
const SAID: Partial<Record<Kind, string[]>> = {
  iam: ['IAM', 'grant', 'access', 'role', 'roles', 'policy'],
  gemini: ['a model', 'model'],
  embeddings: ['embedding', 'embeddings', 'embedded'],
  vectorsearch: ['vector search', 'vector store'],
  agent: ['agent', 'agents'],
  memorystore: ['Redis', 'cache'],
  storage: ['bucket'],
  pubsub: ['topic'],
  tasks: ['queue'],
  lb: ['load balancer'],
  bigquery: ['warehouse'],
}
