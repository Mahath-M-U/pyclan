import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'
import type { FlowSpec, Part } from './flowSpec'

/**
 * What each part of an AI system is called on each platform. Names come from
 * the vendor's own page, linked with the day it was read; parts that the
 * cloud explorers already describe take their name and link from there. Where
 * the pages we read name no service, the page says so instead of guessing.
 */

export type PlatformId = 'gcp' | 'aws' | 'azure' | 'sap' | 'infor'
export type PlatformChoice = 'general' | PlatformId

export const PLATFORMS: { id: PlatformChoice; name: string }[] = [
  { id: 'general', name: 'General' },
  { id: 'gcp', name: 'Google Cloud' },
  { id: 'aws', name: 'AWS' },
  { id: 'azure', name: 'Azure' },
  { id: 'sap', name: 'SAP' },
  { id: 'infor', name: 'Infor' },
]
export const platformName = (id: PlatformChoice) => PLATFORMS.find((p) => p.id === id)!.name
/** The heading over a flow, with the platform whose services it names. */
export const flowTitle = (id: PlatformChoice) => (id === 'general' ? 'How it flows' : `How it flows on ${platformName(id)}`)

/** A job that some service does, whatever it is called. */
export const ROLES = {
  model: 'language model',
  agent: 'running the agents',
  lead: 'coordinating several agents',
  tools: 'tools for agents',
  gateway: 'one gateway for AI traffic',
  router: 'choosing a model per request',
  guard: 'checks on inputs and outputs',
  mask: 'hiding personal data',
  identity: 'identity and rights',
  approval: 'waiting for a person',
  app: 'chat for employees',
  search: 'search over documents',
  vector: 'vector index',
  embed: 'embedding model',
  rerank: 're-ranking',
  graph: 'knowledge graph',
  extract: 'reading documents',
  hear: 'speech to text',
  speak: 'text to speech',
  cache: 'prompt caching',
  count: 'counting tokens',
  schema: 'fixed output format',
  tuning: 'fine-tuning',
  batch: 'batch work at a lower price',
  gpu: 'GPU servers for models',
  eval: 'testing quality',
  trace: 'traces and monitoring',
  memory: 'long-term memory',
  state: 'shared state',
  files: 'file storage',
  data: 'business data for analysis',
  code: 'running your own code',
  sandbox: 'safe place to run code',
  queue: 'work queue',
  event: 'events',
  inventory: 'list of agents and their owners',
  erp: 'business system',
} as const
export type Role = keyof typeof ROLES

export interface Service {
  name: string
  does: string
  href: string
  /** The day the vendor's page was read. Absent: a page of this site, or one that the site already links. */
  checked?: string
}

const D22 = '2026-12-22'
const D23 = '2026-12-23'
const D25 = '2026-12-25'
const s = (name: string, does: string, href: string, checked?: string): Service => ({ name, does, href, checked })

/** Jobs that the cloud explorers already cover, by component. */
export const KINDS: Partial<Record<Role, Kind>> = {
  model: 'gemini',
  agent: 'agent',
  embed: 'embeddings',
  vector: 'vectorsearch',
  extract: 'docai',
  code: 'run',
  state: 'firestore',
  files: 'storage',
  data: 'bigquery',
  queue: 'tasks',
  event: 'pubsub',
  approval: 'workflows',
}

function fromExplorer(cloud: 'gcp' | 'aws' | 'azure', catalog: Record<Kind, ComponentInfo>): Partial<Record<Role, Service>> {
  return Object.fromEntries(
    Object.entries(KINDS).map(([role, kind]) => {
      const c = catalog[kind]
      return [role, s(c.name, c.summary, `/${cloud}/learn/${kind}`)]
    }),
  )
}

