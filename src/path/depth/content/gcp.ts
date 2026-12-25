import type { Depth } from '../types'
import { b, c, d, f, i, q, t } from './cloudKit'

/** What a professional needs to know about each Google Cloud lesson, by its id. Numbers were read on the linked pages in December 2026. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'gcp/iam': {
    inside: [
      b('A call arrives with a token', 'The caller sends an OAuth 2.0 access token or an ID token. Google checks the signature and expiry and reads which principal it stands for. No password reaches the service.', ['Header', 'Authorization: Bearer ya29...'], ['Principal', 'serviceAccount:app@PROJECT.iam.gserviceaccount.com']),
      b('The permission is named', 'Each API method needs one or more permissions, written service.resource.verb. A role is only a list of them. You never grant a single permission: you grant a role that holds it.', ['Permission', 'storage.objects.get']),
      b('Deny policies are read first', 'IAM deny policies are checked before allow policies. A matching deny rule refuses the call, whatever roles the principal holds.', ['Order', 'deny, then allow']),
      b('Allow policies add up the tree', 'IAM joins the allow policy on the resource with those on its project, folders and organization. Any one binding that holds the permission is enough. A lower level cannot remove a grant from above.', ['Policy', 'bindings[].role, members, condition']),
      b('Conditions narrow a grant', 'A binding may carry a condition written in CEL, such as a time window or a resource name prefix. It counts only when the condition is true for this request.', ['condition.expression', 'request.time < timestamp(...)']),
      b('The decision is logged', 'Cloud Audit Logs records admin changes by default. Most data reads are only recorded once you switch on Data Access logs, which is often missed until an incident.', ['Log field', 'protoPayload.authorizationInfo.granted']),
    ],
    numbers: [
      d('Time for a role change to apply', 'Typically 2 minutes, can be 7 or longer', 'https://docs.cloud.google.com/iam/docs/access-change-propagation'),
      d('Default access token lifetime for a service account', '1 hour, extendable to 12 by organization policy', 'https://docs.cloud.google.com/iam/docs/create-short-lived-credentials-direct'),
      d('Members in one allow policy', '1,500 principals', 'https://docs.cloud.google.com/iam/quotas'),
    ],
    failures: [
      f('A new grant still returns PERMISSION_DENIED.', 'Policy changes take minutes to spread, and a cached token or group membership can be older than the change.', 'Wait and retry with backoff. Do not add a wider role to make the error go away.'),
      f('A workload works on a laptop but fails when deployed.', 'The laptop used your own user credentials. The deployed service runs as its service account, which has no role on the resource.', 'Grant the role to the attached service account on the resource, and test by impersonating it.'),
    ],
    tradeoffs: [
      c('Predefined role', 'Maintained by Google as services gain permissions.', 'Often holds more permissions than one workload needs.'),
      c('Custom role', 'Holds exactly the permissions you list.', 'You must add new permissions yourself when a service or your code changes.'),
      c('Grant on the project', 'One binding covers every resource in it.', 'A leaked identity reaches all of them.'),
    ],
    traps: [
      t('A role can be taken away on a project when it was granted on the folder.', 'Allow policies are a union down the hierarchy. Only a deny policy, or removing the grant at the folder, stops it.'),
      t('A service account key file is the normal way to run code on Google Cloud.', 'Attach a service account to the resource. Outside Google Cloud, use Workload Identity Federation. Keys do not expire by themselves and are easy to leak.'),
    ],
    senior: [
      q('A service account key leaked to a public repository. What do you do, in order?', 'Disable or delete that key, then check audit logs for calls made with it and list what the account could reach. Rotate anything it could read, such as secrets. Then remove the need for keys and add the organization policy that blocks key creation.'),
      q('How do you let hundreds of projects share one access model without drift?', 'Grant groups, not people, at folder level for the common roles. Keep bindings in Terraform and review changes. Use deny policies and organization policy constraints as guardrails that project owners cannot undo.'),
      q('What limits the blast radius when one workload is taken over?', 'One service account per workload, roles on single resources instead of the project, no permission to act as other service accounts, and VPC Service Controls around data services so stolen tokens cannot copy data out of the perimeter.'),
    ],
    security: ['iam.serviceAccounts.actAs lets a principal run work as that service account. Treat Service Account User as giving away everything the account can do.', 'Switch on Data Access audit logs for stores that hold personal data.'],
    cost: ['IAM itself is free. Data Access audit logs are not: high-volume reads can create a large Cloud Logging bill, so filter or route them.'],
  },
  'gcp/lb': {
    inside: [
      b('Anycast brings the user to an edge', 'A global external Application Load Balancer has one IP address announced from many Google locations. The network carries the user to a near front end, called a Google Front End.', ['IP', 'one global forwarding rule']),
      b('TLS ends at the proxy', 'The proxy presents your certificate, ends the TLS connection and reads the HTTP request. HTTP/2 and HTTP/3 can be used by the client whatever the backend speaks.', ['Objects', 'target HTTPS proxy, SSL certificate']),
      b('The URL map picks a backend service', 'Host and path rules choose a backend service or a backend bucket. Header and query rules, rewrites and weighted splits are also set here.', ['URL map', '/api/* -> backend service api']),
      b('Policies run before the backend', 'Cloud Armor rules and Identity-Aware Proxy, if attached, can refuse the request here. A refused request never reaches your code.', ['Cloud Armor', 'deny(403) or deny(429)']),
      b('A healthy backend is chosen', 'The balancer prefers the closest region with capacity, then spreads across zones and instances by the balancing mode. Health checks remove failing endpoints. Full regions spill over to the next one.', ['Balancing mode', 'RATE, UTILIZATION or CONNECTION'], ['Health check source', '35.191.0.0/16']),
      b('The request is proxied', 'A second connection goes to the backend, carrying the client address in X-Forwarded-For. The backend service timeout bounds how long the response may take.', ['Header', 'X-Forwarded-For: client, lb'], ['Timeout', '30 s by default']),
    ],
    numbers: [
      d('Default backend service timeout', '30 seconds', 'https://docs.cloud.google.com/load-balancing/docs/backend-service', 'A slow report or a WebSocket needs a longer value.'),
      d('Source ranges of health checks and proxied traffic', '35.191.0.0/16 and 130.211.0.0/22', 'https://docs.cloud.google.com/load-balancing/docs/https', 'A firewall rule must allow them for VM and zonal NEG backends.'),
      d('Instance group or zonal NEG backends per backend service', '50', 'https://docs.cloud.google.com/load-balancing/docs/quotas'),
    ],
    failures: [
      f('502 errors right after deploying VMs, with the app running.', 'The firewall does not allow the health check ranges, so every backend is unhealthy.', 'Allow 35.191.0.0/16 and 130.211.0.0/22 to the serving port and check backend health.'),
      f('Long requests fail at about 30 seconds.', 'The backend service timeout ended the response before the app did.', 'Raise the timeout on that backend service, or return at once and do the work through a queue.'),
      f('The application sees one client address for all users.', 'It reads the TCP peer, which is the proxy, instead of the forwarded header.', 'Read X-Forwarded-For and trust only the entries the load balancer adds.'),
    ],
    traps: [
      t('A regional load balancer can fail over to another region.', 'Its backends are in one region. Cross-region failover needs a global or cross-region load balancer, or DNS steering in front of several.'),
      t('Attaching Cloud Armor protects the app even if the Cloud Run URL stays public.', 'Callers can skip the balancer through the run.app URL. Set Cloud Run ingress to internal and load balancer traffic only.'),
    ],
    senior: [
      q('One region serving a global app starts failing. What happens, and what do you have to set up first?', 'With backends in several regions under one backend service, health checks remove the bad endpoints and new requests go to the next region with capacity. You need spare capacity there, data that is readable from that region, and health checks that fail when the app is truly broken, not only when the port is closed.'),
      q('How do you release a new version to one per cent of traffic?', 'Use weighted backend services in the URL map, or header rules for testers. Watch error rate and latency per backend, then raise the weight. Keep the old backend warm so rollback is one change.'),
      q('What adds up on the bill at scale?', 'Data processed per GB and data sent to the internet dominate, not the forwarding rules. Cloud CDN for cacheable responses and compression reduce both. Sharing one balancer by host and path avoids paying for more rules.'),
    ],
    security: ['Set an SSL policy with a minimum TLS version of 1.2, and redirect port 80 to 443.', 'Use Cloud Armor rate limiting rules, so one caller cannot use all backend capacity.'],
    cost: ['Traffic that Cloud Armor blocks is cheaper than traffic that scales your backends.'],
  },
  'gcp/cdn': {
    inside: [
      b('The request reaches an edge cache', 'Cloud CDN is a switch on a backend of the external Application Load Balancer. The user connects to the nearest Google edge, which looks for a stored response before going further.', ['Enabled on', 'backend service or backend bucket']),
      b('The cache key is built', 'By default the key holds protocol, host, path and query string. Two requests with the same key get the same stored response. You can drop query parameters or add named headers and cookies.', ['Key', 'https + host + path + query']),
      b('Hit: the stored copy is sent', 'A fresh copy is returned from the edge with an Age header. The backend sees nothing, so it cannot check who asked. This is why shared caching and private data do not mix.', ['Response header', 'Age: 42'], ['Log field', 'cacheHit: true']),
      b('Miss: cache fill from the origin', 'The edge asks the backend. It stores the answer only if the status, method and headers allow it under the cache mode. Responses with Set-Cookie, private or no-store are not cached.', ['Cache mode', 'CACHE_ALL_STATIC'], ['Header', 'Cache-Control: public, max-age=3600']),
      b('Expiry and revalidation', 'After the time to live ends, the edge asks the origin again, with the stored validator. A 304 answer renews the copy without sending the body.', ['Request header', 'If-None-Match: "v7"']),
      b('Invalidation removes copies early', 'You invalidate by path, host or cache tag. Browsers keep their own copy, so versioned file names are the safer way to ship a change.', ['Command', 'gcloud compute url-maps invalidate-cdn-cache']),
    ],
    numbers: [
      d('Default time to live in CACHE_ALL_STATIC', '3,600 seconds', 'https://docs.cloud.google.com/cdn/docs/caching'),
      d('Invalidation requests', '500 per minute per project, each takes about 10 seconds', 'https://docs.cloud.google.com/cdn/docs/cache-invalidation-overview'),
      i('Origin load at a 90% hit ratio', '1 request in 10 reaches the backend', 'Going from 90% to 95% halves origin traffic.'),
    ],
    failures: [
      f('One user sees another user’s account page.', 'Force cache all, or a public header on a personal response, stored it under a key with no user in it.', 'Serve personal paths from a backend without CDN, or send Cache-Control: private. Invalidate at once.'),
      f('A new release still shows the old script to some users.', 'The file kept its name, and edges and browsers still hold a fresh copy.', 'Put a content hash in the file name and cache it for long. Keep the HTML short-lived.'),
      f('The hit ratio is near zero for a popular file.', 'A tracking query parameter or a cookie header makes every key different, or the origin sends no-store.', 'Exclude those parameters from the cache key and fix the response headers.'),
    ],
    traps: [
      t('Invalidation also clears what browsers have stored.', 'It only removes copies at Google edges. A browser keeps its copy until max-age passes.'),
      t('Signed URLs keep private files out of the cache.', 'A signed URL controls who may fetch. The object can still be cached and served to any valid signed request.'),
    ],
    senior: [
      q('A cached object expires while thousands of users want it. How is the origin protected?', 'Request coalescing lets one fill serve many waiting requests at an edge location, and serve-while-stale can answer with the old copy while it refreshes. Spread expiry times and give the origin headroom, because each edge location fills on its own.'),
      q('How do you decide the time to live?', 'By how wrong a stale answer is and how you change it. Hashed assets can be cached for a year. Prices or stock need seconds, or no shared cache. Measure hit ratio and origin load before and after.'),
    ],
    security: ['Cloud Armor edge security policies can filter requests that are answered from cache. Backend security policies only see misses.'],
    cost: ['You pay for cache egress, cache fill and lookups. A tiny, uncacheable response through CDN can cost more than it saves.'],
  },
  'gcp/apigw': {
    inside: [
      b('A config is built from the spec', 'You upload an OpenAPI description with Google extensions. It becomes an immutable API config, and a gateway in one region runs it. Changing anything means a new config and an update.', ['Extension', 'x-google-backend: address']),
      b('The caller is checked', 'Per operation the gateway checks an API key or a JWT: signature against the issuer keys, issuer, audience and expiry. A bad or missing credential gets 401 or 403 without touching the backend.', ['Query', '?key=API_KEY'], ['Header', 'Authorization: Bearer JWT']),
      b('Quota is counted', 'If the spec defines quota metrics, each call adds its cost to the caller project’s counter. Over the limit, the caller gets 429.', ['Extension', 'x-google-management quota']),
      b('The gateway calls the backend as itself', 'It signs an identity token for its own service account and sends that to the backend. The backend checks IAM for the gateway, not for your end user.', ['Forwarded', 'X-Apigateway-Api-Userinfo (claims, base64url)']),
      b('The response comes back under a deadline', 'The backend must answer within the deadline set in the spec. The gateway records the call in logs and metrics under the API and the key.', ['Default deadline', '15 s']),
    ],
    numbers: [
      d('Backend deadline', '15 seconds by default, 600 at most', 'https://docs.cloud.google.com/endpoints/docs/openapi/openapi-extensions'),
      d('Request size', '32 MB', 'https://docs.cloud.google.com/api-gateway/docs/quotas', 'Streamed responses are exempt from the response size limit.'),
    ],
    failures: [
      f('403 from the backend although the client token is valid.', 'The gateway service account has no invoker role on the Cloud Run service or function.', 'Grant that account the invoker role on the backend.'),
      f('Calls fail after exactly 15 seconds.', 'The default deadline applies when the spec sets none.', 'Set deadline in x-google-backend, or make the work asynchronous and return a status address.'),
      f('The backend cannot tell which user called.', 'The Authorization header it receives is the gateway’s own identity token.', 'Read the end user claims from X-Apigateway-Api-Userinfo, and make sure only the gateway can reach the backend.'),
    ],
    traps: [
      t('An API key proves who the user is.', 'A key names the calling project for quota and monitoring. It is not user authentication, and it is easy to copy from a client app.'),
      t('API Gateway and Apigee are the same product with two prices.', 'Apigee adds policies, developer portals, monetisation, analytics and hybrid deployment. API Gateway is a light front door for serverless backends.'),
    ],
    senior: [
      q('How do you stop one partner from using up the capacity of all the others?', 'Give each partner its own consumer project and key, set per-consumer quota metrics, and cap backend instances and concurrency. Gateway quota limits the rate; the backend still needs its own protection against slow calls.'),
      q('How do you make a breaking change to a published API?', 'Publish the new version on a new path, such as /v2, keep both backends, watch use of the old one per key, and announce an end date. Configs are immutable, so rollback is pointing the gateway at the earlier config.'),
    ],
    security: ['Never leave the backend public. Require IAM on it so that the gateway is the only way in.', 'Restrict API keys to the one API, and rotate them.'],
    cost: ['Every call is billed, including rejected ones that reach the gateway, so put bot filtering in front if abuse is likely.'],
  },
  'gcp/run': {
    inside: [
      b('The front end receives the request', 'HTTPS ends at Google’s front end. Ingress settings decide whether the request may enter at all, then IAM checks the caller unless the service allows unauthenticated calls.', ['Ingress', 'all, internal, or internal and load balancing'], ['Permission', 'run.routes.invoke']),
      b('A revision is chosen', 'Each deploy makes an immutable revision: image, settings and service account. Traffic is split between revisions by percentage, so rollback moves traffic and builds nothing.', ['Revision', 'api-00042-xyz'], ['Split', '90 / 10']),
      b('An instance with a free slot is found', 'The request goes to an instance below its concurrency limit. If none is free it waits in a short queue while a new one starts. At the maximum instance count, extra requests end in 429.', ['Setting', 'concurrency 80']),
      b('A cold start, if needed', 'The platform starts a sandbox, streams the image, runs your entry point and waits for the port or startup probe. Work done outside the handler is paid once per instance.', ['Env', 'PORT=8080, K_SERVICE, K_REVISION']),
      b('Your code runs as the service account', 'Client libraries get tokens from the metadata server, so no key file is needed. With request-based billing the CPU is throttled once the response is sent.', ['Token from', 'metadata.google.internal']),
      b('Scale down', 'Idle instances may be kept for a while, then stopped. The container gets SIGTERM and a short window to close connections and flush logs before SIGKILL.', ['Signal', 'SIGTERM, then 10 s, then SIGKILL']),
    ],
    numbers: [
      d('Concurrent requests per instance', '1,000 at most, 80 by default', 'https://docs.cloud.google.com/run/quotas'),
      d('Request timeout', '300 seconds by default, up to 60 minutes', 'https://docs.cloud.google.com/run/docs/configuring/request-timeout'),
      d('Time between SIGTERM and SIGKILL', '10 seconds', 'https://docs.cloud.google.com/run/docs/container-contract'),
      d('Longest wait in the pending queue', '10 seconds, or 3.5 times the cold start time if longer', 'https://docs.cloud.google.com/run/docs/about-instance-autoscaling'),
    ],
    failures: [
      f('429 "no available instance" during a spike.', 'The maximum instance count or a regional quota is reached, or instances start slower than traffic arrives.', 'Raise the maximum, set minimum instances, cut start-up time and retry with backoff.'),
      f('Instances restart with 500 or 503 under load.', 'Memory goes over the limit, often because files written to the container file system stay in memory.', 'Raise memory, lower concurrency, and stream large data to Cloud Storage.'),
      f('Background work started after the response never finishes.', 'With request-based billing the instance gets almost no CPU between requests and can be stopped.', 'Use instance-based billing, or hand the work to Cloud Tasks or a job.'),
      f('The database refuses connections when traffic grows.', 'Each new instance opens its own pool, so connections grow with the instance count.', 'Set a small pool per instance, cap maximum instances and use a connection pooler.'),
    ],
    traps: [
      t('Minimum instances guarantees there are never cold starts.', 'Traffic above what the warm instances can hold still starts new ones.'),
      t('Higher concurrency is always cheaper.', 'It saves instances only while CPU and memory have room. A CPU-bound handler gets slower and may then trigger more scaling.'),
    ],
    senior: [
      q('P99 latency jumps every few minutes while the average is fine. How do you find the cause?', 'Split latency by cold start: compare instance start events and startup latency with the slow requests. Then check CPU throttling, the pending queue, and a slow dependency. Fix with startup CPU boost, lazy loading, minimum instances or lower concurrency, whichever the trace supports.'),
      q('A region goes down. Is a Cloud Run service still up?', 'No. It is zone redundant inside one region only. Deploy to two regions, put a global load balancer with serverless NEGs in front, add outlier detection or a failover health signal, and make sure the data layer can serve from both.'),
      q('How do you move from a monolith on VMs without a big switch?', 'Containerize it as it is, keep state outside, and shift traffic by path at the load balancer. Watch connection counts and request timeouts, which are the usual surprises. Keep the VM path until error rates match.'),
    ],
    security: ['Give each service its own service account. The default compute account often has far too many roles.', 'For service to service calls send an ID token whose audience is the receiving service URL.'],
    cost: ['Steady high traffic is often cheaper with instance-based billing and committed use discounts than with per-request billing.'],
  },
  'gcp/functions': {
    inside: [
      b('A source triggers it', 'An HTTP trigger gets the request directly. An event trigger goes through Eventarc: a source such as a bucket produces an event, delivered through Pub/Sub as a CloudEvent.', ['Headers', 'ce-type, ce-source, ce-id'], ['Type', 'google.cloud.storage.object.v1.finalized']),
      b('The build turns code into a service', 'At deploy, your source is built into a container image and run as a Cloud Run service. So limits, scaling, IAM and logs are those of Cloud Run.', ['Built with', 'buildpacks, stored in Artifact Registry']),
      b('An instance is found or started', 'The platform sends the call to a free instance. A new one loads the runtime and your global code first. Anything created globally, such as a client, is reused by later calls.', ['Cold start', 'runtime + imports + global code']),
      b('The handler runs', 'It gets the request or the event object. It runs as the function’s service account and must finish inside the timeout.', ['Timeout', 'set per function']),
      b('Success or redelivery', 'For events, returning success acknowledges the message. An error or a timeout means it is delivered again if retries are on. The same event can also arrive twice without any error.', ['Idempotency key', 'CloudEvent id']),
    ],
    numbers: [
      d('Longest run', '60 minutes for HTTP functions, 540 seconds for event functions', 'https://docs.cloud.google.com/functions/quotas'),
      d('Time between SIGTERM and SIGKILL', '10 seconds', 'https://docs.cloud.google.com/run/docs/container-contract', 'It runs on Cloud Run.'),
    ],
    failures: [
      f('The same order is processed twice.', 'Event delivery is at least once, and a timeout after the work was done also causes redelivery.', 'Record the event id before the side effect, or make the write naturally repeatable.'),
      f('One bad message is retried again and again and the logs fill up.', 'Retry is on and the handler raises for data that will never be valid.', 'Acknowledge permanent errors and store them in a dead-letter place. Raise only for errors that can pass.'),
      f('A function that writes to the bucket it listens to never stops.', 'Its own output triggers it again.', 'Write to a second bucket, or filter by prefix before doing work.'),
    ],
    traps: [
      t('Event functions can run as long as HTTP functions.', 'Event functions are limited by the delivery acknowledgement, so their limit is far shorter.'),
      t('A global variable is a safe place to count or cache for all users.', 'Each instance has its own memory, and instances come and go at any time.'),
    ],
    senior: [
      q('An upload burst creates thousands of events. What protects the database behind the function?', 'Cap maximum instances and concurrency so the number of parallel writers is bounded. Let the event backlog wait in Pub/Sub. If order or rate matters, put Cloud Tasks between and set the dispatch rate.'),
      q('When is a function the wrong choice even for small code?', 'When the process has several steps with waits and compensation, use Workflows. When it runs longer than the limit, use a job. When many routes share state and libraries, one Cloud Run service is easier to run and test.'),
    ],
    security: ['An HTTP function left open to everyone is a public endpoint. Require IAM unless a browser or partner must reach it, and then check a signature.'],
    cost: ['A loop between a function and its own trigger can spend money very fast. Set maximum instances and a budget alert.'],
  },
  'gcp/gke': {
    inside: [
      b('You send the wanted state', 'kubectl sends a manifest to the API server. It is authenticated with Google identity, checked by RBAC and admission control, then stored in the cluster database.', ['Call', 'POST /apis/apps/v1/namespaces/shop/deployments']),
      b('Controllers create pods', 'The Deployment controller makes a ReplicaSet, which makes Pod objects with no node yet. Each controller compares wanted and actual state again and again.', ['Pod phase', 'Pending']),
      b('The scheduler picks a node', 'It filters nodes by the pod’s CPU and memory requests, affinity, taints and volumes, then scores the rest. If none fits, the cluster autoscaler adds nodes, or Autopilot provisions them.', ['Event', 'FailedScheduling: Insufficient cpu']),
      b('The kubelet starts containers', 'The node pulls the image and starts the containers. The pod gets its own IP from the VPC range. Probes then decide when it is ready and when to restart it.', ['Status', 'Running, Ready 1/1']),
      b('Traffic reaches ready pods', 'A Service selects pods by label. With container-native load balancing the Google load balancer sends requests straight to pod IPs through network endpoint groups.', ['Object', 'Service -> EndpointSlice -> NEG']),
      b('Calls to Google APIs', 'With Workload Identity Federation for GKE, a metadata server on the node exchanges the Kubernetes service account token for Google credentials. No key is stored in the cluster.', ['Annotation', 'iam.gke.io/gcp-service-account']),
    ],
    numbers: [
      d('Control plane monthly uptime objective', '99.95% regional or Autopilot, 99.5% zonal', 'https://cloud.google.com/kubernetes-engine/sla'),
      d('Default maximum pods per node, Standard', '110', 'https://docs.cloud.google.com/kubernetes-engine/docs/how-to/flexible-pod-cidr', 'It also decides how many IP addresses each node reserves.'),
      d('How long surge upgrades respect a PodDisruptionBudget', 'Up to one hour', 'https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades'),
    ],
    failures: [
      f('Pods stay Pending.', 'No node has enough free requested CPU or memory, or the autoscaler hit its limit, a quota or a lack of pod IP addresses.', 'Read the pod events, then fix requests, node pool limits or the pod address range.'),
      f('CrashLoopBackOff after a release.', 'The process exits, or the liveness probe kills it before it has started.', 'Read the previous container logs, add a startup probe and roll back the Deployment.'),
      f('Errors during every node upgrade.', 'Pods exit at once on SIGTERM while the load balancer still sends requests, or all replicas are on one node.', 'Handle SIGTERM, use a preStop wait and connection draining, set a PodDisruptionBudget and spread across zones.'),
      f('Containers are killed with OOMKilled.', 'Memory use went over the limit. Memory cannot be throttled like CPU.', 'Measure real use and set the request and limit from it.'),
    ],
    traps: [
      t('A regional cluster makes the application highly available by itself.', 'It replicates the control plane and can spread nodes. One replica of your pod is still one point of failure.'),
      t('CPU limits and requests do the same thing.', 'The request is what scheduling reserves. The limit throttles the container at run time and can cause latency even on an idle node.'),
    ],
    senior: [
      q('Many teams share one cluster. What limits the damage one of them can do?', 'Namespaces with RBAC, ResourceQuota and LimitRange, NetworkPolicy to default deny, Pod Security Standards, separate node pools for risky work, and one Google identity per workload. For hard isolation use separate clusters or projects.'),
      q('How do you upgrade with no downtime?', 'Release channels and maintenance windows, upgrade a non-production cluster first, check removed APIs, set disruption budgets, use surge or blue-green node upgrades, and keep spare capacity. Blue-green gives the quickest rollback at the price of double nodes for a time.'),
      q('Where does money leak in GKE?', 'Requests set far above real use, so nodes are mostly empty. Then idle clusters, cross-zone traffic and persistent disks left after deletion. Autopilot bills pod requests, so right-sizing requests is the lever there.'),
    ],
    security: ['Use private nodes and limit who can reach the API server with authorized networks.', 'Kubernetes Secrets are only as safe as RBAC on them. Keep real secrets in Secret Manager.'],
    cost: ['Spot node pools suit work that can restart. Keep the parts that cannot on standard nodes with committed use discounts.'],
  },
  'gcp/gce': {
    inside: [
      b('You ask for a VM', 'The request names a machine type, image, disk, network and service account. Quota in the region is checked, then capacity in the chosen zone.', ['Call', 'compute.instances.insert'], ['State', 'PROVISIONING']),
      b('Disks and network are attached', 'The boot disk is created from the image as network storage, separate from the host. The network card gets an internal address from the subnet.', ['State', 'STAGING']),
      b('The guest boots', 'The operating system starts, then a startup script runs. The VM reads its configuration and short-lived tokens from the metadata server.', ['Address', '169.254.169.254'], ['State', 'RUNNING']),
      b('Host maintenance moves it', 'For most machine types, Compute Engine live migrates a running VM to another host during maintenance. A sudden host failure restarts it instead, if automatic restart is on.', ['Policy', 'onHostMaintenance: MIGRATE']),
      b('A group heals and scales', 'A managed instance group compares the VMs with its template. It recreates VMs that fail the autohealing check and adds VMs when a metric passes its target.', ['Object', 'instance template + MIG']),
      b('Stop or delete', 'A stopped VM has no CPU or memory charge, but disks and reserved addresses are still billed. Local SSD content is lost when the VM stops.', ['State', 'TERMINATED']),
    ],
    numbers: [
      d('Uptime objective, instances in several zones', '99.99% per month', 'https://cloud.google.com/compute/sla', 'A single general-purpose instance: 99.9%.'),
      d('Spot preemption notice', '30 seconds, 120 can be set', 'https://docs.cloud.google.com/compute/docs/instances/spot'),
    ],
    failures: [
      f('A zone runs out of a machine type when you need to scale.', 'Capacity is per zone and is not guaranteed by quota.', 'Use a regional instance group, allow several machine types and reserve capacity for what must start.'),
      f('The group recreates healthy VMs in a loop.', 'The autohealing health check starts before the app has booted.', 'Set an initial delay longer than the boot, and check readiness, not only the port.'),
      f('Disk latency rises and the app stalls.', 'The disk hit its IOPS or throughput limit, which depends on disk type, size and the VM shape.', 'Watch the throttled operations metric and change disk type or provisioned performance.'),
    ],
    traps: [
      t('A snapshot schedule gives high availability.', 'Snapshots help recovery after loss. Availability needs instances in more than one zone and data that is replicated.'),
      t('Spot VMs can be used for any stateless web tier without care.', 'They can be taken back at any time and may be unavailable. Mix them with standard VMs and handle the shutdown notice.'),
    ],
    senior: [
      q('A licensed application must run on one VM. How do you reduce downtime?', 'Use a regional persistent disk so data exists in two zones, a stateful managed instance group or a tested script to start the VM in the other zone, a static internal address, and snapshots to another region. State the recovery time you measured, not the hoped one.'),
      q('How do you patch thousands of VMs safely?', 'Build a new image, roll the instance template with a rolling update using max surge and max unavailable, start with one zone or a canary group, and keep the old template for rollback. Avoid changing running machines by hand.'),
    ],
    security: ['Use OS Login and Identity-Aware Proxy for SSH, and give VMs no public address.', 'Set a custom service account and narrow scopes; anyone on the VM can ask the metadata server for its token.'],
    cost: ['Committed use discounts fit the steady base, Spot fits batch, and idle VMs and unattached disks are the usual waste.'],
  },
  'gcp/storage': {
    inside: [
      b('The request names a bucket and object', 'It comes over HTTPS with an OAuth token or a signed URL. IAM on the bucket and project is checked, plus public access prevention. There are no real folders: the slash is part of the name.', ['Request', 'POST /upload/storage/v1/b/BUCKET/o'], ['Permission', 'storage.objects.create']),
      b('Large uploads are resumable', 'The client opens an upload session and sends chunks. After a network break it asks how much arrived and continues from there.', ['Response', 'Location: session URI'], ['Header', 'Content-Range: bytes 0-8388607/*']),
      b('The object is written redundantly', 'The data is erasure coded across zones in a region, or also copied to a second region for dual-region and multi-region buckets. The second copy is made after the write returns.', ['Location type', 'region, dual-region, multi-region']),
      b('A new generation appears', 'Objects are immutable. An overwrite makes a new generation number. Reads, lists and deletes are strongly consistent once the call succeeds.', ['generation', '1735034000123456'], ['metageneration', '1']),
      b('Preconditions stop lost updates', 'A writer can require that the current generation is the one it read. If someone else wrote first, the call fails with 412 instead of overwriting.', ['Parameter', 'ifGenerationMatch=0 means create only']),
      b('Later: events and lifecycle', 'A finalize event can go to Eventarc or Pub/Sub. Lifecycle rules change the storage class or delete objects by age. Soft delete keeps removed objects for a while.', ['Rule', 'SetStorageClass at age 90']),
    ],
    numbers: [
      d('Largest object', '5 TiB', 'https://docs.cloud.google.com/storage/quotas'),
      d('Starting request rate per bucket', 'About 1,000 writes and 5,000 reads per second, then it scales', 'https://docs.cloud.google.com/storage/quotas'),
      d('Ramp up advice', 'No faster than doubling the rate every 20 minutes', 'https://docs.cloud.google.com/storage/docs/request-rate'),
      d('Default soft delete retention', '7 days', 'https://docs.cloud.google.com/storage/docs/soft-delete'),
    ],
    failures: [
      f('429 and 5xx errors when a new job starts writing fast.', 'The rate jumped faster than the bucket can spread the key range, often with names that start with a date or a counter.', 'Ramp up gradually, add a hash prefix to names and retry with exponential backoff.'),
      f('412 Precondition Failed in a pipeline.', 'Another writer changed the object since it was read.', 'Read the new generation and apply the change again. This is the check working.'),
      f('The bill rises after moving data to Coldline.', 'Data is read or deleted more often than the class expects, so retrieval and early deletion charges apply.', 'Match the class to the real read pattern, or use Autoclass.'),
    ],
    traps: [
      t('Coldline and Archive are slower to read.', 'All Google Cloud storage classes answer in milliseconds. They differ in price, retrieval fees and minimum storage time.'),
      t('A dual-region bucket copies every object to both regions before the upload returns.', 'Replication between regions is asynchronous. Turbo replication gives a 15 minute recovery point target, not a zero one.'),
      t('A signed URL can be revoked by itself.', 'It works until it expires. To stop it early you must change the key or the signer’s permission.'),
    ],
    senior: [
      q('A script deleted millions of objects. What can save you, and what must have been set up before?', 'Soft delete restores objects within its window, and object versioning keeps older generations. A bucket retention policy with lock, or object holds, prevents deletion at all. None of these can be added after the loss.'),
      q('Design the storage for 500 TB of logs that are rarely read but must be kept 7 years.', 'A region or dual-region bucket, objects batched into large files, lifecycle to Coldline then Archive, a retention policy, and an external or BigLake table for the rare query. Small files would make operations and per object charges dominate.'),
      q('How do you let a browser upload a file without giving it cloud credentials?', 'The server checks the user, then makes a signed URL or a signed resumable session for one object name with a short life and a size and type condition. The file goes straight to the bucket, and a finalize event starts processing.'),
    ],
    security: ['Turn on uniform bucket-level access and public access prevention, so no object ACL can open a file by mistake.'],
    cost: ['Operations are priced too. Millions of tiny objects cost more to write and list than the bytes they hold.'],
  },
  'gcp/files': {
    inside: [
      b('A share lives on your network', 'Filestore gives an instance a private IP address in your VPC and exports one or more NFS shares. It is reachable only from networks connected to that VPC.', ['Path', '10.0.0.2:/share1']),
      b('A client mounts it', 'A VM or pod mounts the share with the NFS client. After that, the program uses ordinary file calls: open, read, write, rename.', ['Command', 'mount -t nfs 10.0.0.2:/share1 /mnt/data']),
      b('A read or write crosses the network', 'Each file call becomes NFS requests to the server. The client caches data and attributes for a short time, so another client may not see a change at once.', ['Consistency', 'close-to-open, with client caching']),
      b('Permissions use user ids', 'The server checks Linux user and group ids sent by the client, and IP based export rules. IAM controls who may manage the instance, not who reads a file.', ['Check', 'uid and gid, export options']),
      b('Capacity and speed go together', 'On most tiers the provisioned size sets how much IOPS and throughput you get. A regional tier keeps data in several zones; zonal and basic tiers live in one.', ['Metric', 'used bytes, read and write ops']),
    ],
    numbers: [
      i('Latency of a small uncached read', 'around a millisecond or less inside a zone', 'Many small files mean many round trips.'),
      i('Files opened by a build that reads 50,000 sources', '50,000 or more round trips', 'This is why tools that stat every file feel slow on a share.'),
    ],
    failures: [
      f('A file written by one server looks old on another.', 'The reader’s NFS client served cached attributes or data.', 'Close after writing and open again to read, or change mount options. Do not use files as a message bus.'),
      f('The share is slow although the network is idle.', 'The instance is at the IOPS limit of its tier and size.', 'Grow the capacity or move to a higher tier, and reduce small file traffic.'),
      f('The application hangs when the zone of the share fails.', 'A zonal or basic instance has no copy elsewhere, and hard mounts wait.', 'Use a regional tier for data that must stay available, and keep backups in another region.'),
    ],
    traps: [
      t('A snapshot protects against losing the region.', 'Snapshots stay with the instance. Use backups, which can be stored in another region.'),
      t('Filestore and Cloud Storage can be swapped without code changes.', 'One is a POSIX-like file system, the other an object API with whole object writes. A FUSE mount does not give the same locking or rename behaviour.'),
    ],
    senior: [
      q('A legacy app needs a shared folder and must survive a zone failure. What do you design?', 'Regional Filestore mounted by instances in several zones behind a load balancer, backups to a second region, and a plan to move user uploads to Cloud Storage over time. Say what recovery point a regional restore gives.'),
      q('Model training is starved by file reads. What do you change?', 'Pack samples into larger shards, stream from Cloud Storage with caching on local SSD, or use a parallel file system such as Managed Lustre. Measure read throughput per worker before buying a bigger share.'),
    ],
    security: ['Restrict export options to the client ranges, and keep root squashing so a root user on a client is not root on the share.'],
    cost: ['You pay for provisioned capacity whether it is used or not, so check usage before growing for speed.'],
  },
  'gcp/sql': {
    inside: [
      b('A connection is opened', 'Apps connect over private IP, or through the Cloud SQL Auth Proxy or a connector. The proxy checks IAM, gets a short-lived client certificate and opens a TLS tunnel.', ['Permission', 'cloudsql.instances.connect'], ['Port', '5432 or 3306']),
      b('The database authenticates', 'Then the engine itself checks the database user, by password or by IAM database authentication. IAM to connect and rights on tables are two different layers.', ['Error', 'FATAL: password authentication failed']),
      b('A write goes to the log first', 'The change is recorded in the write-ahead log, then applied to pages in memory. Commit waits until the log is on disk.', ['Log', 'WAL (PostgreSQL), binlog (MySQL)']),
      b('High availability copies synchronously', 'With HA on, every write to the primary disk is replicated to disks in two zones before the commit returns. The standby instance in the second zone does not serve reads.', ['Availability type', 'REGIONAL']),
      b('Read replicas lag behind', 'A read replica receives changes asynchronously. It takes read load, but a read just after a write can miss the write.', ['Metric', 'replica lag in seconds']),
      b('Failover keeps the address', 'When heartbeats stop, the standby starts on the replicated disk and takes over the same IP. Open connections are cut, so the app must reconnect.', ['Downtime', 'about a minute']),
    ],
    numbers: [
      d('Time until connections to the new primary work again', 'About 60 seconds', 'https://docs.cloud.google.com/sql/docs/postgres/high-availability'),
      d('Log retention for point in time recovery', '1 to 35 days on Enterprise Plus, less on Enterprise', 'https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/configure-pitr'),
      d('Largest storage', '64 TB', 'https://docs.cloud.google.com/sql/docs/postgres/quotas'),
    ],
    failures: [
      f('"FATAL: remaining connection slots are reserved" during a traffic spike.', 'Each app instance holds its own pool and the sum passed max_connections.', 'Pool through a proxy such as PgBouncer or managed connection pooling, lower per instance pools and cap instances.'),
      f('The app stays broken after a failover.', 'It kept dead connections and did not retry.', 'Validate connections, set timeouts and retry transactions with backoff. Test with a manual failover.'),
      f('A user does not see the order they just placed.', 'The read went to a lagging replica.', 'Read your own writes from the primary, or route by session until the replica has caught up.'),
    ],
    traps: [
      t('A read replica is the high availability standby.', 'HA uses a synchronous standby in another zone that serves no traffic. A replica is asynchronous and needs promotion, which breaks replication.'),
      t('Restoring a backup repairs the existing instance in place without loss.', 'Point in time recovery creates a new instance. You repoint the application or copy data back.'),
    ],
    senior: [
      q('Someone ran DELETE without WHERE at 14:03. Walk through recovery.', 'Stop the writers that depend on the table, clone or restore with point in time recovery to 14:02 as a new instance, copy the lost rows back, and reconcile writes made after. HA and replicas do not help, because they copied the delete.'),
      q('The primary is at 90% CPU. What do you do before buying a bigger machine?', 'Find the top queries with Query Insights, add or fix indexes, remove N plus 1 patterns, move reports to a replica or BigQuery, cache hot reads, and check connection churn. Then scale up, knowing it restarts the instance.'),
      q('When do you leave Cloud SQL for Spanner or AlloyDB?', 'Spanner when writes outgrow one primary or you need strong consistency across regions, at the price of schema and key design changes. AlloyDB when you need more PostgreSQL throughput and faster analytics while staying compatible.'),
    ],
    security: ['Use private IP and IAM database authentication where the app supports it, and require TLS on every path.', 'Encrypt with customer managed keys if a policy asks, and remember that losing the key loses the data.'],
    cost: ['HA roughly doubles instance and storage cost. Stop non-production instances outside work hours.'],
  },
  'gcp/firestore': {
    inside: [
      b('A request with identity', 'Server code uses a service account and IAM. Web and mobile apps use an ID token, and Security Rules decide per document what that user may read or write.', ['Rule', 'allow read: if request.auth.uid == userId']),
      b('A query uses an index', 'Single field indexes are made automatically. A query that filters and orders on several fields may need a composite index, and fails with a link to create it if none exists.', ['Error', 'FAILED_PRECONDITION: requires an index']),
      b('The write reaches the leader', 'Data is split into ranges. Each has a leader replica that orders writes and copies them to the others with a quorum, across zones or regions.', ['Replication', 'synchronous quorum']),
      b('Index entries change too', 'The document and every index entry for it are updated in the same commit. More indexed fields mean more work per write.', ['Cost', '1 document write, several index entries']),
      b('Transactions protect read then write', 'A transaction reads first and then writes. Contention is handled by locks or by retrying, depending on the concurrency mode, so the code may run more than once.', ['Mode', 'PESSIMISTIC or OPTIMISTIC']),
      b('Listeners get the change', 'Clients with a snapshot listener receive only the documents that changed. Mobile SDKs can keep a local cache and sync when the network returns.', ['Snapshot', 'docChanges: modified']),
    ],
    numbers: [
      d('Largest document', '1 MiB', 'https://docs.cloud.google.com/firestore/quotas'),
      d('Uptime objective', '99.999% multi-region, 99.99% regional', 'https://cloud.google.com/firestore/sla'),
      i('Reads billed by a list screen of 50 items', '50 document reads each time it loads', 'Paging and local cache change the bill a lot.'),
    ],
    failures: [
      f('Write latency climbs as traffic grows, with contention errors.', 'Many writers update one document, such as a global counter.', 'Split the value into sharded counter documents, or queue the updates.'),
      f('A new collection with time based ids becomes slow under load.', 'Keys or an indexed timestamp that only increase send all writes to one range.', 'Use random ids, turn off the index on that field and ramp traffic up gradually.'),
      f('A user can read other users’ documents.', 'Security Rules were left open from testing.', 'Write rules that check request.auth.uid, test them with the emulator and deploy them with the app.'),
    ],
    traps: [
      t('Security Rules protect data from server code using the admin SDK.', 'Server libraries bypass Security Rules. IAM is what controls them.'),
      t('Rules filter a query down to what the user may see.', 'Rules are not filters. The whole query is refused if it could return a document the user may not read.'),
    ],
    senior: [
      q('Model a chat app so it stays fast and cheap with long histories.', 'Messages as separate documents in a subcollection of the conversation, paged by time with a limit, a summary document for the list screen, and random ids. Never grow an array inside one document, because of the size limit and rewrite cost.'),
      q('You must change the shape of 200 million documents with no downtime.', 'Write code that reads both shapes, start writing the new one, backfill in batches with a rate limit and a resumable cursor, verify counts, then remove the old path. Watch write cost and hot ranges during the backfill.'),
    ],
    security: ['Turn on App Check for public clients, and keep admin credentials only on servers.'],
    cost: ['Delete or exempt indexes you do not query. They add storage and slow writes.'],
  },
  'gcp/memorystore': {
    inside: [
      b('A client connects privately', 'The instance has a private address in your VPC. Serverless services reach it through Direct VPC egress or a connector. AUTH and in-transit encryption are options you turn on.', ['Port', '6379'], ['Command', 'AUTH <string>']),
      b('A command runs in memory', 'Commands are executed one after another on the main thread. That makes each command atomic, and one slow command such as KEYS blocks all others.', ['Command', 'GET product:42']),
      b('A miss goes to the database', 'In cache aside, the app reads the cache, loads from the database on a miss and writes the value back with a time to live.', ['Command', 'SET product:42 {...} EX 300']),
      b('Memory fills up', 'At the limit the eviction policy decides what to drop. The default only drops keys that have a time to live, so keys without one can fill the instance.', ['Policy', 'volatile-lru']),
      b('The primary copies to replicas', 'In the Standard tier changes are sent to replicas asynchronously. The write is acknowledged before the replica has it.', ['Metric', 'replication lag']),
      b('Failover to a replica', 'If the primary fails, the replica with the least lag is promoted and the endpoint stays. Clients must reconnect and recent writes may be gone.', ['Basic tier', 'no replica, data lost']),
    ],
    numbers: [
      d('Default eviction policy', 'volatile-lru', 'https://docs.cloud.google.com/memorystore/docs/redis/supported-redis-configurations'),
      d('Memory pressure warning level', 'System memory usage over 80%', 'https://docs.cloud.google.com/memorystore/docs/redis/memory-management-best-practices'),
      i('A 95% hit ratio', '1 request in 20 reaches the database', 'At 90% the database load doubles.'),
    ],
    failures: [
      f('The database collapses right after a cache restart.', 'Every request misses at once and they all load the same keys.', 'Let one caller fill a key with a short lock, add random spread to expiry times and limit database concurrency.'),
      f('Writes fail with OOM command not allowed.', 'Memory is full and the policy found nothing it may evict.', 'Put a time to live on cache keys, use an allkeys policy for pure caches, or grow the instance.'),
      f('All commands become slow for a moment.', 'One command walks a large key or the whole keyspace.', 'Use SCAN instead of KEYS, split big values and collections, and watch the slow log.'),
    ],
    traps: [
      t('The Standard tier means no data is ever lost.', 'Replication is asynchronous. A failover can lose the last writes.'),
      t('Read replicas give you strong consistency and more write capacity.', 'They add read capacity only, and can be behind. More write capacity needs a sharded cluster.'),
    ],
    senior: [
      q('How do you keep the cache from serving stale data after an update?', 'Write to the database, then delete the key rather than set it, keep a time to live as a safety net, and for strict cases publish changes from the database log. Accept and state the short window that remains.'),
      q('One key gets a large share of all traffic. What happens and what do you do?', 'One thread and one shard serve it, so it caps throughput. Cache it briefly in application memory, copy it under several keys, or move reads to replicas, and watch for the stampede when it expires.'),
    ],
    security: ['Turn on AUTH and TLS, and limit who can reach the network. Redis trusts anyone who can connect by default.'],
    cost: ['You pay for provisioned size by the hour whether it is full or not. Size from measured memory and leave headroom.'],
  },
  'gcp/bigquery': {
    inside: [
      b('A query becomes a job', 'The SQL is submitted as a job in a project. IAM is checked twice: may you run jobs here, and may you read these tables. A dry run can report the bytes before anything is charged.', ['Permissions', 'bigquery.jobs.create, bigquery.tables.getData'], ['Dry run', 'totalBytesProcessed']),
      b('A plan of stages is made', 'The query is split into stages that run in parallel. The result cache is checked first: the same query on unchanged tables returns at once with no bytes billed.', ['Field', 'cacheHit: true']),
      b('Partitions and clusters are pruned', 'A filter on the partition column skips whole partitions, and clustering skips blocks inside them. Without it every partition is read.', ['Filter', 'WHERE DATE(ts) = "2026-12-01"']),
      b('Only the named columns are read', 'Storage is columnar, so the cost grows with the columns read, not the rows returned. LIMIT does not reduce it on a plain table.', ['Anti-pattern', 'SELECT *']),
      b('Slots do the work', 'Slots are units of compute. Workers read from storage, shuffle data between stages and join. Skewed keys make one worker do most of the work.', ['Plan', 'shuffle bytes spilled, max vs avg compute']),
      b('The result is kept', 'Results go to a temporary table, or to a table you name. Changed data can still be read as it was for a few days through time travel.', ['Clause', 'FOR SYSTEM_TIME AS OF']),
    ],
    numbers: [
      d('Longest query run', '6 hours', 'https://docs.cloud.google.com/bigquery/quotas'),
      d('Partitions per table', '10,000', 'https://docs.cloud.google.com/bigquery/docs/partitioned-tables'),
      d('Time travel window', '2 to 7 days, 7 by default', 'https://docs.cloud.google.com/bigquery/docs/time-travel'),
      d('On-demand minimum per table referenced', '10 MB', 'https://cloud.google.com/bigquery/pricing'),
    ],
    failures: [
      f('A dashboard suddenly costs many times more.', 'A query lost its partition filter, or a refresh loop runs a wide SELECT again and again.', 'Require a partition filter on the table, select fewer columns, use materialized views and set custom quotas.'),
      f('"Resources exceeded during query execution".', 'One stage holds too much in one worker, from a global ORDER BY, a skewed join key or a huge aggregation.', 'Filter earlier, handle the skewed key apart, sort only the final small result.'),
      f('Jobs queue at the top of the hour.', 'Many scheduled queries need more slots than are available.', 'Spread schedules, separate reservations for batch and interactive work, or raise the slot baseline.'),
    ],
    traps: [
      t('LIMIT 10 makes a query cheap.', 'On a table that is not clustered the columns are still scanned in full. Use partition filters, clustering or the free table preview.'),
      t('Streaming rows and batch loading cost the same.', 'Loading from files with the shared pool is free of ingestion charge. Streaming through the Storage Write API has a price.'),
    ],
    senior: [
      q('On-demand or capacity pricing: how do you decide?', 'On-demand suits spiky, light use and limits nothing but slots per project. Editions with reservations suit steady heavy use and give workload isolation. Compare from real slot usage in INFORMATION_SCHEMA jobs, not from a guess.'),
      q('How do you let analysts query sales data without showing personal columns?', 'Column level security with policy tags, row access policies by region, authorized views for shaped access, and dynamic masking. Grant on the dataset to groups, and audit who read what.'),
      q('Data arrives twice from the source. How do you keep reports right?', 'Load into a staging table with a key and load time, then MERGE into the final table, or use exactly-once streams in the Storage Write API. Do not rely on streaming inserts to remove duplicates.'),
    ],
    security: ['Put VPC Service Controls around sensitive datasets so results cannot be copied to a project outside the perimeter.'],
    cost: ['Set maximum bytes billed on jobs and custom daily quotas per user, so one query cannot spend the month.'],
  },
  'gcp/pubsub': {
    inside: [
      b('A publisher sends a message', 'The message has data, attributes and an optional ordering key. The publisher library batches messages, and the service stores them in several zones before returning a message id.', ['Call', 'topics.publish'], ['Returns', 'messageId']),
      b('Each subscription gets a copy', 'The topic holds nothing for readers that do not exist. Every subscription has its own backlog, and an optional filter on attributes drops messages it does not want.', ['Filter', 'attributes.type = "order"']),
      b('Delivery by pull or push', 'Pull clients hold a streaming connection and take messages as fast as flow control allows. Push sends an HTTPS POST with a signed token to your endpoint.', ['Push body', 'message.data (base64), subscription'], ['Header', 'Authorization: Bearer JWT']),
      b('The message is leased', 'While a subscriber works, the message is not sent again to that subscription until the ack deadline ends. Client libraries extend the deadline for slow handlers.', ['Field', 'ackId']),
      b('Ack, or delivery again', 'An ack removes it from the backlog. A nack or a passed deadline redelivers it. For push, a success status is the ack.', ['Push ack codes', '102, 200, 201, 202, 204']),
      b('Poison messages leave', 'With a dead-letter topic, a message that fails too many times is forwarded there with its delivery count, so the rest can flow.', ['Attribute', 'CloudPubSubDeadLetterSourceDeliveryCount']),
    ],
    numbers: [
      d('Ack deadline', '10 seconds by default, 600 at most', 'https://docs.cloud.google.com/pubsub/docs/subscription-properties'),
      d('Unacked message retention', '7 days by default, up to 31', 'https://docs.cloud.google.com/pubsub/docs/subscription-properties'),
      d('Publish rate per ordering key', '1 MBps', 'https://docs.cloud.google.com/pubsub/docs/ordering'),
      d('Delivery attempts before dead-lettering', '5 by default, up to 100', 'https://docs.cloud.google.com/pubsub/docs/dead-letter-topics'),
    ],
    failures: [
      f('The same message is processed again and again while the work succeeds.', 'The handler runs longer than the ack deadline, or the ack is lost.', 'Extend the deadline with the client library, and make the handler idempotent.'),
      f('The age of the oldest unacked message keeps growing.', 'Subscribers are slower than publishers, or one failing message blocks an ordering key.', 'Add subscribers, tune flow control, add a dead-letter topic and alert on the age.'),
      f('Nothing arrives at a push endpoint.', 'The push service account cannot invoke the private service, or the endpoint rejects the token.', 'Grant invoker to that account, set the audience to the service URL and read the push metrics.'),
    ],
    traps: [
      t('Exactly-once delivery works for push subscriptions.', 'Only pull subscriptions support it, and within one region. The handler should still tolerate repeats of published duplicates.'),
      t('A new subscription receives the messages published before it existed.', 'It receives messages published after it is created, unless topic retention is on and you seek back.'),
    ],
    senior: [
      q('Orders for one customer must be handled in order. How, and what does it cost?', 'Publish with the customer id as ordering key in one region and enable ordering on the subscription. One key is processed one batch at a time, so a slow or failing message holds back that key, and throughput per key is limited.'),
      q('A consumer had a bug for two days. How do you process those events again?', 'If acked messages or topic retention were kept, seek the subscription back to a time or a snapshot taken before. Otherwise replay from the source of truth. Either way the handler must be safe to run twice.'),
      q('How do you keep producers and consumers from breaking each other?', 'Attach a schema to the topic, only add optional fields, version event types, and test consumers against old and new payloads before the producer changes.'),
    ],
    security: ['Grant publisher and subscriber per topic and per subscription. Check the push token’s audience and account, not only its presence.'],
    cost: ['Each subscription is billed for the data it receives, so ten subscriptions on a busy topic cost about ten times the delivery.'],
  },
  'gcp/tasks': {
    inside: [
      b('The app creates a task', 'A task is one HTTP request to make later: URL, method, headers, body and an identity. An optional name removes duplicates, and a schedule time delays it.', ['Call', 'tasks.create'], ['Field', 'scheduleTime, oidcToken']),
      b('The queue stores it', 'The task is kept durably. The caller gets an answer at once and can return to the user without waiting for the work.', ['State', 'queued, 0 attempts']),
      b('The queue paces dispatch', 'Two limits control the worker load: dispatches per second and how many may be running at once. This protects a slow or fragile system behind the worker.', ['Setting', 'maxDispatchesPerSecond, maxConcurrentDispatches']),
      b('The worker is called', 'Cloud Tasks sends the HTTP request with a signed token and headers that tell the worker which attempt this is.', ['Headers', 'X-CloudTasks-TaskName, X-CloudTasks-TaskRetryCount']),
      b('Success removes it, failure retries', 'A 2xx answer completes the task. Anything else, or no answer before the deadline, schedules a retry with a growing delay, up to the queue’s attempt and age limits.', ['Retry config', 'maxAttempts, minBackoff, maxBackoff']),
    ],
    numbers: [
      d('Dispatch rate', '500 tasks per second per queue', 'https://docs.cloud.google.com/tasks/docs/quotas'),
      d('Largest task', '1 MiB', 'https://docs.cloud.google.com/tasks/docs/quotas'),
      d('HTTP handler timeout', '10 minutes by default, 30 at most', 'https://docs.cloud.google.com/tasks/docs/creating-http-target-tasks'),
      d('How long a task is kept', '31 days at most', 'https://docs.cloud.google.com/tasks/docs/quotas'),
    ],
    failures: [
      f('A customer gets the same email twice.', 'The worker sent it but answered too late or with an error, so the task ran again.', 'Store a send key before sending, or use the provider’s idempotency key.'),
      f('The queue grows while the worker looks healthy.', 'The dispatch rate or concurrency limit is below the arrival rate, or the queue slowed down after many errors.', 'Raise the limits to what the target can take, and watch task age and attempt counts.'),
      f('Every dispatch gets 403.', 'The service account in the task lacks invoker on the target, or the audience is wrong.', 'Grant invoker to that account and set the audience to the service URL.'),
    ],
    traps: [
      t('Cloud Tasks runs tasks in the order they were added.', 'Order is not guaranteed. If order matters, chain tasks or keep a sequence number in your data.'),
      t('A task name can be reused right after the task finishes.', 'The name stays reserved for a while, which is what makes it useful for removing duplicates.'),
    ],
    senior: [
      q('A partner API allows 10 calls per second. How do you never exceed it, even with retries?', 'One queue for that partner with the rate below the limit, bounded concurrency and exponential backoff. Honour their Retry-After in the worker. Retries count against the same dispatch rate, so leave headroom.'),
      q('Pub/Sub or Cloud Tasks for sending invoices after checkout?', 'Tasks, when the sender chooses the one handler, wants a schedule and a rate, and wants to see each job. Pub/Sub, when checkout only announces an event and any number of services may react.'),
    ],
    security: ['The X-CloudTasks headers are not proof of origin. Verify the OIDC token on the worker.'],
    cost: ['Each dispatch and retry is billed. A task that can never succeed should be acknowledged and recorded, not retried for days.'],
  },
  'gcp/workflows': {
    inside: [
      b('A definition is deployed', 'Steps are written in YAML or JSON and deployed as a revision with a service account. Each execution runs on the revision that was current when it started.', ['Field', 'main.steps'], ['Revision', '000003-a1b']),
      b('An execution starts', 'A caller creates an execution with arguments. It gets its own id and state and runs without any server of yours.', ['Call', 'executions.create'], ['State', 'ACTIVE']),
      b('A step calls a service', 'Connectors and http steps call Google APIs or any URL. Authentication tokens are added when the step asks for them.', ['Step', 'call: http.post, auth: {type: OIDC}']),
      b('The result is checkpointed', 'After each step the variables are saved, so the execution can wait for a long time or continue after a failure inside the platform.', ['Variables', 'capped in total size']),
      b('Errors are retried or caught', 'try and retry blocks say which errors are retried, how often and with what delay. except blocks run compensation for work already done.', ['Block', 'retry: ${http.default_retry}']),
      b('It ends or waits', 'The execution ends with a result or an error, or waits on a sleep or a callback URL that a person or system calls later.', ['State', 'SUCCEEDED or FAILED'], ['Step', 'events.await_callback']),
    ],
    numbers: [
      d('Memory for all variables of an execution', '512 KB', 'https://docs.cloud.google.com/workflows/quotas', 'Pass object names, not file contents.'),
      d('Largest HTTP response a step can keep', '2 MB', 'https://docs.cloud.google.com/workflows/quotas'),
      d('Concurrent backlogged executions per region and project', '100,000', 'https://docs.cloud.google.com/workflows/quotas'),
    ],
    failures: [
      f('An execution fails with ResourceLimitError.', 'A step stored a large API response in a variable.', 'Store the data in Cloud Storage or a database and pass a reference, or ask the API for fewer fields.'),
      f('A payment is charged twice.', 'A retry block repeated a POST whose first try had succeeded but timed out.', 'Send an idempotency key, and retry only what is safe to repeat.'),
      f('A process stops half done and nobody knows.', 'There is no except branch and no alert on failed executions.', 'Add compensation steps, log with the execution id and alert on FAILED.'),
    ],
    traps: [
      t('Workflows is the tool for scheduled data pipelines with many dependencies.', 'That points to Cloud Composer. Workflows fits service orchestration with HTTP calls and short variables.'),
      t('Changing a workflow changes the executions already running.', 'A running execution stays on the revision it started with.'),
    ],
    senior: [
      q('Three services must all succeed or be undone. How do you build it?', 'A saga: each step has a compensating action, called in reverse order from the except block. Every step and compensation is idempotent, and a failed compensation raises an alert for a person, because there is no distributed rollback.'),
      q('A step must wait three days for an approval. What do you use?', 'A callback endpoint: the workflow creates it, sends the URL to the approver’s system and waits with a timeout. It costs no compute while waiting. Plan what happens when the timeout passes.'),
    ],
    security: ['The workflow’s service account is what every step runs as. Give it only the calls in the definition, and do not log full payloads that hold personal data.'],
    cost: ['Steps are billed, external HTTP calls more than internal ones. A tight polling loop costs more than a callback or a longer sleep.'],
  },
  'gcp/secret': {
    inside: [
      b('A secret holds versions', 'The secret is a named container with a replication policy and IAM. Each value you add is a new version with its own number. A version’s content never changes.', ['Name', 'projects/p/secrets/db-password/versions/7']),
      b('The workload asks with its identity', 'The app calls access on a version, or the platform does it at start-up to set an environment variable or a mounted file.', ['Permission', 'secretmanager.versions.access']),
      b('IAM, then decryption', 'The call is checked, logged if data access logs are on, and the stored value is decrypted with Google managed keys or your Cloud KMS key.', ['Role', 'roles/secretmanager.secretAccessor']),
      b('latest follows new versions', 'The latest alias points at the newest enabled version. Pinning a number instead means a new value arrives with a deploy and can be rolled back.', ['Alias', 'versions/latest']),
      b('Rotation is announced, not done', 'A rotation schedule publishes a message to Pub/Sub. Your code must create the new credential in the target system and add it as a version.', ['Event', 'SECRET_ROTATE']),
      b('Old versions are retired', 'Disable a version first and watch for errors, then destroy it. A destroyed payload cannot be read again.', ['State', 'ENABLED, DISABLED, DESTROYED']),
    ],
    numbers: [
      d('Largest secret value', '64 KiB', 'https://docs.cloud.google.com/secret-manager/quotas'),
      i('Calls saved by caching a value for 5 minutes', 'from every request to 12 an hour per instance', 'Read at start-up or cache, unless rotation needs faster pickup.'),
    ],
    failures: [
      f('A service fails to start after a rotation.', 'It reads latest, and the new version is wrong or the database does not accept it yet.', 'Pin versions and deploy the change, or keep both credentials valid while switching.'),
      f('PERMISSION_DENIED on one instance only after deploy.', 'The new revision runs as a different service account with no accessor role.', 'Grant accessor on the secret to that account.'),
      f('A rotated password is not picked up for hours.', 'The value was read once at start and kept in an environment variable.', 'Read from a mounted file or the API with a short cache, or redeploy on rotation.'),
    ],
    traps: [
      t('Secret Manager rotates the database password for you.', 'It sends a reminder through Pub/Sub. You write the code that changes the credential.'),
      t('Putting the secret in an environment variable at deploy time is the same as referencing it.', 'A plain variable shows the value to anyone who can view the service. A secret reference keeps only the name there.'),
    ],
    senior: [
      q('Rotate a database password with no failed requests.', 'Use two database users. Change the password of the idle one, add it as a new version, move the app to it, then disable the old one after its connections have drained. One user with one password leaves a window where one side is wrong.'),
      q('How do you stop secrets from ending up in code and logs?', 'Secret scanning in CI, references in place of values, short-lived IAM credentials where possible, log filters, and a rule that nothing prints configuration objects. If one leaks, rotate first and investigate second.'),
    ],
    security: ['Grant accessor on the single secret, never on the project.', 'Set version destroy delay or a disable first process, so one mistake is not permanent.'],
    cost: ['You pay per active version and per access. Destroy old versions and cache reads.'],
  },
  'gcp/gemini': {
    inside: [
      b('The request is assembled', 'Your app sends system instructions, the conversation turns, tool declarations and any files. The model keeps no memory: what is not in the request does not exist for it.', ['Method', 'models.generateContent'], ['Fields', 'systemInstruction, contents, tools']),
      b('Auth and quota', 'IAM checks the caller. On pay as you go the request shares capacity, and a busy period can answer 429 resource exhausted.', ['Permission', 'aiplatform.endpoints.predict'], ['Error', '429 RESOURCE_EXHAUSTED']),
      b('The text becomes tokens', 'Input is split into tokens. A repeated long prefix can be served from the context cache at a discount.', ['usageMetadata', 'promptTokenCount, cachedContentTokenCount']),
      b('Tokens are generated one by one', 'The model predicts the next token, with temperature and other settings shaping the choice. Thinking models spend extra output tokens before the answer.', ['usageMetadata', 'thoughtsTokenCount'], ['Stream', 'streamGenerateContent']),
      b('Or it asks for a tool', 'Instead of text the model can return a function call with arguments. Your code runs it and sends the result back in a new request.', ['Part', 'functionCall {name, args}'], ['Reply', 'functionResponse']),
      b('Safety and finish', 'Filters can block the prompt or the answer. The finish reason tells whether the answer is complete, was cut at the token limit or was stopped.', ['finishReason', 'STOP, MAX_TOKENS, SAFETY']),
    ],
    numbers: [
      d('Smallest context that can be cached', '2,048 to 6,144 tokens, by model family', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/context-cache/context-cache-overview'),
      d('Discount on cached input tokens', '90% on Gemini 3 and 2.5 models', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/context-cache/context-cache-overview'),
      d('Requests in one batch job', 'Up to 200,000', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/multimodal/batch-prediction-gemini'),
    ],
    failures: [
      f('429 errors at busy hours.', 'Shared pay as you go capacity is exhausted for the model and region.', 'Retry with exponential backoff and jitter, use the global endpoint where allowed, queue batch work, or buy provisioned throughput.'),
      f('JSON parsing fails now and then.', 'The model wrapped the answer in text, or it was cut at the output limit.', 'Use a response schema, check finishReason and validate before use.'),
      f('The model follows instructions found inside a document.', 'Prompt injection: retrieved text and instructions share one context.', 'Separate and label untrusted content, give tools least privilege, and require approval for actions that cannot be undone.'),
    ],
    traps: [
      t('Fine-tuning is the way to give a model new company facts.', 'Facts belong in retrieval or grounding, which can be updated and cited. Tuning changes style and task behaviour.'),
      t('Temperature 0 makes answers identical every time.', 'It reduces variation but does not promise the same output across runs or model versions.'),
    ],
    senior: [
      q('How do you know a prompt or model change did not make things worse?', 'Keep a versioned set of real cases with expected properties, score new and old outputs with checks and a judge, review the differences by hand, then release to a small share of traffic and watch quality, latency and cost.'),
      q('Cut the cost of a chat feature by half without losing quality. How?', 'Measure tokens per request first. Route easy cases to a smaller model, cache the fixed prefix, shorten history with summaries, limit output tokens and move offline work to batch. Check each step against the evaluation set.'),
      q('The model service is down for an hour. What does your product do?', 'Timeouts and a circuit breaker, a second model or region if allowed, a clear degraded answer, and a queue for work that can wait. Never block the whole page on one model call.'),
    ],
    security: ['Keep API access on service accounts, not on keys in client apps.', 'Treat model output as untrusted input: escape it, validate it and never execute it directly.'],
    cost: ['Output tokens, including thinking tokens, cost more than input. Ask for short answers where they will do.'],
  },
  'gcp/embeddings': {
    inside: [
      b('Text is sent with a task type', 'The request carries one or many texts and says what they are for, such as a stored document or a search question. The task type changes the vector.', ['Field', 'task_type: RETRIEVAL_DOCUMENT'], ['Model', 'gemini-embedding-001']),
      b('The text is tokenized', 'Each input has a token limit. Longer text is cut or refused, which is why documents are split into chunks first.', ['Parameter', 'autoTruncate']),
      b('One vector comes back per input', 'The model returns a list of numbers. Texts with close meaning point in close directions. The numbers themselves have no readable meaning.', ['Response', 'embeddings.values: [0.012, -0.043, ...]']),
      b('A smaller size can be asked for', 'Fewer dimensions save storage and search time. A shortened vector may need to be normalised before comparing.', ['Parameter', 'outputDimensionality: 768']),
      b('Vectors are stored with their source', 'You keep the vector, the chunk id, its text and metadata such as owner and date. Questions must be embedded by the same model and size.', ['Row', 'id, vector, text, source, acl']),
    ],
    numbers: [
      d('Texts per request', '250, and 20,000 input tokens in total', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings'),
      d('Longest single text', '2,048 tokens', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings'),
      d('Default size of gemini-embedding-001', '3,072 dimensions', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings'),
    ],
    failures: [
      f('Search quality drops to near random after an update.', 'Questions are embedded by a new model while stored vectors are from the old one.', 'Version the index by model and size, re-embed everything, then switch.'),
      f('The answer is in the document but never found.', 'The chunk was too long and cut, or one chunk mixes many topics.', 'Chunk by structure with a small overlap, and keep titles with each chunk.'),
      f('A bulk load fails with quota errors.', 'Too many requests at once for the per minute quota.', 'Batch several texts per request, limit concurrency, retry with backoff or use batch inference.'),
    ],
    traps: [
      t('Vectors from two embedding models can be compared if the length is the same.', 'Each model has its own space. Equal length does not mean equal meaning.'),
      t('More dimensions always give better search.', 'The gain can be tiny while storage and latency grow. Test on your own questions.'),
    ],
    senior: [
      q('How do you move 100 million chunks to a new embedding model with no downtime?', 'Keep the old index serving, dual write new content to both, backfill in batch jobs with checkpoints, compare recall on a test set, switch reads behind a flag and delete the old index later. Budget the re-embedding cost first.'),
      q('How do you measure whether retrieval is good?', 'A set of real questions with the passages that answer them, then recall at k and ranking quality, split by language and document type. Fix chunking and filters before changing models.'),
    ],
    security: ['A vector can leak what its text said. Protect stored vectors like the source documents and filter by permission at query time.'],
    cost: ['Re-embedding unchanged text is wasted money. Store a hash of each chunk and skip the ones already done.'],
  },
  'gcp/vectorsearch': {
    inside: [
      b('An index is built', 'Vectors are grouped into shards and, in the tree-AH method, into leaf groups. Building takes time and is separate from answering queries.', ['Config', 'dimensions, distanceMeasureType, shardSize'], ['Field', 'leafNodeEmbeddingCount']),
      b('The index is deployed', 'An index answers nothing until it is deployed to an endpoint with machines. Those machines run and are billed even with no queries.', ['Object', 'IndexEndpoint, DeployedIndex']),
      b('A query vector arrives', 'The app embeds the question and sends the vector with the number of neighbours wanted and any filters.', ['Request', 'findNeighbors, neighborCount: 10']),
      b('Only some groups are searched', 'Approximate search looks at the closest groups, not all vectors. Searching more of them finds more true neighbours and takes longer.', ['Setting', 'fractionLeafNodesToSearch'], ['Trade', 'recall against latency']),
      b('Filters narrow the result', 'Restricts on tokens or numbers limit matches to what this user or tenant may see.', ['Field', 'restricts: {namespace: tenant, allow: [a42]}']),
      b('Updates flow in', 'With streaming updates new vectors are searchable soon after upsert. With batch updates a new set of files is merged, and deletions clear after compaction.', ['Method', 'STREAM_UPDATE or BATCH_UPDATE']),
    ],
    numbers: [
      d('Shard sizes', '2 GiB, 20 GiB or 50 GiB, fixed at creation', 'https://docs.cloud.google.com/vertex-ai/docs/vector-search/create-manage-index'),
      i('Recall at 0.95', '19 of the 20 true nearest neighbours are returned', 'Exact search has recall 1 and reads everything.'),
    ],
    failures: [
      f('Queries with a strict filter return fewer results than asked.', 'Few of the searched groups hold vectors that pass the filter.', 'Search more leaf nodes, ask for more candidates, or split large tenants into their own index.'),
      f('A deleted document still appears in answers.', 'The batch index has not compacted, or the delete was not sent to the index.', 'Use streaming updates for fast removal and check permissions again on the fetched document.'),
      f('The bill stays high with no traffic.', 'A deployed index keeps its machines running.', 'Undeploy unused indexes, and use a database with vector support for small sets.'),
    ],
    traps: [
      t('The closest vectors are always the right answers.', 'Closeness in meaning is not correctness. Keyword terms such as part numbers often need hybrid search and a reranker.'),
      t('The distance measure can be changed later.', 'It is set on the index. Changing it means building a new index.'),
    ],
    senior: [
      q('Vector Search or pgvector in your existing database?', 'pgvector when the set is modest, you want joins, filters and transactions beside the rows, and one system to run. A vector service when the scale or latency target is beyond it. Decide from measured recall and latency at real size.'),
      q('How do you serve many tenants with different document permissions?', 'Store tenant and access tags with each vector and filter inside the query, never after it, so that results are not lost or leaked. Check permission again when loading the text.'),
    ],
    security: ['Put the endpoint on private networking, and never let a client choose its own filter values.'],
    cost: ['Cost is machines times hours. Smaller vectors and fewer replicas are the main levers.'],
  },
  'gcp/agent': {
    inside: [
      b('A request joins a session', 'The managed runtime receives the message with a user and session id. The session holds the events so far and a small state for this conversation.', ['Objects', 'Session, Event, State']),
      b('Long-term memory is looked up', 'Memory Bank can return facts saved from earlier sessions of the same user. Only what is retrieved and added to the prompt reaches the model.', ['Scope', 'user_id']),
      b('The model is called', 'The agent sends instructions, history and the list of tools. The model answers with text or with a tool call.', ['Part', 'functionCall: get_order {id: 1042}']),
      b('The runtime runs the tool', 'Your function, an API or a data query runs with the agent’s identity. Its result is added to the session as an event and sent back to the model.', ['Part', 'functionResponse']),
      b('The loop goes on', 'Model and tools alternate until the model gives a final answer, or a step or time limit stops it.', ['Guard', 'max iterations, timeout']),
      b('The turn is stored and traced', 'Events are saved, memories may be generated in the background, and traces show each model and tool call with its time.', ['Memory generation', 'asynchronous']),
    ],
    numbers: [
      i('Model calls for a task with 3 tool uses', '4', 'Each call resends the history, so input tokens grow with every step.'),
      i('A sensible loop limit for a support agent', '5 to 10 steps', 'Set from your own traces.'),
    ],
    failures: [
      f('The agent calls the same tool again and again.', 'The tool returns an unclear error and the model keeps trying.', 'Return errors that say what to change, limit repeats and stop with a clear message.'),
      f('An action happens that the user did not ask for.', 'Text from a tool or document carried instructions, and the agent had a tool that could act.', 'Separate read and write tools, require approval for writes and check the user’s own permission inside the tool.'),
      f('Answers get slower and dearer as a chat grows.', 'The whole history is sent on every step.', 'Summarise older turns, keep large tool results out of the history and cache the fixed prefix.'),
    ],
    traps: [
      t('Session history and long-term memory are the same thing.', 'A session is one conversation. Memory is selected information kept across sessions and fetched when useful.'),
      t('The agent’s service account is enough to protect user data.', 'The agent acts for a user. The tool must check what that user may see, or the agent can be talked into showing anything.'),
    ],
    senior: [
      q('How do you test an agent before release?', 'Fixed scenarios with mocked tools, checking which tools were called with what arguments, plus an outcome score for the whole conversation and attacks through tool results. Compare with the previous version and release to a small share first.'),
      q('A tool call times out after the action may have happened. What should the agent do?', 'The tool takes an idempotency key derived from the session and step, so a retry is safe. If it cannot, the agent reports that the state is unknown and offers to check, and never claims success.'),
    ],
    security: ['Give each agent its own service account with only its tools’ permissions, and log every tool call with the user it was for.'],
    cost: ['Cost grows with steps times context size. Alert on tokens per session, not only on requests.'],
  },
  'gcp/docai': {
    inside: [
      b('A document is sent to a processor', 'A processor is a model of one kind, such as OCR, form, invoice or a custom extractor. The request carries the file bytes or a Cloud Storage address.', ['Method', 'processors.process or batchProcess'], ['Permission', 'documentai.processors.processOnline']),
      b('Pages are read', 'Each page is analysed for text, layout, tables and check marks, including from scans and photos.', ['Fields', 'pages[].paragraphs, tables, formFields']),
      b('Entities are extracted', 'A specialised or custom processor returns named fields with the value and where it was found.', ['Entity', 'total_amount: 1,240.50'], ['Field', 'textAnchor, pageAnchor']),
      b('Every item has a confidence', 'A score between 0 and 1 says how sure the model is. It is not the same as being right.', ['Field', 'confidence: 0.63']),
      b('Small files now, large files later', 'An online call returns at once for a few pages. Batch processing reads from Cloud Storage, writes JSON results there and finishes as a long-running operation.', ['Operation', 'projects/.../operations/123']),
      b('Your code decides', 'Check totals against line items, send low confidence fields to a person and record what was corrected.', ['Rule', 'if confidence < threshold: review']),
    ],
    numbers: [
      d('Largest file for online processing', '40 MB', 'https://docs.cloud.google.com/document-ai/limits'),
      d('Largest file for batch processing', '1 GB', 'https://docs.cloud.google.com/document-ai/limits'),
      d('Online page limit in imageless mode', '30 pages', 'https://docs.cloud.google.com/document-ai/limits'),
    ],
    failures: [
      f('Amounts are read wrongly on photographed receipts.', 'Blur, rotation or low resolution lowered recognition quality.', 'Check image quality at upload, ask for a new photo and review low confidence fields.'),
      f('A large batch fails for some files.', 'Those files are encrypted, too large or of an unsupported type.', 'Read the per document status in the operation metadata and send failures to a review queue.'),
      f('A layout change from one supplier breaks extraction.', 'The custom extractor was trained on the old layout only.', 'Monitor confidence per supplier, add new samples and retrain, and keep the old processor version until the new one passes.'),
    ],
    traps: [
      t('A high confidence score means the value is correct.', 'It is the model’s own estimate. Validate with business rules and sample checks.'),
      t('A general model is always better than a specialised processor for invoices.', 'A specialised processor returns a fixed schema with positions, which downstream systems need.'),
    ],
    senior: [
      q('Design invoice intake for 100,000 documents a month with an audit trail.', 'Upload to a bucket, event to a queue, batch or paced online processing, store the raw file, the JSON and the processor version, validate totals and supplier, route doubtful ones to people, and feed corrections back as training data.'),
      q('Where do you set the confidence threshold?', 'From labelled samples: per field, pick the level that gives the error rate the business accepts, and count how much goes to review. A wrong bank account costs more than a wrong note, so thresholds differ by field.'),
    ],
    security: ['Documents hold personal data. Use customer managed keys and retention rules on the input and output buckets, and choose the processor location for data residency.'],
    cost: ['Billed by page. Skip blank pages and duplicates before sending, and use the cheapest processor that returns what you need.'],
  },
  'gcp/build-core': {
    inside: [
      b('The browser finds the front door', 'DNS returns the global load balancer address and TLS ends at the edge.', ['Record', 'A app.example.com']),
      b('Static files stop at the cache', 'Images and scripts are answered by Cloud CDN. Only misses and dynamic calls go further.', ['Header', 'Cache-Control']),
      b('The app tier answers', 'Cloud Run instances serve the request. They keep no user state, so any instance can take any request.', ['Identity', 'one service account per service']),
      b('State is read and written', 'The service uses a database for records and a bucket for files, each with its own narrow role.', ['Roles', 'cloudsql.client, storage.objectViewer']),
      b('Slow work goes behind a queue', 'What the user need not wait for is queued or published, so a failure there does not fail the request.', ['Objects', 'Cloud Tasks queue or Pub/Sub topic']),
    ],
    numbers: [
      i('Availability of three parts in a row at 99.9% each', 'about 99.7%', 'Each dependency in the request path lowers the total.'),
      i('Requests served from cache on a content site', '70 to 90%', 'Depends on how much is personal.'),
    ],
    failures: [
      f('One slow dependency makes the whole site hang.', 'No timeouts, so requests pile up until instances are full.', 'Set timeouts shorter than the caller’s, limit retries and degrade the feature.'),
      f('The design survives a zone but not a bad deploy.', 'All traffic moves to the new version at once.', 'Split traffic between revisions and roll back on error rate.'),
    ],
    tradeoffs: [
      c('One region', 'Simple, cheap, strongly consistent data.', 'A region outage takes the service down.'),
      c('Two regions', 'Survives a region loss and is nearer to more users.', 'Data replication, cost and failover testing.'),
    ],
    notFor: ['A first prototype: start with one Cloud Run service and a database, and add parts when a number asks for them.'],
    security: ['Only the load balancer should be public. Databases use private addresses and services use their own accounts.'],
    cost: ['Parts that are billed by the hour, such as databases and load balancers, dominate a small system. Scale to zero parts dominate only under load.'],
    traps: [
      t('Adding a load balancer makes an app highly available.', 'It only helps if more than one healthy backend and a replicated data store stand behind it.'),
      t('A CDN in front removes the need for backend capacity.', 'Personal and write requests miss the cache, and a cold cache sends everything back.'),
    ],
    senior: [
      q('Walk me through what breaks first when traffic grows ten times.', 'Usually database connections and hot queries, then quotas and instance limits, then downstream APIs. Load test to find the order, add pooling, caching and queues, and raise quotas before launch.'),
      q('What recovery point and recovery time does this design give?', 'State them per failure: instance, zone, region, bad data. HA covers the first two in minutes with no loss; a region or a deleted table needs backups or replicas elsewhere, and a rehearsed restore.'),
    ],
    links: [{ label: 'Google Cloud Well-Architected Framework', url: 'https://cloud.google.com/architecture/framework' }],
  },
  'gcp/build-ai': {
    inside: [
      b('The question reaches your service', 'The app checks the user, rate limits, and creates a request id that every later call carries.', ['Field', 'user, session, trace id']),
      b('The question becomes a vector', 'An embedding model turns it into numbers with the same model used for the documents.', ['Model', 'gemini-embedding-001']),
      b('Passages are retrieved', 'Vector Search returns the closest chunks, filtered to what this user may read.', ['Result', 'ids, distances'], ['Filter', 'tenant']),
      b('The prompt is built', 'Instructions, passages with their ids, recent turns and the question are put together within a token budget.', ['Parts', 'system, retrieved, history, user']),
      b('The model answers and cites', 'Gemini writes the answer. The app checks that cited ids exist and streams the text.', ['finishReason', 'STOP']),
      b('The run is recorded', 'Tokens, latency, passages used and feedback are logged for evaluation.', ['Fields', 'tokens in and out, retrieved ids']),
    ],
    numbers: [
      i('Passages in a prompt', '3 to 8', 'More passages cost more and can distract the model.'),
      i('Share of answer latency spent in the model', 'most of it', 'Retrieval is usually a small part, so stream the answer.'),
    ],
    failures: [
      f('Confident answers about things that are not in the documents.', 'Retrieval found nothing useful and the model answered anyway.', 'Set a relevance threshold, instruct it to say it does not know and test with questions that have no answer.'),
      f('A user sees text from another team’s document.', 'Permissions were checked at ingestion but not at query time.', 'Filter the search by the user’s groups and check again when loading text.'),
    ],
    tradeoffs: [
      c('Retrieval at question time', 'Fresh, citable and permission aware.', 'More parts to run and tune.'),
      c('Whole documents in a long context', 'No index to build.', 'Higher token cost per question and a size limit.'),
    ],
    notFor: ['Exact totals or lookups over records: query the database and let the model only word the answer.'],
    security: ['Retrieved text is untrusted. It must not be able to change what tools may do.'],
    cost: ['The model calls usually cost more than search. Cache the fixed prompt prefix and common answers where permissions allow.'],
    traps: [
      t('RAG removes hallucination.', 'It reduces it. The model can still misread or go beyond the passages, so keep citations and evaluation.'),
      t('Bigger chunks give better answers.', 'They bring noise and cost. Test chunk sizes against real questions.'),
    ],
    senior: [
      q('Answers are poor. How do you find which half is at fault?', 'Check whether the right passage was retrieved. If not, fix parsing, chunking, filters, hybrid search or reranking. If it was, fix the prompt or model. Measure both on a fixed question set.'),
      q('How do documents stay current in the index?', 'Events on change and delete, an ingestion queue with retries and a dead-letter store, content hashes to skip unchanged chunks, and a nightly reconcile that removes orphans.'),
    ],
    links: [{ label: 'RAG architectures on Google Cloud', url: 'https://cloud.google.com/architecture/gen-ai-rag-vertex-ai-vector-search' }],
  },
}
