import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  AppWindow,
  ArrowRightLeft,
  Bot,
  Brain,
  Building2,
  ChartColumn,
  Cloud,
  CloudCog,
  Code,
  Database,
  DatabaseZap,
  Factory,
  FileText,
  GitBranch,
  Handshake,
  Headset,
  Layers,
  MessageSquare,
  Network,
  Plane,
  Plug,
  RadioTower,
  Server,
  Snowflake,
  Sparkles,
  Table,
  UserCog,
  Users,
  Workflow,
} from 'lucide-react'
import type { DocLink, Kind } from '../explorer/types'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'

/**
 * Every service that can be one end of a connection. The three clouds take
 * their names, summaries and links from the component libraries, so this page
 * and theirs cannot disagree; what is added here is how each one signs in,
 * how it reaches a private network and what permission it asks for.
 */

export type PlatformId = 'gcp' | 'aws' | 'azure' | 'sap' | 'infor' | 'other'

export const PLATFORMS: { id: PlatformId; name: string; short: string; icon: LucideIcon; color: string }[] = [
  { id: 'gcp', name: 'Google Cloud', short: 'Google Cloud', icon: Cloud, color: 'var(--cat-data)' },
  { id: 'aws', name: 'AWS', short: 'AWS', icon: Cloud, color: 'var(--cat-functions)' },
  { id: 'azure', name: 'Azure', short: 'Azure', icon: Cloud, color: 'var(--cat-oop)' },
  { id: 'sap', name: 'SAP', short: 'SAP', icon: Building2, color: 'var(--cat-projects)' },
  { id: 'infor', name: 'Infor', short: 'Infor', icon: Factory, color: 'var(--cat-files)' },
  { id: 'other', name: 'SaaS and your own systems', short: 'SaaS and own', icon: Plug, color: 'var(--cat-basics)' },
]

export const platformOf = (id: PlatformId) => PLATFORMS.find((p) => p.id === id)!
/** Sets the platform’s colour for everything inside an element. */
export const platformColor = (id: PlatformId) => ({ '--cat': platformOf(id).color }) as CSSProperties
export const isCloud = (id: PlatformId): id is 'gcp' | 'aws' | 'azure' => id === 'gcp' || id === 'aws' || id === 'azure'

/** Who issues the caller's identity. */
export type Idp = 'google' | 'aws' | 'entra' | 'abap' | 'btp' | 'infor' | 'github' | 'snowflake' | 'databricks' | 'salesforce' | 'servicenow' | 'onprem'
/** Whose sign-in the target accepts. */
export type Trust = 'google' | 'aws' | 'entra' | 'btp' | 's4cloud' | 's4onprem' | 'sapcloud' | 'infor' | 'snowflake' | 'databricks' | 'openai' | 'claude' | 'atlas' | 'oauth' | 'token' | 'own'

export interface Caller {
  idp: Idp
  /** The identity it runs as. */
  runsAs: string
  /**
   * code: your own code makes the call, so it can swap tokens.
   * http: a configured HTTP step or connector, which sends the sign-in it was given.
   * push: the service delivers a message to an HTTPS address.
   */
  speaks: 'code' | 'http' | 'push'
  /** How it reaches a private network. Absent: no private way out. "inside": it already lives in one. */
  egress?: { inside?: boolean; name: string; how: string; doc: DocLink }
  /** On a push: how the receiver knows who sent it. */
  proof?: { name: string; how: string; doc: DocLink }
  /** An agent, so the call is wrapped in a tool. */
  agent?: boolean
}

export interface Target {
  trust: Trust
  /**
   * api: the platform's own endpoint. app: your HTTPS app on it.
   * net: lives on an address in your network. saas: the vendor's endpoint.
   */
  place: 'api' | 'app' | 'net' | 'saas'
  /** What carries the call. */
  protocol: string
  /** The library or client most callers use. */
  client: string
  read: string
  write?: string
  /** How it is reached without the internet. */
  privately?: { name: string; how: string; doc: DocLink }
  /** It has no public address at all. */
  privateOnly?: boolean
  permDoc?: DocLink
}

export interface Service {
  id: string
  platform: PlatformId
  name: string
  group: string
  /** Cloud services use the icon of their kind. */
  icon?: LucideIcon
  summary: string
  doc: DocLink
  kind?: Kind
  call?: Caller
  accept?: Target
  /** More words the search should find it by. */
  words?: string
}

export const GROUPS = ['Agents and models', 'Apps and compute', 'Storage and databases', 'Data and analytics', 'Messaging and workflow', 'Business applications', 'Network and security'] as const
type Group = (typeof GROUPS)[number]

const G = 'https://docs.cloud.google.com'
const A = 'https://docs.aws.amazon.com'
const M = 'https://learn.microsoft.com/en-us'
const H = 'https://help.sap.com/docs'
const link = (label: string, url: string): DocLink => ({ label, url })

/* ------------------------------------------------------------------ The three clouds */

const KIND_GROUP: Partial<Record<Kind, Group>> = {
  agent: 'Agents and models',
  gemini: 'Agents and models',
  embeddings: 'Agents and models',
  vectorsearch: 'Agents and models',
  docai: 'Agents and models',
  run: 'Apps and compute',
  functions: 'Apps and compute',
  gke: 'Apps and compute',
  gce: 'Apps and compute',
  storage: 'Storage and databases',
  files: 'Storage and databases',
  sql: 'Storage and databases',
  firestore: 'Storage and databases',
  memorystore: 'Storage and databases',
  bigquery: 'Data and analytics',
  pubsub: 'Messaging and workflow',
  tasks: 'Messaging and workflow',
  workflows: 'Messaging and workflow',
  secret: 'Network and security',
  apigw: 'Network and security',
  lb: 'Network and security',
  cdn: 'Network and security',
}

const NET = {
  gcpApi: { name: 'Private Service Connect endpoint for Google APIs', how: 'A private address in your VPC that leads to Google APIs. Advertise it over the VPN or interconnect, and point the caller’s DNS at it.', doc: link('Private Service Connect for Google APIs', `${G}/vpc/docs/about-accessing-google-apis-endpoints`) },
  gcpRun: { name: 'Internal ingress', how: 'Ingress is set to internal, so only traffic from your VPC, or from networks joined to it, is accepted.', doc: link('Restrict ingress for Cloud Run', `${G}/run/docs/securing/ingress`) },
  s3: { name: 'S3 interface endpoint', how: 'A private address in your VPC. The free gateway endpoint does not work here: it serves only traffic that starts inside that VPC. The client must use the endpoint’s own DNS name.', doc: link('AWS PrivateLink for Amazon S3', `${A}/AmazonS3/latest/userguide/privatelink-interface-endpoints.html`) },
  awsApi: { name: 'Interface VPC endpoint', how: 'AWS PrivateLink gives the service a private address in your subnets, guarded by a security group and an endpoint policy.', doc: link('Interface VPC endpoints', `${A}/vpc/latest/privatelink/create-interface-endpoint.html`) },
  azure: { name: 'Private endpoint and private DNS', how: 'The service gets a private address in your virtual network. A DNS Private Resolver answers its name for callers outside Azure.', doc: link('Azure private endpoints', `${M}/azure/private-link/private-endpoint-overview`) },
  inside: (what: string, doc: DocLink) => ({ name: what, how: 'It already has a private address in your network. Open its firewall to the caller’s address range only.', doc }),
}

type Acc = Omit<Target, 'trust' | 'permDoc'>
const SDK = { gcp: 'Google Cloud client library', aws: 'AWS SDK', azure: 'Azure SDK' }

