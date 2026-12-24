import type { DocLink } from '../explorer/types'

/**
 * Cross-platform integration: the systems, the integration styles and the
 * vendor-documented ways to connect each pair. Every approach links to the
 * page it comes from. Where no vendor documents a direct route, the page
 * says so and the suggestion is marked as pyclan's own.
 */

export type SystemId = 'gcp' | 'aws' | 'azure' | 'sap' | 'infor'

export const SYSTEMS: { id: SystemId; name: string; kind: string }[] = [
  { id: 'gcp', name: 'Google Cloud', kind: 'Cloud platform' },
  { id: 'aws', name: 'AWS', kind: 'Cloud platform' },
  { id: 'azure', name: 'Azure', kind: 'Cloud platform' },
  { id: 'sap', name: 'SAP S/4HANA or ECC', kind: 'ERP system' },
  { id: 'infor', name: 'Infor LN', kind: 'ERP system' },
]

export type StyleId = 'api' | 'events' | 'cdc' | 'batch' | 'ipaas' | 'identity' | 'query'

export interface Style {
  id: StyleId
  name: string
  oneLine: string
  how: string
  freshness: string
  coupling: string
  failure: string
  useWhen: string[]
  avoidWhen: string[]
  costDrivers: string[]
}

export const STYLES: Style[] = [
  {
    id: 'api',
    name: 'Synchronous API calls',
    oneLine: 'One system calls another and waits for the answer.',
    how: 'The caller sends a request (usually REST over HTTPS, or OData for SAP) and blocks until the other system replies. Simple to understand and to test.',
    freshness: 'Immediate: the data is as current as the moment of the call.',
    coupling: 'Tight. If the other system is slow or down, the caller is slow or fails too.',
    failure: 'A failed call is lost unless the caller retries. Retrying a call that changes data can create duplicates unless the receiver is idempotent (doing the same thing twice has the same effect as once).',
    useWhen: ['A user is waiting for the answer, such as checking stock or credit before confirming an order', 'Small numbers of calls that must see current data'],
    avoidWhen: ['Moving large volumes of records', 'The other system has maintenance windows or strict rate limits'],
    costDrivers: ['Number of calls and data sent through the API gateway', 'Compute time while the caller waits', 'Engineering time for retries and timeouts'],
  },
  {
    id: 'events',
    name: 'Events and messaging',
    oneLine: 'A system publishes that something happened; others react when they can.',
    how: 'The sender publishes a message (an event such as “order created”) to a topic or queue. Subscribers receive it and process it in their own time. The broker keeps the message until it is acknowledged.',
    freshness: 'Seconds, usually. Slower when subscribers fall behind.',
    coupling: 'Loose. Sender and receivers do not need to be up at the same time.',
    failure: 'Messages wait in the broker while a receiver is down and are delivered afterwards. Most brokers deliver at least once, so receivers must be idempotent. Messages that keep failing go to a dead-letter topic or queue for a person to inspect.',
    useWhen: ['Several systems need to react to the same business event', 'Spiky traffic that a receiver cannot absorb directly'],
    avoidWhen: ['The sender needs an immediate answer', 'Strict ordering across everything matters and the broker cannot guarantee it'],
    costDrivers: ['Data published and delivered (for example per TiB on Pub/Sub)', 'Message retention and storage', 'Running the consumers'],
  },
  {
    id: 'cdc',
    name: 'Change data capture and replication',
    oneLine: 'Copy every insert, update and delete from a source system’s tables as they happen.',
    how: 'A replication tool reads changes from the source (for SAP, often through SAP LT Replication Server) and applies them to a target such as a data warehouse. The first run loads everything; later runs send only changes.',
    freshness: 'Near real time to minutes, depending on the tool and schedule.',
    coupling: 'Loose for the business process, but tied to the source’s table structure.',
    failure: 'If the target is down, changes wait at the source (in a delta queue or replication log) and are sent when it comes back, as long as the source keeps them long enough.',
    useWhen: ['Analytics and reporting on ERP data in a cloud warehouse', 'Keeping a read copy of ERP data close to new applications'],
    avoidWhen: ['Triggering business actions, which belong to events with business meaning', 'Writing back into the ERP, which should go through its APIs'],
    costDrivers: ['Replication software and licences (for SAP, SAP LT Replication Server)', 'Warehouse storage and streaming ingestion', 'Network between the ERP and the cloud'],
  },
  {
    id: 'batch',
    name: 'Scheduled batch and files',
    oneLine: 'Collect records and move them together on a schedule.',
    how: 'A job extracts records on a schedule, writes them as files (CSV, JSON, Parquet) or a bulk load, and the target imports them.',
    freshness: 'Hours to a day: as fresh as the last run.',
    coupling: 'Loose, and simple to operate.',
    failure: 'A failed run is retried or re-run; the data is late, not lost, if the job can restart from where it stopped.',
    useWhen: ['Large volumes where an hour or a day of delay is fine', 'Systems that only offer exports'],
    avoidWhen: ['Users or processes need current data'],
    costDrivers: ['Compute for the job while it runs', 'Storage of the files', 'Data transfer between clouds (egress)'],
  },
  {
    id: 'ipaas',
    name: 'Integration platform (iPaaS) or middleware',
    oneLine: 'A dedicated platform routes, transforms and monitors messages between many systems.',
    how: 'Instead of every system calling every other one, each connects once to the integration platform, which maps formats, routes messages and retries failures. Examples are SAP Integration Suite and Infor ION.',
    freshness: 'Depends on the flows you build: real time or scheduled.',
    coupling: 'Loose between systems; tight to the platform.',
    failure: 'The platform monitors flows and can retry or park failed messages centrally.',
    useWhen: ['Many systems and partners, with prebuilt content for your ERP', 'Central monitoring and governance are required'],
    avoidWhen: ['One simple connection, where the platform’s cost and skills outweigh the benefit'],
    costDrivers: ['Platform subscription or licence', 'Message volume tiers', 'Specialist skills to build and run flows'],
  },
  {
    id: 'identity',
    name: 'Identity federation',
    oneLine: 'Let a user or workload from one platform use another without separate passwords or keys.',
    how: 'One platform trusts the other’s identity provider (through OIDC or SAML). A workload or user signs in at home and gets short-lived credentials on the other side.',
    freshness: 'Not about data: it decides who may call what.',
    coupling: 'Trust between identity providers.',
    failure: 'If the identity provider is down, sign-ins fail; existing short-lived credentials expire on schedule.',
    useWhen: ['Workloads on one cloud call another cloud’s APIs', 'Staff sign in to several clouds with one company account'],
    avoidWhen: ['Never: long-lived keys copied between platforms are the risky alternative'],
    costDrivers: ['Usually no direct charge for federation itself', 'Engineering time to set up trust and permissions'],
  },
  {
    id: 'query',
    name: 'Query data where it lives',
    oneLine: 'Run analytics on another cloud’s storage without copying it first.',
    how: 'The query engine runs next to the data in the other cloud and returns only results.',
    freshness: 'As fresh as the stored data.',
    coupling: 'Loose; depends on the query service supporting that cloud and region.',
    failure: 'A query fails if the remote side is unavailable; nothing is copied, so nothing gets out of date.',
    useWhen: ['Data must stay in its cloud or region, for rules or cost reasons', 'Occasional analysis across clouds'],
    avoidWhen: ['Heavy, frequent joins that would be cheaper on one copy'],
    costDrivers: ['Query compute', 'Results moved between clouds'],
  },
]

