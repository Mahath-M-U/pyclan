import type { ComponentDetail } from '../../explorer/platform'
import type { Kind } from '../../explorer/types'

/**
 * Longer explanations for the component library: what the service is, more
 * use cases, and how exam questions tend to test it. Written for study; the
 * linked Microsoft Learn documentation is the authority.
 */
export const AZURE_DETAILS: Partial<Record<Kind, ComponentDetail>> = {
  iam: {
    overview:
      'Azure role-based access control (RBAC) grants access by assigning a role to a security principal (a user, a group, a service principal for an app, or a managed identity that Azure creates and rotates for a resource) at a scope: management group, subscription, resource group or resource. Assignments are inherited by child scopes. Identities themselves live in Microsoft Entra ID.',
    useCases: ['Letting a team manage only its own resource group', 'Giving an app’s managed identity read access to one storage account'],
    examAngle: [
      'Use managed identities so apps hold no credentials.',
      'Assign roles to groups, at the narrowest scope, using built-in roles before custom ones.',
      'Azure RBAC controls resources; Entra ID roles control directory tasks such as managing users.',
    ],
  },
  lb: {
    overview:
      'Azure Application Gateway is a regional layer-7 load balancer. It terminates TLS (decrypts HTTPS so it can read requests), routes by URL path and host name to backend pools (the servers behind it), and can run the Web Application Firewall to block common attacks.',
    useCases: ['Protecting web apps with WAF in one region', 'Ingress for AKS through the application gateway ingress controller'],
    examAngle: [
      'Application Gateway is regional HTTP; Front Door is global HTTP; Azure Load Balancer is layer 4 (TCP/UDP, no HTTP features); Traffic Manager routes users with DNS answers.',
    ],
  },
  cdn: {
    overview:
      'Azure Front Door is a global entry point at Microsoft’s edge. It routes users to the fastest healthy backend in any region, caches content, terminates TLS and can apply WAF policies.',
    useCases: ['Multi-region failover for web apps', 'Accelerating dynamic sites worldwide'],
    examAngle: ['Global HTTP routing with failover and caching points to Front Door; regional-only routing points to Application Gateway.'],
  },
  apigw: {
    overview:
      'Azure API Management publishes APIs through a gateway with policies: authentication, rate limits, quotas, transformations and caching. A developer portal lets consumers discover APIs and get subscription keys.',
    useCases: ['A single front door for many back-end APIs', 'Load balancing and token limits across Azure OpenAI deployments'],
    examAngle: ['Policies are applied at global, product, API or operation scope; know the tiers (Consumption, Developer, Basic, Standard, Premium).'],
  },
  run: {
    overview:
      'Azure Container Apps runs containers on a serverless platform built on Kubernetes, without exposing the cluster. Apps scale on HTTP traffic, events or KEDA scalers (open-source rules that scale on things like queue length), can scale to zero, and support revisions (versions of an app) so you can split traffic between old and new.',
    useCases: ['Microservices with Dapr (a runtime that adds service calls, state and pub/sub to each app)', 'Background workers scaled by queue length'],
    examAngle: ['Container Apps for serverless containers; AKS when you need the Kubernetes API; App Service for classic web apps.'],
  },
  functions: {
    overview:
      'Azure Functions runs event-driven code with triggers and bindings: HTTP, timers, queues, Service Bus, Event Grid, Blob Storage and Cosmos DB. Bindings connect inputs and outputs, such as writing to a queue, with little code. Durable Functions adds workflows that keep their state between steps.',
    useCases: ['Processing new blobs', 'Scheduled clean-up jobs', 'Fan-out/fan-in with Durable Functions'],
    examAngle: ['Know the hosting plans (Flex Consumption, Premium, Dedicated) and how they affect cold starts, networking and limits.'],
  },
  gke: {
    overview:
      'Azure Kubernetes Service runs managed Kubernetes; Microsoft runs the control plane and you run node pools of VMs. It integrates with Microsoft Entra ID for sign-in and workload identity for pods.',
    useCases: ['Large container platforms shared by teams', 'GPU node pools for model inference'],
    examAngle: ['Spread node pools across availability zones; use workload identity rather than secrets in pods.'],
  },
  gce: {
    overview:
      'Azure Virtual Machines provide Windows and Linux servers where you manage the operating system and software. Virtual Machine Scale Sets run many identical VMs and add autoscaling, and availability zones or availability sets protect against hardware failure.',
    useCases: ['Running software that needs a full OS', 'Lift-and-shift migration of servers'],
    examAngle: ['Availability zones protect against data-centre failure; Spot VMs and reservations change the price.'],
  },
  storage: {
    overview:
      'Azure Blob Storage holds unstructured data (documents, images, video, backups) as blobs inside containers in a storage account. Access tiers (Hot, Cool, Cold, Archive) trade storage price against access cost, and lifecycle management moves blobs between tiers.',
    useCases: ['Data lakes with Azure Data Lake Storage (hierarchical namespace)', 'Backup and archive with lifecycle rules'],
    examAngle: [
      'Blob Storage is for objects; Azure Files is for SMB/NFS file shares; Queue Storage is for simple messages; Table Storage for key-value rows.',
      'Redundancy is a storage account setting: LRS (copies in one data centre), ZRS (across zones), GRS (to a second region) or GZRS (both).',
      'Prefer Microsoft Entra ID authorisation and user delegation SAS (a time-limited signed URL backed by an Entra identity) over account keys, which grant full access.',
    ],
  },
  files: {
    overview:
      'Azure Files gives you file shares in a storage account, with no server to run. A share is mounted like a network drive: over SMB from Windows, Linux and macOS, or over NFS from Linux. Apps can also reach the same files with a REST API. Azure File Sync can keep a copy of the most used files on your own Windows servers.',
    useCases: ['Shared settings and uploads for apps on Container Apps or AKS', 'Department drives with Microsoft Entra sign-in', 'Large files that functions read without packing them into the deployment'],
    examAngle: [
      'A share that Windows machines mount as a drive points to Azure Files; objects over HTTPS point to Blob Storage; a disk for one VM points to managed disks.',
      'Keeping a fast local copy on a Windows server while the full set lives in the cloud points to Azure File Sync.',
      'Surviving a zone failure points to ZRS; surviving the loss of a region points to GRS or GZRS.',
      'Very high performance, or NFS and SMB on the same volume, points to Azure NetApp Files.',
    ],
  },
  sql: {
    overview:
      'Azure Database for PostgreSQL flexible server runs managed PostgreSQL with automated backups, patching and optional zone-redundant high availability. Azure SQL Database and Azure Database for MySQL are the sibling managed relational services.',
    useCases: ['Moving an existing PostgreSQL app to Azure', 'Storing embeddings with the pgvector extension'],
    examAngle: ['Zone-redundant HA for availability; read replicas for read scaling; Azure SQL Database for SQL Server workloads.'],
  },
  firestore: {
    overview:
      'Azure Cosmos DB is a globally distributed database with several APIs (NoSQL, MongoDB, PostgreSQL, Apache Cassandra, Apache Gremlin, Table). It offers multi-region writes, choice of consistency levels and serverless or provisioned throughput measured in request units (RUs, a normalised cost for each read and write).',
    useCases: ['Globally distributed apps with low-latency reads', 'IoT and event data at high write rates'],
    examAngle: ['Know the five consistency levels, from strong (every read sees the latest write) to eventual (reads may briefly see older data) and that partition key choice decides scale.'],
  },
  memorystore: {
    overview:
      'Azure Managed Redis provides an in-memory data store for caching, sessions and real-time data, reached over the network. It is the successor offering to Azure Cache for Redis.',
    useCases: ['Caching database or model results', 'Session state for web apps'],
    examAngle: ['A cache speeds reads but is not the system of record; set expiry times and handle misses.'],
  },
  bigquery: {
    overview:
      'Fabric Warehouse is the SQL data warehouse in Microsoft Fabric. Data is stored in OneLake (Fabric’s single data lake) as Delta tables (Parquet files with a transaction log) and queried with T-SQL; access comes from Fabric workspace roles and item permissions.',
    useCases: ['Enterprise reporting with Power BI', 'Combining data from many sources in OneLake'],
    examAngle: ['Fabric unifies data engineering, warehousing and reporting; Azure Synapse Analytics is the earlier Azure analytics service.'],
  },
  pubsub: {
    overview:
      'Azure Event Grid routes events from sources (such as Blob Storage, resource groups or your own apps) to handlers (Functions, webhooks, queues) with filtering and retries. It is push-based and suited to reacting to things that happened.',
    useCases: ['Starting processing when a blob is created', 'Reacting to resource changes for governance'],
    examAngle: [
      'Event Grid for discrete events; Event Hubs for high-volume telemetry streams; Service Bus for business messages that need ordering and transactions.',
    ],
  },
  tasks: {
    overview:
      'Azure Service Bus is an enterprise message broker with queues (one consumer per message) and topics with subscriptions (publish/subscribe). It supports sessions for ordered processing, dead-letter queues (where messages that keep failing are set aside), scheduled delivery and duplicate detection.',
    useCases: ['Order processing between systems', 'Load levelling in front of a slow service'],
    examAngle: ['Service Bus when you need ordering, transactions or dead-lettering; Storage queues for simple, very large queues.'],
  },
  workflows: {
    overview:
      'Azure Logic Apps builds workflows visually from triggers and actions, with hundreds of connectors to Microsoft and third-party services. It handles retries and run history, and suits integration work with little code.',
    useCases: ['Integrating SaaS apps such as Office 365 and Salesforce', 'Approval workflows with email'],
    examAngle: ['Logic Apps for connector-heavy, low-code integration; Durable Functions for code-first orchestration.'],
  },
  secret: {
    overview:
      'Azure Key Vault stores secrets, encryption keys and certificates. Access uses Azure RBAC (recommended) or vault access policies; soft delete (a recovery period after deletion) and purge protection (no permanent delete during that period) prevent permanent loss, and all access is logged.',
    useCases: ['Customer-managed keys for storage encryption', 'Certificates for TLS on App Service and Application Gateway'],
    examAngle: ['Apps read secrets with a managed identity and the Key Vault Secrets User role; enable purge protection for key material.'],
  },
  gemini: {
    overview:
      'Foundry Models gives access to Azure OpenAI and other providers’ models through Microsoft Foundry. You create deployments with a capacity type, call them through an endpoint, and add content filtering, evaluation and monitoring around them.',
    useCases: ['Copilots and chat over company data', 'Structured extraction from text'],
    examAngle: ['RAG with Azure AI Search for company data; content filters and responsible-AI checks are part of the design.'],
  },
  embeddings: {
    overview:
      'Azure OpenAI embedding models turn text into vectors for semantic search, clustering and RAG. Documents and questions must be embedded with the same model deployment.',
    useCases: ['Semantic search over support articles', 'Finding duplicate records'],
    examAngle: ['Integrated vectorisation in Azure AI Search can call the embedding model during indexing for you.'],
  },
  vectorsearch: {
    overview:
      'Azure AI Search indexes your content for full-text, vector and hybrid search, with semantic ranking (a model that re-orders results by meaning). Indexers can pull data from Blob Storage, SQL and Cosmos DB, and skillsets can split documents into chunks and embed them during indexing.',
    useCases: ['Enterprise search portals', 'The retrieval layer of a RAG app'],
    examAngle: ['Hybrid search (keyword plus vector) with semantic ranking usually gives the best RAG relevance.'],
  },
  agent: {
    overview:
      'Foundry Agent Service hosts agents that combine a model, instructions and tools such as file search, code interpreter, Azure AI Search, functions and OpenAPI tools. It manages conversation threads and tool calls for you.',
    useCases: ['Customer service agents connected to business systems', 'Multi-agent workflows that hand tasks between agents'],
    examAngle: ['Agents run with an identity; give it only the access its tools need and keep humans in the loop for risky actions.'],
  },
  docai: {
    overview:
      'Azure AI Document Intelligence extracts text, key-value pairs, tables and structure from documents. Prebuilt models cover invoices, receipts, IDs and tax forms; custom models learn your own layouts; the layout model outputs Markdown that suits RAG chunking.',
    useCases: ['Invoice processing for accounts payable', 'Digitising forms into structured data'],
    examAngle: ['Prebuilt model when one fits; custom template or neural model for your own forms.'],
  },
  dns: {
    overview:
      'Azure DNS answers the question which address belongs to a name. A zone holds the records of one domain: A for an IPv4 address, AAAA for IPv6, CNAME for another name, MX for mail. Every answer carries a lifetime, and until it is over, computers reuse the answer without asking again.',
    useCases: ['Giving private endpoints a name inside a virtual network', 'Letting on-premises servers resolve Azure names, with a private resolver'],
    examAngle: ['The bare domain on Front Door points to an alias record.', 'Azure DNS hosts zones. Sending users to different regions by DNS is the job of Traffic Manager.'],
  },
  waf: {
    overview:
      'Azure Web Application Firewall is a policy with your own rules and managed rule sets, attached to Front Door or Application Gateway. Your own rules are checked first. In prevention mode a match is refused with the status 403, and in detection mode it is only written to the log.',
    useCases: ['Allowing an admin page only from the office network', 'Refusing known bad bots with the Bot Manager rule set'],
    examAngle: ['SQL injection or cross-site scripting points to WAF. A flood of network traffic points to Azure DDoS Protection.', 'Global app: WAF on Front Door. One region and private networks: WAF on Application Gateway.'],
  },
  scheduler: {
    overview:
      'A Container Apps job is a container that starts, works and ends. With the trigger type Schedule, a cron expression says when. Azure has no separate clock service here: the job contains your code and calls the other services itself, with its managed identity.',
    useCases: ['Starting a Spark job in Fabric through its web API', 'Several copies of a job side by side, each with its share of the work'],
    examAngle: ['A container that runs every night and ends points to a job. A container that answers requests points to an app.', 'The managed identity of the job needs a role on each service that the code calls.'],
  },
  spark: {
    overview:
      'Spark cuts a table into parts and gives each part to a worker. The workers calculate side by side, and only small results travel between them. In Fabric the files live in OneLake, notebooks and job definitions hold the code, and the result can be read by a warehouse or by Power BI without a copy.',
    useCases: ['Cleaning a year of log files into Delta tables', 'Preparing training data for a model'],
    examAngle: ['One platform with warehouse and Power BI points to Fabric. Large Spark teams with their own clusters often choose Azure Databricks.', 'Running a notebook needs the workspace role Contributor. Viewer can only read.'],
  },
  bi: {
    overview:
      'Power BI has two parts. In Power BI Desktop you build a semantic model, with tables, joins and measures, and the pages of a report. In the Power BI service you publish it, share it and refresh it. A model either imports its rows into memory or asks the source for each chart.',
    useCases: ['A finance report with one definition of revenue', 'Reports inside Microsoft Teams'],
    examAngle: ['Fast charts and data that may be some hours old point to Import. Data that must be current points to DirectQuery or Direct Lake.', 'Each reader sees only their own rows: row-level security in the model, not a filter on the page.'],
  },
}
