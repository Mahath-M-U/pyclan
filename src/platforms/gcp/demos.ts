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
  {
    id: 'demo:dns',
    group: 'Cloud DNS',
    title: 'Give your app a name',
    summary: 'Cloud DNS turns the name in the browser into the address of the load balancer.',
    tryThis: 'Set the answer to “still remembered” and compare the network time.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('names', 'dns', 240, 180),
        makeNode('lb', 'lb', 460, 180),
        makeNode('app', 'run', 680, 180, { auth: 'public', minInstances: 1 }),
      ],
      edges: edges(['users', 'names'], ['names', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:waf',
    group: 'Cloud Armor',
    title: 'Stop an attack before it reaches the app',
    summary: 'Cloud Armor compares each request with its rules. Here one carries a piece of SQL in the search field.',
    tryThis: 'Set the rule to only count the match, and see how far the request gets.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('wall', 'waf', 240, 180, { traffic: 'attack', onMatch: 'block' }),
        makeNode('lb', 'lb', 460, 180),
        makeNode('app', 'run', 680, 180, { auth: 'public', minInstances: 1 }),
      ],
      edges: edges(['users', 'wall'], ['wall', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:scheduler',
    group: 'Cloud Scheduler',
    title: 'Call a function every night',
    summary: 'Cloud Scheduler calls a private function at 02:00, as a service account. No person is signed in.',
    tryThis: 'Remove Run Invoker from the service account and run it again: who would notice?',
    graph: () => ({
      nodes: [
        makeNode('clock', 'scheduler', 40, 180),
        makeNode('fn', 'functions', 280, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('sa:app', 'roles/run.invoker') }),
      ],
      edges: edges(['clock', 'fn']),
    }),
  },
  {
    id: 'demo:spark',
    group: 'Managed Service for Apache Spark',
    title: 'Add up files on many machines',
    summary: 'Asha starts a job on Managed Service for Apache Spark. It reads the sales files, adds them up on many workers and stores the result.',
    tryThis: 'Take away the app’s access to the files. The job still starts, and fails later.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('job', 'spark', 280, 180),
        makeNode('files', 'storage', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: [...grant('user:asha', 'roles/dataproc.serverlessEditor'), ...grant('sa:app', 'roles/storage.objectViewer', 'roles/storage.objectCreator')] }),
      ],
      edges: edges(['users', 'job'], ['job', 'files']),
    }),
  },
  {
    id: 'demo:bi',
    group: 'Data Studio',
    title: 'Open a sales report',
    summary: 'Data Studio turns each chart into SQL and asks BigQuery for the numbers.',
    tryThis: 'Switch between live data and the copy from the last refresh. Compare the time and the cost.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('board', 'bi', 280, 180, { cache: 'miss' }),
        makeNode('warehouse', 'bigquery', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('sa:app', 'roles/bigquery.jobUser', 'roles/bigquery.dataViewer') }),
      ],
      edges: edges(['users', 'board'], ['board', 'warehouse']),
    }),
  },
]
