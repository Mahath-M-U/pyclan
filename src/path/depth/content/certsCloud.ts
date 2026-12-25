import type { Depth } from '../types'
import { c, d, f, i, q, t } from './cloudKit'

const IAM_QUOTAS = 'https://docs.cloud.google.com/iam/quotas'
const SPOT = 'https://docs.cloud.google.com/compute/docs/instances/spot'
const FOLDERS = 'https://docs.cloud.google.com/resource-manager/docs/creating-managing-folders'
const VPN = 'https://docs.cloud.google.com/network-connectivity/docs/vpn/concepts/topologies'

const GCP: Record<string, Partial<Depth>> = {
  'gcp-cert/hierarchy': {
    numbers: [
      d('Folder depth', 'Up to 10 levels', FOLDERS),
      d('Direct child folders of one folder', '300', FOLDERS),
    ],
    failures: [
      f('A project under the new folder keeps its old, wide access.', 'Grants made on the project itself travel with it. Moving it under a stricter folder removes nothing.', 'List the project policy after a move and remove what the folder should decide.'),
      f('A new organization policy blocks nothing that already exists.', 'Most constraints are checked when something is created or changed, so older resources stay as they are.', 'Search with Cloud Asset Inventory for resources that break the rule and fix them one by one.'),
    ],
    tradeoffs: [
      c('Folders by environment', 'Production rules are set once and cover every team.', 'A team\'s projects are split over several branches.'),
      c('Folders by department', 'Each department can be given its own administrators.', 'The same environment rule has to be repeated in each branch.'),
    ],
    notFor: ['Do not use one project for development and production. Quotas, IAM and mistakes are then shared.'],
    security: ['Keep very few people with Organization Administrator, and watch changes to the organization policy.'],
    cost: ['Folders and projects cost nothing. A billing account and labels decide who is charged for what inside them.'],
    traps: [
      t('A lower level can always override an organization policy.', 'Only someone with the Organization Policy Administrator role can set an override, and project owners do not have it by default.'),
      t('A deleted project can be recreated with the same ID at once.', 'A deleted project is kept for 30 days and its ID is never given to another project.'),
    ],
    senior: [
      q('How would you lay out the hierarchy for 40 teams with separate production and test?', 'Start from who needs different rules. Usually folders for environment under a folder per business unit, one project per application and environment, group grants at folder level, and guardrails as organization policies at the top. Create projects with a script or Terraform so that none is made by hand.'),
      q('What breaks when you move a project to another folder?', 'It inherits the new folder\'s allow, deny and organization policies and loses the old inherited ones. Access that came from the old folder disappears, and new constraints can block later deployments. Compare effective policy before the move.'),
    ],
  },
  'gcp-cert/billing': {
    numbers: [
      d('Default budget alert thresholds', '50%, 90% and 100% of the amount', 'https://docs.cloud.google.com/billing/docs/how-to/budgets'),
      d('Discount for Spot VMs', 'Up to 91% off on-demand for many machine types', SPOT),
    ],
    failures: [
      f('Spending passed the budget and nothing stopped.', 'A budget only sends alerts.', 'Act on the Pub/Sub notification, set quotas, and for a sandbox disable billing from a function after testing what that breaks.'),
      f('The export table cannot say which team spent the money.', 'Resources had no labels when the cost was recorded. Labels are not applied backwards.', 'Enforce labels in Terraform and reviews, and enable the export before you need the history.'),
    ],
    tradeoffs: [
      c('Resource based commitment', 'A deeper discount for a known shape in one region.', 'You pay even if you stop using those machines.'),
      c('Spend based commitment', 'Follows your use across machine families and projects.', 'The discount is usually smaller and the hourly amount is still owed.'),
    ],
    notFor: ['Do not commit for one or three years to a workload you are about to rewrite or move.'],
    security: ['Billing Account Administrator can move and unlink projects. Give teams Billing Account User or Viewer in its place.'],
    cost: ['The billing export is free to turn on. BigQuery storage and the queries you run on it are billed.'],
    traps: [
      t('Sustained use discounts apply to every Compute Engine machine.', 'They apply to some machine series only. Check the series before counting on them.'),
      t('Spot VMs are fine for anything if you save often.', 'They can be taken at any time and may not be available at all, so work that must finish on time needs standard machines.'),
    ],
    senior: [
      q('The monthly bill doubled. How do you find the cause in an hour?', 'Query the billing export grouped by service, SKU and project for this month against last, then by label. Look at network egress, BigQuery bytes, logging and idle disks. Check the audit logs for new resources around the day the daily line turned up.'),
      q('How much should you commit?', 'Commit only the steady floor seen over several months, not the peak. Cover the rest with on-demand and Spot. Review utilisation and coverage reports each quarter and add commitments in small steps, so one wrong forecast is not locked in.'),
    ],
  },
  'gcp-cert/cli': {
    numbers: [
      d('Default access token lifetime for a service account', '1 hour, extendable to 12 by organization policy', 'https://docs.cloud.google.com/iam/docs/create-short-lived-credentials-direct'),
      i('Named configurations for one engineer', '3', 'One each for development, test and production.'),
    ],
    failures: [
      f('A command changed the wrong project.', 'The active configuration still pointed at another project.', 'Pass --project in scripts, and set CLOUDSDK_ACTIVE_CONFIG_NAME for each terminal.'),
      f('The script works by hand but fails in CI with a permission error.', 'On the laptop it used your own login. In CI it runs as another identity, or as none.', 'Give the pipeline its own identity and test with --impersonate-service-account before merging.'),
    ],
    tradeoffs: [
      c('gcloud commands in a script', 'Quick to write and easy to read.', 'Nothing records the wanted state, and a second run may fail or duplicate.'),
      c('Declarative tool such as Terraform', 'Reviewable plan and repeatable result.', 'State to protect and more to learn.'),
    ],
    notFor: ['Do not build long lived infrastructure from shell history. Use it for one time looks and fixes.'],
    security: ['gcloud keeps your credentials on disk in its configuration folder. Never copy it into an image or a repository.'],
    cost: ['The tools are free. A forgotten VM or cluster created from a test command is what appears on the bill.'],
    traps: [
      t('gcloud auth login is enough for code that uses the client libraries.', 'Libraries look for Application Default Credentials, which gcloud auth application-default login sets separately.'),
      t('gcloud config set project also points kubectl at that project.', 'kubectl follows its own kubeconfig context, which changes with get-credentials or kubectl config use-context.'),
    ],
    senior: [
      q('How do you let engineers run production commands without standing production rights?', 'No one holds write roles all the time. They request a time limited grant, or impersonate a narrow service account that they are allowed to use for an incident. Every call is then in the audit log with both identities.'),
      q('What makes a shell script safe to run twice?', 'Check for the resource before creating it, fail on the first error, take the project as an explicit argument, and print what will change before changing it. When that list grows long, move the job to a declarative tool.'),
    ],
  },
  'gcp-cert/terraform': {
    numbers: [
      i('State versions kept in the bucket', 'last 30', 'Set with object versioning and a lifecycle rule.'),
      i('Resources in one state file', 'a few hundred at most', 'Larger states make plans slow and mistakes wide.'),
    ],
    failures: [
      f('A plan wants to create things that already exist.', 'They were made by hand, or the state was lost, so Terraform does not know about them.', 'Import them into state, or restore the earlier version of the state object.'),
      f('Apply stops halfway.', 'A quota, a permission or an API that was not enabled stopped one resource. Terraform does not undo the others.', 'Fix the cause and apply again. Read the new plan before approving it.'),
    ],
    tradeoffs: [
      c('One state for everything', 'References between resources are simple.', 'Every change can touch everything and runs wait for one lock.'),
      c('State per layer and environment', 'Small plans and a small blast radius.', 'Outputs have to be passed between states.'),
    ],
    notFor: ['Do not manage one time data tasks or application releases with it when a deploy tool fits better.'],
    security: ['State can hold passwords in plain text. Limit who can read the bucket, and use remote state rather than files on laptops.'],
    cost: ['The state bucket costs very little. Mistakes such as a forgotten environment cost much more, so give test stacks an owner and an end date.'],
    traps: [
      t('A variable marked sensitive is not stored in state.', 'It is only hidden from output. The value is still written to state.'),
      t('Terraform notices every manual change and fixes it by itself.', 'It sees differences only when someone runs a plan, and only for what it manages.'),
    ],
    senior: [
      q('Someone changed production by hand during an incident. What now?', 'Run a plan to see the difference. Decide whether the manual change is right: if it is, write it into the code, review and apply, so the next run does not undo the fix. If not, apply the code. Then close the path that allowed hand edits, keeping a break glass role that is logged.'),
      q('How do you give Terraform in CI only what it needs?', 'Use Workload Identity Federation so no key exists, one service account per environment, apply rights only on the main branch, and a plan only identity for pull requests. Keep the account that manages IAM separate from the one that deploys applications.'),
    ],
  },
  'gcp-cert/vpc': {
    numbers: [
      d('Smallest subnet primary range', '/29', 'https://docs.cloud.google.com/vpc/docs/subnets'),
      d('TCP source ports per Cloud NAT address', '64,512, and as many for UDP', 'https://docs.cloud.google.com/nat/docs/ports-and-addresses'),
    ],
    failures: [
      f('Outbound connections from many VMs start to fail under load.', 'Cloud NAT ran out of ports for a VM, or for a busy destination.', 'Read the NAT error logs and metrics, raise the ports per VM, use dynamic port allocation or add addresses.'),
      f('Two networks cannot be peered.', 'Their subnet ranges overlap.', 'Plan address ranges for the whole company before building. Renumbering later is slow and risky.'),
    ],
    tradeoffs: [
      c('Shared VPC', 'One team owns subnets and firewalls for many projects.', 'Application teams wait for the network team.'),
      c('A VPC per project with peering', 'Teams move on their own.', 'No transitive routing, and address planning becomes harder.'),
    ],
    notFor: ['Do not rely on an auto mode network for production. Its ranges are fixed and collide easily.'],
    security: ['Filter by service account rather than network tags where you can: anyone who may edit a VM can change its tags.'],
    cost: ['Traffic between zones and to the internet is billed, and Cloud NAT charges for the gateway and the data through it.'],
    traps: [
      t('Because firewall rules are stateful, one rule covers both new directions.', 'Replies to an allowed connection pass, but a connection started from the other side needs its own rule.'),
      t('Private Google Access gives VMs general internet access.', 'It only reaches Google APIs and services. Other sites need Cloud NAT or an external address.'),
    ],
    senior: [
      q('A VM cannot reach a database on a private address. In what order do you check?', 'Name resolution, then the route to the range, then the egress rule on the VM and the ingress rule or authorized network on the other side, then peering limits, since peered routes are not passed on. Connectivity Tests shows the hop that drops it.'),
      q('How do you plan addresses for a company that will add regions and join an acquisition?', 'Reserve a large private block, give each region and environment its own slice, keep spare space, and write the plan down. For an acquired network that overlaps, reach single services through Private Service Connect, which does not need unique ranges.'),
    ],
  },
  'gcp-cert/hybrid': {
    numbers: [
      d('Availability of HA VPN with the required topology', '99.99%', VPN),
      d('Packet rate of one VPN tunnel', '250,000 packets per second, about 1 to 3 Gbps', 'https://docs.cloud.google.com/network-connectivity/docs/vpn/quotas'),
      d('Dedicated Interconnect circuit sizes', '10, 100 or 400 Gbps', 'https://docs.cloud.google.com/network-connectivity/docs/interconnect/concepts/dedicated-overview'),
    ],
    failures: [
      f('The link is up but some subnets cannot be reached.', 'Cloud Router is not advertising them, or the on-premises router rejects or prefers another route.', 'Compare advertised and learned routes on both sides. In a VPC with regional dynamic routing, other regions are not learned.'),
      f('The backup path fails at the moment it is needed.', 'It was never tested, or both links share a building, a router or a fibre.', 'Use separate edge availability domains and devices, and fail over on purpose at planned times.'),
    ],
    tradeoffs: [
      c('HA VPN', 'Ready in hours, encrypted, over the internet.', 'Limited throughput per tunnel and variable latency.'),
      c('Dedicated Interconnect', 'Private, high and steady bandwidth.', 'Takes weeks, needs presence at a facility and does not encrypt by itself.'),
    ],
    notFor: ['Do not buy an Interconnect for a few gigabytes a day. A VPN is enough.'],
    security: ['A private link is not an encrypted link. Encrypt in the application with TLS, or use MACsec or HA VPN over Interconnect.'],
    cost: ['Interconnect has port and attachment charges but lower egress prices. It pays off only above a steady volume.'],
    traps: [
      t('A single tunnel on an HA VPN gateway gets the 99.99% SLA.', 'It needs tunnels on both gateway interfaces in the documented topology.'),
      t('Partner Interconnect gives the same SLA with one connection.', 'High availability needs redundant attachments in different edge availability domains.'),
    ],
    senior: [
      q('How would you connect a data centre that moves 30 TB a day and cannot stop?', 'Two Dedicated Interconnect circuits in separate edge availability domains, in two metros if the SLA asks for it, BGP with Cloud Router, and HA VPN as a lower capacity fallback. Size so that one circuit can carry the critical traffic alone, and prove it with a drill.'),
      q('Overlapping addresses and a partner that must call one service: what do you use?', 'Private Service Connect publishes that one service as an endpoint in the partner network. Nothing else is exposed and ranges may overlap, which peering or VPN with full routing could not allow.'),
    ],
  },
  'gcp-cert/lb-choose': {
    numbers: [
      d('Default backend service timeout', '30 seconds', 'https://docs.cloud.google.com/load-balancing/docs/backend-service'),
      d('Source ranges for health checks and proxied traffic', '35.191.0.0/16 and 130.211.0.0/22', 'https://docs.cloud.google.com/load-balancing/docs/https'),
    ],
    failures: [
      f('All backends show unhealthy although the app runs.', 'A firewall rule does not allow the health check source ranges, or the check asks the wrong port or path.', 'Allow the ranges, and call the health path from a VM in the same network.'),
      f('Clients see resets on long requests.', 'The backend service timeout ended the request.', 'Raise the timeout for that backend service, or make the work asynchronous.'),
    ],
    tradeoffs: [
      c('Global external Application Load Balancer', 'One address worldwide, Cloud CDN and Cloud Armor.', 'TLS is ended on Google proxies and data may be handled outside one country.'),
      c('Regional load balancer', 'Traffic stays in the region, which some rules require.', 'One region is a single point of failure unless you add DNS routing.'),
    ],
    notFor: ['Do not use an Application Load Balancer for a protocol that is not HTTP, such as a game server over UDP.'],
    security: ['Behind a proxy load balancer, the app must read the client address from X-Forwarded-For and trust only the part the balancer added.'],
    cost: ['You pay per forwarding rule and per gigabyte processed. Many small load balancers cost more than one with a URL map.'],
    traps: [
      t('An internal load balancer can be reached from any region by default.', 'Regional internal load balancers need global access turned on for clients in other regions.'),
      t('Premium and Standard tier differ only in price.', 'Standard is regional and uses the public internet for longer, so a global load balancer needs Premium.'),
    ],
    senior: [
      q('The team wants blue and green releases without changing the public address. How?', 'Keep two backend services or two serverless backends and shift weights in the URL map. Start with a small share or a header match, watch error rate and latency, then move all. Rolling back is one change to the weights.'),
      q('How do you survive the loss of a region?', 'Put backends for one global backend service in two or more regions, with capacity set so the survivors can take the load, and keep data replicated. The load balancer handles traffic; the database failover is the part that decides the real recovery time.'),
    ],
  },
  'gcp-cert/iam-sa': {
    numbers: [
      d('Keys for one service account', '10', IAM_QUOTAS),
      d('Time for a role change to apply', 'Typically 2 minutes, can be 7 or longer', 'https://docs.cloud.google.com/iam/docs/access-change-propagation'),
    ],
    failures: [
      f('A pipeline that worked yesterday gets permission denied on actAs.', 'It may deploy resources but lacks Service Account User on the runtime account.', 'Grant roles/iam.serviceAccountUser on that one account, not on the project.'),
      f('Nobody dares delete old service accounts.', 'No record says who uses them.', 'Read the last authentication insight and recommender data, disable first, wait, then delete.'),
    ],
    tradeoffs: [
      c('Workload Identity Federation', 'No key to leak or rotate.', 'More setup, and the mapping conditions must be exact.'),
      c('Service account key', 'Works from any machine at once.', 'A long lived secret that someone has to protect, rotate and revoke.'),
    ],
    notFor: ['Do not use a service account for people. People should sign in as themselves and impersonate when needed.'],
    security: ['In a federation provider, restrict the attribute condition to your own repository or account. A loose condition lets strangers get tokens.'],
    cost: ['Service accounts and IAM roles are free. The cost of a mistake is what an attacker can start, so set quotas and billing alerts.'],
    traps: [
      t('The default Compute Engine service account is a safe choice.', 'It may hold the Editor role on the project, depending on organization settings. Create a narrow account for each workload.'),
      t('Deleting a service account and creating one with the same name restores access.', 'The new account has a new unique ID and the old bindings do not apply to it.'),
    ],
    senior: [
      q('How do you remove basic roles from a project that has run for years?', 'Use IAM Recommender and audit logs to see what each principal really used, propose predefined roles, apply them next to the old role in test first, then remove Editor. Do it one principal at a time with a quick way back.'),
      q('Which permissions let one identity become another, and why care?', 'actAs, getAccessToken, signing tokens or blobs, creating keys, and setting IAM policy. Each gives a path to a stronger identity, so review them as closely as Owner.'),
    ],
  },
  'gcp-cert/secure': {
    numbers: [
      d('Retention of Admin Activity logs in _Required', '400 days', 'https://docs.cloud.google.com/logging/quotas'),
      d('Default wait before a key version is destroyed', '30 days', 'https://docs.cloud.google.com/kms/docs/destroy-restore'),
    ],
    failures: [
      f('Data becomes unreadable across several services at once.', 'A customer managed key was disabled or destroyed, or the service agent lost its role on it.', 'Enable or restore the key version in time, and restore the grant to the service agent.'),
      f('A nightly job fails after the perimeter went live.', 'It calls a protected service from outside, so VPC Service Controls refuses it.', 'Start in dry run mode, read the violation logs and add narrow ingress or egress rules.'),
    ],
    tradeoffs: [
      c('Customer managed keys', 'You control rotation, access and destruction.', 'A lost or blocked key means lost access to the data.'),
      c('Google managed encryption', 'Nothing to operate.', 'You cannot revoke access to the data by acting on a key.'),
    ],
    notFor: ['VPC Service Controls does not replace IAM. It limits where data can go, not who may read it inside.'],
    security: ['Separate the people who manage keys from the people who use the data, and alert on key destruction and on perimeter changes.'],
    cost: ['Keys are billed per active version and per operation. Data Access logs can cost more than the keys.'],
    traps: [
      t('Encryption at rest happens only if you turn it on.', 'Google encrypts stored data by default. CMEK changes who controls the key.'),
      t('Destroying a key version is immediate and safe to use as deletion.', 'It is scheduled first and can be restored during that time; after that the data cannot be recovered by anyone.'),
    ],
    senior: [
      q('A regulator asks who read a customer record last March. What must already be in place?', 'Data Access audit logs for that store, routed by an aggregated sink to a bucket with long retention in a separate project, with write once protection. Logs that were never written cannot be produced later, so this is decided on day one.'),
      q('Stolen credentials are used from an unknown network. Which layers stop data leaving?', 'IAM limits what the identity can read, the service perimeter refuses calls and copies from outside, access levels require known networks or devices, and alerts on unusual reads tell you. No single one is enough.'),
    ],
  },
  'gcp-cert/ops': {
    numbers: [
      d('Retention of most metric data', '6 weeks, 24 months for many Google service metrics', 'https://docs.cloud.google.com/monitoring/quotas'),
      d('Default retention of the _Default log bucket', '30 days', 'https://docs.cloud.google.com/logging/quotas'),
    ],
    failures: [
      f('The service was down and no alert fired.', 'The condition needed data that stopped arriving, or nobody had a notification channel.', 'Add an uptime check from outside and an absence condition, and test the channel.'),
      f('Alerts fire all night and are ignored.', 'They watch causes such as CPU instead of what users feel.', 'Alert on error rate and latency against an objective, and send the rest to a dashboard.'),
    ],
    tradeoffs: [
      c('Keep every log', 'Anything can be investigated later.', 'High ingestion and storage cost and more noise to search.'),
      c('Exclude noisy logs', 'Lower cost and faster search.', 'What was excluded cannot be brought back.'),
    ],
    notFor: ['Do not use logs as the only store of business records. Retention and filters can remove them.'],
    security: ['Route security logs to a project that application owners cannot change, so an attacker there cannot erase the trail.'],
    cost: ['Logs are billed by volume ingested after a free allotment. Debug logging left on in production is a common surprise.'],
    traps: [
      t('A sink moves old logs as well.', 'A sink routes entries from the moment it exists. Earlier entries are not sent.'),
      t('Compute Engine reports memory and disk use by itself.', 'Those need the Ops Agent inside the VM. Outside the guest only CPU, disk and network activity are visible.'),
    ],
    senior: [
      q('Latency rose but CPU and errors look normal. Where do you look?', 'Traces to find the slow span, then the dependency behind it: database locks or connections, a slow external API, queueing before the service, or cold starts. Compare with the last deploy and configuration change.'),
      q('How do you design logging for 200 projects?', 'An aggregated sink at the organization or folder sends audit and security logs to a central project with restricted access and long retention. Each team keeps its own application logs with short retention and exclusions. Query the central copy, do not give everyone access to it.'),
    ],
  },
  'gcp-cert/compute-ops': {
    numbers: [
      d('VMs in a managed instance group, default limit', '1,000 zonal, 2,000 regional', 'https://docs.cloud.google.com/compute/docs/instance-groups'),
      d('Default concurrent requests per Cloud Run instance', '80, up to 1,000', 'https://docs.cloud.google.com/run/quotas'),
    ],
    failures: [
      f('The group recreates VMs again and again.', 'The autohealing health check starts before the application is ready, or is too strict.', 'Set a longer initial delay and check a light path that does not depend on the database.'),
      f('Pods stay Pending after a traffic rise.', 'No node has room and the node pool is at its maximum, or a quota or zone has no capacity.', 'Read the scheduling events, raise the pool limit or quota and spread over zones.'),
    ],
    tradeoffs: [
      c('GKE Autopilot', 'No nodes to size, patch or scale.', 'Less control of the node, and you pay for requested resources.'),
      c('GKE Standard', 'Any machine type and node level setting.', 'You own node capacity, upgrades and unused space.'),
    ],
    notFor: ['Do not run a stateful single server in a managed instance group as if it were replaceable.'],
    security: ['Give each node pool and service its own service account, and keep Shielded VM and automatic upgrades on.'],
    cost: ['Idle capacity is the main waste: set minimums from real night traffic and review requests against use.'],
    traps: [
      t('Autoscaling and autohealing are the same health check.', 'Autoscaling follows a load signal. Autohealing uses its own health check to recreate bad VMs.'),
      t('Rolling back a Cloud Run release needs a new build.', 'Old revisions remain, so you move traffic back to one of them.'),
    ],
    senior: [
      q('How do you release safely when the change includes a database schema?', 'Make the schema change backward compatible first and apply it. Then release code to a small share of traffic, watch, and shift. Remove the old column only after no running revision needs it. A traffic rollback cannot undo a destructive migration.'),
      q('A service must absorb a tenfold spike in two minutes. What decides whether it does?', 'Start time of one copy, the maximum instances or node limit, quota, and what the database accepts. Keep warm capacity for the first minute, queue what can wait, and load test the whole chain.'),
    ],
  },
  'gcp-cert/data-choose': {
    numbers: [
      d('Minimum storage time of Nearline, Coldline and Archive', '30, 90 and 365 days', 'https://docs.cloud.google.com/storage/docs/storage-classes'),
      d('Uptime objective of multi-region Spanner', '99.999%', 'https://cloud.google.com/spanner/sla'),
    ],
    failures: [
      f('Bigtable or Spanner is fast in tests and slow in production.', 'Row keys or primary keys increase steadily, so all writes hit one server.', 'Design keys that spread writes, and check the key heat map.'),
      f('The bill for cold storage is higher than standard.', 'Objects were read often or deleted before their minimum time.', 'Match the class to real access, or let Autoclass move objects.'),
    ],
    tradeoffs: [
      c('Cloud SQL or AlloyDB', 'Standard MySQL or PostgreSQL behaviour and tools.', 'Writes scale by making one primary larger.'),
      c('Spanner', 'Horizontal writes with strong consistency across regions.', 'Higher entry price and a design that must avoid hot keys.'),
    ],
    notFor: ['Do not serve user clicks from BigQuery, or run monthly analysis on the database that takes orders.'],
    security: ['Turn on public access prevention for buckets and use private IP for databases.'],
    cost: ['Price has three parts: stored bytes, operations or compute, and network. A cheap store that is queried by full scans is not cheap.'],
    traps: [
      t('Firestore fits any NoSQL question.', 'Time series with very high write rates point to Bigtable. Firestore fits app documents with client sync.'),
      t('A read replica gives automatic failover in Cloud SQL.', 'Failover comes from the high availability standby. Promoting a read replica is a manual action.'),
    ],
    senior: [
      q('How do you choose a database in a design review?', 'Write down the reads and writes with their rates, the size in three years, the consistency needed, regions, latency target and the team\'s skills. Pick the simplest store that meets them. Name what would force a change later and what that migration would cost.'),
      q('Orders are in Cloud SQL and analysts slow it down. What do you change?', 'Move analysis away: replicate changes to BigQuery with Datastream, or give a read replica for light reports. Set query timeouts on the replica. Do not scale the primary to carry analytics.'),
    ],
  },
  'gcp-cert/reliability': {
    numbers: [
      i('Error budget at 99.9% over 30 days', 'about 43 minutes', 'Calculated: 0.1% of 30 days.'),
      d('Burn rate that pages within one hour', '14.4, which spends 2% of a 30 day budget', 'https://sre.google/workbook/alerting-on-slos/'),
    ],
    failures: [
      f('The recovery plan took days, not hours.', 'Nobody had restored from those backups or run the scripts in the second region.', 'Run timed restore and failover drills and fix what they find.'),
      f('The dashboard is green while users fail.', 'The indicator measures the server, not the user\'s request.', 'Measure success and latency at the load balancer or in the client.'),
    ],
    tradeoffs: [
      c('Warm standby', 'Recovery in minutes to hours at a moderate price.', 'The small copy must be kept current and able to grow fast.'),
      c('Hot, several regions', 'Very short recovery and little data loss.', 'Double cost and the problems of writing in two places.'),
    ],
    notFor: ['Do not chase 100% availability. The last part of a per cent costs more than users can notice.'],
    security: ['Backups need their own protection. Keep a copy that the production account cannot delete.'],
    cost: ['Each step from cold to warm to hot buys recovery time with standing resources. Price it against what an hour of outage costs.'],
    traps: [
      t('Multi-region storage protects against a bad delete.', 'The delete applies everywhere. Recovery needs versioning, soft delete or backups.'),
      t('RPO says how fast you must be back.', 'RPO is how much data you may lose. RTO is how long you may be down.'),
    ],
    senior: [
      q('The budget is gone with two weeks left in the window. What happens?', 'The policy agreed earlier applies: pause risky releases, put effort on reliability, allow only fixes. If that is never enforced, the objective is wrong or nobody owns it, and you settle that with the product owner.'),
      q('Your service depends on one with a lower objective. What can you promise?', 'No more than the chain allows: availability of hard dependencies multiplies. Either make the dependency soft with caches, queues and defaults, add redundancy, or promise less.'),
    ],
  },
  'gcp-cert/migrate': {
    numbers: [
      i('Time to copy 100 TB over 1 Gbps', 'about 9 days', 'Calculated at full line rate with no overhead.'),
      i('Servers in a first migration wave', '5 to 10', 'Low risk ones, to learn the process.'),
    ],
    failures: [
      f('The moved application is slow.', 'It now calls a database or service left behind, across the hybrid link.', 'Map dependencies first and move chatty parts together in one wave.'),
      f('The cutover has to be rolled back.', 'Nobody tested with real load, or replication was behind when writes stopped.', 'Rehearse with test clones, check replication lag, and keep the source able to take back over.'),
    ],
    tradeoffs: [
      c('Rehost', 'Fast, few changes, lower risk on the day.', 'Old problems and much of the cost move with it.'),
      c('Refactor', 'Uses managed services and can scale.', 'Takes long and mixes redesign risk with move risk.'),
    ],
    notFor: ['Do not migrate what should be retired. Check real use before planning a move.'],
    security: ['Encrypt the data in transit and give the migration tool a temporary identity that is removed afterwards.'],
    cost: ['For a while you pay for both sides. Plan the end date of the old environment, or the overlap becomes permanent.'],
    traps: [
      t('Database Migration Service always means downtime of hours.', 'With continuous replication the pause is limited to the final switch.'),
      t('Transfer Appliance is for any large copy.', 'It fits when the network would take too long. With enough bandwidth, Storage Transfer Service is simpler.'),
    ],
    senior: [
      q('How do you order 300 servers into waves?', 'Group by application and dependencies, then rank by business risk and effort. Start small and unimportant, move shared services early enough for those that need them, and give each wave a test, a cutover plan, an owner and a way back.'),
      q('What must be true before you switch off the old data centre?', 'No traffic or logins to it for a full business cycle, including month end, data verified, backups and their retention moved, licences and DNS settled, and the owners signed off.'),
    ],
  },
  'gcp-cert/ace-case': {
    numbers: [
      i('Time per scenario question in the exam', 'about 2 minutes', 'Read the requirement words first.'),
      d('Principals allowed in one allow policy', '1,500', IAM_QUOTAS),
    ],
    failures: [
      f('The new project cannot create anything.', 'No billing account is linked or the API is not enabled.', 'Check billing, then enable the service, then check the role.'),
      f('A private VM cannot install packages.', 'It has no external address and no Cloud NAT.', 'Add Cloud NAT for the subnet, and Private Google Access for Google APIs.'),
    ],
    tradeoffs: [
      c('Basic roles', 'Quick: one grant covers all.', 'Far more access than the task needs.'),
      c('Predefined roles on groups', 'Least privilege that stays readable.', 'More bindings to plan.'),
    ],
    notFor: ['Do not solve a permission error by granting Owner, in the exam or at work.'],
    security: ['For contractors use a group, a time limited condition and audit logs, and remove it at the end date.'],
    cost: ['Set a budget on each new project and delete test resources. Stopped VMs still bill their disks.'],
    traps: [
      t('Data Access logs record reads in every service without any setting.', 'For most services they are off until you enable them.'),
      t('A log sink needs no rights at the destination.', 'The sink writes with its own identity, which must be granted a role on the destination.'),
    ],
    senior: [
      q('A deployment fails and the error is unclear. What is your routine?', 'Read the exact error and the operation in the logs, check identity and project, then API, quota and permission in that order, then compare with the last change. Write down the fix so the pipeline catches it next time.'),
      q('How do you hand a new project to a team safely?', 'Create it from a template: billing, APIs, group based roles, budget, network and log sink. The team gets rights through a group, not by name, so people joining and leaving change nothing in IAM.'),
    ],
  },
  'gcp-cert/pca-case': {
    numbers: [
      i('Requirements to list before choosing services', '6 to 10', 'Each design choice should point to one.'),
      i('Downtime allowed for the database cutover', '15 minutes', 'An example to design against.'),
    ],
    failures: [
      f('The design meets every technical line and is still rejected.', 'It ignores a business goal such as cost, team skills or a deadline.', 'Trace each choice to a business and a technical requirement.'),
      f('Compliance fails after launch.', 'Location, keys and audit logs were added at the end.', 'Set the guardrails in the organization before the first workload.'),
    ],
    tradeoffs: [
      c('Managed serverless services', 'A small team can run them.', 'Less control and some limits to design around.'),
      c('Keep VMs as they are', 'Meets the deadline with little change.', 'Operations work and cost stay high.'),
    ],
    notFor: ['Do not pick several regions or a cluster when no requirement asks for them.'],
    security: ['Health data needs location limits, customer managed keys where asked, data access logs and a service perimeter.'],
    cost: ['Show how the cost goal is measured: a baseline from discovery, labels and the billing export after the move.'],
    traps: [
      t('The most advanced service is the best answer.', 'The best answer meets the stated requirement with the least work and risk.'),
      t('A case study answer can ignore existing systems.', 'Skills, licences and dependencies in the case are constraints.'),
    ],
    senior: [
      q('The executive wants the move done in six months with a small team. What changes in your design?', 'Rehost or replatform first, choose managed services where the change is small, leave refactoring for later with a named plan, and move by waves. Say plainly which goals are met at month six and which come after.'),
      q('Two requirements conflict: lowest cost and fastest recovery. How do you decide?', 'Put a number on downtime and data loss for each system, then buy warm or hot only where an outage costs more than the standby. Show the options with prices and let the business choose.'),
    ],
  },
}

