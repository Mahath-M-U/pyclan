import { AWS_REFERENCE } from './reference'
import { withTaskChallenges } from '../../explorer/challengeKit'
import { withSharedDesigns } from '../../explorer/designs'
import type { CopyOverride, EngineDocKey, Platform } from '../../explorer/platform'
import type { DocLink, Kind, RoleId, SimNode } from '../../explorer/types'
import { ACTIONS } from './actions'
import { CATALOG, CATEGORY_ORDER, COMPUTE_KINDS, DOCS, PRINCIPALS, REGIONS, ROLES, STORAGE_CLASSES } from './catalog'
import { AWS_CHALLENGES } from './challenges'
import { AWS_DEMOS } from './demos'
import { PATTERNS } from './patterns'
import { AWS_DETAILS } from './details'
import { AWS_TIERS } from './tiers'

/**
 * AWS. Same engine and component kinds as Google Cloud; what differs is the
 * access model (one grant is one IAM action), Availability Zone naming,
 * archive restores in S3, and how services call each other.
 */

function requiredRoles(node: SimNode, upload: boolean): RoleId[][] | null {
  switch (node.kind) {
    case 'functions':
      return node.config.auth === 'public' ? null : [['lambda:InvokeFunctionUrl'], ['lambda:InvokeFunction']]
    case 'storage':
      return upload ? [['s3:PutObject']] : [['s3:GetObject']]
    case 'files':
      return [['elasticfilesystem:ClientMount']]
    case 'sql':
      return [['rds-db:connect']]
    case 'firestore':
      return [['dynamodb:Query'], ['dynamodb:PutItem']]
    case 'spark':
      return [['emr-serverless:StartJobRun'], ['iam:PassRole']]
    case 'bigquery':
      return [['athena:StartQueryExecution'], ['glue:GetTable'], ['s3:GetObject']]
    case 'pubsub':
      return [['sns:Publish']]
    case 'tasks':
      return [['sqs:SendMessage']]
    case 'workflows':
      return [['states:StartExecution']]
    case 'secret':
      return [['secretsmanager:GetSecretValue']]
    case 'gemini':
    case 'embeddings':
      return [['bedrock:InvokeModel']]
    case 'vectorsearch':
      return [['aoss:APIAccessAll']]
    case 'agent':
      return [['bedrock-agentcore:InvokeAgentRuntime']]
    case 'docai':
      return [['textract:AnalyzeDocument']]
    default:
      return null
  }
}

/** Log resource names, shaped like CloudFormation resource types. */
const RESOURCE: Record<Kind, string> = {
  client: 'client',
  iam: 'AWS::IAM',
  lb: 'AWS::ElasticLoadBalancingV2::LoadBalancer',
  cdn: 'AWS::CloudFront::Distribution',
  apigw: 'AWS::ApiGateway::RestApi',
  run: 'AWS::ECS::Service',
  functions: 'AWS::Lambda::Function',
  gke: 'AWS::EKS::Cluster',
  gce: 'AWS::EC2::Instance',
  storage: 'AWS::S3::Bucket',
  files: 'AWS::EFS::FileSystem',
  sql: 'AWS::RDS::DBInstance',
  firestore: 'AWS::DynamoDB::Table',
  memorystore: 'AWS::ElastiCache::ReplicationGroup',
  bigquery: 'AWS::Athena::WorkGroup',
  pubsub: 'AWS::SNS::Topic',
  tasks: 'AWS::SQS::Queue',
  workflows: 'AWS::StepFunctions::StateMachine',
  secret: 'AWS::SecretsManager::Secret',
  gemini: 'AWS::Bedrock::FoundationModel',
  embeddings: 'AWS::Bedrock::FoundationModel',
  vectorsearch: 'AWS::OpenSearchServerless::Collection',
  agent: 'AWS::BedrockAgentCore::Runtime',
  docai: 'AWS::Textract',
  dns: 'AWS::Route53::HostedZone',
  waf: 'AWS::WAFv2::WebACL',
  scheduler: 'AWS::Scheduler::Schedule',
  spark: 'AWS::EMRServerless::Application',
  bi: 'AWS::QuickSight::Dashboard',
}

