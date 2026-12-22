import { DESIGN_CATEGORIES, nodeMaker } from './platform'
import type { ActionInfo, DesignCategory, Pattern, Platform, Scenario } from './platform'
import type { Graph, Kind, RoleId } from './types'

/**
 * Everything the simulator can load on one platform: system designs
 * (several components), single-component tasks (one common action, with the
 * access it needs) and demos of components that sit in a request path.
 */

export const AGENTIC_GROUP = 'Cross-integrations: agentic AI'
export const CORE_GROUP = 'Cross-integrations: core architecture'
const DESIGN_PREFIX = 'Designs · '

/** The design category a scenario group stands for, if it is one. */
export function designCategory(group: string): DesignCategory | undefined {
  return DESIGN_CATEGORIES.find((c) => group === DESIGN_PREFIX + c)
}

/** The narrowest set of grants that allows an action: the first entry of each group. */
export function minimalRoles(action: ActionInfo): RoleId[] {
  return (action.roles ?? []).map((group) => group[0])
}

export function actionsFor(p: Platform, kind: Kind): ActionInfo[] {
  return Object.values(p.actions).filter((a) => a.kind === kind)
}

/** Users connected to one component, with IAM either set up for Asha or empty. */
export function taskGraph(p: Platform, action: ActionInfo, withGrants: boolean): Graph {
  const make = nodeMaker(p.catalog)
  const needed = minimalRoles(action)
  const who = action.rolesFor === 'app' ? 'sa:app' : 'user:asha'
  const bindings = withGrants ? needed.map((role) => ({ principal: who, role }) as const) : []
  const g: Graph = {
    nodes: [
      make('users', 'client', 40, 180, { action: action.id }),
      make('target', action.kind, 320, 180),
      make('iam', 'iam', 320, 360, { bindings: [...bindings] }),
    ],
    edges: [{ id: 'users->target', from: 'users', to: 'target' }],
  }
  if (action.kind === 'agent') {
    // An agent needs a model, and the app needs access to call it.
    const model = make('model', 'gemini', 560, 200)
    g.nodes.push(model)
    g.edges.push({ id: 'target->model', from: 'target', to: 'model' })
    const modelRoles = (p.requiredRoles(model, false) ?? []).map((group) => group[0])
    g.nodes.find((n) => n.kind === 'iam')!.config.bindings!.push(...modelRoles.map((role) => ({ principal: 'sa:app' as const, role })))
  }
  return g
}

export function designScenario(pt: Pattern): Scenario {
  return {
    id: `design:${pt.id}`,
    group: DESIGN_PREFIX + pt.category,
    title: pt.title,
    summary: pt.summary,
    tryThis: pt.tryThis,
    graph: () => structuredClone(pt.graph),
  }
}

const cache = new WeakMap<Platform, Scenario[]>()

export function scenariosFor(p: Platform): Scenario[] {
  const hit = cache.get(p)
  if (hit) return hit
  // Single components are left out: each one's tasks are listed below.
  const designs = p.patterns.filter((pt) => pt.size !== 'component').map(designScenario)
  const tasks: Scenario[] = Object.values(p.actions).map((a) => ({
    id: `task:${a.id}`,
    group: p.catalog[a.kind].name,
    title: a.title,
    summary: a.why,
    tryThis:
      a.rolesFor === 'app'
        ? `Run it as Ben, who has no access at all: the ${p.terms.signedUrl} still works.`
        : a.roles
          ? 'Run it as Ben, who has nothing granted, then revoke Asha’s grant and run it again.'
          : 'Run it as anyone: access is controlled by the network, not IAM.',
    graph: () => taskGraph(p, a, true),
  }))
  const all = [...designs, ...tasks, ...p.demos]
  cache.set(p, all)
  return all
}

/** Designs first, then components in catalogue order, agentic AI first. */
export function groupRank(p: Platform, group: string): number {
  const design = designCategory(group)
  if (design) return DESIGN_CATEGORIES.indexOf(design) / DESIGN_CATEGORIES.length - 1
  if (group === AGENTIC_GROUP) return 0
  if (group === CORE_GROUP) return 1
  const infos = Object.values(p.catalog)
  const i = infos.findIndex((c) => c.name === group)
  if (i < 0) return 9999
  return 10 + p.categoryOrder.indexOf(infos[i].category) * 100 + i
}

export function scenarioGroups(p: Platform): string[] {
  return [...new Set(scenariosFor(p).map((s) => s.group))].sort((a, b) => groupRank(p, a) - groupRank(p, b))
}
