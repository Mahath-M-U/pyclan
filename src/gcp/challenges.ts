import { ACTIONS, minimalRoles } from './actions'
import { CATALOG, DOCS } from './catalog'
import type { Continent, RunResult } from './engine'
import { clonePattern, grant, makeNode } from './patterns'
import { taskGraph } from './scenarios'
import type { DocLink, Graph, Kind, PrincipalId, RoleId } from './types'

/**
 * Guided challenges. Each one loads a starter canvas, runs the simulation
 * in one or more set ways when the learner presses Check, and evaluates a
 * checklist against the canvas and the run results.
 */

export interface ChallengeRun {
  key: string
  label: string
  runAs: PrincipalId
  userContinent: Continent
  zoneOutage: string | null
  /** Start from the Users node (default) or from a Cloud Storage upload. */
  start?: 'client' | 'storage'
}

export interface CheckContext {
  graph: Graph
  runs: Record<string, RunResult>
}

export interface ChallengeCheck {
  label: string
  hint: string
  test: (c: CheckContext) => boolean
}

export interface Challenge {
  id: string
  track: 'Agentic AI' | 'Core cloud'
  /** A component name for single-component tasks, or a design group. */
  group?: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  starter: () => Graph
  runs: ChallengeRun[]
  checks: ChallengeCheck[]
  learn: DocLink[]
}

// ---------------------------------------------------------------- helpers

const has = (g: Graph, kind: Kind) => g.nodes.some((n) => n.kind === kind)
const visitedKind = (c: CheckContext, run: string, kind: Kind) =>
  c.runs[run].visited.some((id) => c.graph.nodes.find((n) => n.id === id)?.kind === kind)
const bindings = (g: Graph) => g.nodes.filter((n) => n.kind === 'iam').flatMap((n) => n.config.bindings ?? [])
const granted = (g: Graph, p: PrincipalId, r: RoleId) => bindings(g).some((b) => b.principal === p && b.role === r)
const usersWith = (g: Graph, r: RoleId) =>
  bindings(g).filter((b) => b.role === r && b.principal.startsWith('user:')).map((b) => b.principal)
const ok = (c: CheckContext, run: string) => c.runs[run].responseOk && c.runs[run].outcome === 'success'

const asha = (key = 'asha', extra: Partial<ChallengeRun> = {}): ChallengeRun => ({
  key,
  label: 'Asha asks a question',
  runAs: 'user:asha',
  userContinent: 'Americas',
  zoneOutage: null,
  ...extra,
})

function chatStarter(): Graph {
  return {
    nodes: [
      makeNode('users', 'client', 40, 200),
      makeNode('chat', 'run', 260, 200, { minInstances: 1 }),
      makeNode('iam', 'iam', 260, 400, { bindings: grant('user:asha', 'roles/run.invoker') }),
    ],
    edges: [{ id: 'users->chat', from: 'users', to: 'chat' }],
  }
}

function ungroundedChat(): Graph {
  const g = chatStarter()
  g.nodes.push(makeNode('model', 'gemini', 520, 200))
  g.edges.push({ id: 'chat->model', from: 'chat', to: 'model' })
  g.nodes.find((n) => n.kind === 'iam')!.config.bindings!.push(...grant('sa:app', 'roles/aiplatform.user'))
  return g
}

// ---------------------------------------------------------------- challenges