const ACCEPT: Record<'gcp' | 'aws' | 'azure', Partial<Record<Kind, Acc>>> = {
  gcp: {
    storage: { place: 'api', protocol: 'HTTPS, Cloud Storage API', client: SDK.gcp, read: 'roles/storage.objectViewer', write: 'roles/storage.objectCreator', privately: NET.gcpApi },
    sql: { place: 'net', protocol: 'PostgreSQL or MySQL over TLS', client: 'Cloud SQL connector and a database driver', read: 'roles/cloudsql.client, roles/cloudsql.instanceUser and SELECT in the database', write: 'roles/cloudsql.client, roles/cloudsql.instanceUser and INSERT or UPDATE in the database', privately: NET.inside('Cloud SQL private IP', link('IAM authentication for Cloud SQL', `${G}/sql/docs/postgres/iam-authentication`)) },
    firestore: { place: 'api', protocol: 'gRPC over HTTPS', client: SDK.gcp, read: 'roles/datastore.viewer', write: 'roles/datastore.user', privately: NET.gcpApi },
    memorystore: { place: 'net', protocol: 'Redis protocol', client: 'Redis client', read: 'The instance’s AUTH string', privateOnly: true, privately: NET.inside('Memorystore address in your VPC', link('Redis AUTH in Memorystore', `${G}/memorystore/docs/redis/about-redis-auth`)) },
    bigquery: { place: 'api', protocol: 'HTTPS, BigQuery API', client: SDK.gcp, read: 'roles/bigquery.jobUser and roles/bigquery.dataViewer', write: 'roles/bigquery.jobUser and roles/bigquery.dataEditor', privately: NET.gcpApi },
    pubsub: { place: 'api', protocol: 'gRPC over HTTPS', client: SDK.gcp, read: 'roles/pubsub.subscriber', write: 'roles/pubsub.publisher', privately: NET.gcpApi },
    tasks: { place: 'api', protocol: 'HTTPS, Cloud Tasks API', client: SDK.gcp, read: 'roles/cloudtasks.enqueuer', privately: NET.gcpApi },
    workflows: { place: 'api', protocol: 'HTTPS, Workflows API', client: SDK.gcp, read: 'roles/workflows.invoker', privately: NET.gcpApi },
    secret: { place: 'api', protocol: 'HTTPS, Secret Manager API', client: SDK.gcp, read: 'roles/secretmanager.secretAccessor', write: 'roles/secretmanager.secretVersionAdder', privately: NET.gcpApi },
    gemini: { place: 'api', protocol: 'HTTPS, Gemini API', client: 'Google Gen AI SDK', read: 'roles/aiplatform.user', privately: NET.gcpApi },
    embeddings: { place: 'api', protocol: 'HTTPS, Gemini API', client: 'Google Gen AI SDK', read: 'roles/aiplatform.user', privately: NET.gcpApi },
    vectorsearch: { place: 'api', protocol: 'gRPC over HTTPS', client: SDK.gcp, read: 'roles/aiplatform.user', privately: NET.gcpApi },
    agent: { place: 'api', protocol: 'HTTPS or A2A', client: 'Agent Platform SDK or an A2A client', read: 'roles/aiplatform.user', privately: NET.gcpApi },
    docai: { place: 'api', protocol: 'HTTPS, Document AI API', client: SDK.gcp, read: 'roles/documentai.apiUser', privately: NET.gcpApi },
    run: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'roles/run.invoker', privately: NET.gcpRun },
    functions: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'roles/run.invoker', privately: NET.gcpRun },
    gke: { place: 'net', protocol: 'HTTPS or gRPC, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Internal load balancer', link('Cloud Load Balancing', `${G}/load-balancing/docs/https`)) },
    gce: { place: 'net', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Internal IP address', link('Cloud Load Balancing', `${G}/load-balancing/docs/https`)) },
    apigw: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'An audience in the gateway’s API definition' },
    lb: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A scope the app behind it checks', privately: NET.inside('Internal load balancer', link('Cloud Load Balancing', `${G}/load-balancing/docs/https`)) },
    cdn: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A signed URL, or public content' },
  },
  aws: {
    storage: { place: 'api', protocol: 'HTTPS, S3 API', client: SDK.aws, read: 's3:GetObject on the prefix and s3:ListBucket on the bucket', write: 's3:PutObject on the prefix', privately: NET.s3 },
    files: { place: 'net', protocol: 'NFS over TLS', client: 'EFS mount helper (amazon-efs-utils)', read: 'elasticfilesystem:ClientMount through one access point', write: 'elasticfilesystem:ClientMount and elasticfilesystem:ClientWrite through one access point', privateOnly: true, privately: NET.inside('EFS mount target in your subnet', link('Using IAM to control access to EFS', `${A}/efs/latest/ug/iam-access-control-nfs-efs.html`)) },
    sql: { place: 'net', protocol: 'PostgreSQL or MySQL over TLS', client: 'Database driver with an IAM token as its password', read: 'rds-db:connect and SELECT in the database', write: 'rds-db:connect and INSERT or UPDATE in the database', privately: NET.inside('Private subnet', link('IAM authentication for RDS', `${A}/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html`)) },
    firestore: { place: 'api', protocol: 'HTTPS, DynamoDB API', client: SDK.aws, read: 'dynamodb:GetItem and dynamodb:Query', write: 'dynamodb:PutItem and dynamodb:UpdateItem', privately: NET.awsApi },
    memorystore: { place: 'net', protocol: 'Redis or Valkey protocol', client: 'Redis client', read: 'elasticache:Connect for one cache user', privateOnly: true, privately: NET.inside('Cache subnet', link('IAM authentication for ElastiCache', `${A}/AmazonElastiCache/latest/dg/auth-iam.html`)) },
    bigquery: { place: 'api', protocol: 'HTTPS, Athena API', client: SDK.aws, read: 'athena:StartQueryExecution, glue:GetTable and s3:GetObject on the data', privately: NET.awsApi },
    pubsub: { place: 'api', protocol: 'HTTPS, SNS API', client: SDK.aws, read: 'sns:Publish', privately: NET.awsApi },
    tasks: { place: 'api', protocol: 'HTTPS, SQS API', client: SDK.aws, read: 'sqs:ReceiveMessage and sqs:DeleteMessage', write: 'sqs:SendMessage', privately: NET.awsApi },
    workflows: { place: 'api', protocol: 'HTTPS, Step Functions API', client: SDK.aws, read: 'states:StartExecution', privately: NET.awsApi },
    secret: { place: 'api', protocol: 'HTTPS, Secrets Manager API', client: SDK.aws, read: 'secretsmanager:GetSecretValue', write: 'secretsmanager:PutSecretValue', privately: NET.awsApi },
    gemini: { place: 'api', protocol: 'HTTPS, Bedrock Runtime API', client: SDK.aws, read: 'bedrock:InvokeModel', privately: NET.awsApi },
    embeddings: { place: 'api', protocol: 'HTTPS, Bedrock Runtime API', client: SDK.aws, read: 'bedrock:InvokeModel', privately: NET.awsApi },
    vectorsearch: { place: 'api', protocol: 'HTTPS, OpenSearch API', client: 'OpenSearch client with signed requests', read: 'aoss:APIAccessAll and a data access policy', privately: NET.awsApi },
    agent: { place: 'api', protocol: 'HTTPS, MCP or A2A', client: SDK.aws, read: 'bedrock-agentcore:InvokeAgentRuntime', privately: NET.awsApi },
    docai: { place: 'api', protocol: 'HTTPS, Textract API', client: SDK.aws, read: 'textract:AnalyzeDocument', privately: NET.awsApi },
    run: { place: 'net', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Internal Application Load Balancer', link('Application Load Balancers', `${A}/elasticloadbalancing/latest/application/application-load-balancers.html`)) },
    functions: { place: 'app', protocol: 'HTTPS, function URL or Lambda API', client: 'HTTP client that signs the request, or the AWS SDK', read: 'lambda:InvokeFunctionUrl and lambda:InvokeFunction', privately: NET.awsApi },
    gke: { place: 'net', protocol: 'HTTPS or gRPC, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Internal load balancer', link('Application Load Balancers', `${A}/elasticloadbalancing/latest/application/application-load-balancers.html`)) },
    gce: { place: 'net', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Private IP address', link('What is Amazon EC2?', `${A}/AWSEC2/latest/UserGuide/concepts.html`)) },
    apigw: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client that signs the request', read: 'execute-api:Invoke', privately: NET.awsApi },
    lb: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A scope the app behind it checks', privately: NET.inside('Internal Application Load Balancer', link('Application Load Balancers', `${A}/elasticloadbalancing/latest/application/application-load-balancers.html`)) },
    cdn: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A signed URL, or public content' },
  },
  azure: {
    storage: { place: 'api', protocol: 'HTTPS, Blob API', client: SDK.azure, read: 'Storage Blob Data Reader', write: 'Storage Blob Data Contributor', privately: NET.azure },
    files: { place: 'api', protocol: 'HTTPS, Azure Files REST API', client: SDK.azure, read: 'Storage File Data Privileged Reader', write: 'Storage File Data Privileged Contributor', privately: NET.azure },
    sql: { place: 'net', protocol: 'PostgreSQL over TLS', client: 'Database driver with an Entra token as its password', read: 'An Entra role in the database with SELECT', write: 'An Entra role in the database with INSERT or UPDATE', privately: { ...NET.azure, doc: link('Entra authentication for PostgreSQL', `${M}/azure/postgresql/security/security-entra-configure`) } },
    firestore: { place: 'api', protocol: 'HTTPS, Cosmos DB API', client: SDK.azure, read: 'Cosmos DB Built-in Data Reader', write: 'Cosmos DB Built-in Data Contributor', privately: NET.azure },
    memorystore: { place: 'api', protocol: 'Redis protocol over TLS', client: 'Redis client with an Entra token', read: 'An access policy for the Entra identity', privately: { ...NET.azure, doc: link('Entra authentication for Azure Managed Redis', `${M}/azure/redis/entra-for-authentication`) } },
    bigquery: { place: 'saas', protocol: 'T-SQL over TLS', client: 'SQL driver with an Entra token', read: 'Fabric workspace Viewer' },
    pubsub: { place: 'api', protocol: 'HTTPS, Event Grid API', client: SDK.azure, read: 'EventGrid Data Sender', privately: NET.azure },
    tasks: { place: 'api', protocol: 'AMQP or HTTPS', client: SDK.azure, read: 'Azure Service Bus Data Receiver', write: 'Azure Service Bus Data Sender', privately: NET.azure },
    workflows: { place: 'app', protocol: 'HTTPS trigger', client: 'HTTP client', read: 'An Entra policy on the workflow’s request trigger' },
    secret: { place: 'api', protocol: 'HTTPS, Key Vault API', client: SDK.azure, read: 'Key Vault Secrets User', write: 'Key Vault Secrets Officer', privately: NET.azure },
    gemini: { place: 'api', protocol: 'HTTPS, OpenAI API', client: 'Azure AI Projects SDK', read: 'Cognitive Services OpenAI User', privately: NET.azure },
    embeddings: { place: 'api', protocol: 'HTTPS, OpenAI API', client: 'Azure AI Projects SDK', read: 'Cognitive Services OpenAI User', privately: NET.azure },
    vectorsearch: { place: 'api', protocol: 'HTTPS, Search API', client: SDK.azure, read: 'Search Index Data Reader', write: 'Search Index Data Contributor', privately: NET.azure },
    agent: { place: 'api', protocol: 'HTTPS, Foundry API', client: SDK.azure, read: 'Foundry Agent Consumer', privately: NET.azure },
    docai: { place: 'api', protocol: 'HTTPS, Document Intelligence API', client: SDK.azure, read: 'Cognitive Services User', privately: NET.azure },
    run: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'An app role assigned to the caller in Entra ID', privately: NET.azure },
    functions: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'An app role assigned to the caller in Entra ID', privately: NET.azure },
    gke: { place: 'net', protocol: 'HTTPS or gRPC, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Internal load balancer', link('Azure private endpoints', `${M}/azure/private-link/private-endpoint-overview`)) },
    gce: { place: 'net', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'A scope your app checks in the token', privately: NET.inside('Private IP address', link('Azure virtual machines', 'https://learn.microsoft.com/azure/virtual-machines/overview')) },
    apigw: { place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'A validate-token policy and an app role', privately: NET.azure },
    lb: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A scope the app behind it checks', privately: NET.inside('Private frontend address', link('Application Gateway', 'https://learn.microsoft.com/azure/application-gateway/overview')) },
    cdn: { place: 'app', protocol: 'HTTPS', client: 'HTTP client', read: 'A signed URL, or public content' },
  },
}

