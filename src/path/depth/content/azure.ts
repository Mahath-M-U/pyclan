import type { Depth } from '../types'
import { b, c, d, f, i, q, t } from './cloudKit'

/** What a professional needs to know about each Azure lesson, by its id. Numbers were read on the linked pages in December 2026. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'azure/iam': {
    inside: [
      b('The caller gets a token', 'A user or workload signs in to Microsoft Entra ID and receives a JSON Web Token for one audience. A managed identity gets it from the platform, with no secret in the code.', ['Claims', 'aud, oid, tid, groups'], ['Header', 'Authorization: Bearer eyJ0...']),
      b('The request reaches the resource manager or data plane', 'Management calls go through Azure Resource Manager. Data calls, such as reading a blob, go to the service itself, which also checks the token.', ['Scope', '/subscriptions/{id}/resourceGroups/rg/providers/...']),
      b('Role assignments are collected', 'All assignments for the caller and their groups at this scope and above are gathered: management group, subscription, resource group and resource.', ['Assignment', 'principal + role + scope']),
      b('Deny assignments come first', 'If a deny assignment matches the action, access is blocked, whatever the roles grant.', ['Order', 'deny before allow']),
      b('Permissions add up', 'Azure RBAC is additive. The allowed actions are the union of all roles. Actions cover management, DataActions cover data, so Owner does not by itself read blobs with Entra ID.', ['Role fields', 'Actions, NotActions, DataActions']),
      b('Conditions and logging', 'Some data roles can carry a condition on attributes. Management writes appear in the activity log, data access in resource diagnostic logs when turned on.', ['Error', 'AuthorizationFailed']),
    ],
    numbers: [
      d('Time for a role assignment to take effect', 'Up to 10 minutes', 'https://learn.microsoft.com/en-us/azure/role-based-access-control/troubleshooting'),
      d('Role assignments per subscription', '5,000', 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/azure-subscription-service-limits'),
      d('Default access token lifetime', 'Random between 60 and 90 minutes', 'https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens'),
      d('How long managed identity tokens can be cached', 'Around 24 hours', 'https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/managed-identity-best-practice-recommendations', 'So group changes can take hours to show.'),
    ],
    failures: [
      f('403 just after assigning a role.', 'The assignment has not spread yet, or the app still uses a token issued before it.', 'Wait, get a new token and retry with backoff before changing anything else.'),
      f('A managed identity added to a group still has no access.', 'Its cached token holds the old group list for hours.', 'Assign the role to the identity directly, or plan group changes well ahead.'),
      f('An Owner cannot read blob data with their sign-in.', 'Owner has management actions but no data actions.', 'Assign a data role such as Storage Blob Data Reader at the container.'),
    ],
    tradeoffs: [
      c('System assigned managed identity', 'Created and deleted with the resource, nothing to clean up.', 'Roles must be assigned again for each new resource.'),
      c('User assigned managed identity', 'Roles can be set before the workload exists and shared.', 'A separate object to own and to remove when unused.'),
      c('Role at subscription scope', 'One assignment covers everything.', 'A compromised identity reaches everything.'),
    ],
    traps: [
      t('A NotActions entry denies that action.', 'It only removes actions from that one role. Another role can still grant it.'),
      t('Azure roles and Microsoft Entra roles are the same thing.', 'Azure roles control resources. Entra roles control the directory, such as users and applications.'),
    ],
    senior: [
      q('A client secret was found in a repository. What do you do?', 'Remove that secret from the app registration, check sign-in and audit logs for its use, rotate anything it could read, then move the workload to a managed identity or workload identity federation so no secret is needed.'),
      q('How do you control access across many subscriptions?', 'Management groups with a few role assignments to Entra groups, Privileged Identity Management for time limited elevation, Azure Policy as guardrails and everything defined as code.'),
    ],
    security: ['Use Privileged Identity Management so admin rights are active only when needed.', 'Protect the break glass accounts and watch their sign-ins.'],
    cost: ['Azure RBAC is free. Conditional Access and Privileged Identity Management need paid Entra licences.'],
  },
  'azure/lb': {
    inside: [
      b('The request reaches the gateway', 'Application Gateway lives in its own subnet in one region, with a public or private frontend address.', ['Frontend', 'IP and port 443']),
      b('A listener matches', 'The listener matches port, protocol and host name, and presents the certificate to end TLS.', ['Listener', 'https, host shop.contoso.com']),
      b('The firewall inspects', 'With Web Application Firewall on, managed OWASP based rules and your own rules check the request. Detection mode only logs; prevention mode blocks.', ['Block', '403 Forbidden']),
      b('A rule picks the backend', 'Basic rules send all to one pool. Path rules split by URL. Rewrites and redirects happen here.', ['Path map', '/api/* -> apiPool']),
      b('A healthy server is chosen', 'Health probes mark each backend. Only healthy ones get traffic, with optional cookie based affinity.', ['Probe', 'GET /health']),
      b('The request is sent on', 'The backend settings give port, protocol, host header and how long to wait for an answer. The client address is passed in a header.', ['Header', 'X-Forwarded-For'], ['Timeout', '20 s by default']),
    ],
    numbers: [
      d('Default backend request timeout', '20 seconds', 'https://learn.microsoft.com/en-us/azure/application-gateway/configuration-http-settings'),
      d('Default health probe interval', '30 seconds', 'https://learn.microsoft.com/en-us/azure/application-gateway/application-gateway-probe-overview'),
      d('Instances with autoscaling', 'Up to 125', 'https://learn.microsoft.com/en-us/azure/application-gateway/application-gateway-autoscaling-zone-redundant'),
    ],
    failures: [
      f('502 Bad Gateway for every request.', 'No backend is healthy: wrong probe path or host header, an untrusted backend certificate or a network rule in the way.', 'Read the backend health view, which names the reason, and fix probe, certificate or NSG.'),
      f('Long requests fail after about 20 seconds.', 'The backend settings timeout ended them.', 'Raise the timeout or make the work asynchronous.'),
      f('Valid requests are blocked after turning on the firewall.', 'A managed rule matches legitimate input.', 'Run in detection mode first, read the logs and add narrow exclusions.'),
    ],
    traps: [
      t('Application Gateway balances traffic across regions.', 'It is regional. Global routing is Azure Front Door or Traffic Manager.'),
      t('Azure Load Balancer can route by URL path.', 'It works on TCP and UDP connections. Path routing needs Application Gateway or Front Door.'),
    ],
    senior: [
      q('How do you make a web app survive a region failure?', 'Deploy the stack in two regions, each with its own gateway, put Front Door in front with health probes, replicate data with a stated recovery point and rehearse the failover.'),
      q('Where do you end TLS, and why?', 'At the gateway to inspect and route, then TLS again to the backend if traffic must be encrypted inside the network. Keep certificates in Key Vault so renewal does not need a deployment.'),
    ],
    security: ['Restrict the backend subnet to traffic from the gateway subnet, and keep the firewall in prevention mode after tuning.'],
    cost: ['Billed per gateway hour and per capacity unit, so an idle gateway still costs money.'],
  },
  'azure/cdn': {
    inside: [
      b('The user reaches the nearest edge', 'Azure Front Door receives the connection at a point of presence close to the user and ends TLS there.', ['Endpoint', 'contoso-abc.z01.azurefd.net']),
      b('Rules and firewall run', 'The route is matched by host and path. A rules engine can rewrite or redirect, and the web application firewall can block.', ['Object', 'route, rule set, WAF policy']),
      b('The cache is checked', 'If caching is on for the route, the key uses the URL, and the query string behaviour you chose. A hit is returned from the edge.', ['Response header', 'X-Cache: TCP_HIT']),
      b('A miss picks an origin', 'The origin group chooses a healthy origin by priority, latency and weight, using health probes.', ['Probe', 'HEAD /health']),
      b('The origin answers over the Microsoft network', 'The request can go through Private Link so the origin needs no public access. Otherwise the origin checks a header that names your profile.', ['Header', 'X-Azure-FDID']),
      b('The answer is cached by its headers', 'Cache-Control sets how long. A response marked private or no-store is not stored, and Set-Cookie is removed from cacheable responses.', ['Header', 'Cache-Control: s-maxage=600']),
    ],
    numbers: [
      d('Time for a cache purge to reach all edges', 'Up to 10 minutes', 'https://learn.microsoft.com/en-us/azure/frontdoor/cache-purge'),
      d('Time kept when the origin sends no cache headers', 'Between one and three days', 'https://learn.microsoft.com/en-us/azure/frontdoor/front-door-caching'),
      i('Origin load at a 90% hit ratio', '1 request in 10 reaches the origin', 'Watch it per path.'),
    ],
    failures: [
      f('Users see old content for days.', 'The origin sent no Cache-Control and the edge chose its own duration.', 'Set max-age on the origin, use versioned file names and purge the few stable paths.'),
      f('The origin is attacked directly and skips the firewall.', 'It accepts traffic from anywhere.', 'Use Private Link, or restrict to the Front Door service tag and check the X-Azure-FDID value.'),
      f('All requests fail although the app works.', 'Health probes get something other than 200, so origins are marked unhealthy.', 'Give a cheap probe path that returns 200 without sign-in.'),
    ],
    traps: [
      t('Restricting the origin to the Front Door service tag is enough.', 'Other customers’ profiles use the same addresses. Also check the profile id header, or use Private Link.'),
      t('Front Door and Application Gateway are alternatives for the same job in every case.', 'Front Door is global at the edge. Application Gateway is regional inside your network. Some designs use both.'),
    ],
    senior: [
      q('How do you release a new frontend with no broken pages?', 'Hashed asset names cached long, a short lived HTML document, keep old assets available for a while, and purge only the HTML.'),
      q('A region’s origin is slow but not down. What happens?', 'Probes may still pass, so traffic keeps flowing. Alert on origin latency per region and lower its priority or weight, and make the probe reflect real health.'),
    ],
    security: ['Turn on the firewall with bot and rate limit rules at the edge, and require HTTPS to the origin.'],
    cost: ['Charges are a base fee plus data out and requests, and they differ between the Standard and Premium tiers.'],
  },
  'azure/apigw': {
    inside: [
      b('A call arrives at the gateway', 'API Management publishes APIs made of operations. The URL picks the API and operation, grouped into products.', ['Header', 'Ocp-Apim-Subscription-Key']),
      b('Inbound policies run', 'Policies in XML apply from global to product, API and operation level. They check keys and tokens, limit rates and rewrite requests.', ['Policy', 'validate-jwt, rate-limit-by-key']),
      b('A limit may stop it', 'When a rate limit is exceeded the caller gets 429. A quota over its period gives 403.', ['Response', '429 Too Many Requests']),
      b('The backend is called', 'The gateway forwards the call, can add credentials from its managed identity and waits for the headers up to a timeout.', ['Policy', 'forward-request timeout']),
      b('Outbound policies shape the answer', 'Responses can be transformed, cached or stripped of internal headers. Errors run the on-error section.', ['Sections', 'inbound, backend, outbound, on-error']),
    ],
    numbers: [
      d('Default wait for backend response headers', '300 seconds', 'https://learn.microsoft.com/en-us/azure/api-management/forward-request-policy'),
      d('Timeouts above this may not be honoured', '240 seconds', 'https://learn.microsoft.com/en-us/azure/api-management/forward-request-policy', 'Idle connections can be dropped by the network.'),
      i('Added latency of a few simple policies', 'a few milliseconds', 'Token checks with a cached key set are cheap; calls to other services are not.'),
    ],
    failures: [
      f('401 for tokens that look valid.', 'The audience or issuer in validate-jwt does not match what the token carries.', 'Decode the token, compare aud and iss and use the metadata URL of the right tenant and version.'),
      f('Partners are throttled together.', 'The rate limit counts per gateway or one shared key.', 'Count by subscription or a token claim with rate-limit-by-key.'),
      f('The backend can be called without the gateway.', 'It has a public address and no check of who calls.', 'Require the gateway’s managed identity token or client certificate, or make the backend private.'),
    ],
    tradeoffs: [
      c('Consumption tier', 'No fixed cost and scales by itself.', 'Cold starts and fewer features.'),
      c('Dedicated tiers', 'Predictable capacity, networking and more policies.', 'Billed per unit whether used or not.'),
    ],
    traps: [
      t('A subscription key authenticates the user.', 'It identifies a subscription for metering and access to a product. Use OAuth tokens for user identity.'),
      t('rate-limit counters are exact across all gateway units.', 'Limits are approximate in a distributed gateway, so leave headroom before a hard backend limit.'),
    ],
    senior: [
      q('How do you manage many APIs from many teams?', 'APIs and policies as code, one pipeline per team, shared policy fragments, products per audience, versions and revisions for change, and central logging with correlation ids.'),
      q('How do you shield a fragile legacy backend?', 'Rate limits and concurrency limits at the gateway, caching for reads, a circuit breaker on the backend entity, and a queue for writes that can wait.'),
    ],
    security: ['Keep secrets in named values backed by Key Vault, and do not trace requests that carry personal data in production.'],
    cost: ['The tier sets the price more than traffic does. Check which features force the dearer tiers before choosing.'],
  },
  'azure/run': {
    inside: [
      b('Ingress receives the call', 'The environment’s HTTP ingress ends TLS and finds the app by its host name. Ingress can be external or internal only.', ['FQDN', 'app.env-hash.region.azurecontainerapps.io']),
      b('Optional sign-in runs beside the app', 'Built-in authentication runs as a sidecar on each replica and can refuse the request before your code.', ['Header', 'X-MS-CLIENT-PRINCIPAL-ID']),
      b('Traffic is split by revision', 'A change to the template makes a new revision. In multiple revision mode you give each a weight.', ['Revision', 'app--v7'], ['Weights', '90 / 10']),
      b('KEDA decides the replica count', 'Rules on HTTP concurrency, queue length or other sources add replicas. With a minimum of zero the app can stop entirely.', ['Rule', 'http concurrentRequests']),
      b('A replica starts and serves', 'The image is pulled, probes check it and then it gets traffic. It can use a managed identity and Dapr sidecars.', ['Probes', 'startup, liveness, readiness']),
      b('Scale in and shutdown', 'After a cool down, extra replicas get SIGTERM and then SIGKILL.', ['Signal', 'SIGTERM, 30 s, SIGKILL']),
    ],
    numbers: [
      d('HTTP request timeout at ingress', '240 seconds', 'https://learn.microsoft.com/en-us/azure/container-apps/ingress-overview'),
      d('Maximum replicas per revision', '10 by default, up to 1,000', 'https://learn.microsoft.com/en-us/azure/container-apps/scale-app'),
      d('Polling and cool down of scale rules', '30 and 300 seconds by default', 'https://learn.microsoft.com/en-us/azure/container-apps/scale-app'),
      d('Time from SIGTERM to SIGKILL', '30 seconds', 'https://learn.microsoft.com/en-us/azure/container-apps/application-lifecycle-management'),
    ],
    failures: [
      f('A revision shows as failed and never gets traffic.', 'The image cannot be pulled, the target port is wrong or probes fail.', 'Read system and console logs, check registry identity and the ingress target port.'),
      f('A queue worker never scales up from zero.', 'The scale rule has wrong credentials or metadata, so no metric is read.', 'Check the scaler authentication and the threshold, and test with messages waiting.'),
      f('Long uploads are cut at four minutes.', 'The ingress timeout.', 'Upload straight to Blob Storage with a SAS and process in the background.'),
    ],
    traps: [
      t('With no scale rule an app still scales on CPU.', 'The default rule is HTTP. An app without ingress and without rules can stay at zero.'),
      t('Container Apps gives you the Kubernetes API.', 'It runs on Kubernetes but does not expose it. Full API access points to AKS.'),
    ],
    senior: [
      q('How do you reduce cold starts without paying for peak all day?', 'A small minimum replica count, small images, quick start up, a lower concurrency threshold so scaling starts earlier and a schedule rule that raises the minimum before known peaks.'),
      q('Container Apps, App Service, Functions or AKS?', 'Functions for event handlers, App Service for a classic web app, Container Apps for containers with event scaling and no cluster care, AKS when you need Kubernetes itself. Name the requirement that decides it.'),
    ],
    security: ['Pull images with a managed identity, keep secrets as Key Vault references and use internal ingress for back end services.'],
    cost: ['Consumption profiles bill per vCPU and memory second plus requests. Idle replicas are billed at a lower rate, zero replicas cost nothing.'],
  },
  'azure/functions': {
    inside: [
      b('A trigger fires', 'HTTP calls arrive directly. For queues, topics, blobs or timers, the platform watches the source and starts the function with the data.', ['Attribute', 'HttpTrigger, ServiceBusTrigger']),
      b('The scale controller adds instances', 'It reads the backlog and the per instance concurrency to decide how many instances are needed.', ['Setting', 'per-instance concurrency']),
      b('An instance starts if none is ready', 'The host loads the language worker and your code. Always ready instances on Flex Consumption avoid this for chosen functions.', ['Setting', 'always ready: 2']),
      b('Bindings connect the data', 'Input and output bindings read and write other services without client code. A managed identity can be used in place of connection strings.', ['File', 'host.json, function settings']),
      b('The function runs under a timeout', 'The language worker runs it. Over the limit, the execution fails and the worker restarts.', ['Setting', 'functionTimeout']),
      b('The trigger settles the message', 'On success the message is completed. On failure it is retried, and after the limit it goes to a poison or dead-letter queue.', ['Queue', 'name-poison']),
    ],
    numbers: [
      d('Longest wait for an HTTP response', '230 seconds, whatever the timeout says', 'https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale'),
      d('Flex Consumption scale out', 'Up to 1,000 instances', 'https://learn.microsoft.com/en-us/azure/azure-functions/flex-consumption-plan'),
      d('Default instance size on Flex Consumption', '2,048 MB, also 512 MB and 4,096 MB', 'https://learn.microsoft.com/en-us/azure/azure-functions/flex-consumption-plan'),
    ],
    failures: [
      f('HTTP callers get 502 after about four minutes while the work continues.', 'The front load balancer stopped waiting.', 'Return 202 with a status URL, for example with Durable Functions.'),
      f('Messages are processed twice.', 'The lock expired or the instance restarted before completion.', 'Make the handler idempotent and keep work shorter than the lock, or renew it.'),
      f('The database is overwhelmed when a backlog is drained.', 'Many instances each process many messages at once.', 'Limit maximum instances and concurrency, and reuse one client per instance.'),
    ],
    traps: [
      t('Raising functionTimeout allows HTTP calls of any length.', 'The response limit for HTTP triggers stays, whatever the plan.'),
      t('Each function scales alone on every plan.', 'On Consumption a function app scales as one unit. Flex Consumption scales groups of functions separately.'),
    ],
    senior: [
      q('Build a process that waits for a human approval for two days.', 'A Durable Functions orchestration that waits for an external event with a durable timer. Orchestrator code must be deterministic, and activities must be safe to repeat.'),
      q('Which hosting plan and why?', 'Flex Consumption for spiky load with scale to zero and network support, Premium for warm instances and long runs, Dedicated or Container Apps when you already run them. Say what latency and timeout need decided it.'),
    ],
    security: ['Function keys are shared secrets, not user sign-in. Use Entra authentication for real callers.'],
    cost: ['Watch executions, GB-seconds and always ready instances, and the storage account and logs that come with every app.'],
  },
  'azure/gke': {
    inside: [
      b('You send the wanted state', 'kubectl talks to the managed API server. Sign-in can use Microsoft Entra ID, and Kubernetes or Azure RBAC decides what you may do.', ['Call', 'az aks get-credentials']),
      b('Controllers and scheduler act', 'Deployments create pods, and the scheduler places them on nodes of a node pool that has room.', ['Event', 'FailedScheduling']),
      b('The cluster autoscaler adds nodes', 'When pods are pending for lack of room it grows the pool’s scale set, and removes nodes that are underused.', ['Object', 'node pool, VM scale set']),
      b('Networking gives pods addresses', 'The network plugin decides whether pods take subnet IPs or an overlay range, which limits how large the cluster can grow.', ['Plugin', 'Azure CNI, Overlay']),
      b('Pods get Azure identity', 'With Workload ID, a service account token is exchanged for an Entra token through the cluster’s OIDC issuer.', ['Annotation', 'azure.workload.identity/client-id']),
      b('Upgrades replace nodes', 'The control plane moves first, then node pools. Surge nodes are added, old ones drained and removed.', ['Setting', 'max surge']),
    ],
    numbers: [
      d('API server uptime with a paid tier', '99.95% with availability zones, 99.9% without', 'https://learn.microsoft.com/en-us/azure/aks/free-standard-pricing-tiers', 'The Free tier has no SLA.'),
      d('Nodes per cluster', '5,000 with scale sets and Standard load balancer', 'https://learn.microsoft.com/en-us/azure/aks/quotas-skus-regions'),
      d('Default maximum pods per node', '110 from the CLI, up to 250', 'https://learn.microsoft.com/en-us/azure/aks/quotas-skus-regions'),
    ],
    failures: [
      f('Pods stay Pending although node quota looks fine.', 'vCPU quota of the VM family is used up, or the subnet has no free addresses.', 'Check the autoscaler events, request quota or use overlay networking.'),
      f('AADSTS errors from a pod using Workload ID.', 'The federated credential does not match the namespace and service account name.', 'Fix the subject on the identity and restart the pod.'),
      f('An upgrade fails while draining a node.', 'A disruption budget does not allow any pod to be moved.', 'Add replicas or relax the budget.'),
    ],
    traps: [
      t('Kubernetes Secrets are encrypted so that only the app can read them.', 'Anyone with rights to read them in the namespace can. Use Key Vault with the Secrets Store CSI driver for real secrets.'),
      t('Zones can be added to an existing node pool.', 'Zones are chosen when the node pool is created. Make a new pool and move the work.'),
    ],
    senior: [
      q('How do you design a multi tenant cluster?', 'Namespaces with RBAC and quotas, network policies, pod security admission, separate node pools for untrusted work, one identity per workload and, for strong isolation, separate clusters.'),
      q('How do you recover a lost cluster?', 'Rebuild from infrastructure and GitOps code, restore persistent data from backup, keep state outside the cluster where possible and rehearse the whole path.'),
    ],
    security: ['Use a private cluster or authorized IP ranges, and turn off local accounts so sign-in goes through Entra.'],
    cost: ['Nodes are the bill. Right size requests, use Spot pools for tolerant work and stop non production clusters.'],
  },
  'azure/gce': {
    inside: [
      b('A deployment creates the parts', 'A VM is several resources: the machine, its disks, a network interface and perhaps a public IP. Resource Manager creates them in order.', ['State', 'Creating']),
      b('A host is allocated', 'Azure finds hardware of the chosen size in the region or zone.', ['Error', 'AllocationFailed']),
      b('The guest boots and is configured', 'The image starts, then cloud-init or VM extensions set it up.', ['State', 'Running']),
      b('The VM asks about itself', 'The Instance Metadata Service gives facts and managed identity tokens without any secret.', ['Address', '169.254.169.254'], ['Header', 'Metadata: true']),
      b('Maintenance is announced', 'Scheduled Events tell the guest about a coming reboot, redeploy or eviction so it can prepare.', ['EventType', 'Reboot, Redeploy, Preempt']),
      b('Stop and deallocate differ', 'A VM stopped from inside the guest still holds the hardware and is billed. A deallocated VM is not billed for compute; disks still are.', ['State', 'Stopped (deallocated)']),
    ],
    numbers: [
      d('Eviction notice for Spot VMs', '30 seconds', 'https://learn.microsoft.com/en-us/azure/virtual-machines/spot-vms'),
      d('Notice for a scheduled reboot event', '15 minutes to approve', 'https://learn.microsoft.com/en-us/azure/virtual-machines/linux/scheduled-events'),
      i('Instances to survive one zone of three', 'run at most two thirds busy', 'So the others can absorb the load.'),
    ],
    failures: [
      f('AllocationFailed when starting a deallocated VM.', 'The zone or cluster has no capacity for that size now.', 'Retry later, choose another size or zone, or reserve capacity for what must start.'),
      f('A scale set keeps replacing instances.', 'Automatic repair acts before the app is ready.', 'Set the grace period longer than start up and probe a real health path.'),
      f('The disk is the bottleneck although CPU is low.', 'The disk tier or the VM size caps IOPS and throughput.', 'Compare both caps and change the smaller one.'),
    ],
    traps: [
      t('An availability set protects against a datacenter zone failure.', 'It spreads VMs across racks and update domains inside one datacenter. Zones are what protect against a datacenter loss.'),
      t('Shutting down from inside the operating system stops the bill.', 'The VM stays allocated. Deallocate it through Azure.'),
    ],
    senior: [
      q('How do you patch a large fleet safely?', 'Build images in a gallery, roll a scale set with health checks in batches, start with a canary and keep the previous image for rollback.'),
      q('Lift and shift or replatform this application?', 'Lift and shift for speed and low change, then measure. Replatform when the VM brings cost or risk that a managed service removes. Give the migration order and the rollback.'),
    ],
    security: ['No public IPs: use Bastion or just-in-time access, and a managed identity in place of stored keys.'],
    cost: ['Reservations or savings plans for the steady base, Spot for batch, auto shutdown for development machines.'],
  },
  'azure/storage': {
    inside: [
      b('A request names account, container and blob', 'The call goes to the storage account’s endpoint with an Entra token, a shared access signature or an account key.', ['URL', 'https://acct.blob.core.windows.net/reports/q4.pdf']),
      b('Access is checked', 'For Entra tokens a data role on the account or container is needed. A SAS carries its own rights and expiry in the URL.', ['Role', 'Storage Blob Data Contributor'], ['SAS', 'sp=r&se=...&sig=...']),
      b('Large blobs go in blocks', 'Blocks are uploaded in parallel and then committed with a block list. Uncommitted blocks are not visible.', ['Calls', 'Put Block, Put Block List']),
      b('Copies are made by redundancy', 'LRS keeps three copies in one datacenter, ZRS spreads across zones, and the geo options copy to a second region afterwards.', ['SKU', 'LRS, ZRS, GRS, GZRS']),
      b('ETags protect updates', 'Each version has an ETag. A write with If-Match fails when someone else changed the blob first.', ['Header', 'If-Match: "0x8DC..."'], ['Error', '412 Precondition Failed']),
      b('Events and lifecycle follow', 'A created or deleted blob raises an Event Grid event. Lifecycle rules move blobs to cooler tiers or delete them.', ['Event', 'Microsoft.Storage.BlobCreated']),
    ],
    numbers: [
      d('Largest block blob', 'About 190.7 TiB', 'https://learn.microsoft.com/en-us/azure/storage/common/scalability-targets-standard-account'),
      d('Request rate for one blob', 'Up to 5,500 reads a second', 'https://learn.microsoft.com/en-us/azure/storage/common/scalability-targets-standard-account'),
      d('Minimum days in cool, cold and archive', '30, 90 and 180', 'https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview'),
      d('Standard rehydration from archive', 'May take up to 15 hours', 'https://learn.microsoft.com/en-us/azure/storage/blobs/archive-rehydrate-overview', 'For blobs under 10 GB.'),
    ],
    failures: [
      f('403 AuthorizationPermissionMismatch for a signed in user.', 'They have a management role but no blob data role.', 'Assign a data role on the container and wait for it to apply.'),
      f('A SAS link stopped working or cannot be revoked.', 'It expired, or it was signed with the account key and only rotating the key ends it.', 'Use short lived user delegation SAS, or a stored access policy you can remove.'),
      f('503 ServerBusy during a heavy load.', 'One partition or the account passed its rate target.', 'Back off, spread blob names and use more accounts for very high load.'),
    ],
    traps: [
      t('GRS lets you read from the second region at any time.', 'Reading the secondary needs RA-GRS or RA-GZRS. Plain GRS is readable only after failover.'),
      t('An archived blob can be read directly.', 'It must first be rehydrated to an online tier, which takes hours.'),
      t('Geo replication loses no data.', 'It is asynchronous, so the last writes can be lost in a region failure.'),
    ],
    senior: [
      q('How do you protect against deletion by mistake or by an attacker?', 'Blob and container soft delete, versioning, immutability policies for records, resource locks on the account, no account key access and backup to a separate vault.'),
      q('Design uploads of large videos from browsers.', 'The server checks the user and issues a short user delegation SAS for one blob. The browser uploads blocks in parallel with retries, and the created event starts processing.'),
    ],
    security: ['Turn off shared key access and anonymous blob access where you can, and use private endpoints for internal data.'],
    cost: ['Early deletion fees, retrieval and per operation charges matter as much as the price per GB.'],
  },
  'azure/files': {
    inside: [
      b('A share in a storage account', 'You create a file share and reach it over SMB or, on premium shares, NFS, through a public or private endpoint.', ['Path', '\\\\acct.file.core.windows.net\\share']),
      b('The client signs in', 'SMB can use the storage account key or identity based access with Kerberos from Active Directory or Entra.', ['Protocol', 'SMB 3.x'], ['Port', '445']),
      b('Permissions are checked twice', 'An Azure role decides access to the share, then Windows file permissions decide per folder and file.', ['Role', 'Storage File Data SMB Share Contributor']),
      b('File calls cross the network', 'Opens, reads and locks are sent to the service, which keeps them consistent for all clients.', ['Lock', 'SMB share modes and leases']),
      b('Snapshots and sync', 'Share snapshots keep point in time copies. Azure File Sync caches a share on Windows servers.', ['Feature', 'snapshot, File Sync']),
    ],
    numbers: [
      d('Largest share capacity, by share type', 'From 100 TiB up to 256 TiB', 'https://learn.microsoft.com/en-us/azure/storage/files/storage-files-scale-targets'),
      d('Port SMB uses', 'TCP 445, often blocked by internet providers', 'https://learn.microsoft.com/en-us/azure/storage/files/storage-files-networking-overview'),
      i('Copying 100,000 small files', 'dominated by per file round trips', 'Parallel copy tools help far more than bandwidth.'),
    ],
    failures: [
      f('Mounting from the office fails with system error 53.', 'Port 445 is blocked on the way.', 'Use a VPN or ExpressRoute with a private endpoint.'),
      f('Access is denied although the user can see the share.', 'The share role or the NTFS permissions do not allow the file.', 'Check both layers and the Kerberos setup.'),
      f('The application is slow and requests are throttled.', 'The share passed its IOPS or throughput target.', 'Provision more performance or use a premium share, and spread load across shares.'),
    ],
    traps: [
      t('Azure Files and Blob Storage can be swapped freely.', 'One gives file semantics over SMB or NFS, the other objects over HTTP. Software that needs paths and locks wants files.'),
      t('Snapshots protect against losing the storage account.', 'They live in the same account. Use Azure Backup and a resource lock.'),
    ],
    senior: [
      q('Move a company file server to Azure with little disruption.', 'Azure File Sync to copy while users keep working, map permissions and identity, move the namespace, then keep a local cache where latency needs it. Test line of business apps that lock files.'),
      q('How do you keep shares available in a region failure?', 'Choose zone or geo redundancy for the share type, state the recovery point, script the failover and remember that clients must reconnect.'),
    ],
    security: ['Prefer identity based access to the account key, which grants everything, and require encryption in transit.'],
    cost: ['Provisioned models bill for reserved size and performance even when empty.'],
  },
  'azure/sql': {
    inside: [
      b('The app connects', 'It opens a TLS connection to the server name, with a password or an Entra token. A built-in PgBouncer can share connections.', ['Port', '5432, or 6432 through PgBouncer']),
      b('PostgreSQL checks access', 'The server authenticates the role and then applies table and row level rights. Azure roles manage the server, not the data.', ['Error', '28P01 invalid_password']),
      b('A write goes to the log', 'The change is written to the write-ahead log, and pages are updated in memory.', ['Log', 'WAL']),
      b('A standby confirms the commit', 'With high availability, commit waits until the log is stored on the standby too.', ['Mode', 'zone-redundant or zonal']),
      b('Failover moves the name', 'If the primary fails, the standby is promoted and the same server name points to it. Clients reconnect.', ['Time', '60 to 120 seconds']),
      b('Backups and replicas', 'Snapshots plus archived log give point in time restore to a new server. Read replicas copy asynchronously.', ['Restore', 'to a chosen time']),
    ],
    numbers: [
      d('Zone redundant failover time', '60 to 120 seconds, no data loss', 'https://learn.microsoft.com/en-us/azure/postgresql/high-availability/concepts-high-availability'),
      d('Backup retention', '7 days by default, up to 35', 'https://learn.microsoft.com/en-us/azure/postgresql/backup-restore/concepts-backup-restore'),
      d('Recovery point for point in time restore', 'Up to five minutes', 'https://learn.microsoft.com/en-us/azure/postgresql/backup-restore/concepts-backup-restore'),
      d('Read replicas per primary', 'Up to five', 'https://learn.microsoft.com/en-us/azure/postgresql/read-replica/concepts-read-replicas'),
    ],
    failures: [
      f('"remaining connection slots are reserved".', 'Too many app instances each hold a pool, and the limit depends on the server size.', 'Use PgBouncer in transaction mode and smaller pools.'),
      f('Prepared statements or session settings behave oddly after adding a pooler.', 'Transaction pooling gives each transaction a different server connection.', 'Avoid session state, or use session mode for that workload.'),
      f('The server stops accepting writes.', 'Storage is nearly full, often from an inactive replication slot keeping the log.', 'Turn on storage autogrow, alert on usage and drop unused slots.'),
    ],
    traps: [
      t('The high availability standby can take read traffic.', 'It serves no queries. Use read replicas for reads.'),
      t('Restoring puts the data back into the same server.', 'Restore creates a new server, so plan the switch or the copy back.'),
    ],
    senior: [
      q('A migration must move 2 TB with minutes of downtime.', 'Load the base copy, keep it in step with logical replication, check row counts and sequences, rehearse, then stop writes, let it drain and switch. Keep the old side as the way back.'),
      q('Query latency doubled overnight. Where do you look?', 'Recent deploys, query store for changed plans, missing statistics or bloat, locks, connection count and storage throughput limits. Fix the cause before scaling.'),
    ],
    security: ['Use private access, Entra authentication and require TLS.'],
    cost: ['High availability doubles compute and storage. Burstable sizes suit development, not steady production load.'],
  },
  'azure/firestore': {
    inside: [
      b('A request names a partition key', 'The SDK sends the operation to the account with a key or an Entra token. The partition key value decides where the item lives.', ['Path', 'dbs/shop/colls/orders/docs'], ['Field', '/customerId']),
      b('It is routed to a partition', 'The key is hashed to a physical partition. All items with one key value form a logical partition.', ['Unit', 'logical and physical partition']),
      b('The cost is counted in request units', 'Every operation is charged in RUs from the throughput you provision or pay for. Over the limit you get 429 with a wait time.', ['Headers', 'x-ms-request-charge, x-ms-retry-after-ms']),
      b('Replicas commit the write', 'The write is stored by a majority of replicas in the region, and replicated to other regions by the consistency level.', ['Levels', 'Strong to Eventual']),
      b('Session tokens keep your own reads', 'With Session consistency a token in each response lets the same client read what it wrote.', ['Header', 'x-ms-session-token']),
      b('The change feed records it', 'Changes can be read in order within a partition key, for projections and events.', ['Feature', 'change feed']),
    ],
    numbers: [
      d('Cost of a point read of a 1 KB item', '1 request unit', 'https://learn.microsoft.com/en-us/azure/cosmos-db/request-units'),
      d('Largest item', '2 MB', 'https://learn.microsoft.com/en-us/azure/cosmos-db/concepts-limits'),
      d('Storage per logical partition', '20 GB', 'https://learn.microsoft.com/en-us/azure/cosmos-db/concepts-limits'),
      d('Throughput per partition', '10,000 RU a second', 'https://learn.microsoft.com/en-us/azure/cosmos-db/concepts-limits'),
      d('Operations in one transactional batch', '100', 'https://learn.microsoft.com/en-us/azure/cosmos-db/transactional-batch'),
    ],
    failures: [
      f('429 errors while total provisioned throughput looks unused.', 'One partition key is hot and each partition gets only its share.', 'Choose a key with many values and even traffic, or use a hierarchical key.'),
      f('A query is slow and costs many RUs.', 'It does not filter on the partition key, so it fans out to all partitions.', 'Add the key to the query or keep a second container shaped for that read.'),
      f('A user does not see their own update from another service.', 'The second client has no session token.', 'Pass the session token on, or use a stronger level for that read.'),
    ],
    traps: [
      t('The partition key can be changed later.', 'It is fixed for a container. Changing it means copying the data to a new one.'),
      t('Strong consistency works with multiple write regions.', 'With writes in several regions, Strong is not offered. You design for conflict resolution.'),
    ],
    senior: [
      q('Choose a partition key for orders in a shop.', 'Start from the main reads and writes. The customer id usually spreads well and keeps a customer’s orders together. Watch for very large customers, and use a hierarchical key with order or month if needed.'),
      q('How do you cut RU cost?', 'Point reads in place of queries, smaller items, an indexing policy without unused paths, fewer cross partition queries, and autoscale set from real peaks.'),
    ],
    security: ['Use Entra data plane roles and turn off key access where possible.'],
    cost: ['Provisioned throughput bills each hour per RU, used or not. Serverless suits low and spiky load.'],
  },
  'azure/memorystore': {
    inside: [
      b('A client connects with TLS', 'The instance has a host name. Clients sign in with Entra ID or an access key, and private endpoints keep traffic inside the network.', ['Port', '10000']),
      b('A clustering policy routes keys', 'The data is split across shards. With the OSS policy the client learns the slots; with the Enterprise policy one endpoint forwards for it.', ['Policies', 'OSS, Enterprise, Non-clustered']),
      b('A command runs in memory', 'Each shard is its own Redis process, so several cores work at once and one slow command delays only its shard.', ['Commands', 'GET, SET ... EX']),
      b('A replica receives it', 'With high availability the primary answers at once and copies to the replica asynchronously.', ['Replication', 'asynchronous']),
      b('Eviction keeps room', 'When memory is full the eviction policy drops keys. Part of memory is needed for the server itself.', ['Setting', 'eviction policy']),
      b('Failover promotes the replica', 'If a node fails the replica takes over. Clients see a short break and must reconnect.', ['Event', 'failover']),
    ],
    numbers: [
      d('Retirement of Azure Cache for Redis Basic, Standard and Premium', 'September 30, 2028', 'https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/retirement-faq', 'New designs use Azure Managed Redis.'),
      i('A 95% hit ratio', '1 request in 20 reaches the database', 'At 80% the database sees four times more.'),
    ],
    failures: [
      f('CROSSSLOT errors after moving to a clustered instance.', 'A command touches keys on different shards.', 'Group related keys with a hash tag or change the access pattern.'),
      f('Timeouts while server load is high.', 'Large values or commands that scan many keys block a shard.', 'Split values, use SCAN and add shards or a larger size.'),
      f('The database is overwhelmed after maintenance.', 'Clients failed over badly or the cache came back empty.', 'Retry with backoff, warm important keys and limit database concurrency.'),
    ],
    traps: [
      t('A cache with a replica can be the system of record.', 'Replication is asynchronous and data can be lost. Keep the truth in a database.'),
      t('Code for the older service works unchanged on Azure Managed Redis.', 'Host names, port and clustering behaviour differ, so test before migrating.'),
    ],
    senior: [
      q('How do you stop a stampede on one popular key?', 'Refresh before expiry, let one caller rebuild under a short lock while others get the old value, and add random spread to expiry times.'),
      q('How do you plan the move off the retiring tiers?', 'List instances and features used, check client library support for clustering and TLS, run both, move traffic by configuration and watch hit ratio and latency.'),
    ],
    security: ['Use Entra authentication, disable access keys where possible and use a private endpoint.'],
    cost: ['Billed by size and hours. Replicas about double it, so drop them only for caches you can lose.'],
  },
  'azure/bigquery': {
    inside: [
      b('A client connects with SQL', 'Tools use the warehouse’s TDS endpoint with Microsoft Entra sign-in, so SQL Server drivers work.', ['Port', '1433'], ['Language', 'T-SQL']),
      b('Permissions are checked', 'Workspace roles give broad access. SQL grants, row level security and column security narrow it.', ['Statement', 'CREATE SECURITY POLICY']),
      b('The query is planned and spread', 'The engine builds a distributed plan and assigns parts to compute nodes, with no cluster to size.', ['Step', 'distributed plan']),
      b('Delta files in OneLake are read', 'Tables are stored as Parquet files with a transaction log. Only needed columns and file parts are read.', ['Format', 'Delta Parquet']),
      b('Transactions see a snapshot', 'All transactions use snapshot isolation. Two that change the same table can conflict and one is rolled back.', ['Isolation', 'snapshot']),
      b('Usage is charged to the capacity', 'The work uses capacity units. Short bursts are smoothed over time, and long overuse leads to throttling.', ['Unit', 'CU'], ['Smoothing', 'up to 24 hours']),
    ],
    numbers: [
      d('Overage allowed before throttling starts', '10 minutes of future capacity', 'https://learn.microsoft.com/en-us/fabric/enterprise/throttling'),
      d('Window over which usage is spread', 'Up to 24 hours of 30 second timepoints', 'https://learn.microsoft.com/en-us/fabric/enterprise/throttling'),
      i('Scan saved by selecting 5 of 50 columns', 'about 90% of the bytes', 'Columnar storage reads only what you name.'),
    ],
    failures: [
      f('All reports slow down or are rejected in the afternoon.', 'A heavy job used more capacity units than the capacity has, and throttling began.', 'Find it in the capacity metrics app, move or tune it, or scale the capacity.'),
      f('A load fails with a write conflict.', 'Two transactions changed the same table at once.', 'Serialize writers per table and retry the failed one.'),
      f('Queries get slower after many small loads.', 'The table is made of many small files.', 'Load in larger batches and let compaction run.'),
    ],
    traps: [
      t('Snapshot isolation means writers never conflict.', 'Readers are not blocked, but concurrent changes to one table can end in a rollback.'),
      t('Workspace access and SQL grants are one and the same.', 'A workspace role gives access to every warehouse in the workspace. Use item and SQL permissions for narrower access.'),
    ],
    senior: [
      q('Design a daily load that can be run again safely.', 'Land raw files, load into staging, merge by business key with a load id, record counts and make each step replace its own partition so a rerun gives the same result.'),
      q('How do you stop one team from starving the others?', 'Separate capacities or schedules for heavy work, monitor capacity units per item, set rules for long queries and move ad hoc exploration away from the reporting peak.'),
    ],
    security: ['Apply row level security for tenant or region separation, and test it with a user who should see nothing.'],
    cost: ['You pay for the capacity size and hours, shared by all Fabric workloads. Pausing a development capacity saves money.'],
  },
  'azure/pubsub': {
    inside: [
      b('A publisher posts an event', 'Events go to a topic endpoint in the Event Grid or CloudEvents schema, with a type, subject and data.', ['Field', 'type, source, subject']),
      b('Subscriptions filter', 'Each subscription can match event types, subject prefixes and data fields. Only matches are delivered.', ['Filter', 'subjectBeginsWith']),
      b('A webhook must first agree', 'A new endpoint has to pass a validation handshake, so events cannot be aimed at someone else’s server.', ['Header', 'WebHook-Request-Origin']),
      b('Delivery is pushed', 'Events go to functions, queues, topics or HTTPS endpoints. The handler answers success to finish.', ['Wait', '30 s for a response']),
      b('Failure is retried then set aside', 'Retries follow a growing schedule. With a dead-letter container set, undelivered events are saved there; without it they are dropped.', ['Target', 'Blob container']),
    ],
    numbers: [
      d('Wait for a response before retry', '30 seconds', 'https://learn.microsoft.com/en-us/azure/event-grid/delivery-and-retry'),
      d('How long retries go on', 'Up to 24 hours by default', 'https://learn.microsoft.com/en-us/azure/event-grid/delivery-and-retry'),
      d('Publish rate for a custom topic', '5,000 events or 5 MB a second', 'https://learn.microsoft.com/en-us/azure/event-grid/quotas-limits'),
    ],
    failures: [
      f('A new webhook subscription cannot be created.', 'The endpoint did not answer the validation handshake.', 'Handle the validation request, or route through a queue or function.'),
      f('Events are lost during an outage of the handler.', 'Retries ran out and there was no dead-letter destination.', 'Configure dead-lettering and alert on the container.'),
      f('The handler processes one event twice or out of order.', 'Delivery is at least once and order is not guaranteed.', 'Deduplicate on the event id and compare versions before applying.'),
    ],
    tradeoffs: [
      c('Push delivery to a webhook or function', 'Low delay and no polling.', 'The handler must be reachable and fast.'),
      c('Deliver into a queue first', 'A backlog absorbs spikes and outages.', 'One more service to run and pay for.'),
    ],
    traps: [
      t('Event Grid, Event Hubs and Service Bus are interchangeable.', 'Event Grid announces that something happened. Event Hubs ingests high volume streams. Service Bus carries commands that must be processed reliably.'),
      t('An event carries the full changed object.', 'It usually carries a reference and a few facts. The handler reads the current state if it needs more.'),
    ],
    senior: [
      q('Blob uploads must be processed even if the function is down for hours. Design it.', 'Event Grid to a storage queue or Service Bus, function reading from the queue, dead-lettering at both steps and a reconcile job that compares blobs with results.'),
      q('How do you stop a bad event from being retried forever?', 'Return success for events that can never work after recording them, let temporary errors fail, and watch the dead-letter store.'),
    ],
    security: ['Deliver with Entra authentication or to private queues, and restrict who may publish to the topic.'],
    cost: ['Billed per operation, so wide filters that deliver unused events cost twice: the event and the handler run.'],
  },
  'azure/tasks': {
    inside: [
      b('A sender puts a message', 'The message with body and properties goes to a queue or topic in a namespace and is stored before the send is confirmed.', ['Properties', 'MessageId, SessionId, ScheduledEnqueueTime']),
      b('Topics copy to subscriptions', 'Each subscription gets its own copy of the messages that pass its rules.', ['Rule', 'SQL or correlation filter']),
      b('A receiver locks the message', 'In peek-lock mode the message is hidden while one receiver holds the lock. Receive and delete removes it at once and can lose it.', ['Field', 'LockToken']),
      b('The receiver settles it', 'Complete removes it, abandon makes it visible again, dead-letter parks it and defer sets it aside.', ['Calls', 'complete, abandon, deadletter']),
      b('Failures move to the dead-letter queue', 'After too many deliveries, or when it expires with that setting on, the message is moved with a reason.', ['Reason', 'MaxDeliveryCountExceeded']),
      b('Sessions keep order', 'Messages with one session id go to one receiver at a time, in order.', ['Field', 'SessionId']),
    ],
    numbers: [
      d('Maximum lock duration', '5 minutes, renewable', 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/message-transfers-locks-settlement'),
      d('Default maximum delivery count', '10', 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues'),
      d('Message size in Standard tier', '256 KB', 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-quotas', 'Premium allows up to 100 MB over AMQP.'),
      d('Duplicate detection window', '10 minutes by default, up to 7 days', 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/duplicate-detection'),
    ],
    failures: [
      f('MessageLockLost when completing.', 'Processing took longer than the lock, so another receiver may already have the message.', 'Renew the lock or shorten the work, and make it idempotent.'),
      f('The dead-letter queue grows without anyone noticing.', 'Nothing reads or alerts on it.', 'Alert on its count, keep the reason and build a resubmit tool.'),
      f('Throttling errors on a busy Standard namespace.', 'The shared tier ran out of credits.', 'Back off, batch, spread across namespaces or move to Premium.'),
    ],
    traps: [
      t('Duplicate detection makes processing exactly once.', 'It drops repeated sends with the same MessageId within the window. Redelivery after a lost lock still happens.'),
      t('A queue keeps strict order without sessions.', 'Competing receivers, abandons and retries reorder work. Order needs sessions.'),
    ],
    senior: [
      q('Process payments in order per account at high volume.', 'Session id is the account, several session receivers in parallel, idempotency keys at the payment step, a plan for a stuck session and alerts on backlog age.'),
      q('What happens to messages in a region outage?', 'Depends on the setup. Zone redundancy covers a zone. For a region, use geo-replication on Premium or send to a second namespace, and know whether messages or only metadata are copied.'),
    ],
    security: ['Use Entra roles for send and receive separately, not one shared access key for all.'],
    cost: ['Standard bills per operation; Premium bills per messaging unit per hour with steady performance.'],
  },
  'azure/workflows': {
    inside: [
      b('A trigger starts a run', 'An HTTP request, a schedule or a connector event creates a run with its own id and input.', ['Object', 'trigger, run']),
      b('Actions run in order or in parallel', 'Each action calls a connector or endpoint. Its inputs and outputs are recorded.', ['Field', 'runAfter']),
      b('Connections carry identity', 'Connectors use stored connections or the workflow’s managed identity to reach services.', ['Setting', 'managed identity']),
      b('Failures follow the retry policy', 'Most connector actions retry temporary errors with a growing wait. A scope can catch failure and compensate.', ['Condition', 'runAfter: Failed, TimedOut']),
      b('Waiting costs no thread', 'Delays and webhook actions pause the run until time passes or a callback arrives.', ['Action', 'HTTP Webhook']),
      b('History shows each step', 'Stateful workflows keep inputs and outputs for later inspection and rerun. Stateless ones are faster and keep little.', ['Type', 'Stateful or Stateless']),
    ],
    numbers: [
      d('Run history retention', '90 days by default', 'https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-limits-and-config'),
      d('Default retry policy', 'Up to 4 retries at growing intervals', 'https://learn.microsoft.com/en-us/azure/logic-apps/error-exception-handling'),
      d('Message size per action', '100 MB', 'https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-limits-and-config', 'Larger content needs chunking.'),
    ],
    failures: [
      f('A record is created twice.', 'A retry repeated a create call whose first answer was lost.', 'Use an idempotency key or check before create, and adjust the retry policy.'),
      f('All runs fail one morning with authorization errors.', 'A connection’s sign-in expired or the user account behind it was disabled.', 'Use managed identities or service principals and alert on failed connections.'),
      f('Personal data is visible to anyone who can open the run.', 'Inputs and outputs are kept in history.', 'Turn on secure inputs and outputs and restrict who may read runs.'),
    ],
    tradeoffs: [
      c('Consumption plan', 'Pay per action, nothing to size.', 'Cost grows with chatty flows, fewer network options.'),
      c('Standard plan', 'Fixed compute, private networking and local development.', 'You pay for the plan when idle.'),
    ],
    traps: [
      t('Logic Apps and Durable Functions suit the same team equally.', 'Logic Apps fits connector based integration designed visually. Durable Functions fits code first orchestration.'),
      t('A failed action stops the workflow with no chance to react.', 'runAfter settings and scopes let later actions handle failure, time out and skip.'),
    ],
    senior: [
      q('Integrate an order system with an ERP that is often down.', 'Accept the order into a queue, let the workflow process with retries and a long backoff, dead-letter what fails, and give support a way to resubmit without creating duplicates.'),
      q('How do you release workflow changes safely?', 'Workflows and connections as code, parameters per environment, a test environment with sample payloads and monitoring of failed runs after release.'),
    ],
    security: ['Protect HTTP triggers with Entra or IP rules; the URL with its signature is a secret.'],
    cost: ['On Consumption each action and connector call is billed, so loops over thousands of items add up.'],
  },
  'azure/secret': {
    inside: [
      b('A vault holds versioned secrets', 'Each set of a secret makes a new version. The vault also holds keys and certificates.', ['URL', 'https://myvault.vault.azure.net/secrets/db/{version}']),
      b('The workload gets a token', 'Its managed identity asks Entra for a token for Key Vault, so no secret is needed to reach secrets.', ['Audience', 'https://vault.azure.net']),
      b('Network and access are checked', 'The vault firewall or private endpoint first, then an Azure role such as Key Vault Secrets User, or an access policy.', ['Error', '403 Forbidden']),
      b('The value is returned', 'Without a version you get the current one. With a version you get exactly that.', ['Call', 'GET secrets/{name}?api-version=...']),
      b('Apps cache references', 'App Service and Functions can show a Key Vault reference as a setting and refresh it on their own schedule.', ['Setting', '@Microsoft.KeyVault(SecretUri=...)']),
      b('Near expiry raises an event', 'Event Grid can announce it so your function creates the new credential and a new version.', ['Event', 'SecretNearExpiry']),
    ],
    numbers: [
      d('Largest secret', '25 KB', 'https://learn.microsoft.com/en-us/azure/key-vault/secrets/about-secrets'),
      d('Soft delete retention', '7 to 90 days, 90 by default', 'https://learn.microsoft.com/en-us/azure/key-vault/general/soft-delete-overview'),
      d('Refresh of App Service references after rotation', 'Within 24 hours', 'https://learn.microsoft.com/en-us/azure/app-service/app-service-key-vault-references'),
      d('How limits are counted', 'Transactions per 10 seconds, per vault and region', 'https://learn.microsoft.com/en-us/azure/key-vault/general/service-limits'),
    ],
    failures: [
      f('429 errors when many instances start.', 'Every instance reads many secrets at once from one vault.', 'Cache values, back off, and split vaults by application.'),
      f('The app still uses the old password hours after rotation.', 'The reference or cache was not refreshed.', 'Restart or trigger a refresh, and keep the old credential valid during the change.'),
      f('A vault name cannot be reused.', 'The deleted vault is still in soft delete.', 'Recover it, or purge it if protection allows.'),
    ],
    traps: [
      t('Soft delete alone stops an admin from destroying secrets for good.', 'Without purge protection a permitted user can purge. Purge protection keeps them until the retention ends.'),
      t('One shared vault for all applications is simplest and safe.', 'Roles at vault level then reach everything, and all share one request limit.'),
    ],
    senior: [
      q('Design secret rotation with no downtime.', 'Two credentials in the target system, a function on the near expiry event that changes the unused one, stores a new version, then retires the old one after clients have refreshed.'),
      q('How do you handle a region failure for Key Vault?', 'Know the service’s own failover behaviour, avoid a start up that hard fails without the vault, cache what you can, and for your own replication keep a second vault updated by pipeline.'),
    ],
    security: ['Use RBAC over access policies, turn on purge protection and send vault logs to a workspace with alerts.'],
    cost: ['Charged per operation, more for HSM protected keys. Caching reduces it.'],
  },
  'azure/gemini': {
    inside: [
      b('The request names a deployment', 'You deploy a model in a Foundry resource and call that deployment with an Entra token or a key, sending messages and tool definitions.', ['URL', '/openai/v1/responses'], ['Field', 'model: deployment name']),
      b('The content filter reads the prompt', 'A filtered prompt is refused with an error before the model runs.', ['Error', '400 content_filter']),
      b('Quota is checked', 'Each deployment has tokens per minute and requests per minute. The estimate for this request counts against it.', ['Error', '429 Too Many Requests']),
      b('The deployment type decides where it runs', 'Global, data zone or regional types differ in where data is processed, capacity and price.', ['Types', 'Global Standard, Data Zone, Regional']),
      b('Tokens are generated', 'A repeated long prefix can be served from the prompt cache. The answer can be streamed, or be a tool call.', ['Fields', 'cached_tokens, tool_calls']),
      b('The answer is filtered and returned', 'The finish reason says whether it stopped normally, hit the length limit or was filtered.', ['finish_reason', 'stop, length, content_filter']),
    ],
    numbers: [
      d('Smallest prefix that can be cached', '1,024 tokens', 'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching'),
      d('Batch price and turnaround', '50% below global standard, 24 hour target', 'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/batch'),
      d('Requests in one batch file', '100,000', 'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/batch'),
    ],
    failures: [
      f('429 although average use is far below quota.', 'Limits apply over short windows and count the requested output tokens too.', 'Lower max output tokens, smooth bursts, follow retry-after and raise quota or use provisioned throughput.'),
      f('400 content_filter on ordinary business text.', 'A category filter matched it.', 'Handle the error, review samples and adjust the filter configuration where policy allows.'),
      f('Calls fail after a model version change.', 'The deployment upgraded or the old version was retired.', 'Pin versions, watch retirement dates and test the new version before switching.'),
    ],
    traps: [
      t('Deploying in an EU resource keeps processing in the EU for any deployment type.', 'Global deployments can process anywhere. Use data zone or regional types for residency.'),
      t('Fine-tuning is how to teach the model current company facts.', 'Retrieval brings facts at question time. Fine-tuning shapes behaviour and format.'),
    ],
    senior: [
      q('Provisioned throughput or pay per token?', 'Provisioned when load is steady and latency must be predictable, with spillover to standard for peaks. Pay per token for variable load. Size from measured tokens per minute and check utilization.'),
      q('How do you ship a model upgrade safely?', 'Deploy the new version beside the old, run the evaluation set, compare quality, latency and cost, shift a share of traffic and keep the old deployment for rollback.'),
    ],
    security: ['Use managed identity and private endpoints, and keep keys out of clients.'],
    cost: ['Track tokens per feature. Output tokens cost more than input, and a smaller model for simple steps saves most.'],
  },
  'azure/embeddings': {
    inside: [
      b('Texts are sent to a deployment', 'A request holds one string or an array, sent to your embedding model deployment.', ['Call', 'POST /openai/v1/embeddings'], ['Field', 'input, dimensions']),
      b('Each text is tokenized', 'Every input has a token limit and the whole request has one too. Long documents are chunked before this step.', ['Error', '400 context length']),
      b('Quota is counted', 'Tokens count against the deployment’s tokens per minute.', ['Error', '429']),
      b('One vector per input returns', 'The vectors come back in the order sent, with the token usage.', ['Response', 'data[i].embedding, usage.total_tokens']),
      b('You store them in an index', 'Usually in Azure AI Search or a database with vector support, with the chunk text and permission fields.', ['Field type', 'Collection(Edm.Single)']),
    ],
    numbers: [
      d('Longest input', '8,192 tokens', 'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/embeddings'),
      d('Inputs per request', '2,048, with 300,000 tokens in total', 'https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/embeddings'),
      d('Default size of text-embedding-3-large', '3,072 dimensions', 'https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure', 'text-embedding-3-small: 1,536.'),
    ],
    failures: [
      f('A backfill of millions of chunks keeps hitting 429.', 'Tokens per minute are exhausted.', 'Batch inputs, limit parallel calls, follow retry-after and use the batch API or a separate deployment.'),
      f('Search fails with a dimension mismatch.', 'The index field size differs from what the model returns.', 'Match dimensions in the index and the request, and rebuild if the model changes.'),
      f('Results are relevant for English only.', 'The corpus mixes languages that were never tested.', 'Evaluate per language and add keyword search with the right analyzers.'),
    ],
    traps: [
      t('You can switch embedding model and keep the old vectors.', 'Each model has its own space. All content must be embedded again.'),
      t('Splitting text into the biggest allowed chunks is best.', 'Large chunks blur several topics into one vector and fill the prompt with noise.'),
    ],
    senior: [
      q('Large or small embedding model?', 'Measure recall on your questions for both and at shorter sizes. Weigh the gain against index memory, latency and price of re-embedding.'),
      q('How do you re-embed with no search downtime?', 'A second index or field, backfill with checkpoints, dual writes for new content, compare, then switch the query and remove the old.'),
    ],
    security: ['Vectors and stored chunks need the same access rules as the source documents.'],
    cost: ['Embed each unchanged chunk once, using a content hash. The index size is often the bigger cost.'],
  },
  'azure/vectorsearch': {
    inside: [
      b('An index schema is defined', 'Fields are marked searchable, filterable or vector, with a vector profile naming the algorithm and size.', ['Algorithm', 'HNSW or exhaustive KNN']),
      b('Documents arrive', 'Push them through the API, or let an indexer pull, chunk and embed them from a data source.', ['Objects', 'data source, skillset, indexer']),
      b('A query runs keyword and vector search', 'A hybrid query runs BM25 text search and vector search at the same time, each giving a ranked list.', ['Fields', 'search, vectorQueries']),
      b('The lists are merged', 'Reciprocal Rank Fusion combines the ranks into one list without comparing raw scores.', ['Method', 'RRF']),
      b('A semantic ranker can reorder', 'The top results are re-read by a ranking model that also returns captions.', ['Field', '@search.rerankerScore']),
      b('Filters enforce access', 'A filter on group or tenant fields limits what each user can get back.', ['Filter', "groups/any(g: search.in(g, 'a,b'))"]),
    ],
    numbers: [
      d('Results that reach the semantic ranker', 'Only the top 50', 'https://learn.microsoft.com/en-us/azure/search/semantic-search-overview'),
      d('Largest document', 'About 16 MB', 'https://learn.microsoft.com/en-us/azure/search/search-limits-quotas-capacity'),
      d('Replicas on Standard and Basic', 'Up to 12 and 3', 'https://learn.microsoft.com/en-us/azure/search/search-capacity-planning'),
      d('Replicas advised for availability', 'Two for reads, three for reads and writes', 'https://learn.microsoft.com/en-us/azure/reliability/reliability-foundry-iq'),
    ],
    failures: [
      f('New documents are missing from results.', 'The indexer is behind or failed on some items.', 'Check indexer status and errors, set a schedule and alert on failures.'),
      f('A schema change is rejected.', 'Many field attributes cannot change on an existing index.', 'Build a new index, reindex and switch an alias or setting.'),
      f('Queries are throttled or slow at peak.', 'Too few replicas for query volume, or partitions too full.', 'Add replicas for queries, partitions for size, and trim returned fields.'),
    ],
    traps: [
      t('Vector search alone finds exact part numbers and codes.', 'Exact terms are where keyword search is strong. Hybrid covers both.'),
      t('Semantic ranking can find documents the first search missed.', 'It only reorders what the first search returned.'),
    ],
    senior: [
      q('How do you stop users from seeing documents they may not?', 'Store permitted groups on each document, take the user’s groups from the token on the server and filter in the query, keep permissions synced, and test with a user who should see nothing.'),
      q('How do you improve poor retrieval?', 'Build a test set, then try chunking, hybrid, semantic ranking and query rewriting one at a time, measuring recall each time.'),
    ],
    security: ['Use Entra roles such as Search Index Data Reader and disable admin keys where possible.'],
    cost: ['Billed by search units, partitions times replicas, plus semantic ranking. Vector quantization shrinks what you need.'],
  },
  'azure/agent': {
    inside: [
      b('A conversation is opened', 'Foundry Agent Service keeps a conversation that holds the history across turns.', ['Object', 'conversation']),
      b('A response is requested', 'The call names the agent: its model, instructions and tools. A hosted agent runs your own code instead.', ['Object', 'agent, response']),
      b('The model decides', 'It answers or asks for a tool, such as search, code, a remote tool server or your function.', ['Item', 'function_call {name, arguments}']),
      b('The tool runs', 'Service side tools run in Azure. For function calling your app runs the function and sends the output back.', ['Item', 'function_call_output']),
      b('The loop repeats until an answer', 'Tool results join the conversation and the model is called again.', ['Rule', 'submit outputs before the run expires']),
      b('Traces record the run', 'Model calls, tool calls, tokens and time can be traced to Application Insights and evaluated.', ['Tool', 'tracing, evaluations']),
    ],
    numbers: [
      d('How long a run waits for tool outputs', '10 minutes from creation', 'https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/tools/function-calling'),
      i('Model calls for a task with 3 tool uses', '4', 'Each one resends the conversation.'),
    ],
    failures: [
      f('A run expires while waiting for a function result.', 'The app took too long, for example waiting for a person.', 'End the turn, ask for approval in a new turn and keep long work outside the run.'),
      f('The agent calls a tool with wrong arguments.', 'The schema and description are unclear.', 'Tighten types and descriptions, validate in code and return a helpful error.'),
      f('Cost jumps for some users.', 'Very long conversations resend all history on each step.', 'Summarize, start new conversations per task and cap steps.'),
    ],
    traps: [
      t('The agent service enforces your users’ permissions on every tool.', 'Tools run with the identity you configure. Your tool must check what this user may do.'),
      t('A content filter stops prompt injection.', 'It reduces some attacks. Least privilege tools and approval for risky actions are still needed.'),
    ],
    senior: [
      q('Prompt agent, hosted agent or your own loop?', 'A prompt agent for standard tool use with little code, a hosted agent when you need your framework and control, your own loop on the Responses API when you must own every step. Name the requirement.'),
      q('How do you release agent changes safely?', 'Version the agent definition, run scenario tests with mocked tools and attacks, compare traces and scores, release to a few users and roll back by version.'),
    ],
    security: ['Give each agent its own identity and roles, and require approval for actions that cannot be undone.'],
    cost: ['Tokens and tool usage are billed separately. Set step limits and budgets.'],
  },
  'azure/docai': {
    inside: [
      b('A document is submitted', 'The analyze call names a model, such as read, layout, invoice or a custom one, with the file or a URL.', ['Call', 'POST documentModels/{model}:analyze']),
      b('The service accepts it', 'It answers at once with an address to poll, because analysis is asynchronous.', ['Header', 'Operation-Location']),
      b('Pages are read', 'Text, layout, tables and selection marks are found, including from scans and photos.', ['Fields', 'pages, tables, paragraphs']),
      b('Fields are extracted', 'Prebuilt and custom models return named fields with values and positions.', ['Field', 'documents[0].fields.InvoiceTotal']),
      b('Confidence and position come with each', 'A score and a polygon say how sure the model is and where it was read.', ['Fields', 'confidence, boundingRegions']),
      b('Results are fetched and checked', 'You poll until it succeeds, validate the values and send doubtful ones to review.', ['Status', 'running, succeeded, failed']),
    ],
    numbers: [
      d('Largest document, paid tier', '500 MB and 2,000 pages', 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/service-limits'),
      d('Analyze requests, paid tier', '15 per second by default', 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/service-limits'),
      d('How long input and results are stored', '24 hours', 'https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/document-intelligence/data-privacy-security'),
    ],
    failures: [
      f('429 errors during a bulk run.', 'Submit or poll calls exceed the per second limits.', 'Pace submissions through a queue, poll with a growing wait and ask for a higher limit.'),
      f('Only the first two pages are analysed.', 'The resource is on the free tier.', 'Use the paid tier for real documents.'),
      f('A custom model reads one supplier badly.', 'Its layout was not in the training samples.', 'Add labelled samples, train a new version and compare before switching.'),
    ],
    traps: [
      t('Results can be fetched any time later.', 'They are kept only for a short time. Store what you need yourself.'),
      t('One custom model should cover every document type.', 'Separate models per type, with a classifier in front, are easier to keep accurate.'),
    ],
    senior: [
      q('Design an invoice pipeline with review.', 'Blob upload, event to a queue, submit and poll workers, validation against supplier and order data, a review screen for low confidence, and stored source, result and model version.'),
      q('How do you choose confidence thresholds?', 'Per field, from labelled samples, by the error cost the business accepts and the review effort it can carry. Recheck when the model or document mix changes.'),
    ],
    security: ['Use managed identity to read the blobs, private endpoints and retention rules on what you store.'],
    cost: ['Billed per page, and prebuilt and custom models cost more than plain reading. Skip blank and duplicate pages.'],
  },
  'azure/build-core': {
    inside: [
      b('The name resolves to the edge', 'DNS sends the user to Azure Front Door, which ends TLS and applies the firewall.', ['Record', 'CNAME to azurefd.net']),
      b('Static files come from the cache', 'Cached assets are answered at the edge. Other requests go to the region.', ['Header', 'X-Cache: TCP_HIT']),
      b('The app tier answers', 'Container Apps replicas serve the request and keep no user state.', ['Identity', 'managed identity']),
      b('Data is read and written', 'The app uses PostgreSQL and Blob Storage through private endpoints with data roles.', ['Network', 'private endpoint']),
      b('Slow work goes to Service Bus', 'A worker handles it later, so the request returns fast and failures can be retried.', ['Queue', 'with dead-letter']),
    ],
    numbers: [
      i('Three parts in the path at 99.9% each', 'about 99.7% together', 'Add up the whole chain before promising an SLA.'),
      i('Spare capacity to lose one of three zones', 'about one third', 'So the other two can carry the load.'),
    ],
    failures: [
      f('A slow database fills all replicas and everything times out.', 'No timeouts or limits between tiers.', 'Set timeouts, small pools and a circuit breaker, and degrade the feature.'),
      f('The private database name resolves to a public address.', 'The private DNS zone is not linked to the virtual network.', 'Link the zone and test name resolution from inside.'),
    ],
    tradeoffs: [
      c('Zone redundancy in one region', 'Survives a datacenter loss with no design change in the app.', 'A region outage still stops the service.'),
      c('Active passive across two regions', 'Recovery from a region loss.', 'Data replication lag, cost and failover drills.'),
    ],
    notFor: ['A small departmental app: App Service and one database are easier than this set of parts.'],
    security: ['Only Front Door is public. Everything behind it is private and uses managed identities.'],
    cost: ['Front Door, always on replicas and the database make a fixed floor even with no users.'],
    traps: [
      t('A service SLA means the whole application meets it.', 'The composite of all parts is lower, and your own code and deploys add more risk.'),
      t('Zone redundancy is a backup.', 'It copies mistakes too. Backups and restore tests are separate.'),
    ],
    senior: [
      q('How do you set recovery targets and meet them?', 'Ask the business for time and data loss per scenario, then choose zone redundancy, backups or a second region to match, and prove it with a restore or failover drill.'),
      q('What do you monitor first?', 'User facing error rate and latency, then saturation: database connections and CPU, queue age, replica count and throttling. Alert on symptoms, keep the causes on dashboards.'),
    ],
    links: [{ label: 'Azure Well-Architected Framework', url: 'https://learn.microsoft.com/en-us/azure/well-architected/' }],
  },
  'azure/build-ai': {
    inside: [
      b('The user is identified', 'The app signs the user in with Entra ID and reads their groups from the token.', ['Claim', 'oid, groups']),
      b('The question is embedded', 'The same embedding deployment used for the documents turns it into a vector.', ['Model', 'text-embedding-3']),
      b('Search returns permitted passages', 'Azure AI Search runs hybrid search with a filter on the user’s groups, then semantic ranking.', ['Result', 'chunks with ids']),
      b('The model writes the answer', 'The deployment gets instructions, passages and the question, and streams an answer with citations.', ['Call', 'responses, stream']),
      b('The turn is recorded', 'History is stored and traces record tokens, latency and passage ids for evaluation.', ['Store', 'conversation history']),
    ],
    numbers: [
      i('Passages per prompt', '3 to 8', 'More adds cost and noise.'),
      i('Largest part of the wait', 'the model writing the answer', 'Stream it.'),
    ],
    failures: [
      f('The answer cites a document that was deleted.', 'The indexer does not remove deleted items.', 'Use deletion detection or delete from the index on the source event.'),
      f('Answers fail at busy hours.', 'The model deployment hit its tokens per minute limit.', 'Retry with backoff, add quota or spillover and reduce tokens per request.'),
    ],
    tradeoffs: [
      c('Built-in indexer and skillset', 'Little code to ingest and chunk.', 'Less control over parsing and errors.'),
      c('Own ingestion pipeline', 'Full control of chunks, metadata and retries.', 'More to build and operate.'),
    ],
    notFor: ['Reports that need exact sums over all records: query the warehouse and let the model describe the result.'],
    security: ['Take access filters from the verified token, never from the client request.'],
    cost: ['Model tokens and search units lead the bill. Measure cost per answered question.'],
    traps: [
      t('Grounding the model on your data removes wrong answers.', 'It reduces them. Keep citations, evaluation and a way to report mistakes.'),
      t('One index without permission fields can be secured in the prompt.', 'Instructions are not access control. Filter before the model sees anything.'),
    ],
    senior: [
      q('How do you evaluate retrieval and answers apart?', 'For retrieval, whether the needed passage is in the top results. For answers, whether each claim is supported by the passages and the question is answered. Track both per release.'),
      q('What changes at a million documents?', 'Ingestion throughput and quota, index partitions, incremental updates, permission sync at scale and the cost of re-embedding. Plan an index rebuild path before you need it.'),
    ],
    links: [{ label: 'RAG with Azure AI Search', url: 'https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview' }],
  },
}
