import { grant } from '../../explorer/platform'
import type { Pattern } from '../../explorer/platform'
import type { Graph, SimEdge } from '../../explorer/types'
import { ENTRA, makeNode } from './catalog'

/**
 * Starting architectures on Azure. They mirror the Google Cloud and AWS
 * designs so the platforms can be compared, using Azure's own services and
 * access model.
 */

function edges(...pairs: [string, string][]): SimEdge[] {
  return pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))
}

export const PATTERNS: Pattern[] = [
  {
    id: 'rag-chatbot',
    title: 'RAG chatbot',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'A function embeds the question with an Azure OpenAI embedding model, finds the closest passages in Azure AI Search and asks a Foundry model to answer only from them, with citations.',
    tryThis: 'Run it as Ben, who is not assigned to the app, then remove Azure AI Search and watch the answer lose its grounding.',
    bestPractices: [
      'Embed documents and questions with the same model, or their vectors cannot be compared.',
      'Keep the source text and its location with each vector, so answers can cite where they came from.',
      'Let the function call models and search as its managed identity, with Foundry User and Search Index Data Reader, never with API keys in settings.',
      'Tell the model to answer only from the retrieved passages and say when they do not cover the question.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('chat', 'functions', 250, 200, { minInstances: 1 }),
        makeNode('emb', 'embeddings', 500, 60),
        makeNode('vs', 'vectorsearch', 500, 180),
        makeNode('model', 'gemini', 500, 320),
        makeNode('iam', 'iam', 250, 400, {
          bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'Foundry User', 'Search Index Data Reader')],
        }),
      ],
      edges: edges(['users', 'chat'], ['chat', 'emb'], ['chat', 'vs'], ['chat', 'model']),
    },
  },
  {
    id: 'agent-tools',
    title: 'Agent with tools',
    category: 'AI agents',
    size: 'system',
    summary:
      'An agent in Foundry Agent Service asks a model which tools to call, queries a Fabric warehouse for sales data, then writes the answer from the rows.',
    tryThis: 'Remove the Fabric workspace Viewer role from the app and run it again: the tool call fails and the agent has to answer without it.',
    bestPractices: [
      'Give the agent’s identity only the access its tools need: a reporting agent needs to read data, not write it.',
      'The model only requests tool calls; your code or the service runs them, so validate the input before running a tool.',
      'Return tool errors to the model as results, so it can explain what it could not do instead of guessing.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'functions', 230, 200, { minInstances: 1 }),
        makeNode('agent', 'agent', 430, 200),
        makeNode('model', 'gemini', 660, 90),
        makeNode('dw', 'bigquery', 660, 300),
        makeNode('iam', 'iam', 230, 400, {
          bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'Foundry User', 'Fabric workspace Viewer')],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'agent'], ['agent', 'model'], ['agent', 'dw']),
    },
  },
  {
    id: 'multi-agent',
    title: 'Multi-agent team',
    category: 'AI agents',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'An orchestrator agent delegates to a research agent (RAG over documents) and an analytics agent (Fabric), then combines their results.',
    tryThis: 'Switch on failure for the model to see a rate limit stop the whole team, then compare small and large model response times.',
    bestPractices: [
      'Split agents by job (research, analytics) so each has a short prompt and only the tools it needs.',
      'Every extra agent adds model calls, latency and cost; start with one agent and split only when it struggles.',
      'Plan for rate limits: one refused model call can stop the whole team.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 220),
        makeNode('api', 'functions', 200, 220, { minInstances: 1 }),
        makeNode('lead', 'agent', 380, 220),
        makeNode('model', 'gemini', 380, 420),
        makeNode('research', 'agent', 580, 100),
        makeNode('analytics', 'agent', 580, 340),
        makeNode('emb', 'embeddings', 800, 30),
        makeNode('vs', 'vectorsearch', 800, 150),
        makeNode('dw', 'bigquery', 800, 340),
        makeNode('iam', 'iam', 200, 420, {
          bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'Foundry User', 'Search Index Data Reader', 'Fabric workspace Viewer')],
        }),
      ],
      edges: edges(
        ['users', 'api'],
        ['api', 'lead'],
        ['lead', 'model'],
        ['lead', 'research'],
        ['lead', 'analytics'],
        ['research', 'model'],
        ['research', 'emb'],
        ['research', 'vs'],
        ['analytics', 'model'],
        ['analytics', 'dw'],
      ),
    },
  },
  {
    id: 'ingestion',
    title: 'Document ingestion',
    category: 'Files and documents',
    size: 'system',
    uses: ['scan-to-data', 'embed-search'],
    summary:
      'Uploading a PDF to Blob Storage raises a BlobCreated event through Event Grid. A function reads the file, extracts text with Document Intelligence, embeds the chunks and loads them into Azure AI Search.',
    tryThis: 'Switch on failure for Document Intelligence and watch Event Grid retry: 10 seconds, 30 seconds, then a minute.',
    bestPractices: [
      'Process uploads asynchronously: the uploader should not wait for parsing and embedding.',
      'Make the handler safe to run twice: Event Grid retries failed deliveries, and an event can arrive more than once.',
      'Turn on dead-lettering for the event subscription so events that never succeed are kept.',
      'Loading documents needs Search Index Data Contributor; give the chat app only Search Index Data Reader.',
    ],
    graph: {
      nodes: [
        makeNode('docs', 'storage', 40, 200),
        makeNode('topic', 'pubsub', 230, 200),
        makeNode('worker', 'functions', 420, 200, { auth: 'public', minInstances: 0 }),
        makeNode('parse', 'docai', 650, 60),
        makeNode('emb', 'embeddings', 650, 200),
        makeNode('vs', 'vectorsearch', 650, 340),
        makeNode('iam', 'iam', 230, 400, {
          bindings: [
            ...grant('user:asha', 'Storage Blob Data Contributor'),
            ...grant('sa:app', 'Storage Blob Data Reader', 'Foundry User', 'Search Index Data Contributor'),
          ],
        }),
      ],
      edges: edges(['docs', 'topic'], ['topic', 'worker'], ['worker', 'docs'], ['worker', 'parse'], ['worker', 'emb'], ['worker', 'vs']),
    },
  },
  {
    id: 'web-app',
    title: 'Web app with a database',
    category: 'Web apps and sites',
    size: 'system',
    uses: ['secret-db'],
    summary:
      'Application Gateway sends users to a container app, which reads its database password from Key Vault and queries Azure Database for PostgreSQL.',
    tryThis: 'Take eastus-1 down, then turn on zone-redundant high availability for the database and run it again.',
    bestPractices: [
      'Keep database credentials in Key Vault and read them with the app’s managed identity, never in code or images. Better still, sign in to PostgreSQL with a Microsoft Entra token.',
      'Turn on zone-redundant high availability for production: Microsoft documents failover in 60–120 seconds instead of an outage.',
      'Run the Container Apps environment zone-redundant, with more than one replica.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('app', 'run', 400, 200, { auth: 'public', minInstances: 1 }),
        makeNode('secret', 'secret', 620, 90),
        makeNode('db', 'sql', 620, 300),
        makeNode('iam', 'iam', 400, 400, { bindings: grant('sa:app', 'Key Vault Secrets User') }),
      ],
      edges: edges(['users', 'lb'], ['lb', 'app'], ['app', 'secret'], ['app', 'db']),
    },
  },
  {
    id: 'cached-api',
    title: 'API with a cache and a database',
    category: 'APIs and compute',
    size: 'system',
    uses: ['cache-aside', 'secret-db'],
    summary: 'A function API checks Azure Managed Redis first and only queries PostgreSQL on a cache miss, reading the database password from Key Vault.',
    tryThis: 'Set the cache to a hit and compare the response time, then take the cache’s zone down with and without high availability.',
    bestPractices: [
      'Treat the cache as optional: if it is down, the API should still answer from the database.',
      'Turn on high availability for caches the app depends on.',
      'Set an expiry on cached values so stale data ages out.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'functions', 240, 200, { minInstances: 1 }),
        makeNode('cache', 'memorystore', 480, 60),
        makeNode('secret', 'secret', 480, 200),
        makeNode('db', 'sql', 480, 340),
        makeNode('iam', 'iam', 240, 400, { bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'Key Vault Secrets User')] }),
      ],
      edges: edges(['users', 'api'], ['api', 'cache'], ['api', 'secret'], ['api', 'db']),
    },
  },
  {
    id: 'queue-worker',
    title: 'Queue slow model calls',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['queue-and-worker'],
    summary:
      'The chat API accepts a request at once and sends a message to a Service Bus queue. A worker function calls the model at a controlled rate; a message that is not completed is delivered again when its lock expires.',
    tryThis: 'Switch on failure for the model: the user still gets an immediate answer, and the retries happen in the background, a minute apart.',
    bestPractices: [
      'Use a queue when the caller does not need the result straight away, such as reports or long generations.',
      'Keep processing shorter than the lock, or renew the lock, or the message is processed twice.',
      'Messages that keep failing move to the dead-letter queue after the maximum delivery count; watch it.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 200),
        makeNode('api', 'functions', 210, 200, { minInstances: 1 }),
        makeNode('queue', 'tasks', 410, 200),
        makeNode('worker', 'functions', 600, 200, { auth: 'public', minInstances: 0 }),
        makeNode('model', 'gemini', 800, 200),
        makeNode('iam', 'iam', 410, 400, {
          bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'Azure Service Bus Data Sender', 'Foundry User')],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'queue'], ['queue', 'worker'], ['worker', 'model']),
    },
  },
  {
    id: 'fan-out',
    title: 'Fan out events with Event Grid',
    category: 'Events and workflows',
    size: 'system',
    summary:
      'An orders API publishes one event to an Event Grid topic; two event subscriptions deliver it to two functions independently: one saves it to Cosmos DB, one makes it available to Fabric for reporting.',
    tryThis: 'Make the reporting function fail and watch the other one finish while Event Grid retries the failing delivery.',
    bestPractices: [
      'Give each consumer its own event subscription so a slow or failing one does not hold up the others.',
      'Put a Service Bus queue between Event Grid and a consumer when it needs buffering or its own retry pace.',
      'Expect duplicates: design handlers to be safe to run twice.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 200),
        makeNode('api', 'functions', 210, 200, { minInstances: 1 }),
        makeNode('topic', 'pubsub', 410, 200),
        makeNode('saver', 'functions', 610, 90, { auth: 'public', minInstances: 1 }),
        makeNode('reporter', 'functions', 610, 310, { auth: 'public', minInstances: 1 }),
        makeNode('store', 'firestore', 830, 90),
        makeNode('dw', 'bigquery', 830, 310),
        makeNode('iam', 'iam', 210, 400, {
          bindings: [...grant('user:asha', ENTRA), ...grant('sa:app', 'EventGrid Data Sender', 'Cosmos DB Built-in Data Contributor', 'Fabric workspace Viewer')],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'topic'], ['topic', 'saver'], ['topic', 'reporter'], ['saver', 'store'], ['reporter', 'dw']),
    },
  },
  {
    id: 'workflow-rag',
    title: 'RAG pipeline with Logic Apps',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'A Logic Apps workflow runs fixed steps in order (embed the question, search, then generate). Use it when the path never changes; use an agent when the model should choose.',
    tryThis: 'Compare this with the RAG chatbot: same steps, but the order lives in the workflow instead of your code.',
    bestPractices: [
      'Prefer a fixed workflow over an agent when the steps are always the same: it is cheaper and easier to test.',
      'Set a retry policy on actions that can fail briefly.',
      'Let the workflow call services with its managed identity, holding only the roles its steps need.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('flow', 'workflows', 250, 200),
        makeNode('emb', 'embeddings', 500, 60),
        makeNode('vs', 'vectorsearch', 500, 200),
        makeNode('model', 'gemini', 500, 340),
        makeNode('iam', 'iam', 250, 400, { bindings: grant('sa:app', 'Foundry User', 'Search Index Data Reader') }),
      ],
      edges: edges(['users', 'flow'], ['flow', 'emb'], ['flow', 'vs'], ['flow', 'model']),
    },
  },
  {
    id: 'static-site',
    title: 'Static site with Front Door',
    category: 'Web apps and sites',
    size: 'system',
    summary: 'Azure Front Door serves a website from Blob Storage, caching files at edge locations near users.',
    tryThis: 'Switch Front Door to a cache hit and run it from Asia: the request never reaches the storage account.',
    bestPractices: [
      'Keep the storage account off the public internet and let Front Door reach it through Private Link.',
      'Use the Hot tier for website files, which are read often.',
      'Version file names (app.3f2a.js) so new releases do not wait for old cached copies to expire.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('cdn', 'cdn', 260, 200),
        makeNode('site', 'storage', 520, 200),
        makeNode('iam', 'iam', 260, 380, { bindings: [] }),
      ],
      edges: edges(['users', 'cdn'], ['cdn', 'site']),
    },
  },
  {
    id: 'gke-ha',
    title: 'Highly available app on AKS',
    category: 'Resilience and scale',
    size: 'system',
    summary: 'An AKS cluster with node pools spanning zones and a zone-redundant PostgreSQL server keep serving when one zone fails.',
    tryThis: 'Take eastus-1 down, then pin the node pool to one zone and run it again.',
    bestPractices: [
      'Spread node pools across zones: the control plane is replicated, but your pods run on your nodes.',
      'Pair a zone-spanning cluster with a zone-redundant database, or the database becomes the single point of failure.',
      'Test failover on purpose before you need it.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('cluster', 'gke', 410, 200, { clusterType: 'regional', zone: undefined }),
        makeNode('db', 'sql', 640, 200, { ha: true }),
        makeNode('iam', 'iam', 410, 380, { bindings: [] }),
      ],
      edges: edges(['users', 'lb'], ['lb', 'cluster'], ['cluster', 'db']),
    },
  },
]

export function clonePattern(id: string): Graph {
  const pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]
  return structuredClone(pattern.graph)
}
