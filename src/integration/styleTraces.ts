import type { Tone, Trace, TraceStep, Wire } from '../lib/trace'

/**
 * Step-by-step runs for the three styles that are not one call between two
 * services: a flow on an integration platform, a token exchange, and a
 * query that runs beside the data. Each can also go wrong in the ways that
 * happen most.
 */

export type TracedStyle = 'ipaas' | 'identity' | 'query'

export const TROUBLES: Record<TracedStyle, [string, string][]> = {
  ipaas: [['none', 'Nothing'], ['mapping', 'A product number is unknown'], ['down', 'SAP is down for ten minutes'], ['repeat', 'The shop sends the order twice']],
  identity: [['none', 'Nothing'], ['subject', 'The trust rule names another workload'], ['expired', 'The first token is old'], ['role', 'The role may not read the bucket']],
  query: [['none', 'Nothing'], ['role', 'The connection may not read the bucket'], ['scan', 'The query has no date filter']],
}

const json = (v: unknown) => JSON.stringify(v, null, 2).split('\n')
const wire = (tag: string, from: string, to: string, lines: string[], code?: string, tone: Tone = 'info', how?: string): Wire => ({ tag, from, to, lines, code, tone, how, sealed: from !== to })
const step = (title: string, sub: string, text: string, wires: Wire[], facts: [string, string][] = []): TraceStep => {
  const last = wires.at(-1)!
  return { title, sub, text, wires, facts, code: last.code, tone: last.tone === 'info' ? 'ok' : last.tone! }
}
const HTTPS = 'HTTPS'

/* ------------------------------------------------------------------ Integration platform */