const SUBNETS = 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html'
const NATGW = 'https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html'
const R53 = 'https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-determining-health-of-endpoints.html'
const TGW = 'https://docs.aws.amazon.com/vpc/latest/tgw/transit-gateway-quotas.html'
const CWC = 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/cloudwatch_concepts.html'
const DR = 'https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html'
const CLASSES = 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html'
const SPOT_NOTICE = 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html'

const AWS: Record<string, Partial<Depth>> = {
  'aws-cert/vpc': {
    numbers: [
      d('Addresses reserved in every subnet', '5: the first four and the last one', SUBNETS),
      d('Connections from one NAT gateway address to one destination', '55,000', NATGW),
      d('NAT gateway bandwidth', '5 Gbps, scaling to 100 Gbps', NATGW),
    ],
    failures: [
      f('A request leaves but no reply arrives.', 'The network ACL is stateless and blocks the return ports.', 'Allow the ephemeral port range in the other direction, and confirm with flow logs.'),
      f('One zone fails and the other zone loses internet access too.', 'Both private subnets used one NAT gateway in the failed zone.', 'Run a NAT gateway per zone and route each private subnet to its own.'),
    ],
    tradeoffs: [
      c('One NAT gateway', 'Lowest hourly cost.', 'A zone failure cuts outbound access, and traffic crossing zones is billed.'),
      c('One per zone', 'Each zone stands on its own.', 'Hourly charges multiply by the number of zones.'),
    ],
    notFor: ['Do not use network ACLs as the main firewall. Security groups can name other groups and are stateful.'],
    security: ['Keep databases in subnets with no route to the internet, and allow their port only from the application security group.'],
    cost: ['NAT gateways bill per hour and per gigabyte. Large transfers to S3 through one are an avoidable cost.'],
    traps: [
      t('A public IP address makes an instance reachable.', 'The subnet also needs a route to an internet gateway, and the rules must allow the traffic.'),
      t('Security groups can deny an address.', 'They only allow. A block of one address needs a network ACL or a firewall service.'),
    ],
    senior: [
      q('An instance cannot reach an HTTPS API outside. How do you find the break?', 'Follow the packet: security group outbound, subnet network ACL both ways, route table to the NAT gateway, NAT in a public subnet with a route to the internet gateway, then DNS. Reachability Analyzer and flow logs show where it stops.'),
      q('How do you size address space for a growing platform?', 'Take a large block per VPC that overlaps nothing on premises, leave room for more zones, give container subnets far more addresses than machine subnets, and record every range centrally.'),
    ],
  },
  'aws-cert/route53': {
    numbers: [
      d('Health check interval', '30 seconds, or 10 seconds for fast checks', R53),
      d('Checkers that must agree an endpoint is healthy', 'more than 18%', R53),
    ],
    failures: [
      f('Some users still reach the failed site.', 'Their resolver or application kept the old answer, or held connections open.', 'Use a low TTL before an event, and make clients resolve again after errors.'),
      f('Failover happens when nothing is wrong.', 'The health check asks a page that depends on a slow optional service.', 'Check a light page that says whether this region can serve, and require several failures.'),
    ],
    tradeoffs: [
      c('DNS failover', 'Simple, cheap and works for any endpoint.', 'Speed depends on caches you do not control.'),
      c('Global Accelerator', 'Fixed addresses and switching without waiting for DNS.', 'Extra charges and another service to run.'),
    ],
    notFor: ['Do not use weighted DNS as an exact load balancer. Resolver caching skews the shares.'],
    security: ['Lock the domain at the registrar, limit who can change records, and remove records that point at deleted resources.'],
    cost: ['Hosted zones, queries and health checks are billed. Alias queries to AWS resources are not charged.'],
    traps: [
      t('A health check can probe a private address directly.', 'The checkers are on the public internet. For private resources, watch a CloudWatch alarm instead.'),
      t('Latency routing sends users to the nearest region on the map.', 'It uses measured latency, which does not always follow distance.'),
    ],
    senior: [
      q('Your standby region receives all traffic at once. What fails first?', 'Usually capacity: instance quotas, database size, connection limits and cold caches. Keep quotas raised, pre scale what takes long, and test a real shift of traffic.'),
      q('Should failover be automatic?', 'Automatic for stateless serving. For a failover that promotes a database, a person usually decides, because a wrong promotion can lose writes or create two primaries. Automate the steps behind one command.'),
    ],
  },
  'aws-cert/hybrid': {
    numbers: [
      d('Bandwidth of a standard Site-to-Site VPN tunnel', 'Up to 1.25 Gbps', 'https://docs.aws.amazon.com/vpn/latest/s2svpn/vpn-limits.html'),
      d('Attachments per Transit Gateway, default', '5,000', TGW),
      d('Bandwidth per VPC attachment per zone', 'Up to 100 Gbps each way', TGW),
    ],
    failures: [
      f('Traffic goes one way and not back.', 'A route is missing on one side: the VPC route table, the Transit Gateway table or the router.', 'Check every table in both directions and watch for more specific routes.'),
      f('The VPN backup is slower than expected after a failover.', 'One tunnel carries only so much, and routing may not use both.', 'Size the backup for critical traffic, and use equal cost multipath on a Transit Gateway.'),
    ],
    tradeoffs: [
      c('Transit Gateway', 'One hub with route control for many networks.', 'Hourly and per gigabyte charges.'),
      c('VPC peering', 'No processing charge in the middle and simple.', 'Grows as a mesh and is not transitive.'),
    ],
    notFor: ['Do not order Direct Connect for an urgent or short project. It takes weeks to deliver.'],
    security: ['Separate production and other networks with their own Transit Gateway route tables, and encrypt over Direct Connect where required.'],
    cost: ['Direct Connect has port hours and a lower data transfer rate. It pays back with steady volume.'],
    traps: [
      t('Direct Connect traffic is encrypted.', 'It is private but not encrypted unless you add MACsec, a VPN or TLS.'),
      t('A gateway endpoint in one VPC can be used from on premises.', 'Gateway endpoints are only reachable from inside their VPC. From outside use an interface endpoint.'),
    ],
    senior: [
      q('Design a connection that survives the loss of a whole Direct Connect location.', 'Two connections at two locations on separate routers, BGP with health detection, and a VPN as a further fallback. State which traffic fits on what remains, and test by shutting a link.'),
      q('Sixty VPCs are peered in a mesh. How do you move to a hub without an outage?', 'Attach VPCs to a Transit Gateway beside the peering, add routes for less specific ranges, move one pair at a time by changing route tables, verify, then delete the peering. More specific routes decide the path during the change.'),
    ],
  },
  'aws-cert/kms': {
    numbers: [
      d('Largest data one Encrypt call accepts with a symmetric key', '4,096 bytes', 'https://docs.aws.amazon.com/kms/latest/APIReference/API_Encrypt.html'),
      d('Waiting period before a key is deleted', '7 to 30 days, 30 by default', 'https://docs.aws.amazon.com/kms/latest/developerguide/deleting-keys.html'),
    ],
    failures: [
      f('Access is denied although the IAM policy allows the key.', 'The key policy does not allow the principal or delegate to the account.', 'Fix the key policy, which is the first authority on a key.'),
      f('Requests are throttled during a large job.', 'Every object asks KMS for its own data key.', 'Use S3 Bucket Keys or cache data keys, and watch the request quota.'),
    ],
    tradeoffs: [
      c('Customer managed key', 'Your own policy, rotation and audit.', 'A monthly fee per key and another thing that can lock you out.'),
      c('AWS managed key', 'Nothing to manage.', 'You cannot change its policy or share it with another account.'),
    ],
    notFor: ['Do not send large files to KMS to encrypt. Ask for a data key and encrypt locally.'],
    security: ['Keep key administrators and key users separate, and alert on schedule deletion and policy changes.'],
    cost: ['Each key has a monthly price and each request a small one. Very busy encrypted buckets add up.'],
    traps: [
      t('Rotating a key encrypts the old data again.', 'Old data keeps its old data key, and KMS keeps old key material to open it. New encryption uses the new material.'),
      t('A KMS key can be used in every region.', 'A key lives in one region. Cross region use needs a multi region key or a copy encrypted there.'),
    ],
    senior: [
      q('A key is scheduled for deletion by mistake. What happens and what do you do?', 'It cannot be used while pending, so reads fail at once. Cancel the deletion and enable the key again. Then find who could schedule it and narrow that right.'),
      q('How do you share encrypted data with another account?', 'Allow the other account in the key policy, let its own IAM policy grant the use to a role, and allow that role on the data. For snapshots or AMIs use a customer managed key, since AWS managed keys cannot be shared.'),
    ],
  },
  'aws-cert/org': {
    numbers: [
      d('Nesting of organizational units', 'Five levels under the root', 'https://docs.aws.amazon.com/organizations/latest/userguide/orgs_reference_limits.html'),
      i('Accounts for one application', '3: development, test and production'),
    ],
    failures: [
      f('A new policy locks administrators out of accounts.', 'It was attached high up without testing.', 'Try policies on a test unit first, and keep a path through the management account, which policies do not limit.'),
      f('An account moved to another unit and pipelines broke.', 'The new unit has a tighter guardrail.', 'Compare the effective policies before moving and read the denied calls in CloudTrail.'),
    ],
    tradeoffs: [
      c('Many accounts', 'Hard walls for security, cost and quotas.', 'Networking, identity and logging must be shared on purpose.'),
      c('Few accounts', 'Less to set up.', 'One mistake or quota affects everything in it.'),
    ],
    notFor: ['Do not use service control policies to grant access. They only set the limit.'],
    security: ['Protect the root user of every account with multi factor authentication and keep no access keys for it.'],
    cost: ['Organizations is free. Config, CloudTrail copies and Control Tower resources are billed in the accounts they run in.'],
    traps: [
      t('A service control policy limits the management account.', 'It does not. That is one more reason to run no workloads there.'),
      t('Removing the FullAWSAccess policy leaves IAM permissions working.', 'With no allow at a level, everything below is denied.'),
    ],
    senior: [
      q('Which guardrails do you set on day one?', 'Deny leaving the organization, deny disabling CloudTrail and Config, limit regions with an exception list for global services, protect the security roles, and block public S3 access. Keep the list short and tested.'),
      q('How do you bring 120 existing accounts under control?', 'Invite or enroll them in waves, start with logging and detection which break nothing, review findings, then add preventive controls unit by unit with owners informed and an exception process.'),
    ],
  },
  'aws-cert/threats': {
    numbers: [
      d('Lowest limit of a WAF rate based rule', '10 requests in the evaluation window', 'https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-statement-type-rate-based-high-level-settings.html'),
      i('Observation time before blocking with a new rule', '7 days in count mode'),
    ],
    failures: [
      f('Real customers get 403 after a rule change.', 'A managed rule matched normal input such as a long form or a file upload.', 'Run new rules in count mode, read sampled requests and exclude the one rule for that path.'),
      f('Findings pile up and nobody acts.', 'No owner and no severity rule.', 'Route high findings to on call through EventBridge, give each account an owner and close or suppress the rest with a reason.'),
    ],
    tradeoffs: [
      c('Managed WAF rules', 'Coverage of common attacks with little work.', 'You do not control when they change or what they match.'),
      c('Your own rules', 'Fit your application exactly.', 'You have to keep up with new attacks.'),
    ],
    notFor: ['A web application firewall does not fix broken authorisation inside your code.'],
    security: ['Make sure the origin cannot be reached around the firewall, or attackers will simply go around it.'],
    cost: ['WAF bills per rule and request. Shield Advanced has a large monthly fee and a yearly commitment.'],
    traps: [
      t('GuardDuty blocks the threat it finds.', 'It reports. Blocking needs a rule or an automated action that you set up.'),
      t('Inspector and Macie do the same job.', 'Inspector looks for software vulnerabilities. Macie looks for sensitive data in S3.'),
    ],
    senior: [
      q('GuardDuty says an instance talks to a mining server. What are your steps?', 'Isolate it with a security group that allows nothing, keep a snapshot for study, revoke the role sessions, check CloudTrail for what the role did, rebuild from a clean image and close the entry path.'),
      q('How do you absorb a sudden flood of web requests?', 'Put CloudFront in front, cache what you can, use rate based rules and managed reputation lists, keep the origin private, and set scaling limits so the bill has a ceiling.'),
    ],
  },
  'aws-cert/observe': {
    numbers: [
      d('Events kept in CloudTrail Event history', '90 days of management events', 'https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html'),
      d('Longest retention of metric data', '455 days at one hour resolution', CWC),
    ],
    failures: [
      f('Nobody can say who changed a security group last year.', 'There was no trail, and event history only goes back 90 days.', 'Create an organization trail to a locked bucket before you need it.'),
      f('An alarm stays in insufficient data while the service is down.', 'No metric arrives when nothing runs.', 'Set how missing data is treated, and add a canary from outside.'),
    ],
    tradeoffs: [
      c('High resolution metrics', 'Problems show within seconds.', 'Higher cost and shorter retention of the fine points.'),
      c('Log every data event', 'A full record of object access.', 'Very large volume and cost. Limit it to sensitive buckets.'),
    ],
    notFor: ['CloudWatch metrics are not an audit record. Who did what comes from CloudTrail.'],
    security: ['Send trails to a separate account with object lock, and alert when logging is stopped.'],
    cost: ['Log groups never expire by default. Set retention on each, and watch custom metric and log ingestion charges.'],
    traps: [
      t('CloudWatch sees memory use of an EC2 instance by default.', 'Memory and disk space need the CloudWatch agent.'),
      t('AWS Config prevents a bad change.', 'It records and evaluates. Prevention is for IAM and service control policies, or remediation after the fact.'),
    ],
    senior: [
      q('How do you find the cause of errors across several services?', 'Start from the alarm on user impact, follow traces to the failing call, read structured logs by request id, and compare with recent deployments and Config changes around the start time.'),
      q('What should page a person at night?', 'Only what users feel and someone can act on: error rate, latency and a full queue against agreed targets. Causes such as CPU go to dashboards. Every page has a runbook.'),
    ],
  },
  'aws-cert/dr': {
    numbers: [
      d('Aurora global database replication delay', 'Typically under a second', DR),
      d('Promotion of an Aurora secondary region', 'In less than one minute', DR),
    ],
    failures: [
      f('Recovery stalls because instances cannot be created.', 'The recovery region has low quotas or no capacity of that type.', 'Raise quotas in advance, allow several instance types and reserve what must start.'),
      f('The restored application cannot start.', 'Secrets, images, certificates or configuration existed only in the lost region.', 'Replicate them and rebuild from code in a test at least twice a year.'),
    ],
    tradeoffs: [
      c('Pilot light', 'Data is current and standing cost is low.', 'Servers must be started and scaled, which takes minutes.'),
      c('Warm standby', 'Already serving at small size, so recovery is quicker.', 'You pay for a running copy all year.'),
    ],
    notFor: ['Multi region is not needed where loss of one region for hours is acceptable. Several zones already cover most failures.'],
    security: ['Copy backups to another account with a locked vault, so a stolen administrator cannot delete them.'],
    cost: ['Cross region replication bills data transfer as well as the second copy.'],
    traps: [
      t('Multi-AZ is a disaster recovery plan for a region.', 'It covers a zone. A regional event needs copies elsewhere.'),
      t('Replication protects against corrupted data.', 'Corruption is replicated too. Point in time backups are what bring data back.'),
    ],
    senior: [
      q('Who declares a disaster, and why does it matter?', 'A named role with agreed signals, because hesitation is usually the largest part of recovery time. The runbook says what is checked, who promotes data and how traffic moves, and how to return.'),
      q('How do you fail back after running in the recovery region?', 'Treat it as a planned migration: replicate changes back, verify, pick a quiet window, switch writes once, and keep the other side ready. Plan it before the first failover.'),
    ],
  },
  'aws-cert/ha-scale': {
    numbers: [
      d('Multi-AZ database failover time', 'Typically 60 to 120 seconds', 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.Failover.html'),
      i('Headroom so that losing one of three zones is safe', '50% more than peak needs'),
    ],
    failures: [
      f('Instances are started and killed again and again.', 'The health check fails during a long start.', 'Set a health check grace period and a warmup time that match the real start.'),
      f('The app keeps errors going after a database failover.', 'It holds old connections or cached the old address.', 'Use short DNS caching, retry with backoff and recycle connections, or put RDS Proxy in front.'),
    ],
    tradeoffs: [
      c('Target tracking', 'One number to set and it adjusts both ways.', 'Reacts after load has arrived.'),
      c('Scheduled or predictive scaling', 'Capacity is ready before the peak.', 'Wrong forecasts waste money or fall short.'),
    ],
    notFor: ['Adding instances does not help when the database is the limit.'],
    security: ['Put the group in private subnets and replace instances from patched images rather than patching them in place.'],
    cost: ['Set the minimum from the quietest hours, and mix Spot into stateless tiers.'],
    traps: [
      t('An Auto Scaling group replaces instances whose app has crashed.', 'By default it looks at EC2 status checks. Turn on load balancer health checks for application failures.'),
      t('A read replica is a standby for failover by itself.', 'In RDS a read replica must be promoted. Multi-AZ is the automatic failover.'),
    ],
    senior: [
      q('Traffic triples in one minute. What actually helps?', 'Capacity already running, caching, a queue that absorbs writes and shedding what matters less. Scaling policies need minutes, so they help with the second wave.'),
      q('How do you keep a stateful tier available?', 'Move session state to a shared store, use managed databases with a standby in another zone, make writes idempotent so retries are safe, and test failover while under load.'),
    ],
  },
  'aws-cert/storage-tiers': {
    numbers: [
      d('Baseline of a gp3 volume', '3,000 IOPS and 125 MiB/s', 'https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html'),
      d('Smallest object Intelligent-Tiering moves between tiers', '128 KB', CLASSES),
      d('Minimum storage time of Deep Archive', '180 days', CLASSES),
    ],
    failures: [
      f('A restore from archive takes hours during an incident.', 'The data was in a class that needs a restore request first.', 'Keep what recovery needs in an instant access class and test the restore time.'),
      f('Lifecycle moves raised the bill.', 'Millions of tiny objects paid a transition charge each.', 'Filter the rule by size or pack small files together before archiving.'),
    ],
    tradeoffs: [
      c('Intelligent-Tiering', 'Savings without knowing the access pattern.', 'A small monitoring charge per object.'),
      c('Fixed class with lifecycle', 'Predictable price.', 'A wrong guess costs retrieval fees or early deletion charges.'),
    ],
    notFor: ['Do not use an EBS volume for data that several zones must share.'],
    security: ['Turn on default encryption and block public access, and lock archives that the law says must not change.'],
    cost: ['Price has storage, requests, retrieval and transfer. Unused volumes and old snapshots are the usual waste.'],
    traps: [
      t('One Zone-IA is as safe as Standard.', 'It keeps data in one zone, so losing that zone can lose the data. Use it only for copies you can make again.'),
      t('Snapshots of a volume stay usable only while the volume exists.', 'A snapshot stands on its own and can create new volumes after the original is gone.'),
    ],
    senior: [
      q('How do you decide lifecycle rules for a bucket you inherited?', 'Measure first with Storage Lens and access logs: size, object count and age of last read. Start with rules that are safe, such as old versions and incomplete uploads, then move cold prefixes and check the bill after a month.'),
      q('A database needs more IOPS. What are your choices?', 'Raise gp3 IOPS and throughput up to its limits, check that the instance can carry it, then io2 for higher or steadier needs. Also reduce the load with indexes and caching before buying speed.'),
    ],
  },
  'aws-cert/cost': {
    numbers: [
      d('Warning before a Spot instance is taken back', 'Two minutes', SPOT_NOTICE),
      d('Savings Plan term', 'One or three years', 'https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html'),
    ],
    failures: [
      f('A commitment sits half used.', 'The workload shrank or moved after buying.', 'Commit to the steady floor only and review utilisation monthly.'),
      f('A surprise charge for data transfer appears.', 'Services talk across zones or regions, or go through a NAT gateway.', 'Find it in the cost report by usage type, then add endpoints or keep chatty parts together.'),
    ],
    tradeoffs: [
      c('Compute Savings Plan', 'Applies across instance families, regions, Fargate and Lambda.', 'A smaller discount than the narrower plan.'),
      c('EC2 Instance Savings Plan', 'Deeper discount.', 'Tied to one family in one region.'),
    ],
    notFor: ['Do not spend engineering weeks to save a few dollars. Look at the top lines of the bill first.'],
    security: ['Watch cost alerts as a security signal: stolen keys often show as sudden compute in unused regions.'],
    cost: ['Cost Explorer in the console is free to view, while its API and detailed reports stored in S3 are billed.'],
    traps: [
      t('A Savings Plan reserves capacity.', 'It is only a price. Capacity is held by a Capacity Reservation or a zonal Reserved Instance.'),
      t('AWS Budgets stops resources when the amount is reached.', 'It alerts. An action must be configured to apply a policy or stop instances.'),
    ],
    senior: [
      q('You must cut the bill by 20% without hurting users. Where first?', 'Turn off what nobody uses, rightsize from measured use, move storage with lifecycle rules, fix transfer paths, then commit to what remains. Committing first locks in the waste.'),
      q('How do you make teams care about cost?', 'Tag or separate accounts so each team sees its own spend, set budgets with owners, review unit cost such as cost per order, and give time to fix what the numbers show.'),
    ],
  },
  'aws-cert/ingest': {
    numbers: [
      d('Longest retention of a Kinesis data stream', '365 days', 'https://docs.aws.amazon.com/streams/latest/dev/service-sizes-and-limits.html'),
      i('Target size of files for analytics', '128 to 512 MB', 'Many tiny files make queries slow.'),
    ],
    failures: [
      f('Producers are throttled although total capacity looks enough.', 'One partition key gets most records, so one shard is full.', 'Choose a key with many values, or use on demand capacity and still watch the hot key.'),
      f('A query shows old or no data.', 'New partitions are not in the catalog.', 'Add partitions when writing, use partition projection or run the crawler.'),
    ],
    tradeoffs: [
      c('Data Streams', 'Ordering per shard, replay and several readers.', 'You write consumers and think about shards.'),
      c('Amazon Data Firehose', 'Delivery to S3 and others with no consumer code.', 'Buffered, so data arrives with a delay and there is no replay.'),
    ],
    notFor: ['Do not stream data that is needed once a day. A batch copy is simpler and cheaper.'],
    security: ['Encrypt streams and buckets, and grant table and column access through Lake Formation where people query.'],
    cost: ['Streams bill by capacity or volume, Glue by job time and Athena by data scanned. File format changes all three.'],
    traps: [
      t('A consumer that falls behind loses nothing.', 'Records leave the stream after the retention period. Watch the iterator age.'),
      t('Athena is a database you load data into.', 'It reads files where they are in S3 using a table definition.'),
    ],
    senior: [
      q('A consumer had a bug for six hours. How do you repair the data?', 'If retention covers it, rewind the consumer and process again, with writes that replace by key so nothing is counted twice. Otherwise rebuild from the raw copy in S3, which is why one is kept.'),
      q('How do you keep a data lake from becoming a swamp?', 'Keep raw data unchanged, write cleaned data in a columnar format with a catalog entry and an owner, set schemas at the edge, expire what has no use and control access by table.'),
    ],
  },
  'aws-cert/deploy': {
    numbers: [
      d('Resources one CloudFormation template can declare', '500', 'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cloudformation-limits.html'),
      d('A predefined ECS canary', '10% of traffic, then the rest after 5 minutes', 'https://docs.aws.amazon.com/codedeploy/latest/userguide/deployment-configurations.html'),
    ],
    failures: [
      f('A stack is stuck in a failed rollback.', 'A resource could not return to its old state, often after a manual change.', 'Fix the cause, then continue the rollback, skipping a resource only when you know its real state.'),
      f('An update replaced a database.', 'A property changed that requires replacement.', 'Read the change set first and protect stateful resources with a retain policy.'),
    ],
    tradeoffs: [
      c('Blue and green', 'Instant switch back.', 'Two full environments for a while.'),
      c('Rolling', 'No second environment.', 'Old and new run together and rollback is another rollout.'),
    ],
    notFor: ['Do not put resources with different lifetimes in one stack, such as a database beside an application.'],
    security: ['Deploy through a role that only the pipeline may assume, and keep secrets out of templates.'],
    cost: ['CloudFormation itself is free for AWS resources. The duplicate environment of a release is billed while it exists.'],
    traps: [
      t('CDK deploys resources by its own engine.', 'CDK produces CloudFormation templates, so its limits and rollback behaviour apply.'),
      t('Drift detection repairs manual changes.', 'It only reports the differences.'),
    ],
    senior: [
      q('How do you deploy a baseline to 80 accounts and new ones?', 'StackSets with service managed permissions targeting organizational units, with automatic deployment for new accounts, a low failure tolerance at first and one test unit before the rest.'),
      q('What makes a rollback trustworthy?', 'Alarms on real user signals that stop the release by themselves, database changes that work with both versions, and practising the rollback. A rollback that was never run is a guess.'),
    ],
  },
  'aws-cert/migrate': {
    numbers: [
      i('Time to send 500 TB over 500 Mbps', 'about 93 days', 'Calculated at full line rate, so offline transfer is needed for a short deadline.'),
      i('Size of an early wave', '5 to 20 servers'),
    ],
    failures: [
      f('Replication never catches up.', 'The source changes faster than the link can carry.', 'Throttle other traffic, add bandwidth or move that server in a window with less change.'),
      f('The converted database behaves differently.', 'Schema conversion left stored code and data types that need manual work.', 'Read the assessment report, test with real queries and compare data after loading.'),
    ],
    tradeoffs: [
      c('Rehost with MGN', 'Fast with little change.', 'Licences, patching and size come along.'),
      c('Replatform to managed services', 'Less to operate.', 'More testing and some application changes.'),
    ],
    notFor: ['Do not convert a database engine in the same step as a data centre exit with a hard date, unless it must be.'],
    security: ['Use temporary roles for migration tools, encrypt replication and remove the agents after cutover.'],
    cost: ['Budget for both sides running, for data transfer links and for people, not only for the new bill.'],
    traps: [
      t('DMS moves stored procedures and triggers.', 'DMS moves data. Code and schema objects come from schema conversion and hand work.'),
      t('Rehosting finishes the migration.', 'It moves the problem. Rightsizing, managed services and licences are still to be done.'),
    ],
    senior: [
      q('The data centre lease ends in four months. What is your plan?', 'Rehost most, retire what is unused, replace a few with SaaS, group by dependency, rehearse each wave, and keep refactoring for after the deadline. Track risk items weekly.'),
      q('What do you check in the hour after a cutover?', 'Login, the main business transaction, integrations and scheduled jobs, error rates and latency against the old baseline, and backups running. Keep the way back open until the business confirms.'),
    ],
  },
  'aws-cert/saa-case': {
    numbers: [
      i('Time per question in the exam', 'about 2 minutes'),
      d('Multi-AZ database failover time', 'Typically 60 to 120 seconds', 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.Failover.html'),
    ],
    failures: [
      f('Checkout fails when the mail system is slow.', 'The order waits for the email before answering.', 'Put the email job on a queue with a dead letter queue.'),
      f('The site is down during a zone problem.', 'The server or database existed in one zone only.', 'Spread the tier over zones behind a load balancer and use a Multi-AZ database.'),
    ],
    tradeoffs: [
      c('Managed service', 'Least work to run, which the exam often asks for.', 'Less control and sometimes a higher unit price.'),
      c('Self managed on EC2', 'Full control.', 'Patching, scaling and failover are yours.'),
    ],
    notFor: ['Do not pick several regions when the case only asks to survive a zone failure.'],
    security: ['Replace shared access keys with roles and personal sign-in, and keep the database private.'],
    cost: ['Match purchase option to the shape of load: committed for the floor, on demand or Spot for peaks.'],
    traps: [
      t('The answer with the most services is the most complete.', 'The exam rewards the smallest design that meets every stated need.'),
      t('Highly available always means multi region.', 'For most questions it means several zones in one region.'),
    ],
    senior: [
      q('Which change to this shop gives the most safety for the least work?', 'Multi-AZ on the database and two instances in two zones behind a load balancer. Then move slow side work to a queue. Each removes a single point of failure without rewriting the app.'),
      q('How would you prove the design works?', 'Load test at the expected peak, stop an instance and fail over the database during the test, restore a backup, and check that alarms reach a person.'),
    ],
  },
  'aws-cert/sap-case': {
    numbers: [
      i('Time per question in the exam', 'about 2 to 3 minutes', 'Scenarios are long, so read the last sentence first.'),
      d('Attachments per Transit Gateway, default', '5,000', TGW),
    ],
    failures: [
      f('A central control blocks a team on launch day.', 'Guardrails were tightened without a test unit or an exception path.', 'Roll out controls unit by unit and record exceptions with an end date.'),
      f('The migration wave misses its window.', 'Replication traffic shared the link with business traffic.', 'Use a dedicated connection or schedule and throttle replication.'),
    ],
    tradeoffs: [
      c('Central networking account', 'One place for inspection and addresses.', 'A shared dependency and queue for changes.'),
      c('Networking per account', 'Teams are independent.', 'Uneven controls and overlapping ranges.'),
    ],
    notFor: ['Do not redesign applications inside a wave whose goal is leaving the data centre.'],
    security: ['Logs and security findings belong in their own accounts that workload teams cannot change.'],
    cost: ['Consolidated billing shares discounts across accounts. Review commitments after the estate settles.'],
    traps: [
      t('Two options that meet the goal are equally right.', 'Professional questions add a constraint such as least effort or a recovery time that removes one.'),
      t('Peering scales like a hub.', 'Peering is pair by pair and not transitive, so large estates need a Transit Gateway.'),
    ],
    senior: [
      q('How do you sequence governance and migration when both are urgent?', 'Build a minimal landing zone first: accounts, identity, logging, network and a few guardrails. Then migrate a pilot through it, fix what hurts, and tighten controls as waves proceed.'),
      q('The recovery time for the portal is 15 minutes. What design follows?', 'Warm standby in a second region with replicated data, infrastructure as code, raised quotas, health based routing and a rehearsed promotion. Backup and restore would not fit inside that time.'),
    ],
  },
}

const MS = 'https://learn.microsoft.com/en-us'
const MGS = `${MS}/azure/governance/management-groups/overview`
const RETENTION = `${MS}/azure/azure-monitor/logs/data-retention-configure`
const NSG = `${MS}/azure/virtual-network/network-security-groups-overview`

const AZURE: Record<string, Partial<Depth>> = {
  'azure-cert/entra': {
    numbers: [
      d('Time a deleted user can be restored', '30 days', `${MS}/entra/fundamentals/users-restore`),
      i('Emergency access accounts to keep', '2', 'Left out of blocking sign-in policies and watched closely.'),
    ],
    failures: [
      f('A new sign-in policy locks everyone out, admins included.', 'It applied to all users and all apps with no exception.', 'Try it in report only mode, exclude emergency accounts, then enforce.'),
      f('A leaver can still open an app.', 'The account was disabled late, or a session token was still valid.', 'Disable the account from the HR feed, revoke sessions, and review guest and app access on a schedule.'),
    ],
    tradeoffs: [
      c('Dynamic groups', 'Membership follows user attributes by itself.', 'Wrong or missing attributes give wrong access, and a licence tier is needed.'),
      c('Assigned groups', 'Exactly the people an owner chose.', 'Someone has to remove them when they move.'),
    ],
    notFor: ['Do not invite partners as members with copied passwords. Invite them as guests so their own organisation signs them in.'],
    security: ['Require multi factor authentication for every admin role and give the roles only for a limited time.'],
    cost: ['Some controls need Entra ID P1 or P2, licensed per user. Check which users really need them.'],
    traps: [
      t('A role in Entra ID grants access to Azure resources.', 'Directory roles manage identities. Access to resources comes from Azure role assignments.'),
      t('Guests cost nothing and need no review.', 'They keep their access until someone removes it, so access reviews matter.'),
    ],
    senior: [
      q('The identity provider of the company is down. How can admins still get in?', 'Keep two cloud only emergency accounts with strong separate credentials, excluded from federation and blocking policies. Alert on any sign-in with them and test them on a schedule.'),
      q('How do you give contractors access that ends by itself?', 'Invite them as guests into a group, give the group the access through an access package with an end date, require MFA, and review the group each quarter.'),
    ],
  },
  'azure-cert/governance': {
    numbers: [
      d('Depth of a management group tree', 'Up to six levels, not counting root and subscription', MGS),
      d('Tags on one resource', '50 name and value pairs', `${MS}/azure/azure-resource-manager/management/tag-resources`),
      d('Automatic policy compliance scan', 'Once every 24 hours', `${MS}/azure/governance/policy/how-to/get-compliance-data`),
    ],
    failures: [
      f('A deployment is refused although the user is Owner.', 'A policy with a deny effect applies at a higher scope.', 'Read the error for the assignment name, then fix the template or request an exemption.'),
      f('A pipeline cannot delete or change a resource.', 'A lock on it or on the group above blocks the operation.', 'Remove the lock on purpose, do the change, and put it back.'),
    ],
    tradeoffs: [
      c('Audit effect', 'Shows the size of the problem without breaking anything.', 'Nothing is prevented.'),
      c('Deny effect', 'Bad resources are never created.', 'It can stop releases that nobody expected to be affected.'),
    ],
    notFor: ['Azure Policy does not give or remove permissions. Use role assignments for that.'],
    security: ['Assign roles to groups at the narrowest scope, and keep very few owners on the root management group.'],
    cost: ['Tags and budgets make cost visible. A budget warns and does not stop resources.'],
    traps: [
      t('Resources inherit the tags of their resource group.', 'They do not by themselves. A policy with a modify effect can copy them.'),
      t('A ReadOnly lock only stops deletion.', 'It also stops changes, including some actions that look like reading, such as listing keys.'),
    ],
    senior: [
      q('How do you introduce a new rule to 40 subscriptions without stopping work?', 'Assign it as audit at a management group, measure what fails, fix or exempt with an end date, tell the teams, then change the effect to deny, one group of subscriptions at a time.'),
      q('What belongs at management group level and what in a subscription?', 'Rules everyone must follow, shared roles and logging go high. Choices of one team stay in its subscription. Changes high up are tested in a separate test management group.'),
    ],
  },
  'azure-cert/shell': {
    numbers: [
      d('Deployments kept in a resource group history', '800', `${MS}/azure/azure-resource-manager/templates/deployment-history`),
      i('Time a script should need to run again safely', 'no extra steps', 'Write each step so a second run changes nothing.'),
    ],
    failures: [
      f('Resources appear in the wrong subscription.', 'The session still pointed at another one.', 'Set the subscription at the top of the script and print it before changing anything.'),
      f('A script stops working after an upgrade.', 'A command or its output changed.', 'Pin the version in pipelines and read values with a query on named fields, not by splitting text.'),
    ],
    tradeoffs: [
      c('CLI or PowerShell script', 'Quick to write and good for one time work.', 'No record of the wanted state.'),
      c('Bicep file', 'Repeatable and previewable.', 'More to write for a single small change.'),
    ],
    notFor: ['Do not build production by typing commands. Put lasting resources in templates.'],
    security: ['Use managed identity or workload federation in automation, and never put a password in a script.'],
    cost: ['Cloud Shell needs a storage account for files that stay, which is billed.'],
    traps: [
      t('az login signs in PowerShell modules too.', 'Az PowerShell has its own sign-in with Connect-AzAccount.'),
      t('A command that returns at once has finished.', 'With no-wait, or for some long operations, the work goes on. Check the state.'),
    ],
    senior: [
      q('How do you run an admin script on a schedule without stored secrets?', 'Run it in Azure Automation or a function with a managed identity, give that identity a narrow role at the needed scope, log each run and alert on failure.'),
      q('Someone must copy 2 TB to storage from a server. What matters besides the command?', 'Use AzCopy with a short lived SAS or Entra sign-in, check bandwidth and limits, rerun safely to resume, and verify counts and sizes afterwards.'),
    ],
  },
  'azure-cert/bicep': {
    numbers: [
      d('Largest template after processing', '4 MB, and 1 MB for one resource', `${MS}/azure/azure-resource-manager/templates/best-practices`),
      d('Deployments kept in a resource group history', '800, then old ones are removed', `${MS}/azure/azure-resource-manager/templates/deployment-history`),
    ],
    failures: [
      f('Resources disappeared after a deployment.', 'It ran in Complete mode and they were not in the template.', 'Use Incremental mode, run what-if first, and lock what must not be deleted.'),
      f('A deployment fails on a name that is taken.', 'Some names, such as storage accounts, must be unique across Azure.', 'Build names with a unique suffix from the resource group id.'),
    ],
    tradeoffs: [
      c('Modules', 'One tested design used many times.', 'A change to a module affects every user of it unless versions are pinned.'),
      c('One large file', 'Everything in view.', 'Hard to review and to reuse.'),
    ],
    notFor: ['Do not use templates to move data or to run application releases that need several ordered checks.'],
    security: ['Mark secret parameters as secure and take them from Key Vault, never from a parameter file in the repository.'],
    cost: ['Templates are free. What they create is billed, so remove test deployments.'],
    traps: [
      t('Bicep needs a state file.', 'Azure itself holds the current state. Deployment compares the template with what exists.'),
      t('An exported template is ready for production.', 'Export gives a rough copy with fixed values that must be cleaned up.'),
    ],
    senior: [
      q('How do you stop drift between templates and reality?', 'Deploy only through a pipeline, run what-if on a schedule and on pull requests, use policy to block hand made changes where it matters, and bring emergency fixes back into code.'),
      q('How do you share standard building blocks across teams?', 'Publish versioned modules to a registry or template specs, document their parameters, test them, and let teams upgrade by changing a version number.'),
    ],
  },
  'azure-cert/vnet': {
    numbers: [
      d('Addresses Azure reserves in each subnet', '5', `${MS}/azure/virtual-network/virtual-networks-faq`),
      d('Priority range of your NSG rules', '100 to 4096, lower runs first', NSG),
      d('Smallest IPv4 subnet', '/29', `${MS}/azure/virtual-network/virtual-networks-faq`),
    ],
    failures: [
      f('A new VM has no way out to the internet.', 'New virtual networks now default to private subnets, so there is no default outbound access.', 'Add a NAT gateway or another explicit outbound path.'),
      f('A private endpoint exists but the app still uses the public address.', 'DNS returns the public name.', 'Link the private DNS zone to the network and check the answer from inside.'),
    ],
    tradeoffs: [
      c('Service endpoint', 'Simple and free of charge, keeps traffic on Azure.', 'The service keeps a public address and on premises cannot use it.'),
      c('Private endpoint', 'A private address reachable from peered and on premises networks.', 'Hourly and data charges and DNS work.'),
    ],
    notFor: ['Do not open RDP or SSH to the internet. Use Bastion or a private connection.'],
    security: ['Start from deny, allow by application security group, and turn on flow logs where you must prove it.'],
    cost: ['Peering bills data in both directions. A firewall and a NAT gateway bill per hour and per gigabyte.'],
    traps: [
      t('An NSG on the NIC can be skipped when the subnet NSG allows traffic.', 'Both must allow it. For inbound the subnet rules run first, then the NIC rules.'),
      t('Peering is transitive through a hub.', 'It is not. Spokes need routes through a firewall or appliance, or Virtual WAN.'),
    ],
    senior: [
      q('Two VMs in different networks cannot talk. How do you find out why?', 'Check peering state, effective routes on the NIC, effective security rules on both sides, the guest firewall and the listening port. Network Watcher IP flow verify and next hop answer two of these directly.'),
      q('How do you force all outbound traffic through inspection?', 'A route table on spoke subnets sends the default route to a firewall in the hub, the firewall holds the allow list, and policy stops teams from removing the route.'),
    ],
  },
  'azure-cert/dns-lb': {
    numbers: [
      d('Traffic Manager probe interval', '30 seconds, or 10 seconds for fast probing', `${MS}/azure/traffic-manager/traffic-manager-monitoring`),
      i('DNS time to live for a failover record', '60 seconds', 'Shorter means more queries and faster change.'),
    ],
    failures: [
      f('Every backend is unhealthy behind a load balancer.', 'The NSG blocks the probe source, or the probe asks the wrong port.', 'Allow the AzureLoadBalancer source and test the probe path on a server.'),
      f('Some users still reach the failed region.', 'DNS answers are cached.', 'Use Front Door for HTTP, or accept the delay and lower the time to live.'),
    ],
    tradeoffs: [
      c('Front Door', 'Fast global HTTP with edge caching and firewall.', 'HTTP and HTTPS only.'),
      c('Traffic Manager', 'Works for any protocol and adds nothing to the data path.', 'Switches only as fast as DNS caches allow.'),
    ],
    notFor: ['Do not use a layer 4 load balancer when you need routing by URL path.'],
    security: ['Lock backends so that only the chosen entry service can reach them.'],
    cost: ['Each layer bills on its own. Do not stack two global services without a reason.'],
    traps: [
      t('Azure Load Balancer can end TLS.', 'It passes connections at layer 4. TLS ends on the servers or on a layer 7 service.'),
      t('A public DNS zone resolves private endpoint names.', 'Private names need a private DNS zone linked to the network.'),
    ],
    senior: [
      q('Design entry for an app in two regions with a web firewall.', 'Front Door with its firewall as the global entry, a regional gateway or app service in each region, origin access restricted to Front Door, health probes on a light page, and a database plan for failover.'),
      q('A site is reachable by IP but not by name. What do you check?', 'The record in the zone, the delegation at the registrar, which DNS server the client asks, private zone links, and cached old answers.'),
    ],
  },
  'azure-cert/storage': {
    numbers: [
      d('Default soft delete retention of backup data', '14 days, up to 180', `${MS}/azure/backup/secure-by-default`),
      i('Lifetime of a SAS given to a client', '1 hour or less', 'Issue a new one when needed.'),
    ],
    failures: [
      f('A SAS stops working before its end time.', 'The key that signed it was rotated, or the stored policy changed.', 'Prefer user delegation SAS or a stored access policy, and plan key rotation.'),
      f('Requests are refused after the firewall was enabled.', 'The client network is not in the allowed list and has no private endpoint.', 'Add the network rule or private endpoint, then test from the client.'),
    ],
    tradeoffs: [
      c('Geo redundancy', 'A copy in another region.', 'Copied later than the write, and a failover can lose the newest data.'),
      c('Zone redundancy', 'Synchronous copies across zones in one region.', 'No protection from a regional event.'),
    ],
    notFor: ['Do not hand account keys to applications or people. They open everything and cannot be narrowed.'],
    security: ['Turn off anonymous access and shared key use where possible, and require TLS.'],
    cost: ['Cooler tiers store cheaply and charge for reading and for leaving early.'],
    traps: [
      t('Archive blobs can be read at once.', 'They must be rehydrated to another tier first, which takes hours.'),
      t('A lifecycle rule acts the moment it is saved.', 'It runs on a schedule, so allow a day or more before expecting the change.'),
    ],
    senior: [
      q('Someone deleted a container by mistake. What should already be on?', 'Container and blob soft delete with a long enough period, versioning, and a delete lock on the account. Then restoring is minutes of work and not a support case.'),
      q('How do you give a partner upload access without your keys?', 'A user delegation SAS with write and create only, for one container or blob, a short life and an address range, issued by your service after it has checked the partner.'),
    ],
  },
  'azure-cert/compute': {
    numbers: [
      d('Fault and update domains in an availability set', 'Up to 3 and 20', `${MS}/azure/virtual-machines/availability-set-overview`),
      i('Instances for a production web tier', 'at least 2', 'In different zones.'),
    ],
    failures: [
      f('A slot swap breaks production.', 'Settings that belong to one environment moved with the code, or the slot was never warmed.', 'Mark them as slot settings and check health before the swap.'),
      f('Scaling out does not happen during a peak.', 'The rule watches the wrong metric, or the plan or quota limit is reached.', 'Scale on request or queue signals and raise limits before the event.'),
    ],
    tradeoffs: [
      c('App Service', 'Web hosting with slots, TLS and scaling built in.', 'You work inside what the platform offers.'),
      c('Virtual machine scale set', 'Full control of the operating system.', 'Images, patching and releases are yours.'),
    ],
    notFor: ['Do not run a long lived web service in a single container instance that nothing restarts or balances.'],
    security: ['Use managed identity to pull images and reach data, and keep admin ports closed.'],
    cost: ['An App Service plan is billed for its instances whether or not apps are busy. Slots share that capacity.'],
    traps: [
      t('Zones and availability sets can be combined for one VM.', 'A VM is placed in one or the other, and the choice is made when it is created.'),
      t('Scale up and scale out mean the same.', 'Up means a bigger size. Out means more instances.'),
    ],
    senior: [
      q('How do you choose between App Service, Container Apps and AKS?', 'Start with the simplest that meets the need: App Service for web apps, Container Apps for containers with event scaling, AKS when you need Kubernetes itself and have people to run it.'),
      q('A release must be reversible in seconds. What do you set up?', 'A staging slot or a second revision, warmed and checked, then a swap or traffic shift. Keep database changes backward compatible so that going back is safe.'),
    ],
  },
  'azure-cert/monitor': {
    numbers: [
      d('Retention of platform metrics', '93 days', `${MS}/azure/azure-monitor/metrics/data-platform-metrics`),
      d('Default retention of most log tables', '30 days, extendable to 12 years in total', RETENTION),
    ],
    failures: [
      f('A query returns nothing for a resource.', 'No diagnostic setting sends its logs to the workspace.', 'Create the setting, and enforce it with a policy for new resources.'),
      f('An alert fired and nobody was told.', 'The rule had no action group, or a processing rule suppressed it.', 'Test the action group and review suppression rules after maintenance.'),
    ],
    tradeoffs: [
      c('Metric alert', 'Fast and cheap to evaluate.', 'Only numbers, with few dimensions.'),
      c('Log search alert', 'Any question a query can ask.', 'Later, and billed by how often it runs.'),
    ],
    notFor: ['The activity log does not show what happens inside a resource. That needs resource logs.'],
    security: ['Limit who can read the workspace: logs often hold names, addresses and sometimes secrets.'],
    cost: ['Log ingestion is usually the large line. Filter at collection and choose a cheaper table plan for noisy data.'],
    traps: [
      t('Azure Monitor collects guest memory use without an agent.', 'Guest data needs the Azure Monitor Agent and a data collection rule.'),
      t('The activity log is kept forever.', 'Route it to a workspace or storage if you need it beyond its default period.'),
    ],
    senior: [
      q('How do you avoid alert fatigue?', 'Alert on what users feel and on limits that will soon be hit, give each alert an owner and an action, group related ones, and delete those that never led to work.'),
      q('A VM cannot reach a service on the network. What tools and in what order?', 'IP flow verify for the security rules, next hop for routing, connection troubleshoot for the whole path, then the guest firewall and service. Flow logs show what was dropped over time.'),
    ],
  },
  'azure-cert/backup': {
    numbers: [
      d('Default soft delete period for deleted backups', '14 days, up to 180', `${MS}/azure/backup/secure-by-default`),
      i('Test restores per year', '4', 'One each quarter, timed.'),
    ],
    failures: [
      f('A restore takes far longer than the recovery target.', 'The time was never measured with real data size.', 'Time restores, keep instant restore points, and use replication for short targets.'),
      f('A failed over app cannot start.', 'Its network, DNS, secrets or dependencies are not in the other region.', 'Put them in the recovery plan as code and run test failovers into an isolated network.'),
    ],
    tradeoffs: [
      c('Azure Backup', 'Cheap, with history to go back to.', 'Recovery takes hours and loses what came after the last point.'),
      c('Site Recovery', 'Recovery in minutes with little loss.', 'Replicated disks and compute planning cost more and keep little history.'),
    ],
    notFor: ['Replication is not a backup. It copies damage as fast as good data.'],
    security: ['Require multi user authorisation for destructive vault actions and keep soft delete and immutability on.'],
    cost: ['Vaults bill per protected instance and by stored data. Long retention grows quietly.'],
    traps: [
      t('A geo redundant vault restores in any region at any time.', 'Restore in the paired region needs the cross region restore setting.'),
      t('A test failover disturbs production.', 'It runs in the network you choose, beside production, while replication continues.'),
    ],
    senior: [
      q('Ransomware encrypted your servers. What makes recovery possible?', 'Backups that the compromised accounts could not delete or change, a clean network to restore into, identity recovered first, and a known point before the infection found from logs.'),
      q('How do you set retention?', 'Take the legal and business needs per data type: short frequent points for mistakes, weekly and monthly ones for late discovery, and delete at the end. Price it before promising years.'),
    ],
  },
  'azure-cert/hybrid': {
    numbers: [
      d('Largest VPN gateway throughput', '10 Gbps with VpnGw5', `${MS}/azure/vpn-gateway/about-gateway-skus`),
      i('Lead time for an ExpressRoute circuit', 'several weeks', 'It depends on the provider and site.'),
    ],
    failures: [
      f('The tunnel is up but traffic does not pass.', 'Address ranges overlap or a route or rule is missing on one side.', 'Compare learned routes on both ends and fix the ranges.'),
      f('Users cannot sign in to cloud apps when the office link drops.', 'Sign-in was passed to on premises servers that could not be reached.', 'Use password hash sync, or make the agents and servers redundant.'),
    ],
    tradeoffs: [
      c('VPN gateway', 'Quick to set up over the internet.', 'Throughput and latency vary.'),
      c('ExpressRoute', 'Private, steady and faster.', 'Higher cost, lead time and a provider.'),
    ],
    notFor: ['Do not use point to site VPN to connect whole offices. That is what site to site is for.'],
    security: ['ExpressRoute is private but not encrypted by default. Add IPsec or MACsec where the data needs it.'],
    cost: ['Gateways bill per hour even when idle, and ExpressRoute has circuit and data plans.'],
    traps: [
      t('Password hash sync sends real passwords to the cloud.', 'It sends a hash that is processed again. The password itself is not sent.'),
      t('Azure Arc moves the server into Azure.', 'The server stays where it is. Only its management appears in Azure.'),
    ],
    senior: [
      q('Design connectivity for a head office and twenty factories.', 'ExpressRoute with a VPN backup for head office, VPN for factories, a hub such as Virtual WAN for routing between them, planned address space and monitoring per link.'),
      q('How do you prove the backup link works?', 'Fail the main link on a planned day, measure the time until traffic flows again and which applications suffer, fix, and repeat each half year.'),
    ],
  },
  'azure-cert/data-design': {
    numbers: [
      d('Largest Azure SQL Hyperscale database', '128 TB', `${MS}/azure/azure-sql/database/service-tier-hyperscale`),
      i('Recovery point objective chosen for orders', '5 minutes', 'An example to design against.'),
    ],
    failures: [
      f('One tenant makes everyone slow.', 'Many databases share capacity and one takes it.', 'Set per database limits in the pool, or move the large tenant out.'),
      f('A nightly copy silently loads partial data.', 'The pipeline had no check of counts and no alert.', 'Load to a staging place, compare totals, then publish, and alert on failure.'),
    ],
    tradeoffs: [
      c('Elastic pool', 'Many small databases share capacity cheaply.', 'Noisy neighbours must be limited.'),
      c('SQL Managed Instance', 'Close to full SQL Server, so less to rewrite.', 'Higher entry price and slower to create.'),
    ],
    notFor: ['Do not choose a globally distributed database for a small single region app with joins.'],
    security: ['Use Entra authentication and private endpoints, and keep auditing on for stores with personal data.'],
    cost: ['Compare the price of idle time: serverless saves it, provisioned is cheaper when always busy.'],
    traps: [
      t('SQL Database supports every SQL Server feature.', 'Some instance features need Managed Instance or SQL Server on a VM.'),
      t('A read replica is a backup.', 'It copies changes, including wrong ones.'),
    ],
    senior: [
      q('How would you design data for a software product with 500 customers?', 'Choose between a shared database with a tenant column and a database per tenant by isolation, restore needs and size. Often many small ones in elastic pools, the few large ones apart, all created by code.'),
      q('Reports slow the order database. What are the options?', 'Read scale out replicas for light reports, or move data to an analytics store with a pipeline. Keep heavy joins away from the database that takes orders.'),
    ],
  },
  'azure-cert/app-arch': {
    numbers: [
      d('Longest event retention in Event Hubs', '90 days on Premium and Dedicated, 7 on Standard', `${MS}/azure/event-hubs/event-hubs-quotas`),
      i('Attempts before a message is set aside', '10', 'The Service Bus default delivery count.'),
    ],
    failures: [
      f('Messages are processed twice.', 'The lock ran out before the receiver finished.', 'Renew the lock or shorten the work, and make handling safe to repeat.'),
      f('A slow dependency takes down the whole app.', 'Calls wait without limits and use up all workers.', 'Set timeouts and a circuit breaker, and move side work behind a queue.'),
    ],
    tradeoffs: [
      c('Messaging between services', 'Each side can fail and scale alone.', 'Results arrive later and tracing is harder.'),
      c('Direct calls', 'Simple to read and debug.', 'One slow service slows its callers.'),
    ],
    notFor: ['Do not use an event stream for commands that need a lock, retries and a dead letter place.'],
    security: ['Give each service its own identity and only send or receive rights on what it uses.'],
    cost: ['Each broker bills differently: operations, throughput units or capacity. Choose after counting messages.'],
    traps: [
      t('A circuit breaker retries until it works.', 'It stops calling a failing service for a while so that it can recover.'),
      t('Caching needs no plan for stale data.', 'Decide how long data may be old and how it is removed.'),
    ],
    senior: [
      q('An order must be saved and announced, never one without the other. How?', 'Write the order and an outbox record in one database transaction, and let a separate process publish from the outbox. Receivers ignore repeats by message id.'),
      q('How do you handle a burst of ten times the normal load?', 'Accept into a queue, scale receivers on queue length, protect the database with a limit on concurrency, and tell the user that the work is in progress.'),
    ],
  },
  'azure-cert/migrate': {
    numbers: [
      i('Time to send 100 TB over 500 Mbps', 'about 19 days', 'Calculated at full line rate with no overhead.'),
      i('Servers in the first wave', '5 to 10'),
    ],
    failures: [
      f('The assessment suggests sizes that are far too large or small.', 'Performance data covered too short a time.', 'Collect over weeks that include peaks before deciding.'),
      f('After the move an application cannot find its database.', 'A dependency was not discovered, or names and firewall rules were not moved.', 'Use dependency mapping and test each wave end to end before cutover.'),
    ],
    tradeoffs: [
      c('Rehost to VMs', 'Quickest way out of the data centre.', 'You keep patching and the old design.'),
      c('Move to platform services', 'Less operations work.', 'Compatibility checks and changes come first.'),
    ],
    notFor: ['Do not start waves before identity, network and governance exist in the landing zone.'],
    security: ['Remove temporary migration accounts and appliances when a wave is done.'],
    cost: ['Plan for both sides to run at once, and resize after a few weeks of real use in Azure.'],
    traps: [
      t('Azure Migrate only counts servers.', 'It also assesses readiness, size and cost, and can run the migration.'),
      t('A migrated VM is automatically highly available.', 'Zones, load balancing and backup must be set up.'),
    ],
    senior: [
      q('How do you decide what goes first?', 'Pick low risk, well understood workloads with few dependencies to learn the steps, then move in groups that talk to each other, with the most critical after the process has worked several times.'),
      q('The cutover window is two hours. How do you know it is enough?', 'Rehearse with a test migration, time each step, keep replication current, write the decision point for going back, and have the owners ready to verify.'),
    ],
  },
  'azure-cert/az104-case': {
    numbers: [
      d('Score needed to pass an Azure exam', '700 or more', `${MS}/credentials/certifications/resources/study-guides/az-104`),
      d('Priority range of your NSG rules', '100 to 4096', NSG),
    ],
    failures: [
      f('A VM is unreachable although one rule allows it.', 'Another rule set on the subnet or the NIC denies it.', 'Read the effective security rules.'),
      f('A user cannot do a task you granted.', 'The role is at another scope, or the sign-in token is old.', 'Check role assignments at the resource and sign in again.'),
    ],
    tradeoffs: [
      c('Portal', 'Fast to learn and to inspect.', 'Hard to repeat and to review.'),
      c('Template or script', 'Same result every time.', 'Takes longer the first time.'),
    ],
    notFor: ['Do not give Contributor on the subscription for a job that needs one resource group.'],
    security: ['Prefer built-in roles with the least rights and assign them to groups.'],
    cost: ['Deallocate unused VMs and delete test resource groups.'],
    traps: [
      t('Contributor can give others access.', 'It manages resources but cannot assign roles.'),
      t('A moved resource changes its region.', 'Moving between groups or subscriptions does not move it to another region.'),
    ],
    senior: [
      q('What is your order of checks when a VM does not respond?', 'Power state and platform health, boot diagnostics, effective security rules and routes, then the guest firewall and service.'),
      q('How would you make daily admin work safe for a small team?', 'Groups for access, time limited admin roles, templates for new resources, locks on production, backup with tested restores and alerts that reach a person.'),
    ],
  },
  'azure-cert/az305-case': {
    numbers: [
      i('Recovery time objective for the portal', '1 hour', 'An example to design against.'),
      d('Depth of a management group tree', 'Up to six levels', MGS),
    ],
    failures: [
      f('The design meets availability and fails the audit.', 'Data location or logging rules were left out.', 'List every requirement and point each choice at one.'),
      f('The recovery plan cannot meet its time.', 'It relies on restoring backups for a target that needs a standby.', 'Match the method to the objective and test it.'),
    ],
    tradeoffs: [
      c('Zones in one region', 'Covers most failures at moderate cost.', 'A regional event still stops the service.'),
      c('Second region', 'Survives a regional event.', 'Data replication, cost and drills.'),
    ],
    notFor: ['Do not design for requirements that the case does not state.'],
    security: ['Central identity, least privilege, private access to data and secrets in Key Vault.'],
    cost: ['State the monthly cost of each resilience choice next to the outage it prevents.'],
    traps: [
      t('A higher service tier answers any availability need.', 'A tier does not protect against a region loss or a bad delete.'),
      t('Management groups replace subscriptions.', 'They group subscriptions, which still hold the resources and limits.'),
    ],
    senior: [
      q('Which decisions in a design are hardest to change later?', 'Identity and tenant layout, region and address plan, the data store and its keys. Spend review time there, and keep the rest easy to replace.'),
      q('How do you present a design with a trade off?', 'State the requirement, two options that meet it, their cost and risk, your pick and what would change your mind.'),
    ],
  },
}

/** What a candidate needs beyond the lab itself, by the id of the lesson. Numbers were read on the linked pages in December 2026. */
export const DEPTH: Record<string, Partial<Depth>> = { ...AZURE, ...AWS, ...GCP }

/** The question that each further paragraph of a lab's idea answers, in order. */
export const ASKS: Record<string, string[]> = {
  'gcp-cert/hierarchy': ['How do access rules and configuration rules travel down the tree?', 'What does a new project need before anything runs in it?'],
  'gcp-cert/billing': ['What does a budget do, and what does it not do?', 'How do you find out where the money goes?', 'Which discounts exist and what do you give up for each?'],
  'gcp-cert/cli': ['How are the commands put together, and which tool reaches what?', 'How do you act as a service account from your own machine?'],
  'gcp-cert/terraform': ['What is in the state file and how is it protected?', 'What can you use besides Terraform?'],
  'gcp-cert/vpc': ['How are packets allowed or refused?', 'How do private machines reach out, and how do projects share a network?'],
  'gcp-cert/hybrid': ['Dedicated, partner or cross-cloud interconnect: what differs?', 'How do routes get exchanged, and how are services reached privately?'],
  'gcp-cert/lb-choose': ['When is a layer 4 load balancer the right one?', 'What can stand behind a load balancer?'],
  'gcp-cert/iam-sa': ['How does a workload get an identity without a key?', 'How do workloads outside Google Cloud and on GKE sign in?'],
  'gcp-cert/secure': ['What stops valid credentials from carrying data out?', 'What is logged, and what else do regulated workloads need?'],
  'gcp-cert/ops': ['Where do log entries go?', 'Which tool answers which performance question?'],
  'gcp-cert/compute-ops': ['What do you manage yourself on GKE?', 'How is a Cloud Run release controlled?'],
  'gcp-cert/data-choose': ['Which database is built for which job?'],
  'gcp-cert/reliability': ['What are the recovery patterns and what stays available by itself?', 'How is reliability proven before an outage does it for you?'],
  'gcp-cert/migrate': ['Which tool moves servers, databases and files?', 'How do you choose what to do with each workload?'],
  'gcp-cert/ace-case': ['How do you choose between two answers that both work?'],
  'gcp-cert/pca-case': ['How should you read a case study in the exam?'],
  'aws-cert/vpc': ['What makes a subnet public or private?', 'How do security groups and network ACLs differ?', 'How can AWS services be reached without the internet?'],
  'aws-cert/route53': ['Why is an alias record used instead of a CNAME?', 'Which routing policy answers which need?', 'How do health checks and name resolution inside a VPC work?'],
  'aws-cert/hybrid': ['How are Direct Connect and VPN combined?', 'Why is peering not enough for many VPCs?', 'How do you share one service and not the whole network?'],
  'aws-cert/kms': ['Who is allowed to use a key?', 'Which kinds of keys are there, and what happens on rotation and deletion?', 'Which encryption choice belongs to which service?'],
  'aws-cert/org': ['What can a service control policy do and not do?', 'What does Control Tower set up for you?', 'How do people sign in and resources get shared across accounts?'],
  'aws-cert/threats': ['What protects against floods of traffic?', 'Which service finds which problem?', 'Where do all the findings come together?'],
  'aws-cert/observe': ['What does CloudTrail record, and for how long?', 'How are settings checked and fixed?', 'How do you find the slow or failing call?'],
  'aws-cert/dr': ['Which strategies are there, and what does each recover?', 'Which services keep a copy ready in another region?', 'How do you know the plan works?'],
  'aws-cert/ha-scale': ['How does a group decide to grow?', 'How does a database survive a failure, and how do reads scale?', 'Why put a proxy between functions and a database?'],
  'aws-cert/storage-tiers': ['Which block volume type fits which load?', 'When is a file system the right store?', 'How does data move between your site and AWS?'],
  'aws-cert/cost': ['Which work suits Spot capacity?', 'Which tools show where the money goes?', 'Which costs hide in the design?'],
  'aws-cert/ingest': ['How is data catalogued, transformed and queried?', 'How do you move data in batches and show the results?'],
  'aws-cert/deploy': ['How are releases made safe?', 'How do you operate a fleet without logging in by hand?'],
  'aws-cert/migrate': ['How is a migration discovered and planned?', 'Which tool moves what?', 'What has to be ready before the first server moves?'],
  'aws-cert/saa-case': ['What does this case ask you to achieve?', 'How do you choose between answers that all work?'],
  'aws-cert/sap-case': ['How do you read a long professional level scenario?'],
  'azure-cert/entra': ['How do groups and licences work?', 'How is sign-in protected and identity kept in step with your own directory?'],
  'azure-cert/governance': ['What can a policy do when a resource is created or changed?', 'How do locks, tags and management groups fit in?'],
  'azure-cert/shell': ['How do you sign in, choose a subscription and move data?'],
  'azure-cert/bicep': ['What does a deployment change, and how do you see it first?', 'How do you get templates from what already exists?'],
  'azure-cert/vnet': ['How are packets allowed or refused?', 'How are routes, admin access and platform services kept private?'],
  'azure-cert/dns-lb': ['Which load balancer fits which scope and layer?', 'What do you check when traffic does not arrive?'],
  'azure-cert/storage': ['Which ways of granting access are there?', 'How is the account walled off and the data protected?'],
  'azure-cert/compute': ['How does App Service run and release a web app?', 'Which service runs containers in which case?'],
  'azure-cert/monitor': ['How are logs queried and alerts raised?', 'Which tools help you find the fault?'],
  'azure-cert/backup': ['How does a failover to another region work?', 'How are databases protected?'],
  'azure-cert/hybrid': ['How are many sites joined together?', 'How do identity and servers outside Azure fit in?'],
  'azure-cert/data-design': ['When is a globally distributed database the right one?', 'How is data moved and analysed?'],
  'azure-cert/app-arch': ['What sits in front of the APIs and close to the data?', 'Where do settings and secrets live?'],
  'azure-cert/migrate': ['How are servers, databases and web apps assessed and moved?', 'How is large data moved, and how do you choose a strategy?'],
  'azure-cert/az104-case': ['How should you prepare for hands-on administrator questions?'],
  'azure-cert/az305-case': ['How should you answer a design question?'],
}