const inVpc = (name: string, doc: DocLink): Caller['egress'] => ({ inside: true, name, how: 'It already runs in your network. Its route table and firewall decide what it can reach.', doc })

const CALL: Record<'gcp' | 'aws' | 'azure', Partial<Record<Kind, Omit<Caller, 'idp'>>>> = {
  gcp: {
    agent: { speaks: 'code', agent: true, runsAs: 'The agent’s service account', egress: { name: 'Private Service Connect interface', how: 'The agent runs in a network that Google manages, with no way into yours. A network attachment in your VPC gives it one. Its internet traffic then has to be allowed for as well.', doc: link('Private Service Connect interface for Agent Runtime', `${G}/gemini/platform/scale/runtime/private-service-connect-interface`) } },
    run: { speaks: 'code', runsAs: 'The service’s own service account', egress: { name: 'Direct VPC egress', how: 'The service gets addresses in one of your subnets, so your routes and firewall rules apply. Add Cloud NAT when the target needs one fixed address to allow.', doc: link('Direct VPC egress', `${G}/run/docs/configuring/vpc-direct-vpc`) } },
    functions: { speaks: 'code', runsAs: 'The function’s own service account', egress: { name: 'Direct VPC egress', how: 'The function gets addresses in one of your subnets, so your routes and firewall rules apply. Add Cloud NAT when the target needs one fixed address to allow.', doc: link('Private networking and Cloud Run', `${G}/run/docs/securing/private-networking`) } },
    gke: { speaks: 'code', runsAs: 'A Kubernetes service account linked to IAM', egress: inVpc('Cluster in your VPC', link('Workload Identity Federation with Kubernetes', `${G}/iam/docs/workload-identity-federation-with-kubernetes`)) },
    gce: { speaks: 'code', runsAs: 'The VM’s service account', egress: inVpc('VM in your VPC', link('Service accounts', `${G}/iam/docs/service-account-overview`)) },
    workflows: { speaks: 'http', runsAs: 'The workflow’s service account' },
    apigw: { speaks: 'http', runsAs: 'The gateway’s service account' },
    pubsub: { speaks: 'push', runsAs: 'The push subscription’s service account', proof: { name: 'Google-signed token on each push', how: 'Pub/Sub adds a signed JWT to every push request. The receiver checks its signature, audience and service account email.', doc: link('Authenticated push subscriptions', `${G}/pubsub/docs/authenticate-push-subscriptions`) } },
    tasks: { speaks: 'push', runsAs: 'The task’s service account', proof: { name: 'Google-signed token on each task', how: 'Cloud Tasks adds an ID token for the service account you name. The receiver checks its signature, audience and service account email.', doc: link('HTTP target tasks', `${G}/tasks/docs/creating-http-target-tasks`) } },
  },
  aws: {
    agent: { speaks: 'code', agent: true, runsAs: 'The runtime’s IAM execution role', egress: { name: 'AgentCore VPC connectivity', how: 'AgentCore places network interfaces in the subnets you name, with the security groups you choose. Internet access from there needs a NAT gateway.', doc: link('AgentCore in a VPC', `${A}/bedrock-agentcore/latest/devguide/agentcore-vpc.html`) } },
    run: { speaks: 'code', runsAs: 'The ECS task role', egress: inVpc('Task in your subnets', link('Task networking on Fargate', `${A}/AmazonECS/latest/developerguide/fargate-task-networking.html`)) },
    functions: { speaks: 'code', runsAs: 'The function’s execution role', egress: { name: 'Lambda attached to your VPC', how: 'Lambda reaches your private subnets through network interfaces. Once attached, it needs a NAT gateway for the internet.', doc: link('Lambda in a VPC', `${A}/lambda/latest/dg/configuration-vpc.html`) } },
    gke: { speaks: 'code', runsAs: 'An IAM role for the pod', egress: inVpc('Cluster in your VPC', link('IAM roles', `${A}/IAM/latest/UserGuide/id_roles.html`)) },
    gce: { speaks: 'code', runsAs: 'The instance profile’s IAM role', egress: inVpc('Instance in your VPC', link('What is Amazon EC2?', `${A}/AWSEC2/latest/UserGuide/concepts.html`)) },
    workflows: { speaks: 'http', runsAs: 'The state machine’s role and an EventBridge connection', egress: { name: 'Private API in the EventBridge connection', how: 'An HTTP task takes its network path and its sign-in from an EventBridge connection, which can lead to a private API in a VPC.', doc: link('HTTPS APIs in Step Functions', `${A}/step-functions/latest/dg/call-https-apis.html`) } },
    apigw: { speaks: 'http', runsAs: 'The API’s integration settings' },
    pubsub: { speaks: 'push', runsAs: 'The SNS topic', proof: { name: 'Signature on each SNS message', how: 'SNS signs every message. The receiver confirms the subscription once, then checks the signature and the topic ARN each time.', doc: link('SNS to HTTPS endpoints', `${A}/sns/latest/dg/sns-http-https-endpoint-as-subscriber.html`) } },
  },
  azure: {
    agent: { speaks: 'code', agent: true, runsAs: 'The Foundry project’s managed identity', egress: { name: 'Virtual network injection', how: 'The standard agent setup places the agent in a delegated subnet of yours, /27 or larger. The basic setup cannot do this.', doc: link('Virtual networks for Foundry Agent Service', `${M}/azure/foundry/agents/how-to/virtual-networks`) } },
    run: { speaks: 'code', runsAs: 'The app’s managed identity', egress: { name: 'Container Apps environment in your virtual network', how: 'The environment is created in one of your subnets, so your routes and network rules apply to every app in it.', doc: link('Virtual networks in Container Apps', `${M}/azure/container-apps/custom-virtual-networks`) } },
    functions: { speaks: 'code', runsAs: 'The function app’s managed identity', egress: { name: 'Virtual network integration', how: 'Outbound calls leave through a subnet of yours. The hosting plan decides whether this is available.', doc: link('Azure Functions networking', `${M}/azure/azure-functions/functions-networking-options`) } },
    gke: { speaks: 'code', runsAs: 'A managed identity linked to the pod', egress: inVpc('Cluster in your virtual network', link('Workload identity federation', `${M}/entra/workload-id/workload-identity-federation-create-trust`)) },
    gce: { speaks: 'code', runsAs: 'The VM’s managed identity', egress: inVpc('VM in your virtual network', link('Azure virtual machines', 'https://learn.microsoft.com/azure/virtual-machines/overview')) },
    workflows: { speaks: 'http', runsAs: 'The logic app’s managed identity', egress: { name: 'Virtual network integration (Standard)', how: 'A Standard logic app sends its calls through a subnet of yours.', doc: link('Logic Apps and virtual networks', `${M}/azure/logic-apps/secure-single-tenant-workflow-virtual-network-private-endpoint`) } },
    apigw: { speaks: 'http', runsAs: 'The API Management managed identity' },
    pubsub: { speaks: 'push', runsAs: 'The Event Grid subscription', proof: { name: 'Entra token on each delivery', how: 'Event Grid can send an Entra ID token with each webhook call. The receiver checks its signature, audience and issuer.', doc: link('Secure webhook delivery', `${M}/azure/event-grid/secure-webhook-delivery`) } },
  },
}

