import type { Depth } from '../types'
import { b, c, d, f, i, q, t } from './cloudKit'

/** What a professional needs to know about each AWS lesson, by its id. Numbers were read on the linked pages in December 2026. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'aws/iam': {
    inside: [
      b('A request is signed', 'The caller signs the request with its access key using Signature Version 4. Workloads use temporary keys from STS, which also carry a session token. AWS rebuilds the signature to check it.', ['Header', 'Authorization: AWS4-HMAC-SHA256 Credential=ASIA...'], ['Header', 'X-Amz-Security-Token']),
      b('The request context is built', 'IAM collects the principal, the action, the resource ARN and facts about the request, such as source address, time, tags and whether MFA was used.', ['Action', 's3:GetObject'], ['Resource', 'arn:aws:s3:::reports/q4.pdf']),
      b('An explicit deny wins', 'All policies that apply are looked at first for a Deny. One matching Deny ends the evaluation, whatever else allows it.', ['Statement', '"Effect": "Deny"']),
      b('Organization limits are applied', 'Service control policies and resource control policies set the most that accounts may do. They grant nothing by themselves.', ['Level', 'organization, OU, account']),
      b('An allow must be found', 'Identity policies or the resource policy must allow the action. Permissions boundaries and session policies can only shrink it. Across accounts, both sides must allow.', ['Default', 'implicit deny']),
      b('The call is recorded', 'CloudTrail records management events by default. Object reads and other data events are recorded only when switched on.', ['Field', 'errorCode: AccessDenied']),
    ],
    numbers: [
      d('Session length of an assumed role', 'Maximum set on the role, 1 to 12 hours', 'https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html'),
      d('Size of a customer managed policy', '6,144 characters', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html', 'White space is not counted.'),
    ],
    failures: [
      f('AccessDenied although the role policy allows the action.', 'Something else in the chain says no: a service control policy, a permissions boundary, a resource or KMS key policy, or a session policy.', 'Read the error message for the policy type, then check CloudTrail and test with the policy simulator.'),
      f('A new role cannot be assumed for some seconds.', 'IAM is eventually consistent, so changes take time to reach every place.', 'Retry with backoff, and create roles before the deploy step that needs them.'),
      f('A third party role can be used by another of their customers.', 'The trust policy names their account but no external id.', 'Require sts:ExternalId in the trust policy.'),
    ],
    tradeoffs: [
      c('AWS managed policy', 'Ready made and updated by AWS.', 'Usually far wider than one workload needs.'),
      c('Customer managed policy', 'Scoped to your resources and reviewable in code.', 'You maintain it as the application changes.'),
      c('Attribute based access with tags', 'One policy serves many teams and new resources.', 'Tagging itself must be controlled.'),
    ],
    traps: [
      t('A service control policy grants permissions to an account.', 'It only limits. Identities still need an allow of their own, and the management account is not restricted by it.'),
      t('A resource policy that names another account is enough for cross-account access.', 'The calling identity in the other account also needs an identity policy that allows the action.'),
    ],
    senior: [
      q('An access key leaked. What do you do, in order?', 'Deactivate the key, search CloudTrail for what it did and from where, revoke sessions created from it with a deny on tokens issued before now, remove anything the attacker created, then replace long-lived keys with roles.'),
      q('How do you set up access for 200 accounts?', 'IAM Identity Center with permission sets mapped to groups from your identity provider, service control policies per organizational unit as guardrails, and roles for workloads. No IAM users for people.'),
      q('How do you let developers create roles without letting them become administrators?', 'Allow iam:CreateRole only when a given permissions boundary is attached, restrict iam:PassRole to named roles, and deny changes to the boundary itself.'),
    ],
    security: ['Turn on MFA for people and remove root access keys.', 'iam:PassRole with a wildcard is a path to taking over a stronger role.'],
    cost: ['IAM and STS are free. CloudTrail data events and their storage are not.'],
  },
  'aws/lb': {
    inside: [
      b('DNS returns several addresses', 'The load balancer has a DNS name that resolves to nodes in each enabled Availability Zone. The set of addresses changes as it scales, so clients must not pin an IP.', ['Name', 'my-alb-123.eu-west-1.elb.amazonaws.com']),
      b('A listener ends the connection', 'A listener on port 443 presents a certificate from ACM and ends TLS. The load balancer then reads the HTTP request.', ['Listener', 'HTTPS:443']),
      b('Rules choose a target group', 'Rules in priority order match host, path, headers or query. They can forward, redirect, answer with a fixed response or make the user sign in first.', ['Rule', 'path /api/* -> tg-api']),
      b('A healthy target is picked', 'The target group holds instances, IP addresses or a Lambda function. Health checks decide which get requests, by round robin or least outstanding requests.', ['Health check', 'GET /healthz']),
      b('The request is forwarded', 'A connection to the target carries the client address in a header. If nothing is sent or received within the idle timeout, the connection is closed.', ['Headers', 'X-Forwarded-For, X-Forwarded-Proto']),
      b('Targets leave gently', 'When a target is deregistered, it gets no new requests while those in flight are given time to finish.', ['State', 'draining']),
    ],
    numbers: [
      d('Idle timeout', '60 seconds by default', 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html'),
      d('Deregistration delay', '300 seconds by default', 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html'),
      d('Targets per load balancer', '1,000 by default, adjustable', 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-limits.html'),
      d('Rules per load balancer, excluding default rules', '100 by default, adjustable', 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-limits.html'),
    ],
    failures: [
      f('502 errors now and then under light load.', 'The app closes idle keep-alive connections sooner than the load balancer does, so a reused connection is already dead.', 'Set the app keep-alive timeout longer than the load balancer idle timeout.'),
      f('503 errors during every deploy.', 'The target group has no healthy targets, or new ones are not yet passing checks when old ones leave.', 'Raise minimum healthy percent, add a health check grace period and check the health path.'),
      f('504 errors on slow reports.', 'The target did not answer within the idle timeout.', 'Make the work asynchronous, or raise the timeout.'),
    ],
    traps: [
      t('An Application Load Balancer gives fixed IP addresses.', 'Its addresses change. Use a Network Load Balancer with Elastic IPs, or AWS Global Accelerator, when a partner must allow a fixed address.'),
      t('Health checks replace failed instances.', 'The load balancer only stops sending to them. An Auto Scaling group replaces them, and only if its health check type includes the load balancer.'),
    ],
    senior: [
      q('One Availability Zone becomes slow but still passes health checks. What can you do?', 'Shift traffic away with zonal shift in Route 53 Application Recovery Controller, having spare capacity in the other zones. Add deeper health signals and alarms per zone. Cross-zone behaviour decides how load spreads meanwhile.'),
      q('How do you release blue and green behind one load balancer?', 'Two target groups and a weighted forward rule. Move a small weight, watch errors per target group, then all. Sticky sessions can keep users on the old group, so plan for that.'),
    ],
    security: ['Put AWS WAF on the load balancer and allow the targets’ security group to receive traffic only from the load balancer’s group.', 'Redirect HTTP to HTTPS and pick a modern TLS policy.'],
    cost: ['You pay by the hour and by capacity units, which grow with new connections, active connections, bytes or rule evaluations, whichever is highest.'],
  },
  'aws/cdn': {
    inside: [
      b('DNS sends the user to an edge', 'CloudFront answers the name with addresses of a nearby edge location. TLS ends there, with your certificate from ACM in us-east-1.', ['Name', 'd111111abcdef8.cloudfront.net']),
      b('A behaviour is matched', 'The path pattern picks a cache behaviour: which origin, which methods, which policies and whether signed URLs are needed.', ['Pattern', '/static/*']),
      b('The cache key decides a hit', 'The cache policy says which headers, cookies and query strings are part of the key. The origin request policy says what else is forwarded on a miss.', ['Response header', 'X-Cache: Hit from cloudfront']),
      b('A miss goes to a regional cache', 'Before the origin, a regional edge cache or Origin Shield may hold the object. Many simultaneous requests for one object can be collapsed into one.', ['Header', 'X-Cache: Miss from cloudfront']),
      b('The origin is called securely', 'For a private S3 bucket, origin access control signs the request, and the bucket policy allows only this distribution.', ['Feature', 'origin access control']),
      b('The answer is stored for a while', 'Cache-Control from the origin and the minimum and maximum TTL of the policy decide how long. An invalidation removes it sooner.', ['Path', '/index.html']),
    ],
    numbers: [
      d('Default time to live without caching headers or a cache policy', '24 hours', 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html'),
      d('Invalidation paths free each month', 'First 1,000', 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PayingForInvalidation.html'),
      d('Requests per second per distribution', '250,000 by default, can be raised', 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-limits.html'),
    ],
    failures: [
      f('403 AccessDenied for files that exist in S3.', 'The bucket policy does not allow this distribution through origin access control, or a KMS key policy does not allow CloudFront.', 'Add the policy shown by the console, and allow decrypt on the key.'),
      f('Users see each other’s data.', 'A response that depends on a cookie or Authorization header was cached with a key that leaves it out.', 'Disable caching on personal paths, or include the value in the key.'),
      f('A very low hit ratio.', 'All headers, cookies or query strings are in the cache key.', 'Forward what the origin needs through the origin request policy and keep the cache key small.'),
    ],
    traps: [
      t('The certificate for a custom domain can be in the same Region as the application.', 'For CloudFront it must be requested or imported in us-east-1.'),
      t('S3 website endpoints work with origin access control.', 'A website endpoint is a custom origin and cannot use it. Use the bucket’s REST endpoint.'),
    ],
    senior: [
      q('CloudFront Functions or Lambda@Edge?', 'Functions for tiny changes on every request, such as rewrites, redirects and header checks, at very high rates. Lambda@Edge when you need network calls, request bodies or more time, at higher cost and latency.'),
      q('How do you protect an origin from a traffic storm on new content?', 'Origin Shield to funnel misses, request collapsing, sensible TTLs, stale content on error, and versioned object names so you do not invalidate everything at once.'),
    ],
    security: ['Restrict a custom origin so only CloudFront can reach it, with a secret header or the managed prefix list, and attach AWS WAF.'],
    cost: ['Data from AWS origins to CloudFront is not charged as internet egress, so a CDN can lower the bill even for hard to cache content.'],
  },
  'aws/apigw': {
    inside: [
      b('A request reaches an API stage', 'The API has stages, such as prod, each pointing to a deployment. A route or a resource and method is matched. Changes are live only after a deployment.', ['URL', 'https://abc.execute-api.region.amazonaws.com/prod/orders']),
      b('The caller is authorized', 'By IAM signature, a JWT or Cognito authorizer, or a Lambda authorizer whose answer can be cached.', ['Header', 'Authorization'], ['Error', '401 or 403']),
      b('Throttles are checked', 'A token bucket per account and Region, then stage, route and usage plan limits. When empty, the caller gets 429.', ['Error', '429 Too Many Requests']),
      b('The request is checked and mapped', 'REST APIs can validate the body against a model, serve from a cache and transform the request with a mapping template.', ['Cache key', 'path, parameters']),
      b('The integration is called', 'A Lambda function, an HTTP endpoint or another AWS API is called, with a limit on how long it may take.', ['Integration', 'AWS_PROXY']),
      b('The response is returned', 'With Lambda proxy integration the function must return the expected shape. Access logs and X-Ray show where the time went.', ['Shape', '{statusCode, headers, body}']),
    ],
    numbers: [
      d('Account throttle per Region', '10,000 requests per second, with a burst bucket of up to 5,000', 'https://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html'),
      d('Integration timeout, Regional REST API', '29 seconds', 'https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html'),
      d('Payload size', '10 MB', 'https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html'),
      d('REST API cache TTL', '300 seconds by default, up to 3,600', 'https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html'),
    ],
    failures: [
      f('504 while the Lambda function keeps running and succeeds.', 'The work takes longer than the integration timeout.', 'Return 202 and process through a queue or Step Functions, with a status endpoint.'),
      f('502 Malformed Lambda proxy response.', 'The function returned an object without the expected fields, or threw.', 'Return statusCode and a string body, and catch errors.'),
      f('429 for one API although its own traffic is low.', 'Another API in the account and Region used up the shared throttle.', 'Set stage and route throttles, and split heavy workloads into other accounts.'),
    ],
    traps: [
      t('API keys and usage plans secure an API.', 'Keys identify a client for quota and metering. Use IAM, JWT or a Lambda authorizer for authorization.'),
      t('HTTP APIs and REST APIs have the same features.', 'HTTP APIs are cheaper and lighter. Caching, request validation, usage plans with API keys and direct WAF association point to REST APIs.'),
    ],
    senior: [
      q('A downstream database can take 200 writes a second and you expect spikes of 2,000. Design the path.', 'API Gateway sends straight to SQS and answers 202. A consumer with bounded concurrency writes to the database. A dead-letter queue keeps failures and the client polls or gets a callback. Throttle at the gateway as a last guard.'),
      q('How do you release an API change safely?', 'Infrastructure as code, a canary on the stage with a small share of traffic, alarms on 5XX and latency, and automatic rollback. Version the path when the contract breaks.'),
    ],
    security: ['Add a resource policy or private API to limit who can reach it, and never log authorization headers.'],
    cost: ['Charged per call plus cache hours. At very high steady volume a load balancer is often cheaper.'],
  },
  'aws/run': {
    inside: [
      b('A task definition describes the work', 'It names the image, CPU, memory, ports, environment, log settings and two roles. A service keeps a wanted number of tasks from one revision of it.', ['Object', 'family:revision, desiredCount 3']),
      b('A task is placed', 'Fargate finds capacity in your subnets and gives the task its own network interface and private IP. There is no server for you to manage.', ['State', 'PROVISIONING, PENDING'], ['Network mode', 'awsvpc']),
      b('The image is pulled with the execution role', 'The platform pulls from ECR, reads secrets referenced in the definition and creates log streams using the task execution role.', ['Role', 'executionRoleArn']),
      b('The app runs with the task role', 'Your code gets temporary credentials for the task role from the container credentials endpoint. This is a different role.', ['Role', 'taskRoleArn']),
      b('The load balancer sends traffic', 'The task registers in a target group and receives requests once health checks pass. Auto scaling changes the count from a metric.', ['State', 'RUNNING, healthy']),
      b('A deploy replaces tasks', 'New tasks start, old ones drain, get SIGTERM and after the stop timeout SIGKILL. The circuit breaker can roll back a deploy that never gets healthy.', ['States', 'DEACTIVATING, STOPPING']),
    ],
    numbers: [
      d('Largest Fargate task size', '16 vCPU with up to 120 GB', 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-tasks-services.html'),
      d('Ephemeral storage', '20 GiB by default, up to 200 GiB', 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-task-storage.html'),
      d('Time from SIGTERM to SIGKILL', '30 seconds by default, 120 at most', 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_definition_parameters.html'),
    ],
    failures: [
      f('CannotPullContainerError and the task never starts.', 'The subnet has no route to ECR, or the execution role may not pull.', 'Add a NAT gateway or VPC endpoints for ECR, S3 and logs, and fix the role.'),
      f('Tasks start, fail health checks and are replaced in a loop.', 'The app starts slower than the health check allows, listens on another port or the security group blocks the load balancer.', 'Set a grace period, check the port and open it from the load balancer group.'),
      f('Exit code 137 under load.', 'The container used more memory than the task has and was killed.', 'Raise memory or lower work per task, then scale on a metric that matches the load.'),
    ],
    traps: [
      t('The task execution role is what your application uses to read S3.', 'The execution role is for starting the task. The application uses the task role.'),
      t('Fargate tasks in private subnets need no path to the internet.', 'They still must reach ECR, logs and secrets, through NAT or VPC endpoints.'),
    ],
    senior: [
      q('How do you deploy with no errors for users?', 'Minimum healthy percent at 100, health checks on a real readiness path, the app handling SIGTERM and finishing requests, a deregistration delay longer than the slowest request, and the circuit breaker with rollback or blue and green.'),
      q('Fargate or ECS on EC2 or Lambda?', 'Lambda for short event work with spiky load. Fargate for long running containers without server care. EC2 capacity when steady high use makes it cheaper or you need GPUs or host access. Say which number decided it.'),
      q('What should the service scale on?', 'The thing that saturates: requests per target for web work, CPU if it is compute bound, backlog per task for queue workers. Scale out fast and in slowly to avoid flapping.'),
    ],
    security: ['One task role per service, secrets from Secrets Manager or Parameter Store references, and no public IP on tasks.'],
    cost: ['Billed per vCPU and GB while the task runs, idle or not. Fargate Spot suits work that survives a two minute warning.'],
  },
  'aws/functions': {
    inside: [
      b('An event invokes the function', 'Synchronous callers wait for the answer. Asynchronous callers get 202 and Lambda queues the event. For queues and streams, Lambda polls them for you.', ['Invocation type', 'RequestResponse or Event']),
      b('Concurrency is checked', 'Each request in flight uses one execution environment. If the account or function limit is reached, the invoke is throttled.', ['Error', '429 TooManyRequestsException']),
      b('A cold start prepares an environment', 'Lambda creates a micro VM, loads your package, starts the runtime and runs the code outside the handler. SnapStart or provisioned concurrency can do this earlier.', ['Phase', 'Init'], ['Log', 'Init Duration']),
      b('The handler runs', 'It receives the event and a context. It uses temporary credentials of the execution role. CPU grows with the memory you set.', ['Arguments', 'event, context']),
      b('The environment is frozen and reused', 'After the response it is paused. The next request may reuse it, with global variables, open connections and files in /tmp still there.', ['Log', 'REPORT Duration, Max Memory Used']),
      b('Failures are handled by source', 'Asynchronous events are retried and can go to a destination. Queue messages return to the queue. Stream batches are retried and can block their shard.', ['Field', 'batchItemFailures']),
    ],
    numbers: [
      d('Concurrent executions per Region', '1,000 by default, can be raised', 'https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html'),
      d('Function timeout', '3 seconds by default, up to 30 minutes', 'https://docs.aws.amazon.com/lambda/latest/dg/configuration-timeout.html'),
      d('Scaling rate per function', '1,000 more environments every 10 seconds', 'https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html'),
      d('Synchronous payload', '6 MB request and 6 MB response', 'https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html'),
    ],
    failures: [
      f('Throttling of one function after another one gets busy.', 'All functions share the Region’s concurrency pool.', 'Set reserved concurrency on important functions and on noisy ones, and raise the quota.'),
      f('The database runs out of connections.', 'Each environment holds its own connection and there can be hundreds.', 'Use RDS Proxy, cap the function’s concurrency and reuse the connection across calls.'),
      f('One bad record stops a stream for hours.', 'The batch keeps failing and records stay in order behind it.', 'Report partial batch failures, bisect batches and set retry limits with an on-failure destination.'),
      f('Messages are processed twice.', 'The visibility timeout is shorter than the work, or a batch failed after some records were done.', 'Make the handler idempotent and set the queue timeout well above the function timeout.'),
    ],
    traps: [
      t('Reserved concurrency and provisioned concurrency are the same.', 'Reserved sets aside and caps capacity at no extra charge. Provisioned keeps environments initialized and is billed.'),
      t('A function in a VPC can reach the internet by default.', 'It needs a NAT gateway. A public subnet alone does not give it internet access.'),
    ],
    senior: [
      q('Cold starts hurt a user facing API. What are the options, in order of cost?', 'Smaller package and lazy imports, more memory for more CPU, SnapStart where the runtime supports it, then provisioned concurrency for the peak window. Measure Init Duration first, since often a slow dependency is the real cause.'),
      q('How do you make a payment handler safe to retry?', 'Take an idempotency key from the request, write it with a conditional put in DynamoDB before the side effect, store the result, and return the stored result on repeats. Expire old keys.'),
      q('When is Lambda the wrong choice?', 'Steady high load where containers are cheaper, work longer than the limit, very low latency without warm up, or a need for large local state or special hardware.'),
    ],
    security: ['One execution role per function. Resource policies decide who may invoke, so check them for public or wide principals.'],
    cost: ['Billed by requests and GB-seconds. More memory can be cheaper if the function finishes sooner. Test it.'],
  },
  'aws/gke': {
    inside: [
      b('You talk to the control plane', 'EKS runs the Kubernetes API server and etcd across zones. kubectl authenticates with an IAM identity, mapped to Kubernetes rights by access entries.', ['Auth', 'aws eks get-token']),
      b('The scheduler places pods', 'Pods go to nodes from managed node groups, Karpenter or Auto Mode, or each pod gets its own Fargate capacity.', ['Event', 'FailedScheduling']),
      b('Pods get VPC addresses', 'The VPC CNI plugin gives each pod an IP from your subnet, taken from the node’s network interfaces. The instance type limits how many fit.', ['Mode', 'secondary IP']),
      b('Pods get AWS credentials', 'With EKS Pod Identity or IAM roles for service accounts, a pod receives temporary credentials for its own role, not the node’s role.', ['Object', 'ServiceAccount -> IAM role']),
      b('Traffic comes in', 'The AWS Load Balancer Controller turns Ingress and Service objects into load balancers that target pod IPs.', ['Object', 'Ingress -> ALB']),
      b('Versions move on', 'You upgrade the control plane one minor version at a time, then add-ons and nodes. Nodes are drained, which respects disruption budgets.', ['Object', 'PodDisruptionBudget']),
    ],
    numbers: [
      d('Standard support for a Kubernetes version', '14 months, then 12 months of extended support', 'https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html'),
      d('Clusters per Region', '100 by default, can be raised', 'https://docs.aws.amazon.com/general/latest/gr/eks.html'),
      d('Managed node groups per cluster', '30 by default, can be raised', 'https://docs.aws.amazon.com/general/latest/gr/eks.html'),
    ],
    failures: [
      f('Pods stay Pending with free CPU on the nodes.', 'The subnet or the node has no free IP address left.', 'Use larger subnets, prefix delegation or other instance types.'),
      f('AccessDenied from a pod that has the right role on paper.', 'The service account is not associated, or the pod was created before the association.', 'Check the association and annotation, then restart the pods.'),
      f('An upgrade stalls while draining.', 'A disruption budget allows no eviction.', 'Keep at least one replica spare and set budgets that allow one pod to move.'),
    ],
    traps: [
      t('The node IAM role is the right place for application permissions.', 'Every pod on the node could then use them. Give each workload its own role.'),
      t('EKS upgrades nodes and add-ons for you when the control plane is upgraded.', 'In standard setups you upgrade them too. Auto Mode and Fargate take over part of that work.'),
    ],
    senior: [
      q('How do you keep a cluster available when a zone fails?', 'Nodes and replicas in three zones with topology spread, enough spare capacity for one zone’s load, zonal EBS volumes replaced by replication in the application or EFS, and load balancers in each zone.'),
      q('ECS or EKS for a new team?', 'ECS when you want AWS native simplicity and no cluster upkeep. EKS when you need the Kubernetes ecosystem, portability or an existing platform team. The cost is upgrades and add-on care every few months.'),
    ],
    security: ['Restrict the public API endpoint, use network policies to deny by default and encrypt secrets with KMS.'],
    cost: ['Each cluster has an hourly fee, higher in extended support. Bin packing with Karpenter and Spot for tolerant workloads are the main savings.'],
  },
  'aws/gce': {
    inside: [
      b('You launch from an image', 'The request names an AMI, instance type, subnet, security groups and an instance profile. A launch template keeps these together.', ['Call', 'RunInstances'], ['State', 'pending']),
      b('Capacity and volumes', 'EC2 finds hardware in the zone. The root EBS volume is created from the snapshot and attached over the network.', ['Error', 'InsufficientInstanceCapacity']),
      b('The guest boots', 'User data runs on first start. The instance reads facts and role credentials from the metadata service, which with IMDSv2 needs a session token.', ['Address', '169.254.169.254'], ['State', 'running']),
      b('Health is watched', 'System status checks find host problems and instance status checks find guest problems. Automatic recovery can move the instance to new hardware.', ['Checks', 'system, instance']),
      b('A group keeps the fleet', 'An Auto Scaling group spreads instances across zones, replaces unhealthy ones and scales by a policy.', ['Fields', 'min, desired, max']),
      b('Stop or terminate', 'A stopped instance keeps its EBS volumes, which are still billed. Instance store data is lost. A terminated instance is gone.', ['States', 'stopping, terminated']),
    ],
    numbers: [
      d('Uptime commitment across zones in a Region', '99.99%', 'https://aws.amazon.com/compute/sla/', 'A single instance: 99.5%.'),
      d('Spot interruption warning', 'Two minutes', 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html'),
      d('Health check grace period set by the console', '300 seconds; the CLI and SDK default is 0', 'https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-check-grace-period.html'),
    ],
    failures: [
      f('The group launches and terminates instances again and again.', 'The health check starts before the application is ready, or user data fails.', 'Set the grace period or a lifecycle hook, and read the boot log.'),
      f('A scale out fails in one zone.', 'That zone has no capacity of the instance type just now.', 'Use a mixed instances policy with several types and zones, or Capacity Reservations for what must start.'),
      f('A volume is slow during peak.', 'It reached its IOPS or throughput limit, or the instance’s EBS bandwidth.', 'Change to gp3 with more provisioned performance or a larger instance.'),
    ],
    traps: [
      t('An EBS volume can be attached to an instance in another zone.', 'It lives in one zone. Copy it through a snapshot.'),
      t('Savings Plans reserve capacity.', 'They give a lower price for a commitment. Capacity Reservations are what hold capacity.'),
    ],
    senior: [
      q('How would you patch a fleet with no downtime?', 'Bake a new AMI, update the launch template and run an instance refresh with minimum healthy percentage and checkpoints, with automatic rollback on alarms. Do not patch machines by hand.'),
      q('A single instance application must recover in another Region. What do you need?', 'AMIs and snapshots copied there, data replication that matches the recovery point, infrastructure as code, DNS failover and a tested runbook. State the measured recovery time.'),
    ],
    security: ['Require IMDSv2, use Session Manager in place of open SSH ports and encrypt EBS by default.'],
    cost: ['Right size first, then commit with Savings Plans for the base and use Spot for work that can be interrupted.'],
  },
  'aws/storage': {
    inside: [
      b('A signed request names bucket and key', 'The request is checked against IAM, the bucket policy and Block Public Access. Keys are flat strings, so folders are only a naming habit.', ['Request', 'PUT /reports/2026/q4.pdf']),
      b('Large objects go in parts', 'Multipart upload sends parts in parallel, each with a checksum, then one call joins them. A part that fails is sent again alone.', ['Calls', 'CreateMultipartUpload, UploadPart, CompleteMultipartUpload']),
      b('Data is stored across zones', 'Most storage classes keep data in at least three Availability Zones. It is encrypted by default with S3 managed keys, or with your KMS key.', ['Header', 'x-amz-server-side-encryption: AES256']),
      b('The write is strongly consistent', 'Once the call succeeds, reads and lists see the new object. With versioning, the old one stays as an earlier version.', ['Headers', 'ETag, x-amz-version-id']),
      b('Conditional writes guard races', 'A write can require that no object exists at the key, or that the ETag is unchanged. Otherwise the last writer wins.', ['Header', 'If-None-Match: *'], ['Error', '412 Precondition Failed']),
      b('Events, replication, lifecycle', 'S3 can notify Lambda, SQS, SNS or EventBridge. Replication copies to another bucket later. Lifecycle rules move or expire objects.', ['Event', 's3:ObjectCreated:Put']),
    ],
    numbers: [
      d('Request rate per partitioned prefix', 'At least 3,500 writes and 11,000 reads per second', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html'),
      d('Largest single PUT', '5 GB', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/upload-objects.html'),
      d('Parts in one multipart upload', '10,000, each 5 MiB to 5 GiB', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html'),
      d('Replication Time Control', '99.9% of objects within 15 minutes', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-time-control.html'),
    ],
    failures: [
      f('503 Slow Down during a heavy job.', 'The request rate on a key range rose faster than S3 could split it.', 'Spread keys over more prefixes, ramp up and retry with backoff and jitter.'),
      f('The bill grows although files were deleted.', 'With versioning, deletes only add a marker, and unfinished multipart uploads keep their parts.', 'Add lifecycle rules to expire old versions and abort incomplete uploads.'),
      f('AccessDenied for an object in another account.', 'A KMS key policy does not allow the reader, or ownership and bucket policy do not match.', 'Allow decrypt on the key and keep Object Ownership set to bucket owner enforced.'),
    ],
    traps: [
      t('Replication copies objects that were already in the bucket.', 'A replication rule applies to new writes. Use S3 Batch Replication for existing objects.'),
      t('Governance and compliance mode of Object Lock are the same.', 'Special permission can bypass governance mode. In compliance mode nobody can delete before the date, not even the root user.'),
      t('One Zone-IA is as resilient as Standard-IA.', 'It keeps data in one zone and is lost if that zone is destroyed.'),
    ],
    senior: [
      q('How do you protect backups from ransomware with stolen admin rights?', 'A separate backup account, Object Lock in compliance mode, versioning, a service control policy that denies changes to the protection, KMS keys the source account cannot delete, and restore tests.'),
      q('Millions of small files make analytics slow and costly. What do you change?', 'Compact into large columnar files such as Parquet, partition by the columns you filter on, and keep the raw files in a colder class with a lifecycle rule.'),
      q('How do you give a browser a safe upload?', 'The server checks the user and returns a presigned URL or POST policy for one key with a short expiry and size limit. An event then scans and moves the file from a quarantine prefix.'),
    ],
    security: ['Keep Block Public Access on for the account and require TLS with a bucket policy.'],
    cost: ['Colder classes add retrieval fees, minimum days and a minimum billed object size. Intelligent-Tiering suits unknown access patterns.'],
  },
  'aws/files': {
    inside: [
      b('A file system with mount targets', 'You create a file system and one mount target, a network interface with a security group, in each zone where clients run.', ['DNS', 'fs-123.efs.region.amazonaws.com']),
      b('A client mounts it over NFS', 'The EFS mount helper mounts it with NFS 4.1, optionally with TLS and IAM authorization. Programs then use ordinary file calls.', ['Command', 'mount -t efs -o tls fs-123:/ /mnt/data']),
      b('A write is stored across zones', 'For a Regional file system the data is stored in several zones before the write is acknowledged. One Zone keeps it in one.', ['Type', 'Regional or One Zone']),
      b('Others see it after close', 'EFS gives close-to-open consistency: a client that opens a file after another closed it sees the changes. File locks coordinate writers.', ['Semantics', 'close-to-open']),
      b('Access points narrow a view', 'An access point fixes the user, group and root directory for an application, such as one Lambda function or container.', ['Object', 'fsap-0abc']),
      b('Cold files move down', 'Lifecycle management moves files not used for a while to a cheaper class, read at a higher latency and with a fee.', ['Classes', 'Standard, IA, Archive']),
    ],
    numbers: [
      d('Latency, Regional file system with Elastic throughput', 'About 1 ms reads and 2.7 ms writes', 'https://docs.aws.amazon.com/efs/latest/ug/performance.html'),
      i('Opening 10,000 small files', '10,000 network round trips or more', 'Latency per file matters more than bandwidth.'),
    ],
    failures: [
      f('The mount command hangs.', 'The security group of the mount target does not allow NFS from the client, or there is no mount target in that zone.', 'Allow TCP 2049 from the client group and add the mount target.'),
      f('Throughput drops after a few busy days.', 'In bursting mode the burst credits ran out.', 'Use Elastic or Provisioned throughput.'),
      f('A build on EFS is many times slower than on a local disk.', 'Thousands of small serial operations each pay network latency.', 'Work in local storage and copy results, or parallelize.'),
    ],
    traps: [
      t('EFS can be mounted by Windows servers.', 'It is an NFS service for Linux. Windows file shares point to Amazon FSx for Windows File Server.'),
      t('An EBS volume is an equal way to share files between many instances.', 'EBS is block storage in one zone, attached to one instance in the usual case. Sharing across zones points to EFS.'),
    ],
    senior: [
      q('Containers in several zones need shared uploads. EFS or S3?', 'S3 unless the software needs file paths and locking. S3 is cheaper and scales further. EFS keeps the code unchanged at a higher price per GB and per operation.'),
      q('How do you protect the data?', 'AWS Backup with copies to another account and Region, EFS replication for a low recovery point, IAM and access points so one app cannot read another’s folder, and a restore rehearsal.'),
    ],
    security: ['Require TLS and IAM authorization in the file system policy, and use access points per application.'],
    cost: ['Regional Standard is the dearest class. Lifecycle rules usually cut the bill the most.'],
  },
  'aws/sql': {
    inside: [
      b('The app connects', 'It resolves the endpoint name and opens a TLS connection, with a password or a short-lived IAM token. RDS Proxy can stand in between and share connections.', ['Port', '5432'], ['Proxy', 'multiplexing']),
      b('A write is logged first', 'The engine writes the change to its log and keeps the changed pages in memory. Commit waits for the log.', ['Log', 'WAL or binlog']),
      b('Multi-AZ replicates synchronously', 'In a Multi-AZ instance deployment the write reaches a standby in another zone before commit returns. That standby serves no reads.', ['Commit', 'waits for the standby']),
      b('Read replicas copy later', 'Read replicas receive changes asynchronously and can be behind. They can be promoted to a new database.', ['Metric', 'ReplicaLag']),
      b('Failover moves the name', 'On failure the standby is promoted and the DNS name points to it. Clients must reconnect and not cache the old address.', ['Endpoint', 'same name, new host']),
      b('Backups allow going back', 'Daily snapshots plus transaction logs allow restore to a chosen second as a new instance.', ['Log upload', 'every 5 minutes']),
    ],
    numbers: [
      d('Automated backup retention', '0 to 35 days; 0 turns it off', 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.BackupRetention.html'),
      d('How often transaction logs are uploaded', 'Every five minutes', 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html', 'This bounds what a restore can lose.'),
      d('Lifetime of an IAM database token', '15 minutes', 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html'),
    ],
    failures: [
      f('"Too many connections" after scaling out the app.', 'Each app instance or Lambda environment holds its own connections.', 'Use RDS Proxy, smaller pools and a concurrency cap.'),
      f('Errors for minutes after a failover although the database is up.', 'The client kept the old DNS answer or dead pooled connections.', 'Lower DNS caching, validate connections and retry, or connect through RDS Proxy.'),
      f('Writes stop with storage full.', 'The volume filled with data, logs or a stuck replication slot.', 'Turn on storage autoscaling, alarm on free storage and find what keeps the logs.'),
    ],
    traps: [
      t('A Multi-AZ instance deployment can serve reads from the standby.', 'It cannot. A Multi-AZ DB cluster has two readable standbys, and read replicas are another option.'),
      t('A cross-Region read replica gives automatic regional failover.', 'Promotion is a step you take or automate, and data can be lost by the replication delay. Aurora Global Database is built for faster regional recovery.'),
    ],
    senior: [
      q('Upgrade a large database to a new major version with little downtime.', 'Use a blue and green deployment: build the new side, keep it in sync, test it, then switch. Know the limits, keep a way back before writes start on the new side and rehearse on a copy.'),
      q('Reads are 90% of load and the primary is hot. Options?', 'Fix the queries and indexes, cache hot reads, send stale tolerant reads to replicas, then scale up. Sharding or moving a workload to DynamoDB comes last because it changes the application.'),
    ],
    security: ['Private subnets, security groups from the app only, TLS required and passwords in Secrets Manager with rotation.'],
    cost: ['Multi-AZ about doubles instance and storage cost. Stopped instances still pay for storage.'],
  },
  'aws/firestore': {
    inside: [
      b('A request names a table and key', 'The signed HTTPS call carries the partition key and, if the table has one, the sort key. IAM can restrict rows by key with a condition.', ['Call', 'PutItem'], ['Condition key', 'dynamodb:LeadingKeys']),
      b('The key is hashed to a partition', 'A hash of the partition key picks the storage partition. All items with one partition key live together, ordered by sort key.', ['Keys', 'PK=USER#42, SK=ORDER#2026-12']),
      b('The write reaches three copies', 'A leader replica writes and forwards to replicas in other zones. It answers once a majority has it.', ['Capacity', '1 write unit per KB']),
      b('Conditions are checked', 'A condition expression makes the write succeed only if the item is as expected. This gives optimistic locking and idempotency.', ['Expression', 'attribute_not_exists(PK)'], ['Error', 'ConditionalCheckFailedException']),
      b('Reads choose consistency', 'Reads are eventually consistent unless you ask for strong. Global secondary indexes are updated afterwards and allow eventual reads only.', ['Field', 'ConsistentRead: true']),
      b('Streams tell others', 'A stream records each change in order per item. Lambda can react, and global tables copy changes to other Regions.', ['Record', 'OldImage, NewImage']),
    ],
    numbers: [
      d('Largest item', '400 KB', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html'),
      d('Limit per partition', '3,000 read units and 1,000 write units a second', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html'),
      d('New on-demand table', 'Sustains 4,000 writes and 12,000 reads a second', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html'),
      d('Actions in one transaction', 'Up to 100', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html'),
    ],
    failures: [
      f('Throttling while the table has spare capacity.', 'One partition key takes most of the traffic.', 'Choose a key with many values, add a shard suffix or cache the hot item.'),
      f('Writes to the table are throttled after adding an index.', 'The global secondary index has too little capacity or a hot key, and back pressure reaches the table.', 'Give the index enough capacity and a well spread key.'),
      f('A query returns only some of the items.', 'Results are cut at 1 MB per page.', 'Follow LastEvaluatedKey until it is absent.'),
    ],
    traps: [
      t('A filter expression reduces the read cost.', 'It is applied after the items are read. You pay for what was read.'),
      t('Global tables give strong consistency across Regions by default.', 'The default mode replicates asynchronously and the last writer wins. Multi-Region strong consistency is a separate mode.'),
    ],
    senior: [
      q('Design the keys for orders that are read by customer, by id and by day.', 'Start from the access patterns: partition by customer with sort by date and order id, an index keyed by order id, and a day index with a shard number so one day is not one hot key. Avoid scans.'),
      q('Two workers update the same balance. How do you stay correct?', 'An atomic update with a condition, or a version attribute checked in the condition and retried on failure, or a transaction when two items change together. Never read then write without a condition.'),
    ],
    security: ['Use point in time recovery and deletion protection, and limit items per tenant with leading key conditions.'],
    cost: ['On-demand suits unknown or spiky load. Provisioned with auto scaling and reserved capacity suits steady load. Large items multiply units.'],
  },
  'aws/memorystore': {
    inside: [
      b('A client connects in the VPC', 'The cluster has endpoints inside your subnets. TLS and authentication with users or IAM are settings.', ['Endpoint', 'primary, reader or configuration'], ['Port', '6379']),
      b('The key picks a shard', 'In cluster mode the key is hashed to one of 16,384 slots, each owned by a shard. Cluster aware clients send the command to the right node.', ['Reply', 'MOVED 3999 10.0.1.4:6379']),
      b('The command runs in memory', 'The engine runs commands one at a time per shard, so each command is atomic and a slow one delays the rest.', ['Commands', 'GET, SET key value EX 300, INCR']),
      b('Replicas follow', 'The primary sends changes to replicas asynchronously. Replicas can serve reads that may be slightly old.', ['Metric', 'ReplicationLag']),
      b('Memory pressure evicts', 'At the memory limit, keys are dropped by the maxmemory policy, or writes fail if nothing may be dropped.', ['Metric', 'Evictions']),
      b('Failover promotes a replica', 'With Multi-AZ a replica in another zone becomes primary and the endpoint follows. Writes not yet copied can be lost.', ['Event', 'failover']),
    ],
    numbers: [
      d('Nodes or shards per cluster', 'Up to 500 on engine 5.0.6 or later', 'https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/CacheNodes.NodeGroups.html'),
      i('A 95% hit ratio', '1 request in 20 reaches the database', 'A cold cache sends all 20.'),
    ],
    failures: [
      f('CROSSSLOT errors after moving to cluster mode.', 'One command or transaction uses keys on different shards.', 'Use a hash tag so related keys share a slot, or split the command.'),
      f('The database is overloaded after a node is replaced.', 'The new node is empty and every request misses.', 'Run replicas, warm the cache, spread expiry times and limit database concurrency.'),
      f('CPU of one node is at the limit while others are idle.', 'A hot key or a heavy command sits on one shard.', 'Split the key, read it from replicas or cache it in the application.'),
    ],
    traps: [
      t('ElastiCache can be the only copy of important data.', 'Replication is asynchronous and nodes can be lost. A durable in-memory database is Amazon MemoryDB.'),
      t('Memcached and Valkey are interchangeable.', 'Memcached has no replication, persistence or failover. Choose Valkey or Redis OSS for those.'),
    ],
    senior: [
      q('Cache aside or write through?', 'Cache aside is simple and only holds what is read, but the first read misses and can be stale until expiry. Write through keeps it fresh at the cost of writing data that may never be read. Always keep a time to live.'),
      q('Sessions must survive a zone failure. What do you set?', 'A replication group with Multi-AZ and automatic failover, clients that reconnect, and an application that can sign the user in again if the last write was lost.'),
    ],
    security: ['Turn on encryption in transit and at rest, use role based access control and a security group that allows only the app.'],
    cost: ['Node hours dominate. Reserved nodes for steady caches; serverless for uneven load after comparing the price at your volume.'],
  },
  'aws/bigquery': {
    inside: [
      b('A query is submitted', 'Athena runs SQL on data that stays in S3. The query goes to a workgroup, which holds settings, limits and the result location.', ['Call', 'StartQueryExecution'], ['State', 'QUEUED']),
      b('The catalog says where data is', 'The Glue Data Catalog gives the table schema, file format and S3 location. No data is loaded into a database first.', ['Object', 'database.table, partitions']),
      b('Partitions are pruned', 'A filter on a partition column limits which S3 folders are listed and read. Partition projection computes them without catalog lookups.', ['Filter', "WHERE dt = '2026-12-01'"]),
      b('Workers scan the files', 'Columnar formats let only the needed columns and row groups be read. Compressed, larger files scan less and faster.', ['Format', 'Parquet or ORC'], ['State', 'RUNNING']),
      b('Results are written to S3', 'The result is a file in the workgroup’s location, encrypted if set, and read back by the client.', ['State', 'SUCCEEDED'], ['Field', 'DataScannedInBytes']),
    ],
    numbers: [
      d('Smallest amount billed per query', '10 MB, rounded up to the next megabyte', 'https://aws.amazon.com/athena/pricing/'),
      d('DML query timeout', '30 minutes by default, can be raised', 'https://docs.aws.amazon.com/general/latest/gr/athena.html'),
      d('Active DML queries', '200 in us-east-1 by default, lower in other Regions', 'https://docs.aws.amazon.com/general/latest/gr/athena.html'),
    ],
    failures: [
      f('A query returns no rows for data that is in S3.', 'New partitions were never added to the catalog.', 'Add the partitions, use partition projection or let the writing job register them.'),
      f('HIVE_BAD_DATA or HIVE_PARTITION_SCHEMA_MISMATCH.', 'Files do not match the table schema, or partitions have an older one.', 'Validate on write, evolve schemas by adding columns, or use an Iceberg table.'),
      f('"Query exhausted resources at this scale factor".', 'A large sort, join or distinct needs more memory than one query gets.', 'Filter earlier, put the larger table on the left of the join, or pre aggregate.'),
    ],
    traps: [
      t('LIMIT reduces the cost of an Athena query.', 'Cost follows the bytes scanned. Partitioning, columnar files and compression reduce it.'),
      t('Athena and Redshift answer the same need.', 'Athena suits ad hoc queries on files with no cluster. Redshift suits heavy, frequent, complex warehouse work.'),
    ],
    senior: [
      q('Log analysis costs rose ten times. How do you bring them down?', 'Convert to Parquet, partition by date and the common filter, compact small files, set a per query scan limit in the workgroup and give each team its own workgroup to see who scans what.'),
      q('How do you restrict analysts to some columns and rows of the lake?', 'Register the data with Lake Formation, grant column and row level permissions to roles, and remove direct S3 access so the grants cannot be bypassed.'),
    ],
    security: ['The result bucket holds data too. Encrypt it, expire old results and enforce the location in the workgroup.'],
    cost: ['Set a bytes scanned limit per query on each workgroup.'],
  },
  'aws/pubsub': {
    inside: [
      b('A publisher sends to a topic', 'The message has a body and attributes. A FIFO topic also needs a message group id and drops duplicates within a window.', ['Call', 'sns:Publish'], ['Returns', 'MessageId']),
      b('SNS stores it and fans out', 'The message is stored redundantly, then delivery starts to every subscription at once.', ['Targets', 'SQS, Lambda, HTTP, email']),
      b('Filter policies decide', 'A subscription may match on attributes or body fields. Messages that do not match are not delivered to it.', ['Policy', '{"type": ["order_placed"]}']),
      b('Delivery to each endpoint', 'The queue or function gets the message. With raw delivery the SNS envelope is left out.', ['Envelope', 'Type, MessageId, Message, Signature']),
      b('Failures are retried', 'The retry plan depends on the protocol. AWS endpoints are retried far longer than HTTP or email. A subscription dead-letter queue catches what never arrives.', ['Setting', 'RedrivePolicy']),
    ],
    numbers: [
      d('Retries to SQS and Lambda endpoints', '100,015 attempts over 23 days', 'https://docs.aws.amazon.com/sns/latest/dg/sns-message-delivery-retries.html'),
      d('Subscriptions per standard topic', '12,500,000', 'https://docs.aws.amazon.com/general/latest/gr/sns.html'),
      d('Topics per account', '100,000 standard, 1,000 FIFO', 'https://docs.aws.amazon.com/general/latest/gr/sns.html'),
    ],
    failures: [
      f('A queue subscribed to a topic receives nothing.', 'The queue policy does not let the topic send, or the KMS key of the queue does not allow SNS.', 'Allow sqs:SendMessage from the topic ARN and add the service to the key policy.'),
      f('Messages are filtered out silently.', 'The filter policy does not match the attribute names, types or values that are sent.', 'Check the filtered out metrics and test the policy with real messages.'),
      f('An HTTP endpoint misses events after an outage.', 'The retry plan ended and no dead-letter queue was set.', 'Add a dead-letter queue, or put SQS between and let the service pull.'),
    ],
    traps: [
      t('SNS keeps messages for a consumer that was down, like a queue.', 'SNS pushes and retries, but does not hold a backlog to be read later. Add an SQS queue per consumer.'),
      t('A FIFO topic can deliver to any subscriber type.', 'Ordering and deduplication are kept with SQS queues, not with HTTP or email endpoints.'),
    ],
    senior: [
      q('Design an order event used by billing, stock and email.', 'One topic, one queue per consumer with its own dead-letter queue, filters where a consumer wants only some events, idempotent handlers and an event schema with a version. A slow email service then cannot hurt billing.'),
      q('SNS, EventBridge or Kinesis?', 'SNS for fast fan out to many subscribers. EventBridge for routing by content, many AWS and SaaS sources and archive with replay. Kinesis for an ordered stream that several readers replay at high volume.'),
    ],
    security: ['Restrict who may publish and subscribe in the topic policy, and have HTTP subscribers verify the message signature.'],
    cost: ['Charged per publish and per delivery by protocol. Filtering at the subscription saves queue and function cost.'],
  },
  'aws/tasks': {
    inside: [
      b('A producer sends a message', 'The queue stores it redundantly and returns an id. A delay can hide it for a while.', ['Call', 'SendMessage'], ['Field', 'DelaySeconds']),
      b('A consumer polls', 'ReceiveMessage returns up to ten messages. Long polling waits for some to arrive, which saves empty calls.', ['Field', 'WaitTimeSeconds: 20']),
      b('The message is hidden, not removed', 'While the consumer works, the visibility timeout hides it from others. A receipt handle identifies this receive.', ['Field', 'ReceiptHandle']),
      b('Delete on success', 'Only DeleteMessage removes it. If the consumer crashes or is too slow, the message becomes visible again.', ['Call', 'DeleteMessage']),
      b('Too many receives go aside', 'After the redrive policy’s count, the message moves to a dead-letter queue for a person or a repair job.', ['Setting', 'maxReceiveCount'], ['Attribute', 'ApproximateReceiveCount']),
      b('FIFO keeps order per group', 'In a FIFO queue messages with one group id come in order, and a duplicate id is dropped within the deduplication window.', ['Fields', 'MessageGroupId, MessageDeduplicationId']),
    ],
    numbers: [
      d('Visibility timeout', '30 seconds by default, up to 12 hours', 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html'),
      d('Message retention', '4 days by default, 14 at most', 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html'),
      d('Largest message', '1 MiB', 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html'),
      d('In flight messages on a standard queue', 'About 120,000', 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-queues.html'),
    ],
    failures: [
      f('A message is processed twice by two workers.', 'The work took longer than the visibility timeout.', 'Extend it with ChangeMessageVisibility or set it well above the longest run, and be idempotent.'),
      f('A FIFO queue stops moving for one customer.', 'A message in that group keeps failing and later ones wait behind it.', 'Set a dead-letter queue with a low receive count and alert on it.'),
      f('The dead-letter queue fills with good messages.', 'A downstream outage made every attempt fail, or batch failures were not reported per message.', 'Report partial failures, back off, then redrive after the fix.'),
    ],
    traps: [
      t('A standard queue delivers each message once, in order.', 'It delivers at least once with best effort order. FIFO is the choice when order or deduplication matters.'),
      t('Messages in the dead-letter queue live for a fresh retention period.', 'For standard queues the age counts from the first send, so give the dead-letter queue a longer retention.'),
    ],
    senior: [
      q('Workers cannot keep up. How do you scale them?', 'Scale on backlog per worker, from the visible messages and how long one takes, not on CPU. Watch the age of the oldest message, batch receives and cap concurrency to protect the database.'),
      q('How do you send a 50 MB job through a queue?', 'Put the file in S3 and send its key, or use the extended client library. Keep the object until the message is done and clean up with a lifecycle rule.'),
    ],
    security: ['Encrypt the queue and limit who may send. Treat message content as untrusted input.'],
    cost: ['Charged per request in 64 KB chunks. Long polling and batching of ten cut the bill.'],
  },
  'aws/workflows': {
    inside: [
      b('A state machine is defined', 'States are written in Amazon States Language: tasks, choices, parallel branches, maps and waits, with a role the machine runs as.', ['Field', 'StartAt, States']),
      b('An execution starts', 'StartExecution passes JSON input. A Standard execution has a name, a history and can run for a long time.', ['Call', 'StartExecution'], ['Status', 'RUNNING']),
      b('A task state calls a service', 'It invokes Lambda or an AWS API. It can wait for the job to finish, or pause until a task token comes back.', ['Resource', 'arn:aws:states:::sqs:sendMessage.waitForTaskToken']),
      b('Data moves between states', 'Each state gets input and returns output. Large data should stay in S3 and only its address travel.', ['Fields', 'input, output']),
      b('Errors are retried and caught', 'Retry sets interval, attempts and backoff per error name. Catch routes to a compensating branch.', ['Fields', 'Retry, Catch, ErrorEquals']),
      b('The end is recorded', 'The history shows every step with input and output. Express workflows record to CloudWatch Logs instead.', ['Status', 'SUCCEEDED, FAILED, TIMED_OUT']),
    ],
    numbers: [
      d('Longest Standard execution', '1 year', 'https://docs.aws.amazon.com/step-functions/latest/dg/service-quotas.html'),
      d('Longest Express execution', '5 minutes', 'https://docs.aws.amazon.com/step-functions/latest/dg/choosing-workflow-type.html'),
      d('Events in one execution history', '25,000', 'https://docs.aws.amazon.com/step-functions/latest/dg/service-quotas.html'),
      d('Input or output of a state', '256 KiB', 'https://docs.aws.amazon.com/step-functions/latest/dg/service-quotas.html'),
    ],
    failures: [
      f('States.DataLimitExceeded.', 'A state returned more data than the payload limit.', 'Write the data to S3 and pass the key, or filter the output.'),
      f('An execution fails when its history is full.', 'A long loop added too many events.', 'Start a new execution from the loop, or use a distributed map for large sets.'),
      f('A callback step waits forever.', 'The worker lost the task token and no timeout was set.', 'Set TimeoutSeconds and HeartbeatSeconds, and catch the timeout.'),
    ],
    traps: [
      t('Express workflows run each step exactly once.', 'Asynchronous Express runs are at least once. Standard is the exactly-once model for steps such as payments.'),
      t('Chaining Lambda functions by direct calls is the same thing.', 'You lose stored state, retries and a view of each run, and pay for one function to wait for another.'),
    ],
    senior: [
      q('Build an order flow with payment, stock and shipping that can be undone.', 'A saga in Step Functions: each task has a catch that runs the compensations in reverse, idempotency keys on every side effect and an alarm when compensation itself fails.'),
      q('Process a million files nightly. How?', 'A distributed map over the S3 listing with a concurrency limit that the downstream system can take, a failure tolerance, results written to S3 and only failures rerun.'),
    ],
    security: ['The state machine role should allow only the APIs in the definition. Execution history holds payloads, so keep secrets out of it.'],
    cost: ['Standard bills per state transition, Express per request and duration. High volume short flows are far cheaper as Express.'],
  },
  'aws/secret': {
    inside: [
      b('A secret with staged versions', 'The value is encrypted with a KMS key. Labels mark which version is current, previous or pending.', ['Labels', 'AWSCURRENT, AWSPREVIOUS, AWSPENDING']),
      b('The workload asks with its role', 'GetSecretValue is checked against IAM, the secret’s resource policy and the KMS key.', ['Call', 'GetSecretValue'], ['Permission', 'secretsmanager:GetSecretValue']),
      b('The value is decrypted and returned', 'It comes over TLS with its version id. CloudTrail records the call, never the value.', ['Fields', 'SecretString, VersionId']),
      b('Clients cache it', 'A caching library keeps the value in memory for a while, which saves cost and rides over short errors.', ['Library', 'aws-secretsmanager-caching']),
      b('Rotation runs in four steps', 'A function creates a pending version, sets it in the database, tests it and then moves the current label.', ['Steps', 'createSecret, setSecret, testSecret, finishSecret']),
      b('Deletion waits', 'A delete is scheduled with a recovery window, during which the secret can be restored.', ['Field', 'DeletionDate']),
    ],
    numbers: [
      d('Largest secret value', '65,536 bytes', 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/reference_limits.html'),
      d('GetSecretValue rate', '10,000 per second', 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/reference_limits.html'),
      d('Recovery window on delete', '7 days at least, 30 by default', 'https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_DeleteSecret.html'),
    ],
    failures: [
      f('Logins fail right after a rotation.', 'The application cached the old password and there is one database user.', 'Refresh the secret on an authentication error and retry, or use the alternating users rotation.'),
      f('Rotation stays in AWSPENDING.', 'The rotation function cannot reach the database or the Secrets Manager endpoint from its subnet.', 'Fix routes, security groups and permissions, then run it again.'),
      f('AccessDenied only across accounts.', 'The secret uses the default AWS managed key, which other accounts cannot use.', 'Encrypt with a customer managed key and allow the other account on key and secret.'),
    ],
    traps: [
      t('Parameter Store SecureString rotates credentials like Secrets Manager.', 'It stores encrypted values but has no built-in rotation.'),
      t('Deleting a secret frees its name at once.', 'It is only scheduled. The name stays taken during the recovery window unless deletion is forced.'),
    ],
    senior: [
      q('A thousand containers start at once and each reads ten secrets. Problem?', 'It can hit request limits and adds start time. Cache, fetch once per task, combine related values into one secret, and use injection at task start with retries.'),
      q('How do you handle secrets for a second Region?', 'Replicate the secret, encrypt with a key in that Region, and make rotation run only on the primary. Plan how the application picks the replica during a failover.'),
    ],
    security: ['Grant per secret ARN, add a resource policy that denies access outside your organization and alert on unusual reads.'],
    cost: ['Charged per secret per month and per thousand calls. Caching is the main lever.'],
  },
  'aws/gemini': {
    inside: [
      b('The request names a model', 'The app calls the Bedrock runtime with a model id or an inference profile, system text, messages, tool specs and limits. The model keeps no memory between calls.', ['Call', 'Converse or InvokeModel'], ['Field', 'modelId, messages, toolConfig']),
      b('IAM and quotas are checked', 'The role needs permission on the model or profile. Requests and tokens per minute are limited, and over the limit you get a throttling error.', ['Permission', 'bedrock:InvokeModel'], ['Error', 'ThrottlingException']),
      b('A Region serves it', 'With cross-Region inference, a profile routes the call to one of several Regions for more throughput.', ['Id', 'eu.<provider>.<model>']),
      b('Guardrails can screen it', 'A guardrail can check input and output for denied topics, filtered content and personal data.', ['Field', 'guardrailConfig']),
      b('Tokens are generated', 'The model writes the answer token by token, streamed if asked. A cached prompt prefix is read at a lower price.', ['Fields', 'usage.inputTokens, outputTokens, cacheReadInputTokens']),
      b('A tool call or an end', 'The model may return a tool use block. Your code runs the tool and sends a tool result in the next call. A stop reason says why it ended.', ['stopReason', 'end_turn, tool_use, max_tokens']),
    ],
    numbers: [
      d('Price of batch inference', '50% below on-demand, for supported models', 'https://aws.amazon.com/bedrock/pricing/'),
      d('How long a cached prefix lives', '5 minutes for many models, 1 hour on some', 'https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html'),
      i('One support answer', 'about 2,000 input and 300 output tokens', 'History and passages make the input the large part.'),
    ],
    failures: [
      f('ThrottlingException at peak.', 'The tokens or requests per minute quota for that model and Region is used up.', 'Back off with jitter, lower max tokens, use a cross-Region profile, ask for a quota increase or buy reserved capacity.'),
      f('AccessDeniedException with an IAM policy that looks right.', 'Model access is not granted, or a profile needs permission on the model in every Region it routes to.', 'Allow the profile and the underlying model ARNs, and check service control policies that block Regions.'),
      f('Answers are cut in mid sentence.', 'The output reached the max tokens limit.', 'Check stopReason, raise the limit or ask for a shorter answer.'),
    ],
    traps: [
      t('Bedrock trains the base model on your prompts.', 'AWS states that prompts and outputs are not used to train the base models. Custom models are private to your account.'),
      t('A Knowledge Base and fine-tuning solve the same problem.', 'A Knowledge Base brings current facts into the prompt. Fine-tuning changes how the model behaves on a task.'),
    ],
    senior: [
      q('Your model provider slows down badly. What keeps the product working?', 'Timeouts, limited retries, a second model or Region behind the same Converse interface, a queue for offline work and a plain degraded answer. Test the fallback on the evaluation set before you need it.'),
      q('How do you keep one tenant from using the whole quota?', 'Count tokens per tenant in your own gateway, set budgets and rate limits there, separate batch from interactive traffic, and use application inference profiles to see cost per team.'),
    ],
    security: ['Call Bedrock through a VPC endpoint, log invocations where policy allows, and remember those logs hold the prompts.'],
    cost: ['Model choice matters most, then output length and prompt caching. Set budgets with alarms.'],
  },
  'aws/embeddings': {
    inside: [
      b('Text goes to the model', 'One text per call with the model id. Titan Text Embeddings V2 takes plain text and optional size and normalize settings.', ['Model', 'amazon.titan-embed-text-v2:0'], ['Body', '{"inputText": "...", "dimensions": 512}']),
      b('It is tokenized', 'Input over the model’s limit is refused, so documents are split into chunks first.', ['Response field', 'inputTextTokenCount']),
      b('A vector comes back', 'A list of numbers that places the text near texts of similar meaning. With normalize on, cosine and dot product rank alike.', ['Response', 'embedding: [0.01, -0.12, ...]']),
      b('Stored with its source', 'The vector goes into a vector store with the chunk text, document id and permission metadata.', ['Row', 'vector, chunk, source, tenant']),
      b('Questions use the same model', 'The question is embedded with the same model and size, or the distances mean nothing.', ['Rule', 'same model, same dimensions']),
    ],
    numbers: [
      d('Longest input for Titan Text Embeddings V2', '8,192 tokens or 50,000 characters', 'https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html'),
      d('Output size', '1,024 by default, or 512 or 256', 'https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html'),
      d('How embedding models are throttled', 'By requests per minute, not tokens', 'https://docs.aws.amazon.com/bedrock/latest/userguide/quotas.html'),
    ],
    failures: [
      f('A bulk load of millions of chunks is throttled.', 'Each chunk is one request and the per minute quota is low for the job.', 'Use batch inference for backfills, limit concurrency and retry with backoff.'),
      f('Search is poor for a non English corpus.', 'The model or chunking does not suit the language.', 'Test with real questions per language and compare another model.'),
      f('Old and new documents never rank together.', 'Two models or two sizes were mixed in one index.', 'Keep one model and size per index and re-embed on change.'),
    ],
    traps: [
      t('A longer vector from another model can be cut to fit an index.', 'Vectors from different models are not comparable at any length.'),
      t('Embeddings can answer questions.', 'They only place texts near each other. A language model writes the answer.'),
    ],
    senior: [
      q('256, 512 or 1,024 dimensions?', 'Measure recall on your own questions at each size, then weigh it against index memory and latency. For many millions of vectors a smaller size or quantization saves real money.'),
      q('How do you keep the index in step with the source?', 'S3 or database change events to a queue, chunk hashes so only changed text is embedded, deletes carried through, and a periodic reconcile.'),
    ],
    security: ['Treat vectors as sensitive as their text, and filter by tenant inside the search.'],
    cost: ['Embedding is cheap per call, but the vector store that holds the result is often the larger bill.'],
  },
  'aws/vectorsearch': {
    inside: [
      b('A collection is set up', 'A vector search collection needs encryption, network and data access policies. Capacity is measured in OpenSearch Compute Units and managed for you.', ['Type', 'vectorsearch'], ['Unit', 'OCU']),
      b('An index defines the vector field', 'The mapping states the dimension, distance and the graph method used for approximate search.', ['Field type', 'knn_vector'], ['Method', 'hnsw']),
      b('Documents are indexed', 'Each document carries the vector, text and metadata. New documents become searchable after a refresh, not instantly.', ['Call', 'POST /_bulk']),
      b('A query walks the graph', 'The search moves through the neighbour graph toward the query vector, visiting only a small part of the data.', ['Query', 'knn: {vector, k: 5}']),
      b('Filters and keywords join in', 'Metadata filters restrict results, and keyword scoring can be combined with vector scoring.', ['Clause', 'filter: {term: {tenant: "a42"}}']),
      b('Capacity follows the load', 'Indexing and search scale separately. Some collection setups can scale to zero when idle, others keep a minimum.', ['Metric', 'SearchOCU, IndexingOCU']),
    ],
    numbers: [
      d('Largest vector dimension', '16,000', 'https://docs.aws.amazon.com/opensearch-service/latest/developerguide/serverless-vector-search.html'),
      i('Recall at 0.95', '19 of the 20 true nearest neighbours', 'Higher recall costs more memory and time.'),
    ],
    failures: [
      f('403 although the IAM policy allows the OpenSearch actions.', 'The collection’s data access policy does not name the principal.', 'Add the role to the data access policy with rights on the index.'),
      f('A test writes a document and cannot find it at once.', 'The index refreshes on an interval.', 'Wait for the refresh, and do not use the store for read your own writes.'),
      f('The bill is high for a small, rarely used index.', 'A minimum amount of compute units stays running.', 'Compare with pgvector in Aurora or S3 Vectors, or share capacity between collections.'),
    ],
    traps: [
      t('OpenSearch Serverless and a provisioned domain are managed the same way.', 'Serverless has collections, OCUs and data access policies. A domain has instances, shards and versions you choose.'),
      t('k is the number of documents examined.', 'k is how many results come back per shard or graph. The search visits more candidates to find them.'),
    ],
    senior: [
      q('Which vector store on AWS for a RAG system, and why?', 'Start from scale, latency, filtering and what you already run: Aurora pgvector beside relational data, OpenSearch for hybrid search at scale, S3 Vectors for large and rarely queried sets. Prove it with recall and latency tests.'),
      q('How do you reindex with no downtime?', 'Build a new index with the new mapping, write to both, backfill, compare results on a test set, then switch the alias or the config and drop the old one.'),
    ],
    security: ['Use a VPC endpoint in the network policy and a KMS key in the encryption policy, and set tenant filters on the server.'],
    cost: ['Compute units by the hour dominate. Smaller vectors and quantization reduce the memory needed.'],
  },
  'aws/agent': {
    inside: [
      b('Your agent code is deployed', 'AgentCore Runtime hosts the agent, written with any framework, as a container or code package with an execution role.', ['Call', 'InvokeAgentRuntime']),
      b('A session gets its own micro VM', 'Each session id is served by an isolated micro VM with its own compute, memory and files, so sessions cannot see each other.', ['Field', 'runtimeSessionId']),
      b('Identity is established', 'The caller is checked by IAM or a token from your identity provider. The agent gets credentials to act on tools, for itself or for the user.', ['Service', 'AgentCore Identity']),
      b('The loop runs', 'The code calls a model, runs tools directly or through AgentCore Gateway, and feeds results back until the answer is ready.', ['Gateway', 'tools over MCP']),
      b('Memory is read and written', 'Short-term events keep the conversation. Long-term memory extracts facts and summaries that later sessions can search.', ['Service', 'AgentCore Memory']),
      b('The session ends', 'After being idle or reaching its maximum life, the micro VM is destroyed. Anything not saved outside is gone.', ['State', 'stopped']),
    ],
    numbers: [
      d('Longest session on micro VMs', '8 hours', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-sessions.html'),
      d('Idle time before a session stops', '15 minutes by default', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-sessions.html'),
      i('Model calls for a task with 3 tool uses', '4', 'Each call resends the history.'),
    ],
    failures: [
      f('The agent forgets what was said an hour ago.', 'The history lived only in the session’s memory and the session stopped.', 'Write events to AgentCore Memory or your own store and load them at start.'),
      f('A tool is called with invented arguments.', 'The tool schema is vague, so the model guesses.', 'Give clear names, types and descriptions, validate inputs and return errors the model can act on.'),
      f('One stuck run burns tokens for minutes.', 'No step, time or token limit in the loop.', 'Cap iterations and spend per session and stop with a clear message.'),
    ],
    traps: [
      t('Amazon Bedrock Agents and AgentCore are two names for one service.', 'Bedrock Agents, now called Classic, is a configured agent that no longer takes new sign ups. AgentCore runs agent code you write.'),
      t('Session isolation means tools cannot reach other users’ data.', 'Isolation protects the runtime. A tool with a wide role can still read anything, so it must check the user.'),
    ],
    senior: [
      q('An agent can issue refunds. How do you make that safe?', 'A narrow tool with a server side limit, the user’s own authorization checked inside it, an idempotency key, approval by a person above a threshold, and a full trace of who asked and what ran.'),
      q('How do you test and watch an agent in production?', 'Scenario tests with mocked tools and attack inputs before release, then traces of every model and tool step, alerts on error rate, steps and tokens per session, and sampled outcome scoring.'),
    ],
    security: ['Give the runtime role only what its tools need and keep user tokens scoped to the single user.'],
    cost: ['Runtime is billed for the compute a session uses, and model tokens are usually the larger part.'],
  },
  'aws/docai': {
    inside: [
      b('A document is sent', 'Small files can be sent as bytes for an immediate answer. Larger or multi-page files are read from S3 by an asynchronous job.', ['Calls', 'AnalyzeDocument, StartDocumentAnalysis']),
      b('The operation picks what to find', 'Detect text reads lines and words. Analyze adds forms, tables, queries, signatures and layout.', ['FeatureTypes', 'TABLES, FORMS, QUERIES']),
      b('Pages become blocks', 'The result is a graph of blocks: page, line, word, table, cell and key-value set, linked by relationships.', ['BlockType', 'PAGE, LINE, KEY_VALUE_SET']),
      b('Each block has confidence and position', 'A score and a bounding box let you show where a value came from and decide whether to trust it.', ['Fields', 'Confidence, Geometry']),
      b('Async results are fetched', 'The job returns an id and can notify an SNS topic when done. Results are read in pages.', ['Field', 'JobId, NextToken']),
    ],
    numbers: [
      d('Synchronous limits', '10 MB, and 1 page for PDF and TIFF', 'https://docs.aws.amazon.com/textract/latest/dg/limits-document.html'),
      d('Asynchronous limits for PDF and TIFF', '500 MB and 3,000 pages', 'https://docs.aws.amazon.com/textract/latest/dg/limits-document.html'),
      d('How long asynchronous results are kept', '7 days by default', 'https://docs.aws.amazon.com/textract/latest/dg/api-async.html'),
    ],
    failures: [
      f('UnsupportedDocumentException for a normal looking PDF.', 'A multi-page PDF was sent to the synchronous call, or the file is encrypted.', 'Use the asynchronous API for multi-page files and reject locked files at upload.'),
      f('Table values land in the wrong column.', 'The code read lines in order and ignored cell relationships.', 'Follow TABLE and CELL relationships with row and column indexes.'),
      f('Throughput errors in a nightly batch.', 'Calls exceed the transactions per second quota.', 'Queue documents, cap concurrency, retry with backoff and request an increase.'),
    ],
    traps: [
      t('Rekognition is the service for reading forms and tables.', 'Rekognition analyses images and video. Textract extracts document text, forms and tables.'),
      t('Textract understands what the document means.', 'It extracts content and structure. Deciding meaning needs your rules, Comprehend or a language model.'),
    ],
    senior: [
      q('Design claim form processing with human review.', 'Upload to S3, queue, Textract asynchronous job, completion through SNS, validation rules, low confidence fields to a review tool, and every version of the data kept with the source page.'),
      q('How do you know extraction quality is holding up?', 'Sample and label documents, measure per field accuracy over time and per source, alert on falling confidence and review rate, and test adapter or rule changes on that set.'),
    ],
    security: ['Encrypt input and output buckets with KMS, expire what you do not need and check the service opt out policy for content use.'],
    cost: ['Billed per page and per feature, so ask only for the features you use.'],
  },
  'aws/build-core': {
    inside: [
      b('DNS points to the front door', 'Route 53 resolves the name to CloudFront, which ends TLS near the user.', ['Record', 'alias A']),
      b('Static files stop at the edge', 'CloudFront answers cached files from a private S3 bucket. API paths go on to the Region.', ['Header', 'X-Cache: Hit from cloudfront']),
      b('The load balancer picks a task', 'An Application Load Balancer spreads requests over Fargate tasks in two or more zones.', ['Health', 'target group checks']),
      b('State lives in managed stores', 'The task reads and writes RDS or DynamoDB and S3 with its task role.', ['Network', 'private subnets']),
      b('Slow work goes to a queue', 'Email and reports are sent to SQS and handled by workers, so the user does not wait.', ['Queue', 'with a dead-letter queue']),
    ],
    numbers: [
      i('Three parts in the path at 99.9% each', 'about 99.7% together', 'Dependencies multiply.'),
      i('Capacity to lose one of three zones', 'run each zone at under two thirds', 'So the other two can take the load.'),
    ],
    failures: [
      f('A database stall fills every task and the site stops.', 'No timeouts or connection limits between app and database.', 'Set timeouts and pool limits, shed load and serve what can be served from cache.'),
      f('The app works in one zone and fails in another.', 'A subnet, NAT gateway or endpoint exists in only one zone.', 'Define all zones the same way in code and test by removing one.'),
    ],
    tradeoffs: [
      c('Multi-AZ in one Region', 'Survives a zone with little work and strong consistency.', 'A Region outage stops the service.'),
      c('Pilot light in a second Region', 'Recovery from a Region loss at moderate cost.', 'Recovery takes minutes to hours and must be rehearsed.'),
    ],
    notFor: ['A small internal tool: one managed app service and a database are easier to run than this whole set.'],
    security: ['Public subnets hold only the load balancer and NAT. Everything else is private with its own security group.'],
    cost: ['NAT gateway data charges and idle databases are the usual surprises.'],
    traps: [
      t('Multi-AZ protects against a bad delete.', 'The standby copies it. Backups and point in time recovery are what protect data.'),
      t('An Auto Scaling service never needs capacity planning.', 'Quotas, database connections and zone capacity still set the ceiling.'),
    ],
    senior: [
      q('Which disaster recovery strategy would you choose?', 'Ask for the recovery time and point first. Backup and restore, pilot light, warm standby and active-active cost more in that order. Choose the cheapest that meets both, and test it.'),
      q('Where is the first bottleneck at ten times the traffic?', 'Most often database writes and connections, then downstream limits and account quotas. Load test, then add proxy, cache, replicas and queues in that order of effort.'),
    ],
    links: [{ label: 'AWS Well-Architected Framework', url: 'https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html' }],
  },
  'aws/build-ai': {
    inside: [
      b('The request is checked', 'API Gateway or a load balancer authenticates the user and applies rate limits before any model is called.', ['Field', 'user, tenant']),
      b('The question is embedded', 'The service turns it into a vector with the same model used at ingestion.', ['Model', 'Titan Text Embeddings V2']),
      b('Passages are retrieved', 'The vector store returns the closest chunks, filtered to the user’s tenant and rights.', ['Result', 'chunk ids, scores']),
      b('The model answers', 'Bedrock gets the instructions, the passages and the question and streams an answer with citations.', ['Call', 'ConverseStream']),
      b('The turn is saved', 'History goes to DynamoDB. Tokens, latency and chunk ids are logged for evaluation.', ['Table', 'PK=session']),
    ],
    numbers: [
      i('Passages per question', '3 to 8', 'Measure answer quality against token cost.'),
      i('Where the latency goes', 'mostly model generation', 'Stream the answer so the user sees it start.'),
    ],
    failures: [
      f('The assistant answers from an old policy.', 'The changed or deleted file was never removed from the index.', 'Drive indexing from S3 events including deletes, and reconcile regularly.'),
      f('A long conversation gets slow and expensive.', 'The whole history is sent every turn.', 'Keep a rolling summary and the last few turns.'),
    ],
    tradeoffs: [
      c('Managed Knowledge Base', 'Ingestion, chunking and retrieval are run for you.', 'Less control over each step.'),
      c('Own retrieval pipeline', 'Full control of parsing, filters and ranking.', 'More code to run and evaluate.'),
    ],
    notFor: ['Questions that need exact numbers across many records: query the data and let the model phrase the result.'],
    security: ['Documents can carry instructions. Give the model no tool that could act on them without a check.'],
    cost: ['Watch tokens per answer and vector store hours. Cache answers only where every reader may see them.'],
    traps: [
      t('Guardrails make an assistant safe on their own.', 'They filter content. Authorization on data and tools is still your job.'),
      t('A larger model fixes poor retrieval.', 'If the passage is missing from the prompt, no model can quote it.'),
    ],
    senior: [
      q('How do you evaluate the system before and after a change?', 'A fixed set of questions with expected sources, measured in two parts: retrieval recall and answer faithfulness. Block release on a drop and sample live traffic for review.'),
      q('How do you serve 50 customers from one deployment?', 'Tenant id from the token, never from the request body, a filter inside the search, per tenant quotas and cost tags, and separate indexes or keys for customers who require isolation.'),
    ],
    links: [{ label: 'Amazon Bedrock Knowledge Bases', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html' }],
  },
}
