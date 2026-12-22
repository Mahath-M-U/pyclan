import type { PlatformKey } from '../explorer/pricing'
import type { Kind } from '../explorer/types'

/**
 * What the Compare page adds to the explorers' catalogues: a name for each
 * job that fits every platform, how the three services differ, and when each
 * one fits. The guidance restates facts from the catalogues, which link to
 * each provider's documentation. It names no overall winner.
 */

/** Every job but the users themselves. */
export type JobKind = Exclude<Kind, 'client'>

/** The kind of job each component does, in words that fit every platform. */
export const JOB: Record<JobKind, string> = {
  iam: 'Access control',
  lb: 'Load balancer',
  cdn: 'Content delivery network',
  apigw: 'API gateway',
  run: 'Serverless containers',
  functions: 'Functions',
  gke: 'Managed Kubernetes',
  gce: 'Virtual machines',
  storage: 'Object storage',
  sql: 'Relational database',
  firestore: 'Document and key-value database',
  memorystore: 'In-memory cache',
  bigquery: 'Data warehouse and SQL analytics',
  pubsub: 'Events and publish-subscribe',
  tasks: 'Task and message queue',
  workflows: 'Workflow orchestration',
  secret: 'Secrets',
  gemini: 'Generative AI models',
  embeddings: 'Embedding models',
  vectorsearch: 'Vector search',
  agent: 'Agent runtime',
  docai: 'Document extraction',
}

export const JOB_KINDS = Object.keys(JOB) as JobKind[]
export const isJob = (k: string): k is JobKind => Object.hasOwn(JOB, k)

export interface Guide {
  /** The one difference to know first. */
  difference: string
  /** Finishes the sentence "Choose this when…" for each platform. */
  choose: Record<PlatformKey, string>
}

