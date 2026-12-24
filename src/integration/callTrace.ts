import type { Payload, Tone, Trace, TraceStep, Wire } from '../lib/trace'
import { carried, cloudOp, failure, SAMPLE } from '../platforms/wire'
import type { Exchange, Trouble } from '../platforms/wire'
import type { FlowSettings } from './engine'
import { HELPER, needsHelper, sameCloud } from './plan'
import type { Layer, LayerId, Plan } from './plan'
import { connectLines, identityWires, secretWires, signIn } from './signIn'
import { bulkOf, exchangeOf } from './wire'

/**
 * One record on its way between two services, message by message: every
 * layer of the plan, the waiting place of the chosen style, and what a
 * fault at any point does to the rest of the run.
 */

export type Fault = 'none' | Exclude<LayerId, 'watch'> | 'down' | 'busy' | 'invalid' | 'lost'

export interface CallSettings {
  style: FlowSettings['style']
  buffer: boolean
  deadLetter: boolean
  idempotent: boolean
  retries: boolean
  fault: Fault
}

export const DEFAULT_CALL: CallSettings = { style: 'api', buffer: false, deadLetter: true, idempotent: true, retries: true, fault: 'none' }

/** The parts of the picture that are not layers. */
export type Place = LayerId | 'from' | 'middle' | 'to'

/** Services that hold records, so changes or files can be loaded into them. */
export const keepsRecords = (p: Plan) => !!p.to.accept!.write && p.to.id !== 'other-slack' && p.to.id !== 'other-github' && ['Storage and databases', 'Data and analytics', 'Business applications', 'Apps and compute'].includes(p.to.group)

/** Why a style makes no sense for this pair; undefined when it does. */
export function styleProblem(p: Plan, style: CallSettings['style']): string | undefined {
  if (p.from.call!.speaks === 'push' && style !== 'events') return `${p.from.name} pushes messages, so this pair always works with events.`
  if ((style === 'cdc' || style === 'batch') && !keepsRecords(p)) return `${p.to.name} does not keep records that could be loaded, so change capture and files have nowhere to go.`
  return undefined
}

/* ------------------------------------------------------------------ Where messages wait */

interface Middle {
  name: string
  put: Exchange
  take: Exchange
  ack: Pick<Exchange, 'req' | 'code' | 'res'>
}

const plain = (what: string, req: string[], code: string, res: string[]): Exchange => ({ what, family: 'http', req, code, res })

/** The queue or topic beside the caller, so that it still works when the target or the path is down. */
function middleOfRoute(p: Plan, style: CallSettings['style']): Middle {
  const op = (cloud: 'gcp' | 'aws' | 'azure', kind: string, o: string) => cloudOp(cloud, kind, o)!(SAMPLE)
  switch (p.from.platform) {
    case 'gcp':
      return { name: 'Pub/Sub', put: op('gcp', 'pubsub', 'write'), take: op('gcp', 'pubsub', 'read'), ack: { req: ['POST /v1/projects/PROJECT_ID/subscriptions/orders-worker:acknowledge HTTP/1.1', 'Host: pubsub.googleapis.com', '', '{ "ackIds": ["RVNEUAYWLF1…"] }'], code: '200 OK', res: ['{}'] } }
    case 'aws':
      return { name: style === 'events' ? 'SNS and SQS' : 'Amazon SQS', put: style === 'events' ? op('aws', 'pubsub', 'write') : op('aws', 'tasks', 'write'), take: op('aws', 'tasks', 'read'), ack: { req: ['POST / HTTP/1.1', 'Host: sqs.eu-west-1.amazonaws.com', 'X-Amz-Target: AmazonSQS.DeleteMessage', '', '{ "QueueUrl": "https://sqs.eu-west-1.amazonaws.com/111122223333/orders",', '  "ReceiptHandle": "AQEBwJnKyrHigUMZj6…" }'], code: '200 OK', res: ['{}'] } }
    case 'azure':
      return { name: 'Service Bus', put: op('azure', 'tasks', 'write'), take: op('azure', 'tasks', 'read'), ack: { req: ['DELETE /orders/messages/1000123/7da9cfd5-… HTTP/1.1', 'Host: acme.servicebus.windows.net'], code: '200 OK', res: [] } }
    case 'sap': {
      const host = 'Host: enterprise-messaging-pubsub.cfapps.eu10.hana.ondemand.com'
      return {
        name: 'SAP Event Mesh',
        put: plain('Publish an event', ['POST /messagingrest/v1/topics/acme%2Forders%2Fcreated/messages HTTP/1.1', host, '{auth}', 'x-qos: 1', 'Content-Type: application/cloudevents+json', '', '{ "specversion": "1.0", "id": "7f3c9a2e",', '  "type": "sap.s4.beh.salesorder.v1.SalesOrder.Created.v1",', '  "source": "/default/sap.s4.beh/S4P",', '  "data": { "SalesOrder": "1000123" } }'], '204 No Content', []),
        take: plain('Take the next event', ['POST /messagingrest/v1/queues/acme%2Forders/messages/consumption HTTP/1.1', host, '{auth}', 'x-qos: 1'], '200 OK', ['x-message-id: 4711', '', '{ "id": "7f3c9a2e", "data": { "SalesOrder": "1000123" } }']),
        ack: { req: ['POST /messagingrest/v1/queues/acme%2Forders/messages/4711/acknowledgement HTTP/1.1', host], code: '204 No Content', res: [] },
      }
    }
    case 'infor':
      return { name: 'Infor ION', put: plain('Publish a business document', ['Document:    Sync.SalesOrder', 'From:        lid://infor.ln.1000', 'Message ID:  7f3c9a2e', '', '<SyncSalesOrder> … 1000123 … </SyncSalesOrder>'], 'in the outbox', ['ION picks it up on its next turn.']), take: plain('Take the next document', ['Document flow: orders to the target', 'Waiting: 1 document'], 'active', ['Sync.SalesOrder 1000123']), ack: { req: ['Document 7f3c9a2e: delivered'], code: 'done', res: ['Moved to history.'] } }
    default:
      return { name: 'Message broker', put: plain('Publish a message', ['PUBLISH exchange=orders routing-key=order.created', 'message-id: 7f3c9a2e, delivery-mode: persistent', '', '{ "order": "1000123" }'], 'confirm', ['The broker has written it to disk.']), take: plain('Take the next message', ['CONSUME queue=orders prefetch=10'], 'deliver', ['delivery-tag: 42', '{ "order": "1000123" }']), ack: { req: ['ACK delivery-tag=42'], code: 'done', res: ['Removed from the queue.'] } }
  }
}