const IAM_DOC: Partial<Record<Kind, DocLink>> = {
  functions: DOCS.lambdaUrlAuth,
  storage: DOCS.s3Access,
  files: DOCS.efsIam,
  sql: DOCS.rdsIamAuth,
  bigquery: DOCS.athenaAccess,
  spark: DOCS.emrRole,
  gemini: DOCS.bedrockIam,
  embeddings: DOCS.bedrockIam,
  vectorsearch: DOCS.aossAccess,
  agent: DOCS.agentcorePermissions,
}

const ENGINE_DOCS: Record<EngineDocKey, DocLink> = {
  iamOverview: DOCS.iamOverview,
  regionsZones: DOCS.regionsZones,
  gkeRegional: DOCS.eksResilience,
  sqlHa: DOCS.rdsMultiAz,
  redisTiers: DOCS.elasticacheMultiAz,
  runZonal: DOCS.ecsAz,
  storageLocations: DOCS.s3Classes,
  storageClasses: DOCS.s3Classes,
  storageRoles: DOCS.s3Access,
  storagePricing: DOCS.s3Pricing,
  storageNotifications: DOCS.s3Events,
  genai: DOCS.bedrock,
  functionCalling: DOCS.bedrockTools,
  agents: DOCS.agentcore,
  lb: DOCS.alb,
  cdn: DOCS.cloudfront,
  apigw: DOCS.apigw,
  runMin: DOCS.lambdaProvisioned,
  workflows: DOCS.stepFunctions,
  secret: DOCS.secrets,
  docai: DOCS.textract,
  embeddings: DOCS.titanEmbeddings,
  vectorSearch: DOCS.aoss,
  firestoreLocations: DOCS.dynamodb,
  bigqueryIntro: DOCS.athena,
  pubsub: DOCS.sns,
  pubsubRetry: DOCS.lambdaAsyncErrors,
  tasks: DOCS.sqs,
  saPermissions: DOCS.s3Presigned,
}

