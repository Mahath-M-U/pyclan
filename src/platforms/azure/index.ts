import { AZURE_REFERENCE } from './reference'
import { withTaskChallenges } from '../../explorer/challengeKit'
import { withSharedDesigns } from '../../explorer/designs'
import type { CopyOverride, EngineDocKey, Platform } from '../../explorer/platform'
import type { DocLink, Kind, RoleId, SimNode } from '../../explorer/types'
import { ACTIONS } from './actions'
import { CATALOG, CATEGORY_ORDER, COMPUTE_KINDS, DOCS, ENTRA, PRINCIPALS, REGIONS, ROLES, STORAGE_CLASSES } from './catalog'
import { AZURE_CHALLENGES } from './challenges'
import { AZURE_DEMOS } from './demos'
import { PATTERNS } from './patterns'
import { AZURE_DETAILS } from './details'
import { AZURE_TIERS } from './tiers'

/**
 * Microsoft Azure. Same engine and component kinds as Google Cloud and AWS;
 * what differs is the access model (Azure RBAC data roles, plus three
 * services with their own: Entra app assignment, Cosmos DB data roles and
 * Fabric workspace roles), numbered availability zones, offline Archive
 * blobs, and how services call each other.
 */

const BLOB_READ = ['Storage Blob Data Reader', 'Storage Blob Data Contributor', 'Storage Blob Data Owner']
const BLOB_WRITE = ['Storage Blob Data Contributor', 'Storage Blob Data Owner']

function requiredRoles(node: SimNode, upload: boolean): RoleId[][] | null {
  switch (node.kind) {
    case 'run':
    case 'functions':
      return node.config.auth === 'public' ? null : [[ENTRA]]
    case 'storage':
      return upload ? [BLOB_WRITE] : [BLOB_READ]
    case 'firestore':
      return [['Cosmos DB Built-in Data Contributor']]
    case 'bigquery':
      return upload ? [['Fabric workspace Contributor']] : [['Fabric workspace Viewer', 'Fabric workspace Contributor']]
    case 'spark':
      return [['Fabric workspace Contributor']]
    case 'pubsub':
      return [['EventGrid Data Sender']]
    case 'tasks':
      return [['Azure Service Bus Data Sender']]
    case 'secret':
      return [['Key Vault Secrets User', 'Key Vault Secrets Officer']]
    case 'gemini':
    case 'embeddings':
      return [['Foundry User', 'Cognitive Services OpenAI User']]
    case 'vectorsearch':
      return [['Search Index Data Reader', 'Search Index Data Contributor']]
    case 'agent':
      return [['Foundry Agent Consumer', 'Foundry User']]
    case 'docai':
      return [['Foundry User', 'Cognitive Services User']]
    default:
      return null
  }
}

/** Log resource names, shaped like Azure Resource Manager resource types. */
const RESOURCE: Record<Kind, string> = {
  client: 'client',
  iam: 'Microsoft.Authorization/roleAssignments',
  lb: 'Microsoft.Network/applicationGateways',
  cdn: 'Microsoft.Cdn/profiles',
  apigw: 'Microsoft.ApiManagement/service',
  run: 'Microsoft.App/containerApps',
  functions: 'Microsoft.Web/sites (functionapp)',
  gke: 'Microsoft.ContainerService/managedClusters',
  gce: 'Microsoft.Compute/virtualMachines',
  storage: 'Microsoft.Storage/storageAccounts',
  files: 'Microsoft.Storage/storageAccounts/fileServices/shares',
  sql: 'Microsoft.DBforPostgreSQL/flexibleServers',
  firestore: 'Microsoft.DocumentDB/databaseAccounts',
  memorystore: 'Microsoft.Cache/redisEnterprise',
  bigquery: 'Fabric warehouse',
  pubsub: 'Microsoft.EventGrid/topics',
  tasks: 'Microsoft.ServiceBus/namespaces',
  workflows: 'Microsoft.Logic/workflows',
  secret: 'Microsoft.KeyVault/vaults',
  gemini: 'Microsoft.CognitiveServices/accounts/deployments',
  embeddings: 'Microsoft.CognitiveServices/accounts/deployments',
  vectorsearch: 'Microsoft.Search/searchServices',
  agent: 'Microsoft.CognitiveServices/accounts/projects (agents)',
  docai: 'Microsoft.CognitiveServices/accounts (FormRecognizer)',
  dns: 'Microsoft.Network/dnsZones',
  waf: 'Microsoft.Network/frontdoorWebApplicationFirewallPolicies',
  scheduler: 'Microsoft.App/jobs',
  spark: 'Fabric Spark job',
  bi: 'Power BI report',
}

