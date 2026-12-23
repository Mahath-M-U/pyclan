/**
 * Glossary terms for areas whose pages do not keep a term list of their own:
 * cloud, integration, ERP, Git, authentication and data. Python and AI terms
 * come from the cheat sheet and the Agentic AI topics.
 */
export type GlossaryArea = 'Python' | 'AI and agents' | 'Cloud' | 'Integration' | 'ERP' | 'Git' | 'Security and auth' | 'Data'

export interface ExtraTerm {
  term: string
  meaning: string
  area: GlossaryArea
  /** Where the site explains it in context. */
  href: string
}

export const EXTRA_TERMS: ExtraTerm[] = [
  // Cloud
  { term: 'Region and zone', area: 'Cloud', href: '/gcp', meaning: 'A region is a geographic area with its own data centres, such as Mumbai; a zone is one isolated location inside it. Spreading across zones survives a single data-centre failure.' },
  { term: 'Serverless', area: 'Cloud', href: '/gcp', meaning: 'You deploy code or containers and the provider runs, scales and patches the servers. You pay for use rather than for machines left running.' },
  { term: 'Container', area: 'Cloud', href: '/gcp', meaning: 'A package of an application and everything it needs to run, so it behaves the same on a laptop and in the cloud.' },
  { term: 'Object storage', area: 'Cloud', href: '/gcp', meaning: 'Storage for files (objects) in buckets, reached over HTTP: Cloud Storage, Amazon S3, Azure Blob Storage. Cheap and durable, but not a file system or database.' },
  { term: 'File storage', area: 'Cloud', href: '/aws/learn/files', meaning: 'A folder that many machines mount and share at the same time, with ordinary paths: Amazon EFS, Azure Files, Filestore. It costs more per GB than object storage.' },
  { term: 'Block storage', area: 'Cloud', href: '/compare', meaning: 'A disk for a virtual machine, usually attached to one machine at a time: Amazon EBS, Azure managed disks, Persistent Disk and Hyperdisk.' },
  { term: 'NFS and SMB', area: 'Cloud', href: '/azure/learn/files', meaning: 'The two common ways to mount a shared folder over a network. NFS comes from Linux and Unix; SMB comes from Windows.' },
  { term: 'Data warehouse', area: 'Cloud', href: '/gcp', meaning: 'A database built for analysis over large amounts of data with SQL, such as BigQuery, Amazon Redshift or Azure Synapse.' },
  { term: 'IAM (identity and access management)', area: 'Cloud', href: '/auth', meaning: 'The cloud’s system of who can do what: identities, roles and the resources each role may use.' },
  { term: 'Service account', area: 'Cloud', href: '/auth', meaning: 'An identity for a program rather than a person. Give it only the roles the program needs.' },
  { term: 'VPC (virtual private cloud)', area: 'Cloud', href: '/integration/styles', meaning: 'Your own private network inside a cloud provider, with your own address ranges and firewall rules.' },
  { term: 'Private connectivity', area: 'Cloud', href: '/integration/styles', meaning: 'A link between your data centre and the cloud that does not cross the public internet, such as Cloud Interconnect, AWS Direct Connect or Azure ExpressRoute, or a VPN.' },
  { term: 'Autoscaling', area: 'Cloud', href: '/gcp/simulator', meaning: 'Adding and removing instances automatically as load rises and falls.' },
  { term: 'Cold start', area: 'Cloud', href: '/gcp/simulator', meaning: 'The extra delay when a serverless service starts a new instance to handle a request.' },
  { term: 'SLA (service level agreement)', area: 'Cloud', href: '/compare', meaning: 'A provider’s written promise of availability, such as 99.9% a month, and what you get back if it misses.' },
  { term: 'Egress', area: 'Cloud', href: '/gcp/simulator', meaning: 'Data leaving a cloud network, for example to the internet or another cloud. Providers usually charge for it.' },

  // Integration
  { term: 'API (application programming interface)', area: 'Integration', href: '/integration/styles', meaning: 'A defined way for one program to ask another for data or an action, usually over HTTP.' },
  { term: 'REST', area: 'Integration', href: '/integration/styles', meaning: 'A common style of HTTP API where URLs name resources and methods such as GET, POST and DELETE act on them.' },
  { term: 'OData', area: 'Integration', href: '/sap', meaning: 'A REST-based standard for querying and updating data over HTTP, widely used by SAP for its APIs.' },
  { term: 'Webhook', area: 'Integration', href: '/integration/styles', meaning: 'An HTTP call a system makes to your URL when something happens, so you do not have to keep asking.' },
  { term: 'Event-driven integration', area: 'Integration', href: '/integration/styles', meaning: 'Systems publish events (“order created”) to a topic and other systems react, without calling each other directly.' },
  { term: 'Message queue and topic', area: 'Integration', href: '/integration/styles', meaning: 'A queue holds messages until one consumer takes each; a topic delivers each message to every subscriber. Both let the sender carry on when the receiver is busy or down.' },
  { term: 'CDC (change data capture)', area: 'Integration', href: '/integration/styles', meaning: 'Copying every insert, update and delete from a source database to a target shortly after it happens.' },
  { term: 'ETL and ELT', area: 'Integration', href: '/integration/styles', meaning: 'Extract, transform, load: move data from sources into a target, transforming it before loading (ETL) or after, inside the target (ELT).' },
  { term: 'iPaaS (integration platform as a service)', area: 'Integration', href: '/integration/styles', meaning: 'A hosted platform with ready-made connectors and mapping tools for integrations, such as SAP Integration Suite.' },
  { term: 'Idempotent', area: 'Integration', href: '/integration/simulator/traffic', meaning: 'Doing it twice has the same effect as doing it once. An idempotent receiver makes retries safe.' },
  { term: 'Dead-letter queue', area: 'Integration', href: '/integration/simulator/traffic', meaning: 'Where messages go after failing several times, so one bad message does not block the rest and someone can look at it.' },
  { term: 'At-least-once delivery', area: 'Integration', href: '/integration/simulator/traffic', meaning: 'Every message arrives, but some may arrive twice. Pair it with an idempotent receiver.' },
  { term: 'Backpressure and rate limit', area: 'Integration', href: '/integration/challenges', meaning: 'Ways to stop a fast sender from overloading a slow receiver: limiting calls per second, or buffering and sending at a steady pace.' },
  { term: 'Middleware', area: 'Integration', href: '/integration/styles', meaning: 'Software between systems that routes, transforms and monitors the messages they exchange.' },

  // ERP
  { term: 'ERP (enterprise resource planning)', area: 'ERP', href: '/sap', meaning: 'One system for a company’s core processes: finance, purchasing, sales, inventory, production. SAP and Infor LN are ERP systems.' },
  { term: 'Master data', area: 'ERP', href: '/sap', meaning: 'Data that changes rarely and is used by many transactions: customers, suppliers, materials, prices.' },
  { term: 'Transactional data', area: 'ERP', href: '/sap', meaning: 'Records of business events: orders, deliveries, invoices, payments.' },
  { term: 'Procure-to-pay (P2P)', area: 'ERP', href: '/sap', meaning: 'The purchasing process from requisition and purchase order through goods receipt and invoice to payment.' },
  { term: 'Order-to-cash (O2C)', area: 'ERP', href: '/sap', meaning: 'The selling process from customer order through delivery and billing to receiving payment.' },
  { term: 'Source-to-pay (S2P)', area: 'ERP', href: '/sap', meaning: 'Procure-to-pay with the work before it: finding suppliers, comparing quotations and agreeing contracts.' },
  { term: 'Three-way match', area: 'ERP', href: '/sap', meaning: 'Checking that an invoice agrees with the purchase order and the goods receipt before paying it.' },
  { term: 'Goods receipt', area: 'ERP', href: '/sap', meaning: 'The record that ordered goods arrived, which increases stock and confirms what can be invoiced.' },
  { term: 'General ledger', area: 'ERP', href: '/sap', meaning: 'The company’s main set of accounts, where every financial posting ends up.' },
  { term: 'Posting', area: 'ERP', href: '/sap', meaning: 'Recording a business event in the accounts or stock, such as posting an invoice. Posted documents are corrected by reversal, not by editing.' },
  { term: 'Company code', area: 'ERP', href: '/sap', meaning: 'In SAP, a legal entity that keeps its own books.' },
  { term: 'Period close', area: 'ERP', href: '/blueprints', meaning: 'The month- or year-end steps that finish the accounts for a period, such as accruals, reconciliations and consolidation.' },

  // Git
  { term: 'Commit', area: 'Git', href: '/git', meaning: 'A saved snapshot of the project with a message saying what changed and why.' },
  { term: 'Branch', area: 'Git', href: '/git', meaning: 'A movable name for a line of commits, so work can happen without touching the main line.' },
  { term: 'Merge and rebase', area: 'Git', href: '/git', meaning: 'Two ways to bring work together: a merge joins two histories with a merge commit; a rebase replays your commits on top of another branch.' },
  { term: 'Pull request', area: 'Git', href: '/git', meaning: 'A request to merge a branch, where others review the change and checks run before it goes in.' },
  { term: 'HEAD', area: 'Git', href: '/git', meaning: 'The commit you currently have checked out, usually the tip of your current branch.' },
  { term: 'Staging area (index)', area: 'Git', href: '/git', meaning: 'Where you gather the changes that go into the next commit, with git add.' },
  { term: 'Merge conflict', area: 'Git', href: '/git', meaning: 'When two branches changed the same lines and Git needs a person to choose the result.' },
  { term: 'Remote', area: 'Git', href: '/git', meaning: 'Another copy of the repository, usually on a server such as GitHub, named origin by default.' },

  // Security and auth
  { term: 'Authentication and authorisation', area: 'Security and auth', href: '/auth', meaning: 'Authentication proves who you are; authorisation decides what you may do.' },
  { term: 'OAuth 2.0', area: 'Security and auth', href: '/auth', meaning: 'A standard way for an app to get limited access to a service on a user’s behalf, using tokens instead of the user’s password.' },
  { term: 'OpenID Connect', area: 'Security and auth', href: '/auth', meaning: 'A layer on top of OAuth 2.0 that also tells the app who the user is, used for single sign-on.' },
  { term: 'JWT (JSON Web Token)', area: 'Security and auth', href: '/auth', meaning: 'A signed token carrying claims such as user ID and expiry, which a service can check without asking the issuer.' },
  { term: 'Scope', area: 'Security and auth', href: '/auth', meaning: 'A named permission requested with a token, such as read:orders, so the token can do only that.' },
  { term: 'mTLS (mutual TLS)', area: 'Security and auth', href: '/auth', meaning: 'Both sides of a connection prove their identity with certificates, common between services and companies.' },
  { term: 'Identity federation', area: 'Security and auth', href: '/auth', meaning: 'Trusting another identity provider’s tokens, so a workload in one cloud can use another without stored keys.' },
  { term: 'Single sign-on (SSO)', area: 'Security and auth', href: '/auth', meaning: 'Signing in once with a company identity provider and using many apps without new passwords.' },
  { term: 'Secret manager', area: 'Security and auth', href: '/gcp', meaning: 'A service that stores passwords, keys and certificates securely and controls who can read them.' },

  // Data
  { term: 'Schema', area: 'Data', href: '/integration/styles', meaning: 'The agreed structure of data: fields, types and which are required.' },
  { term: 'Primary key', area: 'Data', href: '/agents/sql-analyst', meaning: 'A column or set of columns that identifies each row uniquely.' },
  { term: 'Join', area: 'Data', href: '/agents/sql-analyst', meaning: 'Combining rows from two tables that share a value, such as orders and customers on customer ID.' },
  { term: 'Upsert', area: 'Data', href: '/integration/simulator/traffic', meaning: 'Insert a row, or update it if a row with the same key exists. A common way to make loads idempotent.' },
  { term: 'Parquet', area: 'Data', href: '/gcp', meaning: 'A column-based file format for analytics that compresses well and lets queries read only the columns they need.' },
  { term: 'Data lineage', area: 'Data', href: '/agents/data-quality-checker', meaning: 'A record of where data came from and every step that changed it.' },
  { term: 'PII (personally identifiable information)', area: 'Data', href: '/agentic/learn/security-risks', meaning: 'Data that identifies a person, such as name, email, phone or ID number. It needs protection by law and policy.' },
]
