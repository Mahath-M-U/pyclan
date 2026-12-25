import type { TierMap } from '../../explorer/tiers'

/**
 * Azure tiers and settings that change cost, speed or storage. Checked
 * against the linked Microsoft pages in December 2026. Prices are described
 * relative to each other, because amounts differ by region and change.
 */

const L = 'https://learn.microsoft.com/en-us/azure'

export const AZURE_TIERS: TierMap = {
  gemini: {
    settings: [
      {
        setting: 'Deployment type',
        options: [
          ['Global Standard', 'Lowest price per token', 'Interactive; speed can vary', 'Can be processed in any Azure region'],
          ['Data Zone or regional Standard', 'Higher than Global Standard', 'Interactive; speed can vary', 'Processing stays in the zone or geography'],
          ['Provisioned', 'For reserved throughput, used or not', 'Steadier response times', 'Guaranteed throughput'],
          ['Batch', '50% less', 'Not interactive; 24-hour target', 'Global or data zone; separate quota'],
        ],
      },
      {
        setting: 'Priority processing',
        options: [['On', 'Higher price per token', 'Low, consistent delay', 'Supported models on Global or US Data Zone Standard']],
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
        options: [['A repeated prompt start', 'Cached input tokens cost less; newer models can charge for writing', 'Shorter wait on long prompts', 'Needs at least 1,024 identical tokens at the start']],
      },
    ],
    docs: [
      { label: 'Foundry deployment types', url: `${L}/ai-foundry/foundry-models/concepts/deployment-types` },
      { label: 'Priority processing', url: `${L}/ai-foundry/openai/concepts/priority-processing` },
      { label: 'Prompt caching', url: `${L}/ai-foundry/openai/how-to/prompt-caching` },
    ],
  },
  embeddings: {
    settings: [
      {
        setting: 'Model',
        options: [
          ['text-embedding-3-small', 'Lower price per token', 'Smaller vectors, so faster search', '1,536 numbers per vector'],
          ['text-embedding-3-large', 'Higher price per token', 'Larger vectors, so slower search', '3,072 numbers per vector; the most accurate of the two'],
        ],
      },
      {
        setting: 'Vector size',
        options: [
          ['Full size', 'Most vector storage', 'Slowest to search', 'Keeps the most detail'],
          ['Reduced (dimensions setting)', 'Less storage and memory in the search index', 'Faster to search', 'Small loss of accuracy; test it'],
        ],
      },
    ],
    docs: [{ label: 'Embedding models', url: `${L}/ai-foundry/foundry-models/concepts/models-sold-directly-by-azure` }],
  },
  vectorsearch: {
    settings: [
      {
        setting: 'Pricing model and tier',
        options: [
          ['Free', 'No charge', 'Shared, for trying it out', 'Very small; no availability zones'],
          ['Serverless', 'Per compute used and GB stored', 'Scales by itself', 'Cannot move to or from other tiers'],
          ['Basic', 'Lowest fixed price', 'Up to three replicas', 'Small production indexes'],
          ['Standard (S1, S2, S3)', 'Rises with each size', 'Faster with more replicas', 'More storage per partition; S3 HD suits many small indexes'],
          ['Storage Optimized (L1, L2)', 'Lower price per TB', 'Slower queries', 'Large indexes that rarely change'],
        ],
      },
      {
        setting: 'Replicas and partitions',
        options: [
          ['More replicas', 'Price is replicas × partitions', 'More queries at once', 'Adds availability, not storage'],
          ['More partitions', 'Price is replicas × partitions', 'Faster indexing', 'Adds storage'],
        ],
      },
      {
        setting: 'Vector compression',
        options: [['Scalar or binary quantization', 'Less memory and disk, so a smaller tier may do', 'No slower to query', 'Some accuracy lost; rescoring brings most of it back']],
      },
    ],
    docs: [
      { label: 'Choose a pricing model and tier', url: `${L}/search/search-sku-tier` },
      { label: 'Plan search capacity', url: `${L}/search/search-capacity-planning` },
      { label: 'Vector compression', url: `${L}/search/vector-search-how-to-configure-compression-storage` },
    ],
  },
  agent: {
    settings: [
      {
        setting: 'Sandbox size (hosted agents)',
        options: [
          ['Small (0.25 vCPU, 0.5 GiB)', 'Lowest', 'Slow for heavy tools', 'Up to 3 GiB of saved files'],
          ['Medium (2 vCPU, 4 GiB)', 'Middle', 'Suits most agents', 'Up to 28 GiB of saved files'],
          ['Large (16 vCPU, 32 GiB)', 'Highest', 'For code or data work in the sandbox', 'Up to 100 GiB of saved files'],
        ],
      },
      {
        setting: 'Idle timeout (hosted agents)',
        options: [
          ['Short', 'Compute stops sooner', 'A returning user waits while it resumes', 'From 2 minutes; saved files are kept'],
          ['Long', 'Compute is billed while it waits', 'Returning users find it warm', '15 minutes by default, up to 4 hours'],
        ],
      },
      {
        setting: 'Model',
        options: [['Smaller model for simple steps', 'Lower cost per tool call', 'Each step finishes sooner', 'Keep a larger model for planning']],
      },
    ],
    docs: [{ label: 'Hosted agents', url: `${L}/ai-foundry/agents/concepts/hosted-agents` }],
  },
  docai: {
    settings: [
      {
        setting: 'Pricing tier',
        options: [
          ['Free (F0)', 'No charge', '1 request a second', 'First 2 pages of a file; 4 MB'],
          ['Standard (S0)', 'Per page', '15 requests a second by default; can be raised', '2,000 pages; 500 MB'],
        ],
      },
      {
        setting: 'Model',
        options: [
          ['Read', 'Lowest price per page', 'Quickest', 'Text only'],
          ['Layout or prebuilt', 'Higher price per page', 'More work per page', 'Tables, structure, invoice and receipt fields'],
          ['Custom', 'Highest price per page', 'More work per page', 'Fields you train it to find'],
        ],
      },
    ],
    docs: [
      { label: 'Document Intelligence limits', url: `${L}/ai-services/document-intelligence/service-limits` },
      { label: 'Document Intelligence pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/document-intelligence/' },
    ],
  },
  run: {
    settings: [
      {
        setting: 'Workload profile',
        options: [
          ['Consumption', 'For what running replicas use, plus requests', 'Can scale to zero, then waits for a cold start', 'Up to 4 vCPU and 8 GiB per replica'],
          ['Dedicated', 'Per profile instance, plus a management fee', 'Always-on compute of your own', 'Larger CPU, memory and GPU sizes'],
          ['Flexible (preview)', 'Like Consumption, plus the management fee', 'Single-tenant compute', 'Larger replicas; not in every region'],
        ],
      },
      {
        setting: 'Minimum replicas',
        options: [
          ['0', 'Nothing while idle', 'The next request waits for a cold start', 'The default'],
          ['1 or more', 'A lower idle rate while waiting', 'No cold start', 'GPU apps have no idle rate'],
        ],
      },
      {
        setting: 'vCPU per replica (also sets temporary disk)',
        options: [
          ['0.25 vCPU', 'Lowest', 'Light work', '1 GiB of temporary disk'],
          ['1 vCPU', 'Middle', 'Typical web app', '4 GiB of temporary disk'],
          ['Over 1 vCPU', 'Highest', 'Heavy work', '8 GiB of temporary disk; mount Azure Files to keep data'],
        ],
      },
    ],
    docs: [
      { label: 'Workload profiles', url: `${L}/container-apps/workload-profiles-overview` },
      { label: 'Container Apps billing', url: `${L}/container-apps/billing` },
      { label: 'Container Apps storage', url: `${L}/container-apps/storage-mounts` },
    ],
  },
  functions: {
    settings: [
      {
        setting: 'Hosting plan',
        options: [
          ['Flex Consumption', 'Per execution and GB-second; nothing while idle', 'Short cold starts', 'Recommended for new serverless apps'],
          ['Premium', 'For at least one instance all the time', 'No cold start on warm instances', 'More CPU and memory'],
          ['Dedicated (App Service)', 'Price of the App Service plan', 'No cold start with Always On', 'Good when the plan has spare room'],
        ],
      },
      {
        setting: 'Instance memory (Flex Consumption)',
        options: [
          ['512 MB', 'Lowest per second', 'About 0.25 of a CPU core', 'Light handlers'],
          ['2,048 MB', 'Middle', 'About 1 core', 'The usual choice'],
          ['4,096 MB', 'Highest per second', 'About 2 cores', 'Heavy or highly concurrent work'],
        ],
      },
      {
        setting: 'Always ready instances (Flex Consumption)',
        options: [
          ['0', 'Nothing while idle', 'Cold start after idle', 'The default'],
          ['1 or more', 'Baseline charge even when idle', 'No cold start for the first requests', 'Set for each group of functions'],
        ],
      },
    ],
    note: 'On every plan, an HTTP-triggered function must answer within 230 seconds.',
    docs: [
      { label: 'Functions hosting options', url: `${L}/azure-functions/functions-scale` },
      { label: 'Flex Consumption plan', url: `${L}/azure-functions/flex-consumption-plan` },
    ],
  },
  gke: {
    settings: [
      {
        setting: 'Cluster management tier',
        options: [
          ['Free', 'Nodes only', 'Fine for small clusters', 'No uptime guarantee; best under 10 nodes'],
          ['Standard', 'Hourly cluster fee plus nodes', 'Handles larger clusters', 'Up to 5,000 nodes; 99.95% uptime with zones'],
          ['Premium', 'Higher cluster fee plus nodes', 'Same as Standard', 'Adds two years of support for a Kubernetes version'],
        ],
      },
      {
        setting: 'Node disk',
        options: [
          ['Ephemeral OS disk', 'No separate disk charge', 'Faster disk, node scaling and upgrades', 'Lost with the node; needs a VM size that supports it'],
          ['Managed OS disk', 'Billed as a disk', 'Slower to add nodes', 'Kept apart from the VM'],
        ],
      },
      {
        setting: 'Node pricing',
        options: [
          ['Regular nodes', 'Full price', 'No difference', 'For system and critical pods'],
          ['Spot nodes', 'Large discount', 'No difference while running', 'Can be taken back with 30 seconds’ notice'],
        ],
      },
    ],
    docs: [
      { label: 'AKS pricing tiers', url: `${L}/aks/free-standard-pricing-tiers` },
      { label: 'AKS storage', url: `${L}/aks/concepts-storage` },
    ],
  },
  gce: {
    settings: [
      {
        setting: 'VM series',
        options: [
          ['Burstable (B)', 'Lowest price', 'Full speed only in bursts, using CPU credits', 'Small sites and test machines'],
          ['General purpose (D)', 'Middle', 'Steady', 'Balanced CPU and memory'],
          ['Compute optimised (F)', 'Good price for CPU work', 'More CPU for the memory', 'Batch jobs and app servers'],
          ['Memory optimised (E, M)', 'More per hour', 'Avoids disk reads', 'Most memory per vCPU'],
          ['Storage optimised (L)', 'More per hour', 'Fast local disks', 'Local disk data is temporary'],
        ],
      },
      {
        setting: 'Managed disk',
        options: [
          ['Standard HDD', 'Lowest', 'Slowest', 'Up to 500 MB/s; for backups. OS disks on it retire in September 2028'],
          ['Standard SSD', 'Low', 'Single-digit milliseconds, less consistent', 'Up to 6,000 IOPS'],
          ['Premium SSD', 'Higher', 'Single-digit milliseconds', 'Up to 20,000 IOPS; works as an OS disk'],
          ['Premium SSD v2', 'You set size, IOPS and throughput separately', 'Faster than Premium SSD', 'Up to 80,000 IOPS; data disks only'],
          ['Ultra Disk', 'Highest', 'Fastest', 'Up to 400,000 IOPS; data disks only'],
        ],
      },
      {
        setting: 'How you pay',
        options: [
          ['Pay as you go', 'Full price, no commitment', 'No difference', 'Stop at any time'],
          ['Reservation or savings plan', 'Lower price for a 1 or 3-year commitment', 'No difference', 'Billed even if unused'],
          ['Spot', 'Large discount', 'No difference while running', 'Can be taken back with 30 seconds’ notice'],
        ],
      },
    ],
    docs: [
      { label: 'Managed disk types', url: `${L}/virtual-machines/disks-types` },
      { label: 'Azure Spot VMs', url: `${L}/virtual-machines/spot-vms` },
    ],
  },
  storage: {
    settings: [
      {
        setting: 'Access tier',
        options: [
          ['Hot', 'Highest storage price, lowest access price', 'Milliseconds', 'No minimum time'],
          ['Cool', 'Lower storage price, higher access price', 'Milliseconds', '30-day minimum'],
          ['Cold', 'Lower still, with a higher access price', 'Milliseconds', '90-day minimum'],
          ['Archive', 'Lowest storage price, highest access price', 'Up to 15 hours to bring back', '180-day minimum; no zone redundancy'],
          ['Smart tier', 'Moves blobs by use; small monitoring fee', 'Milliseconds', 'No early deletion or retrieval fees'],
        ],
      },
      {
        setting: 'Account performance',
        options: [
          ['Standard', 'Lower storage price', 'Milliseconds', 'All access tiers'],
          ['Premium block blobs (SSD)', 'Higher storage price, lower price per operation', 'Lower, more consistent delay', 'Suits many small reads and writes'],
        ],
      },
      {
        setting: 'Redundancy',
        options: [
          ['LRS', 'Lowest', 'No difference', 'Copies in one location'],
          ['ZRS', 'Higher', 'No difference', 'Survives a zone failure; not for Archive'],
          ['GRS or GZRS', 'Highest', 'The second region is slightly behind', 'Survives a region failure; RA versions can be read there'],
        ],
      },
    ],
    docs: [
      { label: 'Premium block blob accounts', url: `${L}/storage/blobs/storage-blob-block-blob-premium` },
      { label: 'Smart tier', url: `${L}/storage/blobs/access-tiers-smart` },
    ],
  },
  files: {
    settings: [
      {
        setting: 'Media',
        options: [
          ['SSD (premium)', 'Higher price per GiB', 'Single-digit milliseconds; up to 102,400 operations and 10,340 MiB/s', '32 GiB to 256 TiB; SMB or NFS'],
          ['HDD (standard)', 'Lower price per GiB', 'Slower; up to 50,000 operations and 5,120 MiB/s', '32 GiB to 256 TiB; SMB, with NFS in preview'],
        ],
      },
      {
        setting: 'Billing model',
        options: [
          ['Provisioned v2', 'Storage, operations and throughput priced separately, used or not', 'You raise operations or throughput without adding storage', 'Recommended for new shares'],
          ['Provisioned v1', 'One price for the size you set', 'Operations and throughput grow with the size', 'SSD only'],
          ['Pay-as-you-go', 'Storage used plus every transaction', 'Same HDD hardware', 'HDD only; the bill is harder to predict'],
        ],
      },
      {
        setting: 'Pay-as-you-go access tier',
        options: [
          ['Transaction optimised', 'Highest storage price, lowest transaction price', 'No difference', 'For busy shares'],
          ['Hot', 'About half the transaction optimised storage price', 'No difference', 'For general file sharing'],
          ['Cool', 'Lowest storage price, highest transaction price', 'No difference', 'For shares that are rarely opened'],
        ],
      },
      {
        setting: 'Redundancy',
        options: [
          ['LRS', 'Lowest', 'Normal', 'Copies in one data centre'],
          ['ZRS', 'About 25% to 30% more than LRS', 'Writes wait for all zones', 'Three or more zones; no remount after a zone failure'],
          ['GRS or GZRS', 'Higher', 'Second region is updated in the background', 'HDD over SMB only; second copy is not readable before failover'],
        ],
      },
    ],
    docs: [
      { label: 'Understand Azure Files billing', url: `${L}/storage/files/understanding-billing` },
      { label: 'Azure Files scale targets', url: `${L}/storage/files/storage-files-scale-targets` },
      { label: 'Azure Files data redundancy', url: `${L}/storage/files/files-redundancy` },
    ],
  },
  sql: {
    settings: [
      {
        setting: 'Compute tier',
        options: [
          ['Burstable', 'Lowest', 'Drops to a low baseline when CPU credits run out', 'Development only; no high availability'],
          ['General Purpose', 'Middle', 'Steady', 'Most production databases'],
          ['Memory Optimized', 'Highest', 'Fastest when the working data fits in memory', 'More memory per vCore'],
        ],
      },
      {
        setting: 'Disk',
        options: [
          ['Premium SSD', 'By disk size', 'IOPS grow with the size; small disks can burst to 3,500', 'Up to 32 TiB and 20,000 IOPS'],
          ['Premium SSD v2', 'Usually less; you set the IOPS', 'Lower delay; first 3,000 IOPS are free', 'Up to 64 TiB and 80,000 IOPS'],
        ],
      },
      {
        setting: 'High availability',
        options: [
          ['Off', 'One server', 'Lowest write delay', 'Down while its zone is down'],
          ['On', 'About twice the compute and storage cost', 'Writes wait for the standby copy', 'Fails over in 60 to 120 seconds'],
        ],
      },
    ],
    docs: [
      { label: 'PostgreSQL compute tiers', url: `${L}/postgresql/flexible-server/concepts-compute` },
      { label: 'PostgreSQL storage', url: `${L}/postgresql/flexible-server/concepts-storage` },
    ],
  },
  firestore: {
    settings: [
      {
        setting: 'Capacity mode',
        options: [
          ['Serverless', 'Per request unit (RU) used', 'Fine for light or occasional traffic', 'One region only'],
          ['Manual throughput', 'Per hour for the RU/s you set', 'Requests above it are refused with “try later”', 'Best when used at least 66% of the time'],
          ['Autoscale throughput', '1.5 times the manual rate, for what it scales to', 'Follows the traffic', 'Never scales below 10% of the maximum'],
        ],
      },
      {
        setting: 'Consistency level',
        options: [
          ['Session, consistent prefix or eventual', 'Normal read cost', 'Fast reads', 'Session shows your own writes at once'],
          ['Bounded staleness', 'Twice the read cost', 'Reads check two copies', 'Behind by no more than a limit you set'],
          ['Strong', 'Twice the read cost', 'Slower writes with several regions', 'Always the latest write'],
        ],
      },
    ],
    docs: [
      { label: 'Provisioned or serverless', url: `${L}/cosmos-db/throughput-serverless` },
      { label: 'Manual or autoscale throughput', url: `${L}/cosmos-db/how-to-choose-offer` },
      { label: 'Consistency levels', url: `${L}/cosmos-db/consistency-levels` },
    ],
  },
  memorystore: {
    settings: [
      {
        setting: 'Performance tier',
        options: [
          ['Memory Optimized', 'Lower price per GB of memory', 'Lowest throughput of the in-memory tiers', '8 GB of memory per vCPU'],
          ['Balanced', 'Middle', 'Good for most apps', '4 GB of memory per vCPU'],
          ['Compute Optimized', 'Highest price per GB', 'Highest throughput', '2 GB of memory per vCPU'],
          ['Flash Optimized', 'Lowest price per GB', 'Slower when data is on disk', 'Memory plus disk, for very large caches'],
        ],
      },
      {
        setting: 'High availability',
        options: [
          ['Off', 'Lower cost', 'Similar', 'The cache can be lost if the node fails; development only'],
          ['On', 'Higher cost', 'Similar', 'At least two nodes; cannot be turned off later'],
        ],
      },
    ],
    docs: [{ label: 'Azure Managed Redis tiers', url: `${L}/redis/overview` }],
  },
  bigquery: {
    settings: [
      {
        setting: 'Capacity size (F SKU)',
        options: [
          ['Small (F2 to F32)', 'Lower price per second', 'Heavy queries may be slowed down', 'Report viewers need their own paid licence'],
          ['Large (F64 and up)', 'Price doubles with each size', 'More work at once', 'Viewers can use a free Fabric licence'],
        ],
      },
      {
        setting: 'How you pay',
        options: [
          ['Pay as you go', 'Per second, one-minute minimum', 'No difference', 'No commitment'],
          ['Reservation', 'Lower price for a one-year commitment', 'No difference', 'Billed even if unused'],
        ],
      },
      {
        setting: 'Bursting',
        options: [['Built in', 'Extra use counts against later capacity', 'Short, heavy queries finish sooner', 'Too much over time leads to throttling']],
      },
    ],
    docs: [
      { label: 'Fabric capacity and licences', url: 'https://learn.microsoft.com/en-us/fabric/enterprise/licenses' },
      { label: 'Burstable capacity', url: 'https://learn.microsoft.com/en-us/fabric/data-warehouse/burstable-capacity' },
      { label: 'Smoothing and throttling', url: 'https://learn.microsoft.com/en-us/fabric/data-warehouse/compute-capacity-smoothing-throttling' },
    ],
  },
  pubsub: {
    settings: [
      {
        setting: 'Tier',
        options: [
          ['Basic', 'Per operation', 'Up to 5 MB/s', 'Push delivery; reacts to Azure events such as blob uploads'],
          ['Standard (namespaces)', 'Throughput units per hour plus operations', 'Up to 40 MB/s in and 80 MB/s out', 'Adds pull delivery and MQTT; keeps events up to 7 days'],
        ],
      },
    ],
    docs: [{ label: 'Choose an Event Grid tier', url: `${L}/event-grid/choose-right-tier` }],
  },
  tasks: {
    settings: [
      {
        setting: 'Tier',
        options: [
          ['Basic', 'Per operation', 'Speed varies; shared', 'Queues only; 256 KB messages'],
          ['Standard', 'Base charge plus operations', 'Speed varies; shared', 'Queues and topics; 256 KB messages'],
          ['Premium', 'Fixed price per messaging unit', 'Fast and predictable; dedicated', 'Messages up to 100 MB; private networking'],
        ],
      },
      {
        setting: 'Messaging units (Premium)',
        options: [['1 to 16', 'Each unit adds to the price', 'More units, more throughput', 'Can be changed at any time']],
      },
    ],
    docs: [
      { label: 'Service Bus Premium', url: `${L}/service-bus-messaging/service-bus-premium-messaging` },
      { label: 'Service Bus quotas', url: `${L}/service-bus-messaging/service-bus-quotas` },
    ],
  },
  workflows: {
    settings: [
      {
        setting: 'Hosting plan',
        options: [
          ['Consumption', 'Per action run; nothing while idle', 'Shared, so speed can vary', 'One workflow per resource'],
          ['Standard', 'For the hosting plan, used or not', 'Your own compute', 'Many workflows per resource; private networking'],
        ],
      },
      {
        setting: 'Workflow type (Standard plan)',
        options: [
          ['Stateful', 'Storage charges for saved steps', 'Slower: saves each step', 'Survives restarts; keeps a run history'],
          ['Stateless', 'Little or no storage charge', 'Faster: keeps state in memory', 'Short runs only; no run history by default'],
        ],
      },
    ],
    docs: [{ label: 'Logic Apps pricing models', url: `${L}/logic-apps/logic-apps-pricing` }],
  },
  secret: {
    settings: [
      {
        setting: 'Vault tier',
        options: [
          ['Standard', 'Per 10,000 operations', 'Same speed', 'Keys are protected by software'],
          ['Premium', 'Same for secrets; hardware-protected keys cost more', 'Same speed', 'Adds keys kept in hardware (HSM)'],
        ],
      },
      {
        setting: 'Reading secrets',
        options: [
          ['On every request', 'More operations to pay for', 'Adds a network call each time', 'Can reach the vault’s request limit'],
          ['Cached in the app', 'Far fewer operations', 'No wait on most requests', 'Refresh the cache after a rotation'],
        ],
      },
    ],
    docs: [
      { label: 'Key Vault pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/key-vault/' },
      { label: 'Key Vault limits', url: `${L}/key-vault/general/service-limits` },
    ],
  },
  lb: {
    settings: [
      {
        setting: 'SKU',
        options: [
          ['Basic', 'Lowest', 'For light traffic', 'Fewer features'],
          ['Standard v2', 'Hourly fee plus capacity units', 'Scales by itself', 'Zone-redundant; no web application firewall'],
          ['WAF v2', 'Higher hourly fee and capacity units', 'Checks each request', 'Adds the web application firewall'],
        ],
      },
      {
        setting: 'Minimum instances',
        options: [
          ['0', 'Hourly fee only when quiet', 'New instances take about 3 to 5 minutes, so spikes can be slow', 'Still highly available'],
          ['Set for normal traffic', 'Pays for reserved capacity units', 'Ready for spikes', 'One instance is about 10 capacity units'],
        ],
      },
    ],
    docs: [
      { label: 'Application Gateway pricing', url: `${L}/application-gateway/understanding-pricing` },
      { label: 'Application Gateway autoscaling', url: `${L}/application-gateway/application-gateway-autoscaling-zone-redundant` },
    ],
  },
  cdn: {
    settings: [
      {
        setting: 'Tier',
        options: [
          ['Standard', 'Lower monthly base fee', 'Same edge network', 'Caching and custom firewall rules'],
          ['Premium', 'Much higher base fee', 'Same edge network', 'Adds managed firewall rules, bot protection and private origins'],
        ],
      },
      {
        setting: 'Caching',
        options: [
          ['Off', 'Every request also uses your origin', 'Every request goes to the origin', 'For personal or changing responses'],
          ['On', 'Less data from the origin', 'Repeated requests answered nearby', 'Set how long content stays fresh'],
        ],
      },
    ],
    docs: [
      { label: 'Front Door pricing by tier', url: `${L}/frontdoor/understanding-pricing` },
      { label: 'Front Door tier comparison', url: `${L}/frontdoor/standard-premium/tier-comparison` },
    ],
  },
  apigw: {
    settings: [
      {
        setting: 'Tier',
        options: [
          ['Consumption', 'Per call; nothing while idle', 'Can have a cold start', 'No built-in cache'],
          ['Developer', 'Low fixed price', 'Not for production', '10 MB cache; no uptime guarantee'],
          ['Basic v2', 'Fixed price per unit', 'Up to 10 units', '250 MB cache'],
          ['Standard v2', 'Higher price per unit', 'Up to 10 units', '1 GB cache; can reach private backends'],
          ['Premium v2', 'Highest price per unit', 'Up to 30 units', '5 GB cache; full network isolation'],
        ],
      },
    ],
    docs: [
      { label: 'API Management tiers compared', url: `${L}/api-management/api-management-features` },
      { label: 'API Management v2 tiers', url: `${L}/api-management/v2-service-tiers-overview` },
    ],
  },
  iam: {
    note: 'Role assignments are free and your choices do not change speed. Some identity features need a paid Microsoft Entra ID licence.',
    settings: [
      {
        setting: 'Microsoft Entra ID licence',
        options: [
          ['Free', 'Included', 'No effect on requests', 'Users, groups and role assignments'],
          ['P1', 'Per user per month', 'No effect on requests', 'Adds Conditional Access'],
          ['P2', 'Higher price per user per month', 'No effect on requests', 'Adds temporary admin access and risk checks'],
        ],
      },
    ],
    docs: [{ label: 'Microsoft Entra licensing', url: 'https://learn.microsoft.com/en-us/entra/fundamentals/licensing' }],
  },
  dns: {
    settings: [
      {
        setting: 'Record type',
        options: [
          ['Alias to an Azure resource', 'No separate charge for the record', 'Follows the resource when its address changes', 'Works for the bare domain'],
          ['CNAME', 'No separate charge for the record', 'One more name to look up', 'Not allowed for the bare domain'],
        ],
      },
      {
        setting: 'Lifetime (TTL)',
        options: [
          ['60 seconds', 'More queries to pay for', 'A changed address reaches everybody quickly', 'Good before a move'],
          ['1 day', 'Few queries', 'Repeat visitors need no lookup', 'A mistake lasts a day'],
        ],
      },
    ],
    docs: [{ label: 'Azure DNS pricing', url: 'https://azure.microsoft.com/pricing/details/dns/' }, { label: 'Alias records', url: 'https://learn.microsoft.com/azure/dns/dns-alias' }],
  },
  waf: {
    settings: [
      {
        setting: 'Where it runs',
        options: [
          ['Front Door Standard', 'Included in the base fee', 'At the edge, near the user', 'Only your own rules'],
          ['Front Door Premium', 'A much higher base fee', 'At the edge, near the user', 'Adds managed rule sets and bot protection'],
          ['Application Gateway WAF v2', 'Per hour and per capacity unit', 'In one region', 'Managed rule sets and your own rules'],
        ],
      },
      {
        setting: 'Mode',
        options: [
          ['Detection', 'The same price', 'The request goes on', 'For testing the rules'],
          ['Prevention', 'Your app does no work', 'Answered with 403 at once', 'The normal setting after the test'],
        ],
      },
    ],
    docs: [{ label: 'Front Door pricing by tier', url: 'https://learn.microsoft.com/azure/frontdoor/understanding-pricing' }, { label: 'WAF on Front Door', url: 'https://learn.microsoft.com/azure/web-application-firewall/afds/afds-overview' }],
  },
  scheduler: {
    settings: [
      {
        setting: 'Size of the container',
        options: [
          ['Small', 'Fewer CPU and memory seconds', 'May take longer', 'From a quarter of a CPU and half a GiB'],
          ['Large', 'More for each second', 'Ends sooner when the work can use it', 'Worth it only if the job uses all of it'],
        ],
      },
      {
        setting: 'Copies side by side',
        options: [
          ['One', 'One container is billed', 'The work runs in order', 'The simplest choice'],
          ['Several', 'Each copy is billed', 'Ends sooner', 'The code must share out the work'],
        ],
      },
    ],
    docs: [{ label: 'Billing in Azure Container Apps', url: 'https://learn.microsoft.com/azure/container-apps/billing' }, { label: 'Jobs', url: 'https://learn.microsoft.com/azure/container-apps/jobs' }],
  },
  spark: {
    settings: [
      {
        setting: 'Pool',
        options: [
          ['Starter pool', 'Capacity units while a session runs', 'Usually ready in 5 to 10 seconds', 'Medium machines, chosen by Microsoft'],
          ['Custom pool', 'Capacity units while a session runs', 'Takes longer to start', 'You choose the size and number of machines'],
        ],
      },
    ],
    docs: [{ label: 'Spark compute in Fabric', url: 'https://learn.microsoft.com/fabric/data-engineering/spark-compute' }],
  },
  bi: {
    settings: [
      {
        setting: 'Licence',
        options: [
          ['Free', 'Nothing', 'No difference', 'Reports for yourself only'],
          ['Pro', 'Per user a month', 'No difference', 'Sharing with other Pro users'],
          ['Capacity (F64 or larger)', 'A fixed price for the capacity', 'Your own computing power', 'Free users may read what is shared there'],
        ],
      },
      {
        setting: 'Model mode',
        options: [
          ['Import', 'Few queries at the source', 'Fastest', 'As old as the last refresh'],
          ['DirectQuery', 'The source answers each chart', 'As fast as the source', 'Always current'],
        ],
      },
    ],
    docs: [{ label: 'Power BI licences', url: 'https://learn.microsoft.com/power-bi/fundamentals/service-features-license-type' }, { label: 'Semantic model modes', url: 'https://learn.microsoft.com/power-bi/connect-data/service-dataset-modes-understand' }],
  },
}
