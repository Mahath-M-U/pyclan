import type { DocLink } from '../explorer/types'
import { fullName, isCloud, platformOf, serviceOf } from './services'
import type { Idp, Service, Target, Trust } from './services'

/**
 * Works out the layers between two services: what the call needs on its way,
 * who looks after each part and what its failure looks like. Facts link to
 * the vendor's page. Owners and upkeep are pyclan's suggestions.
 */

export type LayerId = 'identity' | 'client' | 'secret' | 'egress' | 'link' | 'entry' | 'trust' | 'permission' | 'watch'

export interface Options {
  network: 'internet' | 'private'
  signIn: 'keyless' | 'key'
  access: 'read' | 'write'
}

export interface Layer {
  id: LayerId
  /** The question this layer answers. */
  role: string
  /** What fills it on this route. */
  name: string
  side: 'from' | 'between' | 'to'
  /** add: you build it. have: it is already there. none: this route needs nothing here. */
  need: 'add' | 'have' | 'none'
  what: string
  why: string
  /** The setup step, as an instruction. */
  setup?: string
  owner: string
  upkeep: string
  fail: { sign: string; cause: string; fix: string }
  sources: DocLink[]
}

export interface Snippet {
  title: string
  lines: string[]
  kind: 'python' | 'shell' | 'plain'
}

export interface Plan {
  from: Service
  to: Service
  options: Options
  /** Why an option cannot be changed on this route. */
  locked: Partial<Record<keyof Options, string>>
  /** The two cannot be joined directly: why, and what to put between them. */
  blocked?: { why: string; via: string[] }
  layers: Layer[]
  snippets: Snippet[]
  /** One sentence for the whole route. */
  summary: string
}

const G = 'https://docs.cloud.google.com'
const A = 'https://docs.aws.amazon.com'
const M = 'https://learn.microsoft.com/en-us'
const doc = (label: string, url: string): DocLink => ({ label, url })

