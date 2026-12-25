import type { ComponentInfo } from './platform'
import type { Category, DocLink, Kind } from './types'

/**
 * The Reference tab's comparisons. A tier topic sets the options of one
 * component side by side, such as storage classes or queue types; its facts
 * are backed by the linked documentation. A service
 * topic compares whole components and takes its facts from the catalogue.
 */

/** What an option is mainly about, shown as its icon. */
export type RefIcon =
  | 'archive'
  | 'balanced'
  | 'batch'
  | 'cold'
  | 'compute'
  | 'custom'
  | 'dedicated'
  | 'discount'
  | 'export'
  | 'fast'
  | 'free'
  | 'global'
  | 'gpu'
  | 'hot'
  | 'interrupt'
  | 'managed'
  | 'memory'
  | 'network'
  | 'ordered'
  | 'premium'
  | 'region'
  | 'replica'
  | 'secure'
  | 'serverless'
  | 'single'
  | 'steady'
  | 'storage'
  | 'web'

export interface RefOption {
  name: string
  icon: RefIcon
  /** What it is, in one sentence. */
  what: string
  /** Finishes "Choose it when…". */
  choose: string
  /** The main trade-off. */
  watch: string
  /** One value per row of the topic, in the same order. */
  facts: string[]
}

export interface RefTopic {
  id: string
  kind: Kind
  title: string
  /** The one difference to know first. */
  lede: string
  rows: string[]
  note?: string
  options: RefOption[]
  docs: DocLink[]
}

/** Several components that could do the same job. */
export interface ServiceTopic {
  id: string
  title: string
  lede: string
  kinds: Kind[]
}

export const SERVICE_TOPICS: ServiceTopic[] = [
  { id: 'where-to-run', title: 'Compute services', lede: 'The more the platform manages for you, the less you control. Start with the most managed option that fits.', kinds: ['run', 'functions', 'gke', 'gce'] },
  { id: 'where-to-store', title: 'Storage, databases and analytics', lede: 'Choose by the shape of the data and how you read it: whole files, shared folders, related rows, documents by key, short-lived copies, or large scans.', kinds: ['storage', 'files', 'sql', 'firestore', 'memorystore', 'bigquery'] },
  { id: 'how-to-connect', title: 'Messaging and orchestration', lede: 'An event tells many listeners that something happened. A queue holds work for one worker. A workflow runs steps in order. A schedule starts work by the clock.', kinds: ['pubsub', 'tasks', 'workflows', 'scheduler'] },
  { id: 'front-door', title: 'Networking and API access', lede: 'DNS turns a name into an address, a load balancer spreads traffic, a content delivery network answers from nearby, and an API gateway checks and limits calls. Many systems use more than one.', kinds: ['dns', 'lb', 'cdn', 'apigw'] },
  { id: 'data-parts', title: 'Working with large data', lede: 'A warehouse answers SQL, Spark runs your code on many machines, and a dashboard shows people the result.', kinds: ['bigquery', 'spark', 'bi'] },
  { id: 'security-parts', title: 'Identity, secrets and attacks', lede: 'Access management grants permissions to callers. Secret storage holds sensitive values your application needs to retrieve securely. A web firewall refuses requests that look like attacks.', kinds: ['iam', 'secret', 'waf'] },
  { id: 'ai-parts', title: 'AI building blocks', lede: 'These work together more often than they compete: embeddings and vector search find your data, a model answers from it, and an agent decides which steps to take.', kinds: ['gemini', 'embeddings', 'vectorsearch', 'agent', 'docai'] },
]

/** Tier topics under their component's category, in the platform's order. */
export function topicsByCategory(topics: RefTopic[], catalog: Record<Kind, ComponentInfo>, order: Category[]) {
  return order.map((cat) => ({ cat, topics: topics.filter((t) => catalog[t.kind].category === cat) })).filter((g) => g.topics.length > 0)
}
