import type { DocLink, Graph, Kind, NodeConfig, SimNode } from './types'

/**
 * Monthly cost estimates for a design at a chosen traffic level. Every price
 * carries the page it came from, the region and the date it was read.
 * Where a provider's page did not show a usable figure, the price is left
 * empty and the learner can type one in from the pricing calculator; the
 * estimate never invents a number. Free tiers are not subtracted.
 */

export type PlatformKey = 'gcp' | 'aws' | 'azure'

export interface Price {
  /** USD for `per` units. */
  usd: number
  per: number
  unit: string
  region: string
  source: DocLink
  /** Date the page was read, YYYY-MM-DD. */
  checked: string
  note?: string
}

export interface Driver {
  id: string
  label: string
  /** Billable units in a month at this traffic. */
  quantity: (t: Traffic, n: SimNode) => number
  unit: string
  price?: Price
}

export interface Traffic {
  /** Requests a month to the design's entry point. */
  requests: number
}

/** Assumptions behind each quantity, shown to the learner. */
export const ASSUMPTIONS = [
  'Each request keeps a container or function busy for 0.2 seconds, with 1 vCPU and 0.5 GB of memory.',
  'AWS Lambda bills memory, not CPU, and gives a 0.5 GB function less than one vCPU, so heavy work takes longer there than these figures assume.',
  'Services billed by running time, such as AWS Fargate, run enough 1 vCPU tasks for peak traffic, at 5 requests a second each, and never fewer than one. The others can scale to zero.',
  'Peak traffic is three times the monthly average.',
  'Each request reads 2 database documents and writes 0.5, reads one stored object, and publishes one 4 KB message where a topic is in the design.',
  'Each published message is delivered to one subscriber. Each queued message counts every billable step: adding it, handing it over and, where the service bills for it, deleting it.',
  'One request in a hundred runs an analytics query that scans 1 GB.',
  'One request in a hundred reads a secret; the rest use a cached copy. One secret is stored.',
  '100 GB of files are stored.',
  'Virtual machines have 2 vCPUs and 8 GB of memory and run all month (730 hours), without their disks.',
  'SQL databases run PostgreSQL on 2 vCPUs and 8 GB with 100 GB of storage, all month. A standby for high availability doubles the cost.',
  'Caches are one node of about 6 GB, all month, without a replica.',
  'Kubernetes is one cluster with two of those virtual machines as nodes.',
  'Each model call sends 1,000 tokens and gets 300 back, using a small, fast model. Each embedding call sends 500 tokens.',
  'Storage used by document databases is left out.',
  'Prices are list prices in US dollars before free tiers, discounts and taxes.',
]

const SECONDS_PER_MONTH = 30 * 24 * 3600
export const peakRps = (t: Traffic) => (t.requests / SECONDS_PER_MONTH) * 3
/** Hours in an average month, the figure the providers' own calculators use. */
const HOURS = 730
/** Seconds one request keeps a vCPU busy. */
const BUSY = 0.2
/** Always-on tasks of 1 vCPU needed at peak, on the same busy time as the services billed by use. */
export const tasksFor = (t: Traffic) => Math.max(1, Math.ceil(peakRps(t) * BUSY))