/* ------------------------------------------------------------------ The run */

const HOST = /^Host: (.+)$/
const hostOf = (e: Exchange, p: Plan) => e.req.map((l) => HOST.exec(l)?.[1]).find(Boolean) ?? connectLines(p)[0].replace(/^(host=|mongodb\+srv:\/\/|rediss:\/\/)/, '').split(/[ /]/)[0]
const CONNECTION: Record<string, string> = { file: 'mount', kafka: 'Kafka connection' }
const isDb = (e: Exchange) => e.family === 'sql' || e.family === 'mongo' || e.family === 'redis' || e.family === 'file' || e.family === 'kafka'
const why = (l: Layer): [string, string][] => [
  ['What you see', l.fail.sign],
  ['Usual cause', l.fail.cause],
  ['Fix', l.fail.fix],
]

const HELPER_ID = 'The helper’s own identity'

/** What the sender pushes, wrapped as that service wraps it. */
function pushed(p: Plan): Exchange {
  const host = `Host: ${hostOf(exchangeOf(p.to, 'read'), p)}`
  const post = (body: string[], ...headers: string[]): Exchange => ({ what: 'Deliver the message', family: 'http', req: ['POST /messages HTTP/1.1', host, '{auth}', ...headers, '', ...body], code: '204 No Content', res: [], note: 'Any 2xx answer means “I have it”. Anything else, or silence, and it is sent again.' })
  switch (p.from.id) {
    case 'aws-pubsub':
      return { ...post(['{ "Type": "Notification",', '  "MessageId": "94f20ce6-13c5-43a0-9a9e-ca52d816e90b",', '  "TopicArn": "arn:aws:sns:eu-west-1:111122223333:orders",', '  "Message": "{\\"order\\":\\"1000123\\"}",', '  "SignatureVersion": "2",', '  "Signature": "EXAMPLEw6JRN…",', '  "SigningCertURL": "https://sns.eu-west-1.amazonaws.com/…pem" }'], 'Content-Type: text/plain; charset=UTF-8'), code: '200 OK', note: 'The first message is a SubscriptionConfirmation. Nothing else arrives until you open its address.' }
    case 'azure-pubsub':
      return { ...post(['[{ "id": "7f3c9a2e", "eventType": "order.created",', '   "subject": "orders/1000123", "data": { "order": "1000123" },', '   "eventTime": "2026-12-23T09:00:00Z", "dataVersion": "1.0" }]'], 'aeg-event-type: Notification', 'Content-Type: application/json'), code: '200 OK', note: 'Before the first event, Event Grid sends a validation event. Answer it with its validationCode.' }
    case 'gcp-tasks':
      return { ...post(['{ "order": "1000123" }'], 'X-CloudTasks-QueueName: orders', 'X-CloudTasks-TaskName: 2917360', 'X-CloudTasks-TaskRetryCount: 0', 'Content-Type: application/json'), code: '200 OK' }
    default:
      return post(['{ "message": {', '    "data": "eyJvcmRlciI6IjEwMDAxMjMifQ==",', '    "messageId": "13280042119930",', '    "attributes": { "type": "order.created" } },', '  "subscription": "projects/PROJECT_ID/subscriptions/orders-push" }'], 'Content-Type: application/json')
  }
}

