import type { PlatformSdk } from './types'

/**
 * Azure SDK for Python.
 *
 * Every call below was checked against the installed libraries (see
 * scripts/check-sdk.py), and each guide links the reference it follows.
 * Content was generated with AI; check the linked docs before relying on it.
 */

const REF = 'https://learn.microsoft.com/python/api'
const pkg = (name: string) => ({ label: name, url: `https://pypi.org/project/${name}/` })
const identity = pkg('azure-identity')

export const AZURE_SDK: PlatformSdk = {
  intro:
    'The Azure SDK for Python has one library per service, and they all sign in the same way through azure-identity. DefaultAzureCredential uses your Azure CLI sign-in on your machine and the managed identity in Azure, so there are no keys in code.',
  checkedWith: 'Calls checked against the libraries on PyPI on 23 December 2026.',
  setup: [
    {
      title: 'Create a virtual environment and install azure-identity',
      body: 'Every guide below adds its own library to this one.',
      code: 'python3 -m venv .venv\nsource .venv/bin/activate\npip install azure-identity',
      shell: true,
    },
    {
      title: 'Sign in with the Azure CLI',
      body: 'DefaultAzureCredential tries managed identity, environment settings and the CLI in turn. Give the app’s managed identity the roles it needs instead of using keys.',
      code: 'az login\naz account set --subscription "My Subscription"',
      shell: true,
    },
    {
      title: 'One credential for every client',
      body: 'Create the credential once and pass it to each client. It caches and refreshes tokens for you.',
      code: 'from azure.identity import DefaultAzureCredential\n\ncredential = DefaultAzureCredential()\nsubscription_id = "00000000-0000-0000-0000-000000000000"',
    },
  ],
  gaps: [
    {
      kinds: ['client', 'lb', 'cdn', 'apigw'],
      reason:
        'Users, Application Gateway, Front Door and API Management are reached over HTTP and set up with Bicep or Terraform. Their admin libraries configure them; an app does not call them.',
    },
    {
      kinds: ['bigquery'],
      reason: 'Fabric Warehouse has no Python SDK of its own. Python connects to its SQL endpoint with an ODBC driver, like any SQL Server database.',
    },
    {
      kinds: ['workflows'],
      reason: 'A Logic App is started by calling its trigger URL over HTTP. Its Python admin library (azure-mgmt-logic) has not been updated for current Python versions.',
    },
  ],
  guides: [
    {
      kind: 'iam',
      packages: [identity, pkg('azure-mgmt-authorization')],
      summary: 'Grant a role to a managed identity at the narrowest scope that works.',
      steps: [
        { title: 'Install', body: 'The Authorization management library.', code: 'pip install azure-identity azure-mgmt-authorization', shell: true },
        {
          title: 'Assign a role',
          body: 'An assignment joins a role definition, a principal and a scope. Its name must be a new GUID. Scope it to one resource or resource group, not the subscription.',
          code: 'import uuid\nfrom azure.identity import DefaultAzureCredential\nfrom azure.mgmt.authorization import AuthorizationManagementClient\nfrom azure.mgmt.authorization.v2022_04_01.models import RoleAssignmentCreateParameters\n\nsub = "00000000-0000-0000-0000-000000000000"\nclient = AuthorizationManagementClient(DefaultAzureCredential(), sub)\nscope = f"/subscriptions/{sub}/resourceGroups/shop/providers/Microsoft.Storage/storageAccounts/shopdata"\nreader = f"/subscriptions/{sub}/providers/Microsoft.Authorization/roleDefinitions/2a2b9908-6ea1-4ae2-8e65-a410df84e7d1"\n\nclient.role_assignments.create(\n    scope,\n    str(uuid.uuid4()),\n    RoleAssignmentCreateParameters(\n        role_definition_id=reader,  # Storage Blob Data Reader\n        principal_id="11111111-1111-1111-1111-111111111111",\n        principal_type="ServicePrincipal",\n    ),\n)',
        },
      ],
      docs: [{ label: 'Authorization management library', url: `${REF}/overview/azure/mgmt-authorization-readme` }],
      checks: [
        'azure.mgmt.authorization.AuthorizationManagementClient(credential,subscription_id)',
        'azure.mgmt.authorization.v2022_04_01.operations.RoleAssignmentsOperations.create(scope,role_assignment_name,parameters)',
        'azure.mgmt.authorization.v2022_04_01.models.RoleAssignmentCreateParameters(role_definition_id,principal_id,principal_type)',
      ],
    },
    {
      kind: 'run',
      packages: [identity, pkg('azure-mgmt-appcontainers')],
      summary: 'Roll a container app onto a new image.',
      steps: [
        { title: 'Install', body: 'The Container Apps management library.', code: 'pip install azure-identity azure-mgmt-appcontainers', shell: true },
        {
          title: 'Update the image',
          body: 'Changing the template creates a new revision. begin_ methods return a poller; result() waits for it.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.mgmt.appcontainers import ContainerAppsAPIClient\n\nclient = ContainerAppsAPIClient(DefaultAzureCredential(), "00000000-0000-0000-0000-000000000000")\napp = client.container_apps.get("shop", "orders-api")\napp.template.containers[0].image = "shopacr.azurecr.io/orders-api:v2"\n\nupdated = client.container_apps.begin_create_or_update("shop", "orders-api", app).result()\nprint(updated.latest_ready_revision_name)',
        },
      ],
      docs: [{ label: 'Container Apps management library', url: `${REF}/overview/azure/mgmt-appcontainers-readme` }],
      checks: [
        'azure.mgmt.appcontainers.ContainerAppsAPIClient(credential,subscription_id)',
        'azure.mgmt.appcontainers.operations.ContainerAppsOperations.get(resource_group_name,container_app_name)',
        'azure.mgmt.appcontainers.operations.ContainerAppsOperations.begin_create_or_update(resource_group_name,container_app_name,container_app_envelope)',
      ],
    },
    {
      kind: 'functions',
      packages: [pkg('azure-functions')],
      summary: 'Write an HTTP function with the Python v2 programming model.',
      steps: [
        { title: 'Install', body: 'The azure-functions library; Azure Functions Core Tools runs it locally.', code: 'pip install azure-functions', shell: true },
        {
          title: 'Write an HTTP function',
          body: 'In function_app.py, decorators declare the trigger. Function-level auth means callers need a key; for user sign-in, put Entra ID authentication in front instead.',
          code: 'import json\nimport azure.functions as func\n\napp = func.FunctionApp(http_auth_level=func.AuthLevel.FUNCTION)\n\n@app.route(route="hello", methods=["GET"])\ndef hello(req: func.HttpRequest) -> func.HttpResponse:\n    name = req.params.get("name", "world")\n    return func.HttpResponse(json.dumps({"message": f"Hello, {name}"}), mimetype="application/json")',
        },
        { title: 'Run it locally', body: 'Then open http://localhost:7071/api/hello?name=Asha.', code: 'func start', shell: true },
      ],
      docs: [{ label: 'Python developer guide for Azure Functions', url: 'https://learn.microsoft.com/azure/azure-functions/functions-reference-python' }],
      checks: ['azure.functions.FunctionApp(http_auth_level)', 'azure.functions.FunctionApp.route(route,methods)', 'azure.functions.HttpResponse(mimetype)', 'azure.functions.AuthLevel.FUNCTION'],
    },
    {
      kind: 'gke',
      packages: [identity, pkg('azure-mgmt-containerservice')],
      summary: 'List AKS clusters and change a node pool’s size.',
      note: 'This library manages clusters. To work with what runs inside a cluster, use the Kubernetes Python client.',
      steps: [
        { title: 'Install', body: 'The Container Service management library.', code: 'pip install azure-identity azure-mgmt-containerservice', shell: true },
        {
          title: 'List clusters',
          body: 'Each managed cluster reports its Kubernetes version and state.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.mgmt.containerservice import ContainerServiceClient\n\nclient = ContainerServiceClient(DefaultAzureCredential(), "00000000-0000-0000-0000-000000000000")\nfor cluster in client.managed_clusters.list():\n    print(cluster.name, cluster.kubernetes_version, cluster.provisioning_state)',
        },
        {
          title: 'Resize a node pool',
          body: 'Read the pool, change the count and write it back. With the cluster autoscaler on, change its min and max instead.',
          code: 'pool = client.agent_pools.get("shop", "shop-aks", "general")\npool.count = 3\nclient.agent_pools.begin_create_or_update("shop", "shop-aks", "general", pool).result()',
        },
      ],
      docs: [{ label: 'Container Service management library', url: `${REF}/overview/azure/mgmt-containerservice-readme` }],
      checks: [
        'azure.mgmt.containerservice.ContainerServiceClient(credential,subscription_id)',
        'azure.mgmt.containerservice.operations.AgentPoolsOperations.get(resource_group_name,resource_name,agent_pool_name)',
        'azure.mgmt.containerservice.operations.AgentPoolsOperations.begin_create_or_update(resource_group_name,resource_name,agent_pool_name,parameters)',
      ],
    },
    {
      kind: 'gce',
      packages: [identity, pkg('azure-mgmt-compute')],
      summary: 'List virtual machines and deallocate the ones nobody needs overnight.',
      steps: [
        { title: 'Install', body: 'The Compute management library.', code: 'pip install azure-identity azure-mgmt-compute', shell: true },
        {
          title: 'List the VMs in a resource group',
          body: 'Tags help you find the ones that are safe to stop.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.mgmt.compute import ComputeManagementClient\n\ncompute = ComputeManagementClient(DefaultAzureCredential(), "00000000-0000-0000-0000-000000000000")\nfor vm in compute.virtual_machines.list("dev"):\n    print(vm.name, vm.tags)',
        },
        {
          title: 'Deallocate a VM',
          body: 'Deallocate, not just stop: a stopped VM that keeps its hardware is still billed for compute. Disks are billed either way.',
          code: 'compute.virtual_machines.begin_deallocate("dev", "batch-worker-1").result()\nprint("Deallocated")',
        },
      ],
      docs: [{ label: 'Compute management library', url: `${REF}/overview/azure/mgmt-compute-readme` }],
      checks: [
        'azure.mgmt.compute.ComputeManagementClient(credential,subscription_id)',
        'azure.mgmt.compute.operations.VirtualMachinesOperations.list(resource_group_name)',
        'azure.mgmt.compute.operations.VirtualMachinesOperations.begin_deallocate(resource_group_name,vm_name)',
      ],
    },
    {
      kind: 'storage',
      packages: [identity, pkg('azure-storage-blob')],
      summary: 'Upload, download and list blobs, and share one file with a user delegation SAS.',
      steps: [
        { title: 'Install', body: 'The Blob Storage library.', code: 'pip install azure-identity azure-storage-blob', shell: true },
        {
          title: 'Upload and download',
          body: 'Your identity needs Storage Blob Data Contributor on the account or container. overwrite=True replaces an existing blob.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.storage.blob import BlobServiceClient\n\nservice = BlobServiceClient("https://shopdata.blob.core.windows.net", credential=DefaultAzureCredential())\nblob = service.get_blob_client(container="reports", blob="2026/q4/summary.csv")\n\nwith open("summary.csv", "rb") as f:\n    blob.upload_blob(f, overwrite=True)\nprint(blob.download_blob().readall()[:200])',
        },
        {
          title: 'List blobs under a prefix',
          body: 'Folders are only name prefixes. Paging happens as you iterate.',
          code: 'container = service.get_container_client("reports")\nfor item in container.list_blobs(name_starts_with="2026/q4/"):\n    print(item.name, item.size)',
        },
        {
          title: 'Share one file for 15 minutes',
          body: 'A user delegation SAS is signed with an Entra ID key, not the account key, so it can be revoked and audited.',
          code: 'from datetime import datetime, timedelta, timezone\nfrom azure.storage.blob import BlobSasPermissions, generate_blob_sas\n\nstart = datetime.now(timezone.utc)\nexpiry = start + timedelta(minutes=15)\nkey = service.get_user_delegation_key(start, expiry)\nsas = generate_blob_sas(\n    account_name="shopdata",\n    container_name="reports",\n    blob_name="2026/q4/summary.csv",\n    user_delegation_key=key,\n    permission=BlobSasPermissions(read=True),\n    expiry=expiry,\n)\nprint(f"{blob.url}?{sas}")',
        },
      ],
      docs: [{ label: 'Blob Storage library', url: `${REF}/overview/azure/storage-blob-readme` }],
      checks: [
        'azure.storage.blob.BlobServiceClient(account_url,credential)',
        'azure.storage.blob.BlobServiceClient.get_blob_client(container,blob)',
        'azure.storage.blob.BlobClient.upload_blob(data,overwrite)',
        'azure.storage.blob.BlobClient.download_blob',
        'azure.storage.blob.ContainerClient.list_blobs(name_starts_with)',
        'azure.storage.blob.BlobServiceClient.get_user_delegation_key(key_start_time,key_expiry_time)',
        'azure.storage.blob.generate_blob_sas(account_name,container_name,blob_name,user_delegation_key,permission,expiry)',
        'azure.storage.blob.BlobSasPermissions(read)',
      ],
    },
    {
      kind: 'files',
      packages: [identity, pkg('azure-storage-file-share')],
      summary: 'Upload, list and read files in an Azure file share without mounting it.',
      note: 'If the share is mounted, use ordinary file paths instead. This library reaches the same files over HTTPS. It needs Storage File Data Privileged Reader to read or Privileged Contributor to write, and both ignore the access lists on single files.',
      steps: [
        { title: 'Install', body: 'The Azure Files client library.', code: 'pip install azure-identity azure-storage-file-share', shell: true },
        {
          title: 'Open the share with Entra ID',
          body: 'token_intent="backup" is required with an Entra sign-in. It says that you know file access lists are skipped.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.storage.fileshare import ShareClient\n\nshare = ShareClient(\n    account_url="https://shopfiles.file.core.windows.net",\n    share_name="shared",\n    credential=DefaultAzureCredential(),\n    token_intent="backup",\n)',
        },
        {
          title: 'Upload a file and list the folder',
          body: 'The folder must exist before you upload into it.',
          code: 'folder = share.get_directory_client("reports")\nif not folder.exists():\n    folder.create_directory()\n\nwith open("today.csv", "rb") as data:\n    folder.upload_file("today.csv", data)\n\nfor item in folder.list_directories_and_files():\n    print(item["name"])',
        },
        {
          title: 'Read it back',
          body: 'readall() loads the whole file into memory. For large files, write it to disk in parts with readinto().',
          code: 'text = share.get_file_client("reports/today.csv").download_file().readall().decode()\nprint(text)',
        },
      ],
      docs: [
        { label: 'Azure Files client library', url: `${REF}/overview/azure/storage-file-share-readme` },
        { label: 'Access Azure file shares with Entra ID over REST', url: 'https://learn.microsoft.com/azure/storage/files/authorize-oauth-rest' },
      ],
      checks: [
        'azure.storage.fileshare.ShareClient(account_url,share_name,credential,token_intent)',
        'azure.storage.fileshare.ShareClient.get_directory_client(directory_path)',
        'azure.storage.fileshare.ShareClient.get_file_client(file_path)',
        'azure.storage.fileshare.ShareDirectoryClient.exists',
        'azure.storage.fileshare.ShareDirectoryClient.create_directory',
        'azure.storage.fileshare.ShareDirectoryClient.upload_file(file_name,data)',
        'azure.storage.fileshare.ShareDirectoryClient.list_directories_and_files',
        'azure.storage.fileshare.ShareFileClient.download_file',
      ],
    },
    {
      kind: 'sql',
      packages: [identity, pkg('azure-mgmt-postgresqlflexibleservers')],
      summary: 'List your PostgreSQL servers and add a database to one.',
      note: 'Microsoft’s library manages servers and databases. Running SQL needs a PostgreSQL driver, which Microsoft does not publish for Python, so this guide stops there.',
      steps: [
        { title: 'Install', body: 'The PostgreSQL management library.', code: 'pip install azure-identity azure-mgmt-postgresqlflexibleservers', shell: true },
        {
          title: 'List the servers',
          body: 'The fully qualified domain name is the host that your app connects to.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.mgmt.postgresqlflexibleservers import PostgreSQLManagementClient\n\nclient = PostgreSQLManagementClient(DefaultAzureCredential(), subscription_id)\nfor server in client.servers.list_by_resource_group("shop-rg"):\n    print(server.name, server.properties.state, server.properties.fully_qualified_domain_name)',
        },
        {
          title: 'Add a database',
          body: 'Methods that start with begin_ return a poller; result() waits until Azure has finished.',
          code: 'from azure.mgmt.postgresqlflexibleservers.models import Database, DatabaseProperties\n\npoller = client.databases.begin_create(\n    "shop-rg",\n    "orders-db",\n    "orders",\n    Database(properties=DatabaseProperties(charset="UTF8", collation="en_US.utf8")),\n)\nprint(poller.result().name)',
        },
      ],
      docs: [
        { label: 'azure-mgmt-postgresqlflexibleservers on PyPI', url: 'https://pypi.org/project/azure-mgmt-postgresqlflexibleservers/' },
      ],
      checks: [
        'azure.mgmt.postgresqlflexibleservers.PostgreSQLManagementClient(credential,subscription_id)',
        'azure.mgmt.postgresqlflexibleservers.operations.ServersOperations.list_by_resource_group(resource_group_name)',
        'azure.mgmt.postgresqlflexibleservers.operations.DatabasesOperations.begin_create(resource_group_name,server_name,database_name,parameters)',
        'azure.mgmt.postgresqlflexibleservers.models.Database',
        'azure.mgmt.postgresqlflexibleservers.models.DatabaseProperties',
      ],
    },
    {
      kind: 'firestore',
      packages: [identity, pkg('azure-cosmos')],
      summary: 'Write, read and query items in a Cosmos DB container within one partition.',
      steps: [
        { title: 'Install', body: 'The Cosmos DB library.', code: 'pip install azure-identity azure-cosmos', shell: true },
        {
          title: 'Write and read an item',
          body: 'Every item has an id and a partition key value. Reading by both is the cheapest operation in Cosmos DB.',
          code: 'from azure.cosmos import CosmosClient\nfrom azure.identity import DefaultAzureCredential\n\nclient = CosmosClient("https://shop-db.documents.azure.com:443/", credential=DefaultAzureCredential())\norders = client.get_database_client("shop").get_container_client("orders")\n\norders.upsert_item({"id": "o-1001", "customerId": "c-42", "status": "open", "total": 129.5})\nitem = orders.read_item(item="o-1001", partition_key="c-42")',
        },
        {
          title: 'Query one partition with parameters',
          body: 'Parameters keep values out of the query text. Querying inside one partition avoids a costly cross-partition fan-out.',
          code: 'results = orders.query_items(\n    query="SELECT c.id, c.total FROM c WHERE c.status = @status",\n    parameters=[{"name": "@status", "value": "open"}],\n    partition_key="c-42",\n)\nfor row in results:\n    print(row)',
        },
      ],
      docs: [{ label: 'Cosmos DB library', url: `${REF}/overview/azure/cosmos-readme` }],
      checks: [
        'azure.cosmos.CosmosClient(url,credential)',
        'azure.cosmos.CosmosClient.get_database_client',
        'azure.cosmos.DatabaseProxy.get_container_client',
        'azure.cosmos.ContainerProxy.upsert_item(body)',
        'azure.cosmos.ContainerProxy.read_item(item,partition_key)',
        'azure.cosmos.ContainerProxy.query_items',
      ],
    },
    {
      kind: 'memorystore',
      packages: [identity, pkg('azure-mgmt-redisenterprise')],
      summary: 'Find an Azure Managed Redis cache’s address and let an app sign in with Microsoft Entra ID.',
      note: 'Microsoft’s library manages caches. Reading and writing keys uses the Redis protocol, which it does not include, so this guide stops at the address and the sign-in.',
      steps: [
        { title: 'Install', body: 'The Azure Managed Redis management library.', code: 'pip install azure-identity azure-mgmt-redisenterprise', shell: true },
        {
          title: 'Read the address and port',
          body: 'A cache is a cluster with one database, named default.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.mgmt.redisenterprise import RedisEnterpriseManagementClient\n\nclient = RedisEnterpriseManagementClient(DefaultAzureCredential(), subscription_id)\ncluster = client.redis_enterprise.get("shop-rg", "shop-cache")\ndatabase = client.databases.get("shop-rg", "shop-cache", "default")\nprint(cluster.properties.host_name, database.properties.port)',
        },
        {
          title: 'Let an app sign in with Entra ID',
          body: 'The app’s managed identity becomes a Redis user, so there is no access key to store. The object ID is the identity’s, not the app registration’s.',
          code: 'from azure.mgmt.redisenterprise.models import (\n    AccessPolicyAssignment,\n    AccessPolicyAssignmentProperties,\n    AccessPolicyAssignmentPropertiesUser,\n)\n\nclient.access_policy_assignment.begin_create_update(\n    "shop-rg",\n    "shop-cache",\n    "default",\n    "ordersapi",\n    AccessPolicyAssignment(properties=AccessPolicyAssignmentProperties(\n        access_policy_name="default",\n        user=AccessPolicyAssignmentPropertiesUser(object_id="11111111-1111-1111-1111-111111111111"),\n    )),\n).result()',
        },
      ],
      docs: [
        { label: 'Azure Managed Redis management library', url: `${REF}/overview/azure/mgmt-redisenterprise-readme` },
        { label: 'Entra ID for Azure Managed Redis', url: 'https://learn.microsoft.com/azure/redis/entra-for-authentication' },
      ],
      checks: [
        'azure.mgmt.redisenterprise.RedisEnterpriseManagementClient(credential,subscription_id)',
        'azure.mgmt.redisenterprise.operations.RedisEnterpriseOperations.get(resource_group_name,cluster_name)',
        'azure.mgmt.redisenterprise.operations.DatabasesOperations.get(resource_group_name,cluster_name,database_name)',
        'azure.mgmt.redisenterprise.operations.AccessPolicyAssignmentOperations.begin_create_update(resource_group_name,cluster_name,database_name,access_policy_assignment_name,parameters)',
        'azure.mgmt.redisenterprise.models.AccessPolicyAssignment',
        'azure.mgmt.redisenterprise.models.AccessPolicyAssignmentProperties',
        'azure.mgmt.redisenterprise.models.AccessPolicyAssignmentPropertiesUser',
      ],
    },
    {
      kind: 'pubsub',
      packages: [identity, pkg('azure-eventgrid')],
      summary: 'Publish a CloudEvent to an Event Grid topic.',
      steps: [
        { title: 'Install', body: 'The Event Grid library.', code: 'pip install azure-identity azure-eventgrid', shell: true },
        {
          title: 'Send an event',
          body: 'CloudEvents is the open event format. Your identity needs the EventGrid Data Sender role on the topic.',
          code: 'from azure.core.messaging import CloudEvent\nfrom azure.eventgrid import EventGridPublisherClient\nfrom azure.identity import DefaultAzureCredential\n\nclient = EventGridPublisherClient(\n    "https://orders.westeurope-1.eventgrid.azure.net/api/events",\n    DefaultAzureCredential(),\n)\nclient.send([\n    CloudEvent(type="shop.order.paid", source="/checkout", data={"order_id": "o-1001"}),\n])',
        },
      ],
      docs: [{ label: 'Event Grid library', url: `${REF}/overview/azure/eventgrid-readme` }],
      checks: ['azure.eventgrid.EventGridPublisherClient(endpoint,credential)', 'azure.eventgrid.EventGridPublisherClient.send(events)', 'azure.core.messaging.CloudEvent(type,source,data)'],
    },
    {
      kind: 'tasks',
      packages: [identity, pkg('azure-servicebus')],
      summary: 'Send work to a Service Bus queue and complete it after processing.',
      steps: [
        { title: 'Install', body: 'The Service Bus library.', code: 'pip install azure-identity azure-servicebus', shell: true },
        {
          title: 'Send a message',
          body: 'Use the namespace’s host name with Entra sign-in instead of a connection string.',
          code: 'import json\nfrom azure.identity import DefaultAzureCredential\nfrom azure.servicebus import ServiceBusClient, ServiceBusMessage\n\nclient = ServiceBusClient("shop-bus.servicebus.windows.net", DefaultAzureCredential())\nwith client.get_queue_sender("emails") as sender:\n    sender.send_messages(ServiceBusMessage(json.dumps({"to": "c-42", "template": "receipt"})))',
        },
        {
          title: 'Receive and complete',
          body: 'Peek-lock holds the message while you work. Complete it after success; if you crash, the lock expires and it comes back.',
          code: 'with client.get_queue_receiver("emails", max_wait_time=5) as receiver:\n    for message in receiver:\n        job = json.loads(str(message))\n        print("Sending", job["template"])\n        receiver.complete_message(message)',
        },
      ],
      docs: [{ label: 'Service Bus library', url: `${REF}/overview/azure/servicebus-readme` }],
      checks: [
        'azure.servicebus.ServiceBusClient(fully_qualified_namespace,credential)',
        'azure.servicebus.ServiceBusClient.get_queue_sender(queue_name)',
        'azure.servicebus.ServiceBusMessage(body)',
        'azure.servicebus.ServiceBusClient.get_queue_receiver(queue_name,max_wait_time)',
        'azure.servicebus.ServiceBusReceiver.complete_message(message)',
      ],
    },
    {
      kind: 'secret',
      packages: [identity, pkg('azure-keyvault-secrets')],
      summary: 'Read a secret at start-up and store a new version.',
      steps: [
        { title: 'Install', body: 'The Key Vault secrets library.', code: 'pip install azure-identity azure-keyvault-secrets', shell: true },
        {
          title: 'Read and set a secret',
          body: 'Give the app’s identity the Key Vault Secrets User role. Setting a value creates a new version; never print or log values.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.keyvault.secrets import SecretClient\n\nvault = SecretClient("https://shop-vault.vault.azure.net", DefaultAzureCredential())\npassword = vault.get_secret("db-password").value\n\nvault.set_secret("db-password", new_password)',
        },
      ],
      docs: [{ label: 'Key Vault secrets library', url: `${REF}/overview/azure/keyvault-secrets-readme` }],
      checks: ['azure.keyvault.secrets.SecretClient(vault_url,credential)', 'azure.keyvault.secrets.SecretClient.get_secret(name)', 'azure.keyvault.secrets.SecretClient.set_secret(name,value)'],
    },
    {
      kind: 'gemini',
      packages: [identity, pkg('azure-ai-projects')],
      summary: 'Call a model deployed in Microsoft Foundry with Entra sign-in.',
      note: 'azure-ai-projects is Microsoft’s own library. It returns a ready, signed-in client and installs what that client needs.',
      steps: [
        { title: 'Install', body: 'The Foundry projects library, version 2, and azure-identity.', code: 'pip install azure-identity "azure-ai-projects>=2.3.0"', shell: true },
        {
          title: 'Create the client from your project',
          body: 'The client fetches and refreshes Entra tokens itself, so no API key is stored. Copy the endpoint from the project’s overview page.',
          code: 'from azure.ai.projects import AIProjectClient\nfrom azure.identity import DefaultAzureCredential\n\nproject = AIProjectClient(\n    endpoint="https://shop-ai.services.ai.azure.com/api/projects/support",\n    credential=DefaultAzureCredential(),\n)\nclient = project.get_openai_client()',
        },
        {
          title: 'Ask the deployment',
          body: 'model is your deployment’s name, not the model family. Deployments have rate limits, so retry with backoff.',
          code: 'response = client.responses.create(\n    model="chat-deployment",\n    instructions="You explain finance terms simply.",\n    input="What is a three-way match?",\n)\nprint(response.output_text)',
        },
      ],
      docs: [
        { label: 'Microsoft Foundry SDK overview', url: 'https://learn.microsoft.com/azure/foundry/how-to/develop/sdk-overview' },
        { label: 'Foundry projects library', url: `${REF}/overview/azure/ai-projects-readme` },
      ],
      checks: [
        'azure.ai.projects.AIProjectClient(endpoint,credential)',
        'azure.ai.projects.AIProjectClient.get_openai_client',
        'openai.resources.responses.Responses.create(model,instructions,input)',
      ],
    },
    {
      kind: 'embeddings',
      packages: [identity, pkg('azure-ai-projects')],
      summary: 'Embed documents and questions with an Azure OpenAI embedding deployment.',
      note: 'azure-ai-projects is Microsoft’s own library. It returns a ready, signed-in client and installs what that client needs.',
      steps: [
        { title: 'Install', body: 'The Foundry projects library, version 2, and azure-identity.', code: 'pip install azure-identity "azure-ai-projects>=2.3.0"', shell: true },
        {
          title: 'Embed text',
          body: 'The project endpoint does not take embedding requests, so base_url points the client at the resource itself. Embed documents and questions with the same deployment.',
          code: 'from azure.ai.projects import AIProjectClient\nfrom azure.identity import DefaultAzureCredential\n\nproject = AIProjectClient(\n    endpoint="https://shop-ai.services.ai.azure.com/api/projects/support",\n    credential=DefaultAzureCredential(),\n)\nclient = project.get_openai_client(base_url="https://shop-ai.openai.azure.com/openai/v1/")\n\nresponse = client.embeddings.create(\n    model="embedding-deployment",\n    input=["Refunds take 5 days.", "Invoices are due in 30 days."],\n)\nvectors = [item.embedding for item in response.data]\nprint(len(vectors), len(vectors[0]))',
        },
      ],
      docs: [
        { label: 'Microsoft Foundry SDK overview', url: 'https://learn.microsoft.com/azure/foundry/how-to/develop/sdk-overview' },
        { label: 'Foundry projects library', url: `${REF}/overview/azure/ai-projects-readme` },
      ],
      checks: [
        'azure.ai.projects.AIProjectClient(endpoint,credential)',
        'azure.ai.projects.AIProjectClient.get_openai_client(base_url)',
        'openai.resources.embeddings.Embeddings.create(model,input)',
      ],
    },
    {
      kind: 'vectorsearch',
      packages: [identity, pkg('azure-search-documents')],
      summary: 'Upload documents with vectors to Azure AI Search and run a vector query.',
      steps: [
        { title: 'Install', body: 'The Azure AI Search library.', code: 'pip install azure-identity azure-search-documents', shell: true },
        {
          title: 'Upload documents',
          body: 'The index needs a vector field sized to your embedding. Keep the source ID as a field so answers can cite it.',
          code: 'from azure.identity import DefaultAzureCredential\nfrom azure.search.documents import SearchClient\n\nsearch = SearchClient("https://shop-search.search.windows.net", "docs", DefaultAzureCredential())\nsearch.upload_documents(documents=[\n    {"id": "doc-1-p3", "text": passage, "embedding": vector},\n])',
        },
        {
          title: 'Run a vector query',
          body: 'Pass search_text too for a hybrid query: keyword and vector results merged.',
          code: 'from azure.search.documents.models import VectorizedQuery\n\nresults = search.search(\n    search_text=None,\n    vector_queries=[VectorizedQuery(vector=question_vector, k_nearest_neighbors=5, fields="embedding")],\n    select=["id", "text"],\n)\nfor hit in results:\n    print(hit["@search.score"], hit["id"])',
        },
      ],
      docs: [{ label: 'Azure AI Search library', url: `${REF}/overview/azure/search-documents-readme` }],
      checks: [
        'azure.search.documents.SearchClient(endpoint,index_name,credential)',
        'azure.search.documents.SearchClient.upload_documents(documents)',
        'azure.search.documents.SearchClient.search(search_text,vector_queries,select)',
        'azure.search.documents.models.VectorizedQuery',
      ],
    },
    {
      kind: 'agent',
      packages: [identity, pkg('azure-ai-projects')],
      summary: 'Create a prompt agent in a Foundry project and ask it a question.',
      note: 'azure-ai-projects changes often between versions. Check the linked guide for the version you install.',
      steps: [
        { title: 'Install', body: 'Version 2 of the Foundry projects library; 1.x code does not work with it.', code: 'pip install azure-identity "azure-ai-projects>=2.3.0"', shell: true },
        {
          title: 'Create an agent version',
          body: 'An agent is instructions plus a model deployment, saved in the project as a version.',
          code: 'from azure.ai.projects import AIProjectClient\nfrom azure.ai.projects.models import PromptAgentDefinition\nfrom azure.identity import DefaultAzureCredential\n\nproject = AIProjectClient(\n    endpoint="https://shop-ai.services.ai.azure.com/api/projects/support",\n    credential=DefaultAzureCredential(),\n)\nagent = project.agents.create_version(\n    agent_name="support",\n    definition=PromptAgentDefinition(model="chat-deployment", instructions="Answer questions about orders politely."),\n)',
        },
        {
          title: 'Ask the agent',
          body: 'The project gives you an OpenAI client bound to the agent. A conversation keeps the context across questions.',
          code: 'openai_client = project.get_openai_client(agent_name="support")\nconversation = openai_client.conversations.create()\n\nresponse = openai_client.responses.create(\n    conversation=conversation.id,\n    input="Where is order o-1001?",\n)\nprint(response.output_text)',
        },
      ],
      docs: [{ label: 'Quickstart: create a prompt agent', url: 'https://learn.microsoft.com/azure/foundry/agents/quickstarts/prompt-agent' }],
      checks: [
        'azure.ai.projects.AIProjectClient(endpoint,credential)',
        'azure.ai.projects.operations.AgentsOperations.create_version(agent_name,definition)',
        'azure.ai.projects.models.PromptAgentDefinition',
        'azure.ai.projects.AIProjectClient.get_openai_client',
        'azure.ai.projects.AIProjectClient.get_openai_client(agent_name)',
        'openai.resources.conversations.Conversations.create',
        'openai.resources.responses.Responses.create(conversation,input)',
      ],
    },
    {
      kind: 'docai',
      packages: [identity, pkg('azure-ai-documentintelligence')],
      summary: 'Read an invoice’s fields with the prebuilt invoice model.',
      steps: [
        { title: 'Install', body: 'The Document Intelligence library.', code: 'pip install azure-identity azure-ai-documentintelligence', shell: true },
        {
          title: 'Analyse an invoice',
          body: 'prebuilt-invoice knows vendors, totals, due dates and line items. Analysis runs in the background; result() waits.',
          code: 'from azure.ai.documentintelligence import DocumentIntelligenceClient\nfrom azure.identity import DefaultAzureCredential\n\nclient = DocumentIntelligenceClient("https://shop-docs.cognitiveservices.azure.com", DefaultAzureCredential())\nwith open("invoice.pdf", "rb") as f:\n    result = client.begin_analyze_document("prebuilt-invoice", body=f).result()',
        },
        {
          title: 'Read the fields',
          body: 'Each field has the text found and a confidence. Send low-confidence fields to a person.',
          code: 'for invoice in result.documents:\n    for name, field in invoice.fields.items():\n        flag = "" if (field.confidence or 0) >= 0.8 else "  <- check"\n        print(name, field.content, flag)',
        },
      ],
      docs: [{ label: 'Document Intelligence library', url: `${REF}/overview/azure/ai-documentintelligence-readme` }],
      checks: [
        'azure.ai.documentintelligence.DocumentIntelligenceClient(endpoint,credential)',
        'azure.ai.documentintelligence.DocumentIntelligenceClient.begin_analyze_document(model_id,body)',
      ],
    },
  ],
}
