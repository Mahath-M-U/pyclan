import { grant } from '../../explorer/platform'
import type { Scenario } from '../../explorer/platform'
import { makeNode } from './catalog'

const edges = (...pairs: [string, string][]) => pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))

/** Components that sit in a request path rather than being acted on directly. */
export const AWS_DEMOS: Scenario[] = [
  {
    id: 'demo:lb',
    group: 'Application Load Balancer',
    title: 'Route users to an ECS service',
    summary: 'An Application Load Balancer in two or more AZs sends each request to a healthy ECS task.',
    tryThis: 'Move the user to Asia and compare the network time.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 260, 180), makeNode('app', 'run', 480, 180)],
      edges: edges(['users', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:cdn',
    group: 'Amazon CloudFront',
    title: 'Serve a cached file at the edge',
    summary: 'CloudFront answers from an edge cache on a hit and fetches from a private S3 bucket on a miss.',
    tryThis: 'Switch between cache hit and miss and compare the steps.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('cdn', 'cdn', 260, 180, { cache: 'hit' }), makeNode('site', 'storage', 520, 180)],
      edges: edges(['users', 'cdn'], ['cdn', 'site']),
    }),
  },
  {
    id: 'demo:apigw',
    group: 'Amazon API Gateway',
    title: 'Put a gateway in front of a function',
    summary: 'API Gateway routes a path to a Lambda function, which it may invoke because the function’s resource-based policy allows it.',
    tryThis: 'Make the function fail and see what the caller gets back.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('gw', 'apigw', 240, 180), makeNode('fn', 'functions', 460, 180, { auth: 'public', minInstances: 1 })],
      edges: edges(['users', 'gw'], ['gw', 'fn']),
    }),
  },
  {
    id: 'demo:run',
    group: 'Amazon ECS on Fargate',
    title: 'Serve from containers behind a load balancer',
    summary: 'Requests reach ECS tasks over the network; IAM does not check each request.',
    tryThis: 'Take us-east-1a down: Fargate spreads tasks across the AZs you give it.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('app', 'run', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'app']),
    }),
  },
  {
    id: 'demo:gke',
    group: 'Amazon EKS',
    title: 'Serve from a cluster',
    summary: 'A load balancer sends requests to an EKS cluster whose nodes are in one AZ.',
    tryThis: 'Take that AZ down, then spread the nodes across AZs.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('cluster', 'gke', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'cluster']),
    }),
  },
  {
    id: 'demo:gce',
    group: 'Amazon EC2',
    title: 'Serve from a single instance',
    summary: 'One EC2 instance behind a load balancer: simple, but a single point of failure.',
    tryThis: 'Take the instance’s AZ down.',
    graph: () => ({
      nodes: [makeNode('users', 'client', 40, 180), makeNode('lb', 'lb', 240, 180), makeNode('vm', 'gce', 440, 180)],
      edges: edges(['users', 'lb'], ['lb', 'vm']),
    }),
  },
  {
    id: 'demo:iam',
    group: 'IAM',
    title: 'Allow and remove access',
    summary: 'Asha can call a private function URL because IAM allows her both invoke actions. Ben cannot.',
    tryThis: 'Remove lambda:InvokeFunction from Asha and run it again: one of the two is not enough.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('fn', 'functions', 280, 180, { minInstances: 1 }),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('user:asha', 'lambda:InvokeFunctionUrl', 'lambda:InvokeFunction') }),
      ],
      edges: edges(['users', 'fn']),
    }),
  },
  {
    id: 'demo:dns',
    group: 'Amazon Route 53',
    title: 'Give your app a name',
    summary: 'Amazon Route 53 turns the name in the browser into the address of the load balancer.',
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
    group: 'AWS WAF',
    title: 'Stop an attack before it reaches the app',
    summary: 'AWS WAF compares each request with its rules. Here one carries a piece of SQL in the search field.',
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
    group: 'EventBridge Scheduler',
    title: 'Run a function every night',
    summary: 'EventBridge Scheduler starts a Lambda function at 02:00 through the role of the schedule. No person is signed in.',
    tryThis: 'Switch on failure for the function and run it again: who would notice?',
    graph: () => ({
      nodes: [
        makeNode('clock', 'scheduler', 40, 180),
        makeNode('fn', 'functions', 280, 180),
      ],
      edges: edges(['clock', 'fn']),
    }),
  },
  {
    id: 'demo:spark',
    group: 'Amazon EMR Serverless',
    title: 'Add up files on many machines',
    summary: 'Asha starts a job on Amazon EMR Serverless. It reads the sales files, adds them up on many workers and stores the result.',
    tryThis: 'Take away the app’s access to the files. The job still starts, and fails later.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('job', 'spark', 280, 180),
        makeNode('files', 'storage', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: [...grant('user:asha', 'emr-serverless:StartJobRun', 'iam:PassRole'), ...grant('sa:app', 's3:GetObject', 's3:PutObject')] }),
      ],
      edges: edges(['users', 'job'], ['job', 'files']),
    }),
  },
  {
    id: 'demo:bi',
    group: 'AWS Quick Sight',
    title: 'Open a sales report',
    summary: 'AWS Quick Sight turns each chart into SQL and asks Athena for the numbers.',
    tryThis: 'Switch between live data and the copy from the last refresh. Compare the time and the cost.',
    graph: () => ({
      nodes: [
        makeNode('users', 'client', 40, 180),
        makeNode('board', 'bi', 280, 180, { cache: 'miss' }),
        makeNode('warehouse', 'bigquery', 520, 180),
        makeNode('iam', 'iam', 280, 360, { bindings: grant('sa:app', 'athena:StartQueryExecution', 'glue:GetTable', 's3:GetObject') }),
      ],
      edges: edges(['users', 'board'], ['board', 'warehouse']),
    }),
  },
]