export function callTrace(p: Plan, c: CallSettings): Trace {
  const { from, to } = p
  const push = from.call!.speaks === 'push'
  const style = push ? 'events' : c.style
  const direct = style === 'api' && !c.buffer
  const queued = !push && (style === 'events' || (style === 'api' && c.buffer))
  const waits = !direct
  const layer = (id: LayerId) => p.layers.find((l) => l.id === id)!
  const model = !to.accept!.write && ['gemini', 'agent', 'gcp-adk'].includes(to.kind ?? to.id) ? true : ['other-openai', 'other-claude', 'sap-aicore'].includes(to.id)
  const writes = p.options.access === 'write' || waits
  /** A repeat changes nothing: reading again, or a receiver that knows the record. */
  const safe = c.idempotent || !writes || (!to.accept!.write && !push)
  const middle = queued ? middleOfRoute(p, style) : undefined
  const helper = needsHelper(from, to) ? HELPER[to.platform]?.name.split(/, | or /)[0] : undefined
  const ex: Exchange = push ? pushed(p) : style === 'cdc' ? bulkOf(to, 'changes') : style === 'batch' ? bulkOf(to, 'file') : exchangeOf(to, writes ? 'write' : 'read')
  const sender = push || direct ? from.name : style === 'cdc' ? 'Replication tool' : style === 'batch' ? 'Load job' : 'Worker'
  /** The sender in mid-sentence, and at its start. */
  const it = sender === from.name ? sender : `the ${sender.toLowerCase()}`
  const It = it[0].toUpperCase() + it.slice(1)
  const connector = layer('link').name.startsWith('SAP Cloud Connector')
  const isPrivate = p.options.network === 'private' && !connector
  const auth = signIn(p, sender)
  const db = isDb(ex)
  const withAuth = (lines: string[]) => lines.flatMap((l) => (l === '{auth}' ? auth.auth : [l]))
  const how = carried(ex.family)
  const steps: TraceStep[] = []
  const add = (s: Omit<TraceStep, 'facts' | 'wires'> & { at: Place; facts?: [string, string][]; wires?: Wire[] }) => steps.push({ facts: [], wires: [], ...s, background: s.background ?? (queued && steps.length > 0) })
  const layered = (id: LayerId): { at: LayerId; docs: TraceStep['docs'] } => ({ at: id, docs: layer(id).sources.slice(0, 2) })
  const wire = (tag: string, a: string, b: string, lines: string[], more: Partial<Wire> = {}): Wire => ({ tag, from: a, to: b, lines: lines.length ? lines : ['(no body)'], tone: 'info', ...(a !== b ? { sealed: true, how } : {}), ...more })
  const check = (who: string, tag: string, lines: string[], code: string, tone: Tone = 'ok') => wire(tag, who, who, lines, { code, tone })

  /* ---- How it starts */

  const agent = from.call!.agent
  const event = '{ "order": "1000123", "status": "open", "due": "2026-12-21" }'
  const input: Payload = agent && direct
    ? { label: 'A question for the agent', lines: [SAMPLE.question] }
    : model && direct
      ? { label: `What ${from.name} wants to know`, lines: [SAMPLE.question] }
      : direct && !writes
        ? { label: `What ${from.name} needs`, lines: [`${ex.what}.`, `${sampleKey(to.group)}`] }
        : style === 'batch'
          ? { label: 'Yesterday’s changes', lines: ['41,667 changed orders', '1000123,open,2026-12-21', '1000124,open,2026-12-24', '…'] }
          : style === 'cdc'
            ? { label: 'A change in a table', lines: ["UPDATE orders SET status = 'open' WHERE id = '1000123';"] }
            : { label: 'A changed order', lines: [event] }

  if (push)
    add({
      title: 'A message is ready',
      sub: `${from.name} has one to deliver`,
      text: `Something published to ${from.name}. It keeps the message and will go on trying to deliver it until ${to.name} says it has it.`,
      tone: 'ok',
      code: 'Stored',
      at: 'from',
      wires: [check(from.name, 'Event', [event], 'Stored')],
      facts: [['Who publishes', 'Any of your services; they do not know who listens'], ['Kept for', 'As long as the subscription’s settings say']],
    })
  else if (style === 'cdc')
    add({
      title: 'A change is written to the log',
      sub: `In the database behind ${from.name}`,
      text: 'The database writes every insert, update and delete to its log before anything else. The replication tool reads that log, so the application does no extra work and no change is missed.',
      tone: 'ok',
      code: 'Position 5012',
      at: 'middle',
      wires: [check(from.name, 'Change log', ['position: 5012', 'operation: update, table: orders', 'before: { "id": "1000123", "status": "draft" }', 'after:  { "id": "1000123", "status": "open" }'], 'Committed')],
      facts: [['Order', 'Changes are read in the order they were made'], ['To watch', 'How far the reader is behind. The log is deleted after a while.']],
    })
  else if (style === 'batch')
    add({
      title: 'The job extracts the changes',
      sub: 'Everything since the last run, into a file',
      text: `On its schedule the job asks the database behind ${from.name} for what changed since last time and writes it to a file. The file is the waiting place: a failed load can start from it again.`,
      tone: 'ok',
      code: '41,667 rows',
      at: 'middle',
      wires: [
        check(from.name, 'Extract', ["SELECT * FROM orders WHERE changed_at >= '2026-12-22 00:00'", "                    AND changed_at <  '2026-12-23 00:00'"], '41,667 rows'),
        wire('File', from.name, 'Landing files', ['orders/2026-12-22/part-0.csv', '', 'id,status,due', '1000123,open,2026-12-21', '…'], { code: 'Written', tone: 'ok' }),
      ],
      facts: [['Window', 'A full day with a fixed start and end, so a re-run gives the same file'], ['Control total', '41,667 rows, to compare after the load']],
    })
  else if (queued && middle) {
    const [put, name] = [middle.put, middle.name]
    add({
      title: style === 'events' ? 'The event is published' : 'The call goes into the queue',
      sub: `${from.name} hands it to ${name}`,
      text: `${from.name} waits only until ${name} has stored the message. It does not know whether ${to.name} is up. The queue sits beside the caller, so it still works when the target or the path between them does not.`,
      tone: 'ok',
      code: put.code,
      at: 'middle',
      wires: [wire(style === 'events' ? 'Event' : 'Request', from.name, name, own(put.req)), wire('Answer', name, from.name, put.res, { code: put.code, tone: 'ok' })],
      facts: [['The caller now', 'Goes on with its work'], ['This status means', 'Stored. It says nothing about the target.'], ...(put.note ? ([['Good to know', put.note]] as [string, string][]) : [])],
    })
    add({
      title: 'A worker takes the message',
      sub: `From ${name}, a few at a time`,
      text: 'The worker takes the message and has a limited time to finish. Until it says “done”, the message is only hidden from other workers. If the worker dies, the message comes back.',
      tone: 'ok',
      code: middle.take.code,
      at: 'middle',
      wires: [wire('Request', 'Worker', name, own(middle.take.req)), wire('Answer', name, 'Worker', middle.take.res, { code: middle.take.code, tone: 'ok' })],
      facts: [['The worker runs as', from.call!.runsAs], ['Delivery', 'At least once, so the same message can come twice']],
    })
  } else {
    const args = writes ? '{ "order": "1000123", "status": "open" }' : agent ? '{ "status": "late" }' : '{ "order": "1000123" }'
    add({
      title: agent ? 'The agent chooses a tool' : 'The caller has work to do',
      sub: agent ? layer('client').name : `${from.name} needs ${to.name}`,
      text: agent ? 'The model reads the question and asks for a tool by name. It cannot call anything itself: the code around it makes the call, and only for tools you gave it.' : `${from.name} builds the request with ${helper ? 'its HTTP step' : layer('client').name}. It will wait for the answer, so it needs a timeout.`,
      tone: c.fault === 'client' && !helper ? 'bad' : 'ok',
      code: c.fault === 'client' && !helper ? 'Error' : undefined,
      ...layered(helper ? 'identity' : 'client'),
      ...(helper ? { at: 'from' as const } : {}),
      wires: [
        check(from.name, agent ? 'Tool call' : 'Request', agent ? ['{', `  "name": "${writes ? 'update_order' : model ? 'ask_model' : 'read_orders'}",`, `  "args": ${model ? `{ "question": "${SAMPLE.question}" }` : args}`, '}'] : [`${ex.what}`, `target: ${to.name}`, `timeout: 30 s, tries: ${c.retries ? 3 : 1}`, 'request ID: 7f3c9a2e'], c.fault === 'client' && !helper ? 'Error' : 'Ready', c.fault === 'client' && !helper ? 'bad' : 'ok'),
      ],
      facts: c.fault === 'client' && !helper ? why(layer('client')) : [['Uses', helper ? 'An HTTP step or connector' : layer('client').name], ['Request ID', '7f3c9a2e, to be found in the logs on both sides']],
    })
  }

  /* ---- Crossing from one platform to the other */

  /** Fails a step at a layer, with the target’s or the network’s own words. */
  const fault = c.fault
  let stopped: { code: string; id: Place } | undefined
  const stop = (id: LayerId, code: string, sub: string, text: string, wires: Wire[], title = layer(id).role) => {
    add({ title, sub, text, tone: 'bad', code, ...layered(id), wires, facts: [['Layer', layer(id).name], ...why(layer(id))] })
    stopped = { code, id }
  }
  const bad = (trouble: Trouble, about = 'the orders') => failure(ex.family, trouble, about)

  const cross = () => {
    if (fault === 'client' && !helper) {
      if (direct) stopped = { code: 'Error', id: 'client' }
      else stop('client', 'Error', 'The worker cannot build the call', layer('client').fail.cause, [check(sender, 'Error', [layer('client').fail.sign], 'Error', 'bad')])
      return
    }

    // Who is calling
    const who = identityWires(p, sender, fault === 'identity')
    add({
      title: 'The caller gets its identity',
      sub: fault === 'identity' ? 'It is not the one you meant' : who.issuer === sender ? from.call!.runsAs : `From the ${who.issuer.replace(/^(the )/i, '')}`,
      text: fault === 'identity' ? `This step succeeds, which is why the fault is easy to miss: ${it} gets a token, but for the wrong identity. The refusal comes later.` : `${It} runs as: ${from.call!.runsAs}. ${who.issuer === sender ? 'It already holds what proves this.' : 'It asks its own platform for proof of this. No password is involved.'}`,
      tone: fault === 'identity' ? 'warn' : 'ok',
      code: fault === 'identity' ? 'Wrong identity' : who.wires.at(-1)!.code,
      ...layered('identity'),
      wires: who.wires,
      facts: fault === 'identity' ? [['Layer', layer('identity').name], ...why(layer('identity'))] : [['Runs as', from.call!.runsAs], ['Good to know', who.note]],
    })

    // The stored secret
    if (p.options.signIn === 'key') {
      const secret = secretWires(p, sender)
      add({
        title: 'The stored secret is read',
        sub: `${layer('secret').name}, from ${secret.vault}`,
        text: fault === 'secret' ? 'The secret is there and can be read. What nobody sees at this point: it is no longer valid at the other end.' : `The secret is kept in ${secret.vault} and read when it is needed. It is the part of this route that can leak and that somebody has to renew.`,
        tone: fault === 'secret' ? 'warn' : 'ok',
        code: fault === 'secret' ? 'Out of date' : secret.wires.at(-1)!.code,
        ...layered('secret'),
        wires: secret.wires,
        facts: fault === 'secret' ? [['Layer', layer('secret').name], ...why(layer('secret'))] : [['Who renews it', layer('secret').owner], ['Never', 'In code, in a prompt or in a log']],
      })
    } else if (fault === 'secret')
      return stop('secret', '401', 'An old key gets in the way', layer('secret').fail.cause, [check(sender, 'Environment', ['An old key is set in the environment.', 'The library uses it and never asks for a token.'], '401', 'bad')])

    // The swap of tokens
    const badSignIn = fault === 'trust' || fault === 'secret' || (fault === 'identity' && !!auth.at)
    const culprit: LayerId = fault === 'secret' ? 'secret' : fault === 'identity' ? 'identity' : 'trust'
    if (auth.wires.length) {
      if (badSignIn) {
        const sign = layer(culprit === 'identity' ? 'trust' : culprit).fail.sign
        // A refused secret whose own message names 401 answers with 401.
        const code = culprit === 'secret' && sign.includes('401') ? '401 Unauthorized' : auth.at === 'AWS STS' || auth.at === 'IAM Roles Anywhere' ? '403 Forbidden' : auth.at?.startsWith('Google') || auth.at === 'Microsoft Entra ID' || auth.at?.includes('token') ? '400 Bad Request' : '401 Unauthorized'
        stop(culprit, code, `${auth.at} says no`, `${auth.at} does not accept the proof, so the call never reaches ${to.name}. Its message is about the sign-in, not about permissions.`, [auth.wires[0], { ...auth.wires[1], lines: [sign], code, tone: 'bad' }], 'The sign-in is refused')
        return
      }
      add({
        title: p.options.signIn === 'key' ? 'The secret is swapped for a token' : 'The proof is swapped for a token',
        sub: `At ${auth.at}`,
        text: auth.text,
        tone: 'ok',
        code: auth.wires[1].code,
        ...layered('trust'),
        wires: auth.wires,
        facts: [['Trust', layer('trust').name], ['Seen as', auth.principal], ...(auth.lasts ? ([['The token lasts', auth.lasts]] as [string, string][]) : []), ['In practice', 'The library keeps the token and swaps again shortly before it ends']],
      })
    }

    // The network
    const host = helper ? 'orders-tools.example.com' : hostOf(ex, p)
    const door = helper ?? (connector ? 'Cloud Connector' : to.name)
    /** Who checks the caller: Cloud Connector only looks at the path. */
    const judge = connector ? to.name : door
    const slow = 'No answer'
    if (fault === 'egress') {
      const lines = isPrivate ? [`connect ${host} (10.20.4.7), port ${db ? 5432 : 443}`, 'waiting…', 'timed out after 30 s'] : connector ? ['GET /destination-configuration/v1/destinations/ORDERS_TARGET', '404: destination not found'] : [`connect ${host}, port 443`, 'connection reset by peer']
      return stop('egress', connector ? '404 Not Found' : slow, 'The call does not get out', isPrivate ? `There is no status code, because nothing ever answered. The request never left ${it}’s network.` : layer('egress').fail.cause, [check(sender, 'Connection', lines, connector ? '404' : slow, 'bad')])
    }
    const wrongName = fault === 'entry' && isPrivate
    add({
      title: connector ? 'The destination is looked up' : 'The address is looked up',
      sub: connector ? 'BTP turns the name into an address and a sign-in' : wrongName ? 'It leads to the public address' : isPrivate ? 'It leads to a private address' : 'It leads to a public address',
      text: connector ? `The caller knows only the name of the destination. BTP answers with the virtual host, and says that the call has to go through Cloud Connector.` : wrongName ? `The name should resolve to the private endpoint. ${It}’s DNS does not know the private zone, so it gives the public address.` : isPrivate ? `The same name gives a different answer inside your network. The call leaves through: ${layer('egress').name}.` : `${It} leaves through its ordinary internet access. If the target allows only known addresses, this is where a fixed outbound address matters.`,
      tone: wrongName ? 'warn' : 'ok',
      code: connector ? '200 OK' : wrongName ? 'Public address' : 'Found',
      ...layered('egress'),
      wires: connector
        ? [wire('Request', sender, 'BTP destinations', ['GET /destination-configuration/v1/destinations/ORDERS_TARGET HTTP/1.1', 'Authorization: Bearer eyJhbGci…'], { how: 'HTTPS' }), wire('Answer', 'BTP destinations', sender, ['{ "destinationConfiguration": {', '    "Name": "ORDERS_TARGET",', '    "URL": "http://sap-s4.virtual:44300",', '    "ProxyType": "OnPremise",', '    "Authentication": "BasicAuthentication" } }'], { code: '200 OK', tone: 'ok', how: 'HTTPS' })]
        : [check(sender, 'DNS', [`${host}  →  ${isPrivate && !wrongName ? '10.20.4.7 (private)' : '203.0.113.24 (public)'}`], wrongName ? 'Public address' : 'Found', wrongName ? 'warn' : 'ok')],
      facts: [['The way out', layer('egress').name], [isPrivate ? 'From' : 'Seen from outside as', connector ? 'Nothing: the SAP system has no address on the internet' : isPrivate ? '10.8.0.12, an address in your own network' : 'One of the platform’s addresses, unless you set a fixed one']],
    })

    if (fault === 'link') {
      const lines = connector ? ['HTTP/1.1 503 Service Unavailable', 'There is no SAP Cloud Connector (SCC) connected to your subaccount', 'matching the requested tunnel.'] : isPrivate ? ['tunnel 1: down', 'tunnel 2: down', 'route to 10.20.0.0/16: withdrawn'] : ['ClientHello sent', 'no ServerHello after 10 s']
      return stop('link', connector ? '503 Service Unavailable' : slow, connector ? 'The tunnel is closed' : 'Nothing gets across', connector ? layer('link').fail.cause : 'There is no status code: the packets are lost between the two networks. Every other call on this path fails at the same moment.', [check(connector ? 'BTP connectivity' : sender, 'Connection', lines, connector ? '503' : slow, 'bad')])
    }
    add({
      title: connector ? 'Through the Cloud Connector tunnel' : isPrivate ? 'Across the private path' : 'An encrypted connection is made',
      sub: layer('link').name,
      text: connector ? 'Cloud Connector opened this tunnel from inside the SAP network, so no inbound port is open. It checks the path against its list and then calls the real server.' : `${It} and ${door} agree on keys, and ${it} checks the certificate. From here on, everything between them is encrypted.${isPrivate ? ' The packets carry private addresses at both ends.' : ''}`,
      tone: 'ok',
      code: connector ? 'Connected' : 'TLSv1.3',
      ...layered('link'),
      wires: connector
        ? [check('Cloud Connector', 'Tunnel', ['opened from:   inside the SAP network', 'to:            your BTP subaccount', 'state:         connected'], 'Connected')]
        : [wire('ClientHello', sender, door, [`server name: ${host}`, 'offers: TLS 1.3, TLS 1.2'], { sealed: false, how: isPrivate ? 'TCP, private addresses' : 'TCP' }), wire('Certificate', door, sender, [`issued for: ${host.replace(/^[^.]+/, '*')}`, 'chain: leads to a trusted authority', 'valid: yes'], { code: 'TLSv1.3', tone: 'ok', how: 'TLS handshake' })],
      facts: [['Still visible on the way', isPrivate ? 'Only the two private addresses and the size' : 'The server’s name, both addresses and the size'], ['Not visible', 'The path, the token and the data'], ['Who looks after it', layer('link').owner]],
    })

    // The door
    const arrives = helper ? ['POST /tools/orders HTTP/1.1', `Host: ${host}`, ...auth.auth, 'Content-Type: application/json', 'X-Request-ID: 7f3c9a2e', '', writes ? event : '{ "order": "1000123" }'] : db ? connectLines(p) : withAuth(ex.req).map((l) => (connector ? l.replace(/^Host: .*/, 'Host: sap-s4.virtual:44300') : l))
    const request = wire(db ? 'Connect' : push || style === 'events' ? 'Delivery' : 'Request', sender, door, arrives, db ? {} : { how: 'HTTPS' })
    const doorHow = helper ? { how: 'HTTPS' } : {}
    if (fault === 'entry') {
      const f = wrongName ? { code: '403 Forbidden', res: ['Public network access is turned off for this resource.'] } : connector ? { code: '403 Forbidden', res: ['Access denied to resource /sap/opu/odata/sap/API_SALES_ORDER_SRV', 'The path is not in the list of allowed resources.'] } : helper ? failure('http', 'busy') : bad('busy')
      return stop('entry', f.code, 'The door stays shut', wrongName ? 'The call comes to the public address, where the target refuses everybody.' : layer('entry').fail.cause, [request, wire('Answer', door, sender, f.res, { code: f.code, tone: 'bad', ...doorHow })])
    }
    add({
      title: push ? 'The message is delivered' : db ? `The ${CONNECTION[ex.family] ?? 'database connection'} is opened` : 'The request is sent',
      sub: `${ex.what}, to: ${layer('entry').name}`,
      text: `${helper ? `The helper takes a small, fixed set of calls and turns them into the real ones. ${from.name} never sees credentials for ${to.name}.` : ex.family === 'file' ? 'The sign-in is sent once, when the file system is mounted. The reads and writes that follow use the same mount.' : ex.family === 'kafka' ? 'The sign-in is sent once, when the client connects. The records that follow use the same connection.' : db ? 'The sign-in is sent once, when the connection opens. The queries that follow use the same connection, so keep it in a pool.' : `This is the full request as ${door} receives it.`} ${auth.wires.length ? '' : auth.text}`.trim(),
      tone: 'ok',
      code: helper ? 'POST' : db ? 'Connected' : ex.req[0].split(' ')[0],
      ...layered('entry'),
      wires: connector ? [request, check(door, 'Access control', ['virtual host:  sap-s4.virtual:44300', 'real host:     sap-s4.example.internal:44300', 'path:          /sap/opu/odata/sap/API_SALES_ORDER_SRV', 'listed:        yes'], 'Allowed')] : [request],
      facts: [['The door', layer('entry').name], ['Inside the encryption', ex.family === 'file' ? 'The signed request for access, file names and contents' : ex.family === 'kafka' ? 'The sign-in and every record' : db ? 'Database user, password or token, and every query' : 'Path, token and body'], ...(ex.note && !helper ? ([['Good to know', ex.note]] as [string, string][]) : [])],
    })

    // Is it believed, and is it allowed?
    const refuse = (id: LayerId, trouble: Trouble, text: string) => {
      const f = push || (helper && id !== 'permission') ? failure('http', trouble) : bad(trouble)
      const at = helper && id === 'permission' ? to.name : judge
      const who = helper && id === 'permission' ? HELPER_ID : auth.principal
      const no = trouble === 'signin'
      stop(
        id,
        f.code,
        no ? `${at} does not know the caller` : `${at} knows the caller but says no`,
        text,
        [
          check(at, 'Check', no ? ['who: not accepted'] : [`who:   ${who}`, `needs: ${layer('permission').name}`, 'found: nothing that allows it'], no ? 'Refused' : 'Denied', 'bad'),
          ...(at !== door && helper ? [wire('Answer', at, door, f.res, { code: f.code, tone: 'bad' })] : []),
          wire('Answer', at !== door && helper ? door : at, sender, f.res, { code: f.code, tone: 'bad', ...doorHow }),
        ],
        no ? 'The sign-in is refused' : 'Access is denied',
      )
    }
    if (badSignIn && fault !== 'identity') return refuse(culprit, 'signin', layer(culprit).fail.cause)
    if (fault === 'identity') return refuse('identity', 'refused', 'The caller signed in, but as somebody else. That identity has no access here, and the refusal looks like a missing permission.')

    // The helper’s own call
    if (helper) {
      if (fault === 'client') {
        const f = failure('http', 'down')
        return stop('client', f.code, 'The helper is not working', layer('client').fail.cause, [wire('Answer', helper, sender, f.res, { code: f.code, tone: 'bad', how: 'HTTPS' })], 'The helper fails')
      }
      add({
        title: 'The helper makes the real call',
        sub: `${helper} to ${to.name}`,
        text: `${helper} checks the caller’s token, then signs in with its own identity on the target’s platform. It offers only this operation, so nothing else on ${to.name} can be reached from outside.`,
        tone: 'ok',
        code: ex.req[0].split(' ')[0],
        ...layered('client'),
        wires: [check(helper, 'Check', [`who:   ${auth.principal}`, 'scope: orders.read'], 'Accepted'), wire('Request', helper, to.name, withOwn(p, ex))],
        facts: [['The helper runs as', 'Its own service identity'], ...(ex.note ? ([['Good to know', ex.note]] as [string, string][]) : [])],
      })
    }
    if (fault === 'permission') return refuse('permission', 'refused', layer('permission').fail.cause)
    const checks = helper ? to.name : judge
    add({
      title: 'The target checks who and what',
      sub: 'First the sign-in, then the permission',
      text: `${checks} answers two questions before it does any work: is this caller really who it says, and may it do this one thing here?`,
      tone: 'ok',
      code: 'Allowed',
      ...layered('permission'),
      wires: [check(checks, 'Check', [`who:    ${helper ? HELPER_ID : auth.principal}`, `signed: ${p.options.signIn === 'key' && !helper ? 'valid' : 'valid, and not expired'}`, `needs:  ${layer('permission').name}`, `on:     ${resource(p)}`], 'Allowed')],
      facts: [['Why it is believed', helper ? 'It is on the target’s own platform' : layer('trust').name], ['What it may do', layer('permission').name], ['Who grants it', layer('permission').owner]],
    })
  }

  cross()

  /* ---- What the target answers */

  const server = helper ?? to.name
  const back = (lines: string[], code: string, tone: Tone): Wire[] => (helper ? [wire('Answer', to.name, helper, lines, { code, tone }), wire('Answer', helper, sender, lines, { code: tone === 'ok' ? '200 OK' : code, tone, how: 'HTTPS' })] : [wire('Answer', to.name, sender, lines, { code, tone })])
  const query = db && !helper ? [wire('Query', sender, to.name, ex.req)] : []
  const good = (title: string, sub: string, text: string, facts: [string, string][] = []) => add({ title, sub, text, tone: 'ok', code: ex.code, at: 'to', wires: [...query, ...back(ex.res, ex.code, 'ok')], facts: [...facts, ['This status means', meaning(ex, push)]] })
  const seen = { twice: false, outcome: 'ok' as 'ok' | 'late' | 'failed' | 'unknown' | 'parked' | 'looping' }

  if (!stopped) {
    if (fault === 'down' || fault === 'busy' || fault === 'invalid') {
      const f = push ? failure('http', fault) : bad(fault)
      const text = { down: `${to.name} is not working at the moment. The request was fine, so sending it again later can work.`, busy: `The caller has sent more than it may. The request was fine; it only came too soon.`, invalid: 'The data in the request is wrong. It will be just as wrong the next time, so sending it again cannot help.' }[fault]
      add({ title: { down: 'The target is down', busy: 'The target asks you to slow down', invalid: 'The target refuses the data' }[fault], sub: `${to.name} answers with an error`, text, tone: 'bad', code: f.code, at: 'to', wires: [...query, ...back(f.res, f.code, 'bad')], facts: [['Try again?', fault === 'invalid' ? 'No. Fix the data first.' : 'Yes, with growing pauses'], ['Whose problem', { down: 'The target’s team', busy: 'Yours: send more slowly, or ask for a higher limit', invalid: 'Yours: the data or the mapping' }[fault]]] })
    } else if (fault === 'lost')
      add({ title: 'The answer never arrives', sub: `${to.name} did the work, but ${it} does not know`, text: `${to.name} finished, and then the connection broke. From ${it}’s side this looks exactly like a call that never arrived.`, tone: 'warn', code: 'No answer', at: 'to', wires: [...query, check(server, 'Work', [`${ex.what}: done`], ex.code), check(sender, 'Connection', ['waiting for the answer…', 'timed out after 30 s'], 'No answer', 'bad')], facts: [['The danger', writes ? 'Sending it again could do the work twice' : 'None: reading twice changes nothing'], ['The protection', writes ? 'A key of your own in each request, so the target knows a repeat' : 'Not needed for reading']] })
    else good(push ? 'The receiver says it has it' : `${server === to.name ? to.name : 'The target'} answers`, ex.what, push ? `${to.name} stored the message and answered at once. The slow work comes afterwards, so that the sender does not give up waiting.` : style === 'cdc' ? 'The change is applied by its key. Applying the same change again gives the same row.' : style === 'batch' ? 'The whole file goes in as one job, which either works or leaves nothing behind.' : 'The work is done, and the answer goes back the same way, inside the same encrypted connection.')
  }

  /* ---- Trying again, or giving up */

  const again = (title: string, sub: string, text: string, wires: Wire[], tone: Tone, code: string, facts: [string, string][] = []) => add({ title, sub, text, tone, code, at: waits && !push ? 'middle' : 'from', wires, facts })
  const repeatOk = () => {
    seen.twice = fault === 'lost' && !safe
    const lines = fault === 'lost' && writes && safe ? ['Already there: nothing changed.', ...ex.res] : ex.res
    add({
      title: seen.twice ? 'The record is there twice' : 'The next try works',
      sub: seen.twice ? `${to.name} could not tell that it was a repeat` : `${to.name} answers`,
      text: seen.twice ? `${to.name} did the same work a second time, and answered with success both times. No error will ever show this.` : fault === 'lost' ? (writes ? `${to.name} recognises the record by its key and changes nothing. The caller finally has its answer.` : 'Reading a second time changes nothing, and the caller finally has its answer.') : `The same request, sent later, goes through.`,
      tone: seen.twice ? 'warn' : 'ok',
      code: ex.code,
      at: 'to',
      wires: [wire(db ? 'Query' : 'Request', sender, server, helper ? ['The same request, with request ID 7f3c9a2e'] : withAuth(ex.req)), ...back(lines, ex.code, seen.twice ? 'warn' : 'ok')],
      facts: seen.twice ? [['How to prevent it', 'Give each record a key of your own, and let the target update instead of adding'], ['How to find it', 'Count records with the same order number on both sides']] : [['This status means', meaning(ex, push)]],
    })
  }

  const problem = stopped ?? (fault === 'down' || fault === 'busy' || fault === 'invalid' || fault === 'lost' ? { code: steps.at(-1)!.code!, id: 'to' as Place } : undefined)
  if (problem) {
    const passing = !stopped && fault !== 'invalid'
    if (direct) {
      if (passing && c.retries && fault !== 'down') {
        again('The caller waits, then tries again', fault === 'busy' ? 'As long as Retry-After says' : 'With the same request ID', fault === 'busy' ? 'The answer said how long to wait. Trying sooner only makes the queue longer.' : 'The caller cannot know whether the work was done, so it has to send the same request once more.', [check(sender, 'Retry', ['try 2 of 3', fault === 'busy' ? 'wait: 30 s, from Retry-After' : 'wait: 1 s, plus a random part'], 'Waiting', 'warn')], 'warn', 'Try 2 of 3')
        repeatOk()
        seen.outcome = 'ok'
      } else if (passing && c.retries) {
        again('Three tries, then it gives up', 'With a longer pause each time', `The pauses add up to a few seconds. An outage that lasts an hour is longer than any caller can wait, so ${it} gives up.`, [check(sender, 'Retry', ['try 2 after 1 s: ' + problem.code, 'try 3 after 2 s: ' + problem.code, 'giving up'], problem.code, 'bad')], 'bad', problem.code, [['What would help', 'A queue: it can wait for hours'], ['Pauses', 'Double each time, plus a random part, so that callers do not all come back at once']])
        seen.outcome = 'failed'
      } else seen.outcome = fault === 'lost' ? 'unknown' : 'failed'
    } else {
      const place = push ? from.name : style === 'cdc' ? 'The change log' : style === 'batch' ? 'The landing files' : middle!.name
      if (passing) {
        again(style === 'batch' ? 'The run is started again' : 'It waits and comes back', `${place} still has it`, style === 'cdc' ? 'The tool moves its position only after the target has said yes. It stops here, and carries on from the same change later.' : style === 'batch' ? 'The file is still there, so only the load has to run again. Nothing is asked of the source a second time.' : `Nobody said “done”, so ${place} hands the message out again after a pause. The caller notices nothing.`, [check(push ? from.name : style === 'batch' ? 'Landing files' : style === 'cdc' ? sender : middle!.name, 'Waiting', [style === 'cdc' ? 'position: still 5012' : style === 'batch' ? 'orders/2026-12-22/part-0.csv: kept' : 'delivery attempt: 2', 'nothing is lost'], 'Waiting', 'warn')], 'warn', 'Waiting', [['Nothing is lost', 'As long as the target comes back before the waiting place empties itself']])
        repeatOk()
        seen.outcome = 'late'
      } else if (queued || push) {
        if (c.deadLetter) {
          again('It is set aside as a dead letter', 'After five tries', stopped ? 'Every try fails in the same way, because the connection itself is broken. After five tries the message moves to the dead-letter queue, where it is safe until somebody repairs the layer and sends it again.' : 'After five tries the message moves to the dead-letter queue. The others behind it carry on, and somebody can look at this one.', [check(place, 'Dead letter', ['delivery attempt: 5 of 5', `last answer: ${problem.code}`, 'moved to: orders-dead'], 'Set aside', 'warn')], 'warn', 'Set aside', [['Needs', 'An alert on the dead-letter queue. Without one, nobody looks.'], ['Then', stopped ? 'Repair the layer, and send the messages again' : 'Fix the data or the mapping, and send it again']])
          seen.outcome = 'parked'
        } else {
          again('It is tried again and again', 'With nowhere to go', 'Each try fails in the same way, and nothing takes the message out. It costs money, fills the logs, and is deleted without a word when its time is up.', [check(place, 'Waiting', ['delivery attempt: 218', `last answer: ${problem.code}`, 'dead-letter queue: none'], 'Looping', 'bad')], 'bad', 'Looping', [['What would help', 'A dead-letter queue, with an alert']])
          seen.outcome = 'looping'
        }
      } else {
        again(style === 'cdc' ? 'Replication stops here' : 'The run fails', stopped ? 'Until the layer is repaired' : 'Until the bad record is dealt with', style === 'cdc' ? `Changes are applied in order, so everything behind this one waits too. The log keeps growing until ${stopped ? 'the connection is repaired' : 'the record is fixed or skipped'}.` : 'The load leaves nothing half done. The file stays where it is, and the run can start again after the repair.', [check(style === 'cdc' ? sender : 'Landing files', 'Stopped', [style === 'cdc' ? 'position: still 5012, 1,204 changes behind' : 'orders/2026-12-22/part-0.csv: not loaded', `reason: ${problem.code}`], 'Stopped', 'bad')], 'bad', 'Stopped', [['Watch', style === 'cdc' ? 'The delay behind the source, and how long the log is kept' : 'Whether last night’s run finished, not only whether it failed']])
        seen.outcome = 'failed'
      }
    }
  }

  /* ---- Marking it as done */

  const arrived = seen.outcome === 'ok' || seen.outcome === 'late'
  if (arrived && waits && !push) {
    if (middle) add({ title: 'The worker says “done”', sub: `${middle.name} removes the message`, text: 'Only now is the message gone. Saying “done” before the target has answered would lose it if the worker stopped in between.', tone: 'ok', code: middle.ack.code, at: 'middle', wires: [wire('Done', 'Worker', middle.name, middle.ack.req), wire('Answer', middle.name, 'Worker', middle.ack.res, { code: middle.ack.code, tone: 'ok' })], facts: [['Order matters', 'First the target’s yes, then “done”']] })
    else if (style === 'cdc') add({ title: 'The position moves on', sub: 'The tool remembers how far it has come', text: 'The position is saved after the target has said yes. After a stop, the tool starts from here, and may apply the last few changes again.', tone: 'ok', code: 'Position 5013', at: 'middle', wires: [check(sender, 'Position', ['saved: 5013', 'behind the source: less than a minute'], 'Saved')], facts: [['After a restart', 'The last changes can come twice, so apply them by key']] })
    else add({ title: 'The totals are compared', sub: 'Rows in the file against rows in the target', text: 'A load can succeed and still leave rows out. The job compares the counts, and only then marks the day as done.', tone: 'ok', code: '41,667 = 41,667', at: 'middle', wires: [check(sender, 'Control total', ['rows in the file:    41,667', 'rows in the target:  41,667', 'day 2026-12-22:      done'], 'Equal')], facts: [['If they differ', 'Leave the day open and alert, rather than carry on']] })
  }

  /* ---- Seen from both sides */

  const last = problem && !arrived ? problem.code : ex.code
  add({
    title: 'Both sides write a log line',
    sub: 'With the same request ID',
    text: arrived ? 'The caller’s log says what was asked and how it ended. The target’s log says who came and what was allowed. The shared ID joins the two.' : `Start with the caller’s line. ${stopped && ['egress', 'link'].includes(stopped.id) ? 'The target has no line at all, which tells you that the call never got there.' : 'Then look for the same ID on the other side.'}`,
    tone: arrived ? 'ok' : 'warn',
    code: last,
    ...layered('watch'),
    wires: [
      check(sender, 'Log', ['{ "severity": "' + (arrived ? 'INFO' : 'ERROR') + '",', '  "request_id": "7f3c9a2e",', `  "target": "${to.name}",`, `  "status": "${last}" }`], arrived ? 'INFO' : 'ERROR', arrived ? 'ok' : 'bad'),
      check(to.name, 'Log', stopped && !['permission', 'entry'].includes(stopped.id) && !(stopped.id === 'identity' && !auth.at) ? ['(nothing: the call never got this far)'] : ['{ "request_id": "7f3c9a2e",', `  "who": "${helper && stopped?.id !== 'identity' ? HELPER_ID : auth.principal}",`, `  "action": "${ex.what}",`, `  "status": "${last}" }`], stopped && !['permission', 'entry'].includes(stopped.id) ? 'Empty' : 'Written', 'info'),
    ],
    facts: [['Alert on', 'The share of errors, and on silence'], ['Where to look', sameCloud(from, to) ? 'One place holds both lines' : 'Two consoles, so write down both links']],
  })

  /* ---- What comes out */

  const say = (label: string, lines: string[], code: string, tone: Tone): Payload => ({ label, lines, code, tone })
  const got = agent && direct && !writes ? ['The agent answers:', SAMPLE.answer] : model && direct ? [SAMPLE.answer] : ex.res.length ? ex.res : ['Done. There is no body.']
  const output: Payload = (() => {
    if (seen.twice) return say('Done, but twice', ['Order 1000123 is in the target twice.', 'Every status along the way was a success.'], ex.code, 'warn')
    switch (seen.outcome) {
      case 'ok':
        return say(direct ? `What ${from.name} gets back` : `What ${to.name} has now`, direct ? got : style === 'batch' ? ['41,667 orders loaded and counted.'] : ['Order 1000123: open, due 2026-12-21'], ex.code, 'ok')
      case 'late':
        return say('Arrived late, and nothing is lost', style === 'batch' ? ['41,667 orders loaded and counted, after a second run.'] : ['Order 1000123: open, due 2026-12-21', 'It waited until the target could take it.'], ex.code, 'ok')
      case 'unknown':
        return say(`What ${from.name} gets back`, ['TimeoutError: no answer after 30 s', writes ? 'The order may or may not be there. Somebody has to check.' : 'Try again: reading twice changes nothing.'], 'No answer', 'warn')
      case 'parked':
        return say('Set aside, not lost', ['The message is in the dead-letter queue.', 'It needs a repair and a second start.'], 'Set aside', 'warn')
      case 'looping':
        return say('Nothing arrived', ['The message keeps failing until it is too old, and is then deleted.'], problem!.code, 'bad')
      default:
        return say(direct ? `What ${from.name} gets back` : 'Nothing arrived', direct ? [`Error: ${problem!.code}`, agent ? 'The agent has to say that it could not look this up, and must not guess.' : writes ? 'The order is not in the target, and nothing will send it again.' : 'There is no data. Show an error, or an older copy with its date.'] : ['The data is safe at the source, but the target is out of date.'], problem!.code, 'bad')
    }
  })()

  return { input, output, steps }
}

