import { grant } from '../../explorer/platform'
import type { Scenario } from '../../explorer/platform'
import { ENTRA, makeNode } from './catalog'

const edges = (...pairs: [string, string][]) => pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))

/** Components that sit in a request path rather than being acted on directly. */
export const AZURE_DEMOS: Scenario[] = [
  {
    id: 'demo:lb',
    group: 'Application Gateway',
    title: 'Route users to a container app',
    summary: 'Application Gateway v2, zone-redundant by default, sends each request to a healthy backend.',
    tryThis: 'Move the user to Asia and compare the network time.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 260, 180), makeNode('app', 'run', 480, 180, { auth: 'public', minInstances: 1 })],
      edges: edges(['users', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:cdn',
    group: 'Azure Front Door',
    title: 'Serve a cached file at the edge',
    summary: 'Front Door answers from an edge cache on a hit and fetches from Blob Storage on a miss.',
    tryThis: 'Switch between cache hit and miss and compare the steps.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('cdn', 'cdn', 260, 180, { cache: 'hit' }), makeNode('site', 'storage', 520, 180)],
      edges: edges(['users', 'cdn'], ['cdn', 'site']),
    }),
  },
  {
    id: 'demo:apigw',
    group: 'API Management',
    title: 'Put a gateway in front of a function',
    summary: 'API Management matches an operation, applies its policies and forwards the call to a function app.',
    tryThis: 'Make the function fail and see what the caller gets back.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('gw', 'apigw', 240, 180), makeNode('fn', 'functions', 460, 180, { auth: 'public', minInstances: 1 })],
      edges: edges(['users', 'gw'], ['gw', 'fn']),
    }),
  },
  {
    id: 'demo:run',
    group: 'Azure Container Apps',
    title: 'Scale from zero, and pay for it in waiting',
    summary: 'Minimum replicas is 0 by default, so the first request after a quiet spell waits for a replica to start.',
    tryThis: 'Set minimum replicas to 1 and compare the first step and the standing cost.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('app', 'run', 300, 180, { auth: 'public', minInstances: 0 })],
      edges: edges(['users', 'app']),
    }),
  },
  {
    id: 'demo:gke',
    group: 'Azure Kubernetes Service',
    title: 'Serve from a cluster',
    summary: 'Application Gateway sends requests to an AKS cluster whose node pool is pinned to one zone.',
    tryThis: 'Take that zone down, then let the node pool span zones.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('cluster', 'gke', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'cluster']),
    }),
  },
  {
    id: 'demo:gce',
    group: 'Azure Virtual Machines',
    title: 'Serve from a single VM',
    summary: 'One VM behind Application Gateway: simple, but a single point of failure.',
    tryThis: 'Take the VM’s zone down.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('vm', 'gce', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'vm']),
    }),
  },
  {
    id: 'demo:iam',
    group: 'Access control (IAM)',
    title: 'Assign and remove access',
    summary: 'Built-in authentication requires sign-in and the Entra app has “Assignment required” on, so Asha, who is assigned, gets in and Ben does not.',
    tryThis: 'Remove Asha’s assignment and run it again.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('fn', 'functions', 280, 180, { minInstances: 1 }),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('user:asha', ENTRA) }),
      ],
      edges: edges(['users', 'fn']),
    }),
  },
  {
    id: 'demo:dns',
    group: 'Azure DNS',
    title: 'Give your app a name',
    summary: 'Azure DNS turns the name in the browser into the address of Application Gateway.',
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
    group: 'Azure Web Application Firewall',
    title: 'Stop an attack before it reaches the app',
    summary: 'Azure Web Application Firewall compares each request with its rules. Here one carries a piece of SQL in the search field.',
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
    group: 'Container Apps jobs',
    title: 'Run a container every night',
    summary: 'A Container Apps job starts at 02:00, reads a file from Blob Storage and stops. No person is signed in.',
    tryThis: 'Remove the role from the app’s managed identity and run it again: who would notice?',
    graph: () => ({
      nodes: [
        makeNode('clock', 'scheduler', 40, 180),
        makeNode('files', 'storage', 280, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('sa:app', 'Storage Blob Data Reader') }),
      ],
      edges: edges(['clock', 'files']),
    }),
  },
  {
    id: 'demo:spark',
    group: 'Fabric Data Engineering',
    title: 'Add up files on many machines',
    summary: 'Asha starts a job on Fabric Data Engineering. It reads the sales files, adds them up on many workers and stores the result.',
    tryThis: 'Take away the app’s access to the files. The job still starts, and fails later.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('job', 'spark', 280, 180),
        makeNode('files', 'storage', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: [...grant('user:asha', 'Fabric workspace Contributor'), ...grant('sa:app', 'Storage Blob Data Contributor')] }),
      ],
      edges: edges(['users', 'job'], ['job', 'files']),
    }),
  },
  {
    id: 'demo:bi',
    group: 'Power BI',
    title: 'Open a sales report',
    summary: 'Power BI turns each chart into SQL and asks the Fabric warehouse for the numbers.',
    tryThis: 'Switch between live data and the copy from the last refresh. Compare the time and the cost.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('board', 'bi', 280, 180, { cache: 'miss' }),
        makeNode('warehouse', 'bigquery', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('sa:app', 'Fabric workspace Viewer') }),
      ],
      edges: edges(['users', 'board'], ['board', 'warehouse']),
    }),
  },
]
