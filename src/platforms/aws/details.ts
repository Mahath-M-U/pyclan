import type { ComponentDetail } from '../../explorer/platform'
import type { Kind } from '../../explorer/types'

/**
 * Longer explanations for the component library: what the service is, more
 * use cases, and how exam questions tend to test it. Written for study; the
 * linked AWS documentation is the authority.
 */
export const AWS_DETAILS: Partial<Record<Kind, ComponentDetail>> = {
  iam: {
    overview:
      'AWS Identity and Access Management controls who can call which AWS actions on which resources. Policies are JSON documents of Allow and Deny statements, attached to users, groups and roles (identities that apps and people assume to get temporary credentials), or to resources such as buckets. An explicit Deny always wins, and anything not allowed is denied.',
    useCases: ['Cross-account access by assuming a role', 'Restricting a Lambda function to one table and one bucket'],
    examAngle: [
      'Workloads should assume IAM roles for temporary credentials, not use long-term access keys.',
      'Know policy evaluation: explicit Deny, then Allow, otherwise implicit deny; service control policies (SCPs, set for whole AWS accounts in an organization) and permission boundaries can only narrow access, never widen it.',
      'Least privilege: grant specific actions on specific resource ARNs (Amazon Resource Names, the unique ID of each resource).',
    ],
  },
  lb: {
    overview:
      'Elastic Load Balancing spreads traffic across targets in several Availability Zones. The Application Load Balancer works at layer 7, which means it reads each HTTP request, so it can route by host, path or header to target groups of instances, IP addresses, containers or Lambda functions, and checks target health.',
    useCases: ['Blue/green deployments with weighted target groups', 'Attaching AWS WAF to protect a web app'],
    examAngle: [
      'ALB for HTTP routing; Network Load Balancer for TCP/UDP, very high throughput or static IP addresses; Gateway Load Balancer for inline appliances such as third-party firewalls.',
      'Spread targets across at least two Availability Zones.',
    ],
  },
  cdn: {
    overview:
      'Amazon CloudFront is a content delivery network that caches content at edge locations worldwide. Origins can be S3 buckets, load balancers or any HTTP server; origin access control keeps an S3 origin private so users must go through CloudFront.',
    useCases: ['Serving a single-page app from a private S3 bucket', 'Protecting an API with AWS WAF and Shield at the edge'],
    examAngle: ['Use origin access control so the bucket is not public; use signed URLs or signed cookies for private content.'],
  },
  apigw: {
    overview:
      'Amazon API Gateway creates REST, HTTP and WebSocket APIs in front of Lambda functions, HTTP backends and AWS services. It handles authorisation (IAM, Cognito, Lambda and JWT authorisers), throttling, usage plans and API keys.',
    useCases: ['Serverless REST APIs backed by Lambda', 'WebSocket APIs for chat and live updates'],
    examAngle: ['HTTP APIs are simpler and cheaper; REST APIs add features such as usage plans, request validation and caching.'],
  },
  run: {
    overview:
      'Amazon Elastic Container Service (ECS) runs containers from task definitions (a description of which image to run, with how much CPU and memory); with the Fargate launch type AWS provides the compute, so you manage no servers. An ECS service keeps the desired number of tasks running and registers them with a load balancer.',
    useCases: ['Long-running web services and workers in containers', 'Migrating containerised apps without running Kubernetes'],
    examAngle: [
      'Fargate removes server management; the EC2 launch type gives more control and can cost less at steady high use.',
      'Give each task an IAM task role for AWS access; the execution role is only for pulling images and writing logs.',
    ],
  },
  functions: {
    overview:
      'AWS Lambda runs code in response to events without servers. Triggers include API Gateway, S3, SQS, EventBridge and DynamoDB Streams. You pay per request and per duration, and Lambda scales by running more copies in parallel.',
    useCases: ['Processing S3 uploads', 'Consuming SQS messages in batches', 'Scheduled jobs with EventBridge Scheduler'],
    examAngle: [
      'A function runs for at most 30 minutes per invocation (90 for some invocations on Lambda Managed Instances); longer work belongs in ECS, Batch or Step Functions.',
      'Provisioned concurrency keeps copies warm to avoid cold starts (the delay while a new copy starts); reserved concurrency caps how many copies may run at once.',
    ],
  },
  gke: {
    overview:
      'Amazon Elastic Kubernetes Service runs a managed Kubernetes control plane across Availability Zones. Worker capacity can be managed node groups, Fargate profiles or instances added on demand by Karpenter, an open-source node autoscaler.',
    useCases: ['Portable Kubernetes workloads across clouds', 'Large microservice platforms shared by many teams'],
    examAngle: ['Use IAM roles for service accounts (or EKS Pod Identity) so pods get least-privilege AWS access.'],
  },
  gce: {
    overview:
      'Amazon EC2 provides virtual servers (instances) with a chosen instance type (CPU and memory size), Amazon Machine Image (AMI, the disk image it boots from), storage and network. Auto Scaling groups keep the right number of instances across Availability Zones and replace unhealthy ones.',
    useCases: ['Applications needing OS-level control', 'High-performance and GPU computing'],
    examAngle: [
      'Pricing: On-Demand, Savings Plans or Reserved Instances for steady use, Spot for interruptible work.',
      'Use instance profiles (IAM roles) instead of storing keys on the instance.',
    ],
  },
  storage: {
    overview:
      'Amazon S3 stores objects in buckets with very high durability. Storage classes trade price against access speed, from S3 Standard to Glacier Deep Archive, and lifecycle rules move or expire objects automatically.',
    useCases: ['Data lakes queried by Athena', 'Event-driven pipelines triggered by uploads'],
    examAngle: [
      'Block Public Access is on by default; use bucket policies, IAM and presigned URLs for sharing.',
      'Unknown or changing access patterns point to S3 Intelligent-Tiering.',
      'Versioning plus Object Lock protects against deletion and ransomware.',
    ],
  },
  files: {
    overview:
      'Amazon Elastic File System (EFS) is a managed NFS file system. Servers, containers and Lambda functions mount it as a folder and all see the same files, with ordinary paths, folders and permissions. You do not set a size: it grows to petabytes and shrinks again as files are deleted. Each Availability Zone gets a mount target, a private address that clients there connect to.',
    useCases: ['Persistent storage for Kubernetes pods that must share files', 'Large libraries or model files for Lambda functions', 'Moving Linux software that expects a shared drive to AWS without changing it'],
    examAngle: [
      'Many Linux clients that share files point to EFS; a disk for one instance points to EBS; objects over HTTPS point to S3.',
      'Windows file shares (SMB) point to Amazon FSx for Windows File Server, and high-performance computing to FSx for Lustre.',
      'Lower cost for files that are rarely read points to lifecycle management with Infrequent Access and Archive.',
      'Keep a mount target in every AZ you use: reading through another AZ adds a transfer charge and depends on that AZ.',
    ],
  },
  sql: {
    overview:
      'Amazon RDS runs managed relational databases: PostgreSQL, MySQL, MariaDB, Oracle, SQL Server and Db2. Aurora is AWS’s cloud-built engine compatible with MySQL and PostgreSQL. Multi-AZ deployments keep a standby copy in another zone with automatic failover.',
    useCases: ['Moving an existing relational database to AWS', 'Storing pgvector embeddings next to business data'],
    examAngle: ['Multi-AZ is for availability; read replicas are for read scaling. Aurora for higher performance and fast failover.'],
  },
  firestore: {
    overview:
      'Amazon DynamoDB is a serverless key-value and document database with single-digit millisecond performance at any scale. Each item is found by its partition key (which decides where the data is stored) and an optional sort key (which orders items that share a partition key). On-demand capacity bills per request; provisioned capacity reserves throughput in advance.',
    useCases: ['Shopping carts and user sessions', 'Event-driven processing with DynamoDB Streams'],
    examAngle: [
      'Design keys for access patterns; hot partitions limit throughput.',
      'Global tables replicate a table to several Regions, each accepting writes (active-active); DAX is an in-memory cache in front of DynamoDB for microsecond reads.',
    ],
  },
  memorystore: {
    overview:
      'Amazon ElastiCache runs managed Valkey, Redis OSS and Memcached in memory. It is used to cache reads from databases and APIs, store sessions and power leaderboards, with replication and Multi-AZ failover available.',
    useCases: ['Caching slow database queries', 'Real-time leaderboards and counters'],
    examAngle: ['Caching reduces database load and latency; choose lazy loading (fill the cache on a miss) or write-through (update the cache on every write), and set TTLs (how long an entry lives).'],
  },
  bigquery: {
    overview:
      'Amazon Athena runs SQL directly on data in S3, with no servers to manage, and bills by data scanned. It uses the AWS Glue Data Catalog for table definitions. Amazon Redshift is the separate data warehouse for heavier, steady analytics.',
    useCases: ['Querying CloudTrail and ALB logs', 'Exploring a data lake before building pipelines'],
    examAngle: ['Partition data and use columnar formats such as Parquet (files stored by column, so a query reads only the columns it needs) to scan less and pay less; Redshift for frequent complex warehouse queries.'],
  },
  pubsub: {
    overview:
      'Amazon SNS is a publish/subscribe service. A publisher sends a message to a topic, and SNS pushes a copy to every subscription: SQS queues, Lambda functions, HTTP endpoints, email or SMS. Filter policies let each subscriber receive only the messages it wants.',
    useCases: ['Fan-out: one event to several SQS queues', 'Alarm notifications by email or SMS'],
    examAngle: ['SNS plus SQS is the classic fan-out pattern; EventBridge adds rich routing rules and SaaS event sources.'],
  },
  tasks: {
    overview:
      'Amazon SQS is a fully managed message queue. Producers send messages, consumers poll and delete them after processing; a visibility timeout hides a message from other consumers while one is working on it. Standard queues give at-least-once delivery; FIFO (first in, first out) queues keep order and remove duplicates.',
    useCases: ['Decoupling a web tier from slow processing', 'Dead-letter queues for messages that keep failing'],
    examAngle: ['Set the visibility timeout longer than processing time; FIFO when order matters, Standard for maximum throughput.'],
  },
  workflows: {
    overview:
      'AWS Step Functions runs state machines that coordinate AWS services and Lambda functions, with built-in retries, error handling, parallel branches and waits. Standard workflows suit long-running processes; Express workflows suit high-volume short ones.',
    useCases: ['Order processing with compensation steps', 'Human approval steps with callbacks'],
    examAngle: ['Orchestration with visible state and retries points to Step Functions rather than chaining Lambda functions.'],
  },
  secret: {
    overview:
      'AWS Secrets Manager stores secrets such as database passwords and API keys, encrypted with AWS KMS, and can rotate them automatically. Access is controlled with IAM and resource policies, and logged in CloudTrail.',
    useCases: ['Automatic rotation of RDS passwords', 'Sharing a secret across accounts with a resource policy'],
    examAngle: ['Secrets Manager for rotation; Systems Manager Parameter Store for plain configuration and simple secrets at lower cost.'],
  },
  gemini: {
    overview:
      'Amazon Bedrock gives API access to foundation models from Amazon and other providers. It adds features around the models: knowledge bases for RAG, guardrails for content filtering, model evaluation and fine-tuning for some models.',
    useCases: ['Classifying support tickets', 'Generating product descriptions with guardrails'],
    examAngle: ['RAG with Knowledge Bases to use company data without retraining; Guardrails to filter harmful content and sensitive data.'],
  },
  embeddings: {
    overview:
      'Amazon Titan Text Embeddings turns text into vectors for semantic search and RAG. The same model must embed documents and questions; Bedrock Knowledge Bases can call it for you during ingestion.',
    useCases: ['Similar-document search', 'Clustering customer feedback'],
    examAngle: ['Changing the embedding model means re-embedding every document.'],
  },
  vectorsearch: {
    overview:
      'Amazon OpenSearch Serverless offers vector search collections that store embeddings and run nearest-neighbour queries, alongside keyword search. It scales capacity automatically and is a common vector store for Bedrock Knowledge Bases.',
    useCases: ['Hybrid keyword and semantic search', 'Recommendations by similarity'],
    examAngle: ['Other vector stores on AWS include Aurora PostgreSQL with pgvector and Amazon S3 Vectors; choose by scale and where the data lives.'],
  },
  agent: {
    overview:
      'Amazon Bedrock AgentCore provides services to run agents securely at scale: Runtime hosts agent code built with any framework, and companion services add memory, a tool gateway, identity and observability. Bedrock Agents is the separate managed agent builder.',
    useCases: ['Running an agent built with Strands, LangGraph or CrewAI', 'Agents that call internal APIs through a gateway'],
    examAngle: ['Give agents least-privilege roles and log every tool call; tools are where agents change real systems.'],
  },
  docai: {
    overview:
      'Amazon Textract extracts printed and handwritten text, forms (key-value pairs) and tables from scanned documents and PDFs. Specialised APIs analyse invoices, receipts and identity documents.',
    useCases: ['Automating invoice entry', 'Indexing scanned archives for search'],
    examAngle: ['Use Amazon Augmented AI (A2I) for human review of low-confidence extractions.'],
  },
  dns: {
    overview:
      'Amazon Route 53 has three jobs: it registers domain names, answers which address belongs to a name, and checks whether that address is healthy. A hosted zone holds the records of one domain. Every answer carries a lifetime, and until it is over, computers reuse the answer without asking again.',
    useCases: ['Switching to a second Region when a health check fails', 'Names that work only inside a VPC, in a private hosted zone'],
    examAngle: ['The bare domain on a load balancer or CloudFront points to an alias record.', 'Latency routing picks the fastest Region, geolocation the country, and weighted a share of the visitors.'],
  },
  waf: {
    overview:
      'AWS WAF is a list of rules, called a web ACL or protection pack, that is attached to a resource. The resource asks AWS WAF about each request. A rule can allow, block, count, or ask for a CAPTCHA, and a default action decides about the rest. A blocked request gets the status 403.',
    useCases: ['Slowing down bots that try stolen passwords', 'Allowing an admin page only from the office network'],
    examAngle: ['SQL injection or cross-site scripting points to AWS WAF. A flood of network traffic points to AWS Shield.', 'Count is the answer when a rule must be tested on real traffic without risk.'],
  },
  scheduler: {
    overview:
      'EventBridge Scheduler keeps a time and a target. Common targets, such as Lambda, SQS and Step Functions, have ready templates, and a universal target can call more than 270 AWS services. It assumes the execution role you name, and repeats a failed call with growing pauses until your limits are reached.',
    useCases: ['Starting an EMR Serverless job every night', 'Stopping test servers in the evening'],
    examAngle: ['A one-time schedule or a time zone points to EventBridge Scheduler, which AWS recommends over older scheduled rules.', 'For work that fails again and again, add a dead-letter queue.'],
  },
  spark: {
    overview:
      'Spark cuts a table into parts and gives each part to a worker. The workers calculate side by side, and only small results travel between them. With EMR Serverless you create an application, submit jobs to it, and it brings the workers. Results usually go to S3 as Parquet, where Athena can read them.',
    useCases: ['Cleaning a year of log files into Parquet', 'Preparing training data for a model'],
    examAngle: ['Existing Spark or Hadoop code points to EMR. A managed data pipeline with a catalogue points to AWS Glue, which also runs Spark.', 'The job runtime role must be able to read the source and write the target.'],
  },
  bi: {
    overview:
      'AWS Quick Sight connects to Athena, Redshift, RDS, files in S3 and other sources. A dataset holds the fields, joins and rules, and dashboards draw charts from it. With SPICE the rows are copied into memory on a schedule. With a direct query, each chart asks the source.',
    useCases: ['Sending a weekly report by mail', 'Letting each customer see their own numbers inside your app'],
    examAngle: ['Many readers and slow queries point to SPICE.', 'Each reader sees only their own rows: row-level security on the dataset, not a filter on the page.'],
  },
}