const DESIGN_CHALLENGES: Challenge[] = [
  {
    id: 'first-chatbot',
    track: 'Agentic AI',
    level: 'Beginner',
    title: 'Your first chatbot',
    brief:
      'Asha can reach the chat service, but it has no model behind it. Connect a Gemini model to the Cloud Run service and give the app the access it needs to call it.',
    starter: chatStarter,
    runs: [asha()],
    checks: [
      { label: 'A Gemini model is on the canvas', hint: 'Drag Gemini model from the Agentic AI group.', test: (c) => has(c.graph, 'gemini') },
      { label: 'The chat service calls the model', hint: 'Connect Cloud Run to the Gemini model.', test: (c) => visitedKind(c, 'asha', 'gemini') },
      { label: 'The app service account may call models', hint: 'On IAM, grant the app service account the Agent Platform User role.', test: (c) => granted(c.graph, 'sa:app', 'roles/aiplatform.user') },
      { label: 'Asha gets an answer', hint: 'Run it and read the denied or failed step.', test: (c) => ok(c, 'asha') && !!c.runs.asha.answer },
    ],
    learn: [DOCS.genai, DOCS.aiAccess],
  },
  {
    id: 'ground-with-rag',
    track: 'Agentic AI',
    level: 'Beginner',
    title: 'Ground the answers (RAG)',
    brief:
      'The chatbot answers from the model’s training data only, so it can make things up about your return policy. Add retrieval so the answer comes from your documents, with citations.',
    starter: ungroundedChat,
    runs: [asha()],
    checks: [
      { label: 'The question is embedded', hint: 'Connect Text embeddings to the chat service.', test: (c) => visitedKind(c, 'asha', 'embeddings') },
      { label: 'Vector Search finds passages', hint: 'Connect Vector Search to the chat service too. It runs after embeddings.', test: (c) => c.runs.asha.facts.retrieved > 0 },
      { label: 'The answer is grounded in your data', hint: 'The model must run after retrieval in the same request.', test: (c) => c.runs.asha.facts.grounded },
      { label: 'Asha gets an answer', hint: 'Check IAM: the app service account needs Agent Platform User.', test: (c) => ok(c, 'asha') },
    ],
    learn: [DOCS.embeddings, DOCS.vectorSearch],
  },
  {
    id: 'cache-answers',
    track: 'Agentic AI',
    level: 'Beginner',
    title: 'Answer repeat questions from a cache',
    brief:
      'Many users ask the same question, and every one waits for the model. Put a Redis cache in front so a repeated question is answered in milliseconds. Set it to a cache hit to test the repeat.',
    starter: () => clonePattern('rag-chatbot'),
    runs: [asha()],
    checks: [
      { label: 'Memorystore for Redis is connected to the chat service', hint: 'Connect it from Cloud Run; caches are checked first.', test: (c) => visitedKind(c, 'asha', 'memorystore') },
      { label: 'The repeat question is a cache hit', hint: 'Select the Redis node and set Cache to hit.', test: (c) => c.runs.asha.facts.cacheHit },
      { label: 'Asha gets the answer in under half a second', hint: 'A hit skips the model; check minimum instances too.', test: (c) => ok(c, 'asha') && c.runs.asha.responseMs < 500 },
    ],
    learn: [DOCS.redisTiers],
  },
  {
    id: 'secret-key',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Keep the API key out of the code',
    brief:
      'Your agent calls a partner API with a key. Store the key in Secret Manager, have the app read it at run time, and make sure only the app (no person) can read it.',
    starter: () => clonePattern('agent-tools'),
    runs: [asha()],
    checks: [
      { label: 'The app reads the key from Secret Manager', hint: 'Connect Secret Manager to the Cloud Run service.', test: (c) => c.runs.asha.facts.usedSecret },
      { label: 'The app service account has Secret Accessor', hint: 'Grant it on the IAM component.', test: (c) => granted(c.graph, 'sa:app', 'roles/secretmanager.secretAccessor') },
      { label: 'No person can read the secret', hint: 'Revoke Secret Accessor from Asha, Ben and Chen.', test: (c) => usersWith(c.graph, 'roles/secretmanager.secretAccessor').length === 0 },
      { label: 'Asha still gets an answer', hint: 'Run it and read any denied step.', test: (c) => ok(c, 'asha') },
    ],
    learn: [DOCS.secret, DOCS.secretAccess],
  },
  {
    id: 'agent-bigquery',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Give an agent a data tool',
    brief:
      'Sales want to ask questions about last quarter’s numbers in plain English. Build an agent that uses BigQuery as a tool, with only the BigQuery roles a query needs.',
    starter: chatStarter,
    runs: [asha()],
    checks: [
      { label: 'An agent handles the request', hint: 'Connect Agent Runtime to the Cloud Run service.', test: (c) => visitedKind(c, 'asha', 'agent') },
      { label: 'The agent has a model', hint: 'Connect a Gemini model to the agent: it decides which tool to call.', test: (c) => visitedKind(c, 'asha', 'gemini') },
      { label: 'The agent queries BigQuery', hint: 'Connect BigQuery to the agent as a tool.', test: (c) => c.runs.asha.facts.usedBigQuery },
      { label: 'The app has exactly the two BigQuery roles a query needs', hint: 'Running a query needs Job User; reading tables needs Data Viewer.', test: (c) => granted(c.graph, 'sa:app', 'roles/bigquery.jobUser') && granted(c.graph, 'sa:app', 'roles/bigquery.dataViewer') },
      { label: 'Asha gets an answer from the data', hint: 'Check every denied step in the run.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.grounded },
    ],
    learn: [DOCS.agents, DOCS.functionCalling, DOCS.bigqueryAccess],
  },
  {
    id: 'conversation-memory',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Remember the conversation',
    brief:
      'Users ask follow-ups like “and for sale items?”, but the chatbot forgets the last turn. Store the conversation in Firestore so the model sees earlier turns.',
    starter: () => clonePattern('rag-chatbot'),
    runs: [asha()],
    checks: [
      { label: 'Conversation history is loaded', hint: 'Connect Firestore to the chat service.', test: (c) => c.runs.asha.facts.usedMemory },
      { label: 'The app may read and write Firestore', hint: 'Grant the app service account Cloud Datastore User.', test: (c) => granted(c.graph, 'sa:app', 'roles/datastore.user') },
      { label: 'The answer is still grounded', hint: 'Keep embeddings and Vector Search connected.', test: (c) => c.runs.asha.facts.grounded && ok(c, 'asha') },
    ],
    learn: [DOCS.firestoreLocations, DOCS.agents],
  },
  {
    id: 'ingest-pdfs',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Make uploaded PDFs searchable',
    brief:
      'New policy PDFs land in a bucket. When one is uploaded, it should be parsed, embedded and added to Vector Search without anyone pressing a button. The run starts from Asha’s upload.',
    starter: () => ({
      nodes: [
        makeNode('docs', 'storage', 40, 200),
        makeNode('worker', 'run', 420, 200),
        makeNode('iam', 'iam', 230, 400, { bindings: grant('user:asha', 'roles/storage.objectAdmin') }),
      ],
      edges: [],
    }),
    runs: [asha('upload', { label: 'Asha uploads a PDF', start: 'storage' })],
    checks: [
      { label: 'The upload triggers processing', hint: 'Connect the bucket to Pub/Sub, and Pub/Sub to the Cloud Run worker.', test: (c) => visitedKind(c, 'upload', 'run') },
      { label: 'Text is extracted from the PDF', hint: 'Connect Document AI to the worker.', test: (c) => visitedKind(c, 'upload', 'docai') },
      { label: 'Chunks are embedded and indexed', hint: 'Connect Text embeddings and Vector Search to the worker.', test: (c) => c.runs.upload.facts.ingested > 0 },
      { label: 'Nothing was denied', hint: 'The worker runs as the app service account: it needs Run Invoker (to be pushed to), Storage Object Viewer, Document AI API User and Agent Platform User.', test: (c) => c.runs.upload.facts.ingested > 0 && c.runs.upload.denied.length === 0 && c.runs.upload.outcome === 'success' },
    ],
    learn: [DOCS.storageNotifications, DOCS.docai, DOCS.vectorSearch],
  },
  {
    id: 'multi-agent-team',
    track: 'Agentic AI',
    level: 'Advanced',
    title: 'Build a multi-agent team',
    brief:
      'One agent with every tool gets confused. Split the work: a lead agent delegates to at least two specialist sub-agents (for example research over documents and analytics over BigQuery).',
    starter: () => clonePattern('agent-tools'),
    runs: [asha()],
    checks: [
      { label: 'At least two sub-agents are called', hint: 'Connect two more Agent Runtime nodes to the lead agent.', test: (c) => c.runs.asha.facts.subAgents >= 2 },
      { label: 'Each agent has a model', hint: 'Connect Gemini to every agent; they can share one model.', test: (c) => c.graph.nodes.filter((n) => n.kind === 'agent').every((a) => c.graph.edges.some((e) => e.from === a.id && c.graph.nodes.find((n) => n.id === e.to)?.kind === 'gemini')) },
      { label: 'Retrieval and data tools are both used', hint: 'Give one sub-agent embeddings and Vector Search, and another BigQuery.', test: (c) => c.runs.asha.facts.retrieved > 0 && c.runs.asha.facts.usedBigQuery },
      { label: 'Asha gets one combined answer', hint: 'Read any denied step: check the app’s roles.', test: (c) => ok(c, 'asha') },
    ],
    learn: [DOCS.agents, DOCS.functionCalling],
  },
  {
    id: 'rate-limits',
    track: 'Agentic AI',
    level: 'Advanced',
    title: 'Survive model rate limits',
    brief:
      'The model is returning 429 errors at peak time, and users see failures. Keep the failure switched on, and change the design so Asha’s request is accepted at once and the model call is retried in the background.',
    starter: () => {
      const g = ungroundedChat()
      g.nodes.find((n) => n.kind === 'gemini')!.config.fail = true
      return g
    },
    runs: [asha()],
    checks: [
      { label: 'The model still fails (no cheating)', hint: 'Leave the failure switched on for the Gemini model.', test: (c) => c.graph.nodes.filter((n) => n.kind === 'gemini').every((n) => n.config.fail) && has(c.graph, 'gemini') },
      { label: 'Model calls go through a queue', hint: 'Put Cloud Tasks between the chat service and a worker that calls the model.', test: (c) => visitedKind(c, 'asha', 'tasks') },
      { label: 'Failed calls are retried with backoff', hint: 'A Cloud Tasks queue retries a failed handler for you.', test: (c) => c.runs.asha.steps.some((s) => s.title.startsWith('Retry')) },
      { label: 'Asha’s request is accepted', hint: 'The chat service should return as soon as the task is queued.', test: (c) => c.runs.asha.responseOk },
    ],
    learn: [DOCS.tasks, DOCS.genai],
  },
  {
    id: 'least-privilege',
    group: 'Cloud Run',
    track: 'Core cloud',
    level: 'Beginner',
    title: 'Private app, least privilege',
    brief:
      'Only Asha should be able to use this internal app. Ben must be refused. Keep Cloud Run’s IAM check on and grant just the role Asha needs.',
    starter: () => {
      const g = clonePattern('web-app')
      g.nodes = g.nodes.filter((n) => n.kind !== 'lb')
      g.edges = [
        { id: 'users->app', from: 'users', to: 'app' },
        ...g.edges.filter((e) => e.from === 'app'),
      ]
      return g
    },
    runs: [asha(), { key: 'ben', label: 'Ben tries the app', runAs: 'user:ben', userContinent: 'Americas', zoneOutage: null }],
    checks: [
      { label: 'Cloud Run requires authentication', hint: 'Select the Cloud Run service and set Authentication to “Require IAM”.', test: (c) => c.graph.nodes.filter((n) => n.kind === 'run').every((n) => n.config.auth !== 'public') },
      { label: 'Asha gets in', hint: 'Grant Asha Cloud Run Invoker.', test: (c) => ok(c, 'asha') },
      { label: 'Ben is refused at the door', hint: 'Do not grant Ben anything.', test: (c) => !c.runs.ben.responseOk && c.runs.ben.denied.some((d) => d.principal === 'user:ben') },
      { label: 'Only Asha holds Run Invoker', hint: 'Revoke it from anyone else.', test: (c) => usersWith(c.graph, 'roles/run.invoker').join() === 'user:asha' },
    ],
    learn: [DOCS.runAccess, DOCS.iamOverview],
  },
  {
    id: 'archive-backups',
    group: 'Cloud Storage',
    track: 'Core cloud',
    level: 'Beginner',
    title: 'Cheapest class for yearly backups',
    brief:
      'Compliance backups are written once and read about once a year, for an audit. Pick the storage class that costs least for that pattern, according to Google’s storage class guidance.',
    starter: () => ({ nodes: [makeNode('backups', 'storage', 300, 200)], edges: [] }),
    runs: [],
    checks: [
      { label: 'The bucket uses the class for data read less than once a year', hint: 'Compare the minimum storage durations: 0, 30, 90 and 365 days.', test: (c) => c.graph.nodes.some((n) => n.kind === 'storage' && n.config.storageClass === 'ARCHIVE') },
    ],
    learn: [DOCS.storageClasses, DOCS.storagePricing],
  },
  {
    id: 'zone-outage',
    group: 'Cloud SQL',
    track: 'Core cloud',
    level: 'Intermediate',
    title: 'Survive a zone outage',
    brief:
      'Zone us-central1-a is down. The web app must keep working for Asha. Change only what you need; the run below already takes that zone down.',
    starter: () => clonePattern('web-app'),
    runs: [asha('outage', { label: 'Asha uses the app during the outage', zoneOutage: 'us-central1-a' })],
    checks: [
      { label: 'Asha gets a response during the outage', hint: 'Read the failed step: which service lives in only one zone?', test: (c) => ok(c, 'outage') },
      { label: 'The database fails over instead of going down', hint: 'Turn on high availability for Cloud SQL.', test: (c) => c.runs.outage.facts.failedOver || c.graph.nodes.filter((n) => n.kind === 'sql').every((n) => n.config.zone !== 'us-central1-a') },
    ],
    learn: [DOCS.sqlHa, DOCS.runZonal],
  },
  {
    id: 'cold-start',
    group: 'Cloud Run',
    track: 'Core cloud',
    level: 'Intermediate',
    title: 'Remove the cold start',
    brief:
      'The first request after a quiet spell takes over a second because Cloud Run starts a container. Make Asha’s request fast, knowing that the fix is billed while idle.',
    starter: () => clonePattern('web-app'),
    runs: [asha()],
    checks: [
      { label: 'No cold start in the run', hint: 'Set minimum instances to 1 on the Cloud Run service.', test: (c) => ok(c, 'asha') && !c.runs.asha.steps.some((s) => s.title.startsWith('Cold start')) },
      { label: 'The cost meter shows the idle instance', hint: 'Look at the standing costs: a warm instance is billed with no traffic.', test: (c) => c.runs.asha.standing.some((s) => s.note.includes('warm instance')) },
    ],
    learn: [DOCS.runMin],
  },
  {
    id: 'move-closer',
    track: 'Core cloud',
    level: 'Advanced',
    title: 'Bring the app closer to its users',
    brief:
      'Most users are in India, but everything runs in Iowa. Move the services so Asha in Asia gets her answer faster, and keep every service in the same region so they don’t call across continents.',
    starter: () => clonePattern('rag-chatbot'),
    runs: [asha('asia', { label: 'Asha asks from Asia', userContinent: 'Asia' })],
    checks: [
      { label: 'Every service runs in an Asian region', hint: 'Set the region on each component (asia-south1 is Mumbai).', test: (c) => c.graph.nodes.filter((n) => n.config.region).every((n) => ['asia-south1', 'asia-southeast1'].includes(n.config.region!)) },
      { label: 'All services share one region', hint: 'Calls between regions add latency.', test: (c) => new Set(c.graph.nodes.map((n) => n.config.region).filter(Boolean)).size === 1 },
      { label: 'Asha still gets a grounded answer', hint: 'Moving regions does not change IAM.', test: (c) => ok(c, 'asia') && c.runs.asia.facts.grounded },
    ],
    learn: [DOCS.regionsZones],
  },
]

// ---------------------------------------------------------------- per-component tasks

const lc = (t: string) => t[0].toLowerCase() + t.slice(1)
const AI_KINDS: Kind[] = ['gemini', 'embeddings', 'vectorsearch', 'agent', 'docai']

const rolesOf = (g: Graph, p: PrincipalId) => bindings(g).filter((b) => b.principal === p).map((b) => b.role).sort()
const sameSet = (a: RoleId[], b: RoleId[]) => a.length === b.length && [...a].sort().every((r, i) => r === [...b].sort()[i])

const TASK_CHALLENGES: Challenge[] = Object.values(ACTIONS)
  .filter((a) => a.roles)
  .map((a) => {
    const app = a.rolesFor === 'app'
    const need = minimalRoles(a)
    const names = need.map((r) => r.replace('roles/', '')).join(' and ')
    const checks: ChallengeCheck[] = [
      {
        label: `Asha can ${lc(a.title)}`,
        hint: app ? 'Grant the app service account what it needs to sign and to read the object.' : 'On IAM, grant Asha the role this task needs. Read the denied step for its name.',
        test: (c) => c.runs.asha.facts.actionOk,
      },
    ]
    if (app) {
      checks.push(
        { label: 'Ben, with no roles, can also use the link', hint: 'Anyone with a signed URL can use it until it expires.', test: (c) => c.runs.ben.facts.actionOk },
        { label: 'The app holds only the roles signing needs', hint: `Grant the app service account exactly: ${names}.`, test: (c) => sameSet(rolesOf(c.graph, 'sa:app'), need) },
        { label: 'No person holds a role on the bucket', hint: 'Signed URLs mean people need no IAM roles.', test: (c) => bindings(c.graph).every((b) => !b.principal.startsWith('user:')) },
      )
    } else {
      checks.push(
        { label: 'Ben is refused', hint: 'Do not grant Ben anything.', test: (c) => !c.runs.ben.facts.actionOk && c.runs.ben.denied.some((d) => d.principal === 'user:ben') },
        { label: 'Asha has only the narrowest role', hint: `Least privilege: grant exactly ${names}, nothing broader.`, test: (c) => sameSet(rolesOf(c.graph, 'user:asha'), need) },
      )
    }
    return {
      id: `task-${a.id.replace('.', '-')}`,
      track: AI_KINDS.includes(a.kind) ? 'Agentic AI' : 'Core cloud',
      group: CATALOG[a.kind].name,
      level: 'Beginner',
      title: a.title,
      brief: app
        ? 'Ben needs one file but has no Google Cloud access, and should not get any. Let the app hand him a signed URL instead of a role.'
        : `Asha needs to ${lc(a.title)} with ${CATALOG[a.kind].name}. Ben must not be able to. Grant only what the task needs.`,
      starter: () => taskGraph(a, false),
      runs: [
        { key: 'asha', label: `Asha tries to ${lc(a.title)}`, runAs: 'user:asha', userContinent: 'Americas', zoneOutage: null },
        { key: 'ben', label: `Ben tries to ${lc(a.title)}`, runAs: 'user:ben', userContinent: 'Americas', zoneOutage: null },
      ],
      checks,
      learn: [a.doc],
    } satisfies Challenge
  })

// ---------------------------------------------------------------- component settings

const SETTINGS_CHALLENGES: Challenge[] = [
  {
    id: 'pubsub-backoff',
    track: 'Core cloud',
    group: 'Pub/Sub',
    level: 'Intermediate',
    title: 'Stop hammering a failing subscriber',
    brief:
      'The subscriber is failing, and Pub/Sub redelivers each message immediately, which keeps the struggling service busy. Space the retries out without switching the failure off.',
    starter: () => {
      const g = clonePattern('fan-out')
      g.nodes.find((n) => n.kind === 'pubsub')!.config.retry = 'immediate'
      g.nodes.find((n) => n.id === 'reporter')!.config.fail = true
      return g
    },
    runs: [asha()],
    checks: [
      { label: 'The subscriber still fails', hint: 'Keep failure switched on for the reporting function.', test: (c) => c.graph.nodes.some((n) => n.config.fail) },
      { label: 'Redeliveries wait longer each time', hint: 'Set the topic’s retry policy to exponential backoff.', test: (c) => c.runs.asha.steps.some((s) => s.title.startsWith('Redelivery') && s.realMs >= 10_000) },
      { label: 'Asha’s order is still accepted', hint: 'The API returns once the message is published.', test: (c) => c.runs.asha.responseOk },
    ],
    learn: [DOCS.pubsubRetry],
  },
  {
    id: 'redis-zone',
    track: 'Core cloud',
    group: 'Memorystore for Redis',
    level: 'Intermediate',
    title: 'Keep the cache up in a zone outage',
    brief: 'The cache’s zone goes down. Choose the tier that keeps a replica in another zone, so the cache fails over instead of disappearing.',
    starter: () => clonePattern('cached-api'),
    runs: [asha('outage', { label: 'Asha calls the API during the outage', zoneOutage: 'us-central1-a' })],
    checks: [
      { label: 'The cache fails over', hint: 'Select the Redis node and choose the Standard tier.', test: (c) => c.runs.outage.facts.failedOver && c.graph.nodes.some((n) => n.kind === 'memorystore' && n.config.tier === 'standard') },
      { label: 'Asha gets a response', hint: 'Check the database too: is it in the failed zone?', test: (c) => ok(c, 'outage') },
    ],
    learn: [DOCS.redisTiers, DOCS.sqlHa],
  },
  {
    id: 'gke-regional',
    track: 'Core cloud',
    group: 'Google Kubernetes Engine',
    level: 'Intermediate',
    title: 'Survive a zone outage on GKE',
    brief: 'This app runs on a zonal cluster, and its zone is about to go down. Change the cluster so it keeps serving.',
    starter: () => {
      const g = clonePattern('gke-ha')
      const c = g.nodes.find((n) => n.kind === 'gke')!
      c.config.clusterType = 'zonal'
      c.config.zone = 'us-central1-a'
      return g
    },
    runs: [asha('outage', { label: 'Asha uses the app during the outage', zoneOutage: 'us-central1-a' })],
    checks: [
      { label: 'The cluster is regional', hint: 'Select the cluster and choose Regional.', test: (c) => c.graph.nodes.filter((n) => n.kind === 'gke').every((n) => n.config.clusterType === 'regional') },
      { label: 'Asha gets a response', hint: 'Run it with the outage and read the failed step.', test: (c) => ok(c, 'outage') },
    ],
    learn: [DOCS.gkeRegional],
  },
  {
    id: 'vector-needs-embedding',
    track: 'Agentic AI',
    group: 'Vector Search',
    level: 'Beginner',
    title: 'Search needs a vector',
    brief: 'The chat service sends the question text straight to Vector Search, which fails. Fix the order so the question becomes a vector first.',
    starter: () => {
      const g = clonePattern('rag-chatbot')
      g.edges = g.edges.filter((e) => e.to !== 'emb')
      g.nodes = g.nodes.filter((n) => n.id !== 'emb')
      return g
    },
    runs: [asha()],
    checks: [
      { label: 'The question is embedded before the search', hint: 'Connect Text embeddings to the chat service.', test: (c) => visitedKind(c, 'asha', 'embeddings') && c.runs.asha.facts.retrieved > 0 },
      { label: 'Asha gets a grounded answer', hint: 'Run it and read the steps in order.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.grounded },
    ],
    learn: [DOCS.vectorSearch, DOCS.embeddings],
  },
  {
    id: 'agent-needs-model',
    track: 'Agentic AI',
    group: 'Agent Runtime',
    level: 'Beginner',
    title: 'An agent needs a model',
    brief: 'The agent has a BigQuery tool but nothing to decide when to use it. Give it a model.',
    starter: () => {
      const g = clonePattern('agent-tools')
      g.edges = g.edges.filter((e) => e.to !== 'model')
      g.nodes = g.nodes.filter((n) => n.id !== 'model')
      return g
    },
    runs: [asha()],
    checks: [
      { label: 'The agent plans with a model', hint: 'Connect a Gemini model to the agent.', test: (c) => c.runs.asha.steps.some((s) => s.title === 'Model decides which tools to call') },
      { label: 'Asha gets an answer from the data', hint: 'The app service account needs Agent Platform User.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.usedBigQuery },
    ],
    learn: [DOCS.agents, DOCS.functionCalling],
  },
  {
    id: 'agent-read-only',
    track: 'Agentic AI',
    group: 'Agent Runtime',
    level: 'Intermediate',
    title: 'Read-only tools for an agent',
    brief:
      'This reporting agent only reads sales data, but its service account can change tables. An agent can be tricked by what it reads, so take away write access and keep the agent working.',
    starter: () => {
      const g = clonePattern('agent-tools')
      const iam = g.nodes.find((n) => n.kind === 'iam')!
      iam.config.bindings = [
        ...grant('user:asha', 'roles/run.invoker'),
        ...grant('sa:app', 'roles/aiplatform.user', 'roles/bigquery.jobUser', 'roles/bigquery.dataEditor'),
      ]
      return g
    },
    runs: [asha()],
    checks: [
      { label: 'The app can no longer change tables', hint: 'Revoke BigQuery Data Editor from the app service account.', test: (c) => !granted(c.graph, 'sa:app', 'roles/bigquery.dataEditor') },
      { label: 'The agent can still read the data', hint: 'Grant BigQuery Data Viewer instead.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.usedBigQuery },
    ],
    learn: [DOCS.bigqueryAccess, DOCS.agents],
  },
]

// ---------------------------------------------------------------- agentic cross-integrations

/** An API with an agent that has a model and no tools yet. */
function agentStarter(): Graph {
  return {
    nodes: [
      makeNode('users', 'client', 30, 200),
      makeNode('api', 'run', 210, 200, { minInstances: 1 }),
      makeNode('agent', 'agent', 410, 200),
      makeNode('model', 'gemini', 640, 60),
      makeNode('iam', 'iam', 210, 400, {
        bindings: [...grant('user:asha', 'roles/run.invoker'), ...grant('sa:app', 'roles/aiplatform.user')],
      }),
    ],
    edges: [
      { id: 'users->api', from: 'users', to: 'api' },
      { id: 'api->agent', from: 'api', to: 'agent' },
      { id: 'agent->model', from: 'agent', to: 'model' },
    ],
  }
}

const agentTool = (kind: Kind) => (c: CheckContext) =>
  c.graph.edges.some((e) => c.graph.nodes.find((n) => n.id === e.from)?.kind === 'agent' && c.graph.nodes.find((n) => n.id === e.to)?.kind === kind) &&
  visitedKind(c, 'asha', kind)

const CROSS_CHALLENGES: Challenge[] = [
  {
    id: 'agent-sql-tool',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Agent that reads orders from Cloud SQL',
    brief: 'Support staff ask “where is order 1042?”. Give the agent a Cloud SQL tool, with the app able to connect and nothing more.',
    starter: agentStarter,
    runs: [asha()],
    checks: [
      { label: 'Cloud SQL is one of the agent’s tools', hint: 'Connect Cloud SQL to the agent.', test: agentTool('sql') },
      { label: 'The app may connect to the database', hint: 'Grant the app service account Cloud SQL Client.', test: (c) => granted(c.graph, 'sa:app', 'roles/cloudsql.client') },
      { label: 'Asha gets an answer from the rows', hint: 'Run it and read any denied step.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.grounded },
    ],
    learn: [DOCS.agents, DOCS.sqlHa],
  },
  {
    id: 'agent-storage-tool',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Agent that reads files from Cloud Storage',
    brief: 'The agent should be able to open policy files in a bucket, but must not be able to change or delete them.',
    starter: agentStarter,
    runs: [asha()],
    checks: [
      { label: 'Cloud Storage is one of the agent’s tools', hint: 'Connect Cloud Storage to the agent.', test: agentTool('storage') },
      { label: 'The app can read but not change objects', hint: 'Grant Storage Object Viewer, not Object Admin.', test: (c) => granted(c.graph, 'sa:app', 'roles/storage.objectViewer') && !granted(c.graph, 'sa:app', 'roles/storage.objectAdmin') && !granted(c.graph, 'sa:app', 'roles/storage.admin') },
      { label: 'Asha gets an answer', hint: 'Run it and read any denied step.', test: (c) => ok(c, 'asha') },
    ],
    learn: [DOCS.storageRoles, DOCS.agents],
  },
  {
    id: 'agent-vector-tool',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Agent with a retrieval tool',
    brief: 'Give the agent a way to search the handbook: embed the question, then find the nearest passages, so its answer is grounded.',
    starter: agentStarter,
    runs: [asha()],
    checks: [
      { label: 'The agent embeds the question', hint: 'Connect Text embeddings to the agent.', test: agentTool('embeddings') },
      { label: 'The agent searches Vector Search', hint: 'Connect Vector Search to the agent too.', test: agentTool('vectorsearch') },
      { label: 'The answer is grounded with citations', hint: 'Embeddings must run before the search.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.retrieved > 0 && c.runs.asha.facts.grounded },
    ],
    learn: [DOCS.vectorSearch, DOCS.agents],
  },
  {
    id: 'agent-memory-firestore',
    track: 'Agentic AI',
    level: 'Intermediate',
    title: 'Agent that remembers the session',
    brief: 'The agent forgets what the user said a minute ago. Store session history in Firestore and let the agent read and write it.',
    starter: agentStarter,
    runs: [asha()],
    checks: [
      { label: 'Firestore is one of the agent’s tools', hint: 'Connect Firestore to the agent.', test: agentTool('firestore') },
      { label: 'The app can read and write Firestore', hint: 'Grant the app service account Cloud Datastore User.', test: (c) => granted(c.graph, 'sa:app', 'roles/datastore.user') },
      { label: 'Asha gets an answer that uses earlier turns', hint: 'Run it and look for “Loads the conversation history”.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.usedMemory },
    ],
    learn: [DOCS.firestoreIam, DOCS.agents],
  },
  {
    id: 'workflow-vs-agent',
    track: 'Agentic AI',
    level: 'Advanced',
    title: 'Fixed steps: a workflow instead of an agent',
    brief:
      'Every question goes through the same three steps: embed, search, answer. Build it with Workflows instead of an agent, so no model decides the order. Asha starts the workflow.',
    starter: () => ({
      nodes: [
        makeNode('users', 'client', 40, 200, { action: 'wf.execute' }),
        makeNode('flow', 'workflows', 250, 200),
        makeNode('iam', 'iam', 250, 400, { bindings: grant('user:asha', 'roles/workflows.invoker') }),
      ],
      edges: [{ id: 'users->flow', from: 'users', to: 'flow' }],
    }),
    runs: [asha()],
    checks: [
      { label: 'The workflow embeds, searches and generates', hint: 'Connect Text embeddings, Vector Search and a Gemini model to the workflow.', test: (c) => ['embeddings', 'vectorsearch', 'gemini'].every((k) => visitedKind(c, 'asha', k as Kind)) },
      { label: 'No agent is involved', hint: 'The order is fixed, so a model does not need to plan it.', test: (c) => !has(c.graph, 'agent') },
      { label: 'The answer is grounded', hint: 'The workflow runs as the app service account: grant it Agent Platform User.', test: (c) => ok(c, 'asha') && c.runs.asha.facts.grounded },
    ],
    learn: [DOCS.workflows, DOCS.vectorSearch],
  },
]

const designGroup = (c: Challenge) => c.group ?? (c.track === 'Agentic AI' ? 'Cross-integrations: agentic AI' : 'Cross-integrations: core architecture')

export const CHALLENGES: Challenge[] = [...DESIGN_CHALLENGES, ...CROSS_CHALLENGES, ...SETTINGS_CHALLENGES, ...TASK_CHALLENGES].map((c) => ({
  ...c,
  group: designGroup(c),
}))
