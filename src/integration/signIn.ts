import type { Wire } from '../lib/trace'
import { needsHelper, sameCloud, sameSuite, vaultOf } from './plan'
import type { Plan } from './plan'
import { platformOf } from './services'
import type { Service } from './services'

/**
 * How a caller proves itself on one route: the token it starts with, the
 * swap for something the target accepts, and the lines this adds to the
 * request. Tokens are shown decoded or shortened; the values are samples.
 */

const EXP = '"exp": 1766484000'
const FORM = 'Content-Type: application/x-www-form-urlencoded'
const TOKEN_EXCHANGE = 'grant_type=urn:ietf:params:oauth:grant-type:token-exchange'
const answer = (token: string, seconds: number) => ['{', `  "access_token": "${token}",`, '  "token_type": "Bearer",', `  "expires_in": ${seconds}`, '}']

const ok = (w: Omit<Wire, 'tone'>): Wire => ({ tone: 'ok', ...w })
const ask = (from: string, to: string, lines: string[], how = 'HTTPS'): Wire => ({ tag: 'Request', from, to, lines, sealed: how !== 'HTTP, inside the platform', how, tone: 'info' })
const reply = (from: string, to: string, lines: string[], code = '200 OK', how = 'HTTPS'): Wire => ok({ tag: 'Answer', from, to, lines, code, sealed: how !== 'HTTP, inside the platform', how })
const inside = (who: string, tag: string, lines: string[], code?: string): Wire => ok({ tag, from: who, to: who, lines, code })

const LOCAL = 'HTTP, inside the platform'

/** The audience the outside token is made for, by the platform that will check it. */
function audience(p: Plan) {
  switch (p.to.accept!.trust) {
    case 'aws':
      return 'aws-orders-reader'
    case 'google':
      return '//iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER'
    case 'entra':
      return 'api://AzureADTokenExchange'
    default:
      return p.to.id === 'other-claude' ? 'https://api.anthropic.com' : 'orders-api'
  }
}

