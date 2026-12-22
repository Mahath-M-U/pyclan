import { grant } from '../../explorer/platform'
import type { Pattern } from '../../explorer/platform'
import type { Graph, SimEdge } from '../../explorer/types'
import { makeNode } from './catalog'

/**
 * Starting architectures on AWS. They mirror the Google Cloud designs so the
 * two platforms can be compared, using each platform's own services and
 * access model.
 */

function edges(...pairs: [string, string][]): SimEdge[] {
  return pairs.map(([from, to]) => ({ id: `${from}->${to}`, from, to }))
}

/** A function URL with IAM auth needs both of these actions since October 2025. */
const INVOKE_URL = ['lambda:InvokeFunctionUrl', 'lambda:InvokeFunction']

export const PATTERNS: Pattern[] = [
  {
    id: 'rag-chatbot',
    title: 'RAG chatbot',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'A Lambda function embeds the question with Titan, finds the closest passages in OpenSearch Serverless and asks a Bedrock model to answer only from them, with citations.',
    tryThis: 'Run it as Ben, who has no access, then remove OpenSearch Serverless and watch the answer lose its grounding.',
    bestPractices: [
      'Embed documents and questions with the same model, or their vectors cannot be compared.',
      'Keep the source text and its location with each vector, so answers can cite where they came from.',
      'Let the function run as its own IAM role with only bedrock:InvokeModel and aoss:APIAccessAll, scoped to the model and collection it uses.',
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
          bindings: [...grant('user:asha', ...INVOKE_URL), ...grant('sa:app', 'bedrock:InvokeModel', 'aoss:APIAccessAll')],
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
      'An agent on AgentCore Runtime asks a Bedrock model which tools to call, queries Athena for sales data, then writes the answer from the rows.',
    tryThis: 'Remove glue:GetTable from the app role and run it again: the tool call fails and the agent has to answer without it.',
    bestPractices: [
      'Give the agent’s execution role only the actions its tools call: a reporting agent needs to read data, not write it.',
      'The model only requests tool calls; your code runs them, so validate the input before running a tool.',
      'Return tool errors to the model as results, so it can explain what it could not do instead of guessing.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'functions', 230, 200, { minInstances: 1 }),
        makeNode('agent', 'agent', 430, 200),
        makeNode('model', 'gemini', 660, 90),
        makeNode('athena', 'bigquery', 660, 300),
        makeNode('iam', 'iam', 230, 400, {
          bindings: [
            ...grant('user:asha', ...INVOKE_URL),
            ...grant('sa:app', 'bedrock-agentcore:InvokeAgentRuntime', 'bedrock:InvokeModel', 'athena:StartQueryExecution', 'glue:GetTable', 's3:GetObject'),
          ],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'agent'], ['agent', 'model'], ['agent', 'athena']),
    },
  },
  {
    id: 'multi-agent',
    title: 'Multi-agent team',
    category: 'AI agents',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'An orchestrator agent delegates to a research agent (RAG over documents) and an analytics agent (Athena), then combines their results.',
    tryThis: 'Switch on failure for the model to see throttling stop the whole team, then compare small and large model response times.',
    bestPractices: [
      'Split agents by job (research, analytics) so each has a short prompt and only the tools it needs.',
      'Every extra agent adds model calls, latency and cost; start with one agent and split only when it struggles.',
      'Plan for throttling: one refused model call can stop the whole team.',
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
        makeNode('athena', 'bigquery', 800, 340),
        makeNode('iam', 'iam', 200, 420, {
          bindings: [
            ...grant('user:asha', ...INVOKE_URL),
            ...grant('sa:app', 'bedrock-agentcore:InvokeAgentRuntime', 'bedrock:InvokeModel', 'aoss:APIAccessAll', 'athena:StartQueryExecution', 'glue:GetTable', 's3:GetObject'),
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
        ['analytics', 'athena'],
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
      'Uploading a PDF to S3 sends an event notification to SNS. A Lambda function reads the file, extracts text with Textract, embeds the chunks and adds them to OpenSearch Serverless.',
    tryThis: 'Switch on failure for Textract and watch Lambda retry the event twice, a minute and then two minutes apart.',
    bestPractices: [
      'Process uploads asynchronously: the uploader should not wait for parsing and embedding.',
      'Make the handler safe to run twice: Lambda retries failed asynchronous events, and events can arrive more than once.',
      'Send events that still fail to a dead-letter queue or on-failure destination so they are not lost.',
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
            ...grant('user:asha', 's3:PutObject'),
            ...grant('sa:app', 's3:GetObject', 'textract:AnalyzeDocument', 'bedrock:InvokeModel', 'aoss:APIAccessAll'),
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
      'An Application Load Balancer sends users to an ECS service, which reads its database credentials from Secrets Manager and queries RDS.',
    tryThis: 'Take us-east-1a down, then turn on Multi-AZ for RDS and run it again.',
    bestPractices: [
      'Keep database credentials in Secrets Manager and read them at start-up, never in code or images.',
      'Turn on Multi-AZ for production: AWS says failover typically takes 60–120 seconds instead of an outage.',
      'Give the load balancer and the ECS service subnets in at least two Availability Zones.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('app', 'run', 400, 200),
        makeNode('secret', 'secret', 620, 90),
        makeNode('db', 'sql', 620, 300),
        makeNode('iam', 'iam', 400, 400, { bindings: grant('sa:app', 'secretsmanager:GetSecretValue', 'rds-db:connect') }),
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
    summary: 'A Lambda API checks ElastiCache first and only queries RDS on a cache miss, reading the database credentials from Secrets Manager.',
    tryThis: 'Set the cache to a hit and compare the response time, then take the cache’s AZ down with and without a replica.',
    bestPractices: [
      'Treat the cache as optional: if it is down, the API should still answer from the database.',
      'Add a replica in another AZ and turn on Multi-AZ for caches the app depends on.',
      'Set an expiry on cached values so stale data ages out.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('api', 'functions', 240, 200, { minInstances: 1 }),
        makeNode('cache', 'memorystore', 480, 60),
        makeNode('secret', 'secret', 480, 200),
        makeNode('db', 'sql', 480, 340),
        makeNode('iam', 'iam', 240, 400, {
          bindings: [...grant('user:asha', ...INVOKE_URL), ...grant('sa:app', 'secretsmanager:GetSecretValue', 'rds-db:connect')],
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
      'The chat API accepts a request at once and sends a message to SQS. A worker function calls Bedrock at a controlled rate, and a failed message reappears after the visibility timeout.',
    tryThis: 'Switch on failure for the model: the user still gets an immediate answer, and the retries happen in the background, 30 seconds apart.',
    bestPractices: [
      'Use a queue when the caller does not need the result straight away, such as reports or long generations.',
      'Set the visibility timeout longer than the worker’s processing time, or messages are processed twice.',
      'Add a dead-letter queue so messages that keep failing are set aside.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 30, 200),
        makeNode('api', 'functions', 210, 200, { minInstances: 1 }),
        makeNode('queue', 'tasks', 410, 200),
        makeNode('worker', 'functions', 600, 200, { auth: 'public', minInstances: 0 }),
        makeNode('model', 'gemini', 800, 200),
        makeNode('iam', 'iam', 410, 400, {
          bindings: [...grant('user:asha', ...INVOKE_URL), ...grant('sa:app', 'sqs:SendMessage', 'bedrock:InvokeModel')],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'queue'], ['queue', 'worker'], ['worker', 'model']),
    },
  },
  {
    id: 'fan-out',
    title: 'Fan out events with SNS',
    category: 'Events and workflows',
    size: 'system',
    summary:
      'An orders API publishes one message to SNS; two subscribed functions handle it independently: one saves it to DynamoDB, one makes it available to Athena for reporting.',
    tryThis: 'Make the reporting function fail and watch the other one finish while Lambda retries the failing event.',
    bestPractices: [
      'Give each consumer its own subscription so a slow or failing one does not hold up the others.',
      'Put an SQS queue between SNS and a consumer when it needs buffering or its own retry pace.',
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
        makeNode('athena', 'bigquery', 830, 310),
        makeNode('iam', 'iam', 210, 400, {
          bindings: [
            ...grant('user:asha', ...INVOKE_URL),
            ...grant('sa:app', 'sns:Publish', 'dynamodb:Query', 'dynamodb:PutItem', 'athena:StartQueryExecution', 'glue:GetTable', 's3:GetObject'),
          ],
        }),
      ],
      edges: edges(['users', 'api'], ['api', 'topic'], ['topic', 'saver'], ['topic', 'reporter'], ['saver', 'store'], ['reporter', 'athena']),
    },
  },
  {
    id: 'workflow-rag',
    title: 'RAG pipeline with Step Functions',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary:
      'A Step Functions state machine runs fixed steps in order (embed the question, search, then generate). Use it when the path never changes; use an agent when the model should choose.',
    tryThis: 'Compare this with the RAG chatbot: same steps, but the order lives in the state machine instead of your code.',
    bestPractices: [
      'Prefer a fixed workflow over an agent when the steps are always the same: it is cheaper and easier to test.',
      'Use the state machine’s Retry and Catch fields for steps that can fail briefly.',
      'Grant the state machine’s execution role only the actions its steps call.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('flow', 'workflows', 250, 200),
        makeNode('emb', 'embeddings', 500, 60),
        makeNode('vs', 'vectorsearch', 500, 200),
        makeNode('model', 'gemini', 500, 340),
        makeNode('iam', 'iam', 250, 400, {
          bindings: [...grant('user:asha', 'states:StartExecution'), ...grant('sa:app', 'bedrock:InvokeModel', 'aoss:APIAccessAll')],
        }),
      ],
      edges: edges(['users', 'flow'], ['flow', 'emb'], ['flow', 'vs'], ['flow', 'model']),
    },
  },
  {
    id: 'static-site',
    title: 'Static site with CloudFront',
    category: 'Web apps and sites',
    size: 'system',
    summary: 'CloudFront serves a website from a private S3 bucket, caching files at edge locations near users.',
    tryThis: 'Switch CloudFront to a cache hit and run it from Asia: the request never reaches the bucket.',
    bestPractices: [
      'Keep the bucket private and let only CloudFront read it, through origin access control and a bucket policy.',
      'Use S3 Standard for website files, which are read often.',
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
    title: 'Highly available app on EKS',
    category: 'Resilience and scale',
    size: 'system',
    summary: 'An EKS cluster with nodes in several Availability Zones and a Multi-AZ RDS database keep serving when one AZ fails.',
    tryThis: 'Take us-east-1a down, then put the nodes in one AZ and run it again.',
    bestPractices: [
      'Spread node groups across AZs: the control plane already spans three, but your pods run on your nodes.',
      'Pair a multi-AZ cluster with a Multi-AZ database, or the database becomes the single point of failure.',
      'Test failover on purpose before you need it.',
    ],
    graph: {
      nodes: [
        makeNode('users', 'client', 40, 200),
        makeNode('lb', 'lb', 220, 200),
        makeNode('cluster', 'gke', 410, 200, { clusterType: 'regional', zone: undefined }),
        makeNode('db', 'sql', 640, 200, { ha: true }),
        makeNode('iam', 'iam', 410, 380, { bindings: grant('sa:app', 'rds-db:connect') }),
      ],
      edges: edges(['users', 'lb'], ['lb', 'cluster'], ['cluster', 'db']),
    },
  },
]

export function clonePattern(id: string): Graph {
  const pattern = PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]
  return structuredClone(pattern.graph)
}