const IDP = { gcp: 'google', aws: 'aws', azure: 'entra' } as const
/** Targets where your own app, not the platform, checks the token. */
const OWN_CHECK: Record<'gcp' | 'aws' | 'azure', Kind[]> = { gcp: ['gke', 'gce', 'lb', 'cdn', 'apigw'], aws: ['run', 'gke', 'gce', 'lb', 'cdn'], azure: ['gke', 'gce', 'lb', 'cdn'] }
const RENAME: Record<string, { name: string; words: string }> = {
  'azure-gemini': { name: 'Azure OpenAI model', words: 'foundry models gpt llm' },
  'gcp-gemini': { name: 'Gemini model', words: 'vertex llm' },
  'aws-gemini': { name: 'Bedrock model', words: 'claude nova llm' },
  'gcp-agent': { name: 'Agent Runtime', words: 'agent engine vertex adk' },
}

const clouds: Service[] = ([['gcp', GCP], ['aws', AWS], ['azure', AZURE]] as const).flatMap(([p, catalog]) =>
  (Object.keys(KIND_GROUP) as Kind[]).map((kind): Service => {
    const c = catalog[kind]
    const id = `${p}-${kind}`
    const call = CALL[p][kind]
    const acc = ACCEPT[p][kind]
    return {
      id,
      platform: p,
      name: RENAME[id]?.name ?? c.name,
      group: KIND_GROUP[kind]!,
      summary: c.summary,
      doc: c.docs[0],
      kind,
      call: call && { idp: IDP[p], ...call },
      accept: acc && { trust: OWN_CHECK[p].includes(kind) ? 'own' : IDP[p], permDoc: c.docs[1] ?? c.docs[0], ...acc },
      words: `${kind} ${RENAME[id]?.words ?? ''}`,
    }
  }),
)