/** Steps that behave or are worded differently on AWS. {zone} and {i} are filled in by the engine. */
const COPY: Record<string, CopyOverride> = {
  'op.sign': {
    title: 'The app presigns the URL with its role credentials',
    why: 'A presigned URL carries the signer’s permissions, so S3 checks what the app role may do, not the person who opens the link. Signed with a role’s temporary credentials, the URL stops working when the role session ends.',
    doc: DOCS.s3Presigned,
  },
  dns: { doc: DOCS.route53Alias },
  'waf.count': {
    title: 'A rule matched, and the action is Count',
    why: 'The search field contains a piece of SQL. With Count, AWS WAF records the match and lets the request go on, so the attack reaches your app. Use it to test new rules, and then switch to Block.',
    doc: DOCS.wafTesting,
  },
  'scheduler.start': {
    why: 'The schedule cron(0 2 * * ? *) means 02:00 every day, in the time zone you set. EventBridge Scheduler assumes the execution role you named and calls the target, up to 59 seconds after the full minute.',
    doc: DOCS.schedulerTypes,
    simplified: 'The execution role is shown as the app role. It also needs lambda:InvokeFunction or ecs:RunTask for a function or a container, which the simulator does not check.',
  },
  'scheduler.fail': {
    why: 'No person saw an error. EventBridge Scheduler repeats calls that could not be delivered, up to 185 times within 24 hours. An error inside your own code is not seen by it, so set an alarm for the run that is missing.',
    doc: DOCS.schedulerRole,
  },
  'spark.submit': { why: 'StartJobRun answers with the ID of the job run. The caller must be allowed to start jobs, and to pass the runtime role that the job will use.', doc: DOCS.emrRole },
  'bi.copy': { title: 'Draws the charts from SPICE', why: 'SPICE keeps the rows in memory since the last refresh. That is fast and asks the source nothing, but the numbers are only as new as that refresh.', doc: DOCS.spice },
  'bi.live': { simplified: 'One query stands for all the charts on the page. Quick Sight uses a service role of its own, shown here as the app role.' },
  'fail.generic': {
    title: '503 Service Unavailable: the service returned an error',
  },
  'fail.model': {
    title: 'ThrottlingException: too many requests',
    why: 'You switched on failure for this component. Bedrock refuses requests above your quota with a throttling error. Callers should retry with backoff, or put requests on a queue such as SQS.',
  },
  'outage.gce': {
    realLabel: 'until the AZ recovers',
    title: 'Instance unavailable: its Availability Zone is down',
    why: 'This EC2 instance runs only in {zone}. A single instance has no copy in another AZ, so it is down until the AZ recovers. An Auto Scaling group across AZs avoids this.',
  },
  'outage.gke.regional': {
    title: 'Cluster keeps serving from the other AZs',
    why: 'The EKS control plane runs across three Availability Zones, and these worker nodes are spread across AZs too, so pods keep running in the healthy ones.',
    simplified: 'Pods that were on nodes in the failed AZ are rescheduled; the simulator skips that.',
  },
  'outage.gke.zonal': {
    realLabel: 'until the AZ recovers',
    title: 'No healthy nodes: they were all in the failed AZ',
    why: 'AWS keeps the EKS control plane running across three AZs, but every worker node here is in {zone}, so there is nowhere for pods to run. Spread node groups across AZs.',
  },
  'outage.sql.ha': {
    title: 'Failover to the standby in another AZ',
    why: 'The primary’s AZ is down, so RDS promotes the Multi-AZ standby. AWS says failover times are typically 60–120 seconds, and open connections drop.',
    realMs: 90_000,
    realLabel: 'typically 60–120 s (documented)',
  },
  'outage.sql.single': {
    realLabel: 'until the AZ recovers',
    title: 'Database unavailable: Single-AZ',
    why: 'This instance lives only in {zone}, so there is nothing to fail over to. A Multi-AZ deployment keeps a standby in another AZ.',
  },
  'outage.cache.replica': {
    title: 'Replica promoted to primary',
    why: 'With Multi-AZ on, ElastiCache promotes the replica with the least replication lag when the primary fails. AWS says writes typically resume within a few seconds.',
    simplified: '',
    realMs: 5000,
    realLabel: 'a few seconds (documented, typical)',
  },
  'outage.cache.single': {
    realLabel: 'until the AZ recovers',
    title: 'Cache unavailable: no replica',
    why: 'Without a read replica in another AZ there is nothing to promote. AWS notes that clusters without read replicas do not provide high availability.',
  },
  'outage.run': {
    title: 'Tasks keep running in the healthy AZs',
    why: 'Fargate tries its best to spread a service’s tasks across the Availability Zones you give it, and ECS rebalancing launches replacements in healthy AZs.',
    doc: DOCS.ecsAz,
    simplified: 'Assumes the service has subnets in several AZs and more than one task. Lambda functions also run across AZs in a Region.',
  },
  'outage.files.regional': {
    title: 'File system still available from the other AZs',
    why: 'A Regional EFS file system stores data across at least three Availability Zones. Clients in the healthy AZs keep using the mount target in their own AZ.',
    simplified: 'Assumes there is a mount target in every AZ you use.',
  },
  'outage.files.zonal': {
    realLabel: 'until the AZ recovers',
    title: 'File system unavailable: One Zone',
    why: 'A One Zone file system keeps its data only in {zone}. It is unavailable while the AZ is down, and AWS says data can be lost if the AZ is destroyed.',
  },
  files: {
    title: 'Reads a file from the EFS mount',
    why: 'The app opens the file by its path, as if it were on a local disk. The first read of small files takes about a millisecond from Standard storage, and every machine that mounts the file system sees the same files.',
    simplified: 'The app must be in the VPC, and its security group must be allowed to reach the mount target on port 2049.',
  },
  'outage.storage': {
    title: 'Bucket still available',
    why: 'Every S3 class used here stores data in at least three Availability Zones, so one AZ failing does not lose access. (S3 One Zone-IA, not offered here, keeps data in a single AZ.)',
  },
  lb: {
    title: 'Load balancer picks a healthy target',
    why: 'The Application Load Balancer receives the request in its Region and forwards it to a target that passes health checks. AWS requires it to span at least two Availability Zones.',
    simplified: 'Sign-in at the load balancer (for example with Amazon Cognito or an OIDC provider) is not modelled.',
  },
  apigw: {
    title: 'API Gateway matches the route and calls the integration',
    why: 'The gateway matches the method and path, applies throttling, and invokes the backend. Invoking a Lambda function is allowed by the function’s resource-based policy, not by the user’s permissions.',
    simplified: 'Authorisers (IAM, Lambda or JWT) and usage plans are not modelled.',
  },
  'coldStart.functions': {
    title: 'Cold start: initialising an execution environment',
    why: 'No initialised environment was free, so Lambda creates one and runs your initialisation code before handling the request. Provisioned concurrency keeps environments initialised ahead of time and is billed while it is configured.',
    simplified: 'Real cold starts depend on the runtime, package size and initialisation code.',
  },
  'warm.functions': {
    why: 'Provisioned concurrency kept an execution environment initialised, so the function handles the request straight away.',
  },
  'warm.run': {
    why: 'The service’s tasks are already running, so one handles the request straight away.',
  },
  'cdn.miss': {
    why: 'Nothing is cached for this request yet, so CloudFront fetches it from the origin and may cache the response. With origin access control, the bucket policy lets CloudFront read a private bucket that users cannot reach directly.',
  },
  'cache.hit': {
    title: 'Cache hit: answer found in ElastiCache',
    why: 'The same question was answered recently, so the stored answer is returned and the rest of the pipeline is skipped. Who can connect to the cache is decided by the VPC network and security groups.',
  },
  'storage.upload': {
    why: 'Uploading needs s3:PutObject. The object is stored in the {cls} class.',
  },
  sql: {
    simplified: 'rds-db:connect only lets the app sign in as a database user with IAM database authentication; what that user may read or change is set by the database’s own grants.',
  },
  bigquery: {
    title: 'Runs a SQL query (scans 1.2 GB in S3)',
    why: 'Athena reads the table definition from the Glue Data Catalog, scans the files in S3 and returns 12 rows of sales by region. It charges by data scanned.',
    simplified: 'Writing query results to the results bucket also needs S3 write access; the simulator skips that.',
  },
  pubsub: {
    why: 'The publisher does not wait for subscribers. SNS stores the message and pushes it to each subscription in the background.',
  },
  tasks: {
    title: 'Sends a message to the queue',
    why: 'The caller returns at once. A consumer (here Lambda, through an event source mapping) polls the queue and processes the message; if it fails, the message reappears after the visibility timeout.',
  },
  'agent.start': {
    title: 'Agent starts on AgentCore Runtime ({n} tools available)',
    why: 'AgentCore Runtime runs the agent code as its execution role. Each connected service is offered to the model as a tool or a sub-agent.',
  },
  'event.topic': {
    title: 'S3 sends an object-created event notification',
    why: 'S3 publishes an event when an object is created. The topic’s access policy must allow the s3.amazonaws.com service principal to publish; the simulator assumes it does.',
    doc: DOCS.s3Events,
  },
  'event.trigger': {
    title: 'S3 invokes the function for the new object',
    why: 'S3 can invoke a Lambda function directly. The function’s resource-based policy must allow s3.amazonaws.com to invoke it; the simulator assumes it does.',
    doc: DOCS.s3Events,
  },
  'retry.pubsub.immediate': {
    title: 'Retry {i}: Lambda retries the failed event',
    why: 'SNS delivered the message and Lambda ran the subscriber asynchronously. When the function returns an error, AWS documents that Lambda tries twice more: one minute after the first attempt, then two minutes after the second.',
    doc: DOCS.lambdaAsyncErrors,
    simplified: 'If the subscriber is not Lambda, SNS’s own delivery retry policy applies instead. Events that still fail can go to a dead-letter queue or an on-failure destination.',
  },
  'retry.tasks': {
    title: 'Retry {i}: the message reappears after the visibility timeout',
    why: 'The consumer did not delete the message, so once the visibility timeout ends (30 seconds by default) SQS makes it visible again and it is processed again.',
    doc: DOCS.sqsVisibility,
    simplified: 'Only three retries are shown. A redrive policy moves the message to a dead-letter queue after a set number of receives.',
  },
}

