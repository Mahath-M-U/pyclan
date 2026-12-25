import type { ComponentDetail } from '../../explorer/platform'
import type { Kind } from '../../explorer/types'

/**
 * Longer explanations for the component library: what the service is, more
 * use cases, and how exam questions tend to test it. Written for study; the
 * linked Google Cloud documentation is the authority.
 */
export const GCP_DETAILS: Partial<Record<Kind, ComponentDetail>> = {
  iam: {
    overview:
      'Identity and Access Management decides who can do what on which resource. You grant a role (a set of permissions) to a principal (a user, group or service account) on a resource such as a project, bucket or dataset, and the grant is inherited by everything below it in the resource hierarchy (organization, folders, projects, resources).',
    useCases: ['Separating duties between developers, operators and auditors', 'Letting a Cloud Run service call Vertex AI without any key file'],
    examAngle: [
      'Prefer predefined roles over basic roles (Owner, Editor, Viewer), and custom roles only when no predefined role fits.',
      'Grant roles to groups rather than individual users, and at the lowest level of the hierarchy that works.',
      'Workloads should use attached service accounts or Workload Identity Federation instead of downloaded service account keys.',
    ],
  },
  lb: {
    overview:
      'Cloud Load Balancing is a managed, software-defined load balancer. The global external Application Load Balancer gives one IP address that answers from Google’s edge everywhere in the world (anycast), decrypts HTTPS for you (TLS termination), and routes each request by host name and URL path to backends such as Cloud Run (through a serverless network endpoint group, or NEG), groups of VMs or buckets.',
    useCases: ['Putting Cloud Armor (a web application firewall, or WAF, that blocks common attacks and floods of traffic) in front of an app', 'Serving several services under one domain by URL path'],
    examAngle: [
      'Know the families: Application load balancers (layer 7: they read HTTP requests, so they can route by path) versus Network load balancers (layer 4: they only see TCP or UDP connections), and external versus internal.',
      'Global external Application Load Balancer plus Cloud CDN and Cloud Armor is the usual answer for a public, worldwide web front end.',
    ],
  },
  cdn: {
    overview:
      'Cloud CDN caches content at Google’s edge locations, close to users. It works with the external Application Load Balancer, so the origin can be a bucket, Cloud Run or a VM backend, and only cache misses reach the origin.',
    useCases: ['Cutting latency and origin load for images, scripts and downloads', 'Serving signed URLs for time-limited private content'],
    examAngle: [
      'Cache hit ratio and cache keys decide how much the origin is spared.',
      'Cloud CDN needs the external Application Load Balancer; it is enabled on a backend service or backend bucket.',
    ],
  },
  apigw: {
    overview:
      'API Gateway puts a managed, OpenAPI-defined front door on serverless backends such as Cloud Run and Cloud Run functions. It checks API keys or JWTs (signed tokens that prove who is calling) and applies quotas (limits on how many calls each client may make) before calls reach your code. Apigee is Google’s fuller API management product for larger programmes.',
    useCases: ['Publishing a versioned API to partners', 'Adding authentication to backends without changing their code'],
    examAngle: ['API Gateway for simple serverless APIs; Apigee when you need monetisation, analytics, developer portals or hybrid deployment.'],
  },
  run: {
    overview:
      'Cloud Run runs stateless containers on demand. A container packages your code with everything it needs to run; stateless means an instance keeps nothing between requests, so any copy can answer any request. Each service gets an HTTPS endpoint, scales the number of instances with incoming requests (to zero when idle by default), and bills for the resources used while handling requests. Jobs run containers to completion for batch work.',
    useCases: ['Deploying any language or framework packaged as a container', 'Batch processing with Cloud Run jobs'],
    examAngle: [
      'Stateless containers with HTTP traffic and no cluster to manage point to Cloud Run rather than GKE.',
      'Minimum instances trade cost for fewer cold starts; concurrency lets one instance serve several requests.',
      'Private services need the invoker role (roles/run.invoker) for the calling identity.',
    ],
  },
  functions: {
    overview:
      'Cloud Run functions (formerly Cloud Functions) run a single function in response to an HTTP request or an event, such as a new object in Cloud Storage or a Pub/Sub message. Google builds and runs the container for you; you supply the function code.',
    useCases: ['Resizing an image when it is uploaded', 'Lightweight webhooks and scheduled jobs with Cloud Scheduler'],
    examAngle: ['Event-driven, single-purpose code points to functions; a full web app or custom runtime points to Cloud Run services.'],
  },
  gke: {
    overview:
      'Google Kubernetes Engine runs managed Kubernetes clusters. Kubernetes runs containers in pods across a cluster of machines (nodes). Autopilot mode manages the nodes for you and bills per pod; Standard mode gives you control of the node pools. Google runs the control plane (the part that schedules and tracks everything); regional clusters copy it across zones (separate data centres in one region).',
    useCases: ['Stateful workloads and custom networking that Cloud Run does not cover', 'Running GPU workloads and model serving at scale'],
    examAngle: [
      'Choose Autopilot unless you need node-level control.',
      'Regional clusters for high availability of the control plane; Workload Identity for pods to reach Google APIs without keys.',
    ],
  },
  gce: {
    overview:
      'Compute Engine provides virtual machines in Google’s data centres. You choose the machine type, disk and operating system and manage everything from the OS up. Managed instance groups run many identical VMs and add autoscaling (more VMs under load), autohealing (replacing broken VMs) and rolling updates (upgrading a few at a time).',
    useCases: ['Licensed software tied to a VM', 'Workloads needing specific kernels, GPUs or long-running processes'],
    examAngle: [
      'Spot VMs for fault-tolerant batch work at a lower price; they can be stopped at any time.',
      'Managed instance groups across zones for availability; committed use discounts for steady usage.',
    ],
  },
  storage: {
    overview:
      'Cloud Storage keeps objects (files) in buckets. A bucket has a location (region, dual-region or multi-region) and a default storage class; objects can move between classes with lifecycle rules. It is the usual landing zone for unstructured data.',
    useCases: ['Data lake for analytics with BigQuery external tables', 'Long-term archives with lifecycle rules to Coldline or Archive'],
    examAngle: [
      'Match the class to how often data is read: Standard, Nearline (about monthly), Coldline (about quarterly), Archive (about yearly).',
      'Use uniform bucket-level access with IAM, and signed URLs for time-limited sharing.',
      'Object Versioning and retention policies protect against deletion.',
    ],
  },
  files: {
    overview:
      'Filestore runs an NFS file server for you, on a private address in your VPC. Machines mount it as a folder and all see the same files, with ordinary paths and Linux permissions. You choose a tier and a size; Google runs the server, and you can take backups and snapshots.',
    useCases: ['Volumes that many GKE pods read and write at once', 'Moving software that uses a shared drive to Google Cloud without changing it', 'Shared work folders for rendering or simulation'],
    examAngle: [
      'Several VMs or pods that write to the same files point to Filestore; one VM’s disk points to Persistent Disk or Hyperdisk; objects over HTTPS point to Cloud Storage.',
      'Staying available when a zone fails points to the Regional tier; Zonal and Basic live in one zone.',
      'Very large parallel workloads, such as model training, point to Managed Lustre.',
    ],
  },
  sql: {
    overview:
      'Cloud SQL runs managed MySQL, PostgreSQL and SQL Server. Google handles patching, backups and replication; the high-availability configuration keeps a standby in another zone with automatic failover, and read replicas scale reads.',
    useCases: ['Moving an existing relational app to Google Cloud with few changes', 'Storing pgvector embeddings next to relational data'],
    examAngle: [
      'Cloud SQL for regional relational workloads; Spanner for global scale with strong consistency; AlloyDB for demanding PostgreSQL.',
      'HA protects against zone failure; read replicas do not replace HA.',
    ],
  },
  firestore: {
    overview:
      'Firestore is a serverless document database. Data lives in documents grouped in collections, queries use indexes (prebuilt lookups that keep reads fast), and client libraries can sync changes to phones and browsers in real time. It scales automatically and bills per read, write and stored data.',
    useCases: ['Mobile and web apps with offline sync', 'Per-user agent memory and chat sessions'],
    examAngle: ['Document data with simple queries and automatic scale points to Firestore; wide-column, very high throughput points to Bigtable.'],
  },
  memorystore: {
    overview:
      'Memorystore provides managed Redis (and Valkey and Memcached) reached over your private network. It keeps data in memory (RAM), so reads take well under a millisecond; the Standard tier adds a replica and automatic failover.',
    useCases: ['Caching database queries or model answers', 'Leaderboards, counters and session stores'],
    examAngle: ['A cache is not the source of truth; plan for misses and eviction. Standard tier for availability, Basic tier for disposable caches.'],
  },
  bigquery: {
    overview:
      'BigQuery is a serverless data warehouse that separates storage from compute. You load or stream data into tables and query with SQL; on-demand pricing bills by how many bytes each query reads, while capacity pricing reserves slots (units of query compute) for a fixed price. It also runs ML models (BigQuery ML) and vector search.',
    useCases: ['Dashboards with Looker or Looker Studio', 'Training simple models in SQL with BigQuery ML'],
    examAngle: [
      'Partition and cluster tables to scan less data and cut cost.',
      'Analytics on large data points to BigQuery; transactional rows point to Cloud SQL or Spanner.',
    ],
  },
  pubsub: {
    overview:
      'Pub/Sub is a global messaging service. Publishers send messages to a topic; each subscription receives a copy and delivers it by pull or push. A subscriber acknowledges (acks) a message once it has processed it; a message that is not acked in time is delivered again.',
    useCases: ['Streaming events into Dataflow and BigQuery', 'Dead-letter topics for messages that keep failing'],
    examAngle: [
      'Pub/Sub delivers at least once by default, so a message can arrive twice; subscribers should be idempotent (handling the same message twice has the same effect as once).',
      'Pub/Sub for many-to-many event fan-out; Cloud Tasks for one-to-one work with rate control.',
    ],
  },
  tasks: {
    overview:
      'Cloud Tasks queues individual units of work and dispatches each one to an HTTP target, such as a Cloud Run service, at a rate you control. It retries failed tasks with backoff (waiting longer after each failure) and can schedule a task for later.',
    useCases: ['Sending emails or webhooks without blocking the user request', 'Deferring work to a specific time'],
    examAngle: ['Explicit dispatch to one handler with rate limits and retries points to Cloud Tasks rather than Pub/Sub.'],
  },
  workflows: {
    overview:
      'Workflows runs a defined sequence of steps written in YAML or JSON: calling Google Cloud APIs and HTTP endpoints, branching, waiting and retrying. It keeps the state of each execution, so long processes survive between steps.',
    useCases: ['Orchestrating a document pipeline across several services', 'Coordinating calls with retries and compensation steps'],
    examAngle: ['Workflows for service orchestration; Cloud Composer (managed Apache Airflow) for data pipelines with many scheduled DAGs (graphs of dependent jobs).'],
  },
  secret: {
    overview:
      'Secret Manager stores API keys, passwords and certificates as versioned secrets. Access is granted per secret with IAM (Secret Manager Secret Accessor), and every access can be audited.',
    useCases: ['Injecting secrets into Cloud Run as environment variables or volumes', 'Rotating credentials by adding new versions'],
    examAngle: ['Never put secrets in code or images; grant accessor on the specific secret to the service account that needs it.'],
  },
  gemini: {
    overview:
      'Gemini models on Vertex AI generate text and code from prompts that can include images, audio, video and documents. They support function calling, so the model can ask your code to run a tool, and grounding with Google Search or your own data.',
    useCases: ['Summarising and classifying documents', 'Multimodal questions over images or video'],
    examAngle: [
      'Grounding and RAG (retrieval-augmented generation: looking up relevant documents and putting them in the prompt) reduce hallucination (confident but wrong answers) on company data; fine-tuning changes style or task behaviour.',
      'Choose a smaller, faster model for high-volume simple tasks and a larger one for complex reasoning.',
    ],
  },
  embeddings: {
    overview:
      'Vertex AI text embedding models turn text into numeric vectors, so texts with similar meaning have nearby vectors. The same model must embed both the documents and the questions for search to work.',
    useCases: ['Clustering and deduplicating documents', 'Finding similar support tickets'],
    examAngle: ['Embeddings power semantic search and RAG retrieval; re-embed everything if you change the embedding model.'],
  },
  vectorsearch: {
    overview:
      'Vertex AI Vector Search stores embeddings in an index and finds the vectors closest to a question’s vector. It uses approximate nearest-neighbour (ANN) search, which trades a tiny amount of accuracy for very fast answers over millions of vectors. The index is deployed to an endpoint that your app queries.',
    useCases: ['Product recommendations by similarity', 'Hybrid search combining keyword and vector signals'],
    examAngle: ['Vector Search for large-scale low-latency similarity; pgvector (a PostgreSQL extension for vectors) in Cloud SQL or AlloyDB when vectors live next to relational data.'],
  },
  agent: {
    overview:
      'Vertex AI Agent Engine (Agent Runtime) hosts agents in a managed runtime. An agent sends the conversation to a model, the model may ask for a tool call, the runtime runs the tool and returns the result, and the loop continues until the model answers. Agents can be built with frameworks such as the Agent Development Kit.',
    useCases: ['Customer support agents that look up orders through your APIs', 'Research agents that query BigQuery and summarise'],
    examAngle: ['Give each agent a dedicated service account with least privilege; tools are where agents touch real data.'],
  },
  docai: {
    overview:
      'Document AI extracts text, layout, tables and fields from documents with processors: general OCR and layout parsers, and specialised processors for invoices, receipts and identity documents. Custom extractors can be trained on your own forms.',
    useCases: ['Invoice and receipt processing for finance', 'Splitting and classifying mixed document batches'],
    examAngle: ['Choose a specialised processor when one exists for the document type; use human review for low-confidence fields.'],
  },
  dns: {
    overview:
      'Cloud DNS answers the question which address belongs to a name. A managed zone holds the records of one domain: A for an IPv4 address, AAAA for IPv6, CNAME for another name, MX for mail. Every answer carries a lifetime, and until it is over, computers reuse the answer without asking again.',
    useCases: ['Sending a tenth of the visitors to a new version, by weight', 'Letting on-premises servers and VPC networks find each other by name'],
    examAngle: ['A private name for a VPC points to a private zone.', 'Before a move, lower the TTL first. Afterwards it is too late, because the old answer is already out.'],
  },
  waf: {
    overview:
      'Google Cloud Armor is a list of rules, called a security policy, that is attached to the backend service of a load balancer. Each rule has a condition, a priority and an action such as allow, deny(403) or rate limit. The lowest number is checked first, and a default rule decides about the rest.',
    useCases: ['Allowing an admin page only from the office network', 'Finding unusual traffic with Adaptive Protection'],
    examAngle: ['SQL injection, cross-site scripting or rate limits at a load balancer point to Cloud Armor. Sign-in for a page points to Identity-Aware Proxy.', 'Preview mode is the answer when a rule must be tested on real traffic without risk.'],
  },
  scheduler: {
    overview:
      'Cloud Scheduler is a managed cron service. A job has a schedule, a time zone and a target: a web address, a Pub/Sub topic or an App Engine app. For a private target it adds a token for the service account you name, and counts the run as done when the target answers with success.',
    useCases: ['Refreshing a cached report every hour', 'Starting a Spark job through its web API'],
    examAngle: ['Say “at least once” and “idempotent” in the same sentence: the target must cope with a second call.', 'It starts one thing at a time. Steps that wait for each other belong in Workflows.'],
  },
  spark: {
    overview:
      'Spark cuts a table into parts and gives each part to a worker. The workers calculate side by side, and only small results travel between them. The service brings the machines: for a serverless batch it scales up and down with the job, and on a cluster you choose machines and versions yourself.',
    useCases: ['Cleaning a year of log files into Parquet', 'Preparing training data for a model'],
    examAngle: ['Existing Spark or Hadoop code with little change points here. New pipelines without Spark code often point to Dataflow or BigQuery.', 'The job needs a service account that may read the source and write the target.'],
  },
  bi: {
    overview:
      'Data Studio connects to BigQuery, Cloud SQL, Google Sheets and many other sources. You draw charts on a page, and each chart becomes a query. It stores the page and its settings, and your data stays where it is, apart from answers that are reused for a while.',
    useCases: ['A public page with open data', 'A first look at a new table'],
    examAngle: ['Drag-and-drop reports without cost point to Data Studio. A governed model with defined metrics points to Looker.', 'Row rules belong in the data source, not in a filter on the page.'],
  },
}
