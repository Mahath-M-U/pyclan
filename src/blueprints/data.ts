import type { Kind } from '../explorer/types'
import type { FlowSettings } from '../integration/engine'

/**
 * Enterprise reference designs. Each says which parts a solution needs and
 * why, how it looks on each cloud, how it connects to the ERP, which
 * decisions and controls matter, and what drives its cost. The cloud part
 * opens in the cloud simulators and the ERP part in the integration
 * simulator. Designs are pyclan’s teaching material, built from the
 * vendor-documented services linked on each page.
 */

export interface Stage {
  name: string
  what: string
  /** Cloud components, named per platform from the explorers’ catalogues. */
  kinds: Kind[]
  /** ERP or integration pieces, by name. */
  other?: string[]
}

export interface Blueprint {
  id: string
  industry: 'Financial services' | 'Finance operations' | 'Manufacturing and supply chain' | 'Customer service' | 'Data and analytics' | 'Security and identity'
  title: string
  problem: string
  outcome: string
  erp: 'sap' | 'infor' | 'both' | 'none'
  stages: Stage[]
  decisions: { question: string; options: string }[]
  controls: string[]
  costDrivers: string[]
  /** Integration approaches from the Integration section, by id. */
  approaches: string[]
  /** Cloud starter design to open in a simulator. */
  pattern?: string
  /** ERP leg to open in the integration simulator. */
  flow?: Partial<FlowSettings>
}

