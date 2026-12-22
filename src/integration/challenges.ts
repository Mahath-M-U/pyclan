import { DEFAULT_FLOW } from './engine'
import type { FlowResult, FlowSettings } from './engine'

/** Integration cases: change what you may change until every check passes. */
export interface IntegrationCase {
  id: string
  tab: 'Stories' | 'Fix it'
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  start: FlowSettings
  editable: (keyof FlowSettings)[]
  checks: { label: string; hint: string; test: (r: FlowResult, s: FlowSettings) => boolean }[]
  /** What to remember, shown once the case is solved. */
  takeaway: string
}

export const CASES: IntegrationCase[] = [
  {
    id: 'sap-analytics',
    tab: 'Stories',
    level: 'Beginner',
    title: 'Finance wants SAP sales in BigQuery within minutes',
    brief: 'The finance team reports on yesterday’s data. They want SAP sales orders in BigQuery within a few minutes of being saved, including changes and deletions.',
    start: { ...DEFAULT_FLOW, from: 'sap', to: 'gcp', style: 'batch', schedule: 'daily', network: 'private', auth: 'federated' },
    takeaway: 'Reporting that must include updates and deletes points to change data capture. A faster batch still copies only what each run finds.',
    editable: ['style', 'schedule'],
    checks: [
      { label: 'Data arrives within a few minutes', hint: 'Which style copies changes as they happen?', test: (r) => r.facts.freshMinutes <= 5 },
      { label: 'Updates and deletes are carried too', hint: 'Change data capture applies inserts, updates and deletes.', test: (_r, s) => s.style === 'cdc' },
    ],
  },
  {
    id: 'outage',
    tab: 'Fix it',
    level: 'Beginner',
    title: 'Orders vanish when the warehouse system is down',
    brief: 'Infor LN sends each shipment to a cloud service by direct API call. Last week the service was down for an hour and shipments disappeared. Make sure nothing is lost next time.',
    start: { ...DEFAULT_FLOW, from: 'infor', to: 'gcp', style: 'api', outage: true, network: 'private', auth: 'federated' },
    takeaway: 'A direct call has nowhere to wait. A queue or topic keeps the message, an idempotent receiver makes a second delivery harmless, and a dead-letter queue catches what can never succeed.',
    editable: ['style', 'buffer', 'retries', 'deadLetter', 'idempotent'],
    checks: [
      { label: 'No records lost in the outage', hint: 'Put something between the systems that holds messages while the target is down.', test: (r) => r.facts.lossless },
      { label: 'No duplicates when they are delivered', hint: 'What makes a repeated message harmless?', test: (r) => r.facts.noDuplicates },
      { label: 'Messages that can never succeed are parked', hint: 'Bad messages need somewhere to go.', test: (_r, s) => s.deadLetter },
    ],
  },
  {
    id: 'keys',
    tab: 'Fix it',
    level: 'Beginner',
    title: 'A key in the pipeline',
    brief: 'An AWS job uploads files into Google Cloud using a service account key stored as a pipeline secret. Security wants the key gone.',
    start: { ...DEFAULT_FLOW, from: 'aws', to: 'gcp', style: 'batch', auth: 'keys', network: 'internet', schedule: 'hourly' },
    takeaway: 'A key that does not exist cannot leak. Federation lets the job prove who it is and get credentials that expire on their own.',
    editable: ['auth'],
    checks: [{ label: 'No long-lived keys', hint: 'Google Cloud can trust AWS as an identity provider.', test: (_r, s) => s.auth === 'federated' }],
  },
  {
    id: 'erp-network',
    tab: 'Fix it',
    level: 'Intermediate',
    title: 'ERP data on the open internet',
    brief: 'SAP replicates financial postings to Azure over the internet, with keys. Audit flagged both. Fix the flow without changing how it replicates.',
    start: { ...DEFAULT_FLOW, from: 'sap', to: 'azure', style: 'cdc', auth: 'keys', network: 'internet' },
    takeaway: 'Identity and network are separate controls. One decides who may call, the other which road the data takes, and ERP data normally needs both.',
    editable: ['auth', 'network'],
    checks: [{ label: 'Secured: federated identity and a private network', hint: 'Two settings: who it runs as, and which network it uses.', test: (r) => r.facts.secure }],
  },
  {
    id: 'rate-limits',
    tab: 'Stories',
    level: 'Intermediate',
    title: 'A million calls a day',
    brief: 'A partner portal on AWS calls SAP’s API once for every price change, about a million a day, and SAP’s team complains about the load. Keep the data within a minute but stop the call storm.',
    start: { ...DEFAULT_FLOW, from: 'aws', to: 'sap', style: 'api', volume: 1_000_000, network: 'private', auth: 'federated' },
    takeaway: 'The volume did not change; the shape of the load did. A queue or topic lets the receiver work at its own pace instead of answering every caller at once.',
    editable: ['style', 'buffer'],
    checks: [
      { label: 'No call-per-record warning', hint: 'Add a queue that sends at a steady rate, or publish events.', test: (r) => !r.findings.some((f) => f.title === 'Call-per-record at high volume') },
      { label: 'Data within about a minute', hint: 'A nightly batch is too slow here.', test: (r) => r.facts.freshMinutes <= 1 },
      { label: 'Do not replicate into SAP', hint: 'Writes into an ERP go through its APIs.', test: (_r, s) => s.style !== 'cdc' },
    ],
  },
  {
    id: 'full-design',
    tab: 'Stories',
    level: 'Advanced',
    title: 'A flow you would sign off',
    brief: 'Design an Infor LN to Azure flow for 50 million records a day that loses nothing during an hour-long outage, never duplicates, parks bad messages, and passes security review.',
    start: { ...DEFAULT_FLOW, from: 'infor', to: 'azure', style: 'api', volume: 50_000_000, outage: true },
    takeaway: 'Reliable flows combine small parts: somewhere to wait, a receiver that tolerates repeats, a place for bad messages, short-lived identity and a private route.',
    editable: ['style', 'buffer', 'deadLetter', 'idempotent', 'retries', 'auth', 'network', 'schedule'],
    checks: [
      { label: 'Nothing lost', hint: 'Buffer between the systems.', test: (r) => r.facts.lossless },
      { label: 'No duplicates', hint: 'Idempotent receiver.', test: (r) => r.facts.noDuplicates },
      { label: 'Bad messages parked', hint: 'Dead-letter queue.', test: (_r, s) => s.deadLetter },
      { label: 'Secure', hint: 'Federated identity and a private network.', test: (r) => r.facts.secure },
      { label: 'No warnings left', hint: 'Read the findings.', test: (r) => !r.findings.some((f) => f.level !== 'good') },
    ],
  },
  {
    id: 'agent-posts',
    tab: 'Stories',
    level: 'Intermediate',
    title: 'An agent that posts journal entries into SAP',
    brief: 'An AI agent on Google Cloud prepares month-end journal entries. The first design copies them straight into SAP’s tables. Redesign the posting leg so SAP runs its checks, a timeout never posts an entry twice, and nothing is lost while SAP is down.',
    start: { ...DEFAULT_FLOW, from: 'gcp', to: 'sap', style: 'cdc', volume: 10_000, outage: true, network: 'private', auth: 'federated' },
    takeaway: 'An agent’s write is still a business posting. Send it through the API so SAP’s checks run, with a key per entry so a retry cannot post it twice.',
    editable: ['style', 'buffer', 'retries', 'idempotent', 'deadLetter'],
    checks: [
      { label: 'Posts through SAP’s APIs, not its tables', hint: 'Writes into an ERP go through its APIs or integration platform.', test: (_r, s) => s.style !== 'cdc' },
      { label: 'Nothing lost while SAP is down', hint: 'Queue the approved entries.', test: (r) => r.facts.lossless },
      { label: 'A retry never posts twice', hint: 'Give each entry a key the receiver checks.', test: (r) => r.facts.noDuplicates },
      { label: 'Rejected entries are parked for a person', hint: 'Where do entries SAP refuses go?', test: (_r, s) => s.deadLetter },
    ],
  },
  {
    id: 'agent-events',
    tab: 'Stories',
    level: 'Intermediate',
    title: 'Start an agent on every late delivery',
    brief: 'Infor LN calls an agent service directly each time a delivery date changes, about a million times a day. Calls fail when the agent service scales down, and the Infor LN team complains about the load. Make it event-driven and safe.',
    start: { ...DEFAULT_FLOW, from: 'infor', to: 'gcp', style: 'api', volume: 1_000_000, outage: true, network: 'private', auth: 'federated' },
    takeaway: 'Publish what happened once and let workers pick it up. The ERP stops caring whether the agent service is awake.',
    editable: ['style', 'buffer', 'retries', 'idempotent', 'deadLetter'],
    checks: [
      { label: 'No call-per-record warning', hint: 'Publish events to a topic instead of calling the agent.', test: (r) => !r.findings.some((f) => f.title === 'Call-per-record at high volume') },
      { label: 'No events lost while the workers are down', hint: 'A topic holds events until workers return.', test: (r) => r.facts.lossless },
      { label: 'The same event twice gives one result', hint: 'Make the agent worker idempotent.', test: (r) => r.facts.noDuplicates },
      { label: 'Events the agent cannot handle are parked', hint: 'Dead-letter topic.', test: (_r, s) => s.deadLetter },
    ],
  },
  {
    id: 'agent-keys',
    tab: 'Fix it',
    level: 'Beginner',
    title: 'The MCP server uses a shared key',
    brief: 'An MCP server on AWS gives an assistant read access to SAP. It reaches SAP over the internet with an API key copied into its settings. Security wants both fixed before go-live.',
    start: { ...DEFAULT_FLOW, from: 'aws', to: 'sap', style: 'api', volume: 10_000, auth: 'keys', network: 'internet' },
    takeaway: 'An MCP server is one more workload: give it its own short-lived identity and a private route, not a copied key.',
    editable: ['auth', 'network'],
    checks: [{ label: 'Federated identity over a private network', hint: 'Who the server runs as, and which network it uses.', test: (r) => r.facts.secure }],
  },
]
