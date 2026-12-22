import type { LayerId, Options } from './plan'

/**
 * Cases about the layers between two services. "Build it" chooses what goes
 * in each layer; "Find the fault" starts from what the logs say.
 */

export interface Choice {
  text: string
  /** Exactly one choice is right. */
  right?: boolean
  why: string
}

interface CaseBase {
  id: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  from: string
  to: string
  options?: Partial<Options>
  takeaway: string
}

export interface BuildCase extends CaseBase {
  group: 'Build it'
  steps: { layer: LayerId; ask: string; choices: Choice[] }[]
}

export interface FaultCase extends CaseBase {
  group: 'Find the fault'
  /** What the reader can see: log lines and test results. */
  evidence: { label: string; text: string }[]
  broken: LayerId
  /** Why the likeliest wrong layers are not it. */
  notIt: Partial<Record<LayerId, string>>
  fix: { ask: string; choices: Choice[] }
}

export type ConnectCase = BuildCase | FaultCase

/** Written with the right choice first; CONNECT_CASES puts them in another order. */
const WRITTEN: ConnectCase[] = [
  {
    id: 'build-adk-s3',
    group: 'Build it',
    level: 'Beginner',
    title: 'Let an ADK agent read reports in S3',
    brief: 'The sales team’s reports are in an S3 bucket. Your ADK agent runs on Cloud Run. Security will not allow AWS access keys outside AWS.',
    from: 'gcp-adk',
    to: 'aws-storage',
    takeaway: 'Two platforms need one agreement: AWS believes Google about this one service account. After that, it is ordinary S3 permission.',
    steps: [
      { layer: 'identity', ask: 'What should the agent run as?', choices: [{ text: 'A service account made for this agent', right: true, why: 'AWS can then name this one agent, and the logs show it.' }, { text: 'The project’s default service account', why: 'Everything else in the project that uses it could read the reports too.' }, { text: 'Your own Google account', why: 'The agent would stop working when you leave, and it would have all your access.' }] },
      { layer: 'trust', ask: 'How does AWS come to believe the agent?', choices: [{ text: 'An IAM role that trusts the service account’s unique ID', right: true, why: 'The agent swaps a Google token for AWS credentials that expire.' }, { text: 'An IAM user’s access key in Secret Manager', why: 'That is a long-lived AWS key outside AWS, which security has ruled out.' }, { text: 'A bucket policy that allows Google’s addresses', why: 'Every Google Cloud customer shares those addresses.' }] },
      { layer: 'permission', ask: 'What may the role do?', choices: [{ text: 's3:GetObject on reports/* and s3:ListBucket on the bucket', right: true, why: 'It can find and read the reports, and nothing else.' }, { text: 's3:* on the bucket', why: 'A confused agent could delete the reports.' }, { text: 'The AmazonS3FullAccess policy', why: 'It opens every bucket in the account.' }] },
      { layer: 'client', ask: 'How does the model get at a file?', choices: [{ text: 'A tool that takes a report name and returns its text', right: true, why: 'The model chooses the report. Your code decides what can be opened.' }, { text: 'Give the model the AWS credentials in the prompt', why: 'Prompts are logged, and the model could repeat them.' }, { text: 'A tool that runs any AWS command', why: 'Text hidden in a report could then make the agent run something else.' }] },
    ],
  },
  {
    id: 'build-run-openai',
    group: 'Build it',
    level: 'Beginner',
    title: 'Call Azure OpenAI from Cloud Run',
    brief: 'The company bought its model on Azure, and your service is on Google Cloud. The last team used an API key, and it leaked in a log.',
    from: 'gcp-run',
    to: 'azure-gemini',
    takeaway: 'With a federated credential, the Azure side trusts a Google identity. There is no key left to leak.',
    steps: [
      { layer: 'secret', ask: 'What should you store?', choices: [{ text: 'Nothing. Swap a Google token for an Entra token', right: true, why: 'A token lives for about an hour, and nobody has to rotate it.' }, { text: 'The API key, now in Secret Manager', why: 'Better than before, but it can still end up in a log.' }, { text: 'The API key in an environment variable', why: 'Anyone who can view the service can read it.' }] },
      { layer: 'trust', ask: 'What do you create in Entra ID?', choices: [{ text: 'A federated credential that names the service account’s unique ID', right: true, why: 'Entra ID then accepts Google’s token for this one service account.' }, { text: 'A guest user for the service account', why: 'Guest users are people who sign in with a browser.' }, { text: 'A client secret for an app registration', why: 'That is another key to store and rotate.' }] },
      { layer: 'permission', ask: 'Which Azure role does it need?', choices: [{ text: 'Cognitive Services OpenAI User', right: true, why: 'It may call the model, and it cannot change deployments or read keys.' }, { text: 'Contributor on the resource group', why: 'It could delete the resource or read its keys.' }, { text: 'Reader on the resource', why: 'Reader shows the settings, but it cannot call the model.' }] },
    ],
  },
  {
    id: 'build-joule-s3',
    group: 'Build it',
    level: 'Intermediate',
    title: 'Give a Joule agent files from S3',
    brief: 'Buyers ask Joule about supplier certificates. The PDFs are in S3, and SAP must not hold AWS keys.',
    from: 'sap-joule',
    to: 'aws-storage',
    takeaway: 'When the caller cannot sign for the target, put a small service on the target’s side. The caller signs in to that, and the service uses its own identity.',
    steps: [
      { layer: 'client', ask: 'S3 requests must be signed for AWS, and a BTP destination does not do that. What goes between?', choices: [{ text: 'A small MCP server on AWS that offers “read certificate”', right: true, why: 'It signs with its own IAM role, and it offers one operation.' }, { text: 'A public bucket, so nothing has to be signed', why: 'Anyone could read the certificates.' }, { text: 'An access key in the prompt of the agent', why: 'The model could repeat it, and it would be in every log.' }] },
      { layer: 'secret', ask: 'Where does the sign-in to the MCP server live?', choices: [{ text: 'In a BTP destination', right: true, why: 'The destination signs in for the agent, and administrators manage it in one place.' }, { text: 'In the agent’s instructions', why: 'Anyone who can edit or question the agent could read it.' }, { text: 'Nowhere. The server’s address is hard to guess', why: 'An address is not a secret. It appears in logs and browser histories.' }] },
      { layer: 'trust', ask: 'What does the MCP server check?', choices: [{ text: 'The token’s signature, issuer and audience', right: true, why: 'All three together prove who issued it, and that it was meant for this server.' }, { text: 'That a token is present', why: 'Any text would pass.' }, { text: 'The caller’s IP address only', why: 'Many BTP customers share the same addresses.' }] },
      { layer: 'permission', ask: 'Who gets access to the bucket?', choices: [{ text: 'The MCP server’s own IAM role, for one prefix', right: true, why: 'SAP never gets AWS access. It only gets the tool.' }, { text: 'An IAM user for each buyer', why: 'You would have to keep two lists of staff in step.' }, { text: 'The whole AWS account', why: 'Anything else in the account could then read the files.' }] },
    ],
  },
  {
    id: 'build-private-sap',
    group: 'Build it',
    level: 'Advanced',
    title: 'Reach a private SAP system from Google Cloud',
    brief: 'S/4HANA runs under RISE with SAP on AWS, with no public address. An agent on Cloud Run has to read orders, and all traffic must stay private.',
    from: 'gcp-adk',
    to: 'sap-s4private',
    options: { network: 'private' },
    takeaway: 'A private call needs three things to line up: a way out of the caller, a path between the networks, and a door at the other end. Miss one, and it times out.',
    steps: [
      { layer: 'egress', ask: 'How do calls leave Cloud Run?', choices: [{ text: 'Direct VPC egress into one of your subnets', right: true, why: 'The service gets private addresses, and your routes apply to it.' }, { text: 'Cloud NAT with a fixed public address', why: 'That is still the public internet, with a known address.' }, { text: 'Nothing is needed. Cloud Run is in your VPC', why: 'It is not, until you connect it.' }] },
      { layer: 'link', ask: 'What joins Google Cloud and the network on AWS?', choices: [{ text: 'HA VPN, later an interconnect if traffic grows', right: true, why: 'The VPN is encrypted and quick to start. SAP sets up its half on request.' }, { text: 'VPC peering between Google Cloud and AWS', why: 'Peering works inside one cloud, not between two.' }, { text: 'An S3 gateway endpoint', why: 'That leads to S3, and only from inside one VPC.' }] },
      { layer: 'secret', ask: 'SAP needs a sign-in. What do you keep, and where?', choices: [{ text: 'A technical user’s credentials in Secret Manager', right: true, why: 'Only this service can read them, and each read is logged.' }, { text: 'Your own SAP user, for the test phase', why: 'The orders would be read in your name, and test phases last.' }, { text: 'No sign-in. The network is private', why: 'Everything else on that network could then read the orders.' }] },
      { layer: 'permission', ask: 'What does the technical user get?', choices: [{ text: 'A role for one OData service, display only', right: true, why: 'Even with a leaked password, orders can only be read.' }, { text: 'SAP_ALL, until it works', why: 'It opens the whole system, and nobody removes it later.' }, { text: 'A copy of a clerk’s role', why: 'A clerk can change orders. The agent must not.' }] },
    ],
  },
  {
    id: 'build-pubsub-lambda',
    group: 'Build it',
    level: 'Intermediate',
    title: 'Start a Lambda function from Pub/Sub',
    brief: 'Orders are published on Google Cloud, and a function on AWS must handle each one. Its address will be public.',
    from: 'gcp-pubsub',
    to: 'aws-functions',
    takeaway: 'With push, the receiver does the checking. It must also expect the same message more than once.',
    steps: [
      { layer: 'trust', ask: 'How does the function know a message is real?', choices: [{ text: 'It checks the Google-signed token on each request', right: true, why: 'The signature, audience and service account email show it came from your subscription.' }, { text: 'A secret word in the address', why: 'Addresses are logged by every system they pass.' }, { text: 'It accepts JSON that looks like an order', why: 'Anyone who finds the address can write an order.' }] },
      { layer: 'client', ask: 'The function saved the order, but its answer was lost. What happens?', choices: [{ text: 'Pub/Sub sends it again, so saving twice must do no harm', right: true, why: 'Use the order number as the key, and the second save changes nothing.' }, { text: 'Nothing. Each message is sent once', why: 'Pub/Sub delivers at least once. An unanswered push comes again.' }, { text: 'The order is lost', why: 'Pub/Sub keeps it and tries again.' }] },
      { layer: 'watch', ask: 'Which alert do you set first?', choices: [{ text: 'The age of the oldest message not yet handled', right: true, why: 'It rises when the function fails, and also when nobody calls it.' }, { text: 'The number of errors in the function', why: 'A function that is never called makes no errors.' }, { text: 'An email for each order', why: 'Within a week, nobody reads them.' }] },
    ],
  },
  {
    id: 'build-infor-secret',
    group: 'Build it',
    level: 'Beginner',
    title: 'Read Infor LN from a function on AWS',
    brief: 'A Lambda function needs stock levels from Infor LN. The Infor administrator emails you an .ionapi file.',
    from: 'aws-functions',
    to: 'infor-ln',
    takeaway: 'Some targets still need a stored secret. Then the work is to keep it in one place, limit what it opens, and practise replacing it.',
    steps: [
      { layer: 'secret', ask: 'What do you do with the file?', choices: [{ text: 'Put it in Secrets Manager, delete the email, ask for a new one', right: true, why: 'The file has been in a mailbox, so replace it and keep the new one in one place.' }, { text: 'Commit it beside the code', why: 'It stays in the history for good, for everyone with access.' }, { text: 'Paste the values into environment variables', why: 'Anyone who can view the function’s settings can read them.' }] },
      { layer: 'permission', ask: 'What access should its service account have?', choices: [{ text: 'A role that can read stock', right: true, why: 'Every call runs as this account, so its role is the limit.' }, { text: 'The administrator’s own role', why: 'The function could then change or delete anything.' }, { text: 'It does not matter, the file is secret', why: 'Secrets leak. The role decides how bad that is.' }] },
      { layer: 'entry', ask: 'Where do you send the calls?', choices: [{ text: 'To Infor OS API Gateway', right: true, why: 'It checks the token and passes the call to LN.' }, { text: 'Straight to the LN database', why: 'You would go around LN’s own rules and permissions.' }, { text: 'To the web address that users open', why: 'That page is for people, not for programs.' }] },
    ],
  },

  // Find the fault
  {
    id: 'fault-subject',
    group: 'Find the fault',
    level: 'Beginner',
    title: 'It worked until the service was redeployed',
    brief: 'Cloud Run read S3 for months. A colleague deployed it again last night, and now every read fails.',
    from: 'gcp-run',
    to: 'aws-storage',
    evidence: [
      { label: 'Cloud Run log', text: 'AccessDenied when calling AssumeRoleWithWebIdentity:\nNot authorized to perform sts:AssumeRoleWithWebIdentity' },
      { label: 'The token it sent', text: 'iss: https://accounts.google.com\naud: aws-orders-reader\nsub: 104592837465019283746' },
      { label: 'Trust policy', text: 'accounts.google.com:oaud = aws-orders-reader\naccounts.google.com:sub  = 117730495860214477120' },
    ],
    broken: 'trust',
    notIt: { permission: 'S3 was never asked. The call failed one step earlier, while getting credentials.', link: 'AWS answered, so the network works.', secret: 'There is no stored secret on this route.', identity: 'Close. The identity changed, but the check that refuses it is on the AWS side.', egress: 'AWS answered, so the call got out.' },
    fix: { ask: 'The two “sub” values differ. What do you do?', choices: [{ text: 'Deploy the service with its own service account again', right: true, why: 'The new deployment runs as the default account. The trust was right all along.' }, { text: 'Remove the “sub” line from the trust policy', why: 'Any Google service account that asks for this audience could then take the role.' }, { text: 'Create an access key instead', why: 'It would hide the mistake and add a secret to look after.' }] },
    takeaway: 'Compare the token with the trust, value by value. The one that differs tells you which side changed.',
  },
  {
    id: 'fault-dns',
    group: 'Find the fault',
    level: 'Advanced',
    title: 'The private endpoint nobody reaches',
    brief: 'The VPN between Google Cloud and Azure is up, and Azure OpenAI has a private endpoint. Public access was turned off this morning.',
    from: 'gcp-run',
    to: 'azure-gemini',
    options: { network: 'private' },
    evidence: [
      { label: 'Cloud Run log', text: '403 Public access is disabled.\nPlease configure private endpoint.' },
      { label: 'Name lookup from Cloud Run', text: 'acme.openai.azure.com -> 20.232.91.180' },
      { label: 'VPN status', text: 'tunnel-1 ESTABLISHED   tunnel-2 ESTABLISHED' },
    ],
    broken: 'entry',
    notIt: { link: 'Both tunnels are up. The call simply never used them.', permission: 'The message is about the public address, not about a role.', trust: 'The request was refused before anyone looked at the token.', egress: 'The call did leave. It went to a public address, because that is what the name lookup gave.' },
    fix: { ask: 'The name gives a public address. What do you do?', choices: [{ text: 'Forward the name to a DNS resolver in the Azure network', right: true, why: 'It answers with the endpoint’s private address, and the call then takes the VPN.' }, { text: 'Turn public access on again', why: 'It works, and it undoes the reason for the private endpoint.' }, { text: 'Put the private address in the code', why: 'The TLS certificate is for the name, not for the address, and the address can change.' }] },
    takeaway: 'A private endpoint is an address and a name. When the name still gives a public address, the private path is never used.',
  },
  {
    id: 'fault-role',
    group: 'Find the fault',
    level: 'Beginner',
    title: 'Signed in, and still refused',
    brief: 'You set up a federated credential from Google Cloud to Azure OpenAI. The token arrives, but the first call fails.',
    from: 'gcp-run',
    to: 'azure-gemini',
    evidence: [
      { label: 'Cloud Run log', text: 'Token acquired for tenant acme\n401 PermissionDenied: The principal lacks the required data action\nMicrosoft.CognitiveServices/accounts/OpenAI/deployments/chat/completions/action' },
      { label: 'Role assignments', text: 'Reader   on resource group rg-ai   to app gcp-orders' },
    ],
    broken: 'permission',
    notIt: { trust: 'Entra ID issued a token, so the trust works.', secret: 'Nothing is stored on this route.', client: 'The request reached the right API. It was understood, and refused.', entry: 'Azure answered with a clear reason, so the door is open.' },
    fix: { ask: 'Which change fixes it?', choices: [{ text: 'Assign Cognitive Services OpenAI User on the resource', right: true, why: 'It includes the action in the message. It can take a few minutes to apply.' }, { text: 'Assign Owner on the resource group', why: 'Far too much, for one kind of call.' }, { text: 'Create a new federated credential', why: 'The sign-in already works.' }] },
    takeaway: 'Being signed in and being allowed are two layers. A message that names a missing action is about the second.',
  },
  {
    id: 'fault-cloud-connector',
    group: 'Find the fault',
    level: 'Intermediate',
    title: 'The new API that only fails through BTP',
    brief: 'An integration flow reads orders from a private SAP system. Today it should read deliveries too, and that call fails.',
    from: 'sap-is',
    to: 'sap-s4private',
    evidence: [
      { label: 'Integration Suite log', text: 'HTTP 403 Forbidden\nAccess denied to resource /sap/opu/odata/sap/API_OUTBOUND_DELIVERY_SRV' },
      { label: 'The same call inside the SAP network', text: '200 OK, with the same technical user' },
      { label: 'The orders API through BTP', text: '200 OK' },
    ],
    broken: 'entry',
    notIt: { permission: 'The same user can read deliveries from inside, so the role is right.', secret: 'The orders call uses the same credentials, and it works.', link: 'The tunnel carries the orders call, so it is up.', trust: 'The same user signs in for orders without trouble.', egress: 'The destination works for orders.' },
    fix: { ask: 'What is missing?', choices: [{ text: 'The delivery path in Cloud Connector’s list', right: true, why: 'Cloud Connector passes on only the paths you allow. This one is new.' }, { text: 'Allow “/” with all sub-paths', why: 'Every service in the SAP system would then be open to BTP.' }, { text: 'Open the SAP port in the firewall', why: 'The tunnel exists so that you do not have to.' }] },
    takeaway: 'When it works inside and fails through the tunnel, look at what the tunnel lets through.',
  },
  {
    id: 'fault-timeout',
    group: 'Find the fault',
    level: 'Intermediate',
    title: 'A call that hangs for thirty seconds',
    brief: 'A new Lambda function should read SAP in a private network. A test server in the same VPC reads it without trouble.',
    from: 'aws-functions',
    to: 'sap-s4private',
    options: { network: 'private' },
    evidence: [
      { label: 'Lambda log', text: 'Connecting to 10.40.2.15:44300\nTask timed out after 30.00 seconds' },
      { label: 'The same call from a test server in the VPC', text: '200 OK in 180 ms' },
      { label: 'Function settings', text: 'VPC: none' },
    ],
    broken: 'egress',
    notIt: { link: 'The test server uses the same path, and it works.', entry: 'SAP answers the test server at that address.', permission: 'A refusal comes back quickly. A timeout means nobody answered.', trust: 'The call never got as far as signing in.', secret: 'A wrong password gives an error at once.' },
    fix: { ask: 'What does the function need?', choices: [{ text: 'To be attached to the VPC’s private subnets', right: true, why: 'It then has a private address, and it uses the same routes as the test server.' }, { text: 'A longer timeout', why: 'It would wait longer for an answer that cannot come.' }, { text: 'A public address on the SAP system', why: 'It would open the ERP to the internet, to avoid one setting.' }] },
    takeaway: 'An error means someone answered. A timeout means nobody did, so look at the network first.',
  },
  {
    id: 'fault-expired',
    group: 'Find the fault',
    level: 'Beginner',
    title: 'Everything stopped at midnight',
    brief: 'A logic app has created ServiceNow tickets for a year. Since midnight, not one has arrived. Nobody changed anything.',
    from: 'azure-workflows',
    to: 'other-servicenow',
    options: { access: 'write' },
    evidence: [
      { label: 'Logic app run', text: 'POST /oauth_token.do -> 401\n{"error":"invalid_client"}' },
      { label: 'Change log', text: 'No deployments in the last 21 days' },
      { label: 'ServiceNow status page', text: 'All services operational' },
    ],
    broken: 'secret',
    notIt: { permission: 'The call for a token failed. No ticket was ever tried.', link: 'ServiceNow answered with 401, so it can be reached.', client: 'The step has not changed, and it worked yesterday.', trust: 'Close. The OAuth client is still there. What it was given is no longer valid.', entry: 'The address answered.' },
    fix: { ask: 'The client secret expired. What do you do?', choices: [{ text: 'Create a new one, store it, and set an alert before it expires', right: true, why: 'It works again today, and it will not surprise you next year.' }, { text: 'Create one that never expires', why: 'If it leaks, it stays useful to a thief for ever.' }, { text: 'Use an administrator’s username and password', why: 'It would run with far too much access, until that person changes the password.' }] },
    takeaway: 'When nothing changed and everything stopped at a round hour, look for something that expired.',
  },
  {
    id: 'fault-s3-endpoint',
    group: 'Find the fault',
    level: 'Advanced',
    title: 'The free S3 endpoint that does not help',
    brief: 'A server in your data centre reaches AWS over a VPN. To keep S3 traffic private, the team added a gateway endpoint to the VPC.',
    from: 'other-onprem',
    to: 'aws-storage',
    options: { network: 'private' },
    evidence: [
      { label: 'Server log', text: 'Connect timeout on endpoint URL: https://acme-orders.s3.eu-west-1.amazonaws.com' },
      { label: 'The same call from an EC2 instance in the VPC', text: '200 OK' },
      { label: 'VPC endpoints', text: 'com.amazonaws.eu-west-1.s3   type: Gateway   available' },
    ],
    broken: 'entry',
    notIt: { link: 'The VPN works for the servers in the VPC. The problem is what stands behind it.', permission: 'S3 never answered, so no permission was checked.', trust: 'The call never got as far as signing in.', egress: 'The server’s traffic does reach the VPC.' },
    fix: { ask: 'What do you add?', choices: [{ text: 'An S3 interface endpoint, and use its DNS name', right: true, why: 'It has private addresses that can be reached over the VPN. It costs a little; the gateway type is free.' }, { text: 'A second gateway endpoint in another subnet', why: 'A gateway endpoint serves only traffic that starts inside the VPC, however many you add.' }, { text: 'A route on the VPN to the gateway endpoint', why: 'A gateway endpoint has no address that a route could lead to from outside.' }] },
    takeaway: 'Two endpoints share a name and work differently. From outside the VPC, only the interface type can be reached.',
  },
  {
    id: 'fault-old-key',
    group: 'Find the fault',
    level: 'Intermediate',
    title: 'The key you deleted is still in use',
    brief: 'You moved a service from an API key to workload identity for the Claude API. All was well for a week. Then you deleted the old key, and the service broke.',
    from: 'gcp-run',
    to: 'other-claude',
    evidence: [
      { label: 'Service log', text: '401 authentication_error: invalid x-api-key' },
      { label: 'Federation rule', text: 'No tokens requested in the last 7 days' },
      { label: 'Service variables', text: 'ANTHROPIC_API_KEY=(set)' },
    ],
    broken: 'secret',
    notIt: { trust: 'The rule was never used, so it cannot be what refuses the call.', permission: 'The sign-in failed. What it may do was never asked.', client: 'The SDK is right. It follows its order: a key first, then federation.', identity: 'The service account is fine. It was never used here.' },
    fix: { ask: 'What do you change?', choices: [{ text: 'Remove the ANTHROPIC_API_KEY variable and deploy again', right: true, why: 'With no key set, the SDK uses workload identity.' }, { text: 'Create a new API key', why: 'It would run, and you would be back where you started.' }, { text: 'Write the federation rule again', why: 'Nothing has used it yet, so nothing is wrong with it.' }] },
    takeaway: 'After moving to keyless sign-in, check that the new way is being used before you delete the old one.',
  },
]

/** Moves the choices round by an amount that depends on the question, so the order is mixed but never changes. */
function mixed(ask: string, choices: Choice[]): Choice[] {
  const sum = [...ask].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7)
  const by = sum % choices.length
  return [...choices.slice(by), ...choices.slice(0, by)]
}

export const CONNECT_CASES: ConnectCase[] = WRITTEN.map((c) => (c.group === 'Build it' ? { ...c, steps: c.steps.map((s) => ({ ...s, choices: mixed(s.ask, s.choices) })) } : { ...c, fix: { ...c.fix, choices: mixed(c.fix.ask, c.fix.choices) } }))
