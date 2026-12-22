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
      kind: 'sql',
      packages: [boto3, pkg('psycopg')],
      summary: 'Connect to RDS for PostgreSQL with an IAM token instead of a password.',
      note: 'Boto3 makes the token; psycopg is the PostgreSQL driver that uses it.',
      steps: [
        { title: 'Install', body: 'Boto3 and the psycopg driver.', code: 'pip install boto3 "psycopg[binary]"', shell: true },
        {
          title: 'Make an auth token and connect',
          body: 'The token lasts 15 minutes and works only over SSL. The database user needs the rds_iam role, and your IAM role needs rds-db:connect.',
          code: 'import boto3\nimport psycopg\n\nhost = "orders.abc123.eu-west-1.rds.amazonaws.com"\nrds = boto3.client("rds", region_name="eu-west-1")\ntoken = rds.generate_db_auth_token(DBHostname=host, Port=5432, DBUsername="app_user", Region="eu-west-1")\n\nconn = psycopg.connect(\n    host=host, port=5432, dbname="orders", user="app_user",\n    password=token, sslmode="verify-full", sslrootcert="global-bundle.pem",\n)',
        },
        {
          title: 'Query with parameters',
          body: 'Pass values as parameters, never pasted into the SQL: that is what stops SQL injection.',
          code: 'with conn, conn.cursor() as cur:\n    cur.execute("SELECT id, total FROM orders WHERE customer_id = %s", (42,))\n    for order_id, total in cur.fetchall():\n        print(order_id, total)',
        },
      ],
      docs: [
        { label: 'IAM database authentication for RDS', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.Connecting.Python.html' },
        { label: 'Boto3 RDS reference', url: `${B}/rds.html` },
      ],
      checks: ['boto3:rds.generate_db_auth_token(DBHostname,Port,DBUsername,Region)', 'psycopg.connect'],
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
      packages: [pkg('redis')],
      summary: 'Cache values with expiry in ElastiCache for Redis OSS or Valkey, over TLS.',
      note: 'AWS’s ElastiCache guides connect with redis-py, the standard Redis client. Boto3 only creates and resizes clusters.',
      steps: [
        { title: 'Install', body: 'redis-py.', code: 'pip install redis', shell: true },
        {
          title: 'Connect over TLS',
          body: 'Use the cluster’s primary endpoint from inside the VPC. With in-transit encryption on, ssl=True is required.',
          code: 'import redis\n\ncache = redis.Redis(\n    host="shop-cache.abc123.euw1.cache.amazonaws.com",\n    port=6379,\n    ssl=True,\n    decode_responses=True,\n)',
        },
        {
          title: 'Cache with an expiry',
          body: 'Set a time to live on every key, so stale data ages out.',
          code: 'cache.set("session:42", "cart=3", ex=3600)\nprint(cache.get("session:42"))',
        },
      ],
      docs: [{ label: 'Connecting to ElastiCache', url: 'https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/connect-tls.html' }],
      checks: ['redis.Redis(host,port,ssl,decode_responses)', 'redis.Redis.set(name,value,ex)', 'redis.Redis.get(name)'],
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
      packages: [boto3, pkg('opensearch-py')],
      summary: 'Store vectors in an OpenSearch Serverless collection and run a k-NN search.',
      note: 'AWS’s guides use opensearch-py, the OpenSearch project’s Python client, signed with your AWS credentials.',
      steps: [
        { title: 'Install', body: 'Boto3 for credentials, opensearch-py for the requests.', code: 'pip install boto3 opensearch-py', shell: true },
        {
          title: 'Connect with SigV4 signing',
          body: 'The service name for Serverless is aoss. Your role also needs a data access policy on the collection.',
          code: 'import boto3\nfrom opensearchpy import AWSV4SignerAuth, OpenSearch, RequestsHttpConnection\n\nregion = "eu-west-1"\nauth = AWSV4SignerAuth(boto3.Session().get_credentials(), region, "aoss")\nclient = OpenSearch(\n    hosts=[{"host": "abc123.eu-west-1.aoss.amazonaws.com", "port": 443}],\n    http_auth=auth,\n    use_ssl=True,\n    verify_certs=True,\n    connection_class=RequestsHttpConnection,\n)',
        },
        {
          title: 'Index a vector and search',
          body: 'The index needs a knn_vector field with the embedding size. Keep the source ID as a field, so answers can cite it.',
          code: 'client.index(index="docs", body={"doc_id": "doc-1#p3", "text": passage, "embedding": vector})\n\nresults = client.search(\n    index="docs",\n    body={"size": 5, "query": {"knn": {"embedding": {"vector": question_vector, "k": 5}}}},\n)\nfor hit in results["hits"]["hits"]:\n    print(hit["_score"], hit["_source"]["doc_id"])',
        },
      ],
      docs: [{ label: 'Vector search collections', url: 'https://docs.aws.amazon.com/opensearch-service/latest/developerguide/serverless-vector-search.html' }],
      checks: [
        'opensearchpy.AWSV4SignerAuth(credentials,region,service)',
        'opensearchpy.OpenSearch',
        'opensearchpy.RequestsHttpConnection',
        'opensearchpy.OpenSearch.index(index,body)',
        'opensearchpy.OpenSearch.search(body,index)',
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
