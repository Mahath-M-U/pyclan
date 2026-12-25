import type { RefOption, RefTopic } from '../../explorer/reference'
import { DOCS, STORAGE_CLASSES } from './catalog'

const D = 'https://docs.aws.amazon.com'

const STORAGE_GUIDANCE: Record<string, Omit<RefOption, 'name' | 'facts'>> = {
  STANDARD: { icon: 'hot', what: 'Online storage for active objects.', choose: 'Frequently served images, application files and active data.', watch: 'Higher storage charges.' },
  STANDARD_IA: { icon: 'balanced', what: 'Online storage for occasional reads.', choose: 'Monthly access to long-lived objects.', watch: 'Early deletion charges and a minimum billable object size.' },
  GLACIER_IR: { icon: 'cold', what: 'Archive storage with immediate reads.', choose: 'Rare access with immediate recovery requirements.', watch: 'Retrieval and minimum object size charges.' },
  GLACIER: { icon: 'archive', what: 'Lower-cost offline archive with several restore speeds.', choose: 'Backups where restore can take hours.', watch: 'A restore must finish before the object can be downloaded.' },
  DEEP_ARCHIVE: { icon: 'archive', what: 'Long-term offline archive for rare recovery.', choose: 'Long retention with flexible recovery targets.', watch: 'Recovery can take many hours.' },
}