const GCP_RUN = { label: 'Cloud Run pricing', url: 'https://cloud.google.com/run/pricing' }
const GCP_GCS = { label: 'Cloud Storage pricing', url: 'https://cloud.google.com/storage/pricing' }
const GCP_PS = { label: 'Pub/Sub pricing', url: 'https://cloud.google.com/pubsub/pricing' }
const GCP_TASKS = { label: 'Cloud Tasks pricing', url: 'https://cloud.google.com/tasks/pricing' }
const GCP_BQ = { label: 'BigQuery pricing', url: 'https://cloud.google.com/bigquery/pricing' }
const GCP_SM = { label: 'Secret Manager pricing', url: 'https://cloud.google.com/secret-manager/pricing' }
const GCP_FS = { label: 'Firestore pricing', url: 'https://cloud.google.com/firestore/pricing' }
const AWS_LAMBDA = { label: 'AWS Lambda pricing', url: 'https://aws.amazon.com/lambda/pricing/' }
const AWS_FARGATE = { label: 'AWS Fargate pricing', url: 'https://aws.amazon.com/fargate/pricing/' }
const AWS_ATHENA = { label: 'Amazon Athena pricing', url: 'https://aws.amazon.com/athena/pricing/' }
const AWS_SM = { label: 'AWS Secrets Manager pricing', url: 'https://aws.amazon.com/secrets-manager/pricing/' }
const AZ_API = { label: 'Azure Retail Prices API (East US)', url: 'https://prices.azure.com/api/retail/prices' }
const AWS_DDB = { label: 'Amazon DynamoDB on-demand pricing', url: 'https://aws.amazon.com/dynamodb/pricing/on-demand/' }
const GCP_VM = { label: 'Compute Engine general-purpose pricing', url: 'https://cloud.google.com/products/compute/pricing/general-purpose' }
const GCP_SQL = { label: 'Cloud SQL pricing', url: 'https://cloud.google.com/sql/pricing' }
const GCP_REDIS = { label: 'Memorystore for Redis pricing', url: 'https://cloud.google.com/memorystore/docs/redis/pricing' }
const GCP_GKE = { label: 'Google Kubernetes Engine pricing', url: 'https://cloud.google.com/kubernetes-engine/pricing' }
const GCP_AI = { label: 'Gemini platform pricing', url: 'https://cloud.google.com/vertex-ai/generative-ai/pricing' }
const AWS_EC2 = { label: 'Amazon EC2 on-demand pricing', url: 'https://aws.amazon.com/ec2/pricing/on-demand/' }
/** AWS publishes each service's prices as a file. The larger ones take a while to open. */
const awsList = (name: string, code: string) => ({ label: `AWS Price List: ${name} (JSON)`, url: `https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/${code}/current/us-east-1/index.json` })
const AWS_S3 = awsList('Amazon S3', 'AmazonS3')
const AWS_SNS = awsList('Amazon SNS', 'AmazonSNS')
const AWS_SQS = awsList('Amazon SQS', 'AWSQueueService')
const AWS_EKS = awsList('Amazon EKS', 'AmazonEKS')
const AWS_CACHE = awsList('Amazon ElastiCache', 'AmazonElastiCache')
const AWS_RDS = awsList('Amazon RDS, 30 MB', 'AmazonRDS')
const AWS_BEDROCK = awsList('Amazon Bedrock', 'AmazonBedrock')

/** Where to look up a price that is not in the book. */
export const CALCULATORS: Record<PlatformKey, DocLink> = {
  gcp: { label: 'Google Cloud Pricing Calculator', url: 'https://cloud.google.com/products/calculator' },
  aws: { label: 'AWS Pricing Calculator', url: 'https://calculator.aws/' },
  azure: { label: 'Azure pricing calculator', url: 'https://azure.microsoft.com/en-us/pricing/calculator/' },
}

const req = (t: Traffic) => t.requests
const busySeconds = (t: Traffic) => t.requests * BUSY