const IAM_DOC: Partial<Record<Kind, DocLink>> = {
  run: DOCS.entraAssignment,
  functions: DOCS.entraAssignment,
  storage: DOCS.blobRoles,
  files: DOCS.filesRoles,
  firestore: DOCS.cosmosRbac,
  bigquery: DOCS.fabricRoles,
  spark: DOCS.fabricWorkspaces,
  secret: DOCS.keyVaultRbac,
  gemini: DOCS.foundryRbac,
  embeddings: DOCS.foundryRbac,
  vectorsearch: DOCS.aiSearchRbac,
  agent: DOCS.foundryRbac,
  docai: DOCS.aiServicesAuth,
}

const ENGINE_DOCS: Record<EngineDocKey, DocLink> = {
  iamOverview: DOCS.rbac,
  regionsZones: DOCS.zones,
  gkeRegional: DOCS.aksZones,
  sqlHa: DOCS.postgresHa,
  redisTiers: DOCS.redisReliability,
  runZonal: DOCS.containerAppsScale,
  storageLocations: DOCS.blobTiers,
  storageClasses: DOCS.blobTiers,
  storageRoles: DOCS.blobRoles,
  storagePricing: DOCS.blobPricing,
  storageNotifications: DOCS.blobEvents,
  genai: DOCS.foundryModels,
  functionCalling: DOCS.functionCalling,
  agents: DOCS.agentService,
  lb: DOCS.appGateway,
  cdn: DOCS.frontDoor,
  apigw: DOCS.apim,
  runMin: DOCS.containerAppsColdStart,
  workflows: DOCS.logicApps,
  secret: DOCS.keyVaultRbac,
  docai: DOCS.docIntel,
  embeddings: DOCS.embeddings,
  vectorSearch: DOCS.aiSearchVectors,
  firestoreLocations: DOCS.cosmosRbac,
  bigqueryIntro: DOCS.fabricRoles,
  pubsub: DOCS.eventGrid,
  pubsubRetry: DOCS.eventGridRetry,
  tasks: DOCS.serviceBus,
  saPermissions: DOCS.userDelegationSas,
}

const EG_RETRY: CopyOverride = {
  title: 'Retry {i}: Event Grid redelivers the event',
  why: 'The handler did not return a success code, so Event Grid retries with exponential backoff. Microsoft lists the schedule as 10 seconds, 30 seconds, 1 minute, 5 minutes, 10 minutes, 30 minutes, 1 hour, 3 hours, 6 hours, then every 12 hours up to 24 hours.',
  doc: DOCS.eventGridRetry,
  simplified: 'Only the first three retries are shown. Delivery stops after 30 attempts or 24 hours by default; set up dead-lettering to keep events that never succeed.',
}

