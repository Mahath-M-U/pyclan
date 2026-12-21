import { grant } from '../../explorer/platform'
import type { Scenario } from '../../explorer/platform'
import { makeNode } from './catalog'

const edges = (...pairs: [string, string][]) => pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))

/** Components that sit in a request path rather than being acted on directly. */
export const GCP_DEMOS: Scenario[] = [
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
