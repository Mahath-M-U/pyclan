import type { DocLink, Graph, Kind, SimNode } from './types'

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
  'Peak traffic is three times the monthly average.',
  'Each request reads 2 database documents and writes 0.5, reads one stored object, and publishes one 4 KB message where a topic is in the design.',
  'One request in a hundred runs an analytics query that scans 1 GB.',
  'One request in a hundred reads a secret; the rest use a cached copy.',
  '100 GB of files are stored.',
  'Prices are list prices in US dollars before free tiers, discounts and taxes.',
]

const SECONDS_PER_MONTH = 30 * 24 * 3600
export const peakRps = (t: Traffic) => (t.requests / SECONDS_PER_MONTH) * 3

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
const AWS_S3 = { label: 'Amazon S3 pricing', url: 'https://aws.amazon.com/s3/pricing/' }

/** Where to look up a price that is not in the book. */
export const CALCULATORS: Record<PlatformKey, DocLink> = {
  gcp: { label: 'Google Cloud Pricing Calculator', url: 'https://cloud.google.com/products/calculator' },
  aws: { label: 'AWS Pricing Calculator', url: 'https://calculator.aws/' },
  azure: { label: 'Azure pricing calculator', url: 'https://azure.microsoft.com/en-us/pricing/calculator/' },
}

const req = (t: Traffic) => t.requests
const busySeconds = (t: Traffic) => t.requests * 0.2

const computeDrivers = (cpu?: Price, mem?: Price, calls?: Price): Driver[] => [
  { id: 'cpu', label: 'CPU time', unit: 'vCPU-seconds', quantity: busySeconds, price: cpu },
  { id: 'mem', label: 'Memory time', unit: 'GB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: mem },
  { id: 'req', label: 'Requests', unit: 'requests', quantity: req, price: calls },
]

const storageDrivers = (stored?: Price, reads?: Price): Driver[] => [
  { id: 'stored', label: 'Data stored', unit: 'GB-months', quantity: () => 100, price: stored },
  { id: 'reads', label: 'Read operations', unit: 'reads', quantity: req, price: reads },
]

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
    pubsub: [{ id: 'bytes', label: 'Message delivery', unit: 'TiB', quantity: (t) => (t.requests * 4096) / 2 ** 40, price: { usd: 40, per: 1, unit: 'TiB', region: 'All regions', source: GCP_PS, checked: '2026-10-27' } }],
    tasks: [{ id: 'ops', label: 'Billable operations', unit: 'operations', quantity: req, price: { usd: 0.4, per: 1_000_000, unit: 'operations', region: 'All regions', source: GCP_TASKS, checked: '2026-10-26' } }],
    bigquery: [{ id: 'scan', label: 'Data scanned (on-demand)', unit: 'TiB', quantity: (t) => (t.requests * 0.01) / 1024, price: { usd: 6.25, per: 1, unit: 'TiB', region: 'US multi-region', source: GCP_BQ, checked: '2026-10-27' } }],
    secret: [{ id: 'access', label: 'Secret accesses', unit: 'accesses', quantity: (t) => t.requests * 0.01, price: { usd: 0.03, per: 10_000, unit: 'access operations', region: 'All regions', source: GCP_SM, checked: '2026-10-25' } }],
    firestore: [
      { id: 'reads', label: 'Document reads', unit: 'reads', quantity: (t) => t.requests * 2, price: { usd: 0.03, per: 100_000, unit: 'reads', region: 'us-central1 or nam5, Standard edition', source: GCP_FS, checked: '2026-10-27' } },
      { id: 'writes', label: 'Document writes', unit: 'writes', quantity: (t) => t.requests * 0.5, price: { usd: 0.09, per: 100_000, unit: 'writes', region: 'us-central1 or nam5, Standard edition', source: GCP_FS, checked: '2026-10-27' } },
    ],
  },
  aws: {
    functions: [
      { id: 'req', label: 'Requests', unit: 'requests', quantity: req, price: { usd: 0.2, per: 1_000_000, unit: 'requests', region: 'US East (N. Virginia), x86', source: AWS_LAMBDA, checked: '2026-12-21' } },
      { id: 'mem', label: 'Duration', unit: 'GB-seconds', quantity: (t) => busySeconds(t) * 0.5, price: { usd: 0.0000166667, per: 1, unit: 'GB-second', region: 'US East (N. Virginia), x86, first tier', source: AWS_LAMBDA, checked: '2026-12-21', note: 'Read from the page’s worked example.' } },
    ],
    run: [
      { id: 'cpu', label: 'Task vCPU time (always on, enough tasks for peak)', unit: 'vCPU-seconds', quantity: (t) => Math.max(1, Math.ceil(peakRps(t) / 50)) * SECONDS_PER_MONTH, price: { usd: 0.000011244, per: 1, unit: 'vCPU-second', region: 'US East (N. Virginia), Linux/x86', source: AWS_FARGATE, checked: '2026-12-20', note: 'Read from the page’s worked example. Fargate bills task time, not requests; this assumes one task per 50 requests a second at peak.' } },
      { id: 'mem', label: 'Task memory time (1 GB a task)', unit: 'GB-seconds', quantity: (t) => Math.max(1, Math.ceil(peakRps(t) / 50)) * SECONDS_PER_MONTH, price: { usd: 0.000001235, per: 1, unit: 'GB-second', region: 'US East (N. Virginia), Linux/x86', source: AWS_FARGATE, checked: '2026-12-20', note: 'Read from the page’s worked example.' } },
    ],
    storage: storageDrivers(undefined, { usd: 0.0004, per: 1000, unit: 'GET requests', region: 'US East (N. Virginia), S3 Standard', source: AWS_S3, checked: '2026-12-21', note: 'From an example on the page; the storage price did not show.' }),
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
      { id: 'ops', label: 'Messaging operations', unit: 'operations', quantity: req, price: { usd: 0.8, per: 1_000_000, unit: 'operations', region: 'East US, Service Bus Standard', source: AZ_API, checked: '2026-12-22', note: 'The first 13 million operations a month are included and are not subtracted here; above 100 million the rate drops.' } },
    ],
    pubsub: [
      { id: 'ops', label: 'Event Grid operations', unit: 'operations', quantity: req, price: { usd: 0.06, per: 100_000, unit: 'operations', region: 'East US, Event Grid Standard', source: AZ_API, checked: '2026-12-22', note: 'The first 100,000 operations a month are free and are not subtracted here. Publishing an event and delivering it to each subscriber each count as operations.' } },
    ],
    firestore: [
      { id: 'rus', label: 'Request units (serverless)', unit: 'RUs', quantity: (t) => t.requests * 2 * 1 + t.requests * 0.5 * 6, price: { usd: 0.25, per: 1_000_000, unit: 'RUs', region: 'East US, Azure Cosmos DB serverless', source: AZ_API, checked: '2026-12-17', note: 'Assumes about 1 RU for each small point read and about 6 RUs for each small write; real costs depend on item size and indexing, so check with the Cosmos DB capacity calculator.' } },
    ],
    secret: [{ id: 'ops', label: 'Key Vault operations', unit: 'operations', quantity: (t) => t.requests * 0.01, price: { usd: 0.03, per: 10_000, unit: 'operations', region: 'East US, Standard tier', source: AZ_API, checked: '2026-12-18' } }],
  },
}