const computeDrivers = (cpu?: Price, mem?: Price, calls?: Price): Driver[] => [
  { id: 'cpu', label: 'CPU time', unit: 'vCPU-seconds', quantity: busySeconds, price: cpu },
  { id: 'mem', label: 'Memory time', unit: 'GB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: mem },
  { id: 'req', label: 'Requests', unit: 'requests', quantity: req, price: calls },
]

const storageDrivers = (stored?: Price, reads?: Price): Driver[] => [
  { id: 'stored', label: 'Data stored', unit: 'GB-months', quantity: () => 100, price: stored },
  { id: 'reads', label: 'Read operations', unit: 'reads', quantity: req, price: reads },
]

/** A standby or replica doubles what a database or cache is billed for. */
const sqlNodes = (n: SimNode) => (n.config.ha ? 2 : 1)
const cacheNodes = (n: SimNode) => (n.config.tier === 'standard' ? 2 : 1)

const vmDrivers = (price: Price): Driver[] => [{ id: 'vm', label: 'Virtual machine, 2 vCPU and 8 GB', unit: 'VM-hours', quantity: () => HOURS, price }]
const clusterDrivers = (fee: Price, node: Price): Driver[] => [
  { id: 'cluster', label: 'Cluster fee', unit: 'cluster-hours', quantity: () => HOURS, price: fee },
  { id: 'nodes', label: 'Two nodes, 2 vCPU and 8 GB each', unit: 'VM-hours', quantity: () => HOURS * 2, price: node },
]
const modelDrivers = (input?: Price, output?: Price): Driver[] => [
  { id: 'in', label: 'Input tokens', unit: 'tokens', quantity: (t) => t.requests * 1000, price: input },
  { id: 'out', label: 'Output tokens', unit: 'tokens', quantity: (t) => t.requests * 300, price: output },
]
const embeddingDrivers = (price?: Price): Driver[] => [{ id: 'in', label: 'Input tokens', unit: 'tokens', quantity: (t) => t.requests * 500, price }]

const GCP_N2: Price = { usd: 0.097118, per: 1, unit: 'VM-hour', region: 'us-central1, n2-standard-2, Linux', source: GCP_VM, checked: '2026-12-22' }
const AWS_M6I: Price = { usd: 0.096, per: 1, unit: 'VM-hour', region: 'US East (N. Virginia), m6i.large, Linux', source: AWS_EC2, checked: '2026-12-22' }
const AZ_D2S: Price = { usd: 0.096, per: 1, unit: 'VM-hour', region: 'East US, D2s v5, Linux', source: AZ_API, checked: '2026-12-22' }

export const PRICE_BOOK: Record<PlatformKey, Partial<Record<Kind, Driver[]>>> = {
  gcp: {
    run: computeDrivers(
      { usd: 0.000024, per: 1, unit: 'vCPU-second', region: 'Tier 1 regions such as us-central1', source: GCP_RUN, checked: '2026-10-27', note: 'Request-based billing, active time.' },
      { usd: 0.0000025, per: 1, unit: 'GiB-second', region: 'Tier 1 regions such as us-central1', source: GCP_RUN, checked: '2026-10-27' },
      { usd: 0.4, per: 1_000_000, unit: 'requests', region: 'Tier 1 regions', source: GCP_RUN, checked: '2026-10-27', note: 'The page’s table was hard to read for this row; confirm in the calculator.' },
    ),
    // Cloud Run functions run as Cloud Run services and are billed at Cloud Run prices (the pricing page says so).
    functions: computeDrivers(
      { usd: 0.000024, per: 1, unit: 'vCPU-second', region: 'Tier 1 regions such as us-central1', source: GCP_RUN, checked: '2026-10-27', note: 'Request-based billing, active time.' },
      { usd: 0.0000025, per: 1, unit: 'GiB-second', region: 'Tier 1 regions such as us-central1', source: GCP_RUN, checked: '2026-10-27' },
      { usd: 0.4, per: 1_000_000, unit: 'requests', region: 'Tier 1 regions', source: GCP_RUN, checked: '2026-10-27', note: 'The page’s table was hard to read for this row; confirm in the calculator.' },
    ),
    storage: storageDrivers(
      { usd: 0.02, per: 1, unit: 'GiB-month', region: 'us-central1, Standard class', source: GCP_GCS, checked: '2026-12-21' },
      { usd: 0.0004, per: 1000, unit: 'Class B operations', region: 'us-central1, Standard class', source: GCP_GCS, checked: '2026-12-21' },
    ),
    pubsub: [{ id: 'bytes', label: 'Messages published and delivered', unit: 'TiB', quantity: (t) => (t.requests * 2 * 4096) / 2 ** 40, price: { usd: 40, per: 1, unit: 'TiB', region: 'All regions', source: GCP_PS, checked: '2026-10-27', note: 'Publishing and delivering a message are each charged by size.' } }],
    tasks: [{ id: 'ops', label: 'Billable operations', unit: 'operations', quantity: (t) => t.requests * 2, price: { usd: 0.4, per: 1_000_000, unit: 'operations', region: 'All regions', source: GCP_TASKS, checked: '2026-12-22', note: 'Each API call and each delivery attempt is one operation, so a task counts as two.' } }],
    bigquery: [{ id: 'scan', label: 'Data scanned (on-demand)', unit: 'TiB', quantity: (t) => (t.requests * 0.01) / 1024, price: { usd: 6.25, per: 1, unit: 'TiB', region: 'US multi-region', source: GCP_BQ, checked: '2026-10-27' } }],
    secret: [
      { id: 'versions', label: 'Active secret versions', unit: 'version-months', quantity: () => 1, price: { usd: 0.06, per: 1, unit: 'version-month', region: 'All regions', source: GCP_SM, checked: '2026-12-22', note: 'From the page’s worked example. The first 6 versions are free and are not subtracted here.' } },
      { id: 'access', label: 'Secret accesses', unit: 'accesses', quantity: (t) => t.requests * 0.01, price: { usd: 0.03, per: 10_000, unit: 'access operations', region: 'All regions', source: GCP_SM, checked: '2026-12-22' } },
    ],
    firestore: [
      { id: 'reads', label: 'Document reads', unit: 'reads', quantity: (t) => t.requests * 2, price: { usd: 0.03, per: 100_000, unit: 'reads', region: 'us-central1 or nam5, Standard edition', source: GCP_FS, checked: '2026-10-27' } },
      { id: 'writes', label: 'Document writes', unit: 'writes', quantity: (t) => t.requests * 0.5, price: { usd: 0.09, per: 100_000, unit: 'writes', region: 'us-central1 or nam5, Standard edition', source: GCP_FS, checked: '2026-10-27' } },
    ],
    gce: vmDrivers(GCP_N2),
    gke: clusterDrivers({ usd: 0.1, per: 1, unit: 'cluster-hour', region: 'All regions', source: GCP_GKE, checked: '2026-12-22', note: 'A monthly free tier credit is not subtracted here.' }, GCP_N2),
    sql: [
      { id: 'cpu', label: '2 vCPUs', unit: 'vCPU-hours', quantity: (_, n) => HOURS * 2 * sqlNodes(n), price: { usd: 0.0413, per: 1, unit: 'vCPU-hour', region: 'us-central1, Enterprise edition, general purpose', source: GCP_SQL, checked: '2026-12-22' } },
      { id: 'mem', label: '8 GB of memory', unit: 'GiB-hours', quantity: (_, n) => HOURS * 8 * sqlNodes(n), price: { usd: 0.007, per: 1, unit: 'GiB-hour', region: 'us-central1, Enterprise edition, general purpose', source: GCP_SQL, checked: '2026-12-22' } },
      { id: 'disk', label: '100 GB of SSD storage', unit: 'GiB-hours', quantity: (_, n) => HOURS * 100 * sqlNodes(n), price: { usd: 0.000232877, per: 1, unit: 'GiB-hour', region: 'us-central1', source: GCP_SQL, checked: '2026-12-22', note: 'About $0.17 per GiB a month.' } },
    ],
    memorystore: [{ id: 'node', label: '6 GB of capacity', unit: 'GiB-hours', quantity: (_, n) => HOURS * 6 * cacheNodes(n), price: { usd: 0.027, per: 1, unit: 'GiB-hour', region: 'us-central1, Basic tier, 5 to 10 GiB', source: GCP_REDIS, checked: '2026-12-22' } }],
    gemini: modelDrivers(
      { usd: 0.3, per: 1_000_000, unit: 'input tokens', region: 'Global endpoint, Gemini 3.5 Flash-Lite', source: GCP_AI, checked: '2026-12-22' },
      { usd: 2.5, per: 1_000_000, unit: 'output tokens', region: 'Global endpoint, Gemini 3.5 Flash-Lite', source: GCP_AI, checked: '2026-12-22', note: 'Reasoning tokens are billed as output.' },
    ),
    embeddings: embeddingDrivers({ usd: 0.00015, per: 1000, unit: 'input tokens', region: 'Global endpoint, Gemini Embedding', source: GCP_AI, checked: '2026-12-22' }),
  },
  aws: {
    functions: [
      { id: 'req', label: 'Requests', unit: 'requests', quantity: req, price: { usd: 0.2, per: 1_000_000, unit: 'requests', region: 'US East (N. Virginia), x86', source: AWS_LAMBDA, checked: '2026-12-21' } },
      { id: 'mem', label: 'Duration', unit: 'GB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: { usd: 0.0000166667, per: 1, unit: 'GB-second', region: 'US East (N. Virginia), x86, first tier', source: AWS_LAMBDA, checked: '2026-12-21', note: 'Read from the page’s worked example.' } },
    ],
    run: [
      { id: 'cpu', label: 'Task vCPU time (always on, enough tasks for peak)', unit: 'vCPU-seconds', quantity: (t) => tasksFor(t) * SECONDS_PER_MONTH, price: { usd: 0.000011244, per: 1, unit: 'vCPU-second', region: 'US East (N. Virginia), Linux/x86', source: AWS_FARGATE, checked: '2026-12-22', note: 'Fargate bills for tasks while they run, not for requests, so one task costs the same with no traffic at all.' } },
      { id: 'mem', label: 'Task memory time (2 GB a task)', unit: 'GB-seconds', quantity: (t) => tasksFor(t) * 2 * SECONDS_PER_MONTH, price: { usd: 0.000001235, per: 1, unit: 'GB-second', region: 'US East (N. Virginia), Linux/x86', source: AWS_FARGATE, checked: '2026-12-22', note: '2 GB is the least memory Fargate allows with 1 vCPU.' } },
    ],
    storage: storageDrivers(
      { usd: 0.023, per: 1, unit: 'GB-month', region: 'US East (N. Virginia), S3 Standard', source: AWS_S3, checked: '2026-12-22', note: 'First 50 TB a month; larger volumes cost a little less.' },
      { usd: 0.0004, per: 1000, unit: 'GET requests', region: 'US East (N. Virginia), S3 Standard', source: AWS_S3, checked: '2026-12-22' },
    ),
    pubsub: [{ id: 'reqs', label: 'Messages published', unit: 'requests', quantity: req, price: { usd: 0.5, per: 1_000_000, unit: 'requests', region: 'US East (N. Virginia), standard topics', source: AWS_SNS, checked: '2026-12-22', note: 'Delivery to Lambda and SQS is free; HTTP, email and SMS deliveries cost extra. The first 1 million requests a month are free and are not subtracted here.' } }],
    tasks: [{ id: 'reqs', label: 'Requests', unit: 'requests', quantity: (t) => t.requests * 3, price: { usd: 0.4, per: 1_000_000, unit: 'requests', region: 'US East (N. Virginia), standard queues', source: AWS_SQS, checked: '2026-12-22', note: 'Sending, receiving and deleting a message are three requests; batching lowers the count. The first 1 million requests a month are free and are not subtracted here.' } }],
    gce: vmDrivers(AWS_M6I),
    gke: clusterDrivers({ usd: 0.1, per: 1, unit: 'cluster-hour', region: 'US East (N. Virginia)', source: AWS_EKS, checked: '2026-12-22', note: 'Kubernetes versions in extended support cost more.' }, AWS_M6I),
    sql: [
      { id: 'node', label: 'Instance, 2 vCPU and 8 GB', unit: 'instance-hours', quantity: (_, n) => HOURS * sqlNodes(n), price: { usd: 0.178, per: 1, unit: 'instance-hour', region: 'US East (N. Virginia), db.m6i.large, PostgreSQL', source: AWS_RDS, checked: '2026-12-22' } },
      { id: 'disk', label: '100 GB of SSD storage', unit: 'GB-months', quantity: (_, n) => 100 * sqlNodes(n), price: { usd: 0.115, per: 1, unit: 'GB-month', region: 'US East (N. Virginia), gp3', source: AWS_RDS, checked: '2026-12-22' } },
    ],
    memorystore: [{ id: 'node', label: 'Node, 6.38 GB', unit: 'node-hours', quantity: (_, n) => HOURS * cacheNodes(n), price: { usd: 0.149, per: 1, unit: 'node-hour', region: 'US East (N. Virginia), cache.m6g.large, Redis OSS', source: AWS_CACHE, checked: '2026-12-22', note: 'The same node running Valkey is $0.1192.' } }],
    gemini: modelDrivers(
      { usd: 0.3, per: 1_000_000, unit: 'input tokens', region: 'Global cross-Region inference, Amazon Nova 2 Lite', source: AWS_BEDROCK, checked: '2026-12-22' },
      { usd: 2.5, per: 1_000_000, unit: 'output tokens', region: 'Global cross-Region inference, Amazon Nova 2 Lite', source: AWS_BEDROCK, checked: '2026-12-22' },
    ),
    embeddings: embeddingDrivers({ usd: 0.00002, per: 1000, unit: 'input tokens', region: 'US East (N. Virginia), Titan Text Embeddings V2', source: AWS_BEDROCK, checked: '2026-12-22' }),
    bigquery: [{ id: 'scan', label: 'Data scanned', unit: 'TB', quantity: (t) => (t.requests * 0.01) / 1000, price: { usd: 5, per: 1, unit: 'TB', region: 'Not stated on the page', source: AWS_ATHENA, checked: '2026-12-20', note: 'From the page’s example.' } }],
    firestore: [
      { id: 'reads', label: 'Read request units (on-demand)', unit: 'read units', quantity: (t) => t.requests * 2, price: { usd: 0.125, per: 1_000_000, unit: 'read request units', region: 'US East (N. Virginia), Standard table class', source: AWS_DDB, checked: '2026-12-22', note: 'Read from the page’s on-demand example. Assumes each read is one unit (a strongly consistent read of up to 4 KB).' } },
      { id: 'writes', label: 'Write request units (on-demand)', unit: 'write units', quantity: (t) => t.requests * 0.5, price: { usd: 0.625, per: 1_000_000, unit: 'write request units', region: 'US East (N. Virginia), Standard table class', source: AWS_DDB, checked: '2026-12-22', note: 'Read from the page’s on-demand example. Assumes each write is one unit (up to 1 KB).' } },
    ],
    secret: [
      { id: 'secrets', label: 'Secrets stored', unit: 'secret-months', quantity: () => 1, price: { usd: 0.4, per: 1, unit: 'secret-month', region: 'Not stated', source: AWS_SM, checked: '2026-12-21', note: 'From the page’s example.' } },
      { id: 'calls', label: 'API calls', unit: 'calls', quantity: (t) => t.requests * 0.01, price: { usd: 0.05, per: 10_000, unit: 'calls', region: 'Not stated', source: AWS_SM, checked: '2026-12-21', note: 'From the page’s example.' } },
    ],
  },
  azure: {
    functions: [
      { id: 'req', label: 'Executions', unit: 'executions', quantity: req, price: { usd: 0.2, per: 1_000_000, unit: 'executions', region: 'East US, Consumption plan', source: AZ_API, checked: '2026-12-21', note: 'The API lists $0.000002 per 10 executions after the first 1 million a month; the free grant is not subtracted here.' } },
      { id: 'mem', label: 'Execution time', unit: 'GB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: { usd: 0.000016, per: 1, unit: 'GB-second', region: 'East US, Consumption plan', source: AZ_API, checked: '2026-12-21', note: 'After the first 400,000 GB-seconds a month, which are not subtracted here. Flex Consumption on demand lists $0.000026.' } },
    ],
    run: [
      { id: 'cpu', label: 'vCPU time (active)', unit: 'vCPU-seconds', quantity: busySeconds, price: { usd: 0.000024, per: 1, unit: 'vCPU-second', region: 'East US, Consumption plan', source: AZ_API, checked: '2026-12-22', note: 'Azure Container Apps, Standard vCPU Active Usage. Idle time is billed at a lower rate; the monthly free grant is not subtracted here.' } },
      { id: 'mem', label: 'Memory time (active)', unit: 'GiB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: { usd: 0.000003, per: 1, unit: 'GiB-second', region: 'East US, Consumption plan', source: AZ_API, checked: '2026-12-22', note: 'Azure Container Apps, Standard Memory Active Usage.' } },
      { id: 'req', label: 'Requests', unit: 'requests', quantity: req, price: { usd: 0.4, per: 1_000_000, unit: 'requests', region: 'East US, Consumption plan', source: AZ_API, checked: '2026-12-22', note: 'Azure Container Apps, Standard Requests.' } },
    ],
    storage: storageDrivers(
      { usd: 0.0208, per: 1, unit: 'GB-month', region: 'East US, Blob Storage Hot LRS', source: AZ_API, checked: '2026-12-17', note: 'First 50 TB a month; larger volumes cost a little less.' },
      { usd: 0.004, per: 10_000, unit: 'read operations', region: 'East US, Blob Storage Hot LRS', source: AZ_API, checked: '2026-12-17' },
    ),
    tasks: [
      { id: 'base', label: 'Standard tier base charge', unit: 'namespace-months', quantity: () => 1, price: { usd: 10, per: 1, unit: 'namespace-month', region: 'East US, Service Bus Standard', source: AZ_API, checked: '2026-12-22' } },
      { id: 'ops', label: 'Messaging operations above the 13 million included', unit: 'operations', quantity: (t) => Math.max(0, t.requests * 3 - 13_000_000), price: { usd: 0.8, per: 1_000_000, unit: 'operations', region: 'East US, Service Bus Standard', source: AZ_API, checked: '2026-12-22', note: 'Sending, receiving and completing a message are three operations. The base charge covers the first 13 million; above 100 million the rate drops.' } },
    ],
    pubsub: [
      { id: 'ops', label: 'Event Grid operations', unit: 'operations', quantity: (t) => t.requests * 2, price: { usd: 0.06, per: 100_000, unit: 'operations', region: 'East US, Event Grid Standard', source: AZ_API, checked: '2026-12-22', note: 'The first 100,000 operations a month are free and are not subtracted here. Publishing an event and delivering it are one operation each.' } },
    ],
    firestore: [
      { id: 'rus', label: 'Request units (serverless)', unit: 'RUs', quantity: (t) => t.requests * 2 * 1 + t.requests * 0.5 * 6, price: { usd: 0.25, per: 1_000_000, unit: 'RUs', region: 'East US, Azure Cosmos DB serverless', source: AZ_API, checked: '2026-12-17', note: 'Assumes about 1 RU for each small point read and about 6 RUs for each small write; real costs depend on item size and indexing, so check with the Cosmos DB capacity calculator.' } },
    ],
    secret: [{ id: 'ops', label: 'Key Vault operations', unit: 'operations', quantity: (t) => t.requests * 0.01, price: { usd: 0.03, per: 10_000, unit: 'operations', region: 'East US, Standard tier', source: AZ_API, checked: '2026-12-18' } }],
    gce: vmDrivers(AZ_D2S),
    gke: clusterDrivers({ usd: 0.1, per: 1, unit: 'cluster-hour', region: 'East US, Standard tier', source: AZ_API, checked: '2026-12-22', note: 'The Free tier has no cluster fee and no uptime guarantee.' }, AZ_D2S),
    sql: [
      { id: 'cpu', label: '2 vCores with 8 GB', unit: 'vCore-hours', quantity: (_, n) => HOURS * 2 * sqlNodes(n), price: { usd: 0.089, per: 1, unit: 'vCore-hour', region: 'East US, Flexible Server, General Purpose Ddsv5', source: AZ_API, checked: '2026-12-22' } },
      { id: 'disk', label: '100 GB of SSD storage', unit: 'GB-months', quantity: (_, n) => 100 * sqlNodes(n), price: { usd: 0.115, per: 1, unit: 'GB-month', region: 'East US, Flexible Server', source: AZ_API, checked: '2026-12-22' } },
    ],
    memorystore: [{ id: 'node', label: 'Node, 6 GB', unit: 'node-hours', quantity: (_, n) => HOURS * cacheNodes(n), price: { usd: 0.156, per: 1, unit: 'node-hour', region: 'East US, Balanced B5', source: AZ_API, checked: '2026-12-22', note: 'One node. Microsoft advises two (high availability) for production, which doubles it.' } }],
    gemini: modelDrivers(
      { usd: 0.2, per: 1_000_000, unit: 'input tokens', region: 'Global Standard deployment, GPT-5.6 luna, short context', source: AZ_API, checked: '2026-12-22' },
      { usd: 1.2, per: 1_000_000, unit: 'output tokens', region: 'Global Standard deployment, GPT-5.6 luna, short context', source: AZ_API, checked: '2026-12-22' },
    ),
    embeddings: embeddingDrivers({ usd: 0.000022, per: 1000, unit: 'input tokens', region: 'Regional deployment, text-embedding-3-small', source: AZ_API, checked: '2026-12-22', note: 'A Global deployment lists $0.00002.' }),
  },
}

/** Drivers for a component, falling back to generic ones with no price. */
export function driversFor(platform: PlatformKey, kind: Kind, config?: NodeConfig): Driver[] {
  // The book prices each provider's small model; a large one costs more, so its price is left to type in.
  if (kind === 'gemini' && config?.model === 'pro') return modelDrivers()
  const own = PRICE_BOOK[platform][kind]
  if (own) return own
  if (kind === 'run' || kind === 'functions') return computeDrivers()
  if (kind === 'storage') return storageDrivers()
  if (kind === 'firestore') return [{ id: 'reads', label: 'Reads', unit: 'reads', quantity: (t) => t.requests * 2 }, { id: 'writes', label: 'Writes', unit: 'writes', quantity: (t) => t.requests * 0.5 }]
  if (kind === 'pubsub' || kind === 'tasks') return [{ id: 'msgs', label: 'Messages or operations', unit: 'operations', quantity: req }]
  if (kind === 'gemini') return modelDrivers()
  if (kind === 'embeddings') return embeddingDrivers()
  return []
}

export interface CostLineEstimate {
  driver: Driver
  quantity: number
  /** USD, or null when no price is known. */
  usd: number | null
}

export function estimate(drivers: Driver[], t: Traffic, n: SimNode, overrides: Record<string, number | undefined>, key: string): CostLineEstimate[] {
  return drivers.map((d) => {
    const q = d.quantity(t, n)
    const typed = overrides[`${key}:${d.id}`]
    const unitUsd = typed !== undefined ? typed : d.price ? d.price.usd / d.price.per : undefined
    return { driver: d, quantity: q, usd: unitUsd === undefined ? null : q * unitUsd }
  })
}

export interface MonthlyCost {
  lines: CostLineEstimate[]
  /** The priced lines added up, in USD. */
  total: number
  /** Charges with no recorded price. */
  missing: string[]
  /** Partial totals are a minimum and must not be ranked against complete ones. */
  status: 'complete' | 'partial' | 'none'
}

/** A month of one service at its basic settings, for comparing platforms. */
export function monthlyCost(platform: PlatformKey, kind: Kind, t: Traffic): MonthlyCost {
  const node: SimNode = { id: kind, kind, x: 0, y: 0, config: {} }
  const lines = estimate(driversFor(platform, kind), t, node, {}, kind)
  const missing = lines.filter((l) => l.usd === null).map((l) => l.driver.label)
  const priced = lines.length - missing.length
  return {
    lines,
    total: lines.reduce((sum, l) => sum + (l.usd ?? 0), 0),
    missing,
    status: priced === 0 ? 'none' : missing.length ? 'partial' : 'complete',
  }
}

/** Dollars, rounded to what is useful at that size. */
export const formatUsd = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString('en-US')}` : v >= 0.01 ? `$${v.toFixed(2)}` : v > 0 ? 'under $0.01' : '$0')

/** Components a design is billed for, in canvas order, without the users. */
export const billable = (g: Graph) => g.nodes.filter((n) => n.kind !== 'client' && n.kind !== 'iam')

export const TRAFFIC_LEVELS = [
  { requests: 10_000, short: '10K', label: '10 thousand a month (a prototype)' },
  { requests: 1_000_000, short: '1M', label: '1 million a month (a small app)' },
  { requests: 30_000_000, short: '30M', label: '30 million a month (about 1 a second at night, 35 at peak)' },
  { requests: 300_000_000, short: '300M', label: '300 million a month (a busy service)' },
  { requests: 3_000_000_000, short: '3B', label: '3 billion a month (very large)' },
]