function ipaas(trouble: string): Trace {
  const [shop, suite, table, sap] = ['Web shop', 'Integration Suite', 'Mapping table', 'SAP S/4HANA']
  const order = { id: 'WEB-1000123', customer: { id: 'C-204' }, lines: [{ sku: trouble === 'mapping' ? 'tg99' : 'tg11', qty: 2 }] }
  const body = json({ SalesOrderType: 'OR', SalesOrganization: '1710', DistributionChannel: '10', OrganizationDivision: '00', SoldToParty: '17100001', PurchaseOrderByCustomer: 'WEB-1000123', to_Item: [{ Material: 'TG11', RequestedQuantity: '2' }] })
  const steps: TraceStep[] = [
    step('The shop sends its order', 'One call, in the shop’s own format', 'The shop knows nothing about SAP. It sends the order as it has it, to the address of one integration flow.', [
      wire('Request', shop, suite, ['POST /http/orders HTTP/1.1', 'Host: acme.it-cpi001-rt.cfapps.eu10.hana.ondemand.com', 'Authorization: Bearer eyJhbGciOi…', 'Content-Type: application/json', '', ...json(order)], undefined, 'info', HTTPS),
      wire('Check', suite, suite, ['sign-in:   valid, client “web-shop”', 'role:      may send to this flow', 'body:      valid JSON'], 'Passed', 'ok'),
    ], [['Who signs in', 'The shop, with a client of its own'], ['Kept as', 'Message 7f3c9a2e in the monitor']]),
    step('The platform answers at once', 'Accepted, not finished', 'The flow stores the message first and answers. From now on the platform is responsible for it, and the shop can go on.', [
      wire('Check', suite, suite, ['stored:    message 7f3c9a2e', trouble === 'repeat' ? 'seen before: WEB-1000123, yes' : 'seen before: WEB-1000123, no'], trouble === 'repeat' ? 'A repeat' : 'New', trouble === 'repeat' ? 'warn' : 'ok'),
      wire('Answer', suite, shop, ['Content-Type: application/json', '', '{ "messageId": "7f3c9a2e" }'], '202 Accepted', 'ok', HTTPS),
    ], [['This status means', 'The message is safe here. It says nothing about SAP yet']]),
  ]
  const done = (code: string, tone: Tone, lines: string[]): Trace => ({ input: { label: 'An order from the shop', lines: json(order) }, output: { label: 'What is there afterwards', lines, code, tone }, steps })

  if (trouble === 'repeat') {
    steps.push(step('The second copy stops here', 'The flow has seen this order', 'The shop did not get the first answer in time and sent the order again. The flow finds the order number in its list and ends without calling SAP.', [wire('Check', suite, suite, ['key:       WEB-1000123', 'first seen: 4 seconds ago, message 6e2b8d10', 'action:    end the flow'], 'Completed', 'ok')], [['Without this check', 'SAP would have two orders, and the customer two parcels']]))
    return done('One order', 'ok', ['The order is in SAP once. The second message is in the monitor, marked as a repeat.'])
  }

  steps.push(step('Names are looked up', 'Customer and product numbers', 'The two systems use different numbers for the same customer and product. A table in the platform holds the pairs.', [
    wire('Query', suite, table, ['customer C-204 → SoldToParty ?', `product ${order.lines[0].sku} → Material ?`], undefined, 'info', 'Inside the platform'),
    trouble === 'mapping' ? wire('Answer', table, suite, ['C-204 → 17100001', 'tg99  → (no entry)'], 'Not found', 'bad', 'Inside the platform') : wire('Answer', table, suite, ['C-204 → 17100001', 'tg11  → TG11'], 'Found', 'ok', 'Inside the platform'),
  ], [['Who keeps the table', 'The people who create products, and not the integration team']]))
  if (trouble === 'mapping') {
    steps.push(step('The message is set aside', 'Failed, with its content and its error', 'Trying again would not help: the data itself is wrong. The platform keeps the message and tells the owner, and the other orders go on.', [
      wire('Check', suite, suite, ['message:   7f3c9a2e', 'step:      map product number', 'error:     no Material for sku tg99', 'content:   kept for 30 days'], 'Failed', 'bad'),
      wire('Alert', suite, 'Order team', ['Flow “orders to SAP”: 1 failed message', 'No Material for sku tg99 in order WEB-1000123'], 'Sent', 'warn', 'E-mail or chat'),
    ], [['What to do', 'Add the pair to the table, then send the message again from the monitor'], ['What not to do', 'Let the flow guess a product']]))
    return done('Failed', 'bad', ['No order in SAP yet. The message waits in the monitor until someone adds the product and sends it again.'])
  }

  steps.push(step('The message is translated', 'From the shop’s format to SAP’s', 'Fields get their SAP names, fixed values are added, and the shop’s order number goes along, so that a repeat can be found later.', [wire('Mapping', suite, suite, ['order.id        → PurchaseOrderByCustomer', 'customer.id     → SoldToParty', 'line.sku        → to_Item/Material', 'line.qty        → to_Item/RequestedQuantity', '(fixed) OR, 1710, 10, 00', '', ...body], 'Valid', 'ok')], [['Checked against', 'The API’s own schema, before anything is sent']]))
  if (trouble === 'down') steps.push(step('SAP does not answer', 'The platform tries again by itself', 'SAP is in its maintenance window. The message stays in the platform, and the flow tries again with pauses. The shop notices nothing.', [
    wire('Request', suite, sap, ['POST /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder HTTP/1.1', 'Host: sap-s4.virtual:44300'], undefined, 'info', 'HTTPS through the Cloud Connector'),
    wire('Answer', sap, suite, ['HTTP/1.1 503 Service Unavailable'], '503 Service Unavailable', 'bad', HTTPS),
    wire('Check', suite, suite, ['state:     Retry', 'tries:     5, over 10 minutes', 'message:   kept'], 'Retry', 'warn'),
  ], [['Delay', '10 minutes in this run'], ['Lost orders', 'None']]))
  steps.push(step('SAP creates the order', 'With SAP’s own checks', 'The flow signs in to SAP with a technical user that may create sales orders and nothing else. SAP checks price, credit and stock as it does for any order.', [
    wire('Request', suite, sap, ['POST /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder HTTP/1.1', 'Host: sap-s4.virtual:44300', 'Authorization: Bearer eyJ0eXAi…', 'X-CSRF-Token: k3J9…', 'Content-Type: application/json', '', ...body], undefined, 'info', 'HTTPS through the Cloud Connector'),
    wire('Check', sap, sap, ['user:      CPI_ORDERS', 'may:       create sales orders in 1710'], 'Allowed', 'ok'),
    wire('Answer', sap, suite, json({ d: { SalesOrder: '1000123', SoldToParty: '17100001' } }), '201 Created', 'ok', HTTPS),
  ], [['Connection', 'The Cloud Connector in your network opened it outwards; no port is open to the internet'], ['The password', 'Is stored in the platform, and not in the shop']]))
  steps.push(step('The run is closed', 'One line in the monitor', 'The flow tells the shop the SAP number and marks the message as completed. Anyone can now see what came in, what went out and how long it took.', [
    wire('Request', suite, shop, ['POST /hooks/order-created HTTP/1.1', 'Host: shop.acme.example', 'X-Signature: sha256=5b1f…', '', '{ "id": "WEB-1000123", "sapOrder": "1000123" }'], undefined, 'info', HTTPS),
    wire('Answer', shop, suite, ['(no body)'], '204 No Content', 'ok', HTTPS),
    wire('Check', suite, suite, ['message:   7f3c9a2e', `time:      ${trouble === 'down' ? '10 min 4 s' : '1.8 s'}`, 'steps:     6 of 6'], 'Completed', 'ok'),
  ]))
  return done('Completed', 'ok', ['Sales order 1000123 in SAP, linked to WEB-1000123.', trouble === 'down' ? 'It came ten minutes late, and nobody had to do anything.' : 'The shop knows the SAP number.'])
}

