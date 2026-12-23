import type { PlatformSdk } from './types'

/**
 * AWS SDK for Python (Boto3).
 *
 * Every operation and parameter below was checked against Boto3’s service
 * models (see scripts/check-sdk.py), and each guide links the reference it
 * follows. Content was generated with AI; check the linked docs before relying on it.
 */

const B = 'https://docs.aws.amazon.com/boto3/latest/reference/services'
const pkg = (name: string) => ({ label: name, url: `https://pypi.org/project/${name}/` })
const boto3 = pkg('boto3')

export const AWS_SDK: PlatformSdk = {
  intro:
    'Boto3 is the AWS SDK for Python: one library with a client for each service. It finds credentials the same way the AWS CLI does, so code that works with your SSO sign-in also works on Lambda or ECS with the task’s IAM role.',
  checkedWith: 'Operations and parameters checked against Boto3 service models on 23 December 2026.',
  setup: [
    {
      title: 'Install Boto3 in a virtual environment',
      body: 'One package covers every AWS service.',
      code: 'python3 -m venv .venv\nsource .venv/bin/activate\npip install boto3',
      shell: true,
    },
    {
      title: 'Sign in with IAM Identity Center',
      body: 'SSO gives short-lived credentials, so there are no access keys to leak. On Lambda, ECS or EC2, Boto3 uses the attached IAM role instead.',
      code: 'aws configure sso --profile dev\naws sso login --profile dev',
      shell: true,
    },
    {
      title: 'Create a client from a session',
      body: 'A session holds the profile and Region; clients come from it. Create clients once and reuse them, and never put keys in code.',
      code: 'import boto3\n\nsession = boto3.Session(profile_name="dev", region_name="eu-west-1")\ns3 = session.client("s3")\nprint(session.client("sts").get_caller_identity()["Arn"])',
    },
  ],
  gaps: [
    {
      kinds: ['client', 'lb', 'cdn', 'apigw'],
      reason:
        'Users, the load balancer, CloudFront and API Gateway are reached over HTTP and set up with CloudFormation, CDK or Terraform. Boto3 has admin clients for them, but an app does not call them.',
    },
  ],
  guides: [
    {
      kind: 'iam',
      packages: [boto3],
      summary: 'Review which policies a role holds and attach a managed policy.',
      steps: [
        {
          title: 'List a role’s attached policies',
          body: 'IAM is global, so the Region does not matter. Use a paginator: long lists come back in pages.',
          code: 'import boto3\n\niam = boto3.client("iam")\npages = iam.get_paginator("list_attached_role_policies").paginate(RoleName="orders-api-role")\nfor page in pages:\n    for policy in page["AttachedPolicies"]:\n        print(policy["PolicyName"], policy["PolicyArn"])',
        },
        {
          title: 'Attach a managed policy',
          body: 'Prefer a customer-managed policy scoped to the resources the role needs over a broad AWS-managed one.',
          code: 'iam.attach_role_policy(\n    RoleName="orders-api-role",\n    PolicyArn="arn:aws:iam::123456789012:policy/orders-table-read",\n)',
        },
      ],
      docs: [{ label: 'Boto3 IAM reference', url: `${B}/iam.html` }],
      checks: ['boto3:iam.get_paginator', 'boto3:iam.list_attached_role_policies(RoleName)', 'boto3:iam.attach_role_policy(RoleName,PolicyArn)'],
    },
    {
      kind: 'run',
      packages: [boto3],
      summary: 'Roll an ECS service onto its latest image and wait until it is stable.',
      steps: [
        {
          title: 'Force a new deployment',
          body: 'With an image tag such as :latest, a new deployment pulls the image again. With pinned tags, register a new task definition and pass it as taskDefinition instead.',
          code: 'import boto3\n\necs = boto3.client("ecs", region_name="eu-west-1")\necs.update_service(cluster="shop", service="orders-api", forceNewDeployment=True)',
        },
        {
          title: 'Wait until the service is stable',
          body: 'The waiter polls describe_services until the new tasks are running and the old ones have stopped.',
          code: 'ecs.get_waiter("services_stable").wait(cluster="shop", services=["orders-api"])\nservice = ecs.describe_services(cluster="shop", services=["orders-api"])["services"][0]\nprint(service["runningCount"], "tasks running")',
        },
      ],
      docs: [{ label: 'Boto3 ECS reference', url: `${B}/ecs.html` }],
      checks: ['boto3:ecs.update_service(cluster,service,forceNewDeployment)', 'boto3:ecs.get_waiter', 'boto3:ecs.describe_services(cluster,services)'],
    },
    {
      kind: 'functions',
      packages: [boto3],
      summary: 'Write a Lambda handler in Python and call a function from other code.',
      steps: [
        {
          title: 'Write the handler',
          body: 'Lambda calls your function with the event and a context object. Create clients outside the handler, so warm starts reuse them.',
          code: 'import json\nimport boto3\n\ns3 = boto3.client("s3")\n\ndef lambda_handler(event, context):\n    name = event.get("name", "world")\n    return {"statusCode": 200, "body": json.dumps({"message": f"Hello, {name}"})}',
        },
        {
          title: 'Invoke a function',
          body: 'RequestResponse waits for the answer; Event queues it and returns at once. The payload comes back as a stream.',
          code: 'import json\nimport boto3\n\nlam = boto3.client("lambda", region_name="eu-west-1")\nresponse = lam.invoke(\n    FunctionName="hello",\n    InvocationType="RequestResponse",\n    Payload=json.dumps({"name": "Asha"}),\n)\nprint(json.loads(response["Payload"].read()))',
        },
      ],
      docs: [
        { label: 'Lambda handler in Python', url: 'https://docs.aws.amazon.com/lambda/latest/dg/python-handler.html' },
        { label: 'Boto3 Lambda reference', url: `${B}/lambda.html` },
      ],
      checks: ['boto3:lambda.invoke(FunctionName,InvocationType,Payload)'],
    },
    {
      kind: 'gke',
      packages: [boto3],
      summary: 'Check EKS clusters and change a managed node group’s size.',
      note: 'Boto3 manages clusters. To work with what runs inside a cluster, use the Kubernetes Python client.',
      steps: [
        {
          title: 'List and describe clusters',
          body: 'describe_cluster gives the Kubernetes version and API endpoint.',
          code: 'import boto3\n\neks = boto3.client("eks", region_name="eu-west-1")\nfor name in eks.list_clusters()["clusters"]:\n    cluster = eks.describe_cluster(name=name)["cluster"]\n    print(name, cluster["version"], cluster["status"])',
        },
        {
          title: 'Resize a node group',
          body: 'Desired size must stay between min and max. The change runs in the background.',
          code: 'eks.update_nodegroup_config(\n    clusterName="shop",\n    nodegroupName="general",\n    scalingConfig={"minSize": 2, "maxSize": 6, "desiredSize": 3},\n)',
        },
      ],
      docs: [{ label: 'Boto3 EKS reference', url: `${B}/eks.html` }],
      checks: ['boto3:eks.list_clusters', 'boto3:eks.describe_cluster(name)', 'boto3:eks.update_nodegroup_config(clusterName,nodegroupName,scalingConfig)'],
    },
    {
      kind: 'gce',
      packages: [boto3],
      summary: 'Find development instances by tag and stop them overnight.',
      steps: [
        {
          title: 'Find instances by tag',
          body: 'Filters run on AWS’s side. Instances come grouped in reservations.',
          code: 'import boto3\n\nec2 = boto3.client("ec2", region_name="eu-west-1")\nresponse = ec2.describe_instances(\n    Filters=[\n        {"Name": "tag:env", "Values": ["dev"]},\n        {"Name": "instance-state-name", "Values": ["running"]},\n    ]\n)\nids = [i["InstanceId"] for r in response["Reservations"] for i in r["Instances"]]',
        },
        {
          title: 'Stop them and wait',
          body: 'A stopped instance stops costing compute, but its EBS volumes are still billed.',
          code: 'if ids:\n    ec2.stop_instances(InstanceIds=ids)\n    ec2.get_waiter("instance_stopped").wait(InstanceIds=ids)\n    print("Stopped", ids)',
        },
      ],
      docs: [{ label: 'Boto3 EC2 reference', url: `${B}/ec2.html` }],
      checks: ['boto3:ec2.describe_instances(Filters)', 'boto3:ec2.stop_instances(InstanceIds)', 'boto3:ec2.get_waiter'],
    },
    {
      kind: 'storage',
      packages: [boto3],
      summary: 'Upload, download and list objects, and share one file for a few minutes.',
      steps: [
        {
          title: 'Upload and read a file',
          body: 'upload_file splits large files into parts and retries for you.',
          code: 'import boto3\n\ns3 = boto3.client("s3")\ns3.upload_file("summary.csv", "my-reports", "2026/q4/summary.csv")\n\nobj = s3.get_object(Bucket="my-reports", Key="2026/q4/summary.csv")\nprint(obj["Body"].read().decode()[:200])',
        },
        {
          title: 'List objects under a prefix',
          body: 'One call returns at most 1,000 keys, so use the paginator.',
          code: 'for page in s3.get_paginator("list_objects_v2").paginate(Bucket="my-reports", Prefix="2026/q4/"):\n    for item in page.get("Contents", []):\n        print(item["Key"], item["Size"])',
        },
        {
          title: 'Share one file for 15 minutes',
          body: 'A presigned URL carries your permission to read this one object until it expires.',
          code: 'url = s3.generate_presigned_url(\n    "get_object",\n    Params={"Bucket": "my-reports", "Key": "2026/q4/summary.csv"},\n    ExpiresIn=900,\n)\nprint(url)',
        },
      ],
      docs: [{ label: 'Boto3 S3 reference', url: `${B}/s3.html` }],
      checks: [
        'boto3:s3.upload_file(Filename,Bucket,Key)',
        'boto3:s3.get_object(Bucket,Key)',
        'boto3:s3.list_objects_v2(Bucket,Prefix)',
        'boto3:s3.generate_presigned_url(ClientMethod,Params,ExpiresIn)',
      ],
    },
    {
      kind: 'files',
      packages: [boto3],
      summary: 'Create an EFS file system, give each zone a mount target, and move files that nobody opens to cheaper storage.',
      note: 'Boto3 creates and manages file systems. Reading and writing files needs no SDK: once the file system is mounted, Python’s own open() works on it.',
      steps: [
        {
          title: 'Create a file system',
          body: 'Leave out the zone name and the file system is Regional. Elastic throughput follows the load. CreationToken makes a repeated call harmless.',
          code: 'import boto3\n\nefs = boto3.client("efs", region_name="eu-west-1")\nfs = efs.create_file_system(\n    CreationToken="shop-files",\n    Encrypted=True,\n    ThroughputMode="elastic",\n    Backup=True,\n    Tags=[{"Key": "Name", "Value": "shop-files"}],\n)\nprint(fs["FileSystemId"], fs["LifeCycleState"])',
        },
        {
          title: 'Add a mount target in each zone',
          body: 'Wait until the file system is available first. Clients connect to the mount target in their own zone, so its security group must allow NFS (port 2049) from them.',
          code: 'state = efs.describe_file_systems(FileSystemId=fs["FileSystemId"])["FileSystems"][0]["LifeCycleState"]\nif state == "available":\n    for subnet in ["subnet-0aaa", "subnet-0bbb"]:\n        efs.create_mount_target(\n            FileSystemId=fs["FileSystemId"],\n            SubnetId=subnet,\n            SecurityGroups=["sg-0ccc"],\n        )',
        },
        {
          title: 'Move unused files to cheaper storage',
          body: 'Files that nobody opens for 30 days move to Infrequent Access. The second rule brings a file back when someone reads it.',
          code: 'efs.put_lifecycle_configuration(\n    FileSystemId=fs["FileSystemId"],\n    LifecyclePolicies=[\n        {"TransitionToIA": "AFTER_30_DAYS"},\n        {"TransitionToPrimaryStorageClass": "AFTER_1_ACCESS"},\n    ],\n)',
        },
        {
          title: 'Use the files',
          body: 'On a machine, container or Lambda function that has the file system mounted, a shared file is an ordinary path.',
          code: 'from pathlib import Path\n\nreport = Path("/mnt/shared/reports/today.csv")\nprint(report.read_text())',
        },
      ],
      docs: [
        { label: 'Boto3 EFS reference', url: `${B}/efs.html` },
        { label: 'Mounting EFS file systems', url: 'https://docs.aws.amazon.com/efs/latest/ug/mounting-fs.html' },
      ],
      checks: [
        'boto3:efs.create_file_system(CreationToken,Encrypted,ThroughputMode,Backup,Tags)',
        'boto3:efs.describe_file_systems(FileSystemId)',
        'boto3:efs.create_mount_target(FileSystemId,SubnetId,SecurityGroups)',
        'boto3:efs.put_lifecycle_configuration(FileSystemId,LifecyclePolicies)',
      ],
    },
    {
      kind: 'sql',
      packages: [boto3],
      summary: 'Run SQL on an Aurora cluster through the RDS Data API, and list your RDS instances.',
      note: 'The Data API is for Aurora clusters. Other RDS instances take SQL only through a database driver, which Boto3 does not include; Boto3 manages those instances.',
      steps: [
        {
          title: 'Turn on the Data API for the cluster',
          body: 'Do this once for each cluster. Keep the database login in Secrets Manager: the Data API reads it from there, so your code never holds a password.',
          code: 'import boto3\n\ncluster_arn = "arn:aws:rds:eu-west-1:123456789012:cluster:orders"\nrds = boto3.client("rds", region_name="eu-west-1")\nrds.enable_http_endpoint(ResourceArn=cluster_arn)',
        },
        {
          title: 'Query with parameters',
          body: 'Each call is one HTTPS request, so there is no connection to manage. Pass values as parameters, never pasted into the SQL: that is what stops SQL injection.',
          code: 'import json\n\ndata = boto3.client("rds-data", region_name="eu-west-1")\nresponse = data.execute_statement(\n    resourceArn=cluster_arn,\n    secretArn="arn:aws:secretsmanager:eu-west-1:123456789012:secret:prod/orders/db-AbCdEf",\n    database="orders",\n    sql="SELECT id, total FROM orders WHERE customer_id = :customer_id",\n    parameters=[{"name": "customer_id", "value": {"longValue": 42}}],\n    formatRecordsAs="JSON",\n)\nfor order in json.loads(response["formattedRecords"]):\n    print(order["id"], order["total"])',
        },
        {
          title: 'List your RDS instances',
          body: 'This works for every RDS engine. Use a paginator: long lists come back in pages.',
          code: 'for page in rds.get_paginator("describe_db_instances").paginate():\n    for db in page["DBInstances"]:\n        print(db["DBInstanceIdentifier"], db["Engine"], db["DBInstanceStatus"])',
        },
      ],
      docs: [
        { label: 'Using the RDS Data API', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/data-api.html' },
        { label: 'Boto3 RDS Data Service reference', url: `${B}/rds-data.html` },
        { label: 'Boto3 RDS reference', url: `${B}/rds.html` },
      ],
      checks: [
        'boto3:rds.enable_http_endpoint(ResourceArn)',
        'boto3:rds-data.execute_statement(resourceArn,secretArn,database,sql,parameters,formatRecordsAs)',
        'boto3:rds.describe_db_instances',
      ],
    },
    {
      kind: 'firestore',
      packages: [boto3],
      summary: 'Write, read and query items in a DynamoDB table by its keys.',
      steps: [
        {
          title: 'Write and read an item',
          body: 'The resource interface converts Python values to DynamoDB types. Numbers must be Decimal, not float.',
          code: 'from decimal import Decimal\nimport boto3\n\ntable = boto3.resource("dynamodb", region_name="eu-west-1").Table("orders")\ntable.put_item(Item={"customer_id": "c-42", "order_id": "o-1001", "total": Decimal("129.50")})\n\nitem = table.get_item(Key={"customer_id": "c-42", "order_id": "o-1001"}).get("Item")\nprint(item)',
        },
        {
          title: 'Query by partition key',
          body: 'A query reads one partition and is cheap; a scan reads the whole table. Design keys for the questions you will ask.',
          code: 'from boto3.dynamodb.conditions import Key\n\nresponse = table.query(KeyConditionExpression=Key("customer_id").eq("c-42"))\nfor order in response["Items"]:\n    print(order["order_id"], order["total"])',
        },
      ],
      docs: [{ label: 'Boto3 DynamoDB reference', url: `${B}/dynamodb.html` }],
      checks: ['boto3:dynamodb.put_item(TableName,Item)', 'boto3:dynamodb.get_item(TableName,Key)', 'boto3:dynamodb.query(TableName,KeyConditionExpression)', 'boto3.dynamodb.conditions.Key'],
    },
    {
      kind: 'memorystore',
      packages: [boto3],
      summary: 'Create a serverless ElastiCache cache for Valkey and find the endpoint your app connects to.',
      note: 'Boto3 creates and manages caches. Reading and writing keys uses the Redis protocol, which Boto3 does not include, so this guide stops at the endpoint.',
      steps: [
        {
          title: 'Create a serverless cache',
          body: 'Serverless caches grow and shrink by themselves and always use TLS. Set a storage limit, so a mistake cannot run up the bill.',
          code: 'import boto3\n\nelasticache = boto3.client("elasticache", region_name="eu-west-1")\nelasticache.create_serverless_cache(\n    ServerlessCacheName="shop-cache",\n    Engine="valkey",\n    SubnetIds=["subnet-0aaa", "subnet-0bbb"],\n    SecurityGroupIds=["sg-0ccc"],\n    CacheUsageLimits={"DataStorage": {"Maximum": 5, "Unit": "GB"}},\n)',
        },
        {
          title: 'Read its status and endpoint',
          body: 'The endpoint works once the status is available. It is reachable only from inside the VPC.',
          code: 'cache = elasticache.describe_serverless_caches(ServerlessCacheName="shop-cache")["ServerlessCaches"][0]\nprint(cache["Status"])\nif cache["Status"] == "available":\n    print(cache["Endpoint"]["Address"], cache["Endpoint"]["Port"])',
        },
      ],
      docs: [
        { label: 'Boto3 ElastiCache reference', url: `${B}/elasticache.html` },
      ],
      checks: [
        'boto3:elasticache.create_serverless_cache(ServerlessCacheName,Engine,SubnetIds,SecurityGroupIds,CacheUsageLimits)',
        'boto3:elasticache.describe_serverless_caches(ServerlessCacheName)',
      ],
    },
    {
      kind: 'bigquery',
      packages: [boto3],
      summary: 'Run a parameterised Athena query over files in S3 and read the rows.',
      steps: [
        {
          title: 'Start a query',
          body: 'Question marks are filled from ExecutionParameters in order, which keeps values out of the SQL text. The workgroup decides where results are written.',
          code: 'import boto3\n\nathena = boto3.client("athena", region_name="eu-west-1")\nrun = athena.start_query_execution(\n    QueryString="SELECT customer_id, SUM(total) AS spend FROM orders WHERE total >= ? GROUP BY customer_id",\n    QueryExecutionContext={"Database": "sales"},\n    WorkGroup="analysts",\n    ExecutionParameters=["100"],\n)\nquery_id = run["QueryExecutionId"]',
        },
        {
          title: 'Wait, then read the results',
          body: 'Athena bills by the data each query scans; Parquet and partitions cut that.',
          code: 'import time\n\nwhile True:\n    state = athena.get_query_execution(QueryExecutionId=query_id)["QueryExecution"]["Status"]["State"]\n    if state not in ("QUEUED", "RUNNING"):\n        break\n    time.sleep(1)\n\nrows = athena.get_query_results(QueryExecutionId=query_id)["ResultSet"]["Rows"]\nfor row in rows[1:]:  # the first row holds the column names\n    print([col.get("VarCharValue") for col in row["Data"]])',
        },
      ],
      docs: [{ label: 'Boto3 Athena reference', url: `${B}/athena.html` }],
      checks: [
        'boto3:athena.start_query_execution(QueryString,QueryExecutionContext,WorkGroup,ExecutionParameters)',
        'boto3:athena.get_query_execution(QueryExecutionId)',
        'boto3:athena.get_query_results(QueryExecutionId)',
      ],
    },
    {
      kind: 'pubsub',
      packages: [boto3],
      summary: 'Publish an event to an SNS topic with attributes subscribers can filter on.',
      steps: [
        {
          title: 'Publish a message',
          body: 'Every subscriber gets a copy. Message attributes let each subscription filter what it receives.',
          code: 'import json\nimport boto3\n\nsns = boto3.client("sns", region_name="eu-west-1")\nsns.publish(\n    TopicArn="arn:aws:sns:eu-west-1:123456789012:orders",\n    Message=json.dumps({"order_id": "o-1001", "status": "paid"}),\n    MessageAttributes={"status": {"DataType": "String", "StringValue": "paid"}},\n)',
        },
      ],
      docs: [{ label: 'Boto3 SNS reference', url: `${B}/sns.html` }],
      checks: ['boto3:sns.publish(TopicArn,Message,MessageAttributes)'],
    },
    {
      kind: 'tasks',
      packages: [boto3],
      summary: 'Send work to an SQS queue and process it with long polling.',
      steps: [
        {
          title: 'Send a message',
          body: 'A queue holds work until a worker takes it, so a slow worker never blocks the sender.',
          code: 'import json\nimport boto3\n\nsqs = boto3.client("sqs", region_name="eu-west-1")\nqueue_url = sqs.get_queue_url(QueueName="emails")["QueueUrl"]\nsqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps({"to": "c-42", "template": "receipt"}))',
        },
        {
          title: 'Receive, process, delete',
          body: 'Long polling (WaitTimeSeconds) waits for messages instead of returning empty. Delete only after the work succeeds; otherwise the message comes back after the visibility timeout.',
          code: 'response = sqs.receive_message(QueueUrl=queue_url, MaxNumberOfMessages=10, WaitTimeSeconds=20)\nfor message in response.get("Messages", []):\n    job = json.loads(message["Body"])\n    print("Sending", job["template"])\n    sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=message["ReceiptHandle"])',
        },
      ],
      docs: [{ label: 'Boto3 SQS reference', url: `${B}/sqs.html` }],
      checks: [
        'boto3:sqs.get_queue_url(QueueName)',
        'boto3:sqs.send_message(QueueUrl,MessageBody)',
        'boto3:sqs.receive_message(QueueUrl,MaxNumberOfMessages,WaitTimeSeconds)',
        'boto3:sqs.delete_message(QueueUrl,ReceiptHandle)',
      ],
    },
    {
      kind: 'workflows',
      packages: [boto3],
      summary: 'Start a Step Functions execution with input and check how it ended.',
      steps: [
        {
          title: 'Start an execution',
          body: 'The name must be unique for 90 days, which makes retries safe: starting the same name twice does not run it twice.',
          code: 'import json\nimport boto3\n\nsfn = boto3.client("stepfunctions", region_name="eu-west-1")\nrun = sfn.start_execution(\n    stateMachineArn="arn:aws:states:eu-west-1:123456789012:stateMachine:approve-invoice",\n    name="INV-77",\n    input=json.dumps({"invoice_id": "INV-77"}),\n)',
        },
        {
          title: 'Check the result',
          body: 'A finished run is SUCCEEDED, FAILED, TIMED_OUT or ABORTED.',
          code: 'execution = sfn.describe_execution(executionArn=run["executionArn"])\nprint(execution["status"], execution.get("output"))',
        },
      ],
      docs: [{ label: 'Boto3 Step Functions reference', url: `${B}/stepfunctions.html` }],
      checks: ['boto3:stepfunctions.start_execution(stateMachineArn,name,input)', 'boto3:stepfunctions.describe_execution(executionArn)'],
    },
    {
      kind: 'secret',
      packages: [boto3],
      summary: 'Read a secret at start-up and store a new value when it rotates.',
      steps: [
        {
          title: 'Read a secret',
          body: 'Grant secretsmanager:GetSecretValue on this secret only. Never print or log the value.',
          code: 'import json\nimport boto3\n\nsecrets = boto3.client("secretsmanager", region_name="eu-west-1")\nvalue = secrets.get_secret_value(SecretId="prod/orders/db")["SecretString"]\ndb = json.loads(value)',
        },
        {
          title: 'Store a new value',
          body: 'A new version becomes AWSCURRENT; readers pick it up on their next read. For databases, prefer the managed rotation that Secrets Manager runs for you.',
          code: 'secrets.put_secret_value(SecretId="prod/orders/db", SecretString=json.dumps(new_db))',
        },
      ],
      docs: [{ label: 'Boto3 Secrets Manager reference', url: `${B}/secretsmanager.html` }],
      checks: ['boto3:secretsmanager.get_secret_value(SecretId)', 'boto3:secretsmanager.put_secret_value(SecretId,SecretString)'],
    },
    {
      kind: 'gemini',
      packages: [boto3],
      summary: 'Find a model you can use, then call it with the Converse API.',
      steps: [
        {
          title: 'List the text models in your Region',
          body: 'Model IDs change as models are released and retired, so look them up instead of hard-coding an old one.',
          code: 'import boto3\n\nbedrock = boto3.client("bedrock", region_name="us-east-1")\nfor model in bedrock.list_foundation_models(byOutputModality="TEXT")["modelSummaries"]:\n    print(model["modelId"], model["providerName"])',
        },
        {
          title: 'Ask a model with Converse',
          body: 'Converse uses one request shape for every Bedrock model, so you can swap models without rewriting code. Some models must be called through an inference profile ID instead of the model ID.',
          code: 'runtime = boto3.client("bedrock-runtime", region_name="us-east-1")\nresponse = runtime.converse(\n    modelId=MODEL_ID,  # from the list above\n    messages=[{"role": "user", "content": [{"text": "Explain a three-way match in two sentences."}]}],\n    inferenceConfig={"maxTokens": 300, "temperature": 0.2},\n)\nprint(response["output"]["message"]["content"][0]["text"])',
        },
      ],
      docs: [
        { label: 'Converse API', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html' },
        { label: 'Boto3 Bedrock Runtime reference', url: `${B}/bedrock-runtime.html` },
      ],
      checks: ['boto3:bedrock.list_foundation_models(byOutputModality)', 'boto3:bedrock-runtime.converse(modelId,messages,inferenceConfig)'],
    },
    {
      kind: 'embeddings',
      packages: [boto3],
      summary: 'Embed text with Titan Text Embeddings V2.',
      steps: [
        {
          title: 'Embed a passage',
          body: 'The body is the model’s own JSON. V2 returns 1,024 numbers unless you ask for 512 or 256; normalize suits cosine similarity. Embed documents and questions with the same model and size.',
          code: 'import json\nimport boto3\n\nruntime = boto3.client("bedrock-runtime", region_name="us-east-1")\nresponse = runtime.invoke_model(\n    modelId="amazon.titan-embed-text-v2:0",\n    body=json.dumps({"inputText": "Invoices are due in 30 days.", "dimensions": 512, "normalize": True}),\n)\nvector = json.loads(response["body"].read())["embedding"]\nprint(len(vector))',
        },
      ],
      docs: [{ label: 'Amazon Titan Text Embeddings', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html' }],
      checks: ['boto3:bedrock-runtime.invoke_model(modelId,body)'],
    },
    {
      kind: 'vectorsearch',
      packages: [boto3],
      summary: 'Fill and search an OpenSearch Serverless collection through a Bedrock knowledge base.',
      note: 'Boto3 does not query an OpenSearch index directly. A Bedrock knowledge base that uses the collection as its vector store does it for you: it splits, embeds, stores and searches the documents.',
      steps: [
        {
          title: 'Load new documents',
          body: 'Create the knowledge base first, with the collection as its vector store and an S3 bucket as its data source. An ingestion job then reads what changed in the bucket.',
          code: 'import boto3\n\nagent = boto3.client("bedrock-agent", region_name="us-east-1")\njob = agent.start_ingestion_job(knowledgeBaseId="KB12345678", dataSourceId="DS12345678")\nprint(job["ingestionJob"]["status"])',
        },
        {
          title: 'Search by meaning',
          body: 'The question is embedded with the same model as the documents. Each result carries its source, so answers can cite it.',
          code: 'runtime = boto3.client("bedrock-agent-runtime", region_name="us-east-1")\nresponse = runtime.retrieve(\n    knowledgeBaseId="KB12345678",\n    retrievalQuery={"text": "How long do refunds take?"},\n    retrievalConfiguration={"vectorSearchConfiguration": {"numberOfResults": 5}},\n)\nfor hit in response["retrievalResults"]:\n    print(hit.get("score"), hit["content"].get("text"), hit.get("location"))',
        },
      ],
      docs: [
        { label: 'Set up a vector store for a knowledge base', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base-setup.html' },
        { label: 'Boto3 Bedrock Agent Runtime reference', url: `${B}/bedrock-agent-runtime.html` },
      ],
      checks: [
        'boto3:bedrock-agent.start_ingestion_job(knowledgeBaseId,dataSourceId)',
        'boto3:bedrock-agent-runtime.retrieve(knowledgeBaseId,retrievalQuery,retrievalConfiguration)',
      ],
    },
    {
      kind: 'agent',
      packages: [pkg('bedrock-agentcore'), boto3],
      summary: 'Wrap a Python agent for AgentCore Runtime, then invoke it from your app.',
      steps: [
        { title: 'Install', body: 'The AgentCore SDK serves your agent the way the runtime expects.', code: 'pip install bedrock-agentcore boto3', shell: true },
        {
          title: 'Wrap the agent',
          body: 'The entrypoint receives the JSON payload. Inside it, call any framework or model you like.',
          code: 'from bedrock_agentcore.runtime import BedrockAgentCoreApp\n\napp = BedrockAgentCoreApp()\n\n@app.entrypoint\ndef invoke(payload):\n    question = payload.get("prompt", "")\n    return {"answer": f"You asked: {question}"}\n\nif __name__ == "__main__":\n    app.run()',
        },
        {
          title: 'Invoke the deployed agent',
          body: 'Reuse the session ID to keep a conversation’s context; it must be at least 33 characters, so a UUID works.',
          code: 'import json\nimport uuid\nimport boto3\n\nagentcore = boto3.client("bedrock-agentcore", region_name="us-east-1")\nresponse = agentcore.invoke_agent_runtime(\n    agentRuntimeArn="arn:aws:bedrock-agentcore:us-east-1:123456789012:runtime/support-abc123",\n    runtimeSessionId=str(uuid.uuid4()),\n    payload=json.dumps({"prompt": "Where is order o-1001?"}).encode(),\n)\nprint(json.loads(response["response"].read()))',
        },
      ],
      docs: [
        { label: 'Invoke an AgentCore Runtime agent', url: 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-invoke-agent.html' },
        { label: 'Boto3 AgentCore reference', url: `${B}/bedrock-agentcore.html` },
      ],
      checks: ['bedrock_agentcore.runtime.BedrockAgentCoreApp.entrypoint', 'bedrock_agentcore.runtime.BedrockAgentCoreApp.run', 'boto3:bedrock-agentcore.invoke_agent_runtime(agentRuntimeArn,runtimeSessionId,payload)'],
    },
    {
      kind: 'docai',
      packages: [boto3],
      summary: 'Read an invoice’s fields with Textract’s expense analysis.',
      steps: [
        {
          title: 'Analyse an invoice in S3',
          body: 'AnalyzeExpense knows invoices and receipts: vendor, totals, due date and line items.',
          code: 'import boto3\n\ntextract = boto3.client("textract", region_name="eu-west-1")\nresponse = textract.analyze_expense(\n    Document={"S3Object": {"Bucket": "my-inbox", "Name": "invoices/INV-77.pdf"}}\n)',
        },
        {
          title: 'Read the summary fields',
          body: 'Each field has a type, the value found and a confidence from 0 to 100. Send low-confidence fields to a person.',
          code: 'for doc in response["ExpenseDocuments"]:\n    for field in doc["SummaryFields"]:\n        value = field.get("ValueDetection", {})\n        flag = "" if value.get("Confidence", 0) >= 80 else "  <- check"\n        print(field["Type"]["Text"], value.get("Text"), flag)',
        },
      ],
      docs: [{ label: 'Boto3 Textract reference', url: `${B}/textract.html` }],
      checks: ['boto3:textract.analyze_expense(Document)'],
    },
  ],
}