/** Services the component libraries do not cover, but that integrations use all the time. */
const cloudExtras: Service[] = [
  {
    id: 'gcp-adk',
    platform: 'gcp',
    name: 'ADK agent',
    group: 'Agents and models',
    icon: Bot,
    summary: 'An agent built with Google’s Agent Development Kit. It is your own code, usually on Cloud Run or Agent Runtime; this page assumes Cloud Run.',
    doc: link('ADK tools and integrations', 'https://adk.dev/integrations/'),
    words: 'agent development kit python',
    call: { idp: 'google', speaks: 'code', agent: true, runsAs: 'The service account of the Cloud Run service that hosts it', egress: CALL.gcp.run!.egress },
    accept: { trust: 'google', place: 'app', protocol: 'A2A over HTTPS', client: 'A2A client', read: 'roles/run.invoker', privately: NET.gcpRun, permDoc: link('A2A in ADK', 'https://adk.dev/a2a/') },
  },
  {
    id: 'gcp-transfer',
    platform: 'gcp',
    name: 'Storage Transfer Service',
    group: 'Data and analytics',
    icon: ArrowRightLeft,
    summary: 'A managed job that copies files into Cloud Storage, once or on a schedule. For Amazon S3 it can sign in with an IAM role in place of a key.',
    doc: link('Transfer from Amazon S3', `${G}/storage-transfer/docs/create-transfers/agentless/s3`),
    words: 'copy migrate files',
    call: { idp: 'google', speaks: 'code', runsAs: 'A service account that Google manages for the job' },
  },
  {
    id: 'gcp-kafka',
    platform: 'gcp',
    name: 'Managed Service for Apache Kafka',
    group: 'Messaging and workflow',
    icon: RadioTower,
    summary: 'Runs Apache Kafka clusters for you. Google sizes and replaces the brokers, and existing Kafka clients keep working.',
    doc: link('Managed Service for Apache Kafka', `${G}/managed-service-for-apache-kafka/docs/overview`),
    words: 'stream events kafka',
    accept: { trust: 'google', place: 'net', protocol: 'Kafka protocol over TLS', client: 'Kafka client with Google’s sign-in library', read: 'roles/managedkafka.client and a Kafka access list for the topic', privateOnly: true, privately: NET.inside('Cluster address in your VPC', link('Configure SASL authentication', `${G}/managed-service-for-apache-kafka/docs/authentication-kafka`)), permDoc: link('Configure SASL authentication', `${G}/managed-service-for-apache-kafka/docs/authentication-kafka`) },
  },
  {
    id: 'gcp-dataflow',
    platform: 'gcp',
    name: 'Dataflow',
    group: 'Data and analytics',
    icon: Workflow,
    summary: 'Runs batch and streaming data pipelines written with Apache Beam.',
    doc: link('Dataflow overview', `${G}/dataflow/docs/overview`),
    words: 'etl pipeline beam streaming',
    call: { idp: 'google', speaks: 'code', runsAs: 'The pipeline’s worker service account', egress: inVpc('Workers in your VPC', link('Dataflow overview', `${G}/dataflow/docs/overview`)) },
  },
  {
    id: 'aws-eventbridge',
    platform: 'aws',
    name: 'EventBridge',
    group: 'Messaging and workflow',
    icon: RadioTower,
    summary: 'An event bus. Rules match events and send them to AWS services, or to any HTTPS API through an API destination.',
    doc: link('EventBridge API destinations', `${A}/eventbridge/latest/userguide/eb-api-destinations.html`),
    words: 'events bus rules',
    call: { idp: 'aws', speaks: 'http', runsAs: 'The connection of the API destination', egress: { name: 'Private API in the connection', how: 'The connection can lead to a private HTTPS API. The endpoint still needs a public domain name and a publicly trusted certificate.', doc: link('EventBridge API destinations', `${A}/eventbridge/latest/userguide/eb-api-destinations.html`) } },
    accept: { trust: 'aws', place: 'api', protocol: 'HTTPS, EventBridge API', client: SDK.aws, read: 'events:PutEvents on the bus', privately: NET.awsApi, permDoc: link('AWS actions and resources', `${A}/service-authorization/latest/reference/reference.html`) },
  },
  {
    id: 'aws-kinesis',
    platform: 'aws',
    name: 'Kinesis Data Streams',
    group: 'Messaging and workflow',
    icon: RadioTower,
    summary: 'Keeps an ordered stream of records that several readers can follow.',
    doc: link('What is Kinesis Data Streams?', `${A}/streams/latest/dev/introduction.html`),
    words: 'stream events kafka',
    accept: { trust: 'aws', place: 'api', protocol: 'HTTPS, Kinesis API', client: SDK.aws, read: 'kinesis:GetRecords, kinesis:GetShardIterator and kinesis:DescribeStream', write: 'kinesis:PutRecord', privately: NET.awsApi, permDoc: link('AWS actions and resources', `${A}/service-authorization/latest/reference/reference.html`) },
  },
  {
    id: 'aws-glue',
    platform: 'aws',
    name: 'AWS Glue',
    group: 'Data and analytics',
    icon: Workflow,
    summary: 'Runs data jobs in Spark or Python and keeps a catalogue of your tables.',
    doc: link('What is AWS Glue?', `${A}/glue/latest/dg/what-is-glue.html`),
    words: 'etl spark pipeline',
    call: { idp: 'aws', speaks: 'code', runsAs: 'The job’s IAM role', egress: { name: 'Glue connection to your VPC', how: 'A connection places the job’s network interfaces in a subnet of yours.', doc: link('What is AWS Glue?', `${A}/glue/latest/dg/what-is-glue.html`) } },
  },
  {
    id: 'aws-redshift',
    platform: 'aws',
    name: 'Amazon Redshift',
    group: 'Data and analytics',
    icon: Table,
    summary: 'A data warehouse that you query with SQL.',
    doc: link('What is Amazon Redshift?', `${A}/redshift/latest/mgmt/welcome.html`),
    words: 'warehouse sql',
    accept: { trust: 'aws', place: 'net', protocol: 'SQL over TLS', client: 'SQL driver with temporary IAM credentials', read: 'redshift:GetClusterCredentialsWithIAM and SELECT in the database', write: 'redshift:GetClusterCredentialsWithIAM and INSERT in the database', privately: NET.inside('Cluster subnet', link('What is Amazon Redshift?', `${A}/redshift/latest/mgmt/welcome.html`)), permDoc: link('AWS actions and resources', `${A}/service-authorization/latest/reference/reference.html`) },
  },
  {
    id: 'aws-gateway',
    platform: 'aws',
    name: 'AgentCore Gateway',
    group: 'Agents and models',
    icon: Plug,
    summary: 'Turns APIs and Lambda functions into tools that any agent can call over MCP, and signs in to them on the agent’s behalf.',
    doc: link('AgentCore Gateway', `${A}/bedrock-agentcore/latest/devguide/gateway.html`),
    words: 'mcp tools agent',
    call: { idp: 'aws', speaks: 'http', runsAs: 'The gateway’s service role', egress: { name: 'VPC egress for the gateway', how: 'The gateway can reach targets in your VPC.', doc: link('AgentCore Gateway VPC egress', `${A}/bedrock-agentcore/latest/devguide/gateway-vpc-egress.html`) } },
    accept: { trust: 'own', place: 'app', protocol: 'MCP over HTTPS', client: 'MCP client', read: 'A client ID or audience the gateway’s authoriser allows', permDoc: link('AgentCore Gateway', `${A}/bedrock-agentcore/latest/devguide/gateway.html`) },
  },
  {
    id: 'azure-eventhubs',
    platform: 'azure',
    name: 'Azure Event Hubs',
    group: 'Messaging and workflow',
    icon: RadioTower,
    summary: 'Takes in large streams of events and works with Apache Kafka clients.',
    doc: link('What is Azure Event Hubs?', `${M}/azure/event-hubs/event-hubs-about`),
    words: 'stream kafka events',
    accept: { trust: 'entra', place: 'api', protocol: 'AMQP or Kafka protocol over TLS', client: SDK.azure, read: 'Azure Event Hubs Data Receiver', write: 'Azure Event Hubs Data Sender', privately: NET.azure, permDoc: link('Azure built-in roles', 'https://learn.microsoft.com/azure/role-based-access-control/built-in-roles') },
  },
  {
    id: 'azure-appservice',
    platform: 'azure',
    name: 'Azure App Service',
    group: 'Apps and compute',
    icon: AppWindow,
    summary: 'Hosts web apps and APIs in .NET, Java, Node.js, Python or PHP, or in your own container, without servers to manage.',
    doc: link('App Service overview', `${M}/azure/app-service/overview`),
    words: 'web app hosting webapp paas',
    call: { idp: 'entra', speaks: 'code', runsAs: 'The app’s managed identity', egress: { name: 'Virtual network integration', how: 'The app’s outgoing calls leave through a subnet of yours, so your routes and firewall rules apply.', doc: link('App Service virtual network integration', `${M}/azure/app-service/overview-vnet-integration`) } },
    accept: { trust: 'entra', place: 'app', protocol: 'HTTPS, your own API', client: 'HTTP client', read: 'An app role assigned to the caller in Entra ID', privately: NET.azure, permDoc: link('App Service authentication', `${M}/azure/app-service/overview-authentication-authorization`) },
  },
  {
    id: 'azure-datafactory',
    platform: 'azure',
    name: 'Azure Data Factory',
    group: 'Data and analytics',
    icon: Workflow,
    summary: 'Copies data between more than a hundred kinds of stores on a schedule. Its Amazon S3 connector signs in with an access key or temporary credentials.',
    doc: link('Data Factory connector for Amazon S3', `${M}/azure/data-factory/connector-amazon-simple-storage-service`),
    words: 'etl copy pipeline adf',
    call: { idp: 'entra', speaks: 'http', runsAs: 'The factory’s managed identity, and a linked service for each store' },
  },
]

/* ------------------------------------------------------------------ SAP */

const BTP_DEST = link('HTTP destinations in SAP BTP', `${H}/connectivity/sap-btp-connectivity-cf/http-destinations`)
const HANA = link('SAP HANA Cloud', `${H}/hana-cloud`)
const S4_COMM = link('Communication management in S/4HANA Cloud', `${H}/SAP_S4HANA_CLOUD/e8c6621864654025997c9daea001a778/3bf0406c50a949a19851f288211cdd2e.html`)
const CLOUD_CONNECTOR = link('SAP Cloud Connector', `${H}/connectivity/sap-btp-connectivity-cf/cloud-connector`)
const PRIVATE_LINK = link('SAP Private Link service', `${H}/private-link/private-link1/what-is-sap-private-link-service`)
const btpEgress: Caller['egress'] = { name: 'SAP Private Link service', how: 'Opens a one-way private path from your BTP subaccount to a service on Azure or AWS.', doc: PRIVATE_LINK }