export const GUIDE: Record<JobKind, Guide> = {
  iam: {
    difference: 'What you grant differs: Google Cloud and Azure give a role to an identity, while AWS policies list the exact API actions allowed.',
    choose: {
      gcp: 'You want ready-made roles bound to a project or a single resource, with service accounts for apps.',
      aws: 'You want control over each API action, and policies on resources as well as on callers.',
      azure: 'Your people already sign in with Microsoft Entra, and apps can use managed identities. Some services keep their own access model.',
    },
  },
  lb: {
    difference: 'Reach differs: Google’s load balancer is global behind one address, while the AWS and Azure services here are regional.',
    choose: {
      gcp: 'Users in several regions should reach one address.',
      aws: 'Your ECS, EKS or EC2 targets sit in one Region across two or more zones.',
      azure: 'Your backends are in one region and you want an optional web application firewall. For users across continents, use Front Door.',
    },
  },
  cdn: {
    difference: 'What sits behind it differs: Cloud CDN works in front of a Google load balancer, CloudFront takes any origin, and Front Door also routes between regions.',
    choose: {
      gcp: 'You already use Cloud Load Balancing and want to cache what it serves.',
      aws: 'You serve files from S3, a load balancer or any other origin.',
      azure: 'You want one global entry point that both routes and caches. Expect a base fee as well as usage.',
    },
  },
  apigw: {
    difference: 'Billing and scope differ: Google and AWS charge per call, while Azure API Management mostly charges for the hours a gateway exists.',
    choose: {
      gcp: 'You want keys and quotas in front of serverless backends, set up from an OpenAPI spec.',
      aws: 'You need REST, HTTP or WebSocket APIs, often in front of Lambda.',
      azure: 'You need detailed policies, such as rewriting requests or validating tokens. The Consumption tier charges per call.',
    },
  },
  run: {
    difference: 'Idle cost differs: Cloud Run and Container Apps can scale to zero, while Fargate keeps at least one task running and billed.',
    choose: {
      gcp: 'Traffic is spiky or often idle, and you want IAM to check who may call the service.',
      aws: 'The service runs all the time, and you choose the zones and the load balancer yourself.',
      azure: 'Traffic is spiky or often idle, and you want built-in sign-in with Microsoft Entra ID.',
    },
  },
  functions: {
    difference: 'They do the same job with different limits: Lambda stops at 15 minutes, Google’s functions run on Cloud Run, and Azure’s plan can keep instances ready.',
    choose: {
      gcp: 'You may outgrow a function: it already runs on Cloud Run and shares its settings.',
      aws: 'Work is short, starts from events in other AWS services, and finishes within 15 minutes.',
      azure: 'You want triggers for HTTP, queues and events, with the option to pay for always ready instances.',
    },
  },
  gke: {
    difference: 'The control plane differs: AWS and Azure spread it across zones for you, while Google lets you pick a zonal or a regional cluster.',
    choose: {
      gcp: 'You would rather pay for pods than manage nodes (Autopilot). Pick a regional cluster to survive a zone failure.',
      aws: 'Your team knows Kubernetes and your other services are on AWS. Spread the nodes across zones yourself.',
      azure: 'You want node pools that span zones, or a control plane whose fee depends on the tier.',
    },
  },
  gce: {
    difference: 'These are close equivalents. On all three, one machine lives in one zone, and you patch the operating system yourself.',
    choose: {
      gcp: 'The rest of your system is on Google Cloud. Use groups across zones for resilience.',
      aws: 'The rest of your system is on AWS. Use an Auto Scaling group across zones for resilience.',
      azure: 'The rest of your system is on Azure. Use a scale set across zones for resilience.',
    },
  },
  storage: {
    difference: 'Archived files differ most: Google reads every class in milliseconds, while the coldest AWS and Azure tiers must be restored first, which can take hours.',
    choose: {
      gcp: 'You may need archived files at once, or want dual-region or multi-region buckets.',
      aws: 'You want the widest range of archive classes and can wait for a restore from the coldest ones.',
      azure: 'You want to choose how data is replicated for each storage account, and can wait up to 15 hours for archived files.',
    },
  },
  sql: {
    difference: 'The engines differ: RDS offers six, Cloud SQL three, and the Azure service here is PostgreSQL only.',
    choose: {
      gcp: 'You need MySQL, PostgreSQL or SQL Server. For writes across regions, look at Spanner.',
      aws: 'You need Oracle, Db2 or MariaDB, or want one service for several engines.',
      azure: 'You use PostgreSQL and want failover with no data loss, using zone-redundant high availability.',
    },
  },
  firestore: {
    difference: 'What you are billed for differs: Firestore counts documents, DynamoDB counts requests or reserved capacity, and Cosmos DB counts request units.',
    choose: {
      gcp: 'You want a serverless document database for app state, with a multi-region option.',
      aws: 'You know how the data will be read and can design the keys around it.',
      azure: 'You want to choose between serverless and provisioned, with a multi-region option.',
    },
  },
  memorystore: {
    difference: 'Failover differs: on Google and AWS you add a replica, while on Azure high availability cannot be turned off once it is on.',
    choose: {
      gcp: 'You want Redis priced by the capacity you set. Use the Standard tier for failover.',
      aws: 'You want a choice of Valkey, Redis OSS or Memcached, or a serverless option.',
      azure: 'You want sizes balanced for memory or compute, with zone redundancy where the region supports it.',
    },
  },
  bigquery: {
    difference: 'Where data lives and what you pay for differ: BigQuery and Athena can charge by data scanned, while Fabric charges for reserved capacity.',
    choose: {
      gcp: 'You want a full warehouse with no servers, paying for what each query scans or for reserved capacity.',
      aws: 'Your data is already files in S3 and you query it now and then.',
      azure: 'You use Microsoft Fabric and T-SQL, and run enough queries to fill a fixed capacity.',
    },
  },
  pubsub: {
    difference: 'Delivery and billing differ: Pub/Sub is global and charges by data volume, while SNS and Event Grid are regional and charge by message count.',
    choose: {
      gcp: 'Publishers and subscribers are in several regions, or messages are small.',
      aws: 'One event should go straight to several Lambda functions or SQS queues.',
      azure: 'You react to events from Azure services, such as a new blob, and want scheduled retries.',
    },
  },
  tasks: {
    difference: 'Who moves the work differs: Cloud Tasks pushes each task to your handler, while SQS and Service Bus hold messages until a consumer takes them.',
    choose: {
      gcp: 'You want the queue to call an HTTP handler at a rate you set.',
      aws: 'Consumers should pull work at their own pace, with a simple charge per request.',
      azure: 'You need ordered processing, or queues and topics in one service. The Standard tier has a monthly base charge.',
    },
  },
  workflows: {
    difference: 'Options differ: Step Functions has separate modes for long and for high-volume runs, and Logic Apps comes with connectors to other services.',
    choose: {
      gcp: 'You chain service and API calls and want to pay per step.',
      aws: 'You need long, auditable runs (Standard) or many short ones (Express).',
      azure: 'You want ready-made connectors, or workflows started by an HTTP request.',
    },
  },
  secret: {
    difference: 'Billing differs: Google and AWS charge for each stored secret as well as for reads, while Azure charges for operations only.',
    choose: {
      gcp: 'You want access set on each secret, and a choice of global or regional secrets.',
      aws: 'You want a function to rotate secrets on a schedule.',
      azure: 'You want secrets, keys and certificates in one vault.',
    },
  },
  gemini: {
    difference: 'The model families differ: Google’s own Gemini models, models from Amazon and other providers on Bedrock, and Azure OpenAI among others on Foundry.',
    choose: {
      gcp: 'You want Gemini models, on a regional or a global endpoint.',
      aws: 'You want models from several providers behind one API.',
      azure: 'You want Azure OpenAI models, or throughput you reserve in advance.',
    },
  },
  embeddings: {
    difference: 'They do the same job, but vectors from different models cannot be mixed, so changing provider means embedding every document again.',
    choose: {
      gcp: 'Your vector search and language model are already on Google Cloud.',
      aws: 'You already call models through Bedrock, which uses the same permission.',
      azure: 'You already deploy models in Foundry, which uses the same role.',
    },
  },
  vectorsearch: {
    difference: 'What is stored differs: Google’s service keeps vectors only, while Azure AI Search keeps the text too and can mix keyword and vector search.',
    choose: {
      gcp: 'Your source text already lives elsewhere and you need the nearest vectors.',
      aws: 'You want capacity managed for you, and can set up both access layers.',
      azure: 'You want keyword and vector search together over the same documents.',
    },
  },
  agent: {
    difference: 'Billing differs: Google and AWS charge for compute while the agent runs plus model tokens, and Azure charges for model tokens and the tools used.',
    choose: {
      gcp: 'You build with Agent Development Kit, LangGraph or LangChain and want sessions and memory included.',
      aws: 'You bring agent code in any framework and want to pay only while it runs.',
      azure: 'You build in Microsoft Foundry and want separate roles for building agents and for talking to them.',
    },
  },
  docai: {
    difference: 'All three charge per page. They differ in where they run and in which document types have ready-made models.',
    choose: {
      gcp: 'You want specialised parsers for invoices and forms, and can process in the US or EU.',
      aws: 'You need printed and handwritten text, forms and tables.',
      azure: 'You want prebuilt invoice and receipt models, or to train your own.',
    },
  },
}

