import type { RefTopic } from '../../explorer/reference'
import { DOCS } from './catalog'

const L = 'https://learn.microsoft.com/azure'

export const AZURE_REFERENCE: RefTopic[] = [
  {
    id: 'storage-classes', kind: 'storage', title: 'Blob Storage access tiers',
    lede: 'Online tiers provide immediate reads. Archive must be rehydrated first. Minimum durations below refer to standard general-purpose v2 accounts.',
    rows: ['Minimum duration', 'Read latency', 'Retrieval charge', 'Storage price', 'Supported redundancy'],
    options: [
      { name: 'Hot', icon: 'hot', what: 'Online storage for active data.', choose: 'Applications regularly read and modify blobs.', watch: 'Storage charges are higher than cooler tiers.', facts: ['None', 'Milliseconds', 'No per-GB retrieval fee', 'Highest of these four fixed tiers', 'All supported configurations'] },
      { name: 'Cool', icon: 'balanced', what: 'Online storage with lower capacity charges.', choose: 'Data is infrequently read but needs fast access.', watch: 'Retrieval and early deletion charges apply.', facts: ['30 days', 'Milliseconds', 'Yes', 'Lower than Hot', 'All supported configurations'] },
      { name: 'Cold', icon: 'cold', what: 'Online storage at a lower capacity rate for longer retention.', choose: 'Data is seldom needed but recovery must be immediate.', watch: 'Access costs more than Cool.', facts: ['90 days', 'Milliseconds', 'Yes', 'Lower than Cool', 'All supported configurations'] },
      { name: 'Archive', icon: 'archive', what: 'Offline storage for long-lived data.', choose: 'Compliance archives or backups tolerate hours of recovery.', watch: 'Rehydrate to an online tier before reading.', facts: ['180 days', 'Up to 15 hours at standard priority', 'Yes', 'Lowest', 'LRS, GRS, RA-GRS'] },
      { name: 'Smart tier', icon: 'managed', what: 'Automatically adjusts objects among Hot, Cool and Cold based on access.', choose: 'Access patterns vary or are hard to predict.', watch: 'Review management charges and account compatibility.', facts: ['Varies by policy', 'Online access', 'See Smart tier pricing', 'Adjusts with access behaviour', 'Check account support'] },
    ],
    docs: [DOCS.blobTiers, DOCS.blobRehydrate, DOCS.blobPricing],
  },
  {
    id: 'storage-redundancy', kind: 'storage', title: 'Storage account redundancy',
    lede: 'Choose which infrastructure failure your blobs must survive and whether you need read access in a secondary region.',
    rows: ['Primary replicas', 'Secondary region', 'Zone outage resilience in primary', 'Reads from secondary', 'Archive support'],
    options: [
      { name: 'LRS', icon: 'single', what: 'Locally redundant storage within one physical location.', choose: 'Data can be recreated or copied elsewhere.', watch: 'A location-wide failure can affect all copies.', facts: ['3 within one location', 'No', 'No', 'No', 'Yes'] },
      { name: 'ZRS', icon: 'replica', what: 'Zone-redundant storage distributes synchronous copies across zones.', choose: 'An app needs availability during a zone outage.', watch: 'A region-wide outage can still affect access.', facts: ['Across 3 or more zones', 'No', 'Yes', 'No', 'No'] },
      { name: 'GRS / RA-GRS', icon: 'global', what: 'LRS in the primary region with asynchronous geo-replication.', choose: 'A second region is needed for disaster recovery.', watch: 'Recent writes may be lost at failover because replication is asynchronous.', facts: ['3 within one location', 'Yes', 'No', 'RA-GRS only, before failover', 'Yes'] },
      { name: 'GZRS / RA-GZRS', icon: 'secure', what: 'ZRS in the primary region plus asynchronous geo-replication.', choose: 'Production data needs both zone and regional protection.', watch: 'Higher cost and possible replication lag during regional failover.', facts: ['Across 3 or more zones', 'Yes', 'Yes', 'RA-GZRS only, before failover', 'No'] },
    ],
    docs: [{ label: 'Azure Storage redundancy', url: `${L}/storage/common/storage-redundancy` }],
  },
  {
    id: 'container-apps-plans', kind: 'run', title: 'Container Apps workload profiles',
    lede: 'Choose the shared consumption profile or dedicated compute profiles in a workload profiles environment.',
    rows: ['Resource allocation', 'Scaling', 'Billing basis', 'Typical workload'],
    options: [
      { name: 'Consumption', icon: 'serverless', what: 'Serverless resources allocated as app replicas run.', choose: 'Web APIs and workers have changing demand.', watch: 'Scale-to-zero may introduce startup delay.', facts: ['Per replica CPU and memory', 'On demand; can scale to zero', 'Usage and requests', 'Variable traffic'] },
      { name: 'Dedicated', icon: 'dedicated', what: 'Compute capacity assigned to a workload profile.', choose: 'Steady workloads or applications need larger CPUs, memory or GPUs.', watch: 'Monitor unused allocated compute capacity.', facts: ['Dedicated profile instances', 'Profile and app scaling', 'Allocated compute and applicable management fee', 'Sustained or specialised compute'] },
    ],
    docs: [{ label: 'Container Apps plans', url: `${L}/container-apps/plans` }, { label: 'Workload profile billing', url: `${L}/container-apps/structure` }],
  },
  {
    id: 'functions-hosting', kind: 'functions', title: 'Azure Functions hosting plans',
    lede: 'Compare event-driven scaling, warm capacity and the operational costs of hosting functions.',
    rows: ['Scaling', 'Warm capacity', 'Cost basis', 'Typical workload'],
    options: [
      { name: 'Flex Consumption', icon: 'serverless', what: 'Event-driven serverless hosting with optional always-ready instances.', choose: 'Load varies and you want automatic scaling.', watch: 'Check runtime, region and network support.', facts: ['Per function/group', 'Optional always ready', 'Execution resource usage plus optional warm allocation', 'Bursty HTTP and event handlers'] },
      { name: 'Premium', icon: 'premium', what: 'Elastic hosting that keeps instances available for functions.', choose: 'Production functions need low startup latency and network integration.', watch: 'Minimum allocated compute incurs charges.', facts: ['Elastic plan', 'Always-ready instances', 'Allocated plan resources', 'Latency-sensitive, sustained workloads'] },
      { name: 'Dedicated', icon: 'steady', what: 'Host functions in an App Service plan.', choose: 'Existing App Service capacity can host predictable workloads.', watch: 'Plan capacity and Always On configuration.', facts: ['App Service scaling', 'Always On option', 'App Service compute', 'Steady usage or shared plans'] },
    ],
    docs: [{ label: 'Functions hosting and scaling', url: `${L}/azure-functions/functions-scale` }, DOCS.functionsFlex],
  },
  {
    id: 'aks-modes', kind: 'gke', title: 'AKS cluster modes',
    lede: 'Both run Kubernetes. Select how directly you want to configure and manage cluster infrastructure.',
    rows: ['Node management', 'Scaling', 'Security configuration', 'Customisation'],
    options: [
      { name: 'Automatic', icon: 'managed', what: 'A managed operating model with preconfigured production settings.', choose: 'The workload fits the supported defaults and you want less cluster maintenance.', watch: 'Some specialised cluster configurations require Standard.', facts: ['Automatic node provisioning', 'Preconfigured', 'Built-in guardrails', 'Within supported defaults'] },
      { name: 'Standard', icon: 'custom', what: 'Direct control over node pools and cluster configuration.', choose: 'You need custom networking, Windows nodes or control of upgrades.', watch: 'More cluster operation and configuration is your responsibility.', facts: ['Operator configures pools', 'Configure autoscaling', 'Operator chooses settings', 'Broader flexibility'] },
    ],
    docs: [{ label: 'AKS core concepts and modes', url: `${L}/aks/cluster-configuration` }],
  },
  {
    id: 'machine-families', kind: 'gce', title: 'Azure VM size families',
    lede: 'Pick a VM family based on resource requirements, then validate specific sizes and availability in your region.',
    rows: ['Example series families', 'Primary strength', 'Typical workload'],
    options: [
      { name: 'General purpose', icon: 'balanced', what: 'Balanced compute and memory for diverse applications.', choose: 'You run ordinary web apps, services or small databases.', watch: 'B-series CPU credits suit burstable usage.', facts: ['B, D', 'CPU and memory balance', 'Web servers and test environments'] },
      { name: 'Compute optimized', icon: 'compute', what: 'A higher compute-to-memory ratio.', choose: 'Application processing is CPU-bound.', watch: 'RAM-heavy apps can require a different family.', facts: ['F', 'CPU capacity', 'Batch workers and application servers'] },
      { name: 'Memory optimized', icon: 'memory', what: 'More RAM for memory-intensive applications.', choose: 'You need larger database caches or in-memory processing.', watch: 'Match RAM to actual workload size.', facts: ['E, M', 'Memory capacity', 'Large databases and SAP HANA'] },
      { name: 'Storage optimized', icon: 'storage', what: 'High local disk throughput and capacity.', choose: 'The application performs extensive disk I/O.', watch: 'Protect data separately when using temporary local disks.', facts: ['L', 'Disk I/O', 'Search and NoSQL storage'] },
      { name: 'GPU accelerated', icon: 'gpu', what: 'VM configurations with graphics accelerators.', choose: 'You need GPU compute for training, inference or visualisation.', watch: 'Model and driver compatibility depend on the GPU.', facts: ['NC, ND, NV', 'Hardware acceleration', 'AI and graphics'] },
      { name: 'High-performance computing', icon: 'network', what: 'Specialised VM families for tightly coupled compute.', choose: 'Parallel compute depends on low-latency interconnects.', watch: 'Use software capable of distributed execution.', facts: ['HB, HC, HX', 'Compute and network performance', 'Scientific simulation'] },
    ],
    docs: [{ label: 'Azure virtual machine size overview', url: `${L}/virtual-machines/sizes/overview` }],
  },
  {
    id: 'file-shares', kind: 'files', title: 'Azure shared file storage',
    lede: 'All of these give several machines one folder. They differ in protocol, speed and how you pay.',
    rows: ['Clients reach it over', 'Smallest size', 'Top throughput', 'Best workload'],
    options: [
      { name: 'Azure Files, HDD', icon: 'balanced', what: 'File shares on hard disks.', choose: 'People share documents, or apps read files now and then.', watch: 'Latency is higher than on SSD.', facts: ['SMB; NFS in preview', '32 GiB', '5,120 MiB/s', 'Department drives and backups'] },
      { name: 'Azure Files, SSD', icon: 'fast', what: 'File shares on solid-state disks.', choose: 'Apps and containers read and write all day.', watch: 'You pay for the provisioned size, used or not.', facts: ['SMB or NFS 4.1', '32 GiB', '10,340 MiB/s', 'Shared app data and databases on files'] },
      { name: 'Azure NetApp Files', icon: 'premium', what: 'NetApp storage, run as an Azure service.', choose: 'You need latency under a millisecond, or SMB and NFS on one volume.', watch: 'You reserve a capacity pool first.', facts: ['SMB, NFS or both', 'See its documentation', 'Depends on the service level', 'SAP HANA and high-performance computing'] },
    ],
    docs: [DOCS.filesPlanning, { label: 'Azure Files scale targets', url: `${L}/storage/files/storage-files-scale-targets` }, { label: 'What is Azure NetApp Files?', url: `${L}/azure-netapp-files/azure-netapp-files-introduction` }],
  },
  {
    id: 'postgres-tiers', kind: 'sql', title: 'PostgreSQL Flexible Server compute tiers',
    lede: 'Choose based on sustained CPU usage, memory requirements and performance predictability.',
    rows: ['CPU behaviour', 'Memory per vCore', 'High availability', 'Typical workload'],
    options: [
      { name: 'Burstable', icon: 'discount', what: 'Low-cost compute using CPU credits to handle short peaks.', choose: 'Development or lightly used databases.', watch: 'Sustained CPU demand can exhaust credits and reduce performance.', facts: ['Credit-based', 'Varies by size', 'Unavailable in this tier', 'Development and small tests'] },
      { name: 'General Purpose', icon: 'balanced', what: 'Balanced CPU and memory for production databases.', choose: 'Ordinary transactional services need reliable compute.', watch: 'Scale up if the working set is too large for memory.', facts: ['Continuous allocated compute', 'Typically 4 GiB', 'Supported configurations', 'Business applications'] },
      { name: 'Memory Optimized', icon: 'memory', what: 'More memory for each CPU core.', choose: 'Large working sets or memory-intensive queries need more cache.', watch: 'Extra RAM increases compute cost.', facts: ['Continuous allocated compute', 'Typically 6.75–9.5 GiB depending on SKU', 'Supported configurations', 'High-concurrency databases'] },
    ],
    docs: [{ label: 'PostgreSQL compute options', url: `${L}/postgresql/flexible-server/concepts-compute-storage` }, DOCS.postgresHa],
  },
  {
    id: 'cosmos-capacity', kind: 'firestore', title: 'Cosmos DB capacity options',
    lede: 'Request units measure database work. Decide how you want to allocate and pay for throughput.',
    rows: ['Billing', 'Scaling', 'Capacity configuration', 'Traffic pattern'],
    options: [
      { name: 'Serverless', icon: 'serverless', what: 'Bills the units actually consumed by operations.', choose: 'The account sees low or intermittent traffic.', watch: 'Single-region and serverless capacity limitations apply.', facts: ['Consumed RUs', 'Automatic within limits', 'No provisioned RU/s', 'Occasional requests'] },
      { name: 'Manual throughput', icon: 'steady', what: 'Allocate a fixed number of request units per second.', choose: 'Workload demand is stable and measurable.', watch: 'Unused capacity is still charged and demand above the limit can throttle.', facts: ['Configured RU/s', 'Manual adjustments', 'Fixed throughput', 'Steady traffic'] },
      { name: 'Autoscale throughput', icon: 'fast', what: 'Automatically scales provisioned throughput within a range.', choose: 'Production usage varies through the day.', watch: 'Billing uses the highest scaled capacity during each hour and a minimum floor.', facts: ['Scaled RU/s', 'Automatic within configured range', 'Maximum RU/s', 'Variable sustained traffic'] },
    ],
    docs: [{ label: 'Provisioned throughput and serverless', url: `${L}/cosmos-db/throughput-serverless` }, { label: 'Manual vs autoscale', url: `${L}/cosmos-db/how-to-choose-offer` }],
  },
  {
    id: 'service-bus-tiers', kind: 'tasks', title: 'Service Bus messaging tiers',
    lede: 'Choose the messaging capabilities and capacity isolation your application requires.',
    rows: ['Messaging entities', 'Advanced features', 'Compute isolation', 'Billing'],
    options: [
      { name: 'Basic', icon: 'single', what: 'Entry tier for straightforward queues.', choose: 'Independent workers need a simple durable queue.', watch: 'Topics, sessions and other advanced messaging features require higher tiers.', facts: ['Queues', 'Limited', 'Shared', 'Operations'] },
      { name: 'Standard', icon: 'balanced', what: 'Shared-capacity broker with enterprise messaging capabilities.', choose: 'Apps need publish/subscribe, ordered sessions or transactions.', watch: 'Latency may vary on shared infrastructure.', facts: ['Queues and topics', 'Sessions, transactions, duplicate detection', 'Shared', 'Base and operations'] },
      { name: 'Premium', icon: 'premium', what: 'Dedicated messaging capacity with additional connectivity features.', choose: 'Mission-critical workloads need consistent throughput and private connectivity.', watch: 'Allocated messaging units are billed even while idle.', facts: ['Queues and topics', 'Standard features plus advanced networking and larger messages', 'Dedicated messaging units', 'Messaging unit capacity'] },
    ],
    docs: [{ label: 'Service Bus tiers and features', url: `${L}/service-bus-messaging/service-bus-premium-messaging` }, { label: 'Service Bus pricing', url: `${L}/service-bus-messaging/service-bus-pricing-billing` }],
  },
  {
    id: 'logic-apps-plans', kind: 'workflows', title: 'Logic Apps hosting plans',
    lede: 'Choose between per-execution shared hosting and a single-tenant application with dedicated workflow resources.',
    rows: ['Hosting', 'Workflows per resource', 'Network access', 'Billing'],
    options: [
      { name: 'Consumption', icon: 'serverless', what: 'Multi-tenant workflow hosting with usage-based billing.', choose: 'A small or irregular integration runs independently.', watch: 'Each workflow has platform-defined limits and connector billing.', facts: ['Shared infrastructure', 'One', 'Through supported connectors and gateways', 'Triggers, actions and connectors'] },
      { name: 'Standard', icon: 'dedicated', what: 'Single-tenant hosting for multiple related workflows.', choose: 'Enterprise integrations need private network access, local development or consistent resources.', watch: 'Hosting charges continue even during idle periods.', facts: ['Single tenant', 'Multiple', 'VNet integration and private endpoints supported', 'Hosting plan plus applicable connectors/storage'] },
    ],
    docs: [{ label: 'Compare Standard and Consumption', url: `${L}/logic-apps/single-tenant-overview-compare` }],
  },
  {
    id: 'front-door-tiers', kind: 'cdn', title: 'Front Door tiers',
    lede: 'Both provide global web delivery and caching. Premium extends edge security and private origin connectivity.',
    rows: ['Edge cache and routing', 'WAF capabilities', 'Private Link origins', 'Cost'],
    options: [
      { name: 'Standard', icon: 'balanced', what: 'Global HTTP delivery with acceleration and caching.', choose: 'Public web origins need fast content delivery and custom filtering.', watch: 'Advanced WAF managed rules and Private Link need Premium.', facts: ['Yes', 'Custom rules', 'No', 'Standard base and usage rates'] },
      { name: 'Premium', icon: 'secure', what: 'Global delivery with expanded application security.', choose: 'Applications need managed WAF protections or private access to origins.', watch: 'The Premium tier has a higher base fee.', facts: ['Yes', 'Custom rules, managed rules and bot protection', 'Supported origin types', 'Premium base and usage rates'] },
    ],
    docs: [{ label: 'Front Door security and tier capabilities', url: `${L}/frontdoor/secure-front-door` }],
  },
  {
    id: 'role-types', kind: 'iam', title: 'Azure role definitions',
    lede: 'Use role definitions to describe permissions and role assignments to bind them to a principal at the appropriate scope.',
    rows: ['Maintained by', 'Permission customisation', 'Assignment scope', 'Typical choice'],
    options: [
      { name: 'Built-in roles', icon: 'managed', what: 'Microsoft-provided permissions for common resource operations.', choose: 'A service-specific role provides the required access.', watch: 'Broad roles such as Owner give extensive management privileges.', facts: ['Microsoft', 'Predefined', 'Supported Azure scopes', 'Most service access'] },
      { name: 'Custom roles', icon: 'custom', what: 'Role definitions that your organisation creates and maintains.', choose: 'Existing roles do not match least-privilege requirements.', watch: 'Validate actions and data actions and keep definitions current.', facts: ['Your organisation', 'Configurable', 'Defined assignable scopes', 'Specialised authorisation'] },
    ],
    docs: [DOCS.builtInRoles, { label: 'Custom roles', url: `${L}/role-based-access-control/custom-roles` }],
  },
  {
    id: 'model-options', kind: 'gemini', title: 'Foundry model deployment types',
    lede: 'Choose how model requests are billed and where inference can run. Available options depend on the model and region.',
    rows: ['Billing basis', 'Execution', 'Capacity', 'Processing geography'],
    options: [
      { name: 'Standard', icon: 'balanced', what: 'Usage-based real-time model deployment.', choose: 'Interactive apps have changing or uncertain demand.', watch: 'Rate limits and capacity can vary.', facts: ['Per token', 'Real time', 'Shared quota', 'Global, data zone or regional options'] },
      { name: 'Provisioned', icon: 'dedicated', what: 'Throughput capacity allocated to the deployment.', choose: 'Steady production traffic needs predictable capacity.', watch: 'Provisioned capacity is billed while unused.', facts: ['Provisioned throughput units', 'Real time', 'Allocated throughput', 'Global, data zone or regional options'] },
      { name: 'Batch', icon: 'batch', what: 'Processes large collections of prompts asynchronously.', choose: 'Offline document processing or evaluation can wait for results.', watch: 'Does not serve interactive requests.', facts: ['Discounted token pricing', 'Asynchronous', 'Separate batch quota', 'Global or data zone options'] },
    ],
    docs: [{ label: 'Foundry model deployment types', url: `${L}/ai-foundry/openai/how-to/deployment-types` }],
  },
]
