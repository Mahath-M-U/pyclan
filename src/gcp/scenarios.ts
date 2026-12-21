import { ACTIONS, minimalRoles } from './actions'
import type { ActionInfo } from './actions'
import { CATALOG, CATEGORY_ORDER } from './catalog'
import { grant, makeNode, PATTERNS } from './patterns'
import type { Graph, Kind } from './types'

/**
 * Everything the simulator can load: system designs (several components)
 * and single-component tasks (one common action, with the IAM it needs).
 */

export interface Scenario {
  id: string
  group: string
  title: string
  summary: string
  tryThis?: string
  graph: () => Graph
}

/** Extra components an action needs to make sense on its own. */
function extras(action: ActionInfo, g: Graph) {
  if (action.kind === 'agent') {
    g.nodes.push(makeNode('model', 'gemini', 560, 200))
    g.edges.push({ id: 'target->model', from: 'target', to: 'model' })
    g.nodes.find((n) => n.kind === 'iam')!.config.bindings!.push(...grant('sa:app', 'roles/aiplatform.user'))
  }
}

/** Users connected to one component, with IAM either set up for Asha or empty. */
export function taskGraph(action: ActionInfo, withGrants: boolean): Graph {
  const kind: Kind = action.kind
  const needed = minimalRoles(action)
  const bindings = withGrants ? (action.rolesFor === 'app' ? grant('sa:app', ...needed) : grant('user:asha', ...needed)) : []
  const g: Graph = {
    nodes: [
      makeNode('users', 'client', 40, 180, { action: action.id }),
      makeNode('target', kind, 320, 180),
      makeNode('iam', 'iam', 320, 360, { bindings }),
    ],
    edges: [{ id: 'users->target', from: 'users', to: 'target' }],
  }
  extras(action, g)
  return g
}

const designs: Scenario[] = PATTERNS.map((p) => ({
  id: `design:${p.id}`,
  group: p.agentic ? 'Cross-integrations: agentic AI' : 'Cross-integrations: core architecture',
  title: p.title,
  summary: p.summary,
  tryThis: p.tryThis,
  graph: () => structuredClone(p.graph),
}))

const tasks: Scenario[] = Object.values(ACTIONS).map((a) => ({
  id: `task:${a.id}`,
  group: CATALOG[a.kind].name,
  title: a.title,
  summary: a.why,
  tryThis:
    a.rolesFor === 'app'
      ? 'Run it as Ben, who has no roles at all: the signed URL still works.'
      : a.roles
        ? 'Run it as Ben, who has no roles, then revoke Asha’s role and run it again.'
        : 'Run it as anyone: access is controlled by the network, not IAM.',
  graph: () => taskGraph(a, true),
}))

const edges = (...pairs: [string, string][]) => pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))

/** Components that sit in a request path rather than being acted on directly. */
const demos: Scenario[] = [
  {
    id: 'demo:lb',
    group: 'Cloud Load Balancing',
    title: 'Route users to a backend',
    summary: 'One global address sends each request to a healthy Cloud Run backend.',
    tryThis: 'Move the user to Asia and compare the network time.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 260, 180), makeNode('app', 'run', 480, 180, { auth: 'public' })],
      edges: edges(['users', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:cdn',
    group: 'Cloud CDN',
    title: 'Serve a cached file at the edge',
    summary: 'Cloud CDN answers from an edge cache on a hit and fetches from the bucket on a miss.',
    tryThis: 'Switch between cache hit and miss and compare the steps.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('cdn', 'cdn', 220, 180, { cache: 'hit' }),
        makeNode('lb', 'lb', 400, 180),
        makeNode('site', 'storage', 600, 180),
        makeNode('iam', 'iam', 400, 360, { bindings: grant('user:asha', 'roles/storage.objectViewer') }),
      ],
      edges: edges(['users', 'cdn'], ['cdn', 'lb'], ['lb', 'site']),
    }),
  },
  {
    id: 'demo:apigw',
    group: 'API Gateway',
    title: 'Put a gateway in front of a function',
    summary: 'API Gateway routes a path to a Cloud Run function and calls it as its own service account.',
    tryThis: 'Revoke Run Invoker from the app service account and see where the call stops.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('gw', 'apigw', 240, 180),
        makeNode('fn', 'functions', 460, 180, { minInstances: 1 }),
        makeNode('iam', 'iam', 240, 360, { bindings: grant('sa:app', 'roles/run.invoker') }),
      ],
      edges: edges(['users', 'gw'], ['gw', 'fn']),
    }),
  },
  {
    id: 'demo:functions',
    group: 'Cloud Run functions',
    title: 'Call a function',
    summary: 'A function that requires authentication, called by Asha.',
    tryThis: 'Set minimum instances to 0 and look for the cold start.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('fn', 'functions', 280, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('user:asha', 'roles/run.invoker') }),
      ],
      edges: edges(['users', 'fn']),
    }),
  },
  {
    id: 'demo:gke',
    group: 'Google Kubernetes Engine',
    title: 'Serve from a cluster',
    summary: 'A load balancer sends requests to a GKE cluster.',
    tryThis: 'Take the cluster’s zone down, then make the cluster regional.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('cluster', 'gke', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'cluster']),
    }),
  },
  {
    id: 'demo:gce',
    group: 'Compute Engine',
    title: 'Serve from a single VM',
    summary: 'One VM behind a load balancer: simple, but a single point of failure.',
    tryThis: 'Take the VM’s zone down.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('vm', 'gce', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'vm']),
    }),
  },
  {
    id: 'demo:iam',
    group: 'IAM',
    title: 'Grant and revoke access',
    summary: 'Asha can call a private service because IAM grants her Cloud Run Invoker. Ben cannot.',
    tryThis: 'Grant Ben the same role, run as Ben, then revoke it again.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('app', 'run', 280, 180, { minInstances: 1 }),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('user:asha', 'roles/run.invoker') }),
      ],
      edges: edges(['users', 'app']),
    }),
  },
]

export const SCENARIOS: Scenario[] = [...designs, ...tasks, ...demos]

/** Designs first, then components with agentic AI first, in catalogue order. */
export function groupRank(group: string): number {
  if (group === 'Cross-integrations: agentic AI') return 0
  if (group === 'Cross-integrations: core architecture') return 1
  const infos = Object.values(CATALOG)
  const i = infos.findIndex((c) => c.name === group)
  if (i < 0) return 9999
  return 10 + CATEGORY_ORDER.indexOf(infos[i].category) * 100 + i
}

/** Group names in display order: designs first, then components in catalogue order. */
export const SCENARIO_GROUPS: string[] = [...new Set(SCENARIOS.map((s) => s.group))].sort((a, b) => {
  return groupRank(a) - groupRank(b)
})