/** Steps that behave or are worded differently on Azure. {zone} and {i} are filled in by the engine. */
const COPY: Record<string, CopyOverride> = {
  'op.sign': {
    title: 'The app signs a user delegation SAS with its managed identity',
    why: 'The app asks Blob Storage for a user delegation key as its managed identity, then signs the SAS URL with it. Anyone holding the URL gets the intersection of the app’s data access and the SAS’s permissions until it expires; the key lasts at most 7 days.',
    doc: DOCS.userDelegationSas,
  },
  dns: { doc: DOCS.dnsAlias },
  'waf.block': { doc: DOCS.wafModes },
  'waf.count': {
    title: 'A rule matched, and the policy only detects',
    why: 'The search field contains a piece of SQL. In detection mode the match is written to the log and the request goes on, so the attack reaches your app. Use it to test the rules, and then switch to prevention.',
    doc: DOCS.wafModes,
  },
  'scheduler.start': {
    title: 'It is 02:00 UTC: the job starts its container',
    why: 'The cron expression “0 2 * * *” is always read in UTC. A container with your code starts, does its work and ends. It calls other services with its managed identity, and no person has to be signed in.',
    doc: DOCS.jobs,
  },
  'scheduler.fail': {
    why: 'No person saw an error. The retry limit of the job says how often the container starts again. After that, the next attempt is tomorrow. Set an alarm for the run that is missing.',
    doc: DOCS.jobs,
  },
  'spark.submit': { why: 'Fabric accepts the job and answers with an address where its state can be read. Running it needs the workspace role Contributor. The caller does not wait.', doc: DOCS.fabricWorkspaces },
  'spark.start': { why: 'The job asks the Fabric capacity for machines. A starter pool is often ready in 5 to 10 seconds, and a custom pool takes longer.', doc: DOCS.fabricSparkCompute },
  'bi.copy': { title: 'Draws the charts from the imported model', why: 'The model keeps the rows in memory since the last refresh. That is fast and asks the source nothing, but the numbers are only as new as that refresh.', doc: DOCS.powerBiModes },
  'bi.live': { why: 'With DirectQuery, the report asks the source each time somebody opens it. The numbers are current, and every reader causes queries.', doc: DOCS.powerBiModes, simplified: 'One query stands for all the charts on the page. It runs with stored credentials, shown here as the app’s identity.' },
  'fail.generic': {
    title: '503 Service Unavailable: the service returned an error',
  },
  'fail.model': {
    title: '429 Too Many Requests: rate limit reached',
    why: 'You switched on failure for this component. A model deployment refuses requests above its tokens-per-minute or requests-per-minute limit. Callers should retry after the time the response suggests, or queue requests on Service Bus.',
  },
  'outage.files.regional': {
    title: 'File share still available',
    why: 'With zone-redundant storage (ZRS), the share is copied to three or more zones as each write happens. Microsoft says you do not need to mount the share again when a zone fails.',
    doc: DOCS.filesRedundancy,
  },
  'outage.files.zonal': {
    title: 'File share unavailable: locally redundant',
    why: 'With locally redundant storage (LRS), every copy is in one data centre, here in {zone}. Nothing can read the share until it recovers. ZRS keeps copies in other zones.',
    doc: DOCS.filesRedundancy,
  },
  files: {
    title: 'Reads a file from the mounted share',
    why: 'The app opens the file by its path, as if it were on a local disk. The share is mounted by the platform, so the app itself needs no role: Container Apps signs in with the storage account key saved in its environment, or with the environment’s managed identity (in preview for SMB).',
    doc: DOCS.filesMounts,
    simplified: 'A virtual machine or a person can sign in to an SMB share with an Azure role instead. NFS shares are protected by network rules only.',
  },
  'outage.gce': {
    title: 'VM unavailable: its zone is down',
    why: 'This VM runs only in {zone}. A single VM has no copy in another zone, so it is down until the zone recovers. A Virtual Machine Scale Set spread across zones avoids this.',
  },
  'outage.gke.regional': {
    title: 'Cluster keeps serving from the other zones',
    why: 'Microsoft replicates the AKS control plane across zones in regions that have them, and these node pools span zones, so pods keep running in the healthy zones.',
    simplified: 'Pods that were on nodes in the failed zone are rescheduled; the simulator skips that.',
  },
  'outage.gke.zonal': {
    title: 'No healthy nodes: the node pool is pinned to the failed zone',
    why: 'The AKS control plane keeps running, but every node here is in {zone}, so there is nowhere for pods to run. Spread node pools across zones.',
  },
  'outage.sql.ha': {
    title: 'Failover to the standby in another zone',
    why: 'With zone-redundant high availability, the standby in another zone takes over. Microsoft documents failover in 60–120 seconds with no data loss, and open connections drop.',
    realMs: 90_000,
    realLabel: '60–120 s (documented)',
  },
  'outage.sql.single': {
    title: 'Database unavailable: no standby',
    why: 'Without high availability the server lives only in {zone}, so there is nothing to fail over to. Zone-redundant high availability keeps a standby in another zone.',
  },
  'outage.cache.replica': {
    title: 'Failover to the node in another zone',
    why: 'With high availability on, Azure Managed Redis keeps data on at least two nodes. Microsoft says a zone failure typically causes 10 to 15 seconds of downtime.',
    simplified: '',
    realMs: 12_000,
    realLabel: '10–15 s (documented, typical)',
  },
  'outage.cache.single': {
    title: 'Cache unavailable: high availability is off',
    why: 'Without high availability the cache runs on a single node, with no replica to take over, so it is down while its zone is down.',
  },
  'outage.run': {
    title: 'Replicas keep running in the healthy zones',
    why: 'A zone-redundant Container Apps environment spreads replicas across zones, so the app keeps serving when one zone fails.',
    doc: DOCS.containerAppsScale,
    simplified: 'Assumes the environment is zone-redundant and the app has more than one replica. Functions on the Flex Consumption plan can also be zone-redundant.',
  },
  'outage.storage': {
    title: 'Blobs still available',
    why: 'This account uses zone-redundant storage (ZRS), which keeps copies in three zones, so one zone failing does not lose access. Locally redundant storage (LRS) keeps every copy in one datacenter.',
    simplified: 'The simulator assumes ZRS; the redundancy option is not shown.',
  },
  lb: {
    title: 'Application Gateway picks a healthy backend',
    why: 'Application Gateway receives the request in its region and forwards it to a backend that passes health probes. The v2 SKU is zone-redundant by default.',
    doc: DOCS.appGatewayZones,
    simplified: 'Web Application Firewall rules and sign-in in front of the backend are not modelled.',
  },
  'cdn.miss': {
    why: 'Nothing is cached at the edge for this request yet, so Azure Front Door fetches it from the origin and may cache the response. With Private Link, a private storage account can be its origin.',
  },
  apigw: {
    title: 'API Management matches the operation and calls the backend',
    why: 'The gateway matches the API and operation, applies its policies such as rate limits, and forwards the call. It can authenticate to the backend with its own managed identity.',
    simplified: 'Subscription keys, validate-jwt policies and products are not modelled.',
  },
  'coldStart.run': {
    title: 'Cold start: starting a replica',
    why: 'Minimum replicas is 0, the default, so no replica was running. Container Apps starts one before handling the request. Setting minimum replicas to 1 removes this wait; an idle replica is billed at a lower idle rate.',
    doc: DOCS.containerAppsColdStart,
    simplified: 'Real cold starts depend on image size and startup code.',
  },
  'coldStart.functions': {
    title: 'Cold start: allocating an instance',
    why: 'No instance was ready, so the Flex Consumption plan allocates one and loads your app before handling the request. Always-ready instances keep some running and are billed as a baseline.',
    doc: DOCS.functionsFlex,
    simplified: 'Real cold starts depend on the language, package size and startup code.',
  },
  'warm.run': {
    why: 'At least one replica is running, so it handles the request straight away.',
  },
  'warm.functions': {
    why: 'An always-ready instance was running, so the function handles the request straight away.',
  },
  'cache.hit': {
    title: 'Cache hit: answer found in Azure Managed Redis',
    why: 'The same question was answered recently, so the stored answer is returned and the rest of the pipeline is skipped. Who can reach the cache is decided by its network settings and its own authentication, not by the roles here.',
  },
  restore: {
    title: 'Rehydrates the blob from {cls} first',
    simplified: 'The simulator rehydrates and reads in one go. In reality a read of an archived blob is refused; the app changes its tier (or copies it to an online tier), waits, then reads.',
  },
  'storage.upload': {
    why: 'Writing a blob needs Storage Blob Data Contributor. The blob is stored in the {cls} tier.',
  },
  sql: {
    simplified: 'Azure roles only manage the server. Connecting is a PostgreSQL login, with a password or a Microsoft Entra token mapped to a database role; what it may read is set by database grants.',
  },
  bigquery: {
    title: 'Runs a T-SQL query on the warehouse',
    why: 'The Fabric warehouse runs the query and returns 12 rows of sales by region. Fabric bills by the capacity the workspace runs on, not per query.',
    simplified: 'Fabric capacity and its usage are not modelled; the cost shown is illustrative.',
  },
  pubsub: {
    title: 'Publishes an event to the topic',
    why: 'The publisher does not wait for handlers. Event Grid accepts the event and pushes it to each event subscription in the background.',
  },
  tasks: {
    title: 'Sends a message to the queue',
    why: 'The caller returns at once. A consumer (here a function with a Service Bus trigger) receives the message under a lock; if it fails, the message is delivered again.',
  },
  'agent.start': {
    title: 'Agent starts in Foundry Agent Service ({n} tools available)',
    why: 'Foundry Agent Service runs the agent with the project’s managed identity. Each connected service is offered to the model as a tool or a connected agent.',
  },
  'event.topic': {
    title: 'Blob Storage raises a BlobCreated event',
    why: 'Blob Storage publishes a Microsoft.Storage.BlobCreated event through Event Grid when a blob is created. The simulator treats the topic as the storage account’s system topic.',
    doc: DOCS.blobEvents,
  },
  'event.trigger': {
    title: 'Event subscription delivers the new-blob event',
    why: 'An Event Grid event subscription on the storage account delivers BlobCreated to the handler.',
    doc: DOCS.blobEvents,
  },
  'retry.pubsub.immediate': EG_RETRY,
  'retry.pubsub.backoff': EG_RETRY,
  'retry.tasks': {
    title: 'Retry {i}: the lock expires and the message is delivered again',
    why: 'The consumer did not complete the message, so when its lock expires (1 minute by default) Service Bus makes it available again and it is received again.',
    doc: DOCS.serviceBusLocks,
    simplified: 'Only three retries are shown. After the maximum delivery count, Service Bus moves the message to the dead-letter queue.',
  },
}