const G = 'https://docs.cloud.google.com'
const B = 'https://docs.aws.amazon.com/bedrock/latest/userguide'
const C = 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide'
const M = 'https://learn.microsoft.com/en-us/azure'
const S = 'https://www.sap.com/products'
const SAP_DOCS = 'https://github.com/SAP-docs/sap-artificial-intelligence/blob/main/docs/sap-ai-core/generativeAI'
export const SAP_Q3 = 'https://news.sap.com/2026/10/ai-release-highlights-q3-2026/'
const I = 'https://www.infor.com'
const INFOR_ORCHESTRATOR = `${I}/blog/infor-agentic-orchestrator-ai-value-drivers`
export const INFOR_AGENTS = `${I}/platform/enterprise-ai/ai-agent-solutions`
export const INFOR_RELEASE = `${I}/blog/infor-industry-ai-2026-10-release`

export const SERVICES: Record<PlatformId, Partial<Record<Role, Service>>> = {
  gcp: {
    ...fromExplorer('gcp', GCP),
    lead: s('Agent Development Kit', 'An open-source framework for agents that call tools and hand work to other agents. The result runs on Agent Runtime.', `${G}/gemini/platform/build/adk`, D23),
    tools: s('Agent Gateway', 'Every call from an agent to an MCP tool or another agent passes through it, so access policies apply in one place.', `${G}/gemini/platform/govern/gateways/agent-gateway-overview`, D22),
    gateway: s('Agent Gateway', 'The controlled way in and out for agents, with access policies. Token budgets for models are in preview.', `${G}/gemini/platform/govern/policies/overview`, D22),
    guard: s('Model Armor', 'Screens prompts and answers for attacks, harmful content and sensitive data. It can also inspect tool calls at Agent Gateway.', `${G}/model-armor/overview`, D22),
    mask: s('Sensitive Data Protection', 'Finds personal data in text and masks it or swaps it for a token.', `${G}/sensitive-data-protection/docs/sensitive-data-protection-overview`, D23),
    identity: s('Agent Identity', 'Gives each agent on Agent Runtime its own identity, so it gets only the rights it needs.', `${G}/gemini/platform/scale/runtime/agent-identity`, D23),
    app: s('Gemini Enterprise', 'One place where employees search company content and use agents.', `${G}/gemini/enterprise/docs`, D22),
    search: s('RAG Engine', 'Loads, chunks and indexes your documents, and finds the passages for a question.', `${G}/gemini/platform/build/rag-engine/rag-overview`, D22),
    rerank: s('Ranking API', 'Orders a list of documents by how well each answers the question.', `${G}/generative-ai-app-builder/docs/ranking`, D22),
    graph: s('Spanner Graph', 'Stores entities and their links in a database that you can also query with SQL.', `${G}/spanner/docs/graph/overview`, D23),
    cache: s('Context caching', 'Reuses the repeated start of a prompt at a lower price.', `${G}/gemini/platform/models/capabilities/context-caching`, D22),
    count: s('Count Tokens API', 'Counts the tokens of a prompt before you send it.', `${G}/gemini/platform/models/capabilities/get-token-count`, D22),
    schema: s('Structured output', 'Makes a Gemini model answer in the JSON schema you give.', `${G}/gemini/platform/models/capabilities/control-generated-output`, D22),
    tuning: s('Gemini tuning', 'Trains a model further on your own examples.', `${G}/gemini/platform/models/capabilities/tuning`, D22),
    batch: s('Batch inference', 'Runs many prompts together from BigQuery or Cloud Storage, when nobody is waiting.', `${G}/gemini/platform/models/consumption-options/batch-inference`, D22),
    gpu: s('AI Hypercomputer', 'Google’s combination of accelerators, network and software for training and serving models.', `${G}/ai-hypercomputer/docs/overview`, D23),
    eval: s('Agent evaluation', 'Runs test cases against an agent and scores its answers and steps.', `${G}/gemini/platform/optimize/evaluation/agent-evaluation`, D23),
    trace: s('Agent observability', 'Shows metrics, traces and a map of your agents and MCP servers.', `${G}/gemini/platform/optimize/observability`, D22),
    memory: s('Memory Bank', 'Creates memories from conversations and brings them back in later sessions.', `${G}/gemini/platform/scale/memory-bank`, D22),
    hear: s('Speech-to-Text', 'Turns speech into text, also while somebody is still speaking.', `${G}/speech-to-text/docs`, D25),
    speak: s('Text-to-Speech', 'Turns text into natural-sounding speech.', `${G}/text-to-speech/docs`, D25),
    sandbox: s('Code Execution', 'Runs code that an agent wrote in an isolated sandbox.', `${G}/gemini/platform/scale/sandbox/code-execution-overview`, D23),
    inventory: s('Agent Registry', 'Registers and finds the agents and tools in your organisation.', `${G}/agent-registry/overview`, D23),
  },
  aws: {
    ...fromExplorer('aws', AWS),
    lead: s('Strands Agents', 'An open-source toolkit for agents and teams of agents. The result runs on AgentCore Runtime, which hosts other frameworks too.', 'https://strandsagents.com/latest/', D23),
    tools: s('AgentCore Gateway', 'Turns APIs and Lambda functions into MCP tools, and handles sign-in on both sides.', `${C}/gateway.html`, D22),
    gateway: s('AgentCore Gateway', 'One endpoint from agents to tools, to other agents and to models from several providers.', `${C}/gateway.html`, D22),
    router: s('Intelligent prompt routing', 'Sends each prompt to a larger or smaller model of the same family.', `${B}/prompt-routing.html`, D22),
    guard: s('Bedrock Guardrails', 'Filters harmful content, blocked topics and attacks in prompts and answers.', `${B}/guardrails.html`, D22),
    mask: s('Guardrails sensitive information filters', 'Find personal data in prompts and answers, and block or mask it.', `${B}/guardrails-sensitive-filters.html`, D23),
    identity: s('AgentCore Identity', 'Manages the identity of each agent and the credentials it uses for other systems.', `${C}/identity.html`, D22),
    app: s('AWS Quick', 'An assistant for employees that automates tasks, analyses data and does research.', 'https://docs.aws.amazon.com/quick/latest/userguide/what-is.html', D22),
    search: s('Bedrock Knowledge Bases', 'Loads, chunks and indexes your documents, and finds the passages for a question.', `${B}/knowledge-base.html`, D22),
    rerank: s('Bedrock reranker models', 'Order search results by how well each answers the question.', `${B}/rerank.html`, D22),
    graph: s('Knowledge Bases with Neptune Analytics', 'Builds a graph from your documents and uses it when it searches.', `${B}/knowledge-base-build-graphs.html`, D22),
    cache: s('Bedrock prompt caching', 'Reuses the repeated start of a prompt at a lower price.', `${B}/prompt-caching.html`, D22),
    count: s('Bedrock token counting', 'Counts the tokens of a request before you send it.', `${B}/count-tokens.html`, D22),
    schema: s('Bedrock structured outputs', 'Make the answer follow your JSON schema.', `${B}/structured-output.html`, D22),
    tuning: s('Bedrock custom models', 'Train a model further on your own examples.', `${B}/custom-models.html`, D22),
    batch: s('Bedrock batch inference', 'Runs many prompts together when nobody is waiting.', `${B}/batch-inference.html`, D22),
    gpu: s('SageMaker HyperPod', 'Clusters for training and running models that keep working when a machine fails.', 'https://docs.aws.amazon.com/sagemaker/latest/dg/sagemaker-hyperpod.html', D22),
    eval: s('AgentCore Evaluations', 'Scores how well an agent does its tasks, in tests and on live traffic.', `${C}/evaluations.html`, D22),
    trace: s('AgentCore Observability', 'Traces each step of an agent and shows it in Amazon CloudWatch.', `${C}/observability.html`, D22),
    memory: s('AgentCore Memory', 'Keeps what an agent learned in earlier conversations.', `${C}/memory.html`, D22),
    hear: s('Amazon Transcribe', 'Turns speech into text, live or from a recording.', 'https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html', D25),
    speak: s('Amazon Polly', 'Turns text into lifelike speech.', 'https://docs.aws.amazon.com/polly/latest/dg/what-is.html', D25),
    sandbox: s('AgentCore Code Interpreter', 'Runs code that an agent wrote in a sandbox.', `${C}/code-interpreter-tool.html`, D23),
    inventory: s('AWS Agent Registry', 'A catalogue where teams publish and find agents, tools and MCP servers.', `${C}/registry.html`, D23),
  },
  azure: {
    ...fromExplorer('azure', AZURE),
    lead: s('Microsoft Agent Framework', 'An open-source framework for agents and workflows with several agents. The result can run on Foundry Agent Service.', 'https://learn.microsoft.com/en-us/agent-framework/overview/', D22),
    tools: s('Foundry toolbox', 'Puts an agent’s tools behind one managed MCP endpoint, with sign-in handled centrally.', `${M}/foundry/agents/concepts/toolbox-overview`, D22),
    gateway: s('API Management AI gateway', 'Secures, limits and watches calls to models, AI APIs and MCP servers.', `${M}/api-management/genai-gateway-capabilities`, D22),
    router: s('Model router', 'Picks a model for each request, to balance quality and cost.', `${M}/foundry/openai/concepts/model-router`, D22),
    guard: s('Foundry guardrails', 'Check inputs and outputs for risks and block them. For agents, some checks are in preview.', `${M}/foundry/guardrails/guardrails-overview`, D22),
    mask: s('Azure Language PII detection', 'Finds personal data in text, so that you can mask it.', `${M}/ai-services/language-service/personally-identifiable-information/overview`, D23),
    identity: s('Microsoft Entra Agent ID', 'Gives agents their own identities, which you manage like those of people and apps.', 'https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id', D22),
    app: s('Microsoft Copilot Studio', 'Low-code building of agents, which people then use in chat.', 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio', D22),
    search: s('Foundry IQ', 'Connects agents to knowledge bases over company content, and respects who may see what.', `${M}/foundry/agents/concepts/what-is-foundry-iq`, D22),
    rerank: s('Semantic ranker', 'Re-orders the results of Azure AI Search by meaning.', `${M}/search/semantic-search-overview`, D22),
    graph: s('Graph in Microsoft Fabric', 'Models the links between business data and lets you query them.', 'https://learn.microsoft.com/en-us/fabric/graph/overview', D23),
    cache: s('Azure OpenAI prompt caching', 'Reuses the repeated start of a prompt at a lower price.', `${M}/foundry/openai/how-to/prompt-caching`, D22),
    count: s('tiktoken', 'OpenAI’s open-source tokeniser. It counts tokens in your own code, without a call to the service.', 'https://github.com/openai/tiktoken', D23),
    schema: s('Structured outputs', 'Make the answer follow your JSON schema.', `${M}/foundry/openai/how-to/structured-outputs`, D22),
    tuning: s('Foundry fine-tuning', 'Trains a model further on your own examples.', `${M}/foundry/openai/how-to/fine-tuning`, D22),
    batch: s('Azure OpenAI batch', 'Runs many prompts together when nobody is waiting.', `${M}/foundry/openai/how-to/batch`, D22),
    gpu: s('Azure Machine Learning', 'Trains, deploys and manages your own models.', `${M}/machine-learning/overview-what-is-azure-machine-learning`, D23),
    eval: s('Foundry agent evaluation', 'Scores agents with ready-made checks for quality, safety and the right use of tools.', `${M}/foundry/observability/how-to/evaluate-agent`, D22),
    trace: s('Foundry agent tracing', 'Records inputs, outputs and tool calls with OpenTelemetry.', `${M}/foundry/observability/concepts/trace-agent-concept`, D23),
    memory: s('Foundry Agent Service memory', 'Keeps what an agent learned about a user across sessions.', `${M}/foundry/agents/concepts/what-is-memory`, D22),
    hear: s('Azure Speech: speech to text', 'Turns speech into text, live or from a recording.', `${M}/ai-services/speech-service/speech-to-text`, D25),
    speak: s('Azure Speech: text to speech', 'Turns text into speech with ready or custom voices.', `${M}/ai-services/speech-service/text-to-speech`, D25),
    sandbox: s('Code Interpreter', 'Runs Python that an agent wrote in a sandbox.', `${M}/foundry/agents/how-to/tools/code-interpreter`, D23),
    inventory: s('Foundry Control Plane', 'One view of your agents, with policies and links to Microsoft Agent 365, Purview and Defender.', `${M}/foundry/control-plane/overview`, D22),
  },
  sap: {
    model: s('SAP AI Core, generative AI hub', 'One API to models from several vendors, with filtering, masking and grounding around the call.', `${SAP_DOCS}/orchestration-8d02235.md`, D23),
    agent: s('Joule Studio', 'Builds your own agents and runs them on infrastructure that SAP manages.', `${S}/artificial-intelligence/joule-studio.html`, D22),
    lead: s('Joule Assistants', 'Each assistant knows a business role and coordinates the Joule Agents that do the work.', `${S}/artificial-intelligence/ai-agents.html`, D22),
    tools: s('MCP tools in Joule Studio', 'Give agents access to SAP and other systems through MCP tools, skills and actions.', SAP_Q3, D23),
    gateway: s('AI gateway in SAP AI Agent Hub', 'Applies your rules while agents run and controls which resources they may use.', `${S}/artificial-intelligence/ai-agent-hub.html`, D23),
    guard: s('AI Core content filtering', 'Filters prompts and answers with services such as Azure Content Safety and Llama Guard.', `${SAP_DOCS}/content-filtering-f804175.md`, D23),
    mask: s('AI Core data masking', 'Replaces personal data before the model sees it. It can put the real values back in the answer.', `${SAP_DOCS}/data-masking-8b87002.md`, D23),
    identity: s('Joule agent identity', 'SAP says each agent has its own identity and can do only what the user may do.', `${S}/artificial-intelligence/ai-agents.html`, D22),
    approval: s('SAP Build Process Automation', 'Low-code workflows with approval steps, connected to SAP and other systems.', `${S}/technology-platform/process-automation.html`, D23),
    app: s('Joule', 'SAP’s assistant across its applications. People ask in plain language.', '/sap'),
    search: s('AI Core grounding', 'Splits and indexes your documents, for example from SharePoint, and finds the passages for a question.', `${SAP_DOCS}/grounding-035c455.md`, D23),
    vector: s('SAP HANA Cloud', 'One database for tables, graphs and vectors.', `${S}/data-cloud/hana.html`, D23),
    embed: s('AI Core embeddings', 'One API to embedding models, with masking if you want it.', `${SAP_DOCS}/embeddings-67fdf29.md`, D23),
    graph: s('SAP Knowledge Graph', 'Links SAP business objects and processes, so agents know how they belong together.', `${S}/artificial-intelligence/knowledge-graph.html`, D23),
    extract: s('SAP Document AI', 'Reads invoices, orders and other business documents and matches them with SAP data.', `${S}/artificial-intelligence/document-ai.html`, D23),
    cache: s('AI Core prompt caching', 'You mark the repeated part for Claude and Nova models. For OpenAI and Gemini models it is on by default.', `${SAP_DOCS}/prompt-caching-77118d6.md`, D23),
    schema: s('AI Core structured output', 'Makes the answer follow your schema.', `${SAP_DOCS}/structured-output-550409d.md`, D23),
    batch: s('AI Core batch consumption', 'Runs many model requests in the background at a lower cost.', `${SAP_DOCS}/batch-consumption-e6a5a0e.md`, D23),
    gpu: s('SAP AI Core model hosting', 'Runs your own models on GPU servers that grow and shrink with demand.', `${S}/artificial-intelligence/ai-core.html`, D22),
    eval: s('AI Core evaluations', 'Compares models and prompts on your own test data.', `${SAP_DOCS}/evaluations-14699b0.md`, D23),
    trace: s('SAP AI Agent Hub', 'Shows how agents perform, what they cost and who owns them.', `${S}/artificial-intelligence/ai-agent-hub.html`, D23),
    inventory: s('SAP AI Agent Hub', 'A register of agents, models and MCP servers from SAP and other vendors.', `${S}/artificial-intelligence/ai-agent-hub.html`, D23),
    state: s('SAP HANA Cloud', 'One database for tables, graphs and vectors.', `${S}/data-cloud/hana.html`, D23),
    data: s('SAP Business Data Cloud', 'SAP data with its business meaning, ready for agents and reports.', `${S}/artificial-intelligence/ai-agents.html`, D22),
    files: s('SAP Document Management Service', 'Stores business documents. AI Core grounding can index them.', `${SAP_DOCS}/grounding-035c455.md`, D23),
    code: s('App on SAP BTP', 'Your own code beside the ERP, so the SAP core stays unchanged.', 'https://architecture.learning.sap.com/docs/golden-path/ai-golden-path/build-and-deliver/build-ai-agents'),
    queue: s('SAP Integration Suite', 'Moves messages, events and API calls between SAP and other systems.', `${S}/technology-platform/integration-suite.html`, D23),
    event: s('SAP Integration Suite', 'Moves messages, events and API calls between SAP and other systems.', `${S}/technology-platform/integration-suite.html`, D23),
    erp: s('SAP S/4HANA', 'Holds the orders, invoices and postings, and applies its own checks to every change.', '/sap'),
  },
  infor: {
    model: s('Models through Amazon Bedrock', 'Infor chooses the models behind its agents and runs them through Amazon Bedrock.', INFOR_AGENTS, D22),
    agent: s('Infor Agent Factory', 'Builds, tests and deploys your own agents beside the ready-made Industry AI Agents.', INFOR_AGENTS, D22),
    lead: s('Infor Agentic Orchestrator', 'A Supervisor Agent directs task agents, checks each step and keeps the context.', INFOR_ORCHESTRATOR, D22),
    tools: s('MCP connectors in ION API Gateway', 'Turn Infor and other APIs into MCP tools for agents.', INFOR_ORCHESTRATOR, D22),
    guard: s('Supervisor Agent checks', 'Validate each step and ask when something is unclear.', INFOR_ORCHESTRATOR, D22),
    approval: s('Supervisor Agent confirmation', 'Asks the user to confirm before a sensitive action. ION workflows can add formal approvals.', INFOR_ORCHESTRATOR, D22),
    identity: s('Infor OS users and roles', 'Single sign-on, users and roles for every Infor app.', '/infor'),
    app: s('Infor GenAI Assistant', 'One chat for Infor applications, processes and agents.', INFOR_RELEASE, D22),
    extract: s('Infor Enterprise Automation', 'Ready-made automations that capture invoices and other documents.', `${I}/platform/enterprise-automation`, D22),
    eval: s('Evaluation Framework', 'Compares what an agent did with what it should have done.', INFOR_ORCHESTRATOR, D22),
    trace: s('Agent observability', 'Shows an agent’s reasoning while it works, in what Infor calls Inline Thoughts.', INFOR_ORCHESTRATOR, D22),
    inventory: s('Infor GRC', 'Governs AI projects next to other business risks.', INFOR_RELEASE, D22),
    data: s('Infor Data Fabric', 'Copies of business data from Infor apps, ready for agents and reports.', '/infor'),
    files: s('Infor Document Management', 'Stores invoices, drawings and certificates, linked to LN records.', '/infor'),
    code: s('Infor Mongoose', 'Low-code apps and business logic outside the LN core.', '/infor'),
    queue: s('Infor ION', 'Moves business documents between Infor and other systems, and starts workflows.', '/infor'),
    event: s('Infor ION', 'Moves business documents between Infor and other systems, and starts workflows.', '/infor'),
    erp: s('Infor LN', 'Holds the orders, stock and postings, and applies its own checks to every change.', '/infor'),
  },
}

/* ------------------------------------------------------------------ From a part of a diagram to a job */

/** Parts whose name says more than their kind does. Null: nothing to buy or set up. */
const NAMED: Record<string, Role | null> = {
  'Embedding model': 'embed',
  'Re-ranker': 'rerank',
  'Re-rank': 'rerank',
  'Keywords (BM25)': 'search',
  'Meaning (vectors)': 'vector',
  'Document index': 'vector',
  'Knowledge graph': 'graph',
  'JSON schema': 'schema',
  'Schema check': 'schema',
  'Token count': 'count',
  'Token budget': 'count',
  'AI gateway': 'gateway',
  'Small model first': 'router',
  'Model routing': 'router',
  'Batch service': 'batch',
  'Tuning job': 'tuning',
  'Large cluster': 'gpu',
  'GPU servers': 'gpu',
  'Own models': 'gpu',
  'Memory store': 'memory',
  'Find memories': 'memory',
  'Save with a date': 'memory',
  Lessons: 'memory',
  Notes: 'memory',
  Sandbox: 'sandbox',
  'Speech to text': 'hear',
  'Text to speech': 'speak',
  'Attack tests': 'eval',
  'Did it get through?': null,
  'Only SELECT, one query': null,
  'Read-only role': null,
  'Run script': 'sandbox',
  'Mask data': 'mask',
  Unmask: 'mask',
  'Agent inventory': 'inventory',
  'AI inventory': 'inventory',
  Event: 'event',
  'AI assistant': 'app',
  'Chat window': 'app',
  'Business apps': 'app',
  'Contract store': 'search',
  'Retrieved text': 'search',
  'Test set': 'eval',
  'Test service': 'eval',
  Dashboards: 'trace',
  Alerts: 'trace',
  Approver: 'approval',
  Accountant: 'approval',
  Buyer: 'approval',
  API: 'tools',
  'Master data': 'erp',
  Checkpoint: 'state',
  'ERP rights': 'identity',
  'Plant map': 'graph',
  'Limits and approval': 'approval',
  // Checks that are ordinary rules, not a content filter.
  'Check in code': 'code',
  'Citation check': 'code',
  'Done or limit': 'code',
  Validate: 'code',
  'Check the reply': 'code',
  'Covered?': 'code',
  'Uncertain?': 'code',
  'Accounting rules': 'code',
  // Several systems at once, or someone else's.
  'SAP and Infor LN': null,
  'SAP, Infor LN, CRM': null,
  'Supplier’s ERP': null,
  'Supplier’s agent': null,
  'SAP agent': null,
  'Infor LN agent': null,
  'Orders API': null,
  'RPA robot': null,
  // Machines and rules of the data centre itself.
  'Job scheduler': null,
  'Drain server': null,
  'Restart job': null,
  'Test runs': null,
  'Required controls': null,
  'Keep or drop?': null,
  'Known contact?': null,
  'Send once': null,
  Board: null,
  Evidence: 'files',
  'Large files': 'files',
  'Clean data': 'files',
  'Training set': 'files',
  'Hidden test set': 'files',
  'Read document': 'extract',
  'Extract fields': 'extract',
  'Extract offers': 'extract',
  'Extract lines': 'extract',
  'Extract order': 'extract',
  'Read with vision': 'model',
  // Inside a model, or only a step in your own code or text.
  Vocabulary: null,
  'Token vectors': null,
  Position: null,
  Attention: null,
  'Feed-forward or experts': null,
  'Next layer': null,
  'Model scores': null,
  'Run again': null,
  'Normalise text': null,
  'Miss: process, store': null,
  'KV cache memory': null,
  'Running batch': null,
  'Quantised model': null,
  'Draft model': null,
  'Thinking tokens': null,
  Vectors: null,
  Clusters: null,
  Metadata: null,
  'Current chat': null,
  'Recent history': null,
  'Case data': null,
  'Retention rules': null,
  'Untrusted text': null,
  'Own order?': null,
  'Post once': null,
  'Unique key': null,
}

const BY_KIND: Partial<Record<Part[0], Role>> = {
  model: 'model',
  agent: 'agent',
  lead: 'lead',
  tool: 'tools',
  code: 'code',
  server: 'code',
  data: 'data',
  memory: 'state',
  cache: 'cache',
  vector: 'vector',
  search: 'search',
  log: 'trace',
  queue: 'queue',
  key: 'identity',
  erp: 'erp',
}

/** Kinds that need a service only when they stand for the topic they link to. */
const BY_TOPIC: Record<string, Role> = {
  'gate guardrails': 'guard',
  'gate security-risks': 'guard',
  'gate data-privacy': 'mask',
  'gate evaluation': 'eval',
  'score evaluation': 'eval',
  'score hybrid-search': 'rerank',
  'human guardrails': 'approval',
  'code embeddings': 'embed',
  'code computer-use': 'sandbox',
  'memory memory': 'memory',
  'router model-cascade': 'router',
  'data governance': 'inventory',
}

export function roleOf([kind, name, topic]: Part): Role | undefined {
  const named = NAMED[name]
  if (named !== undefined) return named ?? undefined
  return BY_TOPIC[`${kind} ${topic}`] ?? BY_KIND[kind]
}

/** The service behind a part. People, documents and systems outside the flow keep only their own name. */
export function serviceFor(platform: PlatformChoice, part: Part, outside: boolean): Service | undefined {
  if (platform === 'general') return undefined
  const role = roleOf(part)
  if (!role || (outside && role !== 'erp')) return undefined
  return SERVICES[platform][role]
}

/** Jobs a topic is about, even when its diagram shows no such part. */
const TOPIC_ROLES: Record<string, Role[]> = {
  tokenizer: ['count'],
  training: ['gpu'],
  'context-and-tokens': ['count'],
  prompting: ['eval'],
  'structured-output': ['schema'],
  'long-context': ['count'],
  'prompt-caching': ['cache'],
  cag: ['cache'],
  embeddings: ['embed'],
  'graph-rag': ['graph'],
  'hybrid-search': ['rerank'],
  'fine-tuning': ['tuning'],
  memory: ['memory'],
  'computer-use': ['sandbox'],
  a2a: ['agent'],
  cost: ['cache', 'batch'],
  latency: ['cache'],
  'model-cascade': ['router'],
  evaluation: ['eval'],
  serving: ['gpu'],
  'data-privacy': ['mask'],
  governance: ['inventory'],
  observability: ['trace'],
}

export interface Used {
  service: Service
  /** The first job it is used for, which chooses its icon. */
  role: Role
  /** The parts of the diagram, or the jobs, it is used for. */
  for: string[]
}

export interface Stack {
  used: Used[]
  /** Jobs for which we found no service. */
  missing: string[]
  /** The flow happens inside the model, so there is nothing else to choose. */
  inside: boolean
}

/** Every service a flow needs on a platform. */
export function stackOf(platform: PlatformId, spec: FlowSpec, topic?: string): Stack {
  const parts: [Part, boolean][] = [...spec.start.map((p): [Part, boolean] => [p, true]), ...spec.stages.flatMap((x) => x.parts.map((p): [Part, boolean] => [p, false])), ...spec.end.map((p): [Part, boolean] => [p, true])]
  const jobs: [Role, string][] = (TOPIC_ROLES[topic ?? ''] ?? []).map((r) => [r, ROLES[r]])
  for (const [part, outside] of parts) {
    const role = roleOf(part)
    if (!role || (role === 'erp' ? platform !== 'sap' && platform !== 'infor' : outside)) continue
    jobs.push([role, part[1]])
  }
  const inside = !jobs.length
  if (inside) jobs.push(['model', ROLES.model])
  const used = new Map<string, Used>()
  const missing: string[] = []
  for (const [role, what] of jobs) {
    const service = SERVICES[platform][role]
    if (!service) {
      if (!missing.includes(ROLES[role])) missing.push(ROLES[role])
      continue
    }
    const entry = used.get(service.name) ?? { service, role, for: [] }
    if (!entry.for.includes(what)) entry.for.push(what)
    used.set(service.name, entry)
  }
  return { used: [...used.values()], missing, inside }
}

/** The jobs behind each method of the chooser. */
const METHOD_ROLES: Record<string, Role[]> = {
  'long-context': ['model', 'count', 'files'],
  cag: ['model', 'cache', 'files'],
  rag: ['search', 'vector', 'embed', 'rerank'],
  tools: ['agent', 'tools', 'identity', 'approval'],
  'fine-tuning': ['tuning', 'eval'],
}

export function methodStack(platform: PlatformId, method: string): { services: Service[]; missing: string[] } {
  const roles = METHOD_ROLES[method]
  const found = roles.flatMap((r) => SERVICES[platform][r] ?? [])
  return { services: [...new Map(found.map((x) => [x.name, x])).values()], missing: roles.filter((r) => !SERVICES[platform][r]).map((r) => ROLES[r]) }
}
