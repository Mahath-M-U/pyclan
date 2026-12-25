import type { PlatformSdk } from './types'

/**
 * Google Cloud client libraries for Python.
 *
 * Every call below was checked against the installed library (see
 * scripts/check-sdk.py), and each guide links the reference it follows.
 * Content was generated with AI; check the linked docs before relying on it.
 */

const REF = 'https://docs.cloud.google.com/python/docs/reference'
const pkg = (name: string) => ({ label: name, url: `https://pypi.org/project/${name}/` })

export const GCP_SDK: PlatformSdk = {
  intro:
    'Google publishes a Python client library for almost every service. They share one sign-in, Application Default Credentials, so the same code runs on your laptop and on Cloud Run without a key file.',
  checkedWith: 'Calls checked against the libraries on PyPI on 23 December 2026.',
  setup: [
    {
      title: 'Create a virtual environment',
      body: 'Keep each project’s libraries apart, so one project’s upgrade cannot break another.',
      code: 'python3 -m venv .venv\nsource .venv/bin/activate',
      shell: true,
    },
    {
      title: 'Sign in once with Application Default Credentials',
      body: 'On your machine, the gcloud CLI stores your user credentials where every client library finds them. On Cloud Run, GKE or Compute Engine the library uses the attached service account instead, so never ship a key file.',
      code: 'gcloud auth application-default login\ngcloud config set project my-project',
      shell: true,
    },
    {
      title: 'Clients pick up the project and credentials',
      body: 'Create a client once and reuse it: clients hold connections and refresh tokens for you. Pass the project only when it differs from the default.',
      code: 'from google.cloud import storage\n\nclient = storage.Client()  # uses Application Default Credentials\nprint(client.project)',
    },
  ],
  gaps: [
    {
      kinds: ['client', 'lb', 'cdn', 'apigw'],
      reason:
        'Users, the load balancer, Cloud CDN and API Gateway are reached over HTTP and set up with gcloud or Terraform. Their settings live in the Compute Engine and API Gateway admin APIs, not in a library your app calls.',
    },
  ],
  guides: [
    {
      kind: 'iam',
      packages: [pkg('google-cloud-resource-manager')],
      summary: 'Read and change who can do what on a project, from automation or an access review script.',
      steps: [
        { title: 'Install', body: 'IAM policies on projects live in the Resource Manager API.', code: 'pip install google-cloud-resource-manager', shell: true },
        {
          title: 'Read the project’s policy',
          body: 'A policy is a list of bindings: one role and the members who hold it. Reading it needs resourcemanager.projects.getIamPolicy.',
          code: 'from google.cloud import resourcemanager_v3\n\nclient = resourcemanager_v3.ProjectsClient()\nresource = "projects/my-project"\n\npolicy = client.get_iam_policy(request={"resource": resource})\nfor binding in policy.bindings:\n    print(binding.role, list(binding.members))',
        },
        {
          title: 'Grant a role and write the policy back',
          body: 'Change the policy you just read and send it back. The policy carries an etag, so if someone else changed it in between, the write fails instead of overwriting their change: read again and retry.',
          code: 'policy.bindings.add(\n    role="roles/run.invoker",\n    members=["serviceAccount:app-sa@my-project.iam.gserviceaccount.com"],\n)\nclient.set_iam_policy(request={"resource": resource, "policy": policy})',
        },
      ],
      docs: [{ label: 'Resource Manager client library', url: `${REF}/cloudresourcemanager/latest` }],
      checks: ['google.cloud.resourcemanager_v3.ProjectsClient.get_iam_policy(request)', 'google.cloud.resourcemanager_v3.ProjectsClient.set_iam_policy(request)'],
    },
    {
      kind: 'run',
      packages: [pkg('google-cloud-run')],
      summary: 'List Cloud Run services and roll out a new container image from a release script.',
      steps: [
        { title: 'Install', body: 'The Cloud Run Admin API v2 client.', code: 'pip install google-cloud-run', shell: true },
        {
          title: 'List the services in a region',
          body: 'Each service has a URL and the revision that is serving traffic.',
          code: 'from google.cloud import run_v2\n\nclient = run_v2.ServicesClient()\nparent = "projects/my-project/locations/us-central1"\n\nfor service in client.list_services(parent=parent):\n    print(service.name, service.uri, service.latest_ready_revision)',
        },
        {
          title: 'Deploy a new image',
          body: 'Change the image in the service’s template and update it. That creates a new revision; the call returns a long-running operation, and result() waits until the revision is ready.',
          code: 'name = f"{parent}/services/orders-api"\nservice = client.get_service(name=name)\nservice.template.containers[0].image = "us-docker.pkg.dev/my-project/app/orders-api:v2"\n\noperation = client.update_service(service=service)\nupdated = operation.result()\nprint("Serving", updated.latest_ready_revision)',
        },
      ],
      docs: [{ label: 'Cloud Run client library', url: `${REF}/run/latest` }],
      checks: ['google.cloud.run_v2.ServicesClient.list_services(parent)', 'google.cloud.run_v2.ServicesClient.get_service(name)', 'google.cloud.run_v2.ServicesClient.update_service(service)'],
    },
    {
      kind: 'functions',
      packages: [pkg('functions-framework'), pkg('google-cloud-functions')],
      summary: 'Write a function in Python with the Functions Framework, run it locally, then find its URL from code.',
      steps: [
        { title: 'Install', body: 'The Functions Framework runs your function locally exactly as Cloud Run functions runs it.', code: 'pip install functions-framework google-cloud-functions', shell: true },
        {
          title: 'Write an HTTP function',
          body: 'The decorator registers the function; request is a Flask request. Return a dict for a JSON response.',
          code: 'import functions_framework\n\n@functions_framework.http\ndef hello(request):\n    name = request.args.get("name", "world")\n    return {"message": f"Hello, {name}"}',
        },
        { title: 'Run it locally', body: 'Then open http://localhost:8080/?name=Asha.', code: 'functions-framework --target hello --debug', shell: true },
        {
          title: 'Find a deployed function’s URL',
          body: 'The Functions v2 client reads what is deployed. A private function needs an identity token on each call.',
          code: 'from google.cloud import functions_v2\n\nclient = functions_v2.FunctionServiceClient()\nname = "projects/my-project/locations/us-central1/functions/hello"\nfn = client.get_function(name=name)\nprint(fn.state.name, fn.service_config.uri)',
        },
      ],
      docs: [
        { label: 'Functions Framework for Python', url: 'https://github.com/GoogleCloudPlatform/functions-framework-python' },
        { label: 'Cloud Functions client library', url: `${REF}/cloudfunctions/latest` },
      ],
      checks: ['functions_framework.http', 'google.cloud.functions_v2.FunctionServiceClient.get_function(name)'],
    },
    {
      kind: 'gke',
      packages: [pkg('google-cloud-container')],
      summary: 'Check your GKE clusters and resize a node pool from a script.',
      note: 'This library manages clusters. To work with what runs inside a cluster, use the Kubernetes Python client.',
      steps: [
        { title: 'Install', body: 'The GKE (Kubernetes Engine) API client.', code: 'pip install google-cloud-container', shell: true },
        {
          title: 'List clusters in every location',
          body: 'The dash means all locations. The answer holds a list of clusters.',
          code: 'from google.cloud import container_v1\n\nclient = container_v1.ClusterManagerClient()\nresponse = client.list_clusters(parent="projects/my-project/locations/-")\nfor cluster in response.clusters:\n    print(cluster.name, cluster.location, cluster.status.name)',
        },
        {
          title: 'Resize a node pool',
          body: 'Only for Standard clusters: Autopilot manages nodes for you. The call returns an operation to watch.',
          code: 'pool = "projects/my-project/locations/us-central1/clusters/shop/nodePools/default-pool"\noperation = client.set_node_pool_size(request={"name": pool, "node_count": 3})\nprint(operation.status.name)',
        },
      ],
      docs: [{ label: 'Kubernetes Engine client library', url: `${REF}/container/latest` }],
      checks: ['google.cloud.container_v1.ClusterManagerClient.list_clusters(parent)', 'google.cloud.container_v1.ClusterManagerClient.set_node_pool_size(request)'],
    },
    {
      kind: 'gce',
      packages: [pkg('google-cloud-compute')],
      summary: 'List virtual machines and stop the ones nobody needs overnight.',
      steps: [
        { title: 'Install', body: 'The Compute Engine API client.', code: 'pip install google-cloud-compute', shell: true },
        {
          title: 'List the VMs in a zone',
          body: 'Each instance reports its status: RUNNING, STOPPED and so on.',
          code: 'from google.cloud import compute_v1\n\nclient = compute_v1.InstancesClient()\nfor vm in client.list(project="my-project", zone="us-central1-a"):\n    print(vm.name, vm.status)',
        },
        {
          title: 'Stop a VM and wait',
          body: 'Changes return an extended operation; result() waits for it and raises if it failed. A stopped VM stops costing CPU and memory, but its disks are still billed.',
          code: 'operation = client.stop(project="my-project", zone="us-central1-a", instance="batch-worker-1")\noperation.result()\nprint("Stopped")',
        },
      ],
      docs: [{ label: 'Compute Engine client library', url: `${REF}/compute/latest` }],
      checks: ['google.cloud.compute_v1.InstancesClient.list(project,zone)', 'google.cloud.compute_v1.InstancesClient.stop(project,zone,instance)'],
    },
    {
      kind: 'storage',
      packages: [pkg('google-cloud-storage')],
      summary: 'Upload, download and list objects, and hand out a short-lived link to one file.',
      steps: [
        { title: 'Install', body: 'The Cloud Storage client.', code: 'pip install google-cloud-storage', shell: true },
        {
          title: 'Upload and download a file',
          body: 'A bucket holds objects (blobs). bucket() and blob() only build references; nothing is sent until you upload or download.',
          code: 'from google.cloud import storage\n\nclient = storage.Client()\nbucket = client.bucket("my-reports")\n\nblob = bucket.blob("2026/q4/summary.csv")\nblob.upload_from_filename("summary.csv")\n\ntext = blob.download_as_text()\nprint(text[:200])',
        },
        {
          title: 'List objects under a prefix',
          body: 'Folders are only name prefixes. Listing is paged for you.',
          code: 'for item in client.list_blobs("my-reports", prefix="2026/q4/"):\n    print(item.name, item.size)',
        },
        {
          title: 'Share one file for 15 minutes',
          body: 'A V4 signed URL lets someone without a Google account download one object until it expires. Signing needs a service account; on Cloud Run give it the Service Account Token Creator role on itself.',
          code: 'from datetime import timedelta\n\nurl = blob.generate_signed_url(version="v4", expiration=timedelta(minutes=15), method="GET")\nprint(url)',
        },
      ],
      docs: [{ label: 'Cloud Storage client library', url: `${REF}/storage/latest` }],
      checks: [
        'google.cloud.storage.Client.bucket(bucket_name)',
        'google.cloud.storage.Bucket.blob(blob_name)',
        'google.cloud.storage.Blob.upload_from_filename(filename)',
        'google.cloud.storage.Blob.download_as_text',
        'google.cloud.storage.Client.list_blobs(bucket_or_name,prefix)',
        'google.cloud.storage.Blob.generate_signed_url(version,expiration,method)',
      ],
    },
    {
      kind: 'files',
      packages: [pkg('google-cloud-filestore')],
      summary: 'Create a Filestore instance and find the address your machines mount.',
      note: 'Google’s library creates and manages instances. Reading and writing files needs no SDK: once the share is mounted, Python’s own open() works on it.',
      steps: [
        { title: 'Install', body: 'The Filestore client.', code: 'pip install google-cloud-filestore', shell: true },
        {
          title: 'Create a regional instance',
          body: 'The Regional tier keeps files in several zones. You pay for the capacity from the moment the instance exists. Creating it takes several minutes; result() waits for it.',
          code: 'from google.cloud import filestore_v1\n\nclient = filestore_v1.CloudFilestoreManagerClient()\noperation = client.create_instance(\n    parent="projects/my-project/locations/us-central1",\n    instance_id="shop-files",\n    instance=filestore_v1.Instance(\n        tier=filestore_v1.Instance.Tier.REGIONAL,\n        file_shares=[filestore_v1.FileShareConfig(name="shared", capacity_gb=1024)],\n        networks=[filestore_v1.NetworkConfig(\n            network="default",\n            modes=[filestore_v1.NetworkConfig.AddressMode.MODE_IPV4],\n        )],\n    ),\n)\noperation.result()',
        },
        {
          title: 'Read the address to mount',
          body: 'The address is private, so only machines that can reach the VPC can mount it.',
          code: 'instance = client.get_instance(name="projects/my-project/locations/us-central1/instances/shop-files")\nprint(f"{instance.networks[0].ip_addresses[0]}:/{instance.file_shares[0].name}")',
        },
        {
          title: 'Use the files',
          body: 'On a machine, pod or Cloud Run service that has the share mounted, a shared file is an ordinary path.',
          code: 'from pathlib import Path\n\nreport = Path("/mnt/shared/reports/today.csv")\nprint(report.read_text())',
        },
      ],
      docs: [
        { label: 'Filestore client library', url: `${REF}/file/latest` },
        { label: 'Create a Filestore instance', url: 'https://docs.cloud.google.com/filestore/docs/creating-instances' },
      ],
      checks: [
        'google.cloud.filestore_v1.CloudFilestoreManagerClient.create_instance(parent,instance_id,instance)',
        'google.cloud.filestore_v1.CloudFilestoreManagerClient.get_instance(name)',
        'google.cloud.filestore_v1.Instance(tier,file_shares,networks)',
        'google.cloud.filestore_v1.Instance.Tier.REGIONAL',
        'google.cloud.filestore_v1.FileShareConfig(name,capacity_gb)',
        'google.cloud.filestore_v1.NetworkConfig(network,modes,ip_addresses)',
        'google.cloud.filestore_v1.NetworkConfig.AddressMode.MODE_IPV4',
      ],
    },
    {
      kind: 'sql',
      packages: [pkg('google-cloud-sql')],
      summary: 'Run SQL on a Cloud SQL instance with IAM sign-in and no database driver.',
      note: 'This uses Google’s Cloud SQL Admin API. It takes no bind parameters, so use it for SQL you wrote yourself, such as reports and admin jobs, and never paste user input into it.',
      steps: [
        { title: 'Install', body: 'The Cloud SQL Admin API client.', code: 'pip install google-cloud-sql', shell: true },
        {
          title: 'Allow SQL through the API',
          body: 'This is off by default. On a private IP instance it lets authorised users run SQL from outside the VPC, so check with your security team first.',
          code: 'from google.cloud import sqladmin_v1\n\nclient = sqladmin_v1.SqlInstancesServiceClient()\nclient.patch(request=sqladmin_v1.SqlInstancesPatchRequest(\n    project="my-project",\n    instance="orders-db",\n    body=sqladmin_v1.DatabaseInstance(\n        settings=sqladmin_v1.Settings(\n            data_api_access=sqladmin_v1.Settings.DataApiAccess.ALLOW_DATA_API,\n        ),\n    ),\n))',
        },
        {
          title: 'Run a query',
          body: 'With auto_iam_authn the caller signs in as itself, so there is no password. It must be an IAM user in the database. Every value comes back as text.',
          code: 'response = client.execute_sql(request=sqladmin_v1.SqlInstancesExecuteSqlRequest(\n    project="my-project",\n    instance="orders-db",\n    body=sqladmin_v1.ExecuteSqlPayload(\n        database="orders",\n        sql_statement="SELECT status, COUNT(*) FROM orders GROUP BY status",\n        auto_iam_authn=True,\n        row_limit=100,\n    ),\n))\nfor row in response.results[0].rows:\n    print([cell.value for cell in row.values])',
        },
      ],
      docs: [
        { label: 'Run SQL with the Cloud SQL Admin API', url: 'https://docs.cloud.google.com/sql/docs/postgres/admin-api/rest/v1/instances/executeSql' },
        { label: 'Cloud SQL client library', url: `${REF}/google-cloud-sql/latest` },
      ],
      checks: [
        'google.cloud.sqladmin_v1.SqlInstancesServiceClient.patch(request)',
        'google.cloud.sqladmin_v1.SqlInstancesPatchRequest(project,instance,body)',
        'google.cloud.sqladmin_v1.DatabaseInstance(settings)',
        'google.cloud.sqladmin_v1.Settings(data_api_access)',
        'google.cloud.sqladmin_v1.Settings.DataApiAccess.ALLOW_DATA_API',
        'google.cloud.sqladmin_v1.SqlInstancesServiceClient.execute_sql(request)',
        'google.cloud.sqladmin_v1.SqlInstancesExecuteSqlRequest(project,instance,body)',
        'google.cloud.sqladmin_v1.ExecuteSqlPayload(database,sql_statement,auto_iam_authn,row_limit)',
      ],
    },
    {
      kind: 'firestore',
      packages: [pkg('google-cloud-firestore')],
      summary: 'Write and read documents, and query a collection with a filter.',
      steps: [
        { title: 'Install', body: 'The Firestore client.', code: 'pip install google-cloud-firestore', shell: true },
        {
          title: 'Write and read a document',
          body: 'A document lives in a collection and holds fields. set() replaces the whole document; use update() to change single fields.',
          code: 'from google.cloud import firestore\n\ndb = firestore.Client()\ndoc = db.collection("orders").document("o-1001")\ndoc.set({"customer": "c-42", "status": "open", "total": 129.5})\n\nsnapshot = doc.get()\nprint(snapshot.to_dict() if snapshot.exists else "missing")',
        },
        {
          title: 'Query with a filter',
          body: 'Every query needs an index; single-field indexes exist by default, combined filters need a composite index.',
          code: 'from google.cloud.firestore import FieldFilter\n\nquery = db.collection("orders").where(filter=FieldFilter("status", "==", "open")).limit(10)\nfor snap in query.stream():\n    print(snap.id, snap.to_dict())',
        },
      ],
      docs: [{ label: 'Firestore client library', url: `${REF}/firestore/latest` }],
      checks: [
        'google.cloud.firestore.Client.collection',
        'google.cloud.firestore.CollectionReference.document',
        'google.cloud.firestore.DocumentReference.set(document_data)',
        'google.cloud.firestore.DocumentReference.get',
        'google.cloud.firestore.FieldFilter',
        'google.cloud.firestore.CollectionReference.where(filter)',
      ],
    },
    {
      kind: 'memorystore',
      packages: [pkg('google-cloud-redis')],
      summary: 'Create a Memorystore for Redis instance and find the address your app connects to.',
      note: 'Google’s library creates and manages instances. Reading and writing keys uses the Redis protocol, which it does not include, so this guide stops at the address.',
      steps: [
        { title: 'Install', body: 'The Memorystore for Redis client.', code: 'pip install google-cloud-redis', shell: true },
        {
          title: 'Create an instance with AUTH and TLS',
          body: 'The Standard tier keeps a replica in another zone. Creating an instance takes several minutes; result() waits for it.',
          code: 'from google.cloud import redis_v1\n\nclient = redis_v1.CloudRedisClient()\noperation = client.create_instance(\n    parent="projects/my-project/locations/us-central1",\n    instance_id="shop-cache",\n    instance=redis_v1.Instance(\n        tier=redis_v1.Instance.Tier.STANDARD_HA,\n        memory_size_gb=1,\n        auth_enabled=True,\n        transit_encryption_mode=redis_v1.Instance.TransitEncryptionMode.SERVER_AUTHENTICATION,\n    ),\n)\noperation.result()',
        },
        {
          title: 'Read the address and the AUTH string',
          body: 'The address is private, so only apps inside the VPC reach it. Treat the AUTH string as a password: put it in Secret Manager and never print it.',
          code: 'name = "projects/my-project/locations/us-central1/instances/shop-cache"\ninstance = client.get_instance(name=name)\nprint(instance.host, instance.port, instance.state.name)\n\nauth_string = client.get_instance_auth_string(name=name).auth_string',
        },
      ],
      docs: [
        { label: 'Memorystore for Redis client library', url: `${REF}/redis/latest` },
      ],
      checks: [
        'google.cloud.redis_v1.CloudRedisClient.create_instance(parent,instance_id,instance)',
        'google.cloud.redis_v1.Instance(tier,memory_size_gb,auth_enabled,transit_encryption_mode)',
        'google.cloud.redis_v1.Instance.Tier.STANDARD_HA',
        'google.cloud.redis_v1.Instance.TransitEncryptionMode.SERVER_AUTHENTICATION',
        'google.cloud.redis_v1.CloudRedisClient.get_instance(name)',
        'google.cloud.redis_v1.CloudRedisClient.get_instance_auth_string(name)',
      ],
    },
    {
      kind: 'bigquery',
      packages: [pkg('google-cloud-bigquery')],
      summary: 'Run a parameterised query and load files from Cloud Storage into a table.',
      steps: [
        { title: 'Install', body: 'The BigQuery client.', code: 'pip install google-cloud-bigquery', shell: true },
        {
          title: 'Query with parameters',
          body: 'Named parameters (@min_total) keep values out of the SQL text. BigQuery bills by the bytes the query scans, so select only the columns you need.',
          code: 'from google.cloud import bigquery\n\nclient = bigquery.Client()\nsql = """\n    SELECT customer_id, SUM(total) AS spend\n    FROM `my-project.sales.orders`\n    WHERE total >= @min_total\n    GROUP BY customer_id\n"""\njob_config = bigquery.QueryJobConfig(\n    query_parameters=[bigquery.ScalarQueryParameter("min_total", "NUMERIC", 100)]\n)\nfor row in client.query(sql, job_config=job_config).result():\n    print(row.customer_id, row.spend)',
        },
        {
          title: 'Load Parquet files from Cloud Storage',
          body: 'Load jobs are free; you pay only to store the data. result() waits for the job and raises if it failed.',
          code: 'load_config = bigquery.LoadJobConfig(source_format=bigquery.SourceFormat.PARQUET)\njob = client.load_table_from_uri(\n    "gs://my-exports/orders/*.parquet",\n    "my-project.sales.orders",\n    job_config=load_config,\n)\njob.result()\nprint(job.output_rows, "rows loaded")',
        },
      ],
      docs: [{ label: 'BigQuery client library', url: `${REF}/bigquery/latest` }],
      checks: [
        'google.cloud.bigquery.Client.query(query,job_config)',
        'google.cloud.bigquery.QueryJobConfig(query_parameters)',
        'google.cloud.bigquery.ScalarQueryParameter',
        'google.cloud.bigquery.LoadJobConfig(source_format)',
        'google.cloud.bigquery.SourceFormat.PARQUET',
        'google.cloud.bigquery.Client.load_table_from_uri(source_uris,destination,job_config)',
      ],
    },
    {
      kind: 'pubsub',
      packages: [pkg('google-cloud-pubsub')],
      summary: 'Publish events to a topic and receive them on a subscription.',
      steps: [
        { title: 'Install', body: 'The Pub/Sub client.', code: 'pip install google-cloud-pubsub', shell: true },
        {
          title: 'Publish a message',
          body: 'Data must be bytes; extra keyword arguments become string attributes. publish() batches in the background and returns a future with the message ID.',
          code: 'import json\nfrom google.cloud import pubsub_v1\n\npublisher = pubsub_v1.PublisherClient()\ntopic = publisher.topic_path("my-project", "orders")\n\nevent = {"order_id": "o-1001", "status": "paid"}\nfuture = publisher.publish(topic, json.dumps(event).encode(), source="checkout")\nprint("Published", future.result())',
        },
        {
          title: 'Receive and acknowledge',
          body: 'Delivery is at least once: a message can arrive twice, so make the handler idempotent. Acknowledge only after the work is done, or the message comes back.',
          code: 'from concurrent.futures import TimeoutError\n\nsubscriber = pubsub_v1.SubscriberClient()\nsubscription = subscriber.subscription_path("my-project", "orders-worker")\n\ndef handle(message):\n    print(json.loads(message.data), message.attributes)\n    message.ack()\n\nstreaming = subscriber.subscribe(subscription, callback=handle)\nwith subscriber:\n    try:\n        streaming.result(timeout=30)\n    except TimeoutError:\n        streaming.cancel()\n        streaming.result()',
        },
      ],
      docs: [{ label: 'Pub/Sub client library', url: `${REF}/pubsub/latest` }],
      checks: [
        'google.cloud.pubsub_v1.PublisherClient.topic_path',
        'google.cloud.pubsub_v1.PublisherClient.publish(topic,data)',
        'google.cloud.pubsub_v1.SubscriberClient.subscription_path',
        'google.cloud.pubsub_v1.SubscriberClient.subscribe(subscription,callback)',
      ],
    },
    {
      kind: 'tasks',
      packages: [pkg('google-cloud-tasks')],
      summary: 'Queue an HTTP call to your own service, signed with a service account token.',
      steps: [
        { title: 'Install', body: 'The Cloud Tasks client.', code: 'pip install google-cloud-tasks', shell: true },
        {
          title: 'Create a task',
          body: 'Cloud Tasks calls the URL for you, retrying with backoff until it gets a 2xx answer. The OIDC token lets a private Cloud Run service check who is calling.',
          code: 'import json\nfrom google.cloud import tasks_v2\n\nclient = tasks_v2.CloudTasksClient()\nqueue = client.queue_path("my-project", "us-central1", "emails")\n\ntask = tasks_v2.Task(\n    http_request=tasks_v2.HttpRequest(\n        http_method=tasks_v2.HttpMethod.POST,\n        url="https://mailer-abc123-uc.a.run.app/send",\n        headers={"Content-Type": "application/json"},\n        body=json.dumps({"to": "c-42", "template": "receipt"}).encode(),\n        oidc_token=tasks_v2.OidcToken(\n            service_account_email="tasks-sa@my-project.iam.gserviceaccount.com"\n        ),\n    )\n)\ncreated = client.create_task(parent=queue, task=task)\nprint(created.name)',
        },
      ],
      docs: [{ label: 'Cloud Tasks client library', url: `${REF}/cloudtasks/latest` }],
      checks: [
        'google.cloud.tasks_v2.CloudTasksClient.queue_path',
        'google.cloud.tasks_v2.Task(http_request)',
        'google.cloud.tasks_v2.HttpRequest(http_method,url,headers,body,oidc_token)',
        'google.cloud.tasks_v2.OidcToken(service_account_email)',
        'google.cloud.tasks_v2.CloudTasksClient.create_task(parent,task)',
      ],
    },
    {
      kind: 'workflows',
      packages: [pkg('google-cloud-workflows')],
      summary: 'Start a workflow run with input and wait for its result.',
      steps: [
        { title: 'Install', body: 'The Workflows library includes the Executions client.', code: 'pip install google-cloud-workflows', shell: true },
        {
          title: 'Start an execution',
          body: 'The argument is a JSON string that the workflow reads as its input.',
          code: 'import json\nfrom google.cloud.workflows import executions_v1\n\nclient = executions_v1.ExecutionsClient()\nworkflow = client.workflow_path("my-project", "us-central1", "approve-invoice")\nexecution = client.create_execution(\n    parent=workflow,\n    execution=executions_v1.Execution(argument=json.dumps({"invoice_id": "INV-77"})),\n)',
        },
        {
          title: 'Wait for the result',
          body: 'Poll with a pause between calls. A finished run is SUCCEEDED, FAILED or CANCELLED.',
          code: 'import time\n\nwhile True:\n    execution = client.get_execution(name=execution.name)\n    if execution.state != executions_v1.Execution.State.ACTIVE:\n        break\n    time.sleep(2)\nprint(execution.state.name, execution.result)',
        },
      ],
      docs: [{ label: 'Workflows client library', url: `${REF}/workflows/latest` }],
      checks: [
        'google.cloud.workflows.executions_v1.ExecutionsClient.workflow_path',
        'google.cloud.workflows.executions_v1.ExecutionsClient.create_execution(parent,execution)',
        'google.cloud.workflows.executions_v1.Execution(argument)',
        'google.cloud.workflows.executions_v1.ExecutionsClient.get_execution(name)',
        'google.cloud.workflows.executions_v1.Execution.State.ACTIVE',
      ],
    },
    {
      kind: 'secret',
      packages: [pkg('google-cloud-secret-manager')],
      summary: 'Read a secret at start-up and add a new version when it rotates.',
      steps: [
        { title: 'Install', body: 'The Secret Manager client.', code: 'pip install google-cloud-secret-manager', shell: true },
        {
          title: 'Read the latest version',
          body: 'The caller needs the Secret Manager Secret Accessor role on this secret only. Never print or log the value.',
          code: 'from google.cloud import secretmanager\n\nclient = secretmanager.SecretManagerServiceClient()\nname = "projects/my-project/secrets/db-password/versions/latest"\nresponse = client.access_secret_version(name=name)\npassword = response.payload.data.decode("utf-8")',
        },
        {
          title: 'Add a new version',
          body: 'Rotation adds a version; readers of "latest" pick it up the next time they read. Disable the old version once nothing uses it.',
          code: 'parent = client.secret_path("my-project", "db-password")\nclient.add_secret_version(parent=parent, payload={"data": new_password.encode("utf-8")})',
        },
      ],
      docs: [{ label: 'Secret Manager client library', url: `${REF}/secretmanager/latest` }],
      checks: [
        'google.cloud.secretmanager.SecretManagerServiceClient.access_secret_version(name)',
        'google.cloud.secretmanager.SecretManagerServiceClient.secret_path',
        'google.cloud.secretmanager.SecretManagerServiceClient.add_secret_version(parent,payload)',
      ],
    },
    {
      kind: 'gemini',
      packages: [pkg('google-genai')],
      summary: 'Ask a Gemini model on Vertex AI, and get JSON back in a shape you define.',
      steps: [
        { title: 'Install', body: 'The Google Gen AI SDK works with both Vertex AI and the Gemini API.', code: 'pip install google-genai', shell: true },
        {
          title: 'Generate text',
          body: 'vertexai=True sends calls to Vertex AI in your project, under its IAM and quotas. Pick a model from the Vertex AI model list: models are retired on a schedule.',
          code: 'from google import genai\n\nclient = genai.Client(vertexai=True, project="my-project", location="global")\nresponse = client.models.generate_content(\n    model="gemini-3.5-flash-lite",\n    contents="Explain a three-way match in two sentences.",\n)\nprint(response.text)',
        },
        {
          title: 'Ask for structured JSON',
          body: 'A response schema makes the model answer in that shape, so your code can parse it. Still validate the result: a schema shapes the answer, it does not make it true.',
          code: 'from google.genai import types\n\nresponse = client.models.generate_content(\n    model="gemini-3.5-flash-lite",\n    contents="Invoice INV-77 from Acme, total 1,200 EUR, due 31 January.",\n    config=types.GenerateContentConfig(\n        response_mime_type="application/json",\n        response_schema={\n            "type": "OBJECT",\n            "properties": {\n                "invoice_id": {"type": "STRING"},\n                "supplier": {"type": "STRING"},\n                "total": {"type": "NUMBER"},\n            },\n        },\n    ),\n)\nprint(response.text)',
        },
      ],
      docs: [
        { label: 'Google Gen AI SDK', url: 'https://googleapis.github.io/python-genai/' },
        { label: 'Vertex AI models', url: 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models' },
      ],
      checks: [
        'google.genai.Client(vertexai,project,location)',
        'google.genai.models.Models.generate_content(model,contents,config)',
        'google.genai.types.GenerateContentConfig(response_mime_type,response_schema)',
      ],
    },
    {
      kind: 'embeddings',
      packages: [pkg('google-genai')],
      summary: 'Turn documents and questions into vectors with the same model.',
      steps: [
        { title: 'Install', body: 'The same Gen AI SDK.', code: 'pip install google-genai', shell: true },
        {
          title: 'Embed documents and a question',
          body: 'Use the RETRIEVAL_DOCUMENT task type for what you store and RETRIEVAL_QUERY for the question, with the same model and size. gemini-embedding-001 returns 3,072 numbers unless you ask for fewer.',
          code: 'from google import genai\nfrom google.genai import types\n\nclient = genai.Client(vertexai=True, project="my-project", location="us-central1")\n\ndocs = client.models.embed_content(\n    model="gemini-embedding-001",\n    contents=["Refunds take 5 days.", "Invoices are due in 30 days."],\n    config=types.EmbedContentConfig(task_type="RETRIEVAL_DOCUMENT", output_dimensionality=768),\n)\nquestion = client.models.embed_content(\n    model="gemini-embedding-001",\n    contents="When is an invoice due?",\n    config=types.EmbedContentConfig(task_type="RETRIEVAL_QUERY", output_dimensionality=768),\n)\nprint(len(docs.embeddings), len(question.embeddings[0].values))',
        },
      ],
      docs: [
        { label: 'Get text embeddings', url: 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings' },
        { label: 'Google Gen AI SDK', url: 'https://googleapis.github.io/python-genai/' },
      ],
      checks: ['google.genai.models.Models.embed_content(model,contents,config)', 'google.genai.types.EmbedContentConfig(task_type,output_dimensionality)'],
    },
    {
      kind: 'vectorsearch',
      packages: [pkg('google-cloud-aiplatform')],
      summary: 'Add vectors to a Vector Search index and find the nearest neighbours of a question.',
      steps: [
        { title: 'Install', body: 'The Vertex AI SDK.', code: 'pip install google-cloud-aiplatform', shell: true },
        {
          title: 'Upsert vectors into a streaming index',
          body: 'Each datapoint has your own ID and the vector from the embeddings model. Keep the source text and where it came from in your own store, keyed by the same ID.',
          code: 'from google.cloud import aiplatform\nfrom google.cloud.aiplatform_v1.types import IndexDatapoint\n\naiplatform.init(project="my-project", location="us-central1")\nindex = aiplatform.MatchingEngineIndex(index_name="projects/my-project/locations/us-central1/indexes/123")\nindex.upsert_datapoints(datapoints=[\n    IndexDatapoint(datapoint_id="doc-1#p3", feature_vector=vector),\n])',
        },
        {
          title: 'Find the nearest neighbours',
          body: 'Query the endpoint where the index is deployed, with a question embedded by the same model. Smaller distance means closer for Euclidean distance; for dot product, larger is closer.',
          code: 'endpoint = aiplatform.MatchingEngineIndexEndpoint(\n    index_endpoint_name="projects/my-project/locations/us-central1/indexEndpoints/456"\n)\nneighbours = endpoint.find_neighbors(\n    deployed_index_id="docs_v1",\n    queries=[question_vector],\n    num_neighbors=5,\n)\nfor match in neighbours[0]:\n    print(match.id, match.distance)',
        },
      ],
      docs: [{ label: 'Vertex AI SDK reference', url: `${REF}/aiplatform/latest` }],
      checks: [
        'google.cloud.aiplatform.init(project,location)',
        'google.cloud.aiplatform.MatchingEngineIndex(index_name)',
        'google.cloud.aiplatform.MatchingEngineIndex.upsert_datapoints(datapoints)',
        'google.cloud.aiplatform_v1.types.IndexDatapoint(datapoint_id,feature_vector)',
        'google.cloud.aiplatform.MatchingEngineIndexEndpoint(index_endpoint_name)',
        'google.cloud.aiplatform.MatchingEngineIndexEndpoint.find_neighbors(deployed_index_id,queries,num_neighbors)',
      ],
    },
    {
      kind: 'agent',
      packages: [pkg('google-cloud-aiplatform')],
      summary: 'Wrap an Agent Development Kit agent, try it locally, then deploy it to Agent Runtime.',
      note: 'This uses the Vertex AI SDK’s agent_engines module. Its API changes often, so check the linked guide for your version.',
      steps: [
        { title: 'Install', body: 'The Vertex AI SDK with the agent and ADK extras. It needs google-genai 2, and the Gemini API guide here uses version 3, so give this project its own virtual environment.', code: 'pip install "google-cloud-aiplatform[agent_engines,adk]"', shell: true },
        {
          title: 'Try the agent locally',
          body: 'AdkApp wraps an ADK agent with sessions. stream_query yields events as the agent thinks and calls tools.',
          code: 'from google.adk.agents import Agent\nfrom vertexai import agent_engines\n\nroot_agent = Agent(\n    name="support",\n    model="gemini-3.5-flash-lite",\n    instruction="Answer questions about orders politely.",\n)\napp = agent_engines.AdkApp(agent=root_agent)\n\nfor event in app.stream_query(user_id="u-1", message="Where is order o-1001?"):\n    print(event)',
        },
        {
          title: 'Deploy to Agent Runtime',
          body: 'create() packages the agent with its requirements and returns the deployed resource. Deployment takes several minutes.',
          code: 'import vertexai\n\nclient = vertexai.Client(project="my-project", location="us-central1")\nremote = client.agent_engines.create(\n    agent=app,\n    config={"requirements": ["google-cloud-aiplatform[agent_engines,adk]"]},\n)\nprint(remote.api_resource.name)',
        },
      ],
      docs: [{ label: 'Vertex AI SDK reference', url: `${REF}/aiplatform/latest` }],
      checks: [
        'vertexai.agent_engines.AdkApp(agent)',
        'vertexai.agent_engines.AdkApp.stream_query(user_id,message)',
        'vertexai.Client(project,location)',
        'vertexai._genai.agent_engines.AgentEngines.create(agent,config)',
      ],
    },
    {
      kind: 'docai',
      packages: [pkg('google-cloud-documentai')],
      summary: 'Send a PDF to a Document AI processor and read the fields it found.',
      steps: [
        { title: 'Install', body: 'The Document AI client.', code: 'pip install google-cloud-documentai', shell: true },
        {
          title: 'Process a document',
          body: 'Processors live in a location (such as us or eu), and the client must use that location’s endpoint.',
          code: 'from google.api_core.client_options import ClientOptions\nfrom google.cloud import documentai\n\nclient = documentai.DocumentProcessorServiceClient(\n    client_options=ClientOptions(api_endpoint="us-documentai.googleapis.com")\n)\nname = client.processor_path("my-project", "us", "a1b2c3d4")\n\nwith open("invoice.pdf", "rb") as f:\n    raw = documentai.RawDocument(content=f.read(), mime_type="application/pdf")\nresult = client.process_document(request=documentai.ProcessRequest(name=name, raw_document=raw))',
        },
        {
          title: 'Read the entities',
          body: 'Each entity has a type, the text found and a confidence. Send low-confidence fields to a person instead of posting them.',
          code: 'for entity in result.document.entities:\n    flag = "" if entity.confidence >= 0.8 else "  <- check"\n    print(entity.type_, entity.mention_text, round(entity.confidence, 2), flag)',
        },
      ],
      docs: [{ label: 'Document AI client library', url: `${REF}/documentai/latest` }],
      checks: [
        'google.cloud.documentai.DocumentProcessorServiceClient(client_options)',
        'google.cloud.documentai.DocumentProcessorServiceClient.processor_path',
        'google.cloud.documentai.RawDocument(content,mime_type)',
        'google.cloud.documentai.ProcessRequest(name,raw_document)',
        'google.cloud.documentai.DocumentProcessorServiceClient.process_document(request)',
      ],
    },
  ],
}
