import type { TierMap } from '../../explorer/tiers'

/**
 * Google Cloud tiers and settings that change cost, speed or storage.
 * Checked against the linked Google pages in December 2026. Prices are
 * mostly relative, because amounts differ by region and change over time.
 */

const D = 'https://docs.cloud.google.com'
const P = 'https://cloud.google.com'

export const GCP_TIERS: TierMap = {
  gemini: {
    settings: [
      {
        setting: 'How requests are served',
        options: [
          ['Standard PayGo', 'Normal price per token', 'Interactive', 'Shared capacity'],
          ['Priority PayGo', 'Higher price per token', 'More consistent under load', 'No commitment'],
          ['Flex PayGo', '50% less', 'Slower; can take up to 30 minutes', 'More likely to be throttled'],
          ['Batch', '50% less', 'Not interactive; 24-hour target', 'For large offline jobs'],
          ['Provisioned Throughput', 'Fixed price for the term, used or not', 'Reserved throughput', '1 week to 1 year'],
        ],
      },
      {
        setting: 'Model size',
        options: [
          ['Flash', 'Lower price per token', 'Answers sooner', 'Good for most tasks'],
          ['Pro', 'Higher price per token', 'Answers more slowly', 'Better at complex reasoning'],
        ],
      },
      {
        setting: 'Thinking level',
        options: [
          ['Low', 'Fewer output tokens to pay for', 'Answers sooner', 'Simple tasks'],
          ['High', 'Thinking tokens are billed as output', 'Longer wait', 'Hard, multi-step problems'],
        ],
      },
      {
        setting: 'Context caching',
        options: [
          ['Implicit (on by default)', '75% to 95% off repeated input, by model', 'Shorter wait on long prompts', 'Savings are not guaranteed'],
          ['Explicit', 'Discount on cached input, plus storage by the hour', 'Shorter wait on long prompts', 'You choose what to keep and for how long'],
        ],
      },
    ],
    docs: [
      { label: 'Flex PayGo', url: `${D}/vertex-ai/generative-ai/docs/flex-paygo` },
      { label: 'Priority PayGo', url: `${D}/vertex-ai/generative-ai/docs/priority-paygo` },
      { label: 'Context caching', url: `${D}/vertex-ai/generative-ai/docs/context-cache/context-cache-overview` },
      { label: 'Thinking', url: `${D}/vertex-ai/generative-ai/docs/thinking` },
    ],
  },
  embeddings: {
    note: 'The vector size does not change the price per token. It changes what the vector store costs.',
    settings: [
      {
        setting: 'Vector size (gemini-embedding-001)',
        options: [
          ['3,072 numbers (default)', 'Most vector storage', 'Slowest to search', 'Keeps the most detail'],
          ['Smaller, such as 768', 'About a quarter of the vector storage', 'Faster to search', 'Google says little quality is lost; test it'],
        ],
      },
    ],
    docs: [{ label: 'Get text embeddings', url: `${D}/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings` }],
  },
  vectorsearch: {
    settings: [
      {
        setting: 'Shard size (fixed when you create the index)',
        options: [
          ['Small (2 GiB)', 'Runs on the smallest machines', 'More shards means more variable delay', 'Small indexes'],
          ['Medium (20 GiB)', 'Needs a 16-vCPU machine', 'Balanced', 'Most indexes'],
          ['Large (50 GiB)', 'Needs a high-memory machine', 'Fewer shards, so steadier delay', 'Very large indexes'],
        ],
      },
      {
        setting: 'Replicas',
        options: [
          ['1', 'Lowest', 'Fewer queries at once', 'Not covered by the uptime guarantee'],
          ['2 or more', 'Each replica adds node hours', 'More queries at once', 'Covered by the uptime guarantee; 2 is the default'],
        ],
      },
      {
        setting: 'Search method',
        options: [
          ['Approximate (tree-AH)', 'Less compute per query', 'Fast', 'Can miss a few close matches'],
          ['Brute force', 'More compute per query', 'Slow on large indexes', 'Exact; use it to measure accuracy'],
        ],
      },
    ],
    docs: [
      { label: 'Create and manage an index', url: `${D}/vertex-ai/docs/vector-search/create-manage-index` },
      { label: 'Deploy an index', url: `${D}/vertex-ai/docs/vector-search/deploy-index-public` },
    ],
  },
  agent: {
    settings: [
      {
        setting: 'Warm instances',
        options: [
          ['Few or none', 'Less idle compute to pay for', 'Some requests wait for a start', 'Fine for testing'],
          ['Enough for normal traffic', 'Billed while they wait', 'Steadier response times', 'For agents people talk to'],
        ],
      },
      {
        setting: 'CPU and memory per instance',
        options: [
          ['Smaller', 'Lower price per hour', 'Fine when the agent mostly waits on a model', 'Can run out of memory with large files'],
          ['Larger', 'Higher price per hour', 'More requests per instance', 'For tools that process data in the agent'],
        ],
      },
      {
        setting: 'Model',
        options: [['Flash for simple steps', 'Lower cost per tool call', 'Each step finishes sooner', 'Keep Pro for planning']],
      },
    ],
    docs: [],
  },
  docai: {
    settings: [
      {
        setting: 'Processor',
        options: [
          ['Enterprise Document OCR', 'Lowest price per page; less above 5 million pages', 'Quickest', 'Text only'],
          ['Layout Parser', 'Several times the OCR price', 'More work per page', 'Structure and chunks ready for RAG'],
          ['Form Parser or Custom Extractor', 'Highest price per page', 'More work per page', 'Fields and tables; custom versions also pay for hosting'],
        ],
      },
      {
        setting: 'How you call it',
        options: [
          ['Online', 'Same page price', 'Answer in the same call', '40 MB; about 15 pages on most processors'],
          ['Batch', 'Same page price', 'You collect the result later', '1 GB per file; 5,000 files per request'],
        ],
      },
    ],
    docs: [
      { label: 'Document AI pricing', url: `${P}/document-ai/pricing` },
      { label: 'Document AI limits', url: `${D}/document-ai/limits` },
    ],
  },
  run: {
    settings: [
      {
        setting: 'Billing',
        options: [
          ['Request-based (default)', 'Only while handling requests, plus a fee per request', 'CPU is limited between requests', 'Uneven traffic'],
          ['Instance-based', 'The whole life of each instance, at a lower rate and no request fee', 'CPU is always available', 'Steady traffic and background work'],
        ],
      },
      {
        setting: 'Minimum instances',
        options: [
          ['0', 'Nothing while idle', 'The next request can wait for a cold start', 'The default'],
          ['1 or more', 'A lower idle rate while waiting', 'Far fewer cold starts', 'Spikes above the minimum can still wait'],
        ],
      },
      {
        setting: 'Size and concurrency',
        options: [
          ['Small instance (512 MiB by default)', 'Lowest per second', 'Slower for heavy requests', 'Up to 1 GiB below 1 vCPU'],
          ['Large instance (up to 8 vCPU, 32 GiB)', 'Highest per second', 'More work per instance', 'Only helps if the code uses several CPUs'],
          ['More requests per instance', 'Fewer instances to pay for', 'Slows down if the CPU is full', 'Up to 1,000 at once'],
        ],
      },
      {
        setting: 'Execution environment',
        options: [
          ['First generation', 'Same price', 'Faster cold starts', 'Works below 512 MiB'],
          ['Second generation', 'Same price', 'Faster under steady load', 'Full Linux support; can mount network files'],
        ],
      },
      {
        setting: 'Where files go',
        options: [
          ['Built-in file system', 'Uses the memory you pay for', 'Very fast', 'Lost when the instance stops'],
          ['Ephemeral disk', 'Leaves memory free, so the instance can be smaller', 'Slower than memory', '10 GiB per instance by default; also lost at stop'],
        ],
      },
    ],
    docs: [
      { label: 'Cloud Run billing settings', url: `${D}/run/docs/configuring/billing-settings` },
      { label: 'Execution environments', url: `${D}/run/docs/about-execution-environments` },
      { label: 'Ephemeral disk', url: `${D}/run/docs/configuring/services/ephemeral-disk` },
      { label: 'Cloud Run pricing', url: `${P}/run/pricing` },
    ],
  },
  functions: {
    note: 'Functions run on Cloud Run, so they share its settings and prices.',
    settings: [
      {
        setting: 'Memory and CPU',
        options: [
          ['Small', 'Lowest per second', 'Slower for heavy work', 'Up to 512 MiB below 0.5 vCPU'],
          ['Large (up to 8 vCPU, 32 GiB)', 'Highest per second, but may finish sooner', 'Most CPU', 'Only helps if the code can use it'],
        ],
      },
      {
        setting: 'Minimum instances',
        options: [
          ['0', 'Nothing while idle', 'Cold start after idle', 'Good for background events'],
          ['1 or more', 'A lower idle rate while waiting', 'Far fewer cold starts', 'Good for functions people wait on'],
        ],
      },
      {
        setting: 'Startup CPU boost',
        options: [['On (default for new services)', 'Extra CPU is billed while starting', 'Shorter cold start', 'Lasts until 10 seconds after the start']],
      },
    ],
    docs: [
      { label: 'CPU limits and startup boost', url: `${D}/run/docs/configuring/services/cpu` },
      { label: 'Minimum instances', url: `${D}/run/docs/configuring/min-instances` },
    ],
  },
  gke: {
    settings: [
      {
        setting: 'Mode',
        options: [
          ['Autopilot', 'For what your Pods request', 'Adds nodes by itself', 'Google manages the nodes; regional only'],
          ['Standard', 'For whole nodes, full or not', 'You configure the scaling', 'You choose machines and disks'],
        ],
      },
      {
        setting: 'Cluster fee',
        options: [
          ['Supported version', '$0.10 per cluster per hour', 'No difference', 'The free tier covers one zonal or Autopilot cluster'],
          ['Extended support period', 'An extra hourly fee', 'No difference', 'Upgrade to avoid it'],
        ],
      },
      {
        setting: 'Location (Standard mode)',
        options: [
          ['Zonal', 'Same cluster fee; fewer nodes needed', 'Traffic stays in one zone', '99.5% control plane uptime'],
          ['Regional', 'Nodes in several zones, plus traffic between them', 'Slightly more delay between zones', '99.95% control plane uptime'],
        ],
      },
    ],
    docs: [{ label: 'GKE pricing', url: `${P}/kubernetes-engine/pricing` }],
  },
  gce: {
    settings: [
      {
        setting: 'Machine family',
        options: [
          ['General-purpose (E2, N4, C4)', 'E2 costs least', 'C4 is the fastest of the three', 'Web servers and most apps'],
          ['Compute-optimised (H4D, C2D)', 'More per hour', 'Best speed per core', 'Simulation and game servers'],
          ['Memory-optimised (X4, M4)', 'Highest of the three', 'Avoids disk reads', 'Very large databases in memory'],
        ],
      },
      {
        setting: 'Disk',
        options: [
          ['Standard Persistent Disk (HDD)', 'Lowest', 'Slowest', 'Large, sequential reads'],
          ['Balanced Persistent Disk (SSD)', 'Middle', 'Good for most apps', 'Not on the newest machine series'],
          ['SSD Persistent Disk', 'Higher', 'More IOPS per GiB', 'Databases on older machine series'],
          ['Hyperdisk Balanced', 'You set size, IOPS and throughput separately', 'Fast', 'Up to 160,000 IOPS and 2,400 MiB/s'],
          ['Hyperdisk Extreme', 'Highest', 'Fastest that keeps its data', 'Up to 350,000 IOPS; large machines only'],
          ['Local SSD', 'Added to the machine price', 'Lowest delay', 'Data can be lost when the VM stops'],
        ],
      },
      {
        setting: 'How you pay',
        options: [
          ['On-demand', 'Full price, no commitment', 'No difference', 'Stop at any time'],
          ['Committed use', 'Lower price for 1 or 3 years', 'No difference', 'Billed even if unused'],
          ['Spot', 'Up to 91% less for many machine types', 'No difference while running', 'Google can stop it at any time'],
        ],
      },
      {
        setting: 'Network tier',
        options: [
          ['Premium', 'Higher price for traffic out', 'Uses Google’s network most of the way', '99.99% uptime; global addresses'],
          ['Standard', 'Lower price for traffic out', 'Uses the public internet', '99.9% uptime; regional addresses'],
        ],
      },
    ],
    docs: [
      { label: 'Persistent Disk', url: `${D}/compute/docs/disks/persistent-disks` },
      { label: 'Hyperdisk', url: `${D}/compute/docs/disks/hyperdisks` },
      { label: 'Local SSD', url: `${D}/compute/docs/disks/local-ssd` },
      { label: 'Network Service Tiers', url: `${D}/network-tiers/docs/overview` },
    ],
  },
  storage: {
    note: 'Speed is the same for Standard, Nearline, Coldline and Archive: all four return data in milliseconds.',
    settings: [
      {
        setting: 'Storage class',
        options: [
          ['Standard', 'Highest storage price of the four; no retrieval fee', 'Milliseconds', 'No minimum time'],
          ['Nearline', 'About 0.5× the Standard storage price, plus a retrieval fee', 'Milliseconds', '30-day minimum'],
          ['Coldline', 'About 0.2×, plus a higher retrieval fee', 'Milliseconds', '90-day minimum'],
          ['Archive', 'About 0.06×, plus the highest retrieval fee', 'Milliseconds', '365-day minimum'],
          ['Rapid', 'Priced separately', 'The fastest class', 'One zone; needs a Rapid Bucket'],
        ],
      },
      {
        setting: 'Autoclass',
        options: [['On', 'Moves objects by use; a management fee, but no retrieval fees', 'Milliseconds', 'Objects under 128 KiB stay in Standard']],
      },
      {
        setting: 'Location',
        options: [
          ['Region', 'Lowest', 'Fastest for compute in that region', 'Survives a zone failure'],
          ['Multi-region', 'Middle', 'Closer to users across a continent', 'Survives a region failure'],
          ['Dual-region', 'Highest', 'Fast from both regions', 'You choose the two regions'],
        ],
      },
    ],
    docs: [{ label: 'Autoclass', url: `${D}/storage/docs/autoclass` }],
  },
  files: {
    settings: [
      {
        setting: 'Service tier',
        options: [
          ['Zonal', 'Lower than Regional', 'High; operations can be set separately', '100 GiB to 100 TiB in one zone; grows and shrinks'],
          ['Regional', 'About 1.8 times the Zonal price', 'High; operations can be set separately', '100 GiB to 100 TiB across zones; survives a zone outage'],
          ['Enterprise multishares', 'One instance shared by many small volumes', 'High', '1 TiB to 10 TiB; regional; for GKE'],
          ['Basic SSD (older)', 'Higher than Zonal', 'High', '2.5 TiB to 63.9 TiB in one zone; can only grow'],
          ['Basic HDD (older)', 'Lowest price per GiB', 'Slowest', '1 TiB to 63.9 TiB in one zone; can only grow'],
        ],
      },
      {
        setting: 'Custom performance',
        options: [
          ['Off', 'One price per GiB', 'Grows with the size of the instance', 'From 1,024 GiB'],
          ['On', 'Lower price per GiB, plus a fee for the instance and its operations', 'You set the operations per second', 'Needed below 1,024 GiB; at least 2,000 operations a second'],
        ],
      },
    ],
    docs: [
      { label: 'Filestore service tiers', url: `${D}/filestore/docs/service-tiers` },
      { label: 'Filestore performance', url: `${D}/filestore/docs/performance` },
      { label: 'Filestore pricing', url: `${P}/filestore/pricing` },
    ],
  },
  sql: {
    settings: [
      {
        setting: 'Edition',
        options: [
          ['Enterprise', 'Lower', 'Good for most apps', 'Up to 96 vCPU; 7 days of point-in-time recovery'],
          ['Enterprise Plus', 'Higher', 'Up to 4 times faster reads with its SSD data cache (PostgreSQL)', 'Larger machines; 35 days of recovery; maintenance under a second'],
        ],
      },
      {
        setting: 'Disk',
        options: [
          ['HDD', 'Lowest', 'Slow; for archives and batch jobs', 'Not on every machine series'],
          ['SSD', 'Higher', 'Low delay', 'The usual choice on older machine series'],
          ['Hyperdisk Balanced', 'You can set the IOPS and throughput', 'From 3,000 IOPS', 'Used by the N4 and C4 machine series'],
        ],
      },
      {
        setting: 'High availability',
        options: [
          ['Off (one zone)', 'One instance', 'Lowest write delay', 'Down while its zone is down'],
          ['On (two zones)', 'Twice the price', 'Writes wait for the second zone', 'Fails over in about a minute'],
        ],
      },
    ],
    docs: [
      { label: 'Cloud SQL editions', url: `${D}/sql/docs/postgres/editions-intro` },
      { label: 'Cloud SQL storage options', url: `${D}/sql/docs/postgres/choosing-ssd-hdd` },
      { label: 'Cloud SQL high availability', url: `${D}/sql/docs/postgres/high-availability` },
    ],
  },
  firestore: {
    settings: [
      {
        setting: 'Edition',
        options: [
          ['Standard', 'Per document read, written and deleted', 'Every field is indexed for you', 'Documents up to 1 MiB'],
          ['Enterprise', 'By the amount of data read and written', 'You choose the indexes; a query without one can be slow', 'Documents up to 16 MiB; works with MongoDB tools'],
        ],
      },
      {
        setting: 'Location',
        options: [
          ['Regional', 'Lower', 'Faster writes', '99.99% uptime'],
          ['Multi-region', 'Higher', 'Slower writes', '99.999% uptime; survives a region failure'],
        ],
      },
    ],
    docs: [
      { label: 'Firestore editions', url: `${D}/firestore/native/docs/editions-overview` },
      { label: 'Firestore locations', url: `${D}/firestore/native/docs/locations` },
    ],
  },
  memorystore: {
    settings: [
      {
        setting: 'Service tier',
        options: [
          ['Basic', 'Lowest price per GB', 'Fast', 'One copy; the cache can be lost. Up to 300 GB'],
          ['Standard', 'Higher price per GB', 'Fast', 'A second copy in another zone. Up to 300 GB'],
          ['Standard with read replicas', 'Each replica adds to the price', 'Each node adds up to 16 Gbps of reads', 'Replicas can be slightly behind'],
        ],
      },
      {
        setting: 'Capacity',
        options: [
          ['Close to what you use', 'You pay for the size you set, used or not', 'Entries are removed sooner when it fills', 'Leave some room free'],
          ['Larger', 'Higher price, though less per GB at large sizes', 'Larger sizes get more network speed', 'Can be resized later'],
        ],
      },
    ],
    docs: [{ label: 'Memorystore for Redis tiers', url: `${D}/memorystore/docs/redis/redis-tiers` }],
  },
  bigquery: {
    settings: [
      {
        setting: 'Compute pricing',
        options: [
          ['On-demand', 'Per TiB scanned; the first 1 TiB a month is free', 'Shared capacity', 'No commitment'],
          ['Standard edition', 'Per slot-hour', 'Scales up to 1,600 slots', 'No BigQuery ML'],
          ['Enterprise or Enterprise Plus', 'More per slot-hour; discounts for 1 or 3 years', 'Can keep a baseline ready', 'Plus adds managed disaster recovery'],
        ],
      },
      {
        setting: 'Storage billing',
        options: [
          ['Active', 'Full storage price', 'No difference', 'Tables changed in the last 90 days'],
          ['Long-term', 'About half, applied for you', 'No difference', 'Tables unchanged for 90 days'],
          ['Physical instead of logical', 'More per GiB, but counts compressed bytes', 'No difference', 'Saves money when data compresses well; also bills time travel'],
        ],
      },
      {
        setting: 'Table design',
        options: [['Partitioned and clustered', 'Queries scan less data', 'Faster', 'Filter on the partition column']],
      },
      {
        setting: 'BI Engine',
        options: [['Reserved memory', 'By the GiB reserved', 'Faster dashboards', 'Only speeds up supported queries']],
      },
    ],
    docs: [
      { label: 'BigQuery editions', url: `${D}/bigquery/docs/editions-intro` },
      { label: 'BigQuery pricing', url: `${P}/bigquery/pricing` },
      { label: 'BI Engine', url: `${D}/bigquery/docs/bi-engine-intro` },
    ],
  },
  pubsub: {
    settings: [
      {
        setting: 'Subscription type',
        options: [
          ['Pull or push', 'Normal price per TiB; the first 10 GiB a month is free', 'Pull suits the highest volumes', 'You run the code that handles messages'],
          ['Export to BigQuery or Cloud Storage', '25% more per TiB', 'No code in between', 'Not covered by the free 10 GiB'],
        ],
      },
      {
        setting: 'Delivery options',
        options: [
          ['Default', 'Normal price', 'Lowest delay', 'Messages can repeat or arrive out of order'],
          ['Ordering keys', 'Normal price', 'More delay', '1 MB/s for each key'],
          ['Exactly-once delivery', 'Normal price', 'More delay', 'Pull only; subscribers in one region'],
        ],
      },
      {
        setting: 'Keeping messages',
        options: [['Longer retention', 'Storage charge', 'No difference', 'Lets you replay old messages']],
      },
    ],
    docs: [
      { label: 'Pub/Sub pricing', url: `${P}/pubsub/pricing` },
      { label: 'Message ordering', url: `${D}/pubsub/docs/ordering` },
      { label: 'Exactly-once delivery', url: `${D}/pubsub/docs/exactly-once-delivery` },
    ],
  },
  tasks: {
    note: 'Cloud Tasks has one price and no tiers. Task size and queue settings change the cost and the pace.',
    settings: [
      {
        setting: 'Task size',
        options: [
          ['Up to 32 KB', 'One operation per call', 'Quick', 'Send an ID, and let the handler load the rest'],
          ['Up to 1 MiB', 'One operation for every 32 KB', 'Slower to send', 'Put larger data in Cloud Storage'],
        ],
      },
      {
        setting: 'Dispatch rate',
        options: [
          ['Low', 'Handlers need fewer instances', 'Tasks wait longer in the queue', 'Protects a slow backend'],
          ['High', 'Handlers scale up and cost more', 'Tasks finish sooner', 'Up to 500 a second per queue'],
        ],
      },
      {
        setting: 'Retries',
        options: [['More attempts', 'Every attempt is billed', 'Failing tasks take longer to give up', 'Set a limit, and wait longer each time']],
      },
    ],
    docs: [
      { label: 'Cloud Tasks pricing', url: `${P}/tasks/pricing` },
      { label: 'Cloud Tasks quotas', url: `${D}/tasks/docs/quotas` },
    ],
  },
  workflows: {
    note: 'Workflows has no tiers. The kind and number of steps set the price.',
    settings: [
      {
        setting: 'Step type',
        options: [
          ['Internal', 'Lower price; 5,000 a month are free', 'Quick', 'Calls to Google Cloud services'],
          ['External', 'Higher price; 2,000 a month are free', 'Depends on the other service', 'Other web addresses, custom domains and callbacks'],
        ],
      },
      {
        setting: 'Data passed between steps',
        options: [['Small values or links to files', 'No extra charge', 'Quick', '512 KB for all variables; 2 MB per response']],
      },
    ],
    docs: [
      { label: 'Workflows pricing', url: `${P}/workflows/pricing` },
      { label: 'Workflows quotas', url: `${D}/workflows/quotas` },
    ],
  },
  secret: {
    settings: [
      {
        setting: 'Replication',
        options: [
          ['Automatic', 'Billed as one location', 'No difference for most apps', 'Google chooses where copies are kept'],
          ['User-managed', 'Billed for each location', 'Copies can sit near your app', 'For rules about where data is stored; cannot be changed later'],
        ],
      },
      {
        setting: 'Versions',
        options: [
          ['Old versions kept', 'Billed each month, even when disabled', 'No difference', 'Easy to go back'],
          ['Old versions destroyed', 'Free once destroyed', 'No difference', 'Cannot be recovered'],
        ],
      },
      {
        setting: 'Reading secrets',
        options: [
          ['On every request', 'More access operations to pay for', 'Adds a network call each time', 'Values up to 64 KiB'],
          ['Cached in the app', 'Far fewer operations', 'No wait on most requests', 'Refresh the cache after a rotation'],
        ],
      },
    ],
    docs: [
      { label: 'Secret Manager pricing', url: `${P}/secret-manager/pricing` },
      { label: 'Choose a replication policy', url: `${D}/secret-manager/docs/choosing-replication` },
    ],
  },
  lb: {
    settings: [
      {
        setting: 'Reach',
        options: [
          ['Global', 'Uses Premium network prices', 'Enters Google’s network near each user', 'One address; backends in many regions'],
          ['Regional', 'Can use the cheaper Standard network', 'Best when users are near the region', 'Backends in one region'],
        ],
      },
      {
        setting: 'Type',
        options: [
          ['Application', 'Per rule and per GiB processed', 'Reads each HTTP request', 'HTTP and HTTPS'],
          ['Proxy Network', 'Per rule and per GiB processed', 'Ends the connection, then opens a new one', 'TCP, with optional SSL'],
          ['Passthrough Network', 'Per rule and per GiB processed', 'Lowest delay: replies skip the load balancer', 'TCP, UDP and others; regional'],
        ],
      },
      {
        setting: 'Forwarding rules',
        options: [['More than five', 'The first five share one hourly price; each extra rule adds to it', 'No difference', 'Share a rule between services by path or host']],
      },
    ],
    docs: [
      { label: 'Load balancing overview', url: `${D}/load-balancing/docs/load-balancing-overview` },
      { label: 'Cloud Load Balancing pricing', url: `${P}/load-balancing/pricing` },
    ],
  },
  cdn: {
    settings: [
      {
        setting: 'Cache mode',
        options: [
          ['Cache static content (default)', 'Fewer trips to the backend', 'Images, scripts and styles answered nearby', 'Safe for most sites'],
          ['Use origin headers', 'Depends on your headers', 'Depends on your headers', 'Your app decides what is cached'],
          ['Force cache all', 'Fewest trips to the backend', 'Everything answered nearby', 'Never use it for personal responses'],
        ],
      },
      {
        setting: 'Hit or miss',
        options: [
          ['Hit', 'A lookup and the data sent', 'Fastest', 'Raise it with longer cache times'],
          ['Miss', 'Also cache fill and backend charges', 'Goes to the backend', 'Happens first in each location'],
        ],
      },
    ],
    docs: [
      { label: 'Cloud CDN pricing', url: `${P}/cdn/pricing` },
      { label: 'Cache modes', url: `${D}/cdn/docs/caching` },
    ],
  },
  apigw: {
    note: 'API Gateway has no tiers. The price per call falls with volume.',
    settings: [
      {
        setting: 'Calls per month',
        options: [
          ['Up to 2 million', 'Free', 'No difference', 'Per billing account'],
          ['Up to 1 billion', 'Per million calls', 'No difference', 'Data sent out is billed separately'],
          ['Above 1 billion', 'Half the price per million', 'No difference', 'Applies to the calls above 1 billion'],
        ],
      },
      {
        setting: 'Response type',
        options: [
          ['Whole response', 'Same price', 'The caller waits for all of it', 'Up to 32 MB'],
          ['Streamed', 'Same price', 'The first part arrives sooner', 'No 32 MB limit on the response'],
        ],
      },
    ],
    docs: [
      { label: 'API Gateway pricing', url: `${P}/api-gateway/pricing` },
      { label: 'API Gateway quotas', url: `${D}/api-gateway/docs/quotas` },
    ],
  },
  iam: {
    note: 'IAM has no tiers and no charge. Basic, predefined and custom roles all cost the same and work at the same speed, so choose by how much access they give.',
    settings: [],
    docs: [],
  },
  dns: {
    settings: [
      {
        setting: 'Lifetime (TTL)',
        options: [
          ['60 seconds', 'More queries to pay for', 'A changed address reaches everybody quickly', 'Good before a move'],
          ['1 day', 'Few queries', 'Repeat visitors need no lookup', 'A mistake lasts a day'],
        ],
      },
      {
        setting: 'Routing policy',
        options: [
          ['None', 'The normal query price', 'One answer for everybody', 'Enough for one address'],
          ['Weight, place or failover', 'A higher query price, and health checks cost extra', 'Visitors can get a nearer address', 'Changes arrive when the TTL is over'],
        ],
      },
    ],
    docs: [{ label: 'Cloud DNS pricing', url: 'https://cloud.google.com/dns/pricing' }, { label: 'DNS routing policies', url: 'https://docs.cloud.google.com/dns/docs/routing-policies-overview' }],
  },
  waf: {
    settings: [
      {
        setting: 'Plan',
        options: [
          ['Standard', 'Per policy, rule and request', 'No difference', 'Rules, rate limits and basic protection against floods'],
          ['Enterprise', 'A price per protected resource, with policies, rules and requests included', 'No difference', 'Adds full Adaptive Protection and threat intelligence'],
        ],
      },
      {
        setting: 'Policy type',
        options: [
          ['Backend policy', 'Per request that reaches it', 'Checks only what the cache did not answer', 'All rule types'],
          ['Edge policy', 'Per request', 'Refuses before the cache answers', 'Fewer kinds of conditions'],
        ],
      },
    ],
    docs: [{ label: 'Cloud Armor pricing', url: 'https://cloud.google.com/armor/pricing' }, { label: 'Security policy types', url: 'https://docs.cloud.google.com/armor/docs/security-policy-overview' }],
  },
  scheduler: {
    note: 'Cloud Scheduler has one price per job and no tiers. How often a job runs does not change its price.',
    settings: [
      {
        setting: 'Retries',
        options: [
          ['0 (default)', 'No extra calls', 'A failed run waits for the next time', 'Fine for jobs that run every few minutes'],
          ['1 to 5', 'The target runs again and is billed again', 'Repeated after a pause that grows', 'Set it for daily jobs'],
        ],
      },
    ],
    docs: [{ label: 'Cloud Scheduler pricing', url: 'https://cloud.google.com/scheduler/pricing' }, { label: 'Retry jobs', url: 'https://docs.cloud.google.com/scheduler/docs/configuring/retry-jobs' }],
  },
  spark: {
    settings: [
      {
        setting: 'How it runs',
        options: [
          ['Serverless, standard', 'Per second while the job runs', 'Starts without a cluster', 'The usual choice for batch jobs'],
          ['Serverless, premium', 'A higher price per compute unit', 'Faster engine and disks', 'Notebooks are always billed at this tier'],
          ['Cluster', 'Machines plus a fee, for as long as they exist', 'A waiting cluster starts jobs at once', 'Delete it after the job, or set a time when it stops'],
        ],
      },
    ],
    docs: [{ label: 'Serverless pricing', url: 'https://cloud.google.com/dataproc-serverless/pricing' }, { label: 'Documentation', url: 'https://docs.cloud.google.com/managed-spark/docs' }],
  },
  bi: {
    settings: [
      {
        setting: 'Edition',
        options: [
          ['Data Studio', 'No cost', 'No difference', 'Reports belong to a person'],
          ['Data Studio Pro', 'Paid', 'No difference', 'Adds team workspaces and support'],
        ],
      },
      {
        setting: 'Where answers come from',
        options: [
          ['Live query', 'The source bills each query', 'As fast as the source', 'Always current'],
          ['Reused answer or extract', 'Few queries', 'Fast', 'As old as the last refresh'],
        ],
      },
    ],
    docs: [{ label: 'About Data Studio', url: 'https://cloud.google.com/looker-studio' }, { label: 'Data freshness', url: 'https://docs.cloud.google.com/data-studio/manage-data-freshness' }],
  },
}