/* ------------------------------------------------------------------ Identity federation */

function identity(trouble: string): Trace {
  const [app, home, sts, s3] = ['Cloud Run app', 'Google Cloud identity', 'AWS STS', 'Amazon S3']
  const claims = { iss: 'https://accounts.google.com', sub: '112233445566778899001', aud: 'https://orders.acme.example', azp: '112233445566778899001', exp: trouble === 'expired' ? 1798000000 : 1798003600 }
  const steps: TraceStep[] = [
    step('The app asks who it is', 'From the platform it runs on', 'Every Cloud Run service can ask a local address for a token that says who it is. No key is stored anywhere.', [
      wire('Request', app, home, ['GET /computeMetadata/v1/instance/service-accounts/default/identity', '  ?audience=https://orders.acme.example&format=full HTTP/1.1', 'Host: metadata.google.internal', 'Metadata-Flavor: Google'], undefined, 'info', 'Inside the platform'),
      wire('Answer', home, app, ['eyJhbGciOiJSUzI1NiIs…', '', 'Decoded:', ...json(claims)], '200 OK', 'ok', 'Inside the platform'),
    ], [['Who can ask', 'Only code that runs as this service'], ['sub', 'The unique ID of the service account'], ['aud', 'For whom the token is meant']]),
  ]
  const input = { label: 'What the app wants', lines: ['Read s3://acme-orders/2026/orders.parquet', 'from a Cloud Run app, without an AWS key'] }
  const bad = trouble === 'subject' || trouble === 'expired'
  steps.push(step('It shows the token to AWS', 'And asks for a role', 'The app sends its Google token to AWS and names the role it wants. This call needs no AWS credentials: the token is the proof.', [
    wire('Request', app, sts, ['POST / HTTP/1.1', 'Host: sts.eu-west-1.amazonaws.com', 'Content-Type: application/x-www-form-urlencoded', '', 'Action=AssumeRoleWithWebIdentity', '&Version=2011-06-15', '&RoleArn=arn:aws:iam::111122223333:role/orders-reader', '&RoleSessionName=cloud-run-orders', '&WebIdentityToken=eyJhbGciOiJSUzI1NiIs…'], undefined, 'info', HTTPS),
    wire('Check', sts, sts, ['pass  signature fits Google’s public key', trouble === 'expired' ? 'FAIL  exp is in the future' : 'pass  exp is in the future', ...(trouble === 'expired' ? [] : ['pass  oaud is https://orders.acme.example', trouble === 'subject' ? 'FAIL  sub is 998877665544332211009' : 'pass  sub is 112233445566778899001'])], bad ? 'Not trusted' : 'Trusted', bad ? 'bad' : 'ok'),
  ], [['The rule', 'Is in the trust policy of the role orders-reader'], ['Checked', 'Who issued it, for whom, and which workload it names']]))
  if (bad) {
    const old = trouble === 'expired'
    steps.push(step('AWS refuses', old ? 'The token has ended' : 'The trust rule does not fit', old ? 'The app had kept its Google token for too long. It should ask for a new one just before each exchange.' : 'The token is real, but the role trusts another service account. AWS does not say which part is wrong, so compare the rule with the decoded token.', [
      wire('Answer', sts, app, old ? ['<Error>', '  <Code>ExpiredTokenException</Code>', '  <Message>Token expired</Message>', '</Error>'] : ['<Error>', '  <Code>AccessDenied</Code>', '  <Message>Not authorized to perform sts:AssumeRoleWithWebIdentity</Message>', '</Error>'], old ? '400 Bad Request' : '403 Forbidden', 'bad', HTTPS),
    ], [['Try again?', old ? 'Yes, with a fresh token' : 'No. Fix the trust policy first']]))
    return { input, output: { label: 'What the app gets', lines: ['No AWS credentials, so S3 was never called.'], code: old ? '400 Bad Request' : '403 Forbidden', tone: 'bad' }, steps }
  }
  steps.push(step('AWS hands out short-lived credentials', 'For one hour, for one role', 'The app gets a key, a secret and a session token. They stop working by themselves, so there is nothing to rotate and little to steal.', [
    wire('Answer', sts, app, json({ AssumedRoleUser: { Arn: 'arn:aws:sts::111122223333:assumed-role/orders-reader/cloud-run-orders' }, Credentials: { AccessKeyId: 'ASIA…', SecretAccessKey: '(secret)', SessionToken: 'IQoJb3JpZ2lu…', Expiration: '2026-12-23T11:00:00Z' } }), '200 OK', 'ok', 'HTTPS; AWS answers in XML unless you ask for JSON'),
  ], [['Life', '1 hour by default'], ['Kept', 'In memory, and renewed a few minutes before the end']]))
  const denied = trouble === 'role'
  steps.push(step(denied ? 'S3 refuses the read' : 'The app reads the file', denied ? 'The exchange worked; the permission is missing' : 'With a normal AWS signature', denied ? 'AWS knows who is calling, but the role has no permission for this bucket. Trust and permission are two separate things.' : 'From here on it is an ordinary AWS call. S3 does not know, and need not know, that the caller lives in another cloud.', [
    wire('Request', app, s3, ['GET /2026/orders.parquet HTTP/1.1', 'Host: acme-orders.s3.eu-west-1.amazonaws.com', 'Authorization: AWS4-HMAC-SHA256 Credential=ASIA…, Signature=5b1f…', 'X-Amz-Security-Token: IQoJb3JpZ2lu…'], undefined, 'info', HTTPS),
    wire('Check', s3, s3, ['who:   assumed-role/orders-reader/cloud-run-orders', 'needs: s3:GetObject on acme-orders/2026/*', `found: ${denied ? 'nothing' : 'allowed by the role’s policy'}`], denied ? 'Denied' : 'Allowed', denied ? 'bad' : 'ok'),
    wire('Answer', s3, app, denied ? ['<Error>', '  <Code>AccessDenied</Code>', '</Error>'] : ['Content-Length: 1048576', 'ETag: "9b2cf535f27731c9…"', '', '(the file)'], denied ? '403 Forbidden' : '200 OK', denied ? 'bad' : 'ok', HTTPS),
  ], [['In the AWS log', 'The role, and the session name cloud-run-orders'], ...(denied ? [['Fix', 'Add s3:GetObject for this prefix to the role'] as [string, string]] : [])]))
  return { input, output: { label: 'What the app gets', lines: denied ? ['Credentials, but not the file.'] : ['The file, read with credentials that end in an hour.', 'No AWS key exists that could leak.'], code: denied ? '403 Forbidden' : '200 OK', tone: denied ? 'bad' : 'ok' }, steps }
}

