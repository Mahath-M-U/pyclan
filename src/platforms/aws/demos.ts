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
]
