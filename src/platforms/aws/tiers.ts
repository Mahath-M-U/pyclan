import type { TierMap } from '../../explorer/tiers'
import { STORAGE_CLASSES } from './catalog'

/**
 * AWS tiers and settings that change cost, speed or storage. Checked against
 * the linked AWS pages in December 2026. Prices are described relative to
 * each other, because the amounts differ by Region and change over time.
 */

const D = 'https://docs.aws.amazon.com'
const P = 'https://aws.amazon.com'

const atRest = (id: string) => `${STORAGE_CLASSES.find((c) => c.id === id)?.relativeAtRest} the Standard storage price`

export const AWS_TIERS: TierMap = {
  gemini: {
    settings: [
      {
        setting: 'Service tier',
        options: [
          ['Standard', 'Normal price per token', 'Interactive', 'Shares your on-demand quota'],
          ['Priority', 'Higher price per token than Standard', 'Fastest responses', 'Shares your on-demand quota; not on every model'],
          ['Flex', 'Discounted, 50% on many models', 'Slower; requests can wait', 'Shares your on-demand quota; not on every model'],
          ['Reserved', 'You pay for reserved tokens per minute, used or not', 'Prioritised', 'Has a minimum size; arranged with your AWS account team'],
          ['Batch', '50% less than on-demand on supported models', 'Not interactive; results arrive later', 'Reads prompts from S3 and writes results to S3'],
        ],
      },
      {
        setting: 'Model size',
        options: [
          ['Smaller model', 'Lower price per token', 'Answers sooner', 'Weaker at long or complex reasoning'],
          ['Larger model', 'Higher price per token', 'Answers more slowly', 'Better reasoning'],
        ],
      },
      {
        setting: 'Prompt caching',
        options: [['On, for a repeated prompt start', 'Cached input tokens cost less; writing the cache can cost more', 'Shorter wait on long prompts', 'Needs at least 512 to 4,096 tokens, by model; many caches last 5 minutes']],
      },
      {
        setting: 'Cross-Region inference',
        options: [
          ['Geographic', 'Standard price; no routing charge', 'More throughput than one Region', 'Data stays within the chosen geography'],
          ['Global', 'About 10% less', 'Most throughput', 'Requests can be processed in any supported Region'],
        ],
      },
    ],
    docs: [
      { label: 'Bedrock service tiers', url: `${D}/bedrock/latest/userguide/service-tiers-inference.html` },
      { label: 'Prompt caching', url: `${D}/bedrock/latest/userguide/prompt-caching.html` },
      { label: 'Cross-Region inference', url: `${D}/bedrock/latest/userguide/cross-region-inference.html` },
      { label: 'Amazon Bedrock pricing', url: `${P}/bedrock/pricing/` },
    ],
  },
  embeddings: {
    note: 'The model price is the same for every vector size. The size changes what the vector store costs.',
    settings: [
      {
        setting: 'Vector size (Titan Text Embeddings V2)',
        options: [
          ['1,024 numbers (default)', 'Most vector storage', 'Slowest of the three to search', 'Keeps the most detail'],
          ['512 numbers', 'Half the vector storage', 'Faster to search', 'Slightly less accurate'],
          ['256 numbers', 'A quarter of the vector storage', 'Fastest to search', 'Least accurate; test on your own data'],
        ],
      },
      {
        setting: 'Text per request',
        options: [['Short chunks, such as paragraphs', 'Same price per token', 'Quick to embed', 'The limit is 8,192 tokens or 50,000 characters']],
      },
    ],
    docs: [],
  },
  vectorsearch: {
    settings: [
      {
        setting: 'Collection generation',
        options: [
          ['NextGen', 'No compute charge while idle, if the minimum is 0', 'The first request after idle waits for a cold start', 'Up to 10 TiB for a search or vector collection'],
          ['Classic', 'A minimum number of compute units is billed even when idle', 'Always warm', '120 GiB of hot storage per compute unit'],
        ],
      },
      {
        setting: 'Minimum capacity (OCUs)',
        options: [
          ['0', 'Lowest cost for occasional use', 'Cold start after idle', 'Scales up to the maximum you set'],
          ['Above 0', 'Billed all the time', 'No cold start', 'Each unit (OCU) has 6 GiB of memory'],
        ],
      },
      {
        setting: 'Vector size',
        options: [['Fewer numbers per vector', 'Needs less memory, so fewer compute units', 'Faster search', 'Can lower accuracy']],
      },
    ],
    docs: [{ label: 'OpenSearch Serverless capacity', url: `${D}/opensearch-service/latest/developerguide/serverless-scaling.html` }],
  },
  agent: {
    settings: [
      {
        setting: 'Compute type',
        options: [
          ['microVMs', 'Per second for CPU and memory used; no CPU charge while waiting on a model', 'Fast session start', '2 vCPU and 8 GB by default, up to 8 vCPU and 32 GB; sessions up to 8 hours'],
          ['Instances', 'EC2 instance price plus a management fee', 'Depends on the instance', 'Sessions up to 14 days'],
        ],
      },
      {
        setting: 'Idle timeout',
        options: [
          ['Short', 'Stops paying for idle memory sooner', 'A returning user may wait for a new session', 'From 60 seconds'],
          ['Long', 'Memory is billed while the session waits', 'Returning users find a warm session', '15 minutes by default, up to 8 hours on microVMs'],
        ],
      },
    ],
    docs: [
      { label: 'AgentCore lifecycle settings', url: `${D}/bedrock-agentcore/latest/devguide/runtime-lifecycle-settings.html` },
      { label: 'AgentCore quotas', url: `${D}/bedrock-agentcore/latest/devguide/bedrock-agentcore-limits.html` },
      { label: 'AgentCore pricing', url: `${P}/bedrock/agentcore/pricing/` },
    ],
  },
  docai: {
    settings: [
      {
        setting: 'What you extract',
        options: [
          ['Text only (DetectDocumentText)', 'Lowest price per page', 'Quick', 'Plain lines and words'],
          ['Tables, forms or queries (AnalyzeDocument)', 'Higher price per page; each feature adds to it', 'More work per page', 'Layout is included free with tables, forms or queries'],
        ],
      },
      {
        setting: 'How you call it',
        options: [
          ['Synchronous', 'Same page price', 'Answer in the same call', '10 MB and 1 page for a PDF or TIFF'],
          ['Asynchronous', 'Same page price', 'You collect the result later', '500 MB and 3,000 pages for a PDF or TIFF'],
        ],
      },
    ],
    docs: [
      { label: 'Textract limits', url: `${D}/textract/latest/dg/limits-document.html` },
      { label: 'Amazon Textract pricing', url: `${P}/textract/pricing/` },
    ],
  },
  run: {
    settings: [
      {
        setting: 'Capacity',
        options: [
          ['Fargate', 'Normal price per vCPU and GB', 'Steady', 'Tasks keep running until you stop them'],
          ['Fargate Spot', 'Up to 70% less', 'Same speed while running', 'AWS can stop the task when it needs the capacity; Linux only'],
        ],
      },
      {
        setting: 'Processor',
        options: [
          ['x86', 'Normal price', 'Works with most existing images', 'Linux and Windows'],
          ['ARM (Graviton)', 'Lower price per vCPU and GB', 'Depends on your code; test it', 'The image must be built for ARM; Linux only'],
        ],
      },
      {
        setting: 'Task size',
        options: [
          ['Small (0.25 vCPU, 0.5 to 2 GB)', 'Lowest cost per task', 'Slows down sooner under load', 'Good for light services'],
          ['Large (up to 32 vCPU, 244 GB)', 'Billed for the whole size, used or not', 'More work per task', 'Memory choices depend on the vCPU size'],
        ],
      },
      {
        setting: 'Temporary disk',
        options: [
          ['20 GiB', 'Included', 'Local to the task', 'Deleted when the task stops'],
          ['Up to 200 GiB', 'Extra charge above 20 GiB', 'Local to the task', 'Deleted when the task stops'],
        ],
      },
    ],
    docs: [
      { label: 'AWS Fargate pricing', url: `${P}/fargate/pricing/` },
      { label: 'Fargate task storage', url: `${D}/AmazonECS/latest/developerguide/fargate-task-storage.html` },
    ],
  },
  functions: {
    settings: [
      {
        setting: 'Memory (also sets the CPU)',
        options: [
          ['Low (from 128 MB)', 'Lowest price per second', 'Slowest: little CPU', 'Heavy work can take longer and cost as much'],
          ['1,769 MB', 'Middle', 'Equal to one full vCPU', 'A good point to test from'],
          ['High (up to 10,240 MB)', 'Highest price per second, but may finish sooner', 'Most CPU', 'Only helps if the code can use it'],
        ],
      },
      {
        setting: 'Cold starts',
        options: [
          ['Default', 'No charge while idle', 'The first request on a new copy waits', 'Shares the account’s concurrency'],
          ['SnapStart', 'Free for Java; Python and .NET pay for the cached snapshot and each restore', 'Much shorter start', 'Not with provisioned concurrency, EFS or more than 512 MB of /tmp'],
          ['Provisioned concurrency', 'Billed while enabled, even when idle', 'Ready in double-digit milliseconds', 'Requests above the amount you set can still cold start'],
        ],
      },
      {
        setting: 'Processor',
        options: [
          ['x86_64', 'Normal price', 'Works with most existing packages', 'The default'],
          ['arm64 (Graviton)', 'Lower price per GB-second', 'Often as fast or faster; test it', 'Native libraries must support ARM'],
        ],
      },
      {
        setting: 'Temporary disk (/tmp)',
        options: [
          ['512 MB', 'Included', 'Local to the copy', 'Can be lost between requests'],
          ['Up to 10,240 MB', 'Extra charge above 512 MB', 'Local to the copy', 'Can be lost between requests'],
        ],
      },
    ],
    docs: [
      { label: 'Lambda memory and CPU', url: `${D}/lambda/latest/dg/configuration-memory.html` },
      { label: 'Lambda SnapStart', url: `${D}/lambda/latest/dg/snapstart.html` },
      { label: 'AWS Lambda pricing', url: `${P}/lambda/pricing/` },
    ],
  },
  gke: {
    settings: [
      {
        setting: 'Where pods run',
        options: [
          ['EKS Auto Mode', 'EC2 price plus a fee for each instance', 'Adds nodes as pods need them', 'AWS manages and patches the nodes'],
          ['Managed node groups', 'EC2 price only', 'You configure the scaling', 'You choose instance types and start updates'],
          ['Fargate', 'Per vCPU and GB of each pod', 'Each pod waits for its own compute', 'No nodes to manage; some pod types are not supported'],
        ],
      },
      {
        setting: 'Kubernetes version',
        options: [
          ['Standard support', '$0.10 per cluster per hour', 'No difference', 'First 14 months of a version'],
          ['Extended support', '$0.60 per cluster per hour', 'No difference', 'The next 12 months; upgrade to avoid it'],
        ],
      },
      {
        setting: 'Control plane',
        options: [
          ['Standard', 'Included in the cluster fee', 'Scales by itself', 'Fits most clusters'],
          ['Provisioned', 'Extra hourly fee by size', 'Ready for sudden peaks', 'For very large or busy clusters'],
        ],
      },
    ],
    docs: [{ label: 'Amazon EKS pricing', url: `${P}/eks/pricing/` }],
  },
  gce: {
    settings: [
      {
        setting: 'Instance family',
        options: [
          ['Burstable (T)', 'Lowest price', 'Full speed only in bursts, using CPU credits', 'Small sites and test machines'],
          ['General purpose (M)', 'Middle', 'Steady', 'Balanced CPU and memory'],
          ['Compute optimised (C)', 'Good price for CPU work', 'Fastest CPUs', 'Less memory per vCPU'],
          ['Memory optimised (R, X)', 'More per hour', 'Avoids disk reads', 'Most memory per vCPU'],
          ['Storage optimised (I, D)', 'More per hour', 'Very fast or very large local disks', 'Local disk data is lost when the instance stops'],
        ],
      },
      {
        setting: 'Disk (EBS volume type)',
        options: [
          ['gp3', 'Low; 3,000 IOPS are included', 'Fast enough for most work', 'Up to 80,000 IOPS, 2,000 MiB/s and 64 TiB'],
          ['io2 Block Express', 'Highest; you pay for the IOPS you set', 'Under 1 millisecond, consistently', 'Up to 256,000 IOPS; 99.999% durability'],
          ['st1 (HDD)', 'Lower than SSD', 'Good for large, sequential reads', 'Up to 500 MiB/s; cannot be a boot disk'],
          ['sc1 (HDD)', 'Lowest', 'Slowest', 'Up to 250 MiB/s; cannot be a boot disk'],
        ],
      },
      {
        setting: 'How you pay',
        options: [
          ['On-Demand', 'Full price, no commitment', 'No difference', 'Start and stop at any time'],
          ['Savings Plans or Reserved', 'Lower price for a 1 or 3-year commitment', 'No difference', 'Billed even if unused'],
          ['Spot', 'Large discount', 'No difference while running', 'AWS can take it back with a two-minute notice'],
        ],
      },
    ],
    docs: [{ label: 'EBS volume types', url: `${D}/ebs/latest/userguide/ebs-volume-types.html` }],
  },
  storage: {
    settings: [
      {
        setting: 'Storage class',
        options: [
          ['Standard', 'Highest storage price of the main classes; no retrieval fee', 'Milliseconds', 'No minimum time; three or more zones'],
          ['Intelligent-Tiering', 'Moves objects to cheaper tiers; small monitoring fee', 'Milliseconds, unless you turn on its archive tiers', 'For access you cannot predict'],
          ['Standard-IA', `${atRest('STANDARD_IA')}, plus a retrieval fee`, 'Milliseconds', '30-day minimum'],
          ['One Zone-IA', 'Less than Standard-IA, plus a retrieval fee', 'Milliseconds', '30-day minimum; one zone, so data can be lost with it'],
          ['Express One Zone', 'Higher storage price', 'Single-digit milliseconds, the fastest class', 'One zone; uses directory buckets'],
          ['Glacier Instant Retrieval', `${atRest('GLACIER_IR')}, with a higher retrieval fee`, 'Milliseconds', '90-day minimum'],
          ['Glacier Flexible Retrieval', `${atRest('GLACIER')}, plus a retrieval fee`, 'Minutes to 12 hours to restore', '90-day minimum'],
          ['Glacier Deep Archive', 'Lowest storage price, plus a retrieval fee', '12 to 48 hours to restore', '180-day minimum'],
        ],
      },
    ],
    docs: [],
  },
  files: {
    settings: [
      {
        setting: 'File system type',
        options: [
          ['Regional', 'Higher storage price', 'About 1 ms to read, 2.7 ms to write', 'Three or more AZs; recommended'],
          ['One Zone', 'About half the storage price', 'About 1 ms to read, 1.6 ms to write', 'One AZ, so data can be lost with it'],
        ],
      },
      {
        setting: 'Storage class',
        options: [
          ['Standard', 'Highest storage price; no extra charge per read', 'Lowest latency', 'New files start here'],
          ['Infrequent Access', 'About 95% less to store with Elastic throughput, plus a charge per GB read', 'Tens of milliseconds to the first byte', 'By default after 30 days without access; at least 128 KiB is billed per file'],
          ['Archive', 'Half the Infrequent Access price, plus a higher charge per GB read', 'Tens of milliseconds to the first byte', 'By default after 90 days without access; 90-day minimum, 128 KiB per file'],
        ],
      },
      {
        setting: 'Throughput mode',
        options: [
          ['Elastic', 'Pay for each GB read and written', 'Highest: up to 20–60 GiB/s read and 1–5 GiB/s write, by Region', 'Default; for spiky or unknown load'],
          ['Provisioned', 'Pay for the rate you set, used or not', 'Up to 3–10 GiB/s read and 1–3.33 GiB/s write', 'For a steady, known load'],
          ['Bursting', 'Included in the storage price', 'Up to 3–5 GiB/s read and 1–3 GiB/s write; grows with stored data', 'A small file system can run out of burst credits'],
        ],
      },
      {
        setting: 'Performance mode',
        options: [
          ['General Purpose', 'No price difference', 'Lowest latency per operation', 'Recommended for every file system'],
          ['Max I/O', 'No price difference', 'Higher latency per operation', 'Older mode; cannot be changed after creation'],
        ],
      },
    ],
    docs: [
      { label: 'Amazon EFS performance', url: `${D}/efs/latest/ug/performance.html` },
      { label: 'EFS file system types and storage classes', url: `${D}/efs/latest/ug/features.html` },
      { label: 'Amazon EFS pricing', url: `${P}/efs/pricing/` },
    ],
  },
  sql: {
    settings: [
      {
        setting: 'Instance class',
        options: [
          ['Burstable (db.t)', 'Lowest price; extra CPU use can add charges', 'Full speed only in bursts', 'Development and light use'],
          ['General purpose (db.m)', 'Middle', 'Steady', 'Most production databases'],
          ['Memory optimised (db.r, db.x)', 'Highest', 'Fastest when the working data fits in memory', 'Most memory per vCPU'],
        ],
      },
      {
        setting: 'Disk',
        options: [
          ['gp3', 'Low; baseline speed is included', '3,000 IOPS; 12,000 from 400 GiB on MySQL and PostgreSQL', 'Up to 64 TiB on MySQL and PostgreSQL'],
          ['io2 Block Express', 'Higher; you pay for the IOPS you set', 'Under 1 millisecond on average', 'Up to 256,000 IOPS'],
        ],
      },
      {
        setting: 'Availability',
        options: [
          ['Single-AZ', 'One instance', 'Lowest write delay', 'Down while its zone is down'],
          ['Multi-AZ instance', 'About twice the instance and storage cost', 'Writes wait for the standby copy', 'Fails over in about 60 to 120 seconds'],
          ['Multi-AZ cluster', 'Three instances', 'The two standbys can serve reads', 'MySQL and PostgreSQL only'],
          ['Read replica', 'One more instance each', 'Takes reads off the primary', 'Can be slightly behind the primary'],
        ],
      },
    ],
    docs: [
      { label: 'RDS storage types', url: `${D}/AmazonRDS/latest/UserGuide/CHAP_Storage.html` },
      { label: 'DB instance class types', url: `${D}/AmazonRDS/latest/UserGuide/Concepts.DBInstanceClass.Types.html` },
    ],
  },
  firestore: {
    settings: [
      {
        setting: 'Capacity mode',
        options: [
          ['On-demand', 'Per request; nothing for idle throughput', 'Scales by itself', 'For new or uneven traffic'],
          ['Provisioned', 'Per hour for the capacity you set; can cost less at steady use', 'Requests above the capacity are throttled', 'Auto scaling can adjust it'],
        ],
      },
      {
        setting: 'Table class',
        options: [
          ['Standard', 'Lower request price', 'Same speed', 'When requests are most of the bill'],
          ['Standard-Infrequent Access', 'Lower storage price, higher request price', 'Same speed', 'When storage costs more than half as much as requests'],
        ],
      },
      {
        setting: 'Read type',
        options: [
          ['Eventually consistent (default)', 'Half the read cost', 'Fast', 'May miss a write made moments ago'],
          ['Strongly consistent', 'Full read cost', 'Can be slightly slower', 'Always the latest write; not on global secondary indexes'],
          ['Transactional', 'Twice the full read cost', 'Slower', 'All or nothing across items'],
        ],
      },
      {
        setting: 'DAX cache',
        options: [['Added in front of the table', 'Per node hour, but fewer table reads', 'Microseconds for cached reads', 'Runs in your VPC; suits repeated reads']],
      },
    ],
    docs: [
      { label: 'Choosing a table class', url: `${D}/amazondynamodb/latest/developerguide/WorkingWithTables.tableclasses.html` },
      { label: 'DynamoDB reads and writes', url: `${D}/amazondynamodb/latest/developerguide/read-write-operations.html` },
      { label: 'DynamoDB Accelerator (DAX)', url: `${D}/amazondynamodb/latest/developerguide/DAX.html` },
    ],
  },
  memorystore: {
    settings: [
      {
        setting: 'Deployment',
        options: [
          ['Serverless', 'Per GB stored and per request', 'Scales by itself', 'Replicated across zones; Valkey is billed for at least 100 MB'],
          ['Node-based', 'Per node hour, used or not; cheaper when nodes stay full', 'You choose the node size', 'Needed for data tiering and Global Datastore'],
        ],
      },
      {
        setting: 'Engine',
        options: [
          ['Valkey', '20% less per node than Redis OSS, 33% less on serverless', 'Similar', 'Works with most Redis clients'],
          ['Redis OSS or Memcached', 'Higher price', 'Similar', 'Memcached has no replicas on node-based clusters'],
        ],
      },
      {
        setting: 'Where data sits',
        options: [
          ['Memory only', 'Highest price per GB', 'Fastest', 'Limited by node memory'],
          ['Memory and SSD (data tiering)', 'Over 60% less at full use', 'About 300 microseconds more for data on SSD', 'r6gd, r7gd and r8gd nodes; suits data that is mostly idle'],
        ],
      },
    ],
    docs: [
      { label: 'Serverless or node-based', url: `${D}/AmazonElastiCache/latest/dg/WhatIs.deployment.html` },
      { label: 'ElastiCache data tiering', url: `${D}/AmazonElastiCache/latest/dg/data-tiering.html` },
      { label: 'Amazon ElastiCache pricing', url: `${P}/elasticache/pricing/` },
    ],
  },
  bigquery: {
    settings: [
      {
        setting: 'How you pay',
        options: [
          ['Per TB scanned', 'Only for data your queries read', 'Shares capacity with other customers', '10 MB minimum per query'],
          ['Capacity Reservations', 'Per hour for compute you reserve', 'Dedicated, so more predictable', 'At least 4 processing units (DPUs)'],
        ],
      },
      {
        setting: 'File format',
        options: [
          ['CSV or JSON', 'Every query reads whole rows', 'Slower', 'Easy to produce'],
          ['Parquet or ORC, compressed and partitioned', 'Up to 90% less per query', 'Faster', 'Data must be converted first'],
        ],
      },
      {
        setting: 'Result reuse',
        options: [['On', 'A repeated query scans nothing', 'Answers at once', 'Results can be up to 60 minutes old by default, 7 days at most']],
      },
    ],
    docs: [
      { label: 'Amazon Athena pricing', url: `${P}/athena/pricing/` },
      { label: 'Reuse query results', url: `${D}/athena/latest/ug/reusing-query-results.html` },
      { label: 'Capacity reservations', url: `${D}/athena/latest/ug/capacity-management.html` },
    ],
  },
  pubsub: {
    settings: [
      {
        setting: 'Topic type',
        options: [
          ['Standard', 'Per request, in 64 KB chunks, plus deliveries', 'Highest throughput', 'Order is not guaranteed; repeats are possible'],
          ['FIFO', 'Per message plus per GB', 'Lower throughput', 'Keeps order and removes duplicates; delivers to SQS queues'],
        ],
      },
      {
        setting: 'Message size',
        options: [
          ['Up to 64 KB', 'One request on a Standard topic', 'Quick', 'Send an ID, and let the consumer load the rest'],
          ['Up to 1 MiB', 'Up to 16 requests on a Standard topic', 'Slower to send', 'Put larger data in S3 and send a link'],
        ],
      },
    ],
    docs: [{ label: 'Amazon SNS pricing', url: `${P}/sns/pricing/` }],
  },
  tasks: {
    settings: [
      {
        setting: 'Queue type',
        options: [
          ['Standard', 'Lower price per request', 'Nearly unlimited throughput', 'At least once; order can change'],
          ['FIFO', 'Higher price per request', '300 calls a second per action, or 3,000 messages with batching', 'Keeps order within a message group'],
          ['FIFO, high throughput', 'FIFO price', 'Well above the normal FIFO limit', 'Needs many message groups'],
        ],
      },
      {
        setting: 'Receiving messages',
        options: [
          ['Short polling (default)', 'Pays for empty answers', 'Returns at once, even with nothing', 'Can miss messages that are there'],
          ['Long polling', 'Fewer empty requests, so it costs less', 'Returns as soon as a message arrives', 'Waits up to 20 seconds'],
        ],
      },
      {
        setting: 'Batching',
        options: [['Up to 10 messages per request', 'Fewer requests to pay for', 'More messages a second', 'Handle a partly failed batch']],
      },
    ],
    docs: [
      { label: 'Short and long polling', url: `${D}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-short-and-long-polling.html` },
      { label: 'SQS message quotas', url: `${D}/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html` },
    ],
  },
  workflows: {
    settings: [
      {
        setting: 'Workflow type',
        options: [
          ['Standard', 'Per state transition, so many small steps cost more', 'Saves the state after each step', 'Runs up to 1 year; each step runs once unless retried'],
          ['Express', 'Per run, duration and memory; cheaper for many short runs', 'Built for high volumes', 'Runs up to 5 minutes; steps can repeat'],
        ],
      },
    ],
    docs: [{ label: 'Choosing workflow type', url: `${D}/step-functions/latest/dg/choosing-workflow-type.html` }],
  },
  lb: {
    settings: [
      {
        setting: 'Load balancer type',
        options: [
          ['Application', 'Per hour plus capacity units', 'Reads each HTTP request', 'HTTP and HTTPS; routes by path or host'],
          ['Network', 'Per hour plus capacity units', 'Lowest delay', 'TCP and UDP; can have static IP addresses'],
          ['Gateway', 'Per hour, capacity units and endpoints', 'Adds a hop through your appliance', 'For firewalls and traffic inspection'],
        ],
      },
      {
        setting: 'Capacity units (ALB)',
        options: [['Billed on the highest use', 'One unit covers 1 GB an hour to instances, but 0.4 GB to Lambda', 'Scales by itself', '25 new or 3,000 active connections per unit']],
      },
    ],
    docs: [{ label: 'Elastic Load Balancing pricing', url: `${P}/elasticloadbalancing/pricing/` }],
  },
  cdn: {
    settings: [
      {
        setting: 'How you pay',
        options: [
          ['Pay as you go', 'Per GB and per request; differs by location', 'No difference', 'No fixed allowance'],
          ['Flat-rate plan', 'One monthly price with no overage charges', 'No difference', 'The Free plan allows 1 million requests and 100 GB a month'],
        ],
      },
      {
        setting: 'Price class',
        options: [
          ['All locations', 'Highest, where delivery costs more', 'Lowest delay everywhere', 'The default'],
          ['Fewer locations', 'Leaves out the most expensive locations', 'Slower for users far from the rest', 'Applies to pay as you go'],
        ],
      },
      {
        setting: 'Origin Shield',
        options: [['On', 'Extra charge per request it handles', 'More cache hits', 'Fewer requests reach your origin']],
      },
    ],
    docs: [
      { label: 'CloudFront pay-as-you-go pricing', url: `${P}/cloudfront/pricing/pay-as-you-go/` },
      { label: 'CloudFront flat-rate plans', url: `${D}/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html` },
      { label: 'Origin Shield', url: `${D}/AmazonCloudFront/latest/DeveloperGuide/origin-shield.html` },
    ],
  },
  apigw: {
    settings: [
      {
        setting: 'API type',
        options: [
          ['HTTP API', 'Lower price per call', 'Fewer steps per call', 'No API keys, caching or request validation'],
          ['REST API', 'Higher price per call', 'Can cache answers', 'API keys, usage plans, WAF and private endpoints'],
        ],
      },
      {
        setting: 'Endpoint (REST API)',
        options: [
          ['Regional', 'Normal price', 'Best for callers in the same Region', 'Add your own CloudFront if you need it'],
          ['Edge-optimised', 'Normal price', 'Helps callers spread around the world', 'Goes through CloudFront’s network'],
        ],
      },
      {
        setting: 'Cache (REST API)',
        options: [
          ['Off', 'No extra charge', 'Every call reaches the backend', 'The default'],
          ['On', 'Per hour by cache size, used or not', 'Repeated calls answer sooner', 'From 0.5 GB; keeps answers 5 minutes by default, 1 hour at most'],
        ],
      },
    ],
    docs: [
      { label: 'REST APIs or HTTP APIs', url: `${D}/apigateway/latest/developerguide/http-api-vs-rest.html` },
      { label: 'API caching', url: `${D}/apigateway/latest/developerguide/api-gateway-caching.html` },
    ],
  },
  iam: {
    note: 'IAM has no tiers. Users, roles and policies are free, and your choices do not change speed. Only some analysis features cost money.',
    settings: [
      {
        setting: 'IAM Access Analyzer',
        options: [
          ['External access findings', 'Free', 'No effect on requests', 'Finds resources shared outside your account'],
          ['Unused and internal access findings', 'Monthly charge by what is analysed', 'No effect on requests', 'Finds permissions you can remove'],
        ],
      },
    ],
    docs: [{ label: 'IAM Access Analyzer pricing', url: `${P}/iam/access-analyzer/pricing/` }],
  },
  secret: {
    settings: [
      {
        setting: 'Where you keep the value',
        options: [
          ['Secrets Manager', 'Per secret per month, plus API calls', 'One network call per read', 'Up to 64 KB; can rotate by itself'],
          ['Parameter Store, standard', 'Free', 'One network call per read', 'Up to 4 KB; 10,000 parameters'],
          ['Parameter Store, advanced', 'Charged per parameter', 'One network call per read', 'Up to 8 KB; 100,000 parameters'],
        ],
      },
      {
        setting: 'Reading secrets',
        options: [
          ['On every request', 'More API calls to pay for', 'Adds a network call each time', 'Can reach the request limit'],
          ['Cached in the app', 'Far fewer API calls', 'No wait on most requests', 'Refresh the cache after a rotation'],
        ],
      },
    ],
    docs: [
      { label: 'AWS Secrets Manager pricing', url: `${P}/secrets-manager/pricing/` },
      { label: 'Parameter Store tiers', url: `${D}/systems-manager/latest/userguide/parameter-store-advanced-parameters.html` },
    ],
  },
  dns: {
    settings: [
      {
        setting: 'Record type',
        options: [
          ['Alias to an AWS resource', 'Queries are free for many AWS targets', 'One step less than a CNAME', 'Works for the bare domain'],
          ['CNAME', 'Billed per query', 'One more name to look up', 'Not allowed for the bare domain'],
        ],
      },
      {
        setting: 'Routing policy',
        options: [
          ['Simple', 'The lowest query price', 'One answer for everybody', 'No health check'],
          ['Latency or location', 'A higher query price', 'Users reach a nearer Region', 'You need a copy of the app in each Region'],
        ],
      },
    ],
    docs: [{ label: 'Amazon Route 53 pricing', url: 'https://aws.amazon.com/route53/pricing/' }, { label: 'Routing policies', url: 'https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html' }],
  },
  waf: {
    settings: [
      {
        setting: 'Rules',
        options: [
          ['Your own and basic managed rules', 'The base price per request', 'No difference you would notice', 'Known attacks, lists of addresses, rate limits'],
          ['Premium protection', 'An extra price per request', 'No difference you would notice', 'Targeted bots, stolen accounts and attacks on APIs'],
        ],
      },
      {
        setting: 'When a rule matches',
        options: [
          ['Count', 'The same as blocking', 'The request goes on', 'For testing a rule'],
          ['Block', 'Your app does no work', 'Answered with 403 at once', 'The normal setting after the test'],
        ],
      },
    ],
    docs: [{ label: 'AWS WAF pricing', url: 'https://aws.amazon.com/waf/pricing/' }, { label: 'Rule actions', url: 'https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-action.html' }],
  },
  scheduler: {
    settings: [
      {
        setting: 'Kind of schedule',
        options: [
          ['Once', 'One run', 'Within the minute you name', 'A date and a time'],
          ['Rate', 'Runs add up quickly at one a minute', 'Counted from the start date', '“Every 5 minutes”'],
          ['Cron', 'One run each time', 'Within the minute you name', '“Weekdays at 02:00”, with a time zone'],
        ],
      },
      {
        setting: 'Retries',
        options: [
          ['Up to 185 attempts', 'Repeated runs of the target are billed', 'Pauses between attempts grow', 'For at most 24 hours'],
        ],
      },
    ],
    docs: [{ label: 'Amazon EventBridge pricing', url: 'https://aws.amazon.com/eventbridge/pricing/' }, { label: 'Retry policy', url: 'https://docs.aws.amazon.com/scheduler/latest/APIReference/API_RetryPolicy.html' }],
  },
  spark: {
    settings: [
      {
        setting: 'Processor',
        options: [
          ['x86', 'The normal price', 'Runs every library', 'The default'],
          ['Arm (Graviton)', 'About a fifth less for each hour', 'Depends on the job', 'Your own compiled libraries must support Arm'],
        ],
      },
      {
        setting: 'Workers kept ready',
        options: [
          ['None', 'Nothing between jobs', 'A job waits for its workers', 'Good for nightly jobs'],
          ['Pre-initialised', 'Billed while they wait', 'Jobs answer within seconds', 'For people who wait at the screen'],
        ],
      },
    ],
    docs: [{ label: 'Amazon EMR pricing', url: 'https://aws.amazon.com/emr/pricing/' }, { label: 'Application capacity', url: 'https://docs.aws.amazon.com/emr/latest/EMR-Serverless-UserGuide/application-capacity.html' }],
  },
  bi: {
    settings: [
      {
        setting: 'Where the numbers come from',
        options: [
          ['SPICE', 'Storage in memory, and few queries at the source', 'Fast', 'As old as the last refresh'],
          ['Direct query', 'The source bills each query', 'As fast as the source', 'Always current'],
        ],
      },
    ],
    docs: [{ label: 'AWS Quick pricing', url: 'https://aws.amazon.com/quick/pricing/' }, { label: 'SPICE', url: 'https://docs.aws.amazon.com/quick/latest/userguide/spice.html' }],
  },
}