const D = {
  wif: doc('Workload Identity Federation with other clouds', `${G}/iam/docs/workload-identity-federation-with-other-clouds`),
  wifX509: doc('Federation with X.509 certificates', `${G}/iam/docs/workload-identity-federation-with-x509-certificates`),
  awsOidc: doc('IAM roles for OpenID Connect federation', `${A}/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html`),
  awsGoogle: doc('AWS: access from a Google Cloud workload', 'https://aws.amazon.com/blogs/security/access-aws-using-a-google-cloud-platform-native-workload-identity/'),
  awsEntra: doc('AWS: access from Microsoft Entra ID', 'https://aws.amazon.com/blogs/security/how-to-access-aws-resources-from-microsoft-entra-id-tenants-using-aws-security-token-service/'),
  awsOut: doc('AWS outbound identity federation', `${A}/IAM/latest/UserGuide/id_roles_providers_outbound.html`),
  anywhere: doc('IAM Roles Anywhere', `${A}/rolesanywhere/latest/userguide/introduction.html`),
  entraGoogle: doc('Entra: trust a Google Cloud identity', `${M}/entra/workload-id/workload-identity-federation-google-cloud`),
  entraFed: doc('Entra: trust an external identity', `${M}/entra/workload-id/workload-identity-federation-create-trust`),
  arc: doc('Managed identity on Azure Arc servers', `${M}/azure/azure-arc/servers/managed-identity-authentication`),
  github: doc('OpenID Connect in GitHub Actions', 'https://docs.github.com/en/actions/concepts/security/openid-connect'),
  abapGoogle: doc('ABAP SDK for Google Cloud: authentication', `${G}/sap/docs/abap-sdk/on-premises-or-any-cloud/latest/authentication`),
  abapAws: doc('AWS SDK for SAP ABAP: authentication', `${A}/sdk-for-sapabap/latest/developer-guide/system-authentication.html`),
  snowStore: doc('Snowflake storage integration', 'https://docs.snowflake.com/en/sql-reference/sql/create-storage-integration'),
  snowWif: doc('Snowflake workload identity methods', 'https://docs.snowflake.com/en/sql-reference/sql/show-user-workload-identity-authentication-methods'),
  dbx: doc('OAuth token federation in Databricks', 'https://docs.databricks.com/aws/en/dev-tools/auth/oauth-federation'),
  openai: doc('Workload identity federation at OpenAI', 'https://developers.openai.com/api/docs/guides/workload-identity-federation'),
  claude: doc('Workload identity federation at Anthropic', 'https://platform.claude.com/docs/en/manage-claude/workload-identity-federation'),
  atlas: doc('Workload identity federation in Atlas', 'https://www.mongodb.com/docs/atlas/workload-oidc/'),
  btpDest: doc('HTTP destinations in SAP BTP', 'https://help.sap.com/docs/connectivity/sap-btp-connectivity-cf/http-destinations'),
  cloudConnector: doc('SAP Cloud Connector', 'https://help.sap.com/docs/connectivity/sap-btp-connectivity-cf/cloud-connector'),
  propagation: doc('Principal propagation', 'https://help.sap.com/docs/cloud-integration/sap-cloud-integration/setting-up-principal-propagation-example-scenario'),
  privateLinkSap: doc('SAP Private Link service', 'https://help.sap.com/docs/private-link/private-link1/what-is-sap-private-link-service'),
  s4comm: doc('Communication management in S/4HANA Cloud', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/e8c6621864654025997c9daea001a778/3bf0406c50a949a19851f288211cdd2e.html'),
  ionapi: doc('Infor OS API Gateway: authorised apps', 'https://docs.infor.com/inforos/2026.10/en-us/useradminlib_cloud/apigatewayag_cloud/xih1761727483761.html'),
  ionTarget: doc('Infor OS API Gateway: target sign-in', 'https://docs.infor.com/inforos/2025.x/en-us/useradminlib_cloud/apigatewayag_cloud/bmg1489588707659.html'),
  sfCred: doc('Salesforce external credentials', 'https://developer.salesforce.com/docs/atlas.en-us.api_tooling.meta/api_tooling/tooling_api_objects_externalcredential.htm'),
  vpnAws: doc('Connect other clouds to Google Cloud', `${G}/architecture/patterns-for-connecting-other-csps-with-gcp`),
  vpnAzure: doc('HA VPN between Google Cloud and Azure', `${G}/network-connectivity/docs/vpn/tutorials/create-ha-vpn-connections-google-cloud-azure`),
  cci: doc('Cross-Cloud Interconnect', `${G}/network-connectivity/docs/interconnect/concepts/cci-overview`),
  awsInterconnect: doc('AWS Interconnect', `${A}/interconnect/latest/userguide/what-is-interconnect.html`),
  awsAzureVpn: doc('VPN between Azure and AWS', `${M}/azure/vpn-gateway/vpn-gateway-howto-aws-bgp`),
  s2s: doc('AWS Site-to-Site VPN', `${A}/vpn/latest/s2svpn/VPC_VPN.html`),
  rise: doc('Connect to RISE with SAP on AWS', `${A}/sap/latest/general/rise-decision-tree.html`),
  natRun: doc('Static outbound IP for Cloud Run', `${G}/run/docs/configuring/static-outbound-ip`),
  adkMcp: doc('MCP tools in ADK', 'https://adk.dev/tools-custom/mcp-tools/'),
  adkInt: doc('ADK tools and integrations', 'https://adk.dev/integrations/'),
  adkLite: doc('LiteLLM models in ADK', 'https://adk.dev/agents/models/litellm/'),
  liteAzure: doc('Azure OpenAI in LiteLLM', 'https://docs.litellm.ai/docs/providers/azure/'),
  gateway: doc('AgentCore Gateway', `${A}/bedrock-agentcore/latest/devguide/gateway.html`),
  gatewayAuth: doc('AgentCore Gateway outbound sign-in', `${A}/bedrock-agentcore/latest/devguide/gateway-outbound-auth.html`),
  foundryMcp: doc('MCP servers in Foundry agents', `${M}/azure/foundry/agents/how-to/tools/model-context-protocol`),
  jouleMcp: doc('MCP server for Joule Studio', 'https://community.sap.com/t5/integration-blog-posts/building-and-consuming-an-mcp-server-in-sap-integration-suite-connecting-it/ba-p/14482795'),
  keyless: doc('Keyless access to Azure OpenAI', `${M}/azure/developer/ai/keyless-connections`),
  smGcp: doc('Secret Manager', `${G}/secret-manager/docs/overview`),
  smAws: doc('AWS Secrets Manager', `${A}/secretsmanager/latest/userguide/intro.html`),
  smAzure: doc('Azure Key Vault access', 'https://learn.microsoft.com/azure/key-vault/general/rbac-guide'),
  ghSecrets: doc('Secrets in GitHub Actions', 'https://docs.github.com/en/actions/concepts/security/secrets'),
  s2sRun: doc('Service-to-service sign-in on Cloud Run', `${G}/run/docs/authenticating/service-to-service`),
  logGcp: doc('Cloud Audit Logs', `${G}/logging/docs/audit`),
  logAws: doc('AWS CloudTrail', `${A}/awscloudtrail/latest/userguide/cloudtrail-user-guide.html`),
  logAzure: doc('Entra sign-in logs', `${M}/entra/identity/monitoring-health/concept-sign-ins`),
}

const IDP_NAME: Record<Idp, string> = { google: 'Google', aws: 'AWS', entra: 'Microsoft Entra ID', abap: 'the ABAP system', btp: 'SAP BTP', infor: 'Infor OS', github: 'GitHub', snowflake: 'Snowflake', databricks: 'Databricks', salesforce: 'Salesforce', servicenow: 'ServiceNow', onprem: 'your certificate authority' }

/* ------------------------------------------------------------------ Signing in without a stored secret */

interface Route {
  name: string
  what: string
  setup: string
  fail: Layer['fail']
  sources: DocLink[]
}

const wrongSubject = (sign: string): Layer['fail'] => ({ sign, cause: 'The token’s issuer, subject or audience is not exactly what the trust names.', fix: 'Decode the token, compare those three values with the trust, and correct the trust.' })

/** Caller’s issuer, then the sign-in the target accepts. */
const KEYLESS: Partial<Record<Idp, Partial<Record<Trust, Route>>>> = {
  google: {
    aws: { name: 'IAM role that trusts Google', what: 'The caller asks Google for a signed ID token and gives it to AWS STS. STS checks it against the role’s trust policy and returns credentials that expire. AWS knows Google already, so there is no identity provider to create.', setup: 'Create an IAM role whose trust policy names the service account’s unique ID and your audience.', fail: wrongSubject('AccessDenied: Not authorized to perform sts:AssumeRoleWithWebIdentity'), sources: [D.awsGoogle, D.awsOidc] },
    entra: { name: 'Federated credential in Entra ID', what: 'The caller asks Google for a signed ID token and gives it to Entra ID, which returns an access token for Azure. The credential names Google as issuer and the service account’s unique ID as subject.', setup: 'Create an app registration or a user-assigned managed identity, and add a federated credential for the service account.', fail: wrongSubject('AADSTS70021: No matching federated identity record found'), sources: [D.entraGoogle] },
    snowflake: { name: 'Workload identity in Snowflake', what: 'A Snowflake service user is tied to the Google service account. The connector sends a Google token in place of a password.', setup: 'Create a service user in Snowflake with the service account as its workload identity.', fail: wrongSubject('Snowflake refuses the login for the service user'), sources: [D.snowWif] },
    databricks: { name: 'Token federation policy in Databricks', what: 'Databricks trusts tokens from your issuer for one service principal and swaps them for its own short-lived OAuth token.', setup: 'Add a federation policy with the issuer, subject and audience to the service principal.', fail: wrongSubject('invalid_grant from the Databricks token endpoint'), sources: [D.dbx] },
    openai: { name: 'Workload identity at OpenAI', what: 'OpenAI trusts tokens from your cloud for one service account in a project and swaps them for a short-lived access token.', setup: 'Add your cloud as an identity provider and map its identity to a service account in the project.', fail: wrongSubject('401 from the token exchange'), sources: [D.openai] },
    claude: { name: 'Workload identity at Anthropic', what: 'Anthropic trusts tokens from your cloud through a federation rule and swaps them for a short-lived access token.', setup: 'Add your cloud as an issuer, and a federation rule that names the workload.', fail: { sign: 'Calls succeed, but still with the old API key', cause: 'ANTHROPIC_API_KEY is set, so the SDK uses it and skips federation.', fix: 'Remove the variable from the service, then delete the key.' }, sources: [D.claude] },
    atlas: { name: 'Workload identity in Atlas', what: 'A database user in Atlas is tied to the service account. The driver sends a Google token in place of a password.', setup: 'Configure your cloud as a workload identity provider in Atlas and add the identity as a database user.', fail: wrongSubject('Authentication failed (code 18) from MongoDB'), sources: [D.atlas] },
  },
  github: {},
  snowflake: {},
}
KEYLESS.aws = {
  google: { name: 'Workload Identity Federation pool', what: 'The caller signs a request that proves its AWS role. Google’s token service checks it against a pool and returns a short-lived access token.', setup: 'Create a workload identity pool with an AWS provider, and give the mapped role access to the resource.', fail: { sign: 'PERMISSION_DENIED, or “unable to acquire impersonated credentials”', cause: 'The attribute mapping or condition does not match the AWS role, or the mapped identity has no access.', fix: 'Compare the role’s ARN with the provider’s mapping, then check the binding on the resource.' }, sources: [D.wif] },
  entra: { name: 'Federated credential in Entra ID', what: 'The caller asks AWS STS for a signed token about itself and gives it to Entra ID, which returns an access token for Azure. An administrator has to switch on outbound federation in the AWS account first.', setup: 'Turn on outbound identity federation in AWS, then add a federated credential in Entra ID with your account’s issuer address and the role’s ARN as subject.', fail: wrongSubject('AADSTS70021: No matching federated identity record found'), sources: [D.awsOut, D.entraFed] },
  snowflake: { ...KEYLESS.google!.snowflake!, what: 'A Snowflake service user is tied to the IAM role. The connector proves the role in place of sending a password.', setup: 'Create a service user in Snowflake with the IAM role as its workload identity.' },
  databricks: { ...KEYLESS.google!.databricks!, sources: [D.dbx, D.awsOut] },
  openai: KEYLESS.google!.openai!,
  claude: KEYLESS.google!.claude!,
}
KEYLESS.entra = {
  google: { name: 'Workload Identity Federation pool', what: 'The caller’s managed identity gets an Entra token. Google’s token service checks it against a pool and returns a short-lived access token.', setup: 'Create a workload identity pool with an OIDC provider for your Entra tenant, and give the mapped identity access to the resource.', fail: { sign: 'invalid_grant: the audience in the ID token does not match', cause: 'The provider’s allowed audience is not the application ID URI the token was issued for.', fix: 'Set the provider’s audience to that URI, then check the binding on the resource.' }, sources: [D.wif] },
  aws: { name: 'IAM role that trusts Entra ID', what: 'The caller’s managed identity gets an Entra token for an app registration. AWS STS checks it against an OIDC provider for your tenant and returns credentials that expire.', setup: 'Add your Entra tenant as an OIDC provider in IAM, and create a role that names the app and the managed identity.', fail: wrongSubject('AccessDenied: Not authorized to perform sts:AssumeRoleWithWebIdentity'), sources: [D.awsEntra, D.awsOidc] },
  snowflake: { ...KEYLESS.google!.snowflake!, what: 'A Snowflake service user is tied to the managed identity. The connector sends an Entra token in place of a password.', setup: 'Create a service user in Snowflake with the managed identity as its workload identity.' },
  databricks: KEYLESS.google!.databricks!,
  openai: KEYLESS.google!.openai!,
  claude: KEYLESS.google!.claude!,
  atlas: { ...KEYLESS.google!.atlas!, what: 'A database user in Atlas is tied to the managed identity. The driver sends an Entra token in place of a password.' },
}
KEYLESS.github = {
  google: { ...KEYLESS.aws.google!, what: 'The job asks GitHub for a signed token that names the repository and branch. Google’s token service checks it against a pool and returns a short-lived access token.', setup: 'Create a workload identity pool with GitHub as the provider, limited to your repository.', sources: [D.github, D.wif] },
  aws: { ...KEYLESS.google!.aws!, name: 'IAM role that trusts GitHub', what: 'The job asks GitHub for a signed token that names the repository and branch. AWS STS checks it against the role’s trust policy and returns credentials that expire.', setup: 'Add GitHub as an OIDC provider in IAM, and create a role limited to your repository and branch.', sources: [D.github, D.awsOidc] },
  entra: { ...KEYLESS.google!.entra!, what: 'The job asks GitHub for a signed token that names the repository and branch. Entra ID checks it against a federated credential and returns an access token.', setup: 'Add a federated credential for your repository and branch to an app registration.', sources: [D.github, D.entraFed] },
  openai: KEYLESS.google!.openai!,
  claude: KEYLESS.google!.claude!,
}
KEYLESS.abap = {
  google: { name: 'Workload Identity Federation for ABAP', what: 'The ABAP SDK for Google Cloud gets a token from an identity provider the SAP system can use, and swaps it for a short-lived Google token.', setup: 'Set up federation in the ABAP SDK for Google Cloud, with a pool that trusts your identity provider.', fail: wrongSubject('The ABAP SDK reports that the token exchange failed'), sources: [D.abapGoogle] },
  aws: { name: 'EC2 role, or IAM Roles Anywhere', what: 'On EC2 the AWS SDK for SAP ABAP uses the instance’s role. Anywhere else it proves itself with a certificate that IAM Roles Anywhere trusts. Both return credentials that expire.', setup: 'Map a logical role in the SDK profile to an IAM role, through the instance or a trust anchor.', fail: { sign: 'The SDK profile test fails: not authorised to assume the role', cause: 'The IAM role does not trust the instance or the certificate.', fix: 'Check the role’s trust policy and, off EC2, the trust anchor and the certificate’s expiry date.' }, sources: [D.abapAws] },
}
KEYLESS.onprem = {
  google: { name: 'Workload Identity Federation with certificates', what: 'The server proves itself with an X.509 certificate from your own authority. Google’s token service returns a short-lived access token.', setup: 'Create a workload identity pool that trusts your certificate authority.', fail: { sign: 'The token exchange refuses the certificate', cause: 'The certificate has expired, or its chain does not lead to the trust anchor.', fix: 'Renew the certificate and check the trust store in the pool provider.' }, sources: [D.wifX509] },
  aws: { name: 'IAM Roles Anywhere', what: 'The server proves itself with an X.509 certificate from your own authority. AWS returns credentials that expire.', setup: 'Register your certificate authority as a trust anchor, and create a profile and a role.', fail: { sign: 'AccessDeniedException: Untrusted certificate', cause: 'The certificate has expired, or its chain does not lead to the trust anchor.', fix: 'Renew the certificate and check the trust anchor.' }, sources: [D.anywhere] },
  entra: { name: 'Managed identity through Azure Arc', what: 'The Azure Arc agent gives the server a managed identity. Your app asks a local address for a token, as it would on an Azure VM.', setup: 'Connect the server to Azure Arc and use its system-assigned identity.', fail: { sign: 'The local token address refuses the request', cause: 'The app’s user is not allowed to read the Arc agent’s token file.', fix: 'Add the user to the group the Arc agent uses for this.' }, sources: [D.arc] },
}
const SNOW: Route = { name: 'Snowflake storage integration', what: 'Snowflake creates an identity in the target cloud for your account. You trust that identity, so no key goes into the stage definition.', setup: 'Create a storage integration limited to one path, then give the identity it shows you access to that path.', fail: { sign: 'Error assuming AWS_ROLE, or access denied on the stage', cause: 'The identity or external ID in the trust is not the one DESCRIBE INTEGRATION shows.', fix: 'Copy both values again. Recreating the integration changes them.' }, sources: [D.snowStore] }

function keylessRoute(from: Service, to: Service): Route | undefined {
  const c = from.call!
  const t = to.accept!
  if (c.idp === 'snowflake') return to.kind === 'storage' && isCloud(to.platform) ? SNOW : undefined
  if (c.speaks !== 'code') return undefined
  if (t.trust === 'own' && ['google', 'aws', 'entra', 'github'].includes(c.idp))
    return {
      name: 'Token check in your own app',
      what: `The caller sends a token that ${IDP_NAME[c.idp]} signed. Your app, or a gateway in front of it, checks the signature, issuer, audience and subject on every request.`,
      setup: `Check ${IDP_NAME[c.idp]}’s tokens at the gateway or in the app, and refuse any other subject.`,
      fail: { sign: '401 from your app, although the token is valid', cause: 'The audience in the token is not the one your app expects.', fix: 'Agree one audience for this pair, and use it on both sides.' },
      sources: [c.idp === 'google' ? D.s2sRun : c.idp === 'aws' ? D.awsOut : c.idp === 'github' ? D.github : D.entraFed],
    }
  return KEYLESS[c.idp]?.[t.trust]
}

/* ------------------------------------------------------------------ Signing in with a stored secret */

/** What the stored secret is, by the sign-in the target accepts. */
const SECRET: Record<Trust, { name: string; trust: string; what: string; setup: string; sign: string; source?: DocLink }> = {
  google: { name: 'Service account key', trust: 'Google Cloud service account', what: 'A JSON key file that works from anywhere until someone deletes it.', setup: 'Create a service account for this one caller and a key for it.', sign: '401 invalid_grant: Invalid JWT signature', source: D.wif },
  aws: { name: 'IAM user access key', trust: 'IAM user for this one caller', what: 'A key ID and a secret that work from anywhere until someone turns them off.', setup: 'Create an IAM user for this one caller, with an access key and no console sign-in.', sign: 'InvalidAccessKeyId or SignatureDoesNotMatch', source: D.awsOidc },
  entra: { name: 'Entra client secret or certificate', trust: 'App registration in Entra ID', what: 'The client ID and secret of an app registration. A certificate is the stronger form.', setup: 'Create an app registration for this one caller, with a certificate or a client secret.', sign: 'AADSTS7000222: The provided client secret keys are expired', source: D.entraFed },
  btp: { name: 'Service key', trust: 'OAuth client in SAP BTP', what: 'A client ID and secret, or a certificate, from the service instance.', setup: 'Create a service key for this one caller.', sign: '401 from the BTP token address', source: D.btpDest },
  s4cloud: { name: 'Communication user credentials', trust: 'Communication arrangement', what: 'The user, OAuth client or certificate that the communication system in S/4HANA Cloud accepts.', setup: 'Create a communication user, a communication system and an arrangement for one scenario.', sign: '401 Unauthorized from the OData service', source: D.s4comm },
  s4onprem: { name: 'SAP technical user or OAuth client', trust: 'Technical user in the SAP system', what: 'Credentials of a user that no person signs in with.', setup: 'Create a technical user or OAuth client that only this caller uses.', sign: '401, and later a locked SAP user', source: D.propagation },
  sapcloud: { name: 'API credentials from the SAP application', trust: 'API user or OAuth client', what: 'A user or OAuth client that an administrator creates in the application.', setup: 'Ask the application’s administrator for an API user or OAuth client of its own.', sign: '401 Unauthorized' },
  infor: { name: '.ionapi credentials file', trust: 'Authorised app in Infor OS', what: 'A file with the client ID, client secret and service account keys. Every call runs as that service account.', setup: 'Create a backend service app in API Gateway, create a service account and download the file once.', sign: '401 or invalid_grant from the Infor token address', source: D.ionapi },
  snowflake: { name: 'Key pair for a service user', trust: 'Service user in Snowflake', what: 'A private key that the connector signs in with.', setup: 'Create a service user and give it a public key.', sign: 'JWT token is invalid', source: D.snowWif },
  databricks: { name: 'OAuth secret of a service principal', trust: 'Service principal in Databricks', what: 'A client ID and secret that are swapped for a short-lived token.', setup: 'Create a service principal and an OAuth secret for it.', sign: 'invalid_client from the token address', source: D.dbx },
  openai: { name: 'OpenAI API key', trust: 'Project service account', what: 'A key that works from anywhere until someone deletes it.', setup: 'Create a key for a service account in a project of its own.', sign: '401 Incorrect API key provided', source: D.openai },
  claude: { name: 'Claude API key', trust: 'Workspace key', what: 'A key that works from anywhere until someone deletes it.', setup: 'Create a key in a workspace of its own.', sign: '401 authentication_error: invalid x-api-key', source: D.claude },
  atlas: { name: 'Database username and password', trust: 'Database user in Atlas', what: 'A password for one database user.', setup: 'Create a database user for this one caller.', sign: 'Authentication failed (code 18)', source: D.atlas },
  oauth: { name: 'OAuth client credentials', trust: 'OAuth client in the application', what: 'A client ID with a secret or a signing certificate, tied to an integration user.', setup: 'Register an OAuth client and an integration user for this one caller.', sign: 'invalid_client, or 401 on every call' },
  token: { name: 'App token or private key', trust: 'App installed in the workspace', what: 'A token or private key that the application gives your app.', setup: 'Create an app of its own and install it only where it is needed.', sign: 'invalid_auth or 401 Bad credentials' },
  own: { name: 'OAuth client secret', trust: 'Token check in your own app', what: 'A client ID and secret at the identity provider your app trusts.', setup: 'Register an OAuth client for this one caller, and check its tokens in the app.', sign: '401 from your app' },
}

/** Where the caller keeps a secret. */
export function vaultOf(s: Service): { name: string; how: string; source?: DocLink } {
  if (s.platform === 'gcp') return { name: 'Secret Manager', how: 'Read it when the service starts, with secretAccessor on this one secret.', source: D.smGcp }
  if (s.platform === 'aws') return { name: 'AWS Secrets Manager', how: 'Read it at run time, with GetSecretValue on this one secret.', source: D.smAws }
  if (s.platform === 'azure') return { name: 'Azure Key Vault', how: 'Read it with the managed identity, as Key Vault Secrets User.', source: D.smAzure }
  if (s.platform === 'infor') return { name: 'Infor OS API Gateway', how: 'The gateway keeps it with the endpoint and adds it to each call.', source: D.ionTarget }
  if (s.id === 'sap-s4private') return { name: 'the ABAP secure store', how: 'The SDK or OAuth client profile reads it. It never appears in code or tables.', source: D.abapAws }
  if (s.id === 'sap-is') return { name: 'Integration Suite security material', how: 'An administrator deploys it, and flows refer to it by name.' }
  if (s.id === 'sap-s4cloud') return { name: 'the communication system in S/4HANA Cloud', how: 'It is entered once with the outbound arrangement.', source: D.s4comm }
  if (s.platform === 'sap') return { name: 'the BTP destination', how: 'The destination keeps it and signs in for the caller.', source: D.btpDest }
  if (s.id === 'other-github') return { name: 'GitHub environment secrets', how: 'Only jobs that run in that environment can read it.', source: D.ghSecrets }
  if (s.id === 'other-salesforce') return { name: 'a Salesforce external credential', how: 'Apex and flows refer to it by name and never see it.', source: D.sfCred }
  return { name: `${s.name}’s own secret store`, how: 'Jobs refer to it by name.' }
}

/* ------------------------------------------------------------------ Can they be joined at all? */

export const sameCloud = (a: Service, b: Service) => a.platform === b.platform && isCloud(a.platform)
/** Both in SAP BTP, or both in Infor OS: one platform's own sign-in covers the pair. */
export const sameSuite = (a: Service, b: Service) => a.platform === 'infor' && b.platform === 'infor'

const plainHttp = (t: Target) => /HTTP|OData|REST|MCP/i.test(t.protocol)

/** A caller that only sends plain HTTP cannot sign for a cloud API or speak a database protocol. */
export function needsHelper(from: Service, to: Service) {
  const t = to.accept!
  if (from.call!.speaks !== 'http' || sameCloud(from, to)) return false
  if (from.id === 'other-salesforce' && t.trust === 'aws' && t.place === 'api') return false
  if (from.id === 'azure-datafactory' && ['storage', 'sql', 'bigquery'].includes(to.kind ?? '')) return false
  if (from.id === 'sap-datasphere' && (to.kind === 'storage' || to.id === 'gcp-bigquery')) return false
  return !plainHttp(t) || (t.place === 'api' && t.trust !== 'entra')
}

export const HELPER: Record<string, { name: string; how: string; source: DocLink }> = {
  gcp: { name: 'MCP server or small API on Cloud Run', how: 'It runs under its own service account.', source: D.s2sRun },
  aws: { name: 'AgentCore Gateway, or Lambda behind API Gateway', how: 'It runs under its own IAM role.', source: D.gateway },
  azure: { name: 'Azure Functions behind API Management', how: 'It runs under its own managed identity.', source: doc('API Management', 'https://learn.microsoft.com/azure/api-management/api-management-key-concepts') },
}
const FUNCTION_OF: Record<string, string> = { gcp: 'gcp-run', aws: 'aws-functions', azure: 'azure-functions', sap: 'sap-is', infor: 'infor-ion', other: 'gcp-run' }

function whyBlocked(from: Service, to: Service): Plan['blocked'] {
  const c = from.call!
  const t = to.accept!
  const host = isCloud(from.platform) ? from.platform : isCloud(to.platform) ? to.platform : 'gcp'
  if (from.id === 'gcp-transfer' && to.kind !== 'storage') return { why: 'Storage Transfer Service moves files between object stores and file systems only. Copy the files to a bucket first, and let another service read them there.', via: [] }
  if (c.speaks === 'push' && !(t.place === 'app' || (t.place === 'net' && /HTTPS, your own|gRPC, your own/.test(t.protocol)) || to.id === 'sap-is' || to.id === 'sap-btpapp'))
    return { why: `${from.name} delivers messages to an HTTPS address that you run. It cannot call ${to.name} itself, because it cannot sign in there or change the message into the right request.`, via: [FUNCTION_OF[host]] }
  if (c.speaks === 'http' && sameCloud(from, to) && !plainHttp(t)) return { why: `${from.name} sends plain HTTP requests, and ${to.name} speaks ${t.protocol}. A small service has to translate.`, via: [FUNCTION_OF[from.platform]] }
  if (t.privateOnly && !c.egress && !needsHelper(from, to)) return { why: `${to.name} has only a private address, and ${from.name} has no private way out.`, via: [FUNCTION_OF[to.platform]] }
  if (needsHelper(from, to) && !HELPER[to.platform])
    return { why: `${from.name} sends plain HTTP requests, and ${to.name} speaks ${t.protocol}. Something has to translate.`, via: [from.platform === 'sap' ? 'sap-is' : FUNCTION_OF[host]] }
  return undefined
}

/* ------------------------------------------------------------------ The private path between platforms */

function privateLink(from: Service, to: Service): { name: string; what: string; setup: string; sources: DocLink[] } | undefined {
  const [a, b] = [from.platform, to.platform]
  const pair = [a, b].sort().join('-')
  if (from.id === 'sap-is' || from.id === 'sap-btpapp')
    return b === 'aws' || b === 'azure' ? { name: 'SAP Private Link', what: `A one-way private path from your BTP subaccount to ${platformOf(b).name}. Calls in the other direction need a route of their own.`, setup: `Create a Private Link service instance in BTP and approve it in ${platformOf(b).name}.`, sources: [D.privateLinkSap] } : undefined
  if (pair === 'aws-gcp') return { name: 'HA VPN, or an interconnect', what: 'An encrypted VPN between the two networks is quick to start. For steady or heavy traffic, use Cross-Cloud Interconnect or AWS Interconnect. Cross-Cloud Interconnect is not encrypted by default, so keep TLS on.', setup: 'Join the two networks with HA VPN and BGP, using address ranges that do not overlap.', sources: [D.vpnAws, D.cci, D.awsInterconnect] }
  if (pair === 'azure-gcp') return { name: 'HA VPN, or Cross-Cloud Interconnect', what: 'An encrypted VPN between the two networks is quick to start. For steady or heavy traffic, use Cross-Cloud Interconnect, which is not encrypted by default, so keep TLS on.', setup: 'Join HA VPN to an Azure VPN gateway with BGP, using address ranges that do not overlap.', sources: [D.vpnAzure, D.cci] }
  if (pair === 'aws-azure') return { name: 'Site-to-site VPN, or an interconnect', what: 'An encrypted VPN between the two networks is quick to start. For steady or heavy traffic, look at AWS Interconnect or a pair of dedicated lines.', setup: 'Join an Azure VPN gateway to an AWS virtual private or transit gateway with BGP, using address ranges that do not overlap.', sources: [D.awsAzureVpn, D.awsInterconnect] }
  if (from.id === 'sap-s4private' || to.id === 'sap-s4private') return { name: 'Peering, VPN or interconnect to the SAP network', what: 'SAP runs in a network of its own: your data centre, your cloud account or SAP’s. On the same cloud, peering is enough. Elsewhere it takes a VPN or a dedicated line. With RISE, SAP builds its half on request.', setup: 'Ask the SAP team for the address ranges, then join the networks and open only the port you need.', sources: [D.rise, D.cci] }
  if (from.id === 'other-onprem' || to.id === 'other-onprem') return { name: 'VPN or dedicated line to your data centre', what: 'An encrypted VPN is quick to start. A dedicated line gives steady speed.', setup: 'Join the data centre and the cloud network, and route only the ranges you need.', sources: [D.s2s, D.cci] }
  if (b === 'other' && isCloud(a) && to.accept!.privately) return { name: to.accept!.privately.name, what: `${to.accept!.privately.how} From another cloud, you first need a private path to that one.`, setup: `Turn on private connectivity in ${to.name} and approve your endpoint.`, sources: [to.accept!.privately.doc] }
  return undefined
}

/* ------------------------------------------------------------------ The plan */

/** Settings this pair opens with: no stored secret and no private network, unless the pair decides otherwise. */
export const DEFAULTS: Options = { network: 'internet', signIn: 'keyless', access: 'read' }

const CALLER_TEAM = 'Team that owns the caller'
const TARGET_TEAM = 'Team that owns the target'
const NETWORK_TEAM = 'Network team'
const SECURITY_TEAM = 'Security team'

export function plan(from: Service, to: Service, wanted: Options = DEFAULTS): Plan {
  const c = from.call!
  const t = to.accept!
  const locked: Plan['locked'] = {}
  const o: Options = { ...wanted }
  const native = sameCloud(from, to) || sameSuite(from, to)
  const push = c.speaks === 'push'
  const helper = needsHelper(from, to) ? HELPER[to.platform] : undefined
  const [P, Q] = [platformOf(from.platform), platformOf(to.platform)]

  // Access
  if (!t.write) {
    o.access = 'read'
    locked.access = `${to.name} has one kind of access here.`
  }

  // Network
  const connector = c.idp === 'btp' && to.id === 'sap-s4private'
  const line = native ? undefined : privateLink(from, to)
  const canPrivate = !push && !helper && !!c.egress && !!t.privately && (sameCloud(from, to) || !!line)
  if (connector) {
    o.network = 'private'
    locked.network = 'BTP reaches this system through SAP Cloud Connector.'
  } else if (t.privateOnly && !helper && c.egress) {
    o.network = 'private'
    locked.network = `${to.name} has only a private address.`
  } else if (!canPrivate) {
    o.network = 'internet'
    locked.network = push
      ? `${from.name} delivers to a public HTTPS address.`
      : helper
        ? 'The call goes to the helper’s public HTTPS address.'
        : !c.egress
          ? `pyclan has no documented private way out of ${from.name}.`
          : !t.privately
            ? `${to.name} is reached at its vendor’s public address. pyclan has no documented private route.`
            : `pyclan has no documented private route between ${from.name} and ${to.name}.`
  }

  // Sign-in
  const route = native || push || helper ? undefined : keylessRoute(from, to)
  if (native || push) {
    o.signIn = 'keyless'
    locked.signIn = push ? `${from.name} proves itself in each message.` : `Both are on ${P.name}, so its own sign-in covers them.`
  } else if (!route) {
    o.signIn = 'key'
    locked.signIn = `pyclan has no documented way for ${from.name} to sign in to ${helper ? 'the helper' : to.name} without a stored secret.`
  }

  const isPrivate = o.network === 'private'
  const keyless = o.signIn === 'keyless'
  const permission = o.access === 'write' && t.write ? t.write : t.read
  const secret = SECRET[helper ? 'own' : t.trust]
  const vault = vaultOf(from)
  const layers: Layer[] = []

  layers.push({
    id: 'identity',
    role: 'Who is calling',
    name: c.runsAs,
    side: 'from',
    need: 'have',
    what: `On this route ${from.name} is known by ${lower(c.runsAs)}. Keep it for this caller alone, so that access and logs can tell it apart.`,
    why: 'Every later check asks “who is this?”. A shared identity gives every app on it the same access.',
    setup: `Give ${from.name} an identity that nothing else uses: ${lower(c.runsAs)}.`,
    owner: CALLER_TEAM,
    upkeep: 'Remove it when the integration is retired. Review what it can reach twice a year.',
    fail: { sign: 'The log shows a different or default identity', cause: 'The caller was deployed without its own identity, so it runs as the platform’s default.', fix: 'Set the identity in the deployment and deploy again.' },
    sources: [from.doc],
  })

  const cl = clientOf(from, to)
  layers.push({
    id: 'client',
    role: 'What makes the call',
    name: helper ? helper.name : cl.name,
    side: helper ? 'to' : 'from',
    need: 'add',
    what: helper
      ? `${from.name} sends plain HTTP and cannot sign requests for ${to.name}. A small service on ${Q.name} takes its call, checks it and makes the real request. ${helper.how}`
      : cl.what,
    why: helper ? `It keeps ${Q.name} credentials out of ${P.name}, and it offers only the operations you allow.` : c.agent ? 'A narrow tool decides what the model can do. The model chooses when to call it, never what else it may reach.' : 'One place to set the timeout, the retries and the size limit.',
    setup: helper ? `Deploy ${lowerFirst(helper.name)}. Offer only the operations you need.` : cl.setup,
    owner: helper ? TARGET_TEAM : CALLER_TEAM,
    upkeep: 'Set a timeout, retry with growing pauses, and test it against each new version of the API.',
    fail: c.agent
      ? { sign: 'The agent answers from memory and never calls the tool', cause: 'The tool’s description does not say when to use it, or the tool hides its errors.', fix: 'Describe when to use it, and return errors the model can read.' }
      : { sign: 'Timeouts under load, or the same change made twice', cause: 'There is no timeout, or retries repeat a call that is not safe to repeat.', fix: 'Set a timeout, and send a request ID so that a repeat does no harm.' },
    sources: helper ? [helper.source, ...(from.id === 'sap-joule' ? [D.jouleMcp] : [])] : cl.sources,
  })

  layers.push(
    keyless
      ? {
          id: 'secret',
          role: 'What has to be kept secret',
          name: 'Nothing to store',
          side: 'from',
          need: 'none',
          what: 'The identity is proved with a token that lives for minutes or hours, so there is no password or key to keep.',
          why: 'A key that does not exist cannot leak, expire on a weekend or be copied into a chat.',
          owner: SECURITY_TEAM,
          upkeep: 'Nothing to rotate. Block the creation of long-lived keys, so that nobody adds one later.',
          fail: { sign: 'It works on a laptop but not in production', cause: 'A forgotten key in the environment is used in place of the identity.', fix: 'Remove the key from the environment and the code.' },
          sources: route?.sources ?? [from.doc],
        }
      : {
          id: 'secret',
          role: 'What has to be kept secret',
          name: secret.name,
          side: 'from',
          need: 'add',
          what: `${secret.what} Keep it in ${vault.name}. ${vault.how}`,
          why: 'Whoever holds it can call the target from anywhere, so it must never be in code, a ticket or a prompt.',
          setup: `Put the ${lowerFirst(secret.name)} in ${vault.name}.`,
          owner: SECURITY_TEAM,
          upkeep: 'Rotate it every 90 days with two valid at once: add the new one, switch, then remove the old one. Set an alert before it expires.',
          fail: { sign: secret.sign, cause: 'It expired, or it was rotated on one side only.', fix: `Put the current one in ${vault.name}, and restart whatever keeps a copy in memory.` },
          sources: [vault.source, secret.source].filter((x): x is DocLink => !!x),
        },
  )

  layers.push(
    isPrivate && !connector
      ? {
          id: 'egress',
          role: 'The way out of the caller’s network',
          name: c.egress!.name,
          side: 'from',
          need: c.egress!.inside ? 'have' : 'add',
          what: c.egress!.how,
          why: 'Without it, a managed service calls from the vendor’s own network and cannot see a private address.',
          setup: c.egress!.inside ? 'Allow the target’s address and port in the outbound firewall rules.' : `Set up the private way out: ${lowerFirst(c.egress!.name)}.`,
          owner: NETWORK_TEAM,
          upkeep: 'Watch for free addresses in the subnet, and keep outbound rules to the ports in use.',
          fail: { sign: 'The call hangs, then times out', cause: 'No route or firewall rule leads to the target’s private address.', fix: 'Test the address and port from the same subnet, then add the missing route or rule.' },
          sources: [c.egress!.doc],
        }
      : connector
        ? {
            id: 'egress',
            role: 'The way out of the caller’s network',
            name: 'BTP destination, on-premise type',
            side: 'from',
            need: 'add',
            what: 'The destination holds the virtual host name of the SAP system and the way to sign in. The caller refers to it by name.',
            why: 'Addresses and sign-in stay out of the code, and test and production can differ.',
            setup: 'Create a destination with proxy type OnPremise and the virtual host from Cloud Connector.',
            owner: 'SAP BTP administrator',
            upkeep: 'Test it after each change in the SAP system or in Cloud Connector.',
            fail: { sign: 'Destination not found, or 503 from the connectivity proxy', cause: 'The name or location ID does not match Cloud Connector.', fix: 'Compare the location ID and virtual host on both sides.' },
            sources: [D.btpDest],
          }
        : {
            id: 'egress',
            role: 'The way out of the caller’s network',
            name: 'Ordinary internet access',
            side: 'from',
            need: 'have',
            what: `${from.name} can reach public addresses already. If the target allows only known addresses, give the caller a fixed outbound address first.`,
            why: 'An address on an allow list is a second check. It never replaces the sign-in.',
            owner: NETWORK_TEAM,
            upkeep: 'Tell the target’s team before the outbound address changes.',
            fail: { sign: '403, or a connection reset, from one environment only', cause: 'The outbound address changed and is not on the target’s allow list.', fix: 'Send traffic through one fixed address and add it to the list.' },
            sources: from.platform === 'gcp' ? [D.natRun] : [from.doc],
          },
  )

  layers.push(
    connector
      ? {
          id: 'link',
          role: 'The path between the two',
          name: 'SAP Cloud Connector tunnel',
          side: 'between',
          need: 'add',
          what: 'An agent in the SAP network opens an encrypted tunnel outwards to BTP. No inbound port is opened, and only the paths you list can be called.',
          why: 'The SAP system stays off the internet.',
          setup: 'Install Cloud Connector near the SAP system, link it to your subaccount and list the allowed paths.',
          owner: 'SAP Basis team',
          upkeep: 'Run two for high availability, install updates, and renew its certificates in time.',
          fail: { sign: '403 Forbidden from Cloud Connector', cause: 'The path is not in the list of allowed resources.', fix: 'Add the exact service path, not the whole server.' },
          sources: [D.cloudConnector, D.propagation],
        }
      : isPrivate && line
        ? {
            id: 'link',
            role: 'The path between the two',
            name: line.name,
            side: 'between',
            need: 'add',
            what: line.what,
            why: 'The traffic has private addresses at both ends and never needs a public one.',
            setup: line.setup,
            owner: NETWORK_TEAM,
            upkeep: 'Keep two tunnels or lines, watch their state and the data they carry, and agree address ranges before anyone adds a network.',
            fail: { sign: 'Everything on this path fails at the same moment', cause: 'The tunnel or line is down, or its routes were withdrawn.', fix: 'Check the tunnel and the BGP session, and move to the second path.' },
            sources: line.sources,
          }
        : {
            id: 'link',
            role: 'The path between the two',
            name: isPrivate || sameCloud(from, to) ? `${P.name}’s own network` : 'Public internet with TLS',
            side: 'between',
            need: 'have',
            what: sameCloud(from, to) ? `Both ends are on ${P.name}, so there are no networks to join.` : 'The call crosses the internet encrypted with TLS 1.2 or later. For many integrations that is enough, as long as the sign-in is strong.',
            why: sameCloud(from, to) ? 'Fewer parts to run, and no charge for a line between clouds.' : 'There is nothing to build or to keep running. Your policy may still ask for a private path for sensitive data.',
            owner: NETWORK_TEAM,
            upkeep: sameCloud(from, to) ? 'Keep both in one region, for speed and cost.' : 'Never turn off certificate checks. Watch the cost of data leaving the cloud.',
            fail: { sign: 'Slow or failing calls while both sides look healthy', cause: 'Name lookup, a proxy or the network between them.', fix: 'Compare the time from another network, then retry with growing pauses.' },
            sources: [],
          },
  )

  layers.push(
    isPrivate && !connector
      ? {
          id: 'entry',
          role: 'The door into the target',
          name: t.privately!.name,
          side: 'to',
          need: 'add',
          what: t.privately!.how,
          why: 'The target can then refuse all public traffic.',
          setup: `Set up ${lowerFirst(t.privately!.name)}. Then make its name resolve to the private address from the caller’s side.`,
          owner: t.place === 'net' ? TARGET_TEAM : NETWORK_TEAM,
          upkeep: 'Keep the DNS records with the endpoint. Turn off public access once the private path works.',
          fail: { sign: 'The name resolves to a public address, and the call is refused', cause: 'The caller’s DNS does not know the private zone.', fix: 'Forward that name to a resolver in the target’s network.' },
          sources: [t.privately!.doc],
        }
      : connector
        ? {
            id: 'entry',
            role: 'The door into the target',
            name: 'Allowed paths in Cloud Connector',
            side: 'to',
            need: 'add',
            what: 'A virtual host stands for the real SAP server. Each service path is allowed one by one.',
            why: 'A caller with a valid user still reaches only the services on the list.',
            setup: 'Map a virtual host to the SAP server and allow one service path.',
            owner: 'SAP Basis team',
            upkeep: 'Review the list with each release, and remove paths nobody calls.',
            fail: { sign: '404, or an empty service list', cause: 'The OData service is not active in the SAP gateway.', fix: 'Activate the service in the gateway, then test its metadata address.' },
            sources: [D.cloudConnector],
          }
        : {
            id: 'entry',
            role: 'The door into the target',
            name: t.place === 'net' ? (/HTTP/.test(t.protocol) ? 'HTTPS gateway in front' : 'Public address with an allow list') : t.trust === 'infor' ? 'Infor OS API Gateway' : t.trust === 's4cloud' ? 'S/4HANA Cloud API address' : helper ? 'Public HTTPS address of the helper' : 'Public HTTPS endpoint',
            side: 'to',
            need: t.place === 'net' ? 'add' : 'have',
            what:
              t.place === 'net'
                ? /HTTP/.test(t.protocol)
                  ? 'Put a gateway or load balancer in front, with TLS and a check of the token. Never give the system itself a public address.'
                  : 'The database needs a public address that accepts only the caller’s fixed address, over TLS. A private network is the better choice here.'
                : t.trust === 'infor'
                  ? 'Every outside call goes through Infor’s gateway, which checks the token, applies limits and passes the call on.'
                  : `${helper ? 'The helper' : to.name} answers on a public address. Every request must be signed or carry a token.`,
            why: 'One known door can be limited, logged and closed.',
            setup: t.place === 'net' ? 'Put a gateway with TLS in front and allow only the caller.' : undefined,
            owner: TARGET_TEAM,
            upkeep: 'Set a rate limit for each caller. Add conditions, such as the caller’s address, where the platform offers them.',
            fail: { sign: '429 Too Many Requests', cause: 'The caller passed the rate limit or quota.', fix: 'Slow down, honour the Retry-After header, and ask for a higher limit only if you need it.' },
            sources: t.trust === 'infor' ? [D.ionapi] : [to.doc],
          },
  )

  layers.push(
    push
      ? {
          id: 'trust',
          role: 'Why the target believes the caller',
          name: c.proof!.name,
          side: 'to',
          need: 'add',
          what: c.proof!.how,
          why: 'The address is public, so anyone can send to it. The check tells a real message from a fake one.',
          setup: 'Turn on the signed token or signature, and check it before reading the message.',
          owner: TARGET_TEAM,
          upkeep: 'Fetch the signing keys from the vendor’s address; never copy them into the code.',
          fail: { sign: 'The same message comes back again and again', cause: 'The receiver answers with an error, so the sender retries.', fix: 'Check the token’s audience, and answer 2xx as soon as the message is stored.' },
          sources: [c.proof!.doc],
        }
      : native
        ? {
            id: 'trust',
            role: 'Why the target believes the caller',
            name: `${P.name}’s own sign-in`,
            side: 'to',
            need: 'have',
            what: `Both ends are on ${P.name}. The target knows the caller’s identity, so there is no trust to set up.`,
            why: 'This is the layer that an integration across platforms adds.',
            owner: SECURITY_TEAM,
            upkeep: 'Nothing for this pair.',
            fail: { sign: 'Access denied, although the permission is there', cause: 'The two are in different projects, accounts or tenants.', fix: 'Grant the caller’s full identity on the target, in the target’s project or account.' },
            sources: [to.accept!.permDoc ?? to.doc],
          }
        : keyless
          ? { id: 'trust', role: 'Why the target believes the caller', name: route!.name, side: 'to', need: 'add', what: route!.what, why: 'The two platforms have separate sign-in systems. This is the one place where one agrees to believe the other, and only about this caller.', setup: route!.setup, owner: SECURITY_TEAM, upkeep: 'Keep it in code and review changes to it like a password change. Name one exact subject, never a wildcard.', fail: route!.fail, sources: route!.sources }
          : {
              id: 'trust',
              role: 'Why the target believes the caller',
              name: secret.trust,
              side: 'to',
              need: 'add',
              what: `The target accepts whoever presents the ${lowerFirst(secret.name)}. It cannot tell your service from someone who copied it.`,
              why: 'With an account for each caller, you can turn one integration off without stopping the others.',
              setup: secret.setup,
              owner: TARGET_TEAM,
              upkeep: 'Keep a list of which caller uses which account, and turn off accounts with no traffic.',
              fail: { sign: secret.sign, cause: 'The account is locked, turned off or expired.', fix: 'Check the account’s state on the target before you look at the network.' },
              sources: secret.source ? [secret.source] : [to.doc],
            },
  )

  layers.push({
    id: 'permission',
    role: 'What the caller may do',
    name: permission,
    side: 'to',
    need: 'add',
    what: helper ? `The helper’s identity gets this on ${to.name}. ${from.name} itself gets nothing on ${to.name}.` : `Grant this on the one resource the caller needs, not on the whole ${isCloud(to.platform) ? 'project or account' : 'system'}.`,
    why: 'Being signed in is not the same as being allowed. This layer decides how much harm a stolen token or a confused agent can do.',
    setup: `Give ${helper ? 'the helper' : 'the caller'} this access and no more: ${lower(permission)}.`,
    owner: TARGET_TEAM,
    upkeep: 'Review it twice a year. Give reading and changing to different identities.',
    fail: { sign: denied(t.trust), cause: `The sign-in worked, but the identity has no permission on this resource.`, fix: `Grant “${permission}” on the resource. ${t.trust === 'entra' ? 'A new Azure role can take a few minutes to apply.' : 'Do not add an administrator role to test.'}` },
    sources: [t.permDoc ?? to.doc, ...(t.trust === 'entra' && to.kind === 'gemini' ? [D.keyless] : [])],
  })

  const logs = [from, to].map((s) => (s.platform === 'gcp' ? D.logGcp : s.platform === 'aws' ? D.logAws : s.platform === 'azure' ? D.logAzure : undefined)).filter((x, i, all): x is DocLink => !!x && all.indexOf(x) === i)
  layers.push({
    id: 'watch',
    role: 'How you know it works',
    name: 'Logs on both sides and one alert',
    side: 'between',
    need: 'add',
    what: `Log each call with one request ID on both sides. ${P.id === Q.id ? 'Both halves of the story then line up.' : `${P.name} shows who called; ${Q.name} shows what was allowed.`}`,
    why: `When something fails between two platforms, each team sees only its own half.`,
    setup: 'Send a request ID, log it on both sides, and alert on the error rate and on silence.',
    owner: CALLER_TEAM,
    upkeep: 'Agree who is called first at night, and test the alert twice a year.',
    fail: { sign: 'The users notice before you do', cause: 'The alert watches errors only, and a stopped caller makes no errors.', fix: 'Alert when no call has succeeded for longer than usual.' },
    sources: logs,
  })

  const p: Plan = { from, to, options: o, locked, blocked: whyBlocked(from, to), layers, snippets: [], summary: '' }
  const adds = layers.filter((l) => l.need === 'add').length
  p.summary = `${fullName(from)} calls ${helper ? `${lowerFirst(helper.name)}, which calls ` : ''}${fullName(to)} over ${isPrivate ? 'a private path' : sameCloud(from, to) ? `${P.name}’s network` : 'the internet with TLS'}, ${keyless ? 'with no stored secret' : `with a stored secret in ${vault.name}`}. You add ${adds} of the ${layers.length} layers; the rest are there already or not needed.`
  p.snippets = p.blocked || helper ? [] : snippets(p, native, push)
  return p
}

const lower = (s: string) => (/^(The|A|An|Service|Security) /.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
/** Lower case for a name in mid-sentence, unless it starts with a product name or an abbreviation. */
const lowerFirst = (s: string) => (/^(Service|Container|Virtual|Private address|Public|Internal|Cluster|Cache|Database|Key pair|Communication|App |Token|Peering|Dir|OAuth secret of)/.test(s) && !/^(Service account|Container Apps)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

const denied = (t: Trust) =>
  ({ google: '403 PERMISSION_DENIED', aws: 'AccessDenied: is not authorized to perform the action', entra: '403 AuthorizationFailed or PermissionDenied', s4cloud: '403 Forbidden from the OData service', s4onprem: '403, and a failed check in SAP transaction SU53', infor: '403 from the application behind the gateway', snowflake: 'SQL access control error: Insufficient privileges', databricks: 'PERMISSION_DENIED on the schema' })[t as string] ?? '403 Forbidden'

/** What the caller uses to make the call. */
function clientOf(from: Service, to: Service): { name: string; what: string; setup: string; sources: DocLink[] } {
  const t = to.accept!
  const model = to.kind === 'gemini' || to.id === 'other-openai' || to.id === 'other-claude'
  const business = to.group === 'Business applications'
  if (from.platform === 'gcp' && from.call!.agent) {
    if (model && to.platform !== 'gcp') {
      const azure = to.id === 'azure-gemini'
      return { name: 'LiteLLM model in ADK', what: `ADK reaches models outside Google Cloud through its LiteLLM wrapper. The rest of the agent stays the same${azure ? '. The model name is azure/ and your deployment’s name' : ''}.`, setup: `Set the agent’s model to LiteLlm with ${azure ? 'azure/ and the deployment name' : 'the vendor’s model name'}.`, sources: azure ? [D.adkLite, D.liteAzure] : [D.adkLite] }
    }
    if (business) return { name: 'Function tool, or Application Integration', what: `Write a function tool that calls one ${to.name} operation, or use ADK’s Application Integration tool with a ready-made connector where one exists.`, setup: `Write one tool for each operation, for example “read an order”, with the fields the agent may see.`, sources: [D.adkInt, D.adkMcp] }
    return { name: 'Function tool, or MCP tools', what: `Wrap the ${t.client} in a function tool, or connect the agent to an MCP server with ADK’s MCP toolset.`, setup: 'Write one tool for each operation, and return only the fields the agent needs.', sources: [D.adkMcp, D.adkInt] }
  }
  if (from.id === 'aws-agent') return { name: 'Tool behind AgentCore Gateway', what: `AgentCore Gateway offers the ${to.name} operation to the agent as an MCP tool and signs in to it for the agent. For a simple case, call the ${t.client} from the agent’s own code.`, setup: 'Add the target to a gateway and choose its outbound sign-in.', sources: [D.gateway, D.gatewayAuth] }
  if (from.id === 'azure-agent') return { name: 'MCP or function tool', what: 'A Foundry agent calls outside systems through an MCP server, or through a function that your app runs for it.', setup: 'Add the MCP server as a tool and list the operations the agent may use.', sources: [D.foundryMcp] }
  if (from.id === 'sap-joule') return { name: 'Joule skill, action or MCP server', what: `The tool reaches ${to.name} through a BTP destination. An MCP server also needs the destination property that marks it for Joule Studio.`, setup: 'Create the destination, then add the skill, action or MCP server to the agent.', sources: [D.jouleMcp, D.btpDest] }
  if (from.id === 'sap-s4private') {
    if (to.platform === 'gcp') return { name: 'ABAP SDK for Google Cloud', what: 'Google’s SDK lets an ABAP program call Google APIs with class methods. It also handles the sign-in.', setup: 'Install the SDK with transports and set up a client key.', sources: [D.abapGoogle] }
    if (to.platform === 'aws') return { name: 'AWS SDK for SAP ABAP', what: 'The AWS SDK lets an ABAP program call AWS services with class methods. It also handles the sign-in.', setup: 'Install the SDK with transports and set up a profile.', sources: [D.abapAws] }
    return { name: 'ABAP HTTP client with a destination', what: 'The program calls the API through an HTTP destination and an OAuth client profile.', setup: 'Create the HTTP destination and the OAuth client profile.', sources: [from.doc] }
  }
  if (from.id === 'sap-is') return { name: 'Adapter in an integration flow', what: `The flow’s receiver adapter calls ${to.name}, maps the message and handles errors.`, setup: `Build an integration flow with a receiver adapter for ${to.name}.`, sources: [doc('SAP Help: SAP Integration Suite', 'https://help.sap.com/docs/integration-suite')] }
  if (from.platform === 'infor') return { name: 'API suite in Infor OS API Gateway', what: 'The target is registered as a non-Infor API suite. The gateway then adds the sign-in to each call.', setup: 'Register the target’s address as an API suite and choose its sign-in.', sources: [D.ionTarget] }
  if (from.id === 'other-salesforce') return { name: 'Callout through a named credential', what: 'Apex or a flow calls the address in the named credential, and Salesforce adds the sign-in. For AWS it can sign the request too.', setup: 'Create an external credential and a named credential for the target.', sources: [D.sfCred] }
  if (from.call!.speaks === 'push') return { name: 'Push to an HTTPS address', what: `${from.name} sends each message as an HTTP POST and tries again when the answer is not a success.`, setup: 'Create the subscription or task with the receiver’s address.', sources: [from.call!.proof!.doc] }
  if (from.call!.speaks === 'http') return { name: 'HTTP step or connector', what: `${from.name} calls ${to.name} from a configured step, without code of your own.`, setup: 'Add the step, and keep the sign-in in the connection, not in the step.', sources: [from.call!.egress?.doc ?? from.doc] }
  return { name: t.client, what: `Your own code calls ${to.name} with this. The protocol is ${t.protocol}.`, setup: `Add it to the caller, with a timeout and retries: ${t.client}.`, sources: [to.doc] }
}

/* ------------------------------------------------------------------ Code for the common routes */

function snippets(p: Plan, native: boolean, push: boolean): Snippet[] {
  const { from, to, options } = p
  const idp = from.call!.idp
  const trust = to.accept!.trust
  if (native || push || options.signIn === 'key' || from.call!.speaks !== 'code') return []
  const out: Snippet[] = []
  const action = options.access === 'write' ? 's3:PutObject' : 's3:GetObject'

  if (trust === 'aws' && idp === 'google') {
    out.push({
      title: 'AWS: trust policy of the role',
      kind: 'plain',
      lines: ['{', '  "Version": "2012-10-17",', '  "Statement": [{', '    "Effect": "Allow",', '    "Principal": { "Federated": "accounts.google.com" },', '    "Action": "sts:AssumeRoleWithWebIdentity",', '    "Condition": { "StringEquals": {', '      "accounts.google.com:sub": "SERVICE_ACCOUNT_UNIQUE_ID",', '      "accounts.google.com:aud": "SERVICE_ACCOUNT_UNIQUE_ID",', '      "accounts.google.com:oaud": "aws-orders-reader"', '    } }', '  }]', '}'],
    })
    out.push({
      title: `Python: ${from.name} gets AWS credentials`,
      kind: 'python',
      lines: ['import boto3', 'from google.auth.transport.requests import Request', 'from google.oauth2 import id_token', '', 'token = id_token.fetch_id_token(Request(), "aws-orders-reader")', 'answer = boto3.client("sts", region_name="eu-west-1").assume_role_with_web_identity(', '    RoleArn="arn:aws:iam::111122223333:role/from-google",', '    RoleSessionName="from-google",', '    WebIdentityToken=token,', '    DurationSeconds=900,', ')', 'keys = answer["Credentials"]', 'session = boto3.Session(', '    aws_access_key_id=keys["AccessKeyId"],', '    aws_secret_access_key=keys["SecretAccessKey"],', '    aws_session_token=keys["SessionToken"],', '    region_name="eu-west-1",', ')', ...awsUse(to)],
    })
  }
  if (trust === 'aws' && idp === 'entra')
    out.push({
      title: `Python: ${from.name} gets AWS credentials`,
      kind: 'python',
      lines: ['import boto3', 'from azure.identity import ManagedIdentityCredential', '', 'token = ManagedIdentityCredential().get_token("api://YOUR_APP_ID/.default").token', 'answer = boto3.client("sts", region_name="eu-west-1").assume_role_with_web_identity(', '    RoleArn="arn:aws:iam::111122223333:role/from-azure",', '    RoleSessionName="from-azure",', '    WebIdentityToken=token,', '    DurationSeconds=900,', ')', 'keys = answer["Credentials"]  # these expire after 15 minutes'],
    })
  if (trust === 'entra' && (idp === 'google' || idp === 'aws')) {
    out.push({
      title: 'Entra ID: federated credential',
      kind: 'plain',
      lines: idp === 'google' ? ['{', '  "name": "from-google",', '  "issuer": "https://accounts.google.com",', '  "subject": "SERVICE_ACCOUNT_UNIQUE_ID",', '  "audiences": ["api://AzureADTokenExchange"]', '}'] : ['{', '  "name": "from-aws",', '  "issuer": "YOUR_AWS_ACCOUNT_ISSUER_URL",', '  "subject": "arn:aws:iam::111122223333:role/orders-app",', '  "audiences": ["api://AzureADTokenExchange"]', '}'],
    })
    const get =
      idp === 'google'
        ? ['from google.auth.transport.requests import Request', 'from google.oauth2 import id_token', '', '', 'def outside_token():', '    return id_token.fetch_id_token(Request(), "api://AzureADTokenExchange")']
        : ['import boto3', '', '', 'def outside_token():', '    answer = boto3.client("sts", region_name="eu-west-1").get_web_identity_token(', '        Audience=["api://AzureADTokenExchange"],', '        SigningAlgorithm="RS256",', '        DurationSeconds=300,', '    )', '    return answer["WebIdentityToken"]']
    out.push({ title: `Python: ${from.name} signs in to Azure`, kind: 'python', lines: ['from azure.identity import ClientAssertionCredential, get_bearer_token_provider', ...get, '', '', 'credential = ClientAssertionCredential("TENANT_ID", "CLIENT_ID", outside_token)', ...azureUse(to)] })
  }
  if (trust === 'google' && (idp === 'aws' || idp === 'entra'))
    out.push({
      title: 'Google Cloud: configuration file for the caller',
      kind: 'shell',
      lines: [`gcloud iam workload-identity-pools create-cred-config projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER --service-account=reader@PROJECT_ID.iam.gserviceaccount.com ${idp === 'aws' ? '--aws --enable-imdsv2' : '--azure --app-id-uri=APP_ID_URI'} --output-file=google.json`],
    })
  if (to.id === 'aws-storage' || (trust === 'aws' && to.kind === 'storage'))
    out.push({
      title: 'AWS: what the role may do',
      kind: 'plain',
      lines: ['{', '  "Version": "2012-10-17",', '  "Statement": [{', '    "Effect": "Allow",', `    "Action": "${action}",`, '    "Resource": "arn:aws:s3:::acme-orders/incoming/*"', '  }]', '}'],
    })
  return out
}

const awsUse = (to: Service) =>
  to.kind === 'storage' ? ['body = session.client("s3").get_object(Bucket="acme-orders", Key="incoming/today.csv")["Body"].read()'] : to.kind === 'gemini' ? ['bedrock = session.client("bedrock-runtime")'] : ['# Use session.client(...) for the service you call.']

const azureUse = (to: Service) =>
  to.kind === 'gemini' || to.kind === 'embeddings'
    ? ['', 'from openai import AzureOpenAI', '', 'client = AzureOpenAI(', '    azure_endpoint="https://YOUR_RESOURCE.openai.azure.com",', '    api_version="2024-10-21",', '    azure_ad_token_provider=get_bearer_token_provider(', '        credential, "https://cognitiveservices.azure.com/.default"', '    ),', ')']
    : to.kind === 'storage'
      ? ['', 'from azure.storage.blob import BlobServiceClient', '', 'blobs = BlobServiceClient("https://YOUR_ACCOUNT.blob.core.windows.net", credential)']
      : ['# Pass credential to the Azure client library you use.']

/* ------------------------------------------------------------------ Choosing a pair */

export const planFor = (fromId: string, toId: string, o?: Partial<Options>) => {
  const [from, to] = [serviceOf(fromId), serviceOf(toId)]
  if (!from?.call || !to?.accept || from.id === to.id) return undefined
  return plan(from, to, { ...DEFAULTS, ...o })
}
