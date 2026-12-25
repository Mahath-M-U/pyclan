import { GCP_REFERENCE } from './reference'
import type { Platform } from '../../explorer/platform'
import { withTaskChallenges } from '../../explorer/challengeKit'
import { withSharedDesigns } from '../../explorer/designs'
import type { DocLink, Kind, RoleId, SimNode } from '../../explorer/types'
import { ACTIONS } from './actions'
import { CATALOG, CATEGORY_ORDER, COMPUTE_KINDS, DOCS, PRINCIPALS, REGIONS, ROLES, STORAGE_CLASSES } from './catalog'
import { GCP_CHALLENGES } from './challenges'
import { GCP_DEMOS } from './demos'
import { PATTERNS } from './patterns'
import { GCP_DETAILS } from './details'
import { GCP_TIERS } from './tiers'

/** Google Cloud: the platform the explorer was first built for. */

const PERMISSION: Record<RoleId, string> = {
  'roles/run.invoker': 'run.routes.invoke',
  'roles/storage.objectViewer': 'storage.objects.get',
  'roles/storage.objectAdmin': 'storage.objects.create',
  'roles/cloudsql.client': 'cloudsql.instances.connect',
  'roles/datastore.user': 'datastore.entities.get',
  'roles/bigquery.jobUser': 'bigquery.jobs.create',
  'roles/bigquery.dataViewer': 'bigquery.tables.getData',
  'roles/pubsub.publisher': 'pubsub.topics.publish',
  'roles/cloudtasks.enqueuer': 'cloudtasks.tasks.create',
  'roles/workflows.invoker': 'workflows.executions.create',
  'roles/secretmanager.secretAccessor': 'secretmanager.versions.access',
  'roles/aiplatform.user': 'aiplatform.endpoints.predict',
  'roles/bigquery.dataEditor': 'bigquery.tables.updateData',
  'roles/dataproc.serverlessEditor': 'dataproc.batches.create',
}

const IAM_DOC: Partial<Record<Kind, DocLink>> = {
  run: DOCS.runAccess,
  functions: DOCS.runAccess,
  storage: DOCS.storageRoles,
  bigquery: DOCS.bigqueryAccess,
  secret: DOCS.secretAccess,
  gemini: DOCS.aiAccess,
  embeddings: DOCS.aiAccess,
  vectorsearch: DOCS.aiAccess,
  agent: DOCS.aiAccess,
  spark: DOCS.sparkIam,
}

function requiredRoles(node: SimNode, upload: boolean): RoleId[][] | null {
  switch (node.kind) {
    case 'run':
    case 'functions':
      return node.config.auth === 'public' ? null : [['roles/run.invoker']]
    case 'storage':
      return upload
        ? [['roles/storage.objectCreator', 'roles/storage.objectAdmin', 'roles/storage.admin']]
        : [['roles/storage.objectViewer', 'roles/storage.objectAdmin', 'roles/storage.admin']]
    case 'sql':
      return [['roles/cloudsql.client']]
    case 'firestore':
      return [['roles/datastore.user']]
    case 'bigquery':
      return [['roles/bigquery.jobUser'], upload ? ['roles/bigquery.dataEditor'] : ['roles/bigquery.dataViewer', 'roles/bigquery.dataEditor']]
    case 'spark':
      return [['roles/dataproc.serverlessEditor']]
    case 'pubsub':
      return [['roles/pubsub.publisher']]
    case 'tasks':
      return [['roles/cloudtasks.enqueuer']]
    case 'workflows':
      return [['roles/workflows.invoker']]
    case 'secret':
      return [['roles/secretmanager.secretAccessor']]
    case 'gemini':
    case 'embeddings':
    case 'vectorsearch':
    case 'agent':
      return [['roles/aiplatform.user']]
    case 'docai':
      return [['roles/documentai.apiUser']]
    default:
      return null
  }
}

const RESOURCE: Record<Kind, string> = {
  client: 'client',
  iam: 'iam',
  lb: 'http_load_balancer',
  cdn: 'http_load_balancer',
  apigw: 'apigateway.googleapis.com/Gateway',
  run: 'cloud_run_revision',
  functions: 'cloud_run_revision',
  gke: 'k8s_container',
  gce: 'gce_instance',
  storage: 'gcs_bucket',
  files: 'filestore_instance',
  sql: 'cloudsql_database',
  firestore: 'firestore_instance',
  memorystore: 'redis_instance',
  bigquery: 'bigquery_resource',
  pubsub: 'pubsub_topic',
  tasks: 'cloud_tasks_queue',
  workflows: 'workflows.googleapis.com/Workflow',
  secret: 'secretmanager.googleapis.com/Secret',
  gemini: 'aiplatform.googleapis.com/PublisherModel',
  embeddings: 'aiplatform.googleapis.com/PublisherModel',
  vectorsearch: 'aiplatform.googleapis.com/IndexEndpoint',
  agent: 'aiplatform.googleapis.com/ReasoningEngine',
  docai: 'documentai.googleapis.com/Processor',
  dns: 'dns_managed_zone',
  waf: 'http_load_balancer (Cloud Armor)',
  scheduler: 'cloud_scheduler_job',
  spark: 'cloud_dataproc_batch',
  bi: 'Data Studio report',
}