/* ------------------------------------------------------------------ Small parts */

const sampleKey = (group: string) => (group === 'Storage and databases' || group === 'Data and analytics' ? 'Today’s orders' : 'Order 1000123')

function resource(p: Plan) {
  const { to } = p
  if (to.kind === 'storage') return 'acme-orders, folder incoming/'
  if (to.kind === 'files') return 'the shared folder, folder incoming/'
  if (to.group === 'Agents and models') return 'this one model or agent'
  if (to.platform === 'sap' || to.platform === 'infor') return 'the sales order service'
  return 'the orders resource only'
}

/** On its own platform a caller needs no second sign-in. */
const own = (lines: string[]) => lines.map((l) => (l === '{auth}' ? 'Authorization: (the platform’s own sign-in)' : l))

/** The helper is on the target’s own platform, so it signs in there without any swap. */
function withOwn(p: Plan, ex: Exchange) {
  const auth = p.to.platform === 'aws' ? ['Authorization: AWS4-HMAC-SHA256 Credential=ASIA…, Signature=5b1f…', 'X-Amz-Security-Token: IQoJb3JpZ2luX2Vj…'] : [`Authorization: Bearer ${p.to.platform === 'gcp' ? 'ya29.c.b0Aa…' : 'eyJ0eXAi…'}`]
  return ex.req.flatMap((l) => (l === '{auth}' ? auth : [l]))
}

function meaning(ex: Exchange, push: boolean) {
  if (push) return 'The receiver has the message, and it will not be sent again'
  const n = Number.parseInt(ex.code)
  if (n === 201) return 'Created: the new record is there'
  if (n === 202) return 'Accepted: the work has started, and is not finished'
  if (n === 204) return 'Done, and there is nothing to send back'
  if (n === 200) return 'Done, and the answer is in the body'
  return 'Done. This protocol has its own words in place of HTTP codes.'
}