/* ------------------------------------------------------------------ Query where the data lives */

function query(trouble: string): Trace {
  const [person, bq, engine, role, s3] = ['Analyst', 'BigQuery', 'Omni in AWS', 'AWS role', 'Amazon S3']
  const wide = trouble === 'scan'
  const sql = ['SELECT region, SUM(amount) AS total', 'FROM aws_sales.orders', ...(wide ? [] : ["WHERE order_date >= '2026-12-01'"]), 'GROUP BY region;']
  const steps: TraceStep[] = [
    step('The analyst sends a query', 'To BigQuery, as always', 'The table looks like any other. Only its definition says that the files are in Amazon S3.', [
      wire('Query', person, bq, sql, undefined, 'info', 'HTTPS'),
      wire('Check', bq, bq, ['table:   aws_sales.orders → s3://acme-orders/orders/*', 'person:  may read this table', 'place:   aws-us-east-1'], 'Allowed', 'ok'),
    ], [['Checked here', 'What this person may see: rows and columns']]),
    step('The work goes to the data', 'To the engine in AWS', 'BigQuery plans the query and sends the plan, not the data, to its engine in the AWS region where the bucket is.', [wire('Request', bq, engine, ['run:     read, filter, sum by region', 'columns: region, amount' + (wide ? '' : ', order_date'), `filter:  ${wide ? 'none' : 'order_date >= 2026-12-01'}`], 'Started', 'ok', 'Google’s private link')], [['What moves', 'A few kilobytes']]),
  ]
  const input = { label: 'A question over files in Amazon S3', lines: sql }
  steps.push(step('The engine signs in to AWS', 'With the connection’s own role', 'The connection stands for an AWS role that trusts BigQuery. Everybody who uses this table reads the files through this one role.', [
    wire('Request', engine, role, ['Assume role: arn:aws:iam::111122223333:role/bq-omni-read', 'connection:  aws-us-east-1.s3-read'], undefined, 'info', HTTPS),
    wire('Answer', role, engine, ['Short-lived credentials'], '200 OK', 'ok', HTTPS),
  ], [['Stored keys', 'None']]))
  if (trouble === 'role') {
    steps.push(step('S3 refuses the read', 'The role has no right to the bucket', 'The analyst may read the table in BigQuery, but the role behind the connection may not read the bucket. Both are needed.', [
      wire('Request', engine, s3, ['LIST and GET s3://acme-orders/orders/*'], undefined, 'info', 'Inside AWS'),
      wire('Answer', s3, engine, ['AccessDenied: not authorized to perform s3:ListBucket'], '403 Forbidden', 'bad', 'Inside AWS'),
      wire('Answer', bq, person, ['Access Denied: the connection aws-us-east-1.s3-read', 'cannot read s3://acme-orders/orders/'], 'Failed', 'bad', HTTPS),
    ], [['Fix', 'Give the role s3:ListBucket on the bucket and s3:GetObject on its files'], ['Who can fix it', 'The owner of the AWS account, and not the analyst']]))
    return { input, output: { label: 'What the analyst sees', lines: ['An error, and no rows.'], code: 'Failed', tone: 'bad' }, steps }
  }
  steps.push(step('The files are read in place', wide ? 'All of them: ten years' : 'Only the folders of December', wide ? 'Without a date filter the engine must read every file. The answer is right, but you pay for all of it.' : 'The files are in folders by date, so the engine skips all the others. Parquet also lets it read only the three columns it needs.', [
    wire('Request', engine, s3, wide ? ['GET s3://acme-orders/orders/order_date=*', 'files:   3,650', 'columns: 2 of 24'] : ['GET s3://acme-orders/orders/order_date=2026-12-*', 'files:   23 of 3,650', 'columns: 3 of 24'], undefined, 'info', 'Inside AWS'),
    wire('Answer', s3, engine, [wide ? '412 GB' : '1.9 GB'], '200 OK', wide ? 'warn' : 'ok', 'Inside AWS'),
    wire('Work', engine, engine, ['filter, then sum by region', 'result:  5 rows'], 'Done', wide ? 'warn' : 'ok'),
  ], [['Left AWS so far', 'Nothing'], ['Size', 'Invented here, to show the difference']]))
  steps.push(step('Only the result comes back', 'Five rows between the clouds', 'The sums cross to Google Cloud and then go to the analyst. The files never left AWS.', [
    wire('Answer', engine, bq, ['region  | total', 'Asia    | 418200.00', 'Europe  | 377100.00', '… 3 more'], '5 rows', 'ok', 'Google’s private link'),
    wire('Answer', bq, person, ['5 rows', `scanned: ${wide ? '412 GB' : '1.9 GB'}`, 'moved:   less than 1 KB'], 'Done', wide ? 'warn' : 'ok', HTTPS),
  ], [['You pay for', 'The bytes scanned, and the little that moved'], ...(wide ? [['Fix', 'Filter by date, and set a limit on the bytes a query may scan'] as [string, string]] : [])]))
  return { input, output: { label: 'What the analyst gets', lines: ['Sales by region, as fresh as the files.', `Scanned: ${wide ? '412 GB. A date filter would have made it 1.9 GB.' : '1.9 GB of 412 GB.'}`], code: 'Done', tone: wide ? 'warn' : 'ok' }, steps }
}

export const styleTrace = (id: TracedStyle, trouble: string): Trace => ({ ipaas, identity, query })[id](trouble)
