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
  industry: 'Financial services' | 'Finance operations' | 'Manufacturing and supply chain' | 'Customer service' | 'Data and analytics'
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
]