const sap: Service[] = [
  {
    id: 'sap-joule',
    platform: 'sap',
    name: 'Joule agent',
    group: 'Agents and models',
    icon: Sparkles,
    summary: 'An agent built in Joule Studio. It uses tools that you add as skills, actions or MCP servers, and it reaches them through BTP destinations.',
    doc: link('Build AI agents on SAP BTP', 'https://architecture.learning.sap.com/docs/golden-path/ai-golden-path/build-and-deliver/build-ai-agents'),
    words: 'joule studio copilot agent mcp',
    call: { idp: 'btp', speaks: 'http', agent: true, runsAs: 'The BTP destination the tool uses' },
  },
  {
    id: 'sap-aicore',
    platform: 'sap',
    name: 'SAP AI Core',
    group: 'Agents and models',
    icon: Brain,
    summary: 'Its generative AI hub is one API to models from several vendors, with grounding, masking and content filtering around the call.',
    doc: link('Models in the generative AI hub', `${H}/sap-ai-core/generative-ai/models`),
    words: 'llm gpt gemini claude model',
    accept: { trust: 'btp', place: 'saas', protocol: 'HTTPS, AI Core API', client: 'SAP Cloud SDK for AI or an HTTP client', read: 'A service key for the AI Core instance and access to one resource group', permDoc: link('Models in the generative AI hub', `${H}/sap-ai-core/generative-ai/models`) },
  },
  {
    id: 'sap-btpapp',
    platform: 'sap',
    name: 'App on SAP BTP',
    group: 'Apps and compute',
    icon: Code,
    summary: 'Your own extension on Cloud Foundry or Kyma, usually built with the Cloud Application Programming Model.',
    doc: BTP_DEST,
    words: 'cap cloud foundry kyma cap extension',
    call: { idp: 'btp', speaks: 'code', runsAs: 'Service bindings and BTP destinations', egress: btpEgress },
    accept: { trust: 'btp', place: 'saas', protocol: 'HTTPS, OData or REST', client: 'HTTP or OData client', read: 'A scope from the app’s role template', permDoc: BTP_DEST },
  },
  {
    id: 'sap-is',
    platform: 'sap',
    name: 'SAP Integration Suite',
    group: 'Messaging and workflow',
    icon: Workflow,
    summary: 'SAP’s integration platform: integration flows with ready-made adapters, API management and event mesh.',
    doc: link('Principal propagation in Cloud Integration', `${H}/cloud-integration/sap-cloud-integration/setting-up-principal-propagation-example-scenario`),
    words: 'cpi cloud integration iflow api management ipaas',
    call: { idp: 'btp', speaks: 'code', runsAs: 'Security material deployed to the tenant', egress: btpEgress },
    accept: { trust: 'btp', place: 'saas', protocol: 'HTTPS, SOAP, OData or AS2', client: 'HTTP client', read: 'The role the integration flow’s sender asks for, normally ESBMessaging.send', permDoc: BTP_DEST },
  },
  {
    id: 'sap-build',
    platform: 'sap',
    name: 'SAP Build Process Automation',
    group: 'Messaging and workflow',
    icon: Workflow,
    summary: 'Low-code workflows and approvals on SAP BTP. Actions call outside APIs through destinations.',
    doc: link('SAP Learning: SAP Build', 'https://learning.sap.com/products/sap-build'),
    words: 'workflow low-code approval',
    call: { idp: 'btp', speaks: 'http', runsAs: 'The BTP destination the action uses' },
  },
  {
    id: 'sap-s4cloud',
    platform: 'sap',
    name: 'SAP S/4HANA Cloud',
    group: 'Business applications',
    icon: Building2,
    summary: 'The public edition, SAP’s ERP as a service: finance, sales, procurement, manufacturing and the rest, through released OData and SOAP APIs.',
    doc: S4_COMM,
    words: 'erp finance sales order purchasing fi sd mm data',
    call: { idp: 'btp', speaks: 'http', runsAs: 'An outbound communication arrangement' },
    accept: { trust: 's4cloud', place: 'saas', protocol: 'HTTPS, OData', client: 'OData client', read: 'A communication arrangement for one read scenario', write: 'A communication arrangement for the write scenario', permDoc: S4_COMM },
  },
  {
    id: 'sap-s4private',
    platform: 'sap',
    name: 'SAP S/4HANA, private or ECC',
    group: 'Business applications',
    icon: Building2,
    summary: 'An SAP ERP in your own network or in RISE with SAP. Its modules (FI, CO, SD, MM, PP, EWM and more) share one gateway for OData, RFC and IDoc.',
    doc: link('Connect to RISE with SAP on AWS', `${A}/sap/latest/general/rise-decision-tree.html`),
    words: 'erp finance sales order rise ecc abap fi co sd mm pp ewm qm eam tm data',
    call: { idp: 'abap', speaks: 'code', runsAs: 'An SDK or OAuth client profile in the ABAP system', egress: { inside: true, name: 'The SAP system’s own network', how: 'The system already runs in a private network. That network needs a route to the target.', doc: link('Connect to RISE with SAP on AWS', `${A}/sap/latest/general/rise-decision-tree.html`) } },
    accept: { trust: 's4onprem', place: 'net', protocol: 'HTTPS, OData; or RFC and IDoc', client: 'OData client', read: 'An SAP user with a role for one service and its display authorisations', write: 'An SAP user with a role for one service and its change authorisations', privately: { name: 'The SAP system’s private address', how: 'Reached through peering, a VPN or an interconnect to the network where SAP runs. With RISE, SAP sets up its side on request.', doc: link('Connect to RISE with SAP on AWS', `${A}/sap/latest/general/rise-decision-tree.html`) }, permDoc: CLOUD_CONNECTOR },
  },
  {
    id: 'sap-sf',
    platform: 'sap',
    name: 'SAP SuccessFactors',
    group: 'Business applications',
    icon: UserCog,
    summary: 'SAP’s HR suite: people, jobs, time and learning, through OData APIs.',
    doc: link('SAP Learning: Core HR and payroll', 'https://learning.sap.com/products/human-capital-management/core-hr-and-payroll'),
    words: 'hr people employee data',
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'HTTPS, OData', client: 'OData client', read: 'An API user with a role for the fields you need', write: 'An API user with edit rights on those fields', permDoc: link('SAP Learning: Core HR and payroll', 'https://learning.sap.com/products/human-capital-management/core-hr-and-payroll') },
  },
  {
    id: 'sap-ariba',
    platform: 'sap',
    name: 'SAP Ariba',
    group: 'Business applications',
    icon: Handshake,
    summary: 'Sourcing, contracts and purchasing with suppliers.',
    doc: link('SAP Learning: SAP Ariba', 'https://learning.sap.com/products/intelligent-spend-management/ariba'),
    words: 'procurement supplier purchasing data',
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'HTTPS, REST', client: 'HTTP client', read: 'An application approved for one Ariba API', permDoc: link('SAP Learning: SAP Ariba', 'https://learning.sap.com/products/intelligent-spend-management/ariba') },
  },
  {
    id: 'sap-concur',
    platform: 'sap',
    name: 'SAP Concur',
    group: 'Business applications',
    icon: Plane,
    summary: 'Travel bookings and expense claims.',
    doc: link('SAP Learning: SAP Concur', 'https://learning.sap.com/products/intelligent-spend-management/concur'),
    words: 'travel expense',
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'HTTPS, REST', client: 'HTTP client', read: 'An app with only the scopes it needs', write: 'An app with the write scopes it needs', permDoc: link('SAP Learning: SAP Concur', 'https://learning.sap.com/products/intelligent-spend-management/concur') },
  },
  {
    id: 'sap-hana',
    platform: 'sap',
    name: 'SAP HANA Cloud',
    group: 'Storage and databases',
    icon: Database,
    summary: 'SAP’s in-memory database as a service, with SQL, documents, graphs and vectors.',
    doc: HANA,
    words: 'database sql vector data',
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'SQL over TLS (port 443)', client: 'SAP HANA client', read: 'A database user with SELECT on one schema, and your address on the allow list', write: 'A database user with INSERT on one schema, and your address on the allow list', permDoc: HANA },
  },
  {
    id: 'sap-datasphere',
    platform: 'sap',
    name: 'SAP Datasphere',
    group: 'Data and analytics',
    icon: DatabaseZap,
    summary: 'SAP data with its business meaning kept, ready to share. Replication flows copy it to outside stores.',
    doc: link('BigQuery connection to SAP Datasphere', `${G}/bigquery/docs/connect-to-sap-datasphere`),
    words: 'warehouse analytics bw bdc business data cloud replication data',
    call: { idp: 'btp', speaks: 'http', runsAs: 'A connection saved in the Datasphere space' },
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'SQL over TLS', client: 'SAP HANA client', read: 'A database user of one space, and your address on the allow list', permDoc: link('BigQuery connection to SAP Datasphere', `${G}/bigquery/docs/connect-to-sap-datasphere`) },
  },
  {
    id: 'sap-sac',
    platform: 'sap',
    name: 'SAP Analytics Cloud',
    group: 'Data and analytics',
    icon: ChartColumn,
    summary: 'SAP’s dashboards and planning. Its data can be read and written through APIs.',
    doc: link('SAP: SAP Analytics Cloud', 'https://www.sap.com/products/data-cloud/analytics.html'),
    words: 'bi dashboard planning',
    accept: { trust: 'sapcloud', place: 'saas', protocol: 'HTTPS, OData', client: 'OData client', read: 'An OAuth client limited to data export', write: 'An OAuth client limited to data import', permDoc: link('SAP: SAP Analytics Cloud', 'https://www.sap.com/products/data-cloud/analytics.html') },
  },
]

