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

export type RoleId =
  | 'roles/run.invoker'
  | 'roles/storage.objectViewer'
  | 'roles/storage.objectAdmin'
  | 'roles/storage.objectCreator'
  | 'roles/storage.admin'
  | 'roles/run.developer'
  | 'roles/iam.serviceAccountUser'
  | 'roles/iam.serviceAccountTokenCreator'
  | 'roles/artifactregistry.reader'
  | 'roles/secretmanager.secretVersionAdder'
  | 'roles/bigquery.dataEditor'
  | 'roles/pubsub.subscriber'
  | 'roles/datastore.viewer'
  | 'roles/cloudsql.client'
  | 'roles/datastore.user'
  | 'roles/bigquery.jobUser'
  | 'roles/bigquery.dataViewer'
  | 'roles/pubsub.publisher'
  | 'roles/cloudtasks.enqueuer'
  | 'roles/workflows.invoker'
  | 'roles/secretmanager.secretAccessor'
  | 'roles/aiplatform.user'
  | 'roles/documentai.apiUser'

export interface Binding {
  principal: PrincipalId
  role: RoleId
}

export type ActionId =
  | 'ask'
  | 'storage.upload'
  | 'storage.download'
  | 'storage.list'
  | 'storage.delete'
  | 'storage.signedUrl'
  | 'storage.lifecycle'
  | 'run.invoke'
  | 'run.post'
  | 'run.put'
  | 'run.delete'
  | 'run.deploy'
  | 'secret.access'
  | 'secret.addVersion'
  | 'bq.query'
  | 'bq.insert'
  | 'bq.update'
  | 'bq.delete'
  | 'ps.publish'
  | 'ps.pull'
  | 'fs.read'
  | 'fs.write'
  | 'fs.update'
  | 'fs.delete'
  | 'sql.connect'
  | 'sql.insert'
  | 'sql.update'
  | 'sql.delete'
  | 'redis.get'
  | 'gemini.generate'
  | 'emb.embed'
  | 'vs.query'
  | 'tasks.enqueue'
  | 'wf.execute'
  | 'docai.process'
  | 'agent.query'

export type StorageClass = 'STANDARD' | 'NEARLINE' | 'COLDLINE' | 'ARCHIVE'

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
  /** On Users: what the user does. Omitted means asking the app a question. */
  action?: ActionId
  fail?: boolean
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