const base: Omit<Platform, 'challenges'> = withSharedDesigns({
  id: 'gcp',
  name: 'Google Cloud',
  route: 'gcp',
  title: 'Design and run cloud systems',
  lede: 'Google Cloud is Google’s platform of services for running apps, storing data and building AI. This explorer explains each service in plain words: what it does, when to choose it and how it is billed. Then you connect services in a simulator, grant access, send a request and see every step, delay and cost.',
  disclaimer:
    'A teaching simulation, not Google Cloud itself. It follows Google’s documentation and links every step to its source, but times and costs are illustrative and some behaviour is simplified (each simplification is labelled).',
  catalog: CATALOG,
  details: GCP_DETAILS,
  tiers: GCP_TIERS,
  categoryOrder: CATEGORY_ORDER,
  reference: GCP_REFERENCE,
  regions: REGIONS,
  zoneId: (region, i) => `${region}-${'abc'[i]}`,
  regionOfZone: (zone) => zone.slice(0, zone.lastIndexOf('-')),
  principals: PRINCIPALS,
  appIdentity: 'the app service account',
  serviceAgentLabel: 'the Cloud Storage service agent',
  roles: ROLES,
  requiredRoles,
  permission: PERMISSION,
  resource: RESOURCE,
  iamDoc: IAM_DOC,
  docs: DOCS,
  storageClasses: STORAGE_CLASSES,
  defaultStorageClass: 'STANDARD',
  modelLabels: { flash: 'Flash', pro: 'Pro', flashShort: 'Flash', proShort: 'Pro' },
  deniedWhy: (who, titles, ids, hasIam) =>
    hasIam
      ? `IAM found no binding that gives ${who} ${ids.map((r) => r.replace('roles/', '')).join(' and ')} (${ids.join(', ')}). Grant it on the IAM component to allow this call. Least privilege means granting only this role, not Owner or Editor.`
      : `There is no IAM component on the canvas, so nobody has been granted anything. Add IAM and grant ${who} ${titles.join(' and ')}.`,
  deniedLog: (perm, who) => `PERMISSION_DENIED: Permission '${perm}' denied for ${who}`,
  computeKinds: COMPUTE_KINDS,
  coldStartKinds: ['run', 'functions'],
  terms: { app: 'the app service account', signedUrl: 'signed URL', access: 'Google Cloud access' },
  spanNames: {
    'storage.put': 'storage.objects.insert',
    'storage.get': 'storage.objects.get',
    'model.plan': 'generateContent (plan)',
    model: 'generateContent',
    embeddings: 'embedContent',
    'vector.upsert': 'upsertDatapoints',
    'vector.query': 'findNeighbors',
    bigquery: 'jobs.query',
    pubsub: 'topics.publish',
    tasks: 'tasks.create',
    secret: 'versions.access',
    files: 'Filestore read (NFS)',
    firestore: 'documents.get',
    agent: 'agent.query',
    dns: 'DNS lookup',
    waf: 'Security policy',
    scheduler: 'Scheduled run',
    spark: 'batches.create',
    bi: 'Open report',
    'bigquery.load': 'jobs.insert (load)',
  },
  ui: {
    options: {
      fileZones: [
        ['on', 'Regional: kept in several zones'],
        ['off', 'Zonal: one zone, costs less'],
      ],
      onMatch: [
        ['block', 'Block with 403'],
        ['count', 'Preview: only write it to the log'],
      ],
      board: [
        ['miss', 'Live: a query for each chart'],
        ['hit', 'Reused: the answer from the last refresh'],
      ],
    },
    labels: { fileZones: 'Service tier' },
    hidden: {},
    logsNote: 'Simulated entries, shaped like Cloud Logging. Times are from the start of the request.',
    traceNote: 'A waterfall like Cloud Trace: each bar is one call, placed by when it started and sized by how long it took. Background work is striped.',
    pricing: { label: 'Google Cloud pricing pages', url: DOCS.storagePricing.url },
    iamNote: 'Each grant gives one principal one role on this project. Study users are fictional.',
    grantWord: 'Role',
    storageLede:
      'All four classes return data in milliseconds. They differ in how much storage and reading cost, and in how long you pay for each object at minimum.',
    storagePriceNote: 'Relative costs are rounded from us-central1 list prices (December 2026); retrieval fees rise in the same order. Prices change over time.',
  },
  demos: GCP_DEMOS,
  actions: ACTIONS,
  patterns: PATTERNS,
  copy: {
    'waf.count': {
      title: 'A rule matched, but it is in preview',
      why: 'The search field contains a piece of SQL. In preview, the match is written to the log and the request goes on, so the attack reaches your app. Use it to test new rules, and then enforce them.',
    },
    'scheduler.start': {
      why: 'The schedule “0 2 * * *” means 02:00 every day, in the time zone you set. Cloud Scheduler calls the target with a token for the service account you named, and no person has to be signed in.',
      doc: DOCS.schedulerAuth,
    },
    'scheduler.fail': {
      why: 'No person saw an error. Cloud Scheduler does not try again by default: the next attempt is tomorrow. Set up to 5 retries, and an alarm for the run that is missing.',
      doc: DOCS.schedulerRetry,
    },
    'bi.copy': { title: 'Draws the charts from answers it has kept', why: 'Data Studio reuses answers until the data freshness time is over, 12 hours by default for BigQuery. That is fast and causes no query, but the numbers can be that old.', doc: DOCS.dataFreshness },
    'bi.live': { doc: DOCS.dataCredentials, simplified: 'One query stands for all the charts on the page. It runs with the owner’s credentials, shown here as the app’s identity.' },
  },
})

export const GCP: Platform = { ...base, challenges: withTaskChallenges(base, GCP_CHALLENGES) }
