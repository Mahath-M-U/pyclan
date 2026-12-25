export type Kind =
  | 'client'
  | 'iam'
  | 'lb'
  | 'cdn'
  | 'apigw'
  | 'run'
  | 'functions'
  | 'gke'
  | 'gce'
  | 'storage'
  | 'files'
  | 'sql'
  | 'firestore'
  | 'memorystore'
  | 'bigquery'
  | 'pubsub'
  | 'tasks'
  | 'workflows'
  | 'secret'
  | 'gemini'
  | 'embeddings'
  | 'vectorsearch'
  | 'agent'
  | 'docai'
  | 'dns'
  | 'waf'
  | 'scheduler'
  | 'spark'
  | 'bi'

export type Category =
  | 'Agentic AI'
  | 'Compute'
  | 'Storage and databases'
  | 'Networking'
  | 'Integration'
  | 'Security'
  | 'Data and analytics'
  | 'Your users'

export type PrincipalId = 'user:asha' | 'user:ben' | 'user:chen' | 'sa:app'

/** A grantable permission set: a Google Cloud role, an AWS IAM action, an Azure role. */
export type RoleId = string

export interface Binding {
  principal: PrincipalId
  role: RoleId
}

/** 'ask' means asking the app a question; anything else names a platform action. */
export type ActionId = string

/** A platform's storage class or access tier id, such as STANDARD or GLACIER. */
export type StorageClass = string

export interface NodeConfig {
  region?: string
  zone?: string
  storageClass?: StorageClass
  locationType?: 'region' | 'dual-region' | 'multi-region'
  auth?: 'iam' | 'public'
  minInstances?: 0 | 1
  ha?: boolean
  tier?: 'basic' | 'standard'
  clusterType?: 'zonal' | 'regional'
  cache?: 'hit' | 'miss'
  model?: 'flash' | 'pro'
  bindings?: Binding[]
  retry?: 'immediate' | 'backoff'
  /** On a web firewall: what arrives, and what happens when a rule matches. */
  traffic?: 'normal' | 'attack'
  onMatch?: 'block' | 'count'
  /** On Users: what the user does. Omitted means asking the app a question. */
  action?: ActionId
  fail?: boolean
  /** The platform this component is planned on, when it is not the simulator’s own. Changes its price and its layer. */
  on?: 'gcp' | 'aws' | 'azure'
}

export interface SimNode {
  id: string
  kind: Kind
  x: number
  y: number
  config: NodeConfig
}

export interface SimEdge {
  id: string
  from: string
  to: string
}

export interface Graph {
  nodes: SimNode[]
  edges: SimEdge[]
}

export interface DocLink {
  label: string
  url: string
}
