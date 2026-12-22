import { grant } from '../../explorer/platform'
import type { Pattern } from '../../explorer/platform'
import type { Graph, SimEdge } from '../../explorer/types'
import { makeNode } from './catalog'

/**
 * Starting architectures. Each one is a small, documented pattern that the
 * simulator can run straight away; the user can then change it.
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
      'A chat service embeds the question, finds the closest passages in Vector Search and asks Gemini to answer only from them, with citations.',
    tryThis: 'Run it as Ben, who has no access, then remove Vector Search and watch the answer lose its grounding.',
    bestPractices: [
      'Embed documents and questions with the same model, or their vectors cannot be compared.',
      'Keep the source text and its location with each vector ID, so answers can cite where they came from.',
      'Run the app as its own service account with only Agent Platform User, not a broad project role.',
      'Tell the model to answer only from the retrieved passages and say when they do not cover the question.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('chat', 'run', 250, 200, { minInstances: 1 }),
        makeNode('emb', 'embeddings', 500, 60),
        makeNode('vs', 'vectorsearch', 500, 180),
        makeNode('model', 'gemini', 500, 320),
        makeNode('iam', 'iam', 250, 400, {
          bindings: [...grant('user:asha', 'roles/run.invoker'), ...grant('sa:app', 'roles/aiplatform.user')],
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
      'An agent on Agent Runtime asks Gemini which tools to call, queries BigQuery for sales data, then writes the answer from the rows.',
    tryThis: 'Revoke BigQuery Data Viewer from the app service account and run it again: the tool call fails and the agent has to answer without it.',
    bestPractices: [
      'Give each tool the narrowest role: a reporting agent needs BigQuery Data Viewer, not Data Editor.',
      'The model only proposes function calls; your code runs them, so validate arguments before running a tool.',
      'Return tool errors to the model as results, so it can explain what it could not do instead of guessing.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'run', 230, 200, { minInstances: 1 }),
        makeNode('agent', 'agent', 430, 200),
        makeNode('model', 'gemini', 660, 90),
        makeNode('bq', 'bigquery', 660, 300),
        makeNode('iam', 'iam', 230, 400, {
          bindings: [
            ...grant('user:asha', 'roles/run.invoker'),
            ...grant('sa:app', 'roles/aiplatform.user', 'roles/bigquery.jobUser', 'roles/bigquery.dataViewer'),
          ],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'agent'], ['agent', 'model'], ['agent', 'bq']),
    },
  },
  {
    id: 'multi-agent',
    title: 'Multi-agent team',
    category: 'AI agents',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'An orchestrator agent delegates to a research agent (RAG over documents) and an analytics agent (BigQuery), then combines their results.',
    tryThis: 'Switch on failure for the model to see a rate limit stop the whole team, then compare Flash and Pro response times.',
    bestPractices: [
      'Split agents by job (research, analytics) so each has a short prompt and only the tools it needs.',
      'Every extra agent adds model calls, latency and cost; start with one agent and split only when it struggles.',
      'Plan for rate limits: one 429 from the shared model can stop the whole team.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 220),
        makeNode('api', 'run', 200, 220, { minInstances: 1 }),
        makeNode('lead', 'agent', 380, 220),
        makeNode('model', 'gemini', 380, 420),
        makeNode('research', 'agent', 580, 100),
        makeNode('analytics', 'agent', 580, 340),
        makeNode('emb', 'embeddings', 800, 30),
        makeNode('vs', 'vectorsearch', 800, 150),
        makeNode('bq', 'bigquery', 800, 340),
        makeNode('iam', 'iam', 200, 420, {
          bindings: [
            ...grant('user:asha', 'roles/run.invoker'),
            ...grant('sa:app', 'roles/aiplatform.user', 'roles/bigquery.jobUser', 'roles/bigquery.dataViewer'),
          ],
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
        ['analytics', 'bq'],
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
      'Uploading a PDF to Cloud Storage sends a Pub/Sub notification. A Cloud Run service reads the file, extracts text with Document AI, embeds the chunks and adds them to Vector Search.',
    tryThis: 'Switch on failure for Document AI, then change the Pub/Sub retry policy from immediate to backoff and compare the retries.',
    bestPractices: [
      'Process uploads asynchronously: the uploader should not wait for parsing and embedding.',
      'Make the handler safe to run twice, because Pub/Sub can deliver a message more than once.',
      'Use an exponential backoff retry policy so a failing parser is not hit again immediately.',
    ],
    graph: {
      nodes: [
        makeNode('docs', 'storage', 40, 200),
        makeNode('topic', 'pubsub', 230, 200),
        makeNode('worker', 'run', 420, 200),
        makeNode('parse', 'docai', 650, 60),
        makeNode('emb', 'embeddings', 650, 200),
        makeNode('vs', 'vectorsearch', 650, 340),
        makeNode('iam', 'iam', 230, 400, {
          bindings: [
            ...grant('user:asha', 'roles/storage.objectAdmin'),
            ...grant(
              'sa:app',
              'roles/run.invoker',
              'roles/storage.objectViewer',
              'roles/documentai.apiUser',
              'roles/aiplatform.user',
            ),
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
      'A load balancer sends users to a Cloud Run service, which reads its database password from Secret Manager and queries Cloud SQL.',
    tryThis: 'Take zone us-central1-a down, then turn on high availability for Cloud SQL and run it again.',
    bestPractices: [
      'Keep the database password in Secret Manager and read it at start-up, never in code or images.',
      'Turn on Cloud SQL high availability for production: failover takes about a minute instead of an outage.',
      'Put a load balancer in front when you need a custom domain, several backends or Cloud CDN.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('app', 'run', 400, 200, { auth: 'public' }),
        makeNode('secret', 'secret', 620, 90),
        makeNode('db', 'sql', 620, 300),
        makeNode('iam', 'iam', 400, 400, {
          bindings: grant('sa:app', 'roles/secretmanager.secretAccessor', 'roles/cloudsql.client'),
        }),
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
    summary:
      'A Cloud Run API checks Memorystore for Redis first and only queries Cloud SQL on a cache miss, reading the database password from Secret Manager.',
    tryThis: 'Set the cache to a hit and compare the response time, then take the Redis zone down with Basic and Standard tiers.',
    bestPractices: [
      'Treat the cache as optional: if Redis is down, the API should still answer from the database.',
      'Use the Standard tier for caches the app depends on; Basic has no replica.',
      'Set an expiry on cached values so stale data ages out.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'run', 240, 200, { minInstances: 1 }),
        makeNode('cache', 'memorystore', 480, 60),
        makeNode('secret', 'secret', 480, 200),
        makeNode('db', 'sql', 480, 340),
        makeNode('iam', 'iam', 240, 400, {
          bindings: [
            ...grant('user:asha', 'roles/run.invoker'),
            ...grant('sa:app', 'roles/secretmanager.secretAccessor', 'roles/cloudsql.client'),
          ],
        }),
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
      'The chat API accepts a request at once and adds a task to Cloud Tasks. A worker service calls Gemini at a controlled rate and is retried if the model is busy.',
    tryThis: 'Switch on failure for the model: the user still gets an immediate answer, and the retries happen in the background.',
    bestPractices: [
      'Use a queue when the caller does not need the result straight away, such as reports or long generations.',
      'Set the queue’s dispatch rate below your model quota so bursts wait instead of failing.',
      'Make the worker safe to retry, because Cloud Tasks retries until it gets a 2xx response.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 200),
        makeNode('api', 'run', 210, 200, { minInstances: 1 }),
        makeNode('queue', 'tasks', 410, 200),
        makeNode('worker', 'run', 600, 200),
        makeNode('model', 'gemini', 800, 200),
        makeNode('iam', 'iam', 410, 400, {
          bindings: [
            ...grant('user:asha', 'roles/run.invoker'),
            ...grant('sa:app', 'roles/cloudtasks.enqueuer', 'roles/run.invoker', 'roles/aiplatform.user'),
          ],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'queue'], ['queue', 'worker'], ['worker', 'model']),
    },
  },
  {
    id: 'fan-out',
    title: 'Fan out events with Pub/Sub',
    category: 'Events and workflows',
    size: 'system',
    summary:
      'An orders API publishes one message; two subscribers handle it independently: one saves it to Firestore, one adds it to BigQuery for reporting.',
    tryThis: 'Make the reporting subscriber fail and watch the other one finish while Pub/Sub retries the failing one.',
    bestPractices: [
      'Give each consumer its own subscription so a slow or failing one does not hold up the others.',
      'Add a dead-letter topic so messages that keep failing are set aside instead of retried forever.',
      'Expect duplicates: Pub/Sub delivers at least once by default.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 200),
        makeNode('api', 'run', 210, 200, { minInstances: 1 }),
        makeNode('topic', 'pubsub', 410, 200, { retry: 'backoff' }),
        makeNode('saver', 'functions', 610, 90),
        makeNode('reporter', 'functions', 610, 310),
        makeNode('store', 'firestore', 830, 90),
        makeNode('bq', 'bigquery', 830, 310),
        makeNode('iam', 'iam', 210, 400, {
          bindings: [
            ...grant('user:asha', 'roles/run.invoker'),
            ...grant('sa:app', 'roles/pubsub.publisher', 'roles/run.invoker', 'roles/datastore.user', 'roles/bigquery.jobUser', 'roles/bigquery.dataViewer'),
          ],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'topic'], ['topic', 'saver'], ['topic', 'reporter'], ['saver', 'store'], ['reporter', 'bq']),
    },
  },
  {
    id: 'workflow-rag',
    title: 'RAG pipeline with Workflows',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'Workflows runs fixed steps in order (embed the question, search, then generate) without a server of your own. Use it when the path never changes; use an agent when the model should choose.',
    tryThis: 'Compare this with the RAG chatbot: same steps, but the order lives in the workflow definition instead of your code.',
    bestPractices: [
      'Prefer a fixed workflow over an agent when the steps are always the same: it is cheaper and easier to test.',
      'Use the workflow’s built-in retries for steps that can fail briefly.',
      'Grant the workflow’s service account only the roles its steps call.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('flow', 'workflows', 250, 200),
        makeNode('emb', 'embeddings', 500, 60),
        makeNode('vs', 'vectorsearch', 500, 200),
        makeNode('model', 'gemini', 500, 340),
        makeNode('iam', 'iam', 250, 400, {
          bindings: [...grant('user:asha', 'roles/workflows.invoker'), ...grant('sa:app', 'roles/aiplatform.user')],
        }),
      ],
      edges: edges(['users', 'flow'], ['flow', 'emb'], ['flow', 'vs'], ['flow', 'model']),
    },
  },
  {
    id: 'static-site',
    title: 'Static site with Cloud CDN',
    category: 'Web apps and sites',
    size: 'system',
    summary:
      'A global load balancer serves a website from a Cloud Storage bucket, with Cloud CDN caching files at the edge near users.',
    tryThis: 'Switch the CDN to a cache hit and run it from Asia: the request never reaches the bucket.',
    bestPractices: [
      'Cache static files at the edge; only cache personal or private pages if the cache key separates users.',
      'Use the Standard class for website files, which are read often.',
      'Version file names (app.3f2a.js) so new releases do not wait for old cached copies to expire.',
      'A public website bucket grants Storage Object Viewer to allUsers; here Asha’s grant stands in for that.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('cdn', 'cdn', 220, 200),
        makeNode('lb', 'lb', 400, 200),
        makeNode('site', 'storage', 600, 200),
        makeNode('iam', 'iam', 400, 380, { bindings: grant('user:asha', 'roles/storage.objectViewer') }),
      ],
      edges: edges(['users', 'cdn'], ['cdn', 'lb'], ['lb', 'site']),
    },
  },
  {
    id: 'gke-ha',
    title: 'Highly available app on GKE',
    category: 'Resilience and scale',
    size: 'system',
    summary:
      'A regional GKE cluster and a Cloud SQL instance with high availability keep serving when one zone fails.',
    tryThis: 'Take us-central1-a down, then switch the cluster to zonal and run it again.',
    bestPractices: [
      'Use regional clusters for production: the control plane and nodes span several zones.',
      'Pair a regional cluster with a highly available database, or the database becomes the single point of failure.',
      'Test failover on purpose before you need it.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('cluster', 'gke', 410, 200, { clusterType: 'regional', zone: undefined }),
        makeNode('db', 'sql', 640, 200, { ha: true }),
        makeNode('iam', 'iam', 410, 380, { bindings: grant('sa:app', 'roles/cloudsql.client') }),
      ],
      edges: edges(['users', 'lb'], ['lb', 'cluster'], ['cluster', 'db']),
    },
  },
]

export function clonePattern(id: string): Graph {
  const pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]
  return structuredClone(pattern.graph)
}
