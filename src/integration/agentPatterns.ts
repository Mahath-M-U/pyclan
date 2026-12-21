import type { FlowSettings } from './engine'

/**
 * How AI agents connect to ERP systems and clouds. Each pattern is a flow of
 * stages with the controls it needs; the flow preset, where there is one,
 * opens the simulator with the data-movement part of the design.
 */
export interface AgentStage {
  name: string
  parts: string
  what: string
}

export interface AgentPattern {
  id: string
  title: string
  summary: string
  example: string
  stages: AgentStage[]
  controls: string[]
  failures: string[]
  useWhen: string
  /** Agentic AI topic ids. */
  topics: string[]
  /** Agents page ids. */
  agents: string[]
  flow?: Partial<FlowSettings>
  /** What the simulator shows for this pattern. */
  flowNote?: string
}

export const AGENT_PATTERNS: AgentPattern[] = [
  {
    id: 'read-through-mcp',
    title: 'Agent reads ERP data through an MCP server',
    summary: 'The agent never talks to the ERP directly. A small MCP server offers a few read-only tools, such as order status or open invoices, and calls the ERP’s API as the signed-in user.',
    example: 'A sales assistant answers “Has order 4500012345 shipped?” by calling get_order_status, which reads Infor LN or SAP through its API.',
    stages: [
      { name: 'User asks', parts: 'Chat app or assistant', what: 'The user is signed in; their identity travels with every call.' },
      { name: 'Agent picks a tool', parts: 'Model + MCP client', what: 'The model chooses a read-only tool and fills its arguments.' },
      { name: 'MCP server checks and calls', parts: 'MCP server on Cloud Run, Lambda or Container Apps', what: 'Validates the arguments, checks the user may see this record, and calls the ERP API with the user’s identity rather than a shared admin account.' },
      { name: 'ERP answers', parts: 'SAP OData API or Infor LN API', what: 'The ERP applies its own authorisations and returns only the needed fields.' },
      { name: 'Agent answers', parts: 'Model', what: 'Answers from the tool result and says when the data was read.' },
    ],
    controls: ['Read-only tools; one narrow tool per question type, not a generic “run any query” tool.', 'Pass the user’s identity through to the ERP, so its authorisations apply (SAP calls this principal propagation).', 'Rate limits and a short cache in the MCP server to protect the ERP.', 'Log each call with user, tool, arguments and result size.'],
    failures: ['A shared technical user with broad rights lets any user see any record.', 'Tools that return whole records flood the context; return only the fields the answer needs.'],
    useWhen: 'People need live answers about single records: an order, an invoice, a stock level.',
    topics: ['mcp', 'tool-calling', 'guardrails'],
    agents: ['invoice-matcher'],
  },
  {
    id: 'write-with-approval',
    title: 'Agent proposes, a person approves, the integration layer posts',
    summary: 'The agent prepares a change, such as a journal entry or a purchase order, but a person approves it and the integration layer posts it through the ERP’s API with an idempotency key.',
    example: 'An accounts payable agent prepares invoice postings; a clerk approves them in a queue; the integration flow posts each one to SAP once.',
    stages: [
      { name: 'Agent prepares', parts: 'Agent with read-only tools', what: 'Builds the proposed posting and the evidence for it.' },
      { name: 'Proposal queued', parts: 'Pub/Sub, SQS or Service Bus', what: 'The proposal waits in a queue with a unique business key.' },
      { name: 'Person approves', parts: 'Approval screen or workflow', what: 'A named person approves, edits or rejects it; the approval is logged.' },
      { name: 'Integration posts', parts: 'Integration platform or API client', what: 'Posts through the ERP’s API, which runs its business checks; retries reuse the same key so nothing posts twice.' },
      { name: 'Bad ones parked', parts: 'Dead-letter queue', what: 'Postings the ERP rejects go to a dead-letter queue with the error, and someone is alerted.' },
    ],
    controls: ['The agent has no write credentials at all; only the integration layer does.', 'Idempotency key per proposal, so retries never double-post.', 'Approval limits by amount and role, set in the workflow, not in the prompt.', 'Audit trail: who approved what, when, with which evidence.'],
    failures: ['Letting the agent call the posting API “just for small amounts”. Limits belong in code and workflow.', 'Retrying a timed-out post without a key and posting twice.'],
    useWhen: 'The agent’s work ends in a financial or master-data change.',
    topics: ['guardrails', 'prompt-chaining'],
    agents: ['invoice-matcher'],
    flow: { from: 'gcp', to: 'sap', style: 'events', buffer: true, retries: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000, outage: true },
    flowNote: 'The simulator shows the posting leg: approved proposals flow from Google Cloud into SAP through a queue while SAP is down for an hour.',
  },
  {
    id: 'event-triggered',
    title: 'ERP events start the agent',
    summary: 'Instead of polling, the ERP publishes a business event (order created, delivery late, invoice blocked), a topic buffers it, and an agent worker picks it up.',
    example: 'Infor LN publishes “delivery late”; an agent checks stock and alternative suppliers and drafts a message to the buyer for approval.',
    stages: [
      { name: 'ERP publishes an event', parts: 'SAP or Infor LN business events', what: 'A small message with the record’s key and what happened.' },
      { name: 'Topic buffers it', parts: 'Pub/Sub, EventBridge or Event Grid', what: 'Holds events while workers are busy or down.' },
      { name: 'Agent worker runs', parts: 'Agent on a serverless worker', what: 'Reads the full record through read-only tools and decides what to propose.' },
      { name: 'Result goes out', parts: 'Queue, ticket or draft message', what: 'A proposal, a ticket or a draft for a person.' },
      { name: 'Failures parked', parts: 'Dead-letter topic', what: 'Events the agent cannot handle after a few tries are parked with the reason.' },
    ],
    controls: ['Process each event idempotently: the same event twice gives one result.', 'A budget per event (steps, tokens) and a daily cap, so an event storm cannot run up costs.', 'Filter events before the agent: only the types it should handle.'],
    failures: ['One agent call per record change at a million changes a day. Filter, batch or summarise first.', 'No dead-letter topic, so one bad event retries forever.'],
    useWhen: 'Something in the ERP should start work without a person asking.',
    topics: ['observability', 'routing'],
    agents: ['incident-investigator'],
    flow: { from: 'infor', to: 'gcp', style: 'events', buffer: true, retries: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 1_000_000, outage: true },
    flowNote: 'The simulator shows the event leg from Infor LN to the agent workers on Google Cloud, with an hour-long outage.',
  },
  {
    id: 'analytics-copy',
    title: 'Agent answers analytics questions from a warehouse copy',
    summary: 'For totals and trends, replicate ERP data into a cloud warehouse with change data capture and let a read-only SQL agent query the copy, never the live ERP.',
    example: 'A finance analyst asks “Which suppliers had the most blocked invoices this quarter?”; the SQL agent queries BigQuery, Redshift or Synapse.',
    stages: [
      { name: 'Replicate', parts: 'Change data capture from SAP or Infor LN', what: 'Inserts, updates and deletes flow into the warehouse within minutes.' },
      { name: 'Model the data', parts: 'Warehouse views', what: 'Business-friendly views with clear names and documented columns.' },
      { name: 'Agent queries', parts: 'SQL agent with a read-only user', what: 'Looks up tables, writes SQL, checks row counts, answers with the query shown.' },
    ],
    controls: ['Read-only database user limited to the modelled views.', 'Row limits and timeouts on the connection.', 'Mask or exclude personal data columns in the views.'],
    failures: ['Pointing the agent at the live ERP database: heavy queries slow down the business system and bypass its authorisations.', 'Raw ERP table names (such as cryptic short codes) confuse the model; give it documented views.'],
    useWhen: 'Questions need totals, filters and trends across many records.',
    topics: ['tool-calling', 'evaluation'],
    agents: ['sql-analyst', 'data-quality-checker'],
    flow: { from: 'sap', to: 'gcp', style: 'cdc', idempotent: true, auth: 'federated', network: 'private', volume: 1_000_000 },
    flowNote: 'The simulator shows the replication leg from SAP into Google Cloud.',
  },
  {
    id: 'rag-over-documents',
    title: 'RAG over ERP documents with permissions',
    summary: 'Index the documents around the ERP (contracts, specifications, attachments, procedures) in a vector index that keeps each document’s access group, and filter by it on every search.',
    example: 'A procurement assistant answers “What are the payment terms in our contract with this supplier?” and cites the clause.',
    stages: [
      { name: 'Export documents', parts: 'Document store or ERP attachments', what: 'Copy documents with their metadata: supplier, type, date, access group.' },
      { name: 'Chunk and embed', parts: 'Batch job + embedding model', what: 'Chunk by structure and store vectors with source and access group.' },
      { name: 'Search with a filter', parts: 'Vector index', what: 'Each search filters by the user’s access groups before ranking.' },
      { name: 'Answer with citations', parts: 'Model', what: 'Answers only from retrieved passages and cites document and section.' },
    ],
    controls: ['Mirror the source system’s permissions in the index and refresh them.', 'Delete vectors when the source document is deleted.', 'Keep confidential documents on the company’s approved platform.'],
    failures: ['One index with no access filter: anyone can retrieve anything.', 'Stale copies of superseded contracts. Store the version and prefer the latest.'],
    useWhen: 'Answers live in documents, not in ERP fields.',
    topics: ['rag', 'embeddings', 'security-risks'],
    agents: ['research-assistant'],
    flow: { from: 'sap', to: 'azure', style: 'batch', schedule: 'daily', auth: 'federated', network: 'private', volume: 10_000 },
    flowNote: 'The simulator shows the nightly document export from SAP into Azure.',
  },
  {
    id: 'agent-to-agent',
    title: 'Agents across companies (A2A)',
    summary: 'A buyer’s agent and a supplier’s agent exchange agreed requests, such as delivery dates or stock checks, through the A2A protocol, without seeing each other’s systems.',
    example: 'Your planning agent asks a supplier’s agent for confirmed delivery dates for open purchase orders.',
    stages: [
      { name: 'Discover', parts: 'Agent Card', what: 'The supplier publishes what its agent can do and how to authenticate.' },
      { name: 'Authenticate', parts: 'Mutual authentication', what: 'Both sides prove who they are, as with any business-to-business API.' },
      { name: 'Exchange tasks', parts: 'A2A tasks', what: 'Only the agreed request types and fields cross the boundary.' },
      { name: 'Record', parts: 'Integration log', what: 'Every request and answer is logged on both sides.' },
    ],
    controls: ['A written agreement on which data may be exchanged.', 'Treat the other agent’s answers as untrusted input: validate before use.', 'No actions on your systems from the other side; it can only answer.'],
    failures: ['Letting the other company’s agent trigger actions in your ERP.', 'Sending more data than agreed because the model added context.'],
    useWhen: 'Two companies already exchange the same information by email or portal and want to automate it.',
    topics: ['a2a', 'multi-agent', 'security-risks'],
    agents: [],
  },
]