/** Drivers for a component, falling back to generic ones with no price. */
export function driversFor(platform: PlatformKey, kind: Kind): Driver[] {
  const own = PRICE_BOOK[platform][kind]
  if (own) return own
  if (kind === 'run' || kind === 'functions') return computeDrivers()
  if (kind === 'storage') return storageDrivers()
  if (kind === 'firestore') return [{ id: 'reads', label: 'Reads', unit: 'reads', quantity: (t) => t.requests * 2 }, { id: 'writes', label: 'Writes', unit: 'writes', quantity: (t) => t.requests * 0.5 }]
  if (kind === 'pubsub' || kind === 'tasks') return [{ id: 'msgs', label: 'Messages or operations', unit: 'operations', quantity: req }]
  if (kind === 'gemini' || kind === 'embeddings') return [{ id: 'calls', label: 'Model calls (priced by tokens)', unit: 'calls', quantity: req }]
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

/** Components a design is billed for, in canvas order, without the users. */
export const billable = (g: Graph) => g.nodes.filter((n) => n.kind !== 'client' && n.kind !== 'iam')

export const TRAFFIC_LEVELS = [
  { requests: 10_000, label: '10 thousand a month (a prototype)' },
  { requests: 1_000_000, label: '1 million a month (a small app)' },
  { requests: 30_000_000, label: '30 million a month (about 1 a second at night, 35 at peak)' },
  { requests: 300_000_000, label: '300 million a month (a busy service)' },
  { requests: 3_000_000_000, label: '3 billion a month (very large)' },
]
