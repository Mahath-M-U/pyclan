/*
 * Which components can be connected. An arrow means "calls, sends to or
 * triggers", so it has a direction: an agent can read a bucket, but a bucket
 * cannot start an agent. Each platform has its own list, from what its
 * services document as backends, origins, event destinations and triggers,
 * limited to what the simulator can follow: stored data does not call onwards.
 */
import type { PlatformKey } from './pricing'
import type { Kind } from './types'

const COMPUTE: Kind[] = ['run', 'functions', 'gke', 'gce']

/** Code, and the tools of an agent, can call any service through its API or network address. */
const FROM_CODE: Kind[] = [
  ...COMPUTE, 'lb', 'apigw', 'storage', 'sql', 'firestore', 'memorystore', 'bigquery',
  'pubsub', 'tasks', 'workflows', 'secret', 'gemini', 'embeddings', 'vectorsearch', 'agent', 'docai',
]

/** Code on a machine, in a container or in a function can also mount a shared file system. */
const WITH_FILES: Kind[] = [...FROM_CODE, 'files']

type Rules = Partial<Record<Kind, Kind[]>>

const SHARED: Rules = {
  client: ['cdn', ...WITH_FILES],
  run: WITH_FILES,
  functions: WITH_FILES,
  gke: WITH_FILES,
  gce: WITH_FILES,
  agent: FROM_CODE,
  // Workflow engines call HTTP APIs and connectors; a cache speaks neither.
  workflows: FROM_CODE.filter((k) => k !== 'memorystore'),
}

const RULES: Record<PlatformKey, Rules> = {
  gcp: {
    ...SHARED,
    lb: [...COMPUTE, 'storage'],
    // Cloud CDN is switched on at an Application Load Balancer; it has no origin of its own.
    cdn: ['lb'],
    // https://docs.cloud.google.com/api-gateway/docs/passing-data
    apigw: ['run', 'functions'],
    // Pub/Sub notifications, and Eventarc: https://docs.cloud.google.com/eventarc/standard/docs/event-providers-targets
    storage: ['functions', 'run', 'gke', 'pubsub', 'workflows'],
    pubsub: [...COMPUTE, 'workflows'],
    tasks: COMPUTE,
  },
  aws: {
    ...SHARED,
    // https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-persistent-filesystems.html
    agent: WITH_FILES,
    lb: COMPUTE,
    // https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistS3AndCustomOrigins.html
    cdn: ['storage', 'lb', 'functions', 'apigw', 'gce'],
    // https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-aws-services-reference.html
    apigw: ['functions', 'run', 'lb', 'tasks', 'workflows'],
    // https://docs.aws.amazon.com/AmazonS3/latest/userguide/notification-how-to-event-types-and-destinations.html
    storage: ['functions', 'pubsub', 'tasks'],
    pubsub: ['functions', 'tasks'],
    tasks: COMPUTE,
  },
  azure: {
    ...SHARED,
    lb: COMPUTE,
    // https://learn.microsoft.com/en-us/azure/frontdoor/front-door-faq
    cdn: ['storage', 'lb', 'functions', 'apigw', 'run', 'gce'],
    // https://learn.microsoft.com/en-us/azure/api-management/backends
    apigw: [...COMPUTE, 'workflows', 'tasks'],
    storage: ['functions', 'pubsub', 'workflows'],
    // https://learn.microsoft.com/en-us/azure/event-grid/event-handlers
    pubsub: ['functions', 'run', 'tasks', 'workflows'],
    tasks: [...COMPUTE, 'workflows'],
  },
}

export function targetsOf(platform: PlatformKey, from: Kind): Kind[] {
  return RULES[platform][from] ?? []
}

export function canConnect(platform: PlatformKey, from: Kind, to: Kind): boolean {
  return targetsOf(platform, from).includes(to)
}