/** What to know when reading a job's monthly figures. */
export const COST_NOTES: Partial<Record<JobKind, string>> = {
  run: 'Fargate keeps at least one task running, so it costs the same with no traffic. The other two can scale to zero.',
  functions: 'Lambda and Azure Functions bill memory, while Google bills CPU and memory, so the figures depend on how much memory your function needs.',
  tasks: 'Service Bus Standard has a monthly base charge that includes the first 13 million operations.',
  bigquery: 'Fabric is billed by reserved capacity, not by query, so it has no figure to set beside the other two.',
  gemini: 'Each figure uses that provider’s small, fast model. Models differ in quality, so test them on your own task before comparing price alone.',
  embeddings: 'The models differ in quality and vector size, so test them on your own documents before comparing price alone.',
}

/**
 * Jobs that every platform covers but the explorers and simulators do not model
 * yet. Names only: the same job, as each provider names its service.
 */
export const NOT_YET: { job: string; gcp: string; aws: string; azure: string }[] = [
  { job: 'Monitoring and logs', gcp: 'Cloud Monitoring and Cloud Logging', aws: 'Amazon CloudWatch', azure: 'Azure Monitor' },
  { job: 'DNS', gcp: 'Cloud DNS', aws: 'Amazon Route 53', azure: 'Azure DNS' },
  { job: 'Private network', gcp: 'Virtual Private Cloud (VPC)', aws: 'Amazon VPC', azure: 'Azure Virtual Network' },
  { job: 'Container images', gcp: 'Artifact Registry', aws: 'Amazon ECR', azure: 'Azure Container Registry' },
  { job: 'Encryption keys', gcp: 'Cloud Key Management Service', aws: 'AWS Key Management Service', azure: 'Azure Key Vault (keys)' },
  { job: 'Sign-in for your app’s users', gcp: 'Identity Platform', aws: 'Amazon Cognito', azure: 'Microsoft Entra External ID' },
  { job: 'Data integration (ETL)', gcp: 'Cloud Data Fusion', aws: 'AWS Glue', azure: 'Azure Data Factory' },
  { job: 'Speech to text', gcp: 'Speech-to-Text', aws: 'Amazon Transcribe', azure: 'Azure AI Speech' },
]