/** Where the caller’s own token comes from, and what it says about it. */
export function identityWires(p: Plan, who: string, wrong = false): { wires: Wire[]; issuer: string; note: string } {
  const native = sameCloud(p.from, p.to) || sameSuite(p.from, p.to)
  const c = p.from.call!
  const keyless = p.options.signIn === 'keyless'
  const aud = audience(p)
  const claims = (iss: string, sub: string) => ['The token, decoded:', '{', `  "iss": "${iss}",`, `  "sub": "${wrong ? 'the platform’s default identity' : sub}",`, `  "aud": "${aud}",`, `  ${EXP}`, '}']
  const stored = !keyless && !native
  switch (c.idp) {
    case 'google': {
      const path = keyless && !native ? `identity?audience=${encodeURIComponent(aud)}` : 'token'
      return {
        issuer: 'Google metadata server',
        note: 'The metadata server answers only from inside the service itself.',
        wires: [
          ask(who, 'Google metadata server', [`GET /computeMetadata/v1/instance/service-accounts/default/${path} HTTP/1.1`, 'Host: metadata.google.internal', 'Metadata-Flavor: Google'], LOCAL),
          reply('Google metadata server', who, keyless && !native ? claims('https://accounts.google.com', '112233445566778899001') : answer(wrong ? 'ya29.…(the default service account)' : 'ya29.c.b0Aa…', 3599), '200 OK', LOCAL),
        ],
      }
    }
    case 'aws':
      if (native || stored || p.to.accept!.trust === 'google' || p.to.accept!.trust === 'snowflake')
        return {
          issuer: 'AWS credential endpoint',
          note: 'The AWS SDK does this for you and fetches new credentials before the old ones expire.',
          wires: [
            ask(who, 'AWS credential endpoint', p.from.id === 'aws-gce' ? ['GET /latest/meta-data/iam/security-credentials/orders-app HTTP/1.1', 'Host: 169.254.169.254', 'X-aws-ec2-metadata-token: (from a PUT just before)'] : p.from.id === 'aws-functions' ? ['Read from the environment:', 'AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN'] : ['GET $AWS_CONTAINER_CREDENTIALS_FULL_URI', 'Authorization: (the token AWS gave the container)'], LOCAL),
            reply('AWS credential endpoint', who, ['{', `  "RoleArn": "arn:aws:iam::111122223333:role/${wrong ? 'default-role' : 'orders-app'}",`, '  "AccessKeyId": "ASIA…",', '  "SecretAccessKey": "…",', '  "Token": "IQoJb3JpZ2luX2Vj…",', '  "Expiration": "2026-12-23T15:00:00Z"', '}'], p.from.id === 'aws-functions' ? 'found' : '200 OK', LOCAL),
          ],
        }
      return {
        issuer: 'AWS STS',
        note: 'An administrator has to switch on outbound identity federation in the AWS account first.',
        wires: [
          ask(who, 'AWS STS', ['POST / HTTP/1.1', 'Host: sts.eu-west-1.amazonaws.com', 'Authorization: AWS4-HMAC-SHA256 Credential=ASIA…', FORM, '', 'Action=GetWebIdentityToken&Version=2011-06-15', `&Audience.member.1=${aud}`, '&SigningAlgorithm=RS256&DurationSeconds=300']),
          reply('AWS STS', who, claims('https://ACCOUNT_ISSUER_ID.tokens.sts.global.api.aws', 'arn:aws:iam::111122223333:role/orders-app')),
        ],
      }
    case 'entra': {
      const resource = native && p.to.kind === 'storage' ? 'https://storage.azure.com' : native ? 'https://TARGET_AUDIENCE' : keyless ? 'api://YOUR_APP_ID' : 'https://vault.azure.net'
      const vm = p.from.id === 'azure-gce'
      const got = { issuer: 'Azure identity endpoint', note: 'The Azure Identity library finds this address by itself.' }
      return {
        ...got,
        wires: [
          ask(who, got.issuer, vm ? [`GET /metadata/identity/oauth2/token?api-version=2018-02-01&resource=${resource} HTTP/1.1`, 'Host: 169.254.169.254', 'Metadata: true'] : [`GET $IDENTITY_ENDPOINT?api-version=2019-08-01&resource=${resource}`, 'X-IDENTITY-HEADER: (a value only this app has)'], LOCAL),
          reply(got.issuer, who, ['The token, decoded:', '{', '  "iss": "https://sts.windows.net/TENANT_ID/",', `  "sub": "${wrong ? 'another managed identity' : 'OBJECT_ID_OF_THE_IDENTITY'}",`, `  "aud": "${resource}",`, `  ${EXP}`, '}'], '200 OK', LOCAL),
        ],
      }
    }
    case 'github':
      return {
        issuer: 'GitHub token service',
        note: 'The job needs “id-token: write” in its permissions, or this address is not there.',
        wires: [
          ask(who, 'GitHub token service', [`GET $ACTIONS_ID_TOKEN_REQUEST_URL&audience=${encodeURIComponent(aud)}`, 'Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN']),
          reply('GitHub token service', who, claims('https://token.actions.githubusercontent.com', 'repo:acme/orders:environment:production')),
        ],
      }
    case 'onprem':
      if (keyless && p.to.accept!.trust === 'entra')
        return {
          issuer: 'Azure Arc agent',
          note: 'The first call answers 401 and names a file. Only an app that may read that file gets the token.',
          wires: [
            ask(who, 'Azure Arc agent', ['GET /metadata/identity/oauth2/token?api-version=2020-06-01&resource=https://TARGET_AUDIENCE HTTP/1.1', 'Host: localhost:40342', 'Metadata: true', 'Authorization: Basic (content of the file)'], LOCAL),
            reply('Azure Arc agent', who, answer('eyJ0eXAi…', 86399), '200 OK', LOCAL),
          ],
        }
      return { issuer: who, note: 'The private key stays on the server, best in a hardware module.', wires: [inside(who, 'Certificate', [`Subject: CN=${wrong ? 'default-host' : 'orders-app'}, O=Acme`, 'Issuer:  CN=Acme Issuing CA', 'Valid:   2026-11-01 to 2027-01-30'], 'valid')] }
    case 'snowflake':
      return { issuer: who, note: 'DESCRIBE INTEGRATION shows both values. The other cloud has to trust exactly these.', wires: [inside(who, 'Identity', ['DESCRIBE INTEGRATION orders_stage;', '', `STORAGE_AWS_IAM_USER_ARN  or the matching Google or Azure value: ${wrong ? 'not the one in the trust' : 'SNOWFLAKE_IDENTITY'}`, 'STORAGE_AWS_EXTERNAL_ID   ACME_SFCRole=2_…'])] }
    case 'abap':
      return { issuer: who, note: 'The profile is chosen by a key in the program, so test and production can differ.', wires: [inside(who, 'Identity', ['Client profile:  ORDERS', `Runs as:         ${wrong ? 'the default profile' : p.from.call!.runsAs}`, 'System, client:  S4P, 100'])] }
    default: {
      const vault = vaultOf(p.from).name
      return { issuer: who, note: `The connection is set up once in ${platformOf(p.from.platform).name}, and the caller refers to it by name.`, wires: [inside(who, 'Identity', ['Connection:  ORDERS_TARGET', `Runs as:     ${wrong ? 'a connection meant for testing' : p.from.call!.runsAs}`, `Sign-in in:  ${vault}`])] }
    }
  }
}

