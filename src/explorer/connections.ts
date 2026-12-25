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

/** Code that runs your own programs can also hand a big job to a Spark service. */
const WITH_SPARK: Kind[] = ['spark']

/** Code on a machine, in a container or in a function can also mount a shared file system. */
const WITH_FILES: Kind[] = [...FROM_CODE, 'files']

type Rules = Partial<Record<Kind, Kind[]>>

const SHARED: Rules = {
  client: ['dns', 'waf', 'cdn', 'bi', 'spark', ...WITH_FILES],
  run: [...WITH_FILES, ...WITH_SPARK],
  functions: [...WITH_FILES, ...WITH_SPARK],
  gke: [...WITH_FILES, ...WITH_SPARK],
  gce: [...WITH_FILES, ...WITH_SPARK],
  agent: FROM_CODE,
  // Workflow engines call HTTP APIs and connectors; a cache speaks neither.
  workflows: [...FROM_CODE.filter((k) => k !== 'memorystore'), ...WITH_SPARK],
  // A dashboard sends SQL to where the data is.
  bi: ['bigquery', 'sql'],
}

const RULES: Record<PlatformKey, Rules> = {
  gcp: {
    ...SHARED,
    lb: [...COMPUTE, 'storage'],
    // Cloud CDN is switched on at an Application Load Balancer; it has no origin of its own.
    cdn: ['lb'],
    // An address record can name anything with a public address. Cloud Run is reached through its load balancer or a domain mapping.
    dns: ['waf', 'cdn', 'lb', 'run', 'gke', 'gce'],
    // https://docs.cloud.google.com/armor/docs/security-policy-overview
    waf: ['cdn', 'lb'],
    // https://docs.cloud.google.com/scheduler/docs/overview
    scheduler: [...COMPUTE, 'pubsub', 'workflows', 'spark'],
    spark: ['storage', 'bigquery'],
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
    // https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html
    dns: ['waf', 'cdn', 'lb', 'apigw', 'storage', 'gce'],
    // https://docs.aws.amazon.com/waf/latest/developerguide/waf-chapter.html
    waf: ['cdn', 'lb', 'apigw'],
    // https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-targets.html
    scheduler: ['functions', 'run', 'tasks', 'pubsub', 'workflows', 'spark'],
    // Spark writes files to S3, and Athena reads them there.
    spark: ['storage'],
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
    // https://learn.microsoft.com/en-us/azure/dns/dns-alias
    dns: ['waf', 'cdn', 'lb', 'run', 'functions', 'gke', 'gce'],
    // https://learn.microsoft.com/en-us/azure/web-application-firewall/overview
    waf: ['cdn', 'lb'],
    // A scheduled job is a container of yours, so it can call whatever code can call.
    scheduler: [...WITH_FILES, ...WITH_SPARK],
    spark: ['storage', 'bigquery'],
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
