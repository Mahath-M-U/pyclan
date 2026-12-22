import type { ComponentInfo } from './platform'
import type { Category, DocLink, Kind } from './types'

/**
 * The Reference tab's comparisons. A tier topic sets the options of one
 * component side by side, such as storage classes or queue types; its facts
 * were read from the linked documentation on REFERENCE_CHECKED. A service
 * topic compares whole components and takes its facts from the catalogue.
 */

export const REFERENCE_CHECKED = '23 December 2026'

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
  { id: 'where-to-run', title: 'Where to run code', lede: 'The more the platform manages for you, the less you control. Start with the most managed option that fits.', kinds: ['run', 'functions', 'gke', 'gce'] },
  { id: 'where-to-store', title: 'Where to keep data', lede: 'Choose by the shape of the data and how you read it: files, related rows, documents by key, short-lived copies, or large scans.', kinds: ['storage', 'sql', 'firestore', 'memorystore', 'bigquery'] },
  { id: 'how-to-connect', title: 'How services hand work over', lede: 'An event tells many listeners that something happened. A queue holds work for one worker. A workflow runs steps in order.', kinds: ['pubsub', 'tasks', 'workflows'] },
  { id: 'front-door', title: 'What users reach first', lede: 'A load balancer spreads traffic, a content delivery network answers from nearby, and an API gateway checks and limits calls. Many systems use more than one.', kinds: ['lb', 'cdn', 'apigw'] },
  { id: 'ai-parts', title: 'AI building blocks', lede: 'These work together more often than they compete: embeddings and vector search find your data, a model answers from it, and an agent decides which steps to take.', kinds: ['gemini', 'embeddings', 'vectorsearch', 'agent', 'docai'] },
]

/** Tier topics under their component's category, in the platform's order. */
export function topicsByCategory(topics: RefTopic[], catalog: Record<Kind, ComponentInfo>, order: Category[]) {
  return order.map((cat) => ({ cat, topics: topics.filter((t) => catalog[t.kind].category === cat) })).filter((g) => g.topics.length > 0)
}