export interface Approach {
  id: string
  name: string
  /** Unordered pair this approach connects; 'any' pairs with every other system. */
  between: [SystemId, SystemId | 'any']
  style: StyleId
  /** Data direction, in words. */
  direction: string
  what: string
  points: string[]
  cost: string
  source: DocLink
  /** A restriction to know before choosing it, with the page that states it. */
  caution?: { text: string; doc: DocLink }
  /** Set when no vendor documents this route and it is pyclan’s suggestion. */
  suggestion?: boolean
}

const G = 'https://docs.cloud.google.com'

export const APPROACHES: Approach[] = [
  {
    id: 'bq-connector-sap',
    name: 'BigQuery Connector for SAP',
    between: ['sap', 'gcp'],
    style: 'cdc',
    direction: 'SAP to BigQuery or Cloud Storage',
    what: 'Near real-time replication of SAP data into BigQuery or Cloud Storage. It installs as a Business Add-In inside SAP LT Replication Server and supports the sources that SAP LT Replication Server supports.',
    points: [
      'Three paths: change data capture through Pub/Sub that applies updates and deletes to BigQuery tables; streaming that appends every change as a new row and keeps history; or JSON files to Cloud Storage that you load yourself.',
      'Follows ELT: little transformation on the way, then model the data in BigQuery.',
      'SAP LT Replication Server can run on Google Cloud, on premises or on another cloud; off Google Cloud it connects through Cloud Interconnect or Cloud VPN.',
    ],
    cost: 'Google’s overview does not state a price for the connector. You pay for the Google Cloud services it writes to (BigQuery, Pub/Sub, Cloud Storage) and need SAP LT Replication Server, which is licensed by SAP.',
    source: { label: 'Google Cloud: Overview of the BigQuery Connector for SAP', url: `${G}/sap/docs/bq-connector/latest/overview` },
  },
  {
    id: 'abap-sdk-gcp',
    name: 'ABAP SDK for Google Cloud',
    between: ['sap', 'gcp'],
    style: 'api',
    direction: 'SAP calls Google Cloud',
    what: 'Client libraries that let ABAP programs in SAP call Google Cloud APIs directly, with a code wizard for boilerplate.',
    points: [
      'Two editions: on-premises or any cloud (SAP S/4HANA, SAP ECC, S/4HANA Cloud Private Edition, more than 290 Google Cloud APIs) and SAP BTP (S/4HANA Cloud Public and Private Edition, more than 70 APIs).',
      'Typical uses: publish business events to Pub/Sub, call AI agents and models, run Document AI on attachments, store documents in Cloud Storage, read secrets from Secret Manager.',
    ],
    cost: 'Google’s overview does not state a price for the SDK. You pay for the Google Cloud services your ABAP code calls.',
    source: { label: 'Google Cloud: ABAP SDK for Google Cloud overview', url: `${G}/sap/docs/abap-sdk/overview` },
  },
  {
    id: 'aws-sdk-abap',
    name: 'AWS SDK for SAP ABAP',
    between: ['sap', 'aws'],
    style: 'api',
    direction: 'SAP calls AWS',
    what: 'An interface to AWS services in the ABAP language, so BAdIs, reports, transactions and OData services in SAP can use services such as Amazon S3, DynamoDB and Translate.',
    points: ['Works from SAP NetWeaver 7.4 upwards, with a separate SAP BTP edition.', 'Converts AWS true/false values to ABAP’s own, so developers do not handle JSON or XML themselves.'],
    cost: 'AWS says the SDK is available at no additional cost; you pay for the AWS resources you use through it.',
    source: { label: 'AWS: What is AWS SDK for SAP ABAP?', url: 'https://docs.aws.amazon.com/sdk-for-sapabap/latest/developer-guide/home.html' },
  },
  {
    id: 'appflow-sap',
    name: 'Amazon AppFlow SAP OData connector',
    between: ['sap', 'aws'],
    style: 'cdc',
    direction: 'SAP to Amazon S3 or Redshift, and back to SAP OData services',
    what: 'Reads records from SAP S/4HANA and on-premises SAP systems through OData APIs, including ODP providers such as CDS views and SAP LT Replication Server, and can create or update records through OData.',
    points: [
      'Incremental transfers for ODP data subscribe to the operational delta queue and move only changed records after a first full load.',
      'Keep one scheduled flow per ODP object: a new subscription removes earlier ones.',
      'Private connections use AWS PrivateLink to an SAP system in a VPC.',
      'Scheduled flows run at most once a minute.',
    ],
    cost: 'Priced by AppFlow per flow run and data processed; this page did not check the current figures. See AWS’s AppFlow pricing page.',
    source: { label: 'AWS: SAP OData connector for Amazon AppFlow', url: 'https://docs.aws.amazon.com/appflow/latest/userguide/sapodata.html' },
  },
  {
    id: 'adf-sap-cdc',
    name: 'Azure Data Factory SAP CDC connector',
    between: ['sap', 'azure'],
    style: 'cdc',
    direction: 'SAP to Azure',
    what: 'Change data capture from any SAP release that supports Operational Data Provisioning (ODP): SAP ECC, BW, S/4HANA, BW/4HANA and SAP LT Replication Server. It is a source in mapping data flows in Azure Data Factory or Azure Synapse.',
    points: ['Other Data Factory SAP connectors (SAP Table, SAP ECC, SAP HANA, BW Open Hub, BW via MDX, Cloud for Customer) copy data in batches.', 'Of these, only SAP CDC is described as change data capture.'],
    cost: 'Priced by Data Factory pipeline and data flow run time; this page did not check the current figures. See the Azure Data Factory pricing page.',
    caution: {
      text: 'This connector reads ODP over RFC. Microsoft says the security patch in SAP Note 3255746 blocks such calls from outside tools, including this connector. Check the note first, and see Microsoft’s list of alternatives.',
      doc: { label: 'Microsoft Learn: SAP CDC architecture', url: 'https://learn.microsoft.com/en-us/azure/data-factory/sap-change-data-capture-introduction-architecture' },
    },
    source: { label: 'Microsoft Learn: SAP connectors overview', url: 'https://learn.microsoft.com/en-us/azure/data-factory/industry-sap-connectors' },
  },
  {
    id: 'sap-integration-suite',
    name: 'SAP Integration Suite',
    between: ['sap', 'any'],
    style: 'ipaas',
    direction: 'Both ways, between SAP and other systems',
    what: 'SAP’s integration platform on SAP BTP: Cloud Integration connects cloud and on-premise applications, API Management secures and monitors APIs, and Event Mesh carries real-time events between SAP and non-SAP applications.',
    points: ['SAP provides a large library of prebuilt integration flows (iFlows), APIs and connectors for SAP and third-party systems.', 'A common choice when SAP must exchange business documents with many partners, not only one cloud.'],
    cost: 'A subscription on SAP BTP; this page did not check its prices.',
    source: { label: 'SAP Learning: Understanding SAP Integration Suite', url: 'https://learning.sap.com/courses/sap-integration-suite-overview/understanding-the-sap-integration-suite_fa81c9f9-2663-46d4-988a-51c78156eed7' },
  },
  {
    id: 'infor-ion',
    name: 'Infor ION',
    between: ['infor', 'any'],
    style: 'ipaas',
    direction: 'Both ways, between Infor LN and other systems',
    what: 'Infor’s integration platform. It routes Business Object Documents (BODs) between systems: a system of record publishes, and subscriber applications receive. ION Desk defines connection points and document flows.',
    points: ['BODs give each business object, such as a sales order or an item, one agreed message format.', 'Connect other systems to ION through connection points rather than to LN directly.'],
    cost: 'Part of Infor OS for Infor’s cloud customers; this page did not check licence terms.',
    source: { label: 'Infor: Infor ION overview', url: 'https://docs.infor.com/crm/ce/en-us/crmolh/crmceolh/sxn1553851398560.html' },
  },
  {
    id: 'infor-ion-api',
    name: 'Infor ION API gateway',
    between: ['infor', 'any'],
    style: 'api',
    direction: 'Other systems call Infor',
    what: 'A gateway between API consumers (web and mobile apps, other systems) and API providers (Infor and third-party services). It sits as a reverse proxy and gives one common way to authenticate and authorize clients.',
    points: ['It also handles routing, traffic control, auditing and monitoring.', 'Call Infor LN APIs through the gateway, not by reaching into LN’s database.'],
    cost: 'Part of Infor OS; this page did not check licence terms.',
    source: { label: 'Infor OS: Overview of API Gateway', url: 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/apigatewayag_cloud/ufb1489186824252.html' },
  },
  {
    id: 'wif',
    name: 'Workload Identity Federation',
    between: ['gcp', 'aws'],
    style: 'identity',
    direction: 'AWS workloads call Google Cloud',
    what: 'Lets workloads on AWS, Azure, on premises or in CI pipelines use Google Cloud resources with their own identity, through a workload identity pool, without service account keys.',
    points: ['Supports AWS, Azure, Active Directory, GitHub and GitLab, and any OIDC or SAML 2.0 identity provider.', 'Removes the risk and upkeep of service account keys, which Google calls powerful credentials.'],
    cost: 'No charge is described for federation itself on the overview page.',
    source: { label: 'Google Cloud: Workload Identity Federation', url: `${G}/iam/docs/workload-identity-federation` },
  },
  {
    id: 'wif-azure',
    name: 'Workload Identity Federation',
    between: ['gcp', 'azure'],
    style: 'identity',
    direction: 'Azure workloads call Google Cloud',
    what: 'The same Google Cloud feature, trusting Azure as the identity provider, so Azure workloads use Google Cloud without keys.',
    points: ['Use a workload identity pool and provider for Azure, and grant roles to the federated identity.'],
    cost: 'No charge is described for federation itself on the overview page.',
    source: { label: 'Google Cloud: Workload Identity Federation', url: `${G}/iam/docs/workload-identity-federation` },
  },
  {
    id: 'sts',
    name: 'Storage Transfer Service',
    between: ['gcp', 'aws'],
    style: 'batch',
    direction: 'Amazon S3 to Cloud Storage',
    what: 'Moves data between object and file storage systems, including from Amazon S3 into Cloud Storage, and automates recurring transfers.',
    points: ['Schedule recurring transfers instead of writing your own copy scripts.'],
    cost: 'Check Storage Transfer Service pricing, and the source cloud’s data transfer (egress) charges, which usually dominate.',
    source: { label: 'Google Cloud: Storage Transfer Service overview', url: `${G}/storage-transfer/docs/overview` },
  },
  {
    id: 'sts-azure',
    name: 'Storage Transfer Service',
    between: ['gcp', 'azure'],
    style: 'batch',
    direction: 'Azure Blob Storage to Cloud Storage',
    what: 'The same service, with Azure Blob Storage as the source.',
    points: ['Schedule recurring transfers instead of writing your own copy scripts.'],
    cost: 'Check Storage Transfer Service pricing and Azure’s data transfer (egress) charges.',
    source: { label: 'Google Cloud: Storage Transfer Service overview', url: `${G}/storage-transfer/docs/overview` },
  },
  {
    id: 'omni',
    name: 'BigQuery Omni',
    between: ['gcp', 'aws'],
    style: 'query',
    direction: 'Query Amazon S3 from BigQuery',
    what: 'Runs BigQuery analytics on data in Amazon S3 through BigLake tables. The data is not copied into Google Cloud: processing happens in the AWS region where it sits.',
    points: ['Only some AWS regions are supported; check the list before planning.'],
    cost: 'BigQuery Omni has its own pricing; this page did not check it.',
    source: { label: 'Google Cloud: Introduction to BigQuery Omni', url: `${G}/bigquery/docs/omni-introduction` },
  },
  {
    id: 'omni-azure',
    name: 'BigQuery Omni',
    between: ['gcp', 'azure'],
    style: 'query',
    direction: 'Query Azure Blob Storage from BigQuery',
    what: 'The same, for data in Azure Blob Storage, processed in the Azure region where it sits.',
    points: ['Only some Azure regions are supported; check the list before planning.'],
    cost: 'BigQuery Omni has its own pricing; this page did not check it.',
    source: { label: 'Google Cloud: Introduction to BigQuery Omni', url: `${G}/bigquery/docs/omni-introduction` },
  },
  {
    id: 'pubsub-import-kinesis',
    name: 'Pub/Sub import topics from Amazon Kinesis or MSK',
    between: ['gcp', 'aws'],
    style: 'events',
    direction: 'AWS streams into Pub/Sub',
    what: 'A Pub/Sub import topic reads from an AWS stream so Google Cloud subscribers receive the events.',
    points: ['Useful when events start on AWS but processing or analytics run on Google Cloud.'],
    cost: 'Google’s Pub/Sub pricing page (read 2026-10-27) lists import topics at $50 per TiB from Kinesis Data Streams and $80 per TiB from AWS MSK, with no free 10 GiB.',
    source: { label: 'Google Cloud: Pub/Sub pricing', url: 'https://cloud.google.com/pubsub/pricing' },
  },
  {
    id: 'pubsub-import-eventhubs',
    name: 'Pub/Sub import topics from Azure Event Hubs',
    between: ['gcp', 'azure'],
    style: 'events',
    direction: 'Azure Event Hubs into Pub/Sub',
    what: 'A Pub/Sub import topic reads from Azure Event Hubs so Google Cloud subscribers receive the events.',
    points: ['Useful when events start on Azure but processing or analytics run on Google Cloud.'],
    cost: 'Google’s Pub/Sub pricing page (read 2026-10-27) lists import topics from Azure Event Hubs at $80 per TiB, with no free 10 GiB.',
    source: { label: 'Google Cloud: Pub/Sub pricing', url: 'https://cloud.google.com/pubsub/pricing' },
  },
  {
    id: 'entra-aws',
    name: 'Microsoft Entra ID with AWS IAM Identity Center',
    between: ['azure', 'aws'],
    style: 'identity',
    direction: 'Staff sign in to AWS with their Microsoft Entra account',
    what: 'Entra ID and IAM Identity Center trust each other through SAML 2.0 for sign-in, and SCIM 2.0 keeps users and groups in step automatically.',
    points: ['Without SCIM, users must also be created in IAM Identity Center, because SAML cannot create them.', 'Grant AWS access to Entra groups, so leavers lose access when they leave the group.'],
    cost: 'No charge for IAM Identity Center is described on this page; Entra ID licensing depends on your plan.',
    source: { label: 'AWS: SAML and SCIM with Microsoft Entra ID and IAM Identity Center', url: 'https://docs.aws.amazon.com/singlesignon/latest/userguide/idp-microsoft-entra.html' },
  },
  {
    id: 'datasphere-bq',
    name: 'SAP Datasphere replication flows to BigQuery',
    between: ['sap', 'gcp'],
    style: 'cdc',
    direction: 'SAP S/4HANA to BigQuery, through SAP Datasphere',
    what: 'Google’s guide replicates S/4HANA data to BigQuery with a Datasphere replication flow. The sources are CDS views that are enabled for extraction.',
    points: [
      'Steps: connect Datasphere to S/4HANA, connect it to your Google Cloud project, then create and run the flow and check the data in BigQuery.',
      'Needs the Premium Outbound Integration blocks in the Datasphere tenant, plus the SAP Notes the guide lists.',
      'On Google Cloud: billing and the BigQuery API on, and a service account with BigQuery Data Owner and Job User roles.',
    ],
    cost: 'The guide gives no price. Premium Outbound Integration is licensed by SAP; BigQuery storage and queries are billed by Google.',
    source: { label: 'Google Cloud: Replicate SAP S/4HANA CDS views to BigQuery with SAP Datasphere', url: `${G}/sap/docs/sap-datasphere-cds-replication-bigquery` },
  },
  {
    id: 'logic-apps-sap',
    name: 'Azure Logic Apps SAP connector',
    between: ['sap', 'azure'],
    style: 'api',
    direction: 'Both ways: workflows call SAP, and SAP sends events to workflows',
    what: 'Logic Apps workflows can call BAPIs and RFCs, send IDocs and start when SAP sends an IDoc or RFC call. It works with S/4HANA and with classic NetWeaver systems such as ECC.',
    points: [
      'Consumption workflows use the managed connector through an on-premises data gateway; Standard workflows can use the built-in connector over a virtual network without a gateway.',
      'Needs the SAP .NET Connector (NCo) library uploaded to the app or the gateway host.',
      'The SAP user needs the RFC authorizations Microsoft lists.',
    ],
    cost: 'Logic Apps is billed per action run (Consumption) or per hosting plan (Standard). The page does not price the connector separately.',
    source: { label: 'Microsoft Learn: Access SAP from workflows in Azure Logic Apps', url: 'https://learn.microsoft.com/en-us/azure/logic-apps/connectors/sap' },
  },
  {
    id: 'datasync-azure',
    name: 'AWS DataSync from Azure Blob Storage',
    between: ['aws', 'azure'],
    style: 'batch',
    direction: 'Azure Blob Storage to Amazon S3, EFS or FSx, or the reverse',
    what: 'DataSync copies block, page and append blobs between Azure Blob Storage and AWS storage on a schedule or on demand.',
    points: [
      'Most transfers need a DataSync agent, run as a VM in Azure or an EC2 instance; Enhanced mode between Blob and S3 needs no agent.',
      'Authenticates with a SAS token with Read and List, or in Enhanced mode with Microsoft Entra workload identity federation, so no long-lived secret is stored.',
    ],
    cost: 'DataSync charges per GB copied; Azure also charges for data leaving Azure. See each provider’s pricing page.',
    source: { label: 'AWS DataSync: Configuring transfers with Azure Blob Storage', url: 'https://docs.aws.amazon.com/datasync/latest/userguide/creating-azure-blob-location.html' },
  },
  {
    id: 'adf-s3',
    name: 'Azure Data Factory Amazon S3 connector',
    between: ['aws', 'azure'],
    style: 'batch',
    direction: 'Amazon S3 into Azure (Copy activity); also S3 as a sink in mapping data flows',
    what: 'Data Factory pipelines read files from S3 with the Copy activity and can write to S3 from mapping data flows.',
    points: [
      'Supports Copy (S3 as source only), mapping data flows (source or sink), Lookup, GetMetadata and Delete.',
      'Authenticates with an IAM access key or temporary security credentials; keep secrets in Azure Key Vault.',
    ],
    cost: 'Data Factory bills per activity run and data movement hour; AWS bills S3 requests and data leaving AWS.',
    source: { label: 'Microsoft Learn: Copy and transform data in Amazon S3', url: 'https://learn.microsoft.com/en-us/azure/data-factory/connector-amazon-simple-storage-service' },
  },
  {
    id: 'onelake-s3',
    name: 'OneLake shortcut to Amazon S3',
    between: ['aws', 'azure'],
    style: 'query',
    direction: 'Microsoft Fabric reads S3 data in place',
    what: 'A shortcut gives Fabric read-only access to an S3 bucket in any file format, without copying the data.',
    points: [
      'Authenticates with an IAM user’s access key that has GetObject, GetBucketLocation and ListBucket on the bucket.',
      'File caching can cut repeat egress from AWS.',
    ],
    cost: 'Fabric capacity on the Azure side; S3 requests and data leaving AWS on the AWS side, reduced by caching.',
    source: { label: 'Microsoft Learn: Create an Amazon S3 shortcut', url: 'https://learn.microsoft.com/en-us/fabric/onelake/create-s3-shortcut' },
  },
  {
    id: 'infor-gcp-api',
    name: 'ION API calls from Google Cloud',
    between: ['infor', 'gcp'],
    style: 'api',
    direction: 'Google Cloud code reads or writes Infor LN data',
    what: 'This page found no Infor page that documents a ready-made Google Cloud connector for LN. The usual route is to call LN’s REST APIs through the ION API Gateway from Cloud Run functions, with an OAuth 2.0 client registered in Infor OS.',
    points: [
      'Register a backend service client in ION API, keep its credentials in the cloud’s secret store, and request only the scopes the job needs.',
      'For bulk data, schedule extracts from the Infor Data Lake to Cloud Storage or BigQuery rather than calling APIs row by row.',
      'Respect the gateway’s throttling; retry with backoff.',
    ],
    cost: 'Infor OS is part of the Infor subscription; on Google Cloud you pay for the functions and storage you run.',
    source: { label: 'Infor OS: API Gateway guide', url: 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/apigatewayag_cloud/ukw1489188859837.html' },
    suggestion: true,
  },
  {
    id: 'infor-aws-api',
    name: 'ION API calls from AWS',
    between: ['infor', 'aws'],
    style: 'api',
    direction: 'AWS code reads or writes Infor LN data',
    what: 'This page found no Infor page that documents a ready-made AWS connector for LN. The usual route is to call LN’s REST APIs through the ION API Gateway from Lambda, with an OAuth 2.0 client registered in Infor OS.',
    points: [
      'Register a backend service client in ION API, keep its credentials in the cloud’s secret store, and request only the scopes the job needs.',
      'For bulk data, schedule extracts from the Infor Data Lake to Amazon S3 rather than calling APIs row by row.',
      'Respect the gateway’s throttling; retry with backoff.',
    ],
    cost: 'Infor OS is part of the Infor subscription; on AWS you pay for the functions and storage you run.',
    source: { label: 'Infor OS: API Gateway guide', url: 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/apigatewayag_cloud/ukw1489188859837.html' },
    suggestion: true,
  },
  {
    id: 'infor-azure-api',
    name: 'ION API calls from Azure',
    between: ['infor', 'azure'],
    style: 'api',
    direction: 'Azure code reads or writes Infor LN data',
    what: 'This page found no Infor page that documents a ready-made Azure connector for LN. The usual route is to call LN’s REST APIs through the ION API Gateway from Azure Functions, with an OAuth 2.0 client registered in Infor OS.',
    points: [
      'Register a backend service client in ION API, keep its credentials in the cloud’s secret store, and request only the scopes the job needs.',
      'For bulk data, schedule extracts from the Infor Data Lake to Azure Blob Storage or Fabric rather than calling APIs row by row.',
      'Respect the gateway’s throttling; retry with backoff.',
    ],
    cost: 'Infor OS is part of the Infor subscription; on Azure you pay for the functions and storage you run.',
    source: { label: 'Infor OS: API Gateway guide', url: 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/apigatewayag_cloud/ukw1489188859837.html' },
    suggestion: true,
  },
  {
    id: 'sap-infor',
    name: 'Through an integration platform, with standard business documents',
    between: ['sap', 'infor'],
    style: 'ipaas',
    direction: 'Both ways, for example a subsidiary on Infor LN and a group on SAP',
    what: 'This page found no vendor-documented direct connector between SAP and Infor LN. A common approach is to connect each ERP once to an integration platform (SAP Integration Suite, Infor ION or a neutral iPaaS) and map SAP’s documents to Infor’s BODs there.',
    points: ['Agree a canonical format for orders, invoices and master data before building flows.', 'Decide which system owns each master record, so the two never fight over it.'],
    cost: 'The integration platform’s subscription plus the effort to build and maintain mappings.',
    source: { label: 'Infor: Infor ION overview', url: 'https://docs.infor.com/crm/ce/en-us/crmolh/crmceolh/sxn1553851398560.html' },
    suggestion: true,
  },
]

export const pairKey = (a: SystemId, b: SystemId) => [a, b].sort().join('+')

export function approachesFor(a: SystemId, b: SystemId): Approach[] {
  if (a === b) return []
  return APPROACHES.filter((x) => {
    const [p, q] = x.between
    if (q === 'any') return p === a || p === b
    return pairKey(p, q) === pairKey(a, b)
  })
}

export const styleOf = (id: StyleId) => STYLES.find((s) => s.id === id)!
export const systemName = (id: SystemId | 'other') => SYSTEMS.find((s) => s.id === id)?.name ?? 'Another system'

/** Google Cloud practices that apply whichever system is on the other side. */
export const GCP_PRACTICES: { title: string; detail: string; source: DocLink }[] = [
  { title: 'No service account keys across clouds', detail: 'Let AWS, Azure and CI workloads federate into Google Cloud instead of storing keys.', source: { label: 'Workload Identity Federation', url: `${G}/iam/docs/workload-identity-federation` } },
  { title: 'Private connectivity for ERP traffic', detail: 'Google’s BigQuery Connector for SAP guidance connects SAP systems outside Google Cloud through Cloud Interconnect or Cloud VPN rather than the open internet.', source: { label: 'BigQuery Connector for SAP overview', url: `${G}/sap/docs/bq-connector/latest/overview` } },
  { title: 'Idempotent subscribers', detail: 'Pub/Sub delivers at least once by default, so design receivers so that a repeated message does no harm.', source: { label: 'Pub/Sub overview', url: `${G}/pubsub/docs/overview` } },
  { title: 'Land raw, then model (ELT)', detail: 'Replicate ERP tables with little transformation, then build curated models in BigQuery, as the SAP connector does.', source: { label: 'BigQuery Connector for SAP overview', url: `${G}/sap/docs/bq-connector/latest/overview` } },
  { title: 'Query in place before copying', detail: 'Use BigQuery Omni for occasional analysis of data that must stay in AWS or Azure.', source: { label: 'Introduction to BigQuery Omni', url: `${G}/bigquery/docs/omni-introduction` } },
]
