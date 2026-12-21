import { CATALOG } from './catalog'
import type { Binding, Graph, Kind, NodeConfig, PrincipalId, RoleId, SimEdge, SimNode } from './types'

/**
 * Starting architectures. Each one is a small, documented pattern that the
 * simulator can run straight away; the user can then change it.
 */

export interface Pattern {
  id: string
  title: string
  agentic: boolean
  summary: string
  /** What to try once it runs. */
  tryThis: string
  graph: Graph
}

export function makeNode(id: string, kind: Kind, x: number, y: number, config: NodeConfig = {}): SimNode {
  return { id, kind, x, y, config: { ...structuredClone(CATALOG[kind].defaultConfig), ...config } }
}

export function grant(principal: PrincipalId, ...roles: RoleId[]): Binding[] {
  return roles.map((role) => ({ principal, role }))
}

function edges(...pairs: [string, string][]): SimEdge[] {
  return pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))
}

export const PATTERNS: Pattern[] = [
  {
    id: 'rag-chatbot',
    title: 'RAG chatbot',
    agentic: true,
    summary:
      'A chat service embeds the question, finds the closest passages in Vector Search and asks Gemini to answer only from them, with citations.',
    tryThis: 'Run it as Ben, who has no access, then remove Vector Search and watch the answer lose its grounding.',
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
    agentic: true,
    summary:
      'An agent on Agent Runtime asks Gemini which tools to call, queries BigQuery for sales data, then writes the answer from the rows.',
    tryThis: 'Revoke BigQuery Data Viewer from the app service account and run it again: the tool call fails and the agent has to answer without it.',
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
    agentic: true,
    summary:
      'An orchestrator agent delegates to a research agent (RAG over documents) and an analytics agent (BigQuery), then combines their results.',
    tryThis: 'Switch on failure for the model to see a rate limit stop the whole team, then compare Flash and Pro response times.',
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
    agentic: true,
    summary:
      'Uploading a PDF to Cloud Storage sends a Pub/Sub notification. A Cloud Run service reads the file, extracts text with Document AI, embeds the chunks and adds them to Vector Search.',
    tryThis: 'Switch on failure for Document AI, then change the Pub/Sub retry policy from immediate to backoff and compare the retries.',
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
    agentic: false,
    summary:
      'A load balancer sends users to a Cloud Run service, which reads its database password from Secret Manager and queries Cloud SQL.',
    tryThis: 'Take zone us-central1-a down, then turn on high availability for Cloud SQL and run it again.',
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
]

export function clonePattern(id: string): Graph {
  const pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]
  return structuredClone(pattern.graph)
}