/** Reading the stored secret from its vault. */
export function secretWires(p: Plan, who: string): { wires: Wire[]; vault: string } {
  const vault = vaultOf(p.from).name
  const from = (lines: string[], code = '200 OK', res = ['{ "…": "(the secret; never log this answer)" }']) => ({ vault, wires: [ask(who, vault, lines), reply(vault, who, res, code)] })
  if (p.from.platform === 'gcp') return from(['GET /v1/projects/PROJECT_ID/secrets/orders-target/versions/latest:access HTTP/1.1', 'Host: secretmanager.googleapis.com', 'Authorization: Bearer ya29.c.b0Aa…'], '200 OK', ['{', '  "name": "projects/123456789/secrets/orders-target/versions/3",', '  "payload": { "data": "(the secret, Base64)" }', '}'])
  if (p.from.platform === 'aws') return from(['POST / HTTP/1.1', 'Host: secretsmanager.eu-west-1.amazonaws.com', 'Authorization: AWS4-HMAC-SHA256 Credential=ASIA…', 'X-Amz-Target: secretsmanager.GetSecretValue', '', '{ "SecretId": "orders/target" }'], '200 OK', ['{', '  "Name": "orders/target",', '  "SecretString": "(the secret)",', '  "VersionStages": ["AWSCURRENT"]', '}'])
  if (p.from.platform === 'azure') return from(['GET /secrets/orders-target?api-version=7.4 HTTP/1.1', 'Host: acme-vault.vault.azure.net', 'Authorization: Bearer eyJ0eXAi…'], '200 OK', ['{', '  "value": "(the secret)",', '  "attributes": { "enabled": true, "exp": 1774224000 }', '}'])
  return { vault, wires: [inside(who, 'Secret', [`Read from: ${vault}`, 'Name:      ORDERS_TARGET', 'Value:     (hidden, and never written to a log)'], 'found')] }
}

export interface SignIn {
  /** The swap of one proof for another. Empty when the request itself carries the proof. */
  wires: Wire[]
  /** Who does the swap. */
  at?: string
  /** What the request carries. */
  auth: string[]
  /** Who the target sees. */
  principal: string
  /** What happens, in a sentence. */
  text: string
  lasts?: string
}

const BEARER = ['Authorization: Bearer eyJhbGci…']
const service = (to: Service) => ({ storage: 's3', files: 'elasticfilesystem', firestore: 'dynamodb', gemini: 'bedrock', embeddings: 'bedrock', bigquery: 'athena', docai: 'textract', pubsub: 'sns', tasks: 'sqs', workflows: 'states', secret: 'secretsmanager', functions: 'lambda', vectorsearch: 'aoss', agent: 'bedrock-agentcore', sql: 'rds-db', apigw: 'execute-api' })[to.kind as string] ?? (to.id === 'aws-kinesis' ? 'kinesis' : 'events')
const sigv4 = (to: Service, temporary: boolean) => [`Authorization: AWS4-HMAC-SHA256 Credential=${temporary ? 'ASIA' : 'AKIA'}…/20261223/eu-west-1/${service(to)}/aws4_request, SignedHeaders=host;x-amz-date, Signature=5b1f…`, 'X-Amz-Date: 20261223T090000Z', ...(temporary ? ['X-Amz-Security-Token: IQoJb3JpZ2luX2Vj…'] : [])]