export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'ap-automation',
    industry: 'Finance operations',
    title: 'Supplier invoice capture into SAP',
    problem: 'Accounts payable keys in thousands of PDF invoices a month by hand, with typing errors and late payments.',
    outcome: 'Invoices are read automatically, checked, and created in SAP as supplier invoices for the normal three-way match; people only review the uncertain ones.',
    erp: 'sap',
    stages: [
      { name: 'Receive', what: 'Invoices arrive by email or upload and are stored unchanged, as the audit copy.', kinds: ['storage'] },
      { name: 'Trigger', what: 'A new file starts processing; a queue absorbs month-end peaks.', kinds: ['functions', 'tasks'] },
      { name: 'Extract', what: 'A document AI model reads supplier, PO number, amounts and lines, with a confidence score per field.', kinds: ['docai'] },
      { name: 'Review', what: 'Fields below a confidence threshold go to a person; the rest continue.', kinds: ['run'] },
      { name: 'Post', what: 'The invoice is created in SAP through an API, where SAP’s own matching and tolerances apply.', kinds: [], other: ['SAP API or SAP Integration Suite'] },
    ],
    decisions: [
      { question: 'Post automatically or always review?', options: 'Start with review for everything, then auto-post above a confidence threshold once accuracy is measured.' },
      { question: 'Call SAP directly or through SAP Integration Suite?', options: 'Direct API calls are simpler for one flow; Integration Suite helps when many partners and flows exist.' },
    ],
    controls: ['Keep the original file for audit and link it to the SAP document.', 'Never let the extraction step change payment details; flag bank-detail changes for a person, as they can be fraud.', 'Let SAP’s three-way match and payment blocks decide payment, not the AI step.'],
    costDrivers: ['Pages processed by the document AI service', 'Compute for triggers and the review app', 'Integration platform subscription, if used', 'People time for reviews, which falls as accuracy rises'],
    approaches: ['abap-sdk-gcp', 'aws-sdk-abap', 'sap-integration-suite'],
    pattern: 'ingestion',
    flow: { from: 'gcp', to: 'sap', style: 'api', buffer: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000 },
  },
  {
    id: 'erp-analytics',
    industry: 'Data and analytics',
    title: 'ERP analytics platform',
    problem: 'Finance and operations report from ERP extracts copied into spreadsheets, a day late and never quite matching.',
    outcome: 'ERP tables replicate continuously into a cloud warehouse, modelled once, and every report reads the same numbers within minutes.',
    erp: 'sap',
    stages: [
      { name: 'Replicate', what: 'Change data capture copies ERP tables, including updates and deletes.', kinds: [], other: ['BigQuery Connector for SAP, AppFlow or Data Factory SAP CDC'] },
      { name: 'Land', what: 'Raw tables land unchanged (ELT), so nothing is lost before modelling.', kinds: ['bigquery'] },
      { name: 'Model', what: 'Curated views turn ERP tables into business terms: orders, revenue, open payables.', kinds: ['bigquery', 'workflows'] },
      { name: 'Serve', what: 'Dashboards and an AI assistant read the curated layer only.', kinds: ['run', 'gemini'] },
    ],
    decisions: [
      { question: 'Replication or nightly batch?', options: 'Replication for near real-time reporting; batch if a day’s delay is fine and licences for replication are not available.' },
      { question: 'Which cloud warehouse?', options: 'Usually where the rest of the analytics already lives; the connector options differ per cloud (see the approaches below).' },
    ],
    controls: ['Mask or exclude personal data columns before they reach broad audiences.', 'Reconcile warehouse totals with ERP totals daily, so trust in the numbers is earned.', 'Grant access to curated views, not raw ERP tables.'],
    costDrivers: ['Replication licences and the replication server', 'Warehouse storage and queries (data scanned)', 'Network between the ERP and the cloud'],
    approaches: ['bq-connector-sap', 'appflow-sap', 'adf-sap-cdc'],
    flow: { from: 'sap', to: 'gcp', style: 'cdc', idempotent: true, auth: 'federated', network: 'private', volume: 50_000_000 },
  },
  {
    id: 'finance-assistant',
    industry: 'Finance operations',
    title: 'Finance assistant over policies and ERP data',
    problem: 'Controllers spend hours answering the same questions: “why is this invoice blocked?”, “what is our travel policy for this?”.',
    outcome: 'An assistant answers from company policies (with citations) and from read-only ERP data, and says when it does not know.',
    erp: 'sap',
    stages: [
      { name: 'Ask', what: 'Staff ask in a chat app signed in with their company identity.', kinds: ['run'] },
      { name: 'Retrieve policy', what: 'Policy documents are chunked, embedded and searched for the closest passages (RAG).', kinds: ['embeddings', 'vectorsearch'] },
      { name: 'Look up data', what: 'An agent tool queries the warehouse’s curated ERP views, read-only.', kinds: ['agent', 'bigquery'] },
      { name: 'Answer', what: 'The model answers only from retrieved passages and query results, with sources.', kinds: ['gemini'] },
    ],
    decisions: [
      { question: 'Query the ERP live or the warehouse?', options: 'The warehouse protects the ERP from load and gives curated, access-controlled views; live calls only for data that must be current.' },
      { question: 'Let the assistant act (release a block)?', options: 'Not at first. Read and explain only; actions stay with authorised people in the ERP.' },
    ],
    controls: ['The agent’s identity has read-only access to curated views only.', 'Answers cite their sources; no source means no answer.', 'Log questions and tool calls for audit, without storing more personal data than needed.'],
    costDrivers: ['Model tokens per question', 'Embedding and vector search', 'Warehouse queries from the agent'],
    approaches: ['bq-connector-sap'],
    pattern: 'agent-tools',
  },
  {
    id: 'order-status-agent',
    industry: 'Customer service',
    title: 'Order status agent for customers',
    problem: 'Call centres spend most of their time telling customers where their order is.',
    outcome: 'A customer-facing agent answers order and delivery questions from the ERP through a controlled API, and hands over to a person for anything else.',
    erp: 'infor',
    stages: [
      { name: 'Front door', what: 'Customers reach the agent through an API gateway with rate limits.', kinds: ['apigw', 'run'] },
      { name: 'Reason', what: 'An agent decides which tool to call: order status, delivery status, or hand-over.', kinds: ['agent', 'gemini'] },
      { name: 'Look up', what: 'Tools call the ERP’s order API through its gateway, for the signed-in customer only.', kinds: [], other: ['Infor ION API gateway or SAP API'] },
      { name: 'Cache', what: 'Recent answers are cached to spare the ERP.', kinds: ['memorystore'] },
    ],
    decisions: [
      { question: 'Which orders may the agent see?', options: 'Only the signed-in customer’s, enforced in the tool and the API, never left to the model.' },
      { question: 'Cache or always live?', options: 'Cache short-lived status for a few minutes; always go live for anything about money.' },
    ],
    controls: ['The model never receives other customers’ data: the tool filters by the customer’s identity.', 'Rate-limit per customer at the gateway.', 'Clear hand-over to a person, and say it is an AI.'],
    costDrivers: ['Model tokens per conversation', 'API gateway calls', 'ERP API capacity'],
    approaches: ['infor-ion-api', 'sap-integration-suite'],
    pattern: 'agent-tools',
    flow: { from: 'gcp', to: 'infor', style: 'api', retries: true, idempotent: true, auth: 'federated', network: 'private', volume: 1_000_000 },
  },
  {
    id: 'payment-alerts',
    industry: 'Financial services',
    title: 'Real-time payment anomaly alerts',
    problem: 'Unusual payments (new bank details, duplicates, amounts far above normal) are found weeks later in audits.',
    outcome: 'Every payment proposal is published as an event, scored within seconds, and suspicious ones are held for review before money moves.',
    erp: 'sap',
    stages: [
      { name: 'Publish', what: 'The ERP publishes payment proposals as events.', kinds: ['pubsub'], other: ['ABAP SDK publishing to Pub/Sub, or SAP Event Mesh'] },
      { name: 'Score', what: 'Rules and a model score each payment; history lives in the warehouse.', kinds: ['functions', 'bigquery'] },
      { name: 'Hold and review', what: 'High scores create a review task; the payment stays blocked in the ERP until a person decides.', kinds: ['tasks', 'run'] },
    ],
    decisions: [
      { question: 'Block automatically or only alert?', options: 'Alert first; automatic blocks once false alarms are rare, with a person always deciding the release.' },
      { question: 'Events or a nightly batch?', options: 'Events: a nightly batch finds fraud after the money has gone.' },
    ],
    controls: ['Separation of duties: the person who releases is not the person who proposed the payment.', 'Keep every score and decision for audit.', 'Treat changed bank details as high risk by rule, not only by model.'],
    costDrivers: ['Message volume', 'Scoring compute', 'Warehouse storage of history'],
    approaches: ['abap-sdk-gcp', 'sap-integration-suite'],
    pattern: 'fan-out',
    flow: { from: 'sap', to: 'gcp', style: 'events', deadLetter: true, idempotent: true, auth: 'federated', network: 'private', volume: 1_000_000 },
  },
  {
    id: 'group-consolidation',
    industry: 'Finance operations',
    title: 'Group reporting across SAP and Infor LN',
    problem: 'A group runs SAP at head office and Infor LN at acquired plants; month-end consolidation is a spreadsheet exercise.',
    outcome: 'Both ERPs publish agreed financial and order data through their integration platforms into one cloud warehouse with a common model.',
    erp: 'both',
    stages: [
      { name: 'Publish from Infor LN', what: 'Infor ION sends standard business documents (BODs) for the agreed objects.', kinds: [], other: ['Infor ION'] },
      { name: 'Publish from SAP', what: 'SAP replicates or publishes the same objects.', kinds: [], other: ['SAP Integration Suite or a replication connector'] },
      { name: 'Harmonise', what: 'A common data model maps both ERPs’ codes (company, account, material) to one set.', kinds: ['workflows', 'bigquery'] },
      { name: 'Report', what: 'Consolidated reports and checks read only the harmonised layer.', kinds: ['run'] },
    ],
    decisions: [
      { question: 'Harmonise in the ERPs or in the warehouse?', options: 'Mapping tables in the warehouse are faster to change; long term, align master data at the source.' },
      { question: 'One integration platform or two?', options: 'Using each ERP’s own platform keeps vendor support simple; a neutral iPaaS avoids two skill sets.' },
    ],
    controls: ['One owner per master record (customer, material, account).', 'Reconcile each entity’s totals before consolidating.', 'Version the mapping tables, so past reports can be reproduced.'],
    costDrivers: ['Integration platform subscriptions', 'Warehouse storage and queries', 'Mapping maintenance effort'],
    approaches: ['infor-ion', 'sap-integration-suite', 'sap-infor'],
    flow: { from: 'infor', to: 'gcp', style: 'events', deadLetter: true, idempotent: true, auth: 'federated', network: 'private', volume: 1_000_000 },
  },
  {
    id: 'supplier-portal',
    industry: 'Manufacturing and supply chain',
    title: 'Supplier portal for purchase orders',
    problem: 'Suppliers email and phone to confirm purchase orders and delivery dates; buyers retype everything into the ERP.',
    outcome: 'Suppliers see their purchase orders and confirm dates in a portal; confirmations flow into the ERP through its API, and the ERP stays the record.',
    erp: 'infor',
    stages: [
      { name: 'Portal', what: 'A web app behind a load balancer, with supplier sign-in.', kinds: ['lb', 'run'] },
      { name: 'Read', what: 'Open purchase orders are cached from the ERP to keep it responsive.', kinds: ['memorystore'] },
      { name: 'Write back', what: 'Confirmations go through a queue to the ERP’s API, retried until accepted.', kinds: ['tasks'], other: ['Infor ION API gateway or SAP API'] },
    ],
    decisions: [
      { question: 'Read from the ERP live or from a copy?', options: 'A short cache protects the ERP; anything a supplier commits to goes live through the API.' },
      { question: 'Synchronous confirm or queued?', options: 'Queued: suppliers get an immediate “received”, and the ERP update survives ERP maintenance windows.' },
    ],
    controls: ['Each supplier sees only its own orders, enforced on the server.', 'Changes to prices or quantities need buyer approval in the ERP, not just a supplier click.'],
    costDrivers: ['Portal hosting and cache', 'ERP API capacity', 'Integration platform, if used'],
    approaches: ['infor-ion-api', 'infor-ion'],
    pattern: 'cached-api',
    flow: { from: 'gcp', to: 'infor', style: 'api', buffer: true, retries: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000 },
  },
  {
    id: 'kyc-onboarding',
    industry: 'Financial services',
    title: 'Customer onboarding document checks',
    problem: 'New business customers send registration documents that staff check by hand against the application, delaying accounts by days.',
    outcome: 'Documents are read, fields are compared with the application, and a reviewer sees mismatches side by side; approved customers are created in the ERP.',
    erp: 'sap',
    stages: [
      { name: 'Upload', what: 'Documents are uploaded and stored encrypted.', kinds: ['storage'] },
      { name: 'Extract and compare', what: 'A workflow runs document AI and compares fields with the application.', kinds: ['workflows', 'docai'] },
      { name: 'Decide', what: 'A reviewer approves or rejects; the model never decides alone.', kinds: ['run'] },
      { name: 'Create customer', what: 'Approved customers are created in the ERP through its API.', kinds: [], other: ['SAP API or SAP Integration Suite'] },
    ],
    decisions: [
      { question: 'Where do documents live?', options: 'In a region that meets your data residency rules, with retention set to what regulation requires and no longer.' },
      { question: 'Which checks can be automatic?', options: 'Field comparisons and completeness; identity and risk judgements stay with trained staff.' },
    ],
    controls: ['Encrypt documents and restrict access to reviewers.', 'Keep an audit trail of who decided what and when.', 'Have legal and compliance review the process before launch: onboarding rules vary by country.'],
    costDrivers: ['Pages processed', 'Workflow steps', 'Storage for the retention period'],
    approaches: ['abap-sdk-gcp', 'sap-integration-suite'],
    pattern: 'workflow-rag',
    flow: { from: 'gcp', to: 'sap', style: 'api', buffer: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000 },
  },
  {
    id: 'cash-application',
    industry: 'Finance operations',
    title: 'Match customer payments to open invoices',
    problem: 'Customers pay several invoices in one transfer with a short or missing reference, so receivables staff match payments to invoices by hand and cash stays unapplied for days.',
    outcome: 'Each bank statement line is matched to open invoices automatically where the evidence is clear; staff see a ranked suggestion for the rest, and SAP clears the invoices.',
    erp: 'sap',
    stages: [
      { name: 'Receive', what: 'The bank statement file arrives and is stored unchanged, as the audit copy.', kinds: ['storage'] },
      { name: 'Match', what: 'Rules match on invoice number, amount and customer first; a language model reads free-text remittance notes only to suggest candidates.', kinds: ['functions', 'gemini'] },
      { name: 'Review', what: 'Lines without a confident match go to a person with the suggested invoices and the reason for each.', kinds: ['run'] },
      { name: 'Clear', what: 'Confirmed matches are posted in SAP through its API, which clears the open items.', kinds: [], other: ['SAP API or SAP Integration Suite'] },
    ],
    decisions: [
      { question: 'Which matches post without a person?', options: 'Only exact matches on reference and amount at first; widen the rule as measured accuracy allows.' },
      { question: 'Rules, a model, or both?', options: 'Rules for the clear cases, a model only to rank candidates for the unclear ones, so every posting can be explained.' },
    ],
    controls: ['Keep the statement file and link each clearing to its line.', 'A model suggests; it never posts or changes amounts.', 'Send overpayments and unknown payers to a person, not to a suspense account by default.'],
    costDrivers: ['Statement lines processed', 'Model calls for unclear lines only', 'People time on exceptions, which falls as rules improve'],
    approaches: ['abap-sdk-gcp', 'sap-integration-suite'],
    pattern: 'queue-worker',
    flow: { from: 'gcp', to: 'sap', style: 'api', buffer: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000 },
  },
  {
    id: 'master-data-sync',
    industry: 'Manufacturing and supply chain',
    title: 'Keep customer and material masters in step across SAP and Infor LN',
    problem: 'After an acquisition, sites on SAP and on Infor LN each keep their own customer and item records, so the same part or customer has two codes and reports don’t add up.',
    outcome: 'A change in either ERP becomes an event, is checked and mapped once, and is applied to the other system; conflicts go to a data steward instead of being overwritten.',
    erp: 'both',
    stages: [
      { name: 'Publish', what: 'Each ERP publishes create and change events for customers and items.', kinds: [], other: ['SAP event publishing', 'Infor ION'] },
      { name: 'Route', what: 'Events land on a topic, so each subscriber can process them at its own pace.', kinds: ['pubsub'] },
      { name: 'Map and check', what: 'A workflow maps codes and fields between the two data models and checks required fields.', kinds: ['workflows', 'firestore'] },
      { name: 'Apply', what: 'The other ERP receives the record through its API; conflicts wait for a steward.', kinds: ['run'], other: ['SAP API', 'Infor ION API'] },
    ],
    decisions: [
      { question: 'Which system owns each record?', options: 'Name one owner per data type (for example SAP for customers, Infor LN for items) before building; two-way edits need conflict rules.' },
      { question: 'Events or a nightly batch?', options: 'Events when sites need changes within minutes; a nightly batch is simpler if a day’s delay is fine.' },
    ],
    controls: ['Keep a mapping table of codes between the two systems, with who changed it and when.', 'Make each apply step safe to repeat, since events can arrive twice.', 'Never overwrite a record changed in both systems; send it to a person.'],
    costDrivers: ['Events per day', 'Workflow steps', 'Integration platform subscriptions, where used'],
    approaches: ['sap-infor', 'infor-ion', 'sap-integration-suite'],
    pattern: 'fan-out',
    flow: { from: 'sap', to: 'infor', style: 'events', buffer: true, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', volume: 10_000 },
  },
  {
    id: 'demand-forecast',
    industry: 'Manufacturing and supply chain',
    title: 'Demand forecast from ERP sales history',
    problem: 'Planners forecast demand in spreadsheets from exported sales history, so plans are slow to update and hard to compare with what actually sold.',
    outcome: 'Sales history flows into a warehouse, a forecast is produced on a schedule, and planners review it before it reaches the ERP as planned demand.',
    erp: 'infor',
    stages: [
      { name: 'Collect', what: 'Order and shipment history is copied from the ERP on a schedule.', kinds: ['bigquery'], other: ['Infor ION API'] },
      { name: 'Forecast', what: 'A scheduled job prepares the history and produces a forecast per item and site, with a range, not one number.', kinds: ['workflows', 'bigquery'] },
      { name: 'Review', what: 'Planners compare the forecast with last period’s actuals and adjust it.', kinds: ['run'] },
      { name: 'Publish', what: 'The approved forecast is loaded into the ERP as planned demand.', kinds: [], other: ['Infor ION API'] },
    ],
    decisions: [
      { question: 'How far ahead, and at what level?', options: 'Match the planning cycle: weeks for production planning, months for purchasing; forecast per item and site where history allows.' },
      { question: 'Which model?', options: 'Start with a simple baseline and keep it as the yardstick; a more complex model has to beat it on held-out history.' },
    ],
    controls: ['Measure forecast error every period and show it to planners.', 'A planner approves before anything reaches the ERP.', 'Keep each published forecast, so it can be compared with what sold.'],
    costDrivers: ['Data stored and scanned in the warehouse', 'Scheduled jobs', 'Planner time, which falls as accuracy becomes known'],
    approaches: ['infor-gcp-api', 'infor-ion'],
    flow: { from: 'gcp', to: 'infor', style: 'batch', buffer: false, idempotent: true, deadLetter: true, auth: 'federated', network: 'private', schedule: 'daily', volume: 10_000 },
  },
  {
    id: 'one-sign-in',
    industry: 'Security and identity',
    title: 'One sign-in for staff across clouds and ERP',
    problem: 'Staff keep separate passwords for each cloud console and ERP, and leavers keep access for weeks because removal happens system by system.',
    outcome: 'One identity provider signs staff in everywhere, workloads use short-lived credentials instead of keys, and removing a person in one place removes their access everywhere.',
    erp: 'both',
    stages: [
      { name: 'Identity provider', what: 'One directory holds staff and groups, with multi-factor sign-in.', kinds: ['iam'], other: ['Microsoft Entra ID or another identity provider'] },
      { name: 'Clouds', what: 'Each cloud trusts the identity provider; groups map to roles, so no one has a separate cloud password.', kinds: ['iam'] },
      { name: 'ERP', what: 'SAP and Infor LN accept single sign-on from the same provider.', kinds: [], other: ['SAML or OpenID Connect single sign-on'] },
      { name: 'Workloads', what: 'Services in one cloud reach another through workload identity federation, with no stored keys.', kinds: ['iam', 'secret'] },
    ],
    decisions: [
      { question: 'Which directory is the source of truth?', options: 'Usually the one HR already feeds; every other system follows it.' },
      { question: 'Roles from groups or set per system?', options: 'Groups in the directory, mapped to roles in each system, so access is reviewed in one place.' },
    ],
    controls: ['Review group membership on a schedule, with the owner of each system.', 'Keep break-glass accounts outside single sign-on, locked away and monitored.', 'Have security review the setup before cut-over, and keep each system’s own audit logs on.'],
    costDrivers: ['Identity provider licences', 'Effort to map groups to roles in each system'],
    approaches: ['identity', 'entra-aws', 'wif', 'wif-azure'],
  },
]