/* ------------------------------------------------------------------ Infor */

const IONAPI = link('Infor OS API Gateway administration', 'https://docs.infor.com/inforos/2026.10/en-us/useradminlib_cloud/apigatewayag_cloud/xih1761727483761.html')
const ION_TARGET = link('Adding an endpoint in API Gateway', 'https://docs.infor.com/inforos/2025.x/en-us/useradminlib_cloud/apigatewayag_cloud/bmg1489588707659.html')
const inforAccept = (protocol: string, read: string, write: string | undefined, permDoc = IONAPI): Target => ({ trust: 'infor', place: 'saas', protocol, client: 'HTTP client', read, write, permDoc })

const infor: Service[] = [
  { id: 'infor-ln', platform: 'infor', name: 'Infor LN', group: 'Business applications', icon: Factory, summary: 'Infor’s ERP for manufacturers: orders, planning, warehousing, projects and finance. Outside callers reach it through Infor OS API Gateway.', doc: IONAPI, words: 'erp sales order warehouse data cloudsuite', call: { idp: 'infor', speaks: 'http', runsAs: 'An API suite registered in Infor OS API Gateway' }, accept: inforAccept('HTTPS, OData or REST', 'A service account with a role that can read one area', 'A service account with a role that can change one area') },
  { id: 'infor-ion', platform: 'infor', name: 'Infor ION', group: 'Messaging and workflow', icon: Network, summary: 'Moves business documents (BODs) between Infor and other systems through connection points and document flows.', doc: link('API Gateway connection point', 'https://docs.infor.com/inforos/2026.11/en-us/useradminlib_cloud/iontechconceag_cloud_osm/pkn1519738008732.html'), words: 'bod event workflow integration', call: { idp: 'infor', speaks: 'http', runsAs: 'An API Gateway connection point' }, accept: inforAccept('HTTPS, IMS messages', 'A service account allowed to use the messaging service', undefined) },
  { id: 'infor-lake', platform: 'infor', name: 'Infor Data Lake', group: 'Data and analytics', icon: DatabaseZap, summary: 'Copies of business data from every Infor app, queried with Compass SQL.', doc: link('Data Fabric credentials file', 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/datafabrug/qxg1631199547147.html'), words: 'compass analytics fabric data', accept: inforAccept('HTTPS, Compass API', 'A service account that can query the data lake', 'A service account that can load objects', link('Data Fabric credentials file', 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/datafabrug/qxg1631199547147.html')) },
  { id: 'infor-idm', platform: 'infor', name: 'Document Management', group: 'Storage and databases', icon: FileText, summary: 'Stores invoices, drawings and certificates, linked to ERP records.', doc: IONAPI, words: 'idm documents files', accept: inforAccept('HTTPS, REST', 'A service account with read access to one document type', 'A service account with write access to one document type') },
  { id: 'infor-birst', platform: 'infor', name: 'Birst', group: 'Data and analytics', icon: ChartColumn, summary: 'Infor’s dashboards and reports over the data lake.', doc: IONAPI, words: 'bi dashboard', accept: inforAccept('HTTPS, REST', 'A service account with a viewer role in one space', undefined) },
  { id: 'infor-mongoose', platform: 'infor', name: 'Mongoose app', group: 'Apps and compute', icon: Layers, summary: 'A low-code app beside the ERP. It reaches outside APIs through API Gateway.', doc: ION_TARGET, words: 'low-code extension', call: { idp: 'infor', speaks: 'http', runsAs: 'An API suite registered in Infor OS API Gateway' }, accept: inforAccept('HTTPS, REST (IDO requests)', 'A service account with read rights on one IDO', 'A service account with update rights on one IDO') },
]

/* ------------------------------------------------------------------ SaaS and your own */