export function signIn(p: Plan, who: string): SignIn {
  const { from, to } = p
  const trust = to.accept!.trust
  const keyless = p.options.signIn === 'keyless'
  const target = to.name
  const speaks = from.call!.speaks

  if (speaks === 'push') {
    if (from.platform === 'aws') return { wires: [], auth: ['x-amz-sns-message-type: Notification', 'x-amz-sns-topic-arn: arn:aws:sns:eu-west-1:111122223333:orders'], principal: 'The SNS topic, proved by the signature in the message', text: `There is no token. ${target} downloads the certificate named in the message, from an AWS address only, and checks the signature with it.` }
    const iss = from.platform === 'gcp' ? 'https://accounts.google.com' : 'https://login.microsoftonline.com/TENANT_ID/v2.0'
    return { wires: [], auth: ['Authorization: Bearer eyJhbGci…'], principal: from.platform === 'gcp' ? 'push@PROJECT_ID.iam.gserviceaccount.com' : 'The Event Grid subscription’s Entra application', text: `Each message carries a token signed by ${iss}. ${target} checks its signature, audience and sender before it reads the message.` }
  }

  if (needsHelper(from, to))
    return {
      at: 'Identity provider',
      wires: [ask(who, 'Identity provider', ['POST /oauth2/token HTTP/1.1', 'Host: login.example.com', FORM, '', 'grant_type=client_credentials&client_id=orders-app', '&client_secret=(from the store)&scope=orders.read']), reply('Identity provider', who, answer('eyJhbGci…', 3600))],
      auth: BEARER,
      principal: 'orders-app',
      text: `${from.name} signs in to the helper, not to ${target}. The helper uses its own identity for the second half.`,
      lasts: '1 hour',
    }

  if (sameCloud(from, to) || sameSuite(from, to)) {
    const aws = to.platform === 'aws'
    return { wires: [], auth: aws ? sigv4(to, true) : BEARER, principal: aws ? 'arn:aws:sts::111122223333:assumed-role/orders-app/session' : to.platform === 'gcp' ? 'orders-app@PROJECT_ID.iam.gserviceaccount.com' : to.platform === 'azure' ? 'The managed identity “orders-app”' : 'The caller’s Infor OS service account', text: `Both are on ${platformOf(to.platform).name}, so the caller’s own credentials are enough. No second sign-in system is involved.` }
  }

  if (from.call!.idp === 'snowflake' && keyless) {
    const where = platformOf(to.platform).name
    return { at: `${where} sign-in`, wires: [ask(who, `${where} sign-in`, ['Snowflake signs in as the identity it made for your integration', 'and asks for access to one path:', '  acme-orders/incoming/']), reply(`${where} sign-in`, who, ['Temporary credentials for that path only.'], 'granted')], auth: to.platform === 'aws' ? sigv4(to, true) : BEARER, principal: 'The identity from DESCRIBE INTEGRATION', text: `Snowflake does this itself. You only trust its identity in ${where}.`, lasts: '1 hour' }
  }

  switch (trust) {
    case 'aws': {
      if (!keyless) return { wires: [], auth: sigv4(to, false), principal: 'arn:aws:iam::111122223333:user/orders-reader', text: 'The library signs each request with the secret key. The key itself is never sent, and AWS makes the same signature to compare.' }
      const cert = from.call!.idp === 'onprem' || from.call!.idp === 'abap'
      const xml = ['<AssumeRoleWithWebIdentityResult>', '  <AssumedRoleUser><Arn>arn:aws:sts::111122223333:assumed-role/orders-reader/run-42</Arn></AssumedRoleUser>', '  <Credentials>', '    <AccessKeyId>ASIA…</AccessKeyId>', '    <SecretAccessKey>…</SecretAccessKey>', '    <SessionToken>IQoJb3JpZ2luX2Vj…</SessionToken>', '    <Expiration>2026-12-23T10:00:00Z</Expiration>', '  </Credentials>', '</AssumeRoleWithWebIdentityResult>']
      return cert
        ? {
            at: 'IAM Roles Anywhere',
            wires: [
              ask(who, 'IAM Roles Anywhere', ['POST /sessions HTTP/1.1', 'Host: rolesanywhere.eu-west-1.amazonaws.com', 'X-Amz-X509: (the server’s certificate)', 'Authorization: AWS4-X509-RSA-SHA256 Credential=…, Signature=…', '', '{ "durationSeconds": 3600,', '  "trustAnchorArn": "arn:aws:rolesanywhere:eu-west-1:111122223333:trust-anchor/…",', '  "roleArn": "arn:aws:iam::111122223333:role/orders-reader" }']),
              reply('IAM Roles Anywhere', who, ['{ "credentialSet": [{', '    "assumedRoleUser": { "arn": "arn:aws:sts::111122223333:assumed-role/orders-reader/…" },', '    "credentials": {', '      "accessKeyId": "ASIA…",', '      "sessionToken": "IQoJb3JpZ2luX2Vj…",', '      "expiration": "2026-12-23T10:00:00Z" } }] }'], '201 Created'),
            ],
            auth: sigv4(to, true),
            principal: 'arn:aws:sts::111122223333:assumed-role/orders-reader/…',
            text: `AWS checks that the certificate comes from an authority you registered, then lends the role to the caller.${from.call!.idp === 'abap' ? ' On an EC2 instance the SDK takes the instance’s role instead, and this step is not there.' : ''}`,
            lasts: '1 hour',
          }
        : {
            at: 'AWS STS',
            wires: [ask(who, 'AWS STS', ['POST / HTTP/1.1', 'Host: sts.eu-west-1.amazonaws.com', FORM, '', 'Action=AssumeRoleWithWebIdentity&Version=2011-06-15', '&RoleArn=arn:aws:iam::111122223333:role/orders-reader', '&RoleSessionName=run-42', '&WebIdentityToken=eyJhbGci…']), reply('AWS STS', who, xml)],
            auth: sigv4(to, true),
            principal: 'arn:aws:sts::111122223333:assumed-role/orders-reader/run-42',
            text: 'This request needs no AWS key: the outside token is the proof. AWS compares its issuer, audience and subject with the role’s trust policy, then lends the role to the caller.',
            lasts: '1 hour',
          }
    }
    case 'google': {
      if (!keyless)
        return { at: 'Google token service', wires: [ask(who, 'Google token service', ['POST /token HTTP/1.1', 'Host: oauth2.googleapis.com', FORM, '', 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer', '&assertion=eyJhbGci…(signed with the key from the file)']), reply('Google token service', who, answer('ya29.c.b0Aa…', 3599))], auth: ['Authorization: Bearer ya29.c.b0Aa…'], principal: 'reader@PROJECT_ID.iam.gserviceaccount.com', text: 'The library signs a small statement with the private key from the file and swaps it for an access token.', lasts: '1 hour' }
      const aws = from.call!.idp === 'aws'
      const cert = from.call!.idp === 'onprem'
      return {
        at: 'Google token service',
        wires: [
          ask(who, 'Google token service', ['POST /v1/token HTTP/1.1', `Host: ${cert ? 'sts.mtls.googleapis.com' : 'sts.googleapis.com'}`, FORM, '', TOKEN_EXCHANGE, '&audience=//iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER', '&scope=https://www.googleapis.com/auth/cloud-platform', '&requested_token_type=urn:ietf:params:oauth:token-type:access_token', `&subject_token_type=${aws ? 'urn:ietf:params:aws:token-type:aws4_request' : cert ? 'urn:ietf:params:oauth:token-type:mtls' : 'urn:ietf:params:oauth:token-type:jwt'}`, aws ? '&subject_token=(a signed GetCallerIdentity request)' : cert ? '&subject_token=(the certificate chain)' : '&subject_token=eyJhbGci…']),
          reply('Google token service', who, ['{', '  "access_token": "ya29.d.b0Aa…",', '  "issued_token_type": "urn:ietf:params:oauth:token-type:access_token",', '  "token_type": "Bearer",', '  "expires_in": 3600', '}']),
        ],
        auth: ['Authorization: Bearer ya29.d.b0Aa…'],
        principal: 'principal://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/subject/orders-app',
        text: 'Google checks the outside proof against the pool’s provider, applies your attribute mapping and condition, and returns its own access token. Some services also need a second swap, for the token of a service account.',
        lasts: '1 hour',
      }
    }
    case 'entra': {
      if (keyless && from.call!.idp === 'onprem') return { wires: [], auth: ['Authorization: Bearer eyJ0eXAi…'], principal: 'The managed identity of the Arc server', text: 'The token from the Arc agent is already an Entra token, so nothing has to be swapped.' }
      const body = keyless ? ['&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer', '&client_assertion=eyJhbGci…(the outside token)'] : ['&client_secret=(from the store)']
      return { at: 'Microsoft Entra ID', wires: [ask(who, 'Microsoft Entra ID', ['POST /TENANT_ID/oauth2/v2.0/token HTTP/1.1', 'Host: login.microsoftonline.com', FORM, '', 'grant_type=client_credentials&client_id=CLIENT_ID', `&scope=${entraScope(to)}`, ...body]), reply('Microsoft Entra ID', who, answer('eyJ0eXAi…', 3599))], auth: ['Authorization: Bearer eyJ0eXAi…'], principal: 'The Entra application “orders-app”', text: keyless ? 'The outside token takes the place of a client secret. Entra compares its issuer, subject and audience with the federated credential, then returns an access token.' : 'The client ID and secret are swapped for an access token. The secret goes only to Entra ID, never to the target.', lasts: '1 hour' }
    }
    case 'snowflake':
      return keyless ? { wires: [], auth: ['Authorization: Bearer eyJhbGci…', 'X-Snowflake-Authorization-Token-Type: WORKLOAD_IDENTITY'], principal: 'ORDERS_SVC (a service user)', text: 'The connector sends the cloud’s own proof in place of a password. Snowflake compares it with the workload identity set on the service user.' } : { wires: [], auth: ['Authorization: Bearer eyJhbGci…(signed with the private key)', 'X-Snowflake-Authorization-Token-Type: KEYPAIR_JWT'], principal: 'ORDERS_SVC (a service user)', text: 'The caller signs a short-lived token with its private key. Snowflake holds only the public key.', lasts: 'at most 1 hour' }
    case 'databricks':
      return { at: 'Databricks token service', wires: [ask(who, 'Databricks token service', ['POST /oidc/v1/token HTTP/1.1', 'Host: dbc-a1b2345c-d6e7.cloud.databricks.com', FORM, '', ...(keyless ? [TOKEN_EXCHANGE, '&client_id=SERVICE_PRINCIPAL_ID', '&subject_token=eyJhbGci…', '&subject_token_type=urn:ietf:params:oauth:token-type:jwt', '&scope=all-apis'] : ['grant_type=client_credentials&scope=all-apis', '&client_id=SERVICE_PRINCIPAL_ID&client_secret=(from the store)'])]), reply('Databricks token service', who, answer('eyJraWQi…', 3600))], auth: ['Authorization: Bearer eyJraWQi…'], principal: 'The service principal “orders-app”', text: keyless ? 'Databricks compares the outside token with the federation policy of the service principal, and returns its own token.' : 'The client ID and secret are swapped for a short-lived token.', lasts: '1 hour' }
    case 'openai':
      return keyless ? { at: 'OpenAI token service', wires: [ask(who, 'OpenAI token service', ['POST (the token address on OpenAI’s page)', FORM, '', TOKEN_EXCHANGE, '&subject_token=eyJhbGci…', '&subject_token_type=urn:ietf:params:oauth:token-type:jwt']), reply('OpenAI token service', who, ['{ "access_token": "(short-lived)", "token_type": "Bearer" }'])], auth: ['Authorization: Bearer (the short-lived token)'], principal: 'The project’s service account', text: 'OpenAI compares the outside token with the identity provider you added, and returns its own token.', lasts: 'minutes to an hour' } : { wires: [], auth: ['Authorization: Bearer sk-…'], principal: 'The project’s service account', text: 'The key goes along with every request. Whoever has it is the caller, as far as OpenAI can tell.' }
    case 'claude':
      return keyless ? { at: 'Anthropic token service', wires: [ask(who, 'Anthropic token service', ['POST /v1/oauth/token HTTP/1.1', 'Host: api.anthropic.com', 'Content-Type: application/json', '', '{', '  "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",', '  "assertion": "eyJhbGci…",', '  "federation_rule_id": "fdrl_…",', '  "organization_id": "ORGANIZATION_ID",', '  "service_account_id": "SERVICE_ACCOUNT_ID"', '}']), reply('Anthropic token service', who, ['{ "access_token": "sk-ant-oat01-…", "token_type": "Bearer" }'])], auth: ['Authorization: Bearer sk-ant-oat01-…'], principal: 'The service account in your organisation', text: 'Anthropic compares the outside token with the federation rule, and returns its own token.', lasts: 'minutes to an hour' } : { wires: [], auth: ['x-api-key: sk-ant-api03-…'], principal: 'The workspace of the key', text: 'The key goes along with every request. Whoever has it is the caller, as far as Anthropic can tell.' }
    case 'atlas':
      return { wires: [], auth: [], principal: 'orders-app (a database user)', text: keyless ? 'The driver sends the cloud’s token when it opens the connection, with the mechanism MONGODB-OIDC.' : 'The driver proves that it knows the password without sending it, with the mechanism SCRAM-SHA-256.' }
    case 'btp':
      return { at: 'SAP BTP token service', wires: [ask(who, 'SAP BTP token service', ['POST /oauth/token HTTP/1.1', 'Host: SUBDOMAIN.authentication.eu10.hana.ondemand.com', 'Authorization: Basic (client ID and secret from the service key)', FORM, '', 'grant_type=client_credentials']), reply('SAP BTP token service', who, answer('eyJhbGci…', 43199))], auth: BEARER, principal: 'The client of the service key', text: 'The client ID and secret from the service key are swapped for a token. Only the token goes to the service.', lasts: 'as set in the subaccount, often 12 hours' }
    case 's4cloud':
      return { wires: [], auth: ['Authorization: Basic (communication user and password)'], principal: 'The communication user', text: 'The communication user signs in with every request. An OAuth client or a certificate does the same job and is stronger.' }
    case 's4onprem':
      return { wires: [], auth: ['Authorization: Basic (technical user and password)'], principal: 'The technical user ORDERS_API', text: 'The technical user signs in with every request. After a few wrong passwords SAP locks the user, so stop retrying on 401.' }
    case 'sapcloud':
      return { wires: [], auth: ['Authorization: Bearer (from the application’s own token address)'], principal: 'The API user of this caller', text: `Get a token from ${target}’s token address with the stored credentials first, or send them directly where the application asks for that.` }
    case 'infor':
      return { at: 'Infor OS token service', wires: [ask(who, 'Infor OS token service', ['POST (pu + ot from the .ionapi file) HTTP/1.1', 'Authorization: Basic (ci : cs from the file)', FORM, '', 'grant_type=password', '&username=(saak from the file)&password=(sask from the file)']), reply('Infor OS token service', who, answer('eyJhbGci…', 7200))], auth: BEARER, principal: 'The Infor OS service account in the file', text: 'The file holds two pairs: one for the app and one for the service account it runs as. Both are needed for a token.', lasts: 'as set for the app' }
    case 'oauth':
      return { at: `${target} token service`, wires: [ask(who, `${target} token service`, [`POST ${to.id === 'other-salesforce' ? '/services/oauth2/token' : '/oauth_token.do'} HTTP/1.1`, `Host: ${to.id === 'other-salesforce' ? 'acme.my.salesforce.com' : 'acme.service-now.com'}`, FORM, '', 'grant_type=client_credentials', '&client_id=CLIENT_ID&client_secret=(from the store)']), reply(`${target} token service`, who, ['{ "access_token": "00D…", "token_type": "Bearer" }'])], auth: ['Authorization: Bearer 00D…'], principal: 'The integration user of this client', text: 'The client ID and secret are swapped for a token that acts as the integration user.', lasts: 'as set in the application' }
    case 'token':
      return { wires: [], auth: [`Authorization: Bearer ${to.id === 'other-slack' ? 'xoxb-…' : 'ghs_…'}`], principal: 'The installed app', text: 'The app’s token goes along with every request. What it may do was decided when the app was installed.' }
    default:
      return keyless
        ? { wires: [], auth: BEARER, principal: 'The subject of the token', text: `${target} fetches the issuer’s public keys once, then checks each token itself: signature, issuer, audience, subject and expiry.` }
        : { at: 'Identity provider', wires: [ask(who, 'Identity provider', ['POST /oauth2/token HTTP/1.1', 'Host: login.example.com', FORM, '', 'grant_type=client_credentials&client_id=orders-app', '&client_secret=(from the store)&scope=orders.read']), reply('Identity provider', who, answer('eyJhbGci…', 3600))], auth: BEARER, principal: 'orders-app', text: 'The client ID and secret are swapped for a token that your app knows how to check.', lasts: '1 hour' }
  }
}

function entraScope(to: Service) {
  if (to.id === 'other-m365') return 'https://graph.microsoft.com/.default'
  if (to.id === 'other-dynamics') return 'https://acme.crm.dynamics.com/.default'
  return { storage: 'https://storage.azure.com/.default', files: 'https://storage.azure.com/.default', gemini: 'https://cognitiveservices.azure.com/.default', embeddings: 'https://cognitiveservices.azure.com/.default', docai: 'https://cognitiveservices.azure.com/.default', secret: 'https://vault.azure.net/.default', sql: 'https://ossrdbms-aad.database.windows.net/.default', bigquery: 'https://database.windows.net/.default', vectorsearch: 'https://search.azure.com/.default', agent: 'https://ai.azure.com/.default', tasks: 'https://servicebus.azure.net/.default', firestore: 'https://acme.documents.azure.com/.default' }[to.kind as string] ?? (to.id === 'azure-eventhubs' ? 'https://eventhubs.azure.net/.default' : 'api://TARGET_APP_ID/.default')
}

/** Opening a connection to a database, which carries the sign-in in place of each request. */
export function connectLines(p: Plan): string[] {
  const { to } = p
  const keyless = p.options.signIn === 'keyless'
  const host = p.options.network === 'private' ? 'orders-db.example.internal' : 'orders-db.example.com'
  if (to.id === 'other-atlas') return ['mongodb+srv://acme.abc12.mongodb.net/shop?tls=true', keyless ? 'authMechanism=MONGODB-OIDC' : 'authMechanism=SCRAM-SHA-256', keyless ? 'token: eyJhbGci…' : 'user: orders-app, password: (from the store)']
  if (to.kind === 'files') return ['fs-0123456789abcdef0.efs.eu-west-1.amazonaws.com port=2049', 'options: tls, iam, accesspoint=fsap-0123456789abcdef0', `sign-in: ${keyless ? 'short-lived credentials of the role' : 'access key from the store'}`]
  if (to.id === 'gcp-kafka') return ['bootstrap.orders.us-central1.managedkafka.PROJECT_ID.cloud.goog:9092', 'security.protocol=SASL_SSL', keyless ? 'sasl.mechanism=OAUTHBEARER, with a short-lived token' : 'sasl.mechanism=PLAIN, with a service account key from the store']
  if (to.kind === 'memorystore') return [`rediss://${host}:6379`, keyless ? 'AUTH orders-app (a short-lived token)' : 'AUTH orders-app (from the store)']
  if (to.platform === 'sap') return [`host=${to.id === 'sap-hana' ? 'INSTANCE_ID.hana.prod-eu10.hanacloud.ondemand.com' : 'acme.eu10.hcs.cloud.sap'} port=443`, 'user=ORDERS_API password=(from the store)', 'encrypt=true sslValidateCertificate=true']
  return [`host=${host} port=${to.id === 'aws-redshift' ? 5439 : to.kind === 'bigquery' ? 1433 : 5432}`, 'dbname=shop user=orders-app', `password=(${keyless ? 'a short-lived token, not a password' : 'from the store'})`, 'sslmode=verify-full']
}