function standingNote(n: SimNode): string | null | undefined {
  switch (n.kind) {
    case 'functions':
      return n.config.minInstances === 1 ? 'Provisioned concurrency is billed while it is configured, even with no traffic.' : null
    case 'run':
      return 'Running tasks are billed per second for their vCPU and memory, with or without requests.'
    case 'sql':
      return n.config.ha ? 'Billed while running; the Multi-AZ standby adds a second instance.' : 'Billed while running, with or without queries.'
    case 'files':
      return 'Stored files are billed per GB-month. You do not set or pay for capacity in advance.'
    case 'memorystore':
      return n.config.tier === 'standard' ? 'Nodes, including the replica, are billed per hour.' : 'Nodes are billed per hour.'
    case 'vectorsearch':
      return 'Compute units are billed per hour while the collection exists, even when idle.'
    case 'lb':
      return 'The load balancer is billed per hour while it exists.'
    case 'gke':
      return 'The cluster is billed per hour, plus its nodes.'
    case 'gce':
      return 'The instance is billed while it runs.'
    default:
      return undefined
  }
}

const base: Omit<Platform, 'challenges'> = withSharedDesigns({
  id: 'aws',
  name: 'AWS',
  route: 'aws',
  title: 'Design and run AWS systems',
  lede: 'AWS (Amazon Web Services) is Amazon’s platform of services for running apps, storing data and building AI. This explorer explains each service in plain words: what it does, when to choose it and how it is billed. Then you connect services in a simulator, allow access with IAM, send a request and see every step, delay and cost.',
  disclaimer:
    'A teaching simulation, not AWS itself. It follows AWS documentation and links every step to its source, but times and costs are illustrative and some behaviour is simplified (each simplification is labelled). AWS and its service names are trademarks of Amazon.com, Inc. or its affiliates; pyclan is not affiliated with or endorsed by AWS.',
  catalog: CATALOG,
  details: AWS_DETAILS,
  tiers: AWS_TIERS,
  categoryOrder: CATEGORY_ORDER,
  reference: AWS_REFERENCE,
  regions: REGIONS,
  zoneId: (region, i) => `${region}${'abc'[i]}`,
  regionOfZone: (zone) => zone.slice(0, -1),
  principals: PRINCIPALS,
  appIdentity: 'the app role',
  serviceAgentLabel: 'an AWS service principal',
  roles: ROLES,
  requiredRoles,
  permission: Object.fromEntries(ROLES.map((r) => [r.id, r.id])),
  resource: RESOURCE,
  iamDoc: IAM_DOC,
  docs: ENGINE_DOCS,
  storageClasses: STORAGE_CLASSES,
  defaultStorageClass: 'STANDARD',
  modelLabels: { flash: 'small', pro: 'large', flashShort: 'Small', proShort: 'Large' },
  deniedWhy: (who, _titles, ids, hasIam) =>
    hasIam
      ? `No IAM policy allows ${who} to call ${ids.join(' and ')}, and AWS denies every request that no policy allows. Allow exactly ${ids.length > 1 ? 'these actions' : 'this action'} on the IAM component; least privilege means no wildcards such as s3:* and no AdministratorAccess.`
      : `There is no IAM component on the canvas, so nothing is allowed. Add IAM and allow ${who} ${ids.join(' and ')}.`,
  deniedLog: (perm, who) => `AccessDenied: User: ${who} is not authorized to perform: ${perm} because no identity-based policy allows the ${perm} action`,
  computeKinds: COMPUTE_KINDS,
  coldStartKinds: ['functions'],
  terms: { app: 'the app role', signedUrl: 'presigned URL', access: 'AWS access' },
  serviceCallerKinds: ['cdn'],
  asyncCaller: 'service-agent',
  retryDelays: (n) => (n.kind === 'tasks' ? [30_000, 30_000, 30_000] : [60_000, 120_000]),
  spanNames: {
    'storage.put': 'S3.PutObject',
    'storage.get': 'S3.GetObject',
    'model.plan': 'Bedrock.Converse (plan)',
    model: 'Bedrock.Converse',
    embeddings: 'Bedrock.InvokeModel (embed)',
    'vector.upsert': 'AOSS bulk index',
    'vector.query': 'AOSS k-NN search',
    bigquery: 'Athena.StartQueryExecution',
    pubsub: 'SNS.Publish',
    tasks: 'SQS.SendMessage',
    secret: 'SecretsManager.GetSecretValue',
    files: 'EFS read (NFS)',
    firestore: 'DynamoDB.Query',
    agent: 'AgentCore.InvokeAgentRuntime',
    dns: 'DNS lookup',
    waf: 'WAF rules',
    scheduler: 'Scheduled run',
    spark: 'EMRServerless.StartJobRun',
    bi: 'Open dashboard',
  },
  standingNote,
  ui: {
    options: {
      onMatch: [
        ['block', 'Block with 403'],
        ['count', 'Count: only record the match'],
      ],
      board: [
        ['miss', 'Direct query: ask the source each time'],
        ['hit', 'SPICE: the copy from the last refresh'],
      ],
      auth: [
        ['iam', 'Function URL auth: AWS_IAM'],
        ['public', 'No IAM check (NONE, or invoked by an AWS service)'],
      ],
      minInstances: [
        ['0', 'Off: may cold start'],
        ['1', 'On: initialised ahead, billed while idle'],
      ],
      ha: [
        ['off', 'Single-AZ'],
        ['on', 'Multi-AZ: standby in another AZ'],
      ],
      fileZones: [
        ['on', 'Regional: three or more AZs'],
        ['off', 'One Zone: a single AZ, costs less'],
      ],
      tier: [
        ['basic', 'No replica'],
        ['standard', 'Replica in another AZ, Multi-AZ on'],
      ],
      clusterType: [
        ['zonal', 'Nodes in one AZ'],
        ['regional', 'Nodes across AZs'],
      ],
    },
    labels: { auth: 'Authentication', minInstances: 'Provisioned concurrency', ha: 'Deployment', fileZones: 'File system type', tier: 'Replicas', clusterType: 'Worker nodes' },
    hidden: { run: ['auth', 'minInstances'], storage: ['locationType'], pubsub: ['retry'] },
    logsNote: 'Simulated entries, shaped like CloudWatch Logs and CloudTrail. Times are from the start of the request.',
    traceNote: 'A waterfall like AWS X-Ray: each bar is one call, placed by when it started and sized by how long it took. Background work is striped.',
    pricing: { label: 'AWS pricing pages', url: DOCS.s3Pricing.url },
    iamNote: 'Each grant allows one IAM action to one principal. On AWS a task often needs several actions. Study users are fictional.',
    grantWord: 'Action',
    storageLede:
      'Standard, Standard-IA and Glacier Instant Retrieval return data in milliseconds. Glacier Flexible Retrieval and Deep Archive must be restored first, which takes minutes to hours. This is a real difference from Google Cloud Storage.',
    storagePriceNote:
      'Relative costs come from the AWS price list for us-east-1 published on 14 December 2026; retrieval fees apply to every class except Standard. Prices change over time.',
  },
  demos: AWS_DEMOS,
  actions: ACTIONS,
  patterns: PATTERNS,
  copy: COPY,
})

export const AWS: Platform = { ...base, challenges: withTaskChallenges(base, AWS_CHALLENGES) }