const other: Service[] = [
  { id: 'other-openai', platform: 'other', name: 'OpenAI API', group: 'Agents and models', icon: Sparkles, summary: 'OpenAI’s models from OpenAI itself, not through Azure.', doc: link('Workload identity federation at OpenAI', 'https://developers.openai.com/api/docs/guides/workload-identity-federation'), words: 'gpt llm model', accept: { trust: 'openai', place: 'saas', protocol: 'HTTPS, OpenAI API', client: 'OpenAI SDK', read: 'A service account in one project', permDoc: link('Workload identity federation at OpenAI', 'https://developers.openai.com/api/docs/guides/workload-identity-federation') } },
  { id: 'other-claude', platform: 'other', name: 'Claude API', group: 'Agents and models', icon: Sparkles, summary: 'Anthropic’s models from Anthropic itself.', doc: link('Workload identity federation at Anthropic', 'https://platform.claude.com/docs/en/manage-claude/workload-identity-federation'), words: 'anthropic llm model', accept: { trust: 'claude', place: 'saas', protocol: 'HTTPS, Messages API', client: 'Anthropic SDK', read: 'A service account in one workspace', permDoc: link('Workload identity federation at Anthropic', 'https://platform.claude.com/docs/en/manage-claude/workload-identity-federation') } },
  { id: 'other-snowflake', platform: 'other', name: 'Snowflake', group: 'Data and analytics', icon: Snowflake, summary: 'A data warehouse that runs on all three clouds. A storage integration lets it read your buckets without a key.', doc: link('Snowflake storage integration', 'https://docs.snowflake.com/en/sql-reference/sql/create-storage-integration'), words: 'warehouse sql data', call: { idp: 'snowflake', speaks: 'code', runsAs: 'The cloud identity Snowflake creates for a storage integration' }, accept: { trust: 'snowflake', place: 'saas', protocol: 'SQL over HTTPS', client: 'Snowflake connector', read: 'A service user whose role has SELECT on one schema', write: 'A service user whose role has INSERT on one schema', privately: { name: 'Snowflake private connectivity', how: 'AWS PrivateLink, Azure Private Link or Google Private Service Connect to an account on the same cloud. It depends on the Snowflake edition.', doc: link('Private connectivity to Snowflake', 'https://docs.snowflake.com/en/user-guide/private-connectivity-inbound') }, permDoc: link('Snowflake workload identity methods', 'https://docs.snowflake.com/en/sql-reference/sql/show-user-workload-identity-authentication-methods') } },
  { id: 'other-databricks', platform: 'other', name: 'Databricks', group: 'Data and analytics', icon: Table, summary: 'Notebooks, data jobs and a lakehouse on all three clouds.', doc: link('OAuth token federation in Databricks', 'https://docs.databricks.com/aws/en/dev-tools/auth/oauth-federation'), words: 'spark lakehouse data', call: { idp: 'databricks', speaks: 'code', runsAs: 'The job’s service principal' }, accept: { trust: 'databricks', place: 'saas', protocol: 'HTTPS, REST or SQL', client: 'Databricks SDK', read: 'A service principal with SELECT on one schema', write: 'A service principal with MODIFY on one schema', privately: { name: 'Databricks private connectivity', how: 'The cloud’s private link to a workspace on the same cloud. It depends on the Databricks plan.', doc: link('Private connectivity to Databricks', 'https://docs.databricks.com/aws/en/security/network/classic/privatelink') }, permDoc: link('OAuth token federation in Databricks', 'https://docs.databricks.com/aws/en/dev-tools/auth/oauth-federation') } },
  { id: 'other-atlas', platform: 'other', name: 'MongoDB Atlas', group: 'Storage and databases', icon: Database, summary: 'MongoDB as a service. Dedicated clusters accept identities from Azure and Google Cloud.', doc: link('Workload identity federation in Atlas', 'https://www.mongodb.com/docs/atlas/workload-oidc/'), words: 'document database nosql', accept: { trust: 'atlas', place: 'saas', protocol: 'MongoDB protocol over TLS', client: 'MongoDB driver', read: 'A federated database user with read on one database', write: 'A federated database user with readWrite on one database', permDoc: link('Workload identity federation in Atlas', 'https://www.mongodb.com/docs/atlas/workload-oidc/') } },
  { id: 'other-salesforce', platform: 'other', name: 'Salesforce', group: 'Business applications', icon: Handshake, summary: 'Customers, opportunities and cases, through REST APIs. Apex and flows call out through named credentials.', doc: link('OAuth JWT bearer flow in Salesforce', 'https://help.salesforce.com/s/articleView?language=en_US&id=sf.remoteaccess_oauth_jwt_flow.htm&type=5'), words: 'crm customer apex data', call: { idp: 'salesforce', speaks: 'http', runsAs: 'A named credential' }, accept: { trust: 'oauth', place: 'saas', protocol: 'HTTPS, REST', client: 'Salesforce REST client', read: 'An integration user with read access to the objects you need', write: 'An integration user with edit access to the objects you need', permDoc: link('OAuth JWT bearer flow in Salesforce', 'https://help.salesforce.com/s/articleView?language=en_US&id=sf.remoteaccess_oauth_jwt_flow.htm&type=5') } },
  { id: 'other-servicenow', platform: 'other', name: 'ServiceNow', group: 'Business applications', icon: Headset, summary: 'Tickets, requests and assets, through REST APIs.', doc: link('Client credentials in ServiceNow', 'https://www.servicenow.com/docs/r/platform-security/authentication/client-credentials-grant-workflow.html'), words: 'ticket itsm incident', call: { idp: 'servicenow', speaks: 'http', runsAs: 'A connection and credential alias' }, accept: { trust: 'oauth', place: 'saas', protocol: 'HTTPS, REST', client: 'HTTP client', read: 'A service user with a role for one table', write: 'A service user with a write role for one table', permDoc: link('Client credentials in ServiceNow', 'https://www.servicenow.com/docs/r/platform-security/authentication/client-credentials-grant-workflow.html') } },
  { id: 'other-m365', platform: 'other', name: 'Microsoft 365 and SharePoint', group: 'Business applications', icon: Users, summary: 'Files, mail and calendars through Microsoft Graph. It trusts Entra ID, so a caller signs in as it would to Azure.', doc: link('Microsoft Graph without a user', `${M}/graph/auth-v2-service`), words: 'graph teams outlook onedrive files', accept: { trust: 'entra', place: 'saas', protocol: 'HTTPS, Microsoft Graph', client: 'Microsoft Graph SDK', read: 'An application permission such as Sites.Selected, with admin consent', write: 'An application permission for the chosen site with write access, with admin consent', permDoc: link('Microsoft Graph without a user', `${M}/graph/auth-v2-service`) } },
  { id: 'other-dynamics', platform: 'other', name: 'Dynamics 365 and Dataverse', group: 'Business applications', icon: CloudCog, summary: 'Microsoft’s business apps on Dataverse. It trusts Entra ID, so a caller signs in as it would to Azure.', doc: link('Server-to-server sign-in to Dataverse', `${M}/power-apps/developer/data-platform/use-single-tenant-server-server-authentication`), words: 'crm erp power platform data', accept: { trust: 'entra', place: 'saas', protocol: 'HTTPS, OData', client: 'OData client', read: 'An application user with a read-only security role', write: 'An application user with a role for the tables it changes', permDoc: link('Server-to-server sign-in to Dataverse', `${M}/power-apps/developer/data-platform/use-single-tenant-server-server-authentication`) } },
  { id: 'other-slack', platform: 'other', name: 'Slack', group: 'Business applications', icon: MessageSquare, summary: 'Posts messages and reads channels as an app.', doc: link('Slack tokens', 'https://docs.slack.dev/authentication/tokens/'), words: 'chat message notification', accept: { trust: 'token', place: 'saas', protocol: 'HTTPS, Web API', client: 'Slack SDK', read: 'A bot token with read scopes for its channels', write: 'A bot token with chat:write', permDoc: link('Slack tokens', 'https://docs.slack.dev/authentication/tokens/') } },
  { id: 'other-github', platform: 'other', name: 'GitHub Actions', group: 'Apps and compute', icon: GitBranch, summary: 'Runs your build and deploy jobs. Each job can ask GitHub for a signed token that a cloud trusts.', doc: link('OpenID Connect in GitHub Actions', 'https://docs.github.com/en/actions/concepts/security/openid-connect'), words: 'ci cd deploy pipeline', call: { idp: 'github', speaks: 'code', runsAs: 'A token for the repository, branch and environment' }, accept: { trust: 'token', place: 'saas', protocol: 'HTTPS, REST', client: 'GitHub SDK', read: 'A GitHub App with read access to one repository', write: 'A GitHub App with write access to one repository', permDoc: link('GitHub App authentication', 'https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/about-authentication-with-a-github-app') } },
  { id: 'other-onprem', platform: 'other', name: 'App in your data centre', group: 'Apps and compute', icon: Server, summary: 'Your own server or database outside any cloud. A certificate from your own authority can be its identity.', doc: link('IAM Roles Anywhere', `${A}/rolesanywhere/latest/userguide/introduction.html`), words: 'on-premises server database legacy data', call: { idp: 'onprem', speaks: 'code', runsAs: 'An X.509 certificate for the server', egress: { inside: true, name: 'Your company network', how: 'The server is already in a private network, which needs a route to the target.', doc: link('AWS Site-to-Site VPN', `${A}/vpn/latest/s2svpn/VPC_VPN.html`) } }, accept: { trust: 'own', place: 'net', protocol: 'HTTPS or a database protocol', client: 'HTTP client or database driver', read: 'An account in the app with read rights', write: 'An account in the app with write rights', privately: NET.inside('Private address in your data centre', link('AWS Site-to-Site VPN', `${A}/vpn/latest/s2svpn/VPC_VPN.html`)) } },
]

export const SERVICES: Service[] = [...clouds, ...cloudExtras, ...sap, ...infor, ...other].sort((a, b) => rank(a) - rank(b))

/** Platform first, then group; services keep their order within a group, with the ADK agent first in its own. */
function rank(s: Service) {
  const p = PLATFORMS.findIndex((x) => x.id === s.platform)
  return p * 100 + GROUPS.indexOf(s.group as Group) * 10 + (s.id === 'gcp-adk' ? 0 : 1)
}

export const serviceOf = (id: string | undefined) => SERVICES.find((s) => s.id === id)
/** A service with its platform, unless its name already says it. */
export const fullName = (s: Service) => {
  const p = platformOf(s.platform)
  return s.platform === 'other' || s.name.includes(p.name) || /^(Azure|AWS|Amazon|Infor|Google)/.test(s.name) ? s.name : `${s.name} (${p.short})`
}