function standingNote(n: SimNode): string | null | undefined {
  switch (n.kind) {
    case 'functions':
      return n.config.minInstances === 1 ? 'Always-ready instances are billed as a baseline, even with no traffic.' : null
    case 'run':
      return n.config.minInstances === 1 ? 'A minimum replica is billed at the idle rate while it waits.' : null
    case 'sql':
      return n.config.ha ? 'Billed while running; the zone-redundant standby is billed as a second server.' : 'Billed while running, with or without queries.'
    case 'files':
      return 'The share is billed for the size you set, full or empty.'
    case 'memorystore':
      return 'The cache is billed per hour while it exists.'
    case 'vectorsearch':
      return 'Search units are billed per hour while the service exists, even when idle.'
    case 'lb':
      return 'Application Gateway is billed per hour while it exists, plus capacity units.'
    case 'gke':
      return 'Nodes are billed as virtual machines; the Standard tier also bills the cluster per hour.'
    case 'gce':
      return 'The VM is billed while it runs.'
    case 'bigquery':
      return 'The Fabric capacity is billed while it runs, whether or not queries run.'
    default:
      return undefined
  }
}

const base: Omit<Platform, 'challenges'> = withSharedDesigns({
  id: 'azure',
  name: 'Azure',
  route: 'azure',
  title: 'Design and run Azure systems',
  lede: 'Azure is Microsoft’s platform of services for running apps, storing data and building AI. This explorer explains each service in plain words: what it does, when to choose it and how it is billed. Then you connect services in a simulator, assign roles, send a request and see every step, delay and cost.',
  disclaimer:
    'A teaching simulation, not Azure itself. It follows Microsoft Learn and links every step to its source, but times and costs are illustrative and some behaviour is simplified (each simplification is labelled). Microsoft, Azure and their service names are trademarks of the Microsoft group of companies; pyclan is not affiliated with or endorsed by Microsoft.',
  catalog: CATALOG,
  details: AZURE_DETAILS,
  tiers: AZURE_TIERS,
  categoryOrder: CATEGORY_ORDER,
  reference: AZURE_REFERENCE,
  regions: REGIONS,
  zoneId: (region, i) => `${region}-${i + 1}`,
  regionOfZone: (zone) => zone.slice(0, zone.lastIndexOf('-')),
  principals: PRINCIPALS,
  appIdentity: 'the app managed identity',
  serviceAgentLabel: 'an Azure service',
  roles: ROLES,
  requiredRoles,
  permission: Object.fromEntries(ROLES.map((r) => [r.id, r.id])),
  resource: RESOURCE,
  iamDoc: IAM_DOC,
  docs: ENGINE_DOCS,
  storageClasses: STORAGE_CLASSES,
  defaultStorageClass: 'HOT',
  modelLabels: { flash: 'small', pro: 'large', flashShort: 'Small', proShort: 'Large' },
  deniedWhy: (who, titles, _ids, hasIam) =>
    hasIam
      ? `${who} has no ${titles.join(' or ')} assignment, so the request is refused. Assign the narrowest role that works on the access control component; Owner and Contributor are management roles and do not grant data access.`
      : `There is no access control component on the canvas, so nothing is assigned. Add it and give ${who} ${titles.join(' or ')}.`,
  deniedLog: (perm, who) => `403 Forbidden: ${who} has no role assignment that allows this operation (needs ${perm})`,
  computeKinds: COMPUTE_KINDS,
  coldStartKinds: ['run', 'functions'],
  terms: { app: 'the app managed identity', signedUrl: 'user delegation SAS', access: 'Azure access' },
  serviceCallerKinds: ['cdn'],
  asyncCaller: 'service-agent',
  retryDelays: (n) => (n.kind === 'tasks' ? [60_000, 60_000, 60_000] : [10_000, 30_000, 60_000]),
  spanNames: {
    'storage.put': 'Blob.PutBlob',
    'storage.get': 'Blob.GetBlob',
    'model.plan': 'chat.completions (plan)',
    model: 'chat.completions',
    embeddings: 'embeddings.create',
    'vector.upsert': 'Search.IndexDocuments',
    'vector.query': 'Search.VectorQuery',
    bigquery: 'Fabric warehouse query',
    pubsub: 'EventGrid.Publish',
    tasks: 'ServiceBus.Send',
    secret: 'KeyVault.GetSecret',
    files: 'Azure Files read (SMB)',
    firestore: 'Cosmos.QueryItems',
    agent: 'Foundry.Agents.Run',
    dns: 'DNS lookup',
    waf: 'WAF policy',
    scheduler: 'Job execution',
    spark: 'Fabric.RunSparkJob',
    bi: 'Open report',
    'bigquery.load': 'Fabric warehouse load',
  },
  standingNote,
  ui: {
    options: {
      onMatch: [
        ['block', 'Prevention: block with 403'],
        ['count', 'Detection: only write it to the log'],
      ],
      board: [
        ['miss', 'DirectQuery: ask the source each time'],
        ['hit', 'Import: the copy from the last refresh'],
      ],
      auth: [
        ['iam', 'Require sign-in, assigned users only'],
        ['public', 'No sign-in required'],
      ],
      minInstances: [
        ['0', '0: may cold start'],
        ['1', '1: one kept ready, billed while idle'],
      ],
      ha: [
        ['off', 'Off: one server'],
        ['on', 'Zone-redundant: standby in another zone'],
      ],
      fileZones: [
        ['on', 'ZRS: copies in three or more zones'],
        ['off', 'LRS: copies in one data centre'],
      ],
      tier: [
        ['basic', 'Off: one node'],
        ['standard', 'On: nodes in two zones'],
      ],
      clusterType: [
        ['zonal', 'Pinned to one zone'],
        ['regional', 'Spanning zones'],
      ],
    },
    labels: { auth: 'Built-in authentication', minInstances: 'Minimum replicas / always ready', ha: 'High availability', fileZones: 'Redundancy', tier: 'High availability', clusterType: 'Node pools' },
    hidden: { storage: ['locationType'], pubsub: ['retry'] },
    logsNote: 'Simulated entries, shaped like Azure Monitor logs and the activity log. Times are from the start of the request.',
    traceNote: 'A waterfall like Application Insights: each bar is one call, placed by when it started and sized by how long it took. Background work is striped.',
    pricing: { label: 'Azure pricing pages', url: DOCS.blobPricing.url },
    iamNote: 'Each grant gives one role to one principal. Most are Azure roles; Entra app assignment, Cosmos DB data roles and Fabric workspace roles are separate systems and say so. Study users are fictional.',
    grantWord: 'Role',
    storageLede:
      'Hot, Cool and Cold blobs read in milliseconds. Archive blobs are offline: they must be rehydrated to an online tier first, which Microsoft says can take up to 15 hours at standard priority. Cool, Cold and Archive have minimum storage periods of 30, 90 and 180 days.',
    storagePriceNote:
      'Relative costs are given in order only, because Microsoft’s price list could not be checked for this page. Reading from Cool, Cold and Archive adds a retrieval charge. Prices change over time.',
  },
  demos: AZURE_DEMOS,
  actions: ACTIONS,
  patterns: PATTERNS,
  copy: COPY,
})

export const AZURE: Platform = { ...base, challenges: withTaskChallenges(base, AZURE_CHALLENGES) }
