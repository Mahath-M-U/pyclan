import { canConnect } from './connections'
import { runSimulation } from './engine'
import { nodeMaker } from './platform'
import type { Platform } from './platform'
import type { PlatformKey } from './pricing'
import type { Binding, Graph, Kind, SimNode } from './types'

type RunOptions = Parameters<typeof runSimulation>[2]

export interface Repair {
  graph: Graph
  /** What was changed, in words. */
  changes: string[]
}

/** The first spot at or after a point that no component covers, going down and then right. */
export function freeSpot(nodes: SimNode[], x: number, y: number, bottom = y + 600): { x: number; y: number } {
  const taken = (px: number, py: number) => nodes.some((n) => Math.abs(n.x - px) < 216 && Math.abs(n.y - py) < 122)
  for (let px = x; ; px += 20) for (let py = y; py <= Math.max(y, bottom); py += 20) if (!taken(px, py)) return { x: px, y: py }
}

/**
 * What a design needs before its request gets through: the grants that were
 * refused, a model for each agent, and embeddings before a vector search.
 * Nothing if the request already works, or fails for another reason, such as
 * an outage the reader switched on.
 */
export function repair(p: Platform, graph: Graph, opts: RunOptions): Repair | null {
  const make = nodeMaker(p.catalog)
  const name = (k: Kind) => p.catalog[k].name
  const run = (g: Graph) => runSimulation(p, g, opts)
  const changes: string[] = []
  let g = graph

  /** Connects a component to one of a kind, adding it if the design has none. */
  const give = (from: SimNode, kind: Kind) => {
    let target = g.nodes.find((n) => n.kind === kind)
    const added = !target
    if (!target) {
      let i = 1
      while (g.nodes.some((n) => n.id === `${kind}-${i}`)) i += 1
      const at = freeSpot(g.nodes, from.x + 240, from.y)
      target = make(`${kind}-${i}`, kind, at.x, at.y)
    }
    g = { nodes: added ? [...g.nodes, target] : g.nodes, edges: [...g.edges, { id: `${from.id}->${target.id}`, from: from.id, to: target.id }] }
    changes.push(added ? `Add ${name(kind)} for ${name(from.kind)}` : `Connect ${name(from.kind)} to ${name(kind)}`)
  }
  const calls = (n: SimNode, kind: Kind) => g.edges.some((e) => e.from === n.id && g.nodes.find((x) => x.id === e.to)?.kind === kind)

  const granted: Binding[] = []
  const setBindings = (base: Graph, extra: Binding[]): Graph => {
    if (!extra.length) return base
    const iam = base.nodes.find((n) => n.kind === 'iam')
    if (iam) return { ...base, nodes: base.nodes.map((n) => (n === iam ? { ...n, config: { ...n.config, bindings: [...(n.config.bindings ?? []), ...extra] } } : n)) }
    const at = freeSpot(base.nodes, 40, Math.max(0, ...base.nodes.map((n) => n.y)) + 100)
    return { ...base, nodes: [...base.nodes, make('iam', 'iam', at.x, at.y, { bindings: extra })] }
  }

  for (let tries = 0; tries < 40; tries++) {
    const res = run(setBindings(g, granted))
    const fresh = res.denied.flatMap((d) => d.roles.map((role) => ({ principal: d.principal, role }))).filter((b, i, all) => all.findIndex((x) => x.principal === b.principal && x.role === b.role) === i && !granted.some((x) => x.principal === b.principal && x.role === b.role))
    if (fresh.length) {
      granted.push(...fresh)
      continue
    }
    const failed = res.steps.filter((s) => s.status === 'failed')
    const at = (id?: string) => g.nodes.find((n) => n.id === id)
    // An agent needs a model to decide what to do.
    const agent = failed.map((s) => at(s.nodeId)).find((n) => n?.kind === 'agent' && !calls(n, 'gemini'))
    if (agent) {
      give(agent, 'gemini')
      continue
    }
    // A vector search that failed needs its caller to embed the question first.
    const caller = at(failed.find((s) => at(s.nodeId)?.kind === 'vectorsearch')?.fromId)
    if (caller?.kind === 'client') {
      // People do not embed text themselves; the platform's own search action does it for them.
      const action = Object.values(p.actions).find((a) => a.kind === 'vectorsearch')
      if (!action || caller.config.action === action.id) break
      g = { ...g, nodes: g.nodes.map((n) => (n.id === caller.id ? { ...n, config: { ...n.config, action: action.id } } : n)) }
      changes.push(`Change the action to “${action.title}”`)
      continue
    }
    if (!caller || calls(caller, 'embeddings') || !canConnect(p.id as PlatformKey, caller.kind, 'embeddings')) break
    give(caller, 'embeddings')
  }

  // A role added later can cover an earlier one, so keep only those that matter.
  const denials = (b: Binding[]) => run(setBindings(g, b)).denied.length
  const least = denials(granted)
  const kept = granted.reduce<Binding[]>((all, b) => (denials(all.filter((x) => x !== b)) > least ? all : all.filter((x) => x !== b)), granted)
  for (const b of kept) {
    const who = p.principals.find((x) => x.id === b.principal)?.label ?? b.principal
    changes.push(`Grant ${p.roles.find((r) => r.id === b.role)?.title ?? b.role} to ${who}`)
  }
  return changes.length ? { graph: setBindings(g, kept), changes } : null
}
