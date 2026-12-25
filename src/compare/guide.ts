import {
  Activity,
  AppWindow,
  ArchiveRestore,
  Blocks,
  BookMarked,
  BrainCircuit,
  Cable,
  Combine,
  DatabaseZap,
  Disc3,
  FolderSync,
  Languages,
  Layers3,
  LockKeyhole,
  LogIn,
  Mic,
  Network,
  Package,
  Rocket,
  Waves,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PlatformKey } from '../explorer/pricing'
import type { Category, Kind } from '../explorer/types'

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
  files: 'Shared file storage',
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
  dns: 'DNS',
  waf: 'Web application firewall',
  scheduler: 'Scheduled jobs',
  spark: 'Apache Spark',
  bi: 'Dashboards and reports',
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
    difference: 'Idle cost differs: Cloud Run and Container Apps scale to zero and wake on a request, while Fargate bills each task for as long as it runs, so a web service needs at least one.',
    choose: {
      gcp: 'Traffic is spiky or often idle, and you want IAM to check who may call the service.',
      aws: 'The service runs all the time, and you choose the zones and the load balancer yourself.',
      azure: 'Traffic is spiky or often idle, and you want built-in sign-in with Microsoft Entra ID.',
    },
  },
  functions: {
    difference: 'They do the same job with different limits: Lambda stops at 30 minutes, Google’s functions run on Cloud Run, and Azure’s plan can keep instances ready.',
    choose: {
      gcp: 'You may outgrow a function: it already runs on Cloud Run and shares its settings.',
      aws: 'Work is short, starts from events in other AWS services, and finishes within 30 minutes.',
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
  files: {
    difference: 'Sizing and protocol differ: EFS grows by itself, while Azure Files and Filestore bill the size you set. Only Azure Files also speaks SMB, the protocol of Windows file shares.',
    choose: {
      gcp: 'GKE pods or virtual machines share a folder over NFS, and you can plan for at least 100 GiB.',
      aws: 'Linux machines, containers or Lambda functions share files, and you do not want to plan capacity. For Windows, look at Amazon FSx.',
      azure: 'Windows machines need a network drive, or your containers share files over SMB or NFS.',
    },
  },
  sql: {
    difference: 'The engines differ: RDS offers six and Cloud SQL three, each in one service, while Azure has a separate service for SQL Server, PostgreSQL and MySQL.',
    choose: {
      gcp: 'You need MySQL, PostgreSQL or SQL Server. For writes across regions, look at Spanner.',
      aws: 'You need Oracle, Db2 or MariaDB, or want one service for several engines.',
      azure: 'Your app is built for SQL Server, which Azure SQL Database runs, or you use PostgreSQL or MySQL and want a standby in another zone.',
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
    difference: 'What you pay for differs: BigQuery can charge by data scanned, Redshift charges for compute while it runs, and Fabric charges for a capacity whose size you choose.',
    choose: {
      gcp: 'You want a full warehouse with no servers, paying for what each query scans or for reserved capacity.',
      aws: 'You want a warehouse beside your other AWS data, serverless or on a cluster you size. For SQL now and then over files in S3, use Athena instead.',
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
    difference: 'What is stored differs: Google’s Vector Search keeps vectors only, while OpenSearch Serverless and Azure AI Search keep the text beside them. All three can combine keyword and vector search.',
    choose: {
      gcp: 'Your source text already lives elsewhere and you need the nearest vectors.',
      aws: 'You want capacity managed for you, down to zero when idle in a NextGen collection, and can set up both access layers.',
      azure: 'You want text and vectors in one index, with keyword, vector or combined search over the same documents.',
    },
  },
  agent: {
    difference: 'Billing differs: Google and AWS charge for compute while the agent runs plus model tokens. Azure does the same for hosted agents, which run your own code, but its basic prompt agents cost only model tokens and the tools used.',
    choose: {
      gcp: 'You build with Agent Development Kit, LangGraph or LangChain and want sessions and memory included.',
      aws: 'You bring agent code in any framework and want to pay only while it runs.',
      azure: 'You build in Microsoft Foundry and want separate roles for building agents and for talking to them.',
    },
  },
  docai: {
    difference: 'All three charge per page. They differ in where they run and in which document types have ready-made models.',
    choose: {
      gcp: 'You want specialised parsers for invoices and forms, and can process in the US or EU. A few single regions have limited support.',
      aws: 'You need printed and handwritten text, forms and tables, or fields from invoices, receipts and identity documents.',
      azure: 'You want prebuilt invoice and receipt models, or to train your own.',
    },
  },
  dns: {
    difference: 'What comes with it differs: Route 53 also registers domains and checks health, Cloud DNS routes by weight, place or failover, and Azure DNS only hosts zones and leaves routing to Traffic Manager.',
    choose: {
      gcp: 'Your services run on Google Cloud and you want public and private zones, with simple routing rules.',
      aws: 'You want the domain, its records, health checks and routing between Regions in one place.',
      azure: 'You point names at Front Door or Application Gateway, or need private names inside a virtual network.',
    },
  },
  waf: {
    difference: 'Where the rules sit differs: Cloud Armor works at Google’s load balancer, AWS WAF at CloudFront, a load balancer or API Gateway, and Azure’s firewall at Front Door or Application Gateway.',
    choose: {
      gcp: 'Your traffic comes in through a Google load balancer.',
      aws: 'You want to protect an API or a CDN directly, with many ready-made rule groups.',
      azure: 'You already pay for Front Door Premium or the WAF tier of Application Gateway, which include it.',
    },
  },
  scheduler: {
    difference: 'What a schedule starts differs: Cloud Scheduler calls an address or a topic, EventBridge Scheduler calls AWS services directly, and on Azure the scheduled thing is your own container.',
    choose: {
      gcp: 'The target has a web address or listens to Pub/Sub. A job costs the same however often it runs.',
      aws: 'You want to call an AWS service without code in between, or need one-time schedules in large numbers.',
      azure: 'Your work already runs in a container, and UTC is fine for the schedule.',
    },
  },
  spark: {
    difference: 'How you pay differs: Google Cloud and EMR Serverless bill the seconds a job runs, while Fabric uses a capacity that you share with the warehouse and reports.',
    choose: {
      gcp: 'You have Spark code and data in Cloud Storage or BigQuery, and want no cluster to look after.',
      aws: 'Your files are in S3, and you want Spark or Hive without a cluster.',
      azure: 'You use Fabric and Power BI, and want the result to be there without a copy. For large Spark teams, look at Azure Databricks as well.',
    },
  },
  bi: {
    difference: 'The cost of a reader differs: Data Studio has no cost, Quick Sight charges for users, and Power BI needs a licence for each person or a large enough capacity.',
    choose: {
      gcp: 'You want quick reports on BigQuery that are easy to share. For one governed model, look at Looker.',
      aws: 'You put charts into your own app, or many people read dashboards on data in AWS.',
      azure: 'Your company works with Microsoft 365 and wants shared models with strong calculations.',
    },
  },
}

/** What to know when reading a job's monthly figures. */
export const COST_NOTES: Partial<Record<JobKind, string>> = {
  run: 'These figures keep at least one Fargate task running, so it costs the same with no traffic. The other two scale to zero.',
  functions: 'Lambda and Azure Functions bill memory, while Google bills CPU and memory, so the figures depend on how much memory your function needs. Azure also bills at least one second each time an instance runs, so short requests that arrive one by one cost more there.',
  files: 'EFS bills only what is stored, plus each GB read. Azure Files bills the size you set. Filestore bills at least 100 GiB and 2,000 operations a second here, so it costs more for a small share.',
  tasks: 'Service Bus Standard has a monthly base charge that includes the first 13 million operations.',
  dns: 'These figures assume that one request in ten needs a lookup, because the others remember the answer. The domain name itself is extra.',
  waf: 'Azure has no separate price here: the firewall is part of the Front Door or Application Gateway tier. AWS changes to a price per protected resource on 1 February 2027.',
  scheduler: 'Google bills each job, AWS each run, and Azure the seconds that your container works. What the schedule starts is billed on its own.',
  spark: 'These figures are for one job each night and do not change with traffic. Fabric is billed for the capacity you set up, so it has no figure to set beside the other two.',
  bi: 'Dashboards are billed by reader or capacity, not by request, so there are no figures to compare here.',
  bigquery: 'The AWS figure is for Amazon Athena, which bills by data scanned as BigQuery does. Redshift bills for compute time and is not priced here. Fabric is billed for the capacity you set up, not by query, so it has no figure either.',
  gemini: 'Each figure uses that provider’s small, fast model. Models differ in quality, so test them on your own task before comparing price alone.',
  embeddings: 'The models differ in quality and vector size, so test them on your own documents before comparing price alone.',
}

/** Everyday words people search with that the job and service names leave out. */
export const ALSO: Partial<Record<JobKind, string>> = {
  iam: 'permissions roles policies identity rbac entra',
  lb: 'alb elb traffic https',
  cdn: 'cache edge static',
  apigw: 'rest endpoint',
  run: 'docker container ecs serverless',
  functions: 'serverless faas cloud functions',
  gke: 'k8s containers',
  gce: 'vm server instance',
  storage: 'bucket file blob s3 gcs',
  files: 'efs elastic file system nfs smb share network drive nas fsx',
  sql: 'postgres postgresql mysql sql server mssql rds azure database',
  firestore: 'nosql mongodb',
  memorystore: 'redis valkey memcached',
  bigquery: 'analytics reporting athena s3 olap',
  pubsub: 'messaging topic pub/sub',
  tasks: 'messaging jobs',
  workflows: 'pipeline state machine',
  secret: 'password api key vault',
  gemini: 'llm ai gpt claude nova bedrock',
  embeddings: 'rag vectors',
  vectorsearch: 'rag database',
  agent: 'agentic ai',
  docai: 'ocr pdf invoice',
  dns: 'domain names zone records route 53',
  waf: 'waf ddos attacks sql injection security',
  scheduler: 'cron timer nightly job eventbridge',
  spark: 'dataproc emr databricks fabric big data pyspark',
  bi: 'bi business intelligence looker studio quicksight power bi charts',
}

/** One sentence on a service where the first sentence of its catalogue summary says too little. */
const BRIEF: Partial<Record<`${PlatformKey}:${JobKind}`, string>> = {
  'gcp:pubsub': 'Messaging between services: publishers send to a topic, and subscribers process the message later.',
  'gcp:firestore': 'Serverless document database, a good fit for chat history and agent session state.',
  'aws:tasks': 'Message queues that consumers pull from; a message that is not deleted in time appears again.',
  'aws:gke': 'Managed Kubernetes: AWS runs the control plane, and you choose where the worker nodes run.',
  'aws:storage': 'Object storage for files, in buckets, where most classes return data in milliseconds.',
  'azure:tasks': 'Enterprise message queues and topics, where a receiver locks a message while working on it.',
  'azure:gke': 'Managed Kubernetes: Microsoft runs the control plane, and you choose how node pools use zones.',
  'aws:bigquery': 'Managed data warehouse, serverless or on clusters. Amazon Athena is the serverless option for SQL over files in S3.',
  'azure:sql': 'Azure SQL Database runs the SQL Server engine; Azure Database covers PostgreSQL and MySQL.',
}

/** The first sentence of a catalogue summary, or the one written for it above. */
export const inBrief = (p: PlatformKey, k: JobKind, summary: string): string => BRIEF[`${p}:${k}`] ?? summary.match(/^.*?[.](?=\s|$)/)?.[0] ?? summary

interface NotYet {
  job: string
  cat: Category | 'Monitoring' | 'DevOps'
  also?: string
  icon: LucideIcon
  names: Record<PlatformKey, string>
  about: Record<PlatformKey, string>
}

/**
 * Jobs that every platform covers but the explorers and simulators do not model
 * yet: the service each provider has for it, and a sentence on what it does.
 */
export const NOT_YET: NotYet[] = [
  {
    job: 'Speech to text',
    cat: 'Agentic AI',
    also: 'transcription audio',
    icon: Mic,
    names: { gcp: 'Speech-to-Text', aws: 'Amazon Transcribe', azure: 'Azure Speech' },
    about: {
      gcp: 'Turns recorded or live audio into text.',
      aws: 'Turns recorded or streaming speech into text.',
      azure: 'Turns speech into text, and also offers text to speech and speech translation.',
    },
  },
  {
    job: 'Container images',
    cat: 'Compute',
    also: 'docker registry',
    icon: Package,
    names: { gcp: 'Artifact Registry', aws: 'Amazon ECR', azure: 'Azure Container Registry' },
    about: {
      gcp: 'Stores container images and language packages, such as Python and npm packages.',
      aws: 'Stores container images in private or public repositories.',
      azure: 'Stores container images and related artifacts in a private registry.',
    },
  },
  {
    job: 'Private network',
    cat: 'Networking',
    also: 'vnet subnet',
    icon: Network,
    names: { gcp: 'Virtual Private Cloud (VPC)', aws: 'Amazon VPC', azure: 'Azure Virtual Network' },
    about: {
      gcp: 'A global private network whose subnets each belong to one region.',
      aws: 'A private network in one Region, with each subnet in one Availability Zone.',
      azure: 'A private network in one region, divided into subnets that can span its zones.',
    },
  },
  {
    job: 'Encryption keys',
    cat: 'Security',
    also: 'kms',
    icon: LockKeyhole,
    names: { gcp: 'Cloud Key Management Service', aws: 'AWS Key Management Service', azure: 'Azure Key Vault (keys)' },
    about: {
      gcp: 'Creates and controls encryption keys, in software or in hardware security modules.',
      aws: 'Creates and controls the keys that encrypt data across AWS services.',
      azure: 'Keeps encryption keys in the same vault service that stores secrets and certificates.',
    },
  },
  {
    job: 'Sign-in for your app’s users',
    cat: 'Security',
    also: 'login authentication',
    icon: LogIn,
    names: { gcp: 'Identity Platform', aws: 'Amazon Cognito', azure: 'Microsoft Entra External ID' },
    about: {
      gcp: 'Adds sign-in to your app with email, phone, social accounts, SAML or OpenID Connect.',
      aws: 'User pools handle sign-up and sign-in; identity pools give users temporary AWS credentials.',
      azure: 'Lets customers and partners sign in to your apps with an email or a social account.',
    },
  },
  {
    job: 'Data integration (ETL)',
    cat: 'Data and analytics',
    also: 'pipeline',
    icon: Combine,
    names: { gcp: 'Cloud Data Fusion', aws: 'AWS Glue', azure: 'Azure Data Factory' },
    about: {
      gcp: 'Builds data pipelines in a visual editor, based on the open-source CDAP project.',
      aws: 'Serverless service that finds, prepares and moves data, with a shared Data Catalog.',
      azure: 'Builds pipelines that copy and transform data between many sources.',
    },
  },
  {
    job: 'Monitoring and logs',
    cat: 'Monitoring',
    also: 'metrics alerts observability',
    icon: Activity,
    names: { gcp: 'Cloud Monitoring and Cloud Logging', aws: 'Amazon CloudWatch', azure: 'Azure Monitor' },
    about: {
      gcp: 'Collects metrics and logs from Google Cloud and your apps, and sends alerts.',
      aws: 'Collects metrics and logs from AWS resources and your apps, and raises alarms.',
      azure: 'Collects metrics and logs from Azure resources and your apps, and sends alerts.',
    },
  },
  {
    job: 'Disks for virtual machines',
    cat: 'Storage and databases',
    also: 'block storage ebs volume ssd',
    icon: Disc3,
    names: { gcp: 'Persistent Disk and Hyperdisk', aws: 'Amazon EBS', azure: 'Azure managed disks' },
    about: {
      gcp: 'Block storage for virtual machines and containers. Hyperdisk lets you set speed and size separately.',
      aws: 'Block storage volumes that you attach to EC2 instances and use like a local drive.',
      azure: 'Block storage volumes for virtual machines, in five types from standard HDD to Ultra Disk.',
    },
  },
  {
    job: 'High-performance cloud database',
    cat: 'Storage and databases',
    also: 'aurora alloydb spanner sql server',
    icon: DatabaseZap,
    names: { gcp: 'AlloyDB for PostgreSQL', aws: 'Amazon Aurora', azure: 'Azure SQL Database Hyperscale' },
    about: {
      gcp: 'A PostgreSQL-compatible database with an engine built by Google.',
      aws: 'A relational database that works with MySQL and PostgreSQL and is built for higher throughput.',
      azure: 'The tier of Azure SQL Database that keeps compute and storage apart and grows to 128 TB.',
    },
  },
  {
    job: 'Bulk file transfer',
    cat: 'Storage and databases',
    also: 'migration copy sync',
    icon: FolderSync,
    names: { gcp: 'Storage Transfer Service', aws: 'AWS DataSync', azure: 'Azure Storage Mover' },
    about: {
      gcp: 'Moves files between clouds, your own storage and Cloud Storage.',
      aws: 'Copies files and objects to, from and between AWS storage services.',
      azure: 'Migrates files and objects to Azure from your own storage and from other clouds.',
    },
  },
  {
    job: 'Backup',
    cat: 'Storage and databases',
    also: 'restore disaster recovery',
    icon: ArchiveRestore,
    names: { gcp: 'Backup and DR', aws: 'AWS Backup', azure: 'Azure Backup' },
    about: {
      gcp: 'Backs up virtual machines, disks, databases and file shares under one set of rules.',
      aws: 'Sets backup rules for many AWS services in one place.',
      azure: 'Backs up Azure and on-premises systems without backup servers to run.',
    },
  },
  {
    job: 'Batch jobs',
    cat: 'Compute',
    also: 'hpc batch computing',
    icon: Layers3,
    names: { gcp: 'Batch', aws: 'AWS Batch', azure: 'Azure Batch' },
    about: {
      gcp: 'Schedules and queues batch jobs and creates the machines they need.',
      aws: 'Provides the right machines for queued jobs, so you run no scheduler.',
      azure: 'Runs large parallel jobs on a pool of virtual machines that it creates for you.',
    },
  },
  {
    job: 'Web app hosting',
    cat: 'Compute',
    also: 'paas app engine beanstalk web app',
    icon: AppWindow,
    names: { gcp: 'App Engine', aws: 'AWS Elastic Beanstalk', azure: 'Azure App Service' },
    about: {
      gcp: 'Runs web apps in ready-made language environments and scales them with traffic.',
      aws: 'Deploys web apps and sets up the servers, load balancing and scaling for you.',
      azure: 'Hosts web apps and APIs in several languages, or in your own container.',
    },
  },
  {
    job: 'Event streaming',
    cat: 'Integration',
    also: 'kafka stream real time',
    icon: Waves,
    names: { gcp: 'Managed Service for Apache Kafka', aws: 'Amazon Kinesis Data Streams', azure: 'Azure Event Hubs' },
    about: {
      gcp: 'Runs Apache Kafka clusters for you.',
      aws: 'Collects large streams of records that several readers process in real time.',
      azure: 'Takes in millions of events a second and works with Apache Kafka clients.',
    },
  },
  {
    job: 'Private line to the cloud',
    cat: 'Networking',
    also: 'dedicated connection on-premises hybrid',
    icon: Cable,
    names: { gcp: 'Cloud Interconnect', aws: 'AWS Direct Connect', azure: 'Azure ExpressRoute' },
    about: {
      gcp: 'Connects your network to Google’s network directly or through a provider.',
      aws: 'Connects your network to AWS over a fibre cable at a Direct Connect location.',
      azure: 'Connects your network to Microsoft’s cloud through a provider, not over the internet.',
    },
  },
  {
    job: 'Machine learning platform',
    cat: 'Data and analytics',
    also: 'train models mlops vertex sagemaker',
    icon: BrainCircuit,
    names: { gcp: 'Machine learning on the Gemini platform', aws: 'Amazon SageMaker AI', azure: 'Azure Machine Learning' },
    about: {
      gcp: 'Trains and manages your own models, with AutoML or your own code.',
      aws: 'Builds, trains and deploys your own models in a hosted environment.',
      azure: 'Trains and deploys your own models and manages their life cycle.',
    },
  },
  {
    job: 'Translation',
    cat: 'Agentic AI',
    also: 'languages',
    icon: Languages,
    names: { gcp: 'Cloud Translation', aws: 'Amazon Translate', azure: 'Azure Translator' },
    about: {
      gcp: 'Translates text and documents, with Basic and Advanced versions of its API.',
      aws: 'Translates text and documents between languages.',
      azure: 'Translates text and documents between languages, as part of Foundry Tools.',
    },
  },
  {
    job: 'Data catalogue and governance',
    cat: 'Data and analytics',
    also: 'lineage quality dataplex purview',
    icon: BookMarked,
    names: { gcp: 'Knowledge Catalog', aws: 'AWS Lake Formation', azure: 'Microsoft Purview' },
    about: {
      gcp: 'Finds and describes your data and checks its quality. It was called Dataplex Universal Catalog.',
      aws: 'Controls who may read which tables and columns of a data lake on S3.',
      azure: 'Governs, protects and manages data across the organisation.',
    },
  },
  {
    job: 'Build and release (CI/CD)',
    cat: 'DevOps',
    also: 'pipeline continuous delivery',
    icon: Rocket,
    names: { gcp: 'Cloud Build', aws: 'AWS CodePipeline', azure: 'Azure Pipelines' },
    about: {
      gcp: 'Runs builds and tests from your source code and produces containers or files.',
      aws: 'Moves each software change through the steps of your release.',
      azure: 'Builds, tests and deploys code to any destination, as part of Azure DevOps.',
    },
  },
  {
    job: 'Infrastructure as code',
    cat: 'DevOps',
    also: 'terraform template iac',
    icon: Blocks,
    names: { gcp: 'Infrastructure Manager', aws: 'AWS CloudFormation', azure: 'Bicep' },
    about: {
      gcp: 'Creates and updates Google Cloud resources from Terraform files.',
      aws: 'Creates and updates AWS resources from a template.',
      azure: 'A language that describes Azure resources, which Azure then creates in the right order.',
    },
  },
]