export const AWS_REFERENCE: RefTopic[] = [
  {
    id: 'storage-classes', kind: 'storage', title: 'S3 storage classes',
    lede: 'Compare access frequency, redundancy, retrieval delay and storage charges. Choosing a colder class can make reads more expensive.',
    note: 'Relative storage rates for the five fixed classes are rounded against S3 Standard in us-east-1 from December 2026 list prices. Rates and retrieval costs vary by region and request type.',
    rows: ['Minimum billable duration', 'Read latency', 'Retrieval charge', 'Relative storage price', 'Availability Zones'],
    options: [
      ...STORAGE_CLASSES.map((s) => ({
        ...STORAGE_GUIDANCE[s.id],
        name: s.label,
        facts: [
          s.minDays ? `${s.minDays} days` : 'None',
          s.restore?.label ?? 'Milliseconds',
          s.retrievalFee ? 'Yes (depends on retrieval option)' : 'No per-GB retrieval fee',
          s.relativeAtRest,
          '3 or more',
        ],
      })),
      { name: 'S3 Intelligent-Tiering', icon: 'managed', what: 'Moves objects between access tiers based on usage.', choose: 'Access frequency is unpredictable.', watch: 'Per-object monitoring charges apply to eligible objects.', facts: ['None', 'Milliseconds for online tiers, restore for optional archive tiers', 'No', 'Varies by access tier', '3 or more'] },
      { name: 'S3 One Zone-IA', icon: 'single', what: 'Infrequent access with data stored in a single zone.', choose: 'Data can be recreated from another source.', watch: 'A loss of the zone can destroy the data.', facts: ['30 days', 'Milliseconds', 'Yes', 'Lower than Standard-IA', '1'] },
      { name: 'S3 Express One Zone', icon: 'fast', what: 'High-performance object storage using directory buckets.', choose: 'Latency-sensitive workloads run in the same zone.', watch: 'Single-zone resilience and a different bucket type.', facts: ['None', 'Single-digit milliseconds', 'See request and data pricing', 'See Express pricing', '1'] },
    ],
    docs: [DOCS.s3Classes, DOCS.s3Pricing, DOCS.s3Restore, { label: 'Storage class characteristics', url: `${D}/AmazonS3/latest/userguide/storage-class-intro.html` }],
  },
  {
    id: 'model-options', kind: 'gemini', title: 'Bedrock inference options',
    lede: 'Select the service tier or capacity model for the latency, volume and predictability your application needs. Support varies by model.',
    rows: ['Billing basis', 'Response', 'Capacity', 'Commitment'],
    options: [
      { name: 'Standard', icon: 'balanced', what: 'Default inference service tier.', choose: 'Everyday real-time requests with variable load.', watch: 'Shares on-demand quota with other request tiers.', facts: ['Standard token rates', 'Interactive', 'Shared on-demand quota', 'None'] },
      { name: 'Priority', icon: 'fast', what: 'Requests receive higher scheduling priority.', choose: 'Customer-facing workflows need faster responses.', watch: 'Higher token rates than Standard.', facts: ['Premium token rates', 'Interactive, prioritised', 'Shared on-demand quota', 'None'] },
      { name: 'Flex', icon: 'discount', what: 'Discounted request tier for work that can wait.', choose: 'Summaries or evaluations tolerate longer processing.', watch: 'Lower scheduling priority.', facts: ['Discounted token rates', 'Longer processing', 'Shared on-demand quota', 'None'] },
      { name: 'Reserved', icon: 'secure', what: 'Reserve input and output token throughput for important applications.', choose: 'Demand is critical and predictable.', watch: 'Requires an eligible model and capacity arrangement.', facts: ['Reserved tokens per minute', 'Interactive, prioritised', 'Reserved with Standard overflow', '1 or 3 months'] },
      { name: 'Provisioned Throughput', icon: 'dedicated', what: 'Purchase model units for a supported model.', choose: 'Steady usage or a custom model requires allocated throughput.', watch: 'Charges continue until the allocation is deleted.', facts: ['Model units per hour', 'Interactive', 'Allocated model units', 'Depends on model and term'] },
      { name: 'Batch', icon: 'batch', what: 'Submit prompt files and retrieve completed results from S3.', choose: 'Large offline datasets need inference.', watch: 'Completion is asynchronous and model support varies.', facts: ['Batch inference pricing', 'Asynchronous', 'Batch job quota', 'None'] },
    ],
    docs: [{ label: 'Bedrock service tiers', url: `${D}/bedrock/latest/userguide/service-tiers-inference.html` }, { label: 'Provisioned Throughput', url: `${D}/bedrock/latest/userguide/prov-throughput.html` }, { label: 'Batch inference', url: `${D}/bedrock/latest/userguide/batch-inference.html` }],
  },
  {
    id: 'ecs-capacity', kind: 'run', title: 'ECS compute options',
    lede: 'Select the infrastructure that runs your containers according to how much server management and hardware flexibility you need.',
    rows: ['Infrastructure', 'Scaling', 'Hardware selection', 'Billed capacity'],
    options: [
      { name: 'Fargate', icon: 'serverless', what: 'Runs containers on AWS-managed compute.', choose: 'You want to deploy tasks without maintaining hosts.', watch: 'Supported CPU and memory combinations constrain task sizes.', facts: ['AWS-managed', 'Tasks scale independently', 'Task CPU and memory', 'Allocated task resources'] },
      { name: 'ECS Managed Instances', icon: 'managed', what: 'AWS manages EC2-based container infrastructure.', choose: 'You need specialised instance capabilities with managed operations.', watch: 'Plan for instance and management charges.', facts: ['AWS-managed EC2', 'Managed capacity', 'Instance requirements including specialised hardware', 'EC2 plus management'] },
      { name: 'Self-managed EC2', icon: 'custom', what: 'Places tasks on instances in your own capacity provider.', choose: 'You need host-level settings, custom AMIs or instance control.', watch: 'You own the host maintenance and capacity plan.', facts: ['Your EC2 fleet', 'Auto Scaling group or manual', 'Instance type and AMI', 'Running EC2 instances'] },
      { name: 'Fargate Spot', icon: 'discount', what: 'Discounted spare capacity for eligible Fargate tasks.', choose: 'Batch workers can tolerate interruptions.', watch: 'Tasks may be interrupted as capacity is reclaimed.', facts: ['AWS-managed spare capacity', 'Subject to capacity availability', 'Supported Fargate task sizes', 'Discounted task resources'] },
    ],
    docs: [{ label: 'ECS capacity providers', url: `${D}/AmazonECS/latest/developerguide/capacity-launch-type-comparison.html` }],
  },
  {
    id: 'lambda-concurrency', kind: 'functions', title: 'Lambda concurrency controls',
    lede: 'Concurrency controls request capacity and startup latency. Reserved and provisioned concurrency can be used together.',
    rows: ['Capacity behaviour', 'Prewarmed environments', 'Extra capacity charge', 'Effect on other functions'],
    options: [
      { name: 'Default on-demand', icon: 'serverless', what: 'Scales invocations using shared account capacity.', choose: 'Work is sporadic or tolerant of startup delays.', watch: 'Cold starts and shared capacity throttling are possible.', facts: ['Shared regional pool', 'No guarantee', 'None', 'Shares capacity'] },
      { name: 'Reserved concurrency', icon: 'secure', what: 'Guarantees a share of account concurrency and caps the function at that amount.', choose: 'A critical function needs capacity or a database needs a traffic cap.', watch: 'Unused reserved capacity cannot be borrowed by other functions.', facts: ['Fixed allocation and ceiling', 'No guarantee', 'None', 'Reduces shared pool'] },
      { name: 'Provisioned concurrency', icon: 'fast', what: 'Keeps execution environments initialised for a version or alias.', choose: 'Interactive APIs have tight latency goals.', watch: 'Requests beyond the provisioned allocation can experience cold starts.', facts: ['Configured warm allocation', 'Yes', 'Yes', 'Consumes regional concurrency'] },
    ],
    docs: [DOCS.lambdaProvisioned, { label: 'Reserved concurrency', url: `${D}/lambda/latest/dg/configuration-concurrency.html` }],
  },
  {
    id: 'eks-compute', kind: 'gke', title: 'EKS node management',
    lede: 'Kubernetes control plane management is shared across EKS compute choices. Node operations vary.',
    rows: ['Node provisioning', 'OS updates', 'Customisation', 'Scaling'],
    options: [
      { name: 'EKS Auto Mode', icon: 'managed', what: 'AWS operates the node lifecycle and integrated infrastructure capabilities.', choose: 'You want less cluster administration.', watch: 'Validate specialised node and workload requirements.', facts: ['Automatic EC2 selection', 'AWS-managed', 'Managed node configuration', 'Pod-driven'] },
      { name: 'Managed node groups', icon: 'balanced', what: 'EKS manages node group provisioning and replacement workflows.', choose: 'You want to select instance types and control node groups.', watch: 'You must plan updates and scaling configuration.', facts: ['EKS-managed Auto Scaling groups', 'Operator initiates updates', 'Node group settings and supported AMIs', 'Configure scaling'] },
      { name: 'Self-managed nodes', icon: 'custom', what: 'Register EC2 workers that you manage yourself.', choose: 'You need full control of node deployment and lifecycle.', watch: 'Maintenance and security patching require more operational effort.', facts: ['Your automation', 'Your responsibility', 'High', 'Your automation'] },
    ],
    docs: [{ label: 'EKS Auto Mode', url: `${D}/eks/latest/best-practices/automode.html` }, { label: 'Managed node groups', url: `${D}/eks/latest/userguide/managed-node-groups.html` }],
  },
  {
    id: 'machine-families', kind: 'gce', title: 'EC2 instance families',
    lede: 'Choose which resource will constrain the workload: CPU, memory, storage, graphics or tightly coupled compute.',
    rows: ['Example families', 'Primary strength', 'Typical workload'],
    options: [
      { name: 'General purpose', icon: 'balanced', what: 'Balances compute, memory and network resources.', choose: 'The workload has no single extreme bottleneck.', watch: 'Burstable T instances use CPU credits.', facts: ['M, T', 'Balanced resources', 'Web apps and development'] },
      { name: 'Compute optimized', icon: 'compute', what: 'High CPU performance for compute-heavy applications.', choose: 'Processing time is dominated by CPU work.', watch: 'Memory-heavy programs may need a different ratio.', facts: ['C', 'CPU throughput', 'Batch processing and encoding'] },
      { name: 'Memory optimized', icon: 'memory', what: 'Provides larger memory capacity for data kept in RAM.', choose: 'Large databases or caches need bigger working sets.', watch: 'Unused memory increases cost.', facts: ['R, X, U', 'Memory capacity', 'In-memory databases and SAP HANA'] },
      { name: 'Storage optimized', icon: 'storage', what: 'Designed for high local storage performance or capacity.', choose: 'Disk access is the bottleneck.', watch: 'Instance-store data needs independent durable protection.', facts: ['I, D', 'Local storage I/O or capacity', 'Search indexes and analytics'] },
      { name: 'Accelerated computing', icon: 'gpu', what: 'Uses GPU or other hardware accelerators.', choose: 'ML, graphics or encoding can use the hardware.', watch: 'Accelerator compatibility and utilisation matter.', facts: ['P, G, Inf, Trn', 'Parallel acceleration', 'Model training or serving'] },
      { name: 'High-performance computing', icon: 'network', what: 'Specialised resources for distributed compute.', choose: 'Workers exchange data frequently during intensive computation.', watch: 'Requires software suited to distributed parallel execution.', facts: ['Hpc', 'Compute and interconnect', 'Engineering simulations'] },
    ],
    docs: [{ label: 'EC2 instance types', url: `${D}/ec2/latest/instancetypes/instance-types.html` }],
  },
  {
    id: 'ec2-purchasing', kind: 'gce', title: 'EC2 purchasing options',
    lede: 'Choose between flexible billing, discounts for commitment and spare capacity that can be reclaimed.',
    rows: ['Commitment', 'Cost basis', 'Capacity guarantee', 'Interruption risk'],
    options: [
      { name: 'On-Demand', icon: 'balanced', what: 'Pay for instances as they run.', choose: 'Demand is new or variable.', watch: 'Continuous usage can be expensive.', facts: ['None', 'Usage', 'Subject to availability', 'Normal instance risks'] },
      { name: 'Savings Plans', icon: 'discount', what: 'Commit to hourly spending for reduced usage rates.', choose: 'You have a predictable baseline with changing instance needs.', watch: 'The committed spend is billed even if unused.', facts: ['1 or 3 years', 'USD per hour', 'No reservation by itself', 'Normal instance risks'] },
      { name: 'Reserved Instances', icon: 'steady', what: 'Receive a billing discount based on a qualifying instance configuration.', choose: 'Instance usage is predictable long term.', watch: 'Discount applicability depends on reservation type and attributes.', facts: ['1 or 3 years', 'Instance configuration', 'Zonal RI can reserve capacity', 'Normal instance risks'] },
      { name: 'Spot', icon: 'interrupt', what: 'Run on available spare EC2 capacity at a discounted rate.', choose: 'Workers are replaceable or jobs can resume.', watch: 'Instances can be interrupted by AWS.', facts: ['None', 'Spot price', 'No', 'Capacity reclamation'] },
    ],
    docs: [{ label: 'EC2 purchasing options', url: `${D}/AWSEC2/latest/UserGuide/instance-purchasing-options.html` }],
  },
  {
    id: 'file-systems', kind: 'files', title: 'AWS shared file systems',
    lede: 'Start with the protocol your clients speak. EFS serves Linux over NFS; the Amazon FSx family runs well-known file systems for other needs.',
    rows: ['Clients reach it over', 'Capacity', 'Typical workload'],
    options: [
      { name: 'Amazon EFS', icon: 'serverless', what: 'Serverless NFS file system that grows and shrinks with your files.', choose: 'Linux servers, containers or functions share files.', watch: 'Windows instances are not supported.', facts: ['NFS 4.0 and 4.1', 'Automatic', 'Containers, web content and home folders'] },
      { name: 'S3 Files', icon: 'storage', what: 'A shared file system on top of an S3 bucket, with the data still in S3.', choose: 'Software needs file paths for data that lives in S3.', watch: 'Changes are copied between the file system and the bucket in the background.', facts: ['NFS 4.1 and 4.2', 'Follows the bucket', 'Working on S3 data with file tools'] },
      { name: 'FSx for Windows File Server', icon: 'managed', what: 'Managed Windows file servers.', choose: 'Windows machines need a shared drive with Active Directory permissions.', watch: 'You choose capacity and throughput yourself.', facts: ['SMB', 'You set it', 'Windows apps and department drives'] },
      { name: 'FSx for NetApp ONTAP', icon: 'balanced', what: 'NetApp’s storage system, run by AWS.', choose: 'You use NetApp today, or need NFS, SMB and iSCSI together.', watch: 'More settings to learn than EFS.', facts: ['NFS, SMB and iSCSI', 'You set it', 'Moving NetApp storage to AWS'] },
      { name: 'FSx for OpenZFS', icon: 'fast', what: 'Managed OpenZFS file systems with snapshots and clones.', choose: 'You move ZFS or other Linux file servers.', watch: 'You choose capacity and throughput yourself.', facts: ['NFS', 'You set it', 'Linux file servers that need low latency'] },
      { name: 'FSx for Lustre', icon: 'compute', what: 'A parallel file system for very high throughput.', choose: 'Many machines read training or simulation data at once.', watch: 'Clients need the Lustre software.', facts: ['Lustre client', 'You set it', 'Model training and high-performance computing'] },
    ],
    docs: [DOCS.efs, { label: 'Amazon FSx', url: 'https://aws.amazon.com/fsx/' }, { label: 'Choosing an Amazon FSx file system', url: 'https://aws.amazon.com/fsx/when-to-choose-fsx/' }, { label: 'Working with Amazon S3 Files', url: `${D}/AmazonS3/latest/userguide/s3-files.html` }],
  },
  {
    id: 'rds-availability', kind: 'sql', title: 'RDS availability designs',
    lede: 'Compare automatic recovery from zone failure with read scaling. This is for RDS database instances and Multi-AZ DB clusters.',
    rows: ['Database instances', 'Automatic standby failover', 'Readable standby', 'Cost footprint'],
    options: [
      { name: 'Single-AZ', icon: 'single', what: 'One primary database instance.', choose: 'Development or workloads with relaxed recovery targets.', watch: 'A zone failure can require recovery with downtime.', facts: ['1', 'No', 'No', 'One instance'] },
      { name: 'Multi-AZ DB instance', icon: 'replica', what: 'Primary and synchronous standby in separate zones.', choose: 'Production transactions need automatic failover.', watch: 'The standby cannot serve application reads.', facts: ['2', 'Yes', 'No', 'Primary and standby'] },
      { name: 'Multi-AZ DB cluster', icon: 'fast', what: 'Writer and two readable standbys distributed across three zones.', choose: 'Supported MySQL or PostgreSQL workloads need resilience and read capacity.', watch: 'Requires supported configurations and three zones.', facts: ['3', 'Yes', 'Yes', 'Writer and two readers'] },
      { name: 'Read replica', icon: 'export', what: 'Asynchronous copy for offloading read traffic.', choose: 'Reporting or read-heavy workloads burden the primary.', watch: 'Replication lag and a separate promotion process.', facts: ['One additional instance per replica', 'Not automatic by default', 'Yes', 'Additional instance and storage'] },
    ],
    docs: [{ label: 'Multi-AZ deployments', url: `${D}/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html` }, { label: 'Read replicas', url: `${D}/AmazonRDS/latest/UserGuide/USER_ReadRepl.html` }],
  },
  {
    id: 'dynamodb-capacity', kind: 'firestore', title: 'DynamoDB throughput modes',
    lede: 'Both modes use the same database APIs. They differ in capacity planning and how reads and writes are billed.',
    rows: ['Billing basis', 'Capacity planning', 'Scaling', 'Typical traffic'],
    options: [
      { name: 'On-demand', icon: 'serverless', what: 'Automatically adjusts capacity according to requests.', choose: 'Usage is new, irregular or difficult to forecast.', watch: 'Sudden jumps and configured quotas can still throttle.', facts: ['Read/write request units', 'No preallocation', 'Automatic', 'Unpredictable'] },
      { name: 'Provisioned', icon: 'steady', what: 'Specify read and write capacity ahead of time.', choose: 'Throughput is sustained and predictable.', watch: 'Pay for allocated capacity and monitor utilisation.', facts: ['Hourly capacity units', 'Set read/write capacity', 'Manual or auto scaling', 'Consistent'] },
    ],
    docs: [{ label: 'DynamoDB capacity modes', url: `${D}/amazondynamodb/latest/developerguide/capacity-mode.html` }],
  },
  {
    id: 'sqs-types', kind: 'tasks', title: 'SQS queue types',
    lede: 'Select a queue based on ordering requirements and processing throughput.',
    rows: ['Ordering', 'Delivery behaviour', 'Parallel processing', 'Best workload'],
    options: [
      { name: 'Standard', icon: 'fast', what: 'High-throughput queue with best-effort ordering.', choose: 'Jobs are independent, such as image processing.', watch: 'Messages may arrive more than once or out of order.', facts: ['Best effort', 'At least once', 'Independent workers', 'Large independent task volumes'] },
      { name: 'FIFO', icon: 'ordered', what: 'Preserves ordering within message groups and deduplicates sends.', choose: 'Events for one order or account must be processed sequentially.', watch: 'Throughput depends on group distribution, batching and quotas. Handlers still need safe retries.', facts: ['Within a message group', 'Send deduplication', 'Across message groups', 'Sequence-sensitive events'] },
    ],
    docs: [{ label: 'Queue types', url: `${D}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-queue-types.html` }],
  },
  {
    id: 'workflow-types', kind: 'workflows', title: 'Step Functions workflow types',
    lede: 'Standard supports durable long-running processes. Express is designed for rapid high-volume execution.',
    rows: ['Maximum runtime', 'Execution semantics', 'Billing metric', 'History'],
    options: [
      { name: 'Standard', icon: 'ordered', what: 'Durable state machine with an execution history.', choose: 'Long-lived approvals, provisioning or payment coordination.', watch: 'Loops and retries add billable transitions.', facts: ['1 year', 'Exactly once unless explicit retries', 'State transitions', 'Available for 90 days after completion'] },
      { name: 'Express', icon: 'fast', what: 'Short workflows that process events at high volume.', choose: 'Fast transformations and idempotent event processing.', watch: 'Keep every run short and make handlers safe to repeat.', facts: ['5 minutes', 'Async at least once; sync at most once', 'Executions, duration and memory', 'Configure CloudWatch Logs'] },
    ],
    docs: [{ label: 'Choosing workflow type', url: `${D}/step-functions/latest/dg/choosing-workflow-type.html` }],
  },
  {
    id: 'load-balancers', kind: 'lb', title: 'Elastic Load Balancing types',
    lede: 'Application routing, connection routing and network appliance routing solve different problems.',
    rows: ['Traffic layer', 'Routing basis', 'Example', 'Web request inspection'],
    options: [
      { name: 'Application', icon: 'web', what: 'Understands HTTP requests and routes to application targets.', choose: 'Web apps and HTTP APIs share an entry point.', watch: 'Other protocols need a different load balancer.', facts: ['Layer 7', 'Host, path and request rules', 'Microservice APIs', 'Yes'] },
      { name: 'Network', icon: 'network', what: 'Routes transport connections to targets.', choose: 'You need TCP/UDP routing, high connection rates or static IPs.', watch: 'Request paths and HTTP-specific rules are outside its scope.', facts: ['Layer 4', 'Connection/flow', 'TCP services', 'No'] },
      { name: 'Gateway', icon: 'secure', what: 'Distributes network flows through virtual appliances.', choose: 'You need scalable firewalls or traffic inspection appliances.', watch: 'Appliances and network route configuration are required.', facts: ['Layer 3 with GENEVE encapsulation', 'IP flows', 'Virtual firewall fleet', 'Performed by appliances'] },
    ],
    docs: [{ label: 'Elastic Load Balancing overview', url: `${D}/elasticloadbalancing/latest/userguide/what-is-load-balancing.html` }],
  },
  {
    id: 'iam-policies', kind: 'iam', title: 'IAM identity policy types',
    lede: 'Compare reusable AWS-managed or customer-managed permissions with policies embedded in a specific identity.',
    rows: ['Maintained by', 'Reusable across identities', 'Editable', 'Lifecycle'],
    options: [
      { name: 'AWS managed', icon: 'managed', what: 'Ready-to-attach policy maintained by AWS.', choose: 'A published policy matches the required permissions.', watch: 'AWS may update permissions and policies can be broader than required.', facts: ['AWS', 'Yes', 'No', 'Independent'] },
      { name: 'Customer managed', icon: 'custom', what: 'Reusable standalone policy defined in your account.', choose: 'Several roles need the same tailored permissions.', watch: 'Review and maintain the permissions yourself.', facts: ['Your team', 'Yes', 'Yes', 'Independent'] },
      { name: 'Inline', icon: 'secure', what: 'Policy directly embedded in one user, group or role.', choose: 'Permissions must remain tied to that identity.', watch: 'Duplicating inline policies makes review harder.', facts: ['Your team', 'No', 'Yes', 'Deleted with identity'] },
    ],
    docs: [{ label: 'Managed and inline policies', url: `${D}/IAM/latest/UserGuide/access_policies_managed-vs-inline.html` }],
  },
]
