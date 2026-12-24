import type { DocLink } from '../explorer/types'
import type { StyleId } from './data'

/**
 * Each integration style in depth: its kinds, what to decide, what the
 * status codes ask of you, vendor limits, and how to secure and run it.
 * Limits link to the vendor page they were read on. Advice without a link
 * is pyclan’s own.
 */

export interface StyleGuide {
  /** For the comparison: one short phrase each. */
  compare: { fresh: string; waits: string; volume: string; down: string; twice: string; order: string; success: string }
  kinds: { name: string; what: string; pick: string; doc?: DocLink }[]
  decide: { ask: string; answer: string; doc?: DocLink }[]
  layers: [string, string][]
  /** What you see: a status code, or a plain description of the result. */
  codes: { code: string; means: string; todo: string; doc?: DocLink }[]
  limits: { what: string; value: string; doc: DocLink }[]
  secure: (string | { text: string; doc: DocLink })[]
  watch: { what: string; alarm: string }[]
  mistakes: { wrong: string; right: string }[]
  services: { platform: string; items: DocLink[] }[]
  code: { title: string; lines: string[]; plain?: boolean }
  checklist: string[]
}

const G = 'https://docs.cloud.google.com'
const A = 'https://docs.aws.amazon.com'
const M = 'https://learn.microsoft.com/en-us'
const SAP_IS: DocLink = { label: 'SAP Integration Suite', url: 'https://learning.sap.com/courses/sap-integration-suite-overview/understanding-the-sap-integration-suite_fa81c9f9-2663-46d4-988a-51c78156eed7' }
const ION: DocLink = { label: 'Infor ION', url: 'https://docs.infor.com/inforos/2026.11/en-us/useradminlib_cloud/iontechconceag_cloud_osm/pkn1519738008732.html' }
const ION_API: DocLink = { label: 'Infor OS API Gateway', url: 'https://docs.infor.com/inforos/2026.x/en-us/useradminlib_cloud/apigatewayag_cloud/ukw1489188859837.html' }
const RETRIES: DocLink = { label: 'AWS Well-Architected: control and limit retry calls', url: `${A}/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_limit_retries.html` }
const SAP_ODP: DocLink = { label: 'SAPinsider: SAP Note 3255746 and ODP over RFC', url: 'https://sapinsider.org/blogs/sap-note-3255746-odp-rfc-deadline-2026/' }
const HTTP: DocLink = { label: 'RFC 9110: HTTP semantics', url: 'https://datatracker.ietf.org/doc/html/rfc9110' }

export const GUIDES: Record<StyleId, StyleGuide> = {
  api: {
    compare: { fresh: 'At once', waits: 'The caller, until the answer', volume: 'One record a call', down: 'The caller fails too', twice: 'After a retry', order: 'As the caller sends', success: '200 or 201: it is done' },
    kinds: [
      { name: 'REST over HTTPS', what: 'Addresses for things (orders, customers) and verbs to act on them, with JSON bodies.', pick: 'The normal choice between cloud services.' },
      { name: 'OData', what: 'REST with fixed rules for filtering, choosing fields and paging. SAP and Microsoft use it widely.', pick: 'Calling SAP S/4HANA, Dynamics 365 or Microsoft Graph.' },
      { name: 'gRPC', what: 'Typed calls in a compact binary form over HTTP/2, with streaming.', pick: 'Fast calls between your own services.' },
      { name: 'SOAP and RFC', what: 'Older contracts: XML messages, or SAP function modules called over RFC.', pick: 'Only when the other system offers nothing newer.' },
      { name: 'Webhook', what: 'The call turned round: the other system calls you when something happens.', pick: 'SaaS products such as GitHub, Stripe or Salesforce.' },
      { name: 'Accept now, finish later', what: 'The API answers 202 with an address to ask for the result.', pick: 'Work that takes longer than the caller can wait.' },
    ],
    decide: [
      { ask: 'How long may the caller wait?', answer: 'Set a time limit on every call, shorter than the time limit of whoever called you. Without one, a slow system ties up your threads until you fail as well.' },
      { ask: 'What is safe to send again?', answer: 'HTTP defines GET, PUT and DELETE as idempotent: sending one twice has the effect of once. POST is not, so send an idempotency key, or check for the record before you create it again.', doc: HTTP },
      { ask: 'How do retries behave?', answer: 'Retry only temporary errors, a few times, with growing pauses and some randomness, so that all callers do not come back in the same second.', doc: RETRIES },
      { ask: 'When do you stop calling?', answer: 'After many failures in a row, stop for a while and answer straight away with an error or an older value. This is a circuit breaker.', doc: { label: 'Microsoft: Circuit Breaker pattern', url: `${M}/azure/architecture/patterns/circuit-breaker` } },
      { ask: 'What does an error look like?', answer: 'Give every error the same body: a type, a title, the status and what went wrong. RFC 9457 defines one.', doc: { label: 'RFC 9457: Problem details for HTTP APIs', url: 'https://datatracker.ietf.org/doc/html/rfc9457' } },
      { ask: 'How does the API change later?', answer: 'Adding fields is safe if callers ignore what they do not know. Removing or renaming needs a new version and time for callers to move.' },
    ],
    layers: [
      ['Caller’s identity', 'A workload identity, so no password sits in the app'],
      ['Way out', 'A fixed address or private endpoint if the target checks where calls come from'],
      ['Connection', 'Internet with TLS, VPN, private line or private endpoint'],
      ['Way in', 'An API gateway: sign-in, rate limits, one place to see all calls'],
      ['Permission', 'One role for one API, read or write'],
    ],
    codes: [
      { code: '200 OK, 201 Created', means: 'Done', todo: 'Use the answer; keep the ID of what was created' },
      { code: '202 Accepted', means: 'Taken, not finished', todo: 'Ask again at the address given until it is done' },
      { code: '400, 422', means: 'Your request is wrong', todo: 'Do not retry. Log the body of the error and fix the data' },
      { code: '401 Unauthorized', means: 'No valid sign-in', todo: 'Get a new token once, then retry once' },
      { code: '403 Forbidden', means: 'Known, but not allowed', todo: 'Do not retry. Ask for the role' },
      { code: '404 Not Found', means: 'Wrong address, or no such record', todo: 'Do not retry. Check the ID, and in SAP that the service is active' },
      { code: '409, 412', means: 'Someone else changed it first', todo: 'Read it again, apply your change, send with the new version' },
      { code: '429 Too Many Requests', means: 'Too fast', todo: 'Wait as long as Retry-After says' },
      { code: '500, 502, 503, 504', means: 'The other side has a problem', todo: 'Retry with growing pauses, then stop and raise an alarm' },
      { code: 'No answer (timeout)', means: 'Nobody knows if it worked', todo: 'Check first, or resend with the same idempotency key' },
    ],
    limits: [
      { what: 'Amazon API Gateway, REST API: longest wait for the service behind it', value: '29 seconds; can be raised for Regional APIs', doc: { label: 'API Gateway quotas', url: `${A}/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html` } },
      { what: 'Amazon API Gateway, REST API: largest body', value: '10 MB', doc: { label: 'API Gateway quotas', url: `${A}/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html` } },
      { what: 'Cloud Run: longest request', value: '5 minutes by default, up to 60', doc: { label: 'Cloud Run request timeout', url: `${G}/run/docs/configuring/request-timeout` } },
      { what: 'Azure Functions with an HTTP trigger: time to answer', value: '230 seconds, whatever the function’s own limit', doc: { label: 'Azure Functions hosting options', url: `${M}/azure/azure-functions/functions-scale` } },
    ],
    secure: ['Short-lived tokens through federation; an API key only where the target offers nothing else', 'TLS on every hop, also inside the company network', 'Check the size and shape of every body before you use it', 'Verify the signature of a webhook before you trust its content', 'Never write tokens or personal data to the log'],
    watch: [
      { what: 'Share of calls that fail, by status', alarm: 'More than 1% over 5 minutes' },
      { what: 'Slowest 5% of calls (p95)', alarm: 'Above half of your time limit' },
      { what: '429 answers', alarm: 'Any steady rate: you are at the other side’s limit' },
      { what: 'Retries per call', alarm: 'Rising while traffic is flat' },
    ],
    mistakes: [
      { wrong: 'Retrying a POST that timed out creates the order twice.', right: 'Send an idempotency key, and have the receiver return the first result.' },
      { wrong: 'Every layer retries three times, so one failure becomes 27 calls.', right: 'Retry in one place, normally the one nearest the failing system.' },
      { wrong: 'Reading 50,000 records one call at a time.', right: 'Page through a list, or use a batch or change capture.' },
      { wrong: 'A chain of five calls while a person waits.', right: 'Call side by side where you can, and move the rest behind a queue.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'Apigee', url: `${G}/apigee/docs/api-platform/get-started/what-apigee` }, { label: 'API Gateway', url: `${G}/api-gateway/docs/about-api-gateway` }] },
      { platform: 'AWS', items: [{ label: 'Amazon API Gateway', url: `${A}/apigateway/latest/developerguide/welcome.html` }] },
      { platform: 'Azure', items: [{ label: 'API Management', url: `${M}/azure/api-management/api-management-key-concepts` }] },
      { platform: 'SAP', items: [{ ...SAP_IS, label: 'API Management in Integration Suite' }] },
      { platform: 'Infor', items: [ION_API] },
    ],
    code: {
      title: 'Python: a call with a time limit, careful retries and an idempotency key',
      lines: ['import json', 'import random', 'import time', 'import urllib.error', 'import urllib.request', 'import uuid', '', 'RETRY = {429, 500, 502, 503, 504}', '', '', 'def create_order(url: str, order: dict) -> dict:', '    request = urllib.request.Request(url, data=json.dumps(order).encode(), method="POST")', '    request.add_header("Content-Type", "application/json")', '    request.add_header("Idempotency-Key", str(uuid.uuid4()))  # the same key for every try', '    for attempt in range(4):', '        wait = ""', '        try:', '            with urllib.request.urlopen(request, timeout=5) as response:', '                return json.load(response)', '        except urllib.error.HTTPError as error:', '            if error.code not in RETRY:', '                raise  # our mistake, such as 400: do not try again', '            # This example reads Retry-After in seconds only; it can also be a date.', '            wait = error.headers.get("Retry-After", "")', '        except OSError:', '            pass  # no answer: unknown whether it worked', '        time.sleep(int(wait) if wait.isdigit() else 2**attempt + random.random())', '    raise RuntimeError("The orders API did not answer after 4 tries")'],
    },
    checklist: ['Every call has a time limit', 'Only temporary errors are retried, with growing pauses', 'Creating twice is impossible, or harmless', 'The caller has its own identity with one role', 'You know the target’s rate limit and stay below it', 'Someone is told when the error rate rises'],
  },

  events: {
    compare: { fresh: 'Seconds', waits: 'Nobody', volume: 'Many small messages', down: 'Messages wait in the broker', twice: 'Yes, by design', order: 'Only per key or session', success: '202 or a message ID: it is stored' },
    kinds: [
      { name: 'Queue', what: 'Each message is worked on by one receiver, then it is gone.', pick: 'Handing out work, and protecting a slow system from peaks.' },
      { name: 'Topic', what: 'Each subscriber gets its own copy of every message.', pick: 'Several systems react to the same event.' },
      { name: 'Event stream', what: 'Events stay in an ordered log, and each reader keeps its own place in it.', pick: 'High volume, order for each key, and reading old events again.' },
      { name: 'Event router', what: 'Rules look at each event and send it on to matching targets.', pick: 'Reacting to events of cloud and SaaS services.' },
      { name: 'Thin event', what: 'Carries only an ID; the receiver calls back for the rest.', pick: 'Sensitive data, or when only the current state counts.' },
      { name: 'Full event', what: 'Carries the data itself, so no call back is needed.', pick: 'When the receiver must work while the sender is down.' },
    ],
    decide: [
      { ask: 'How does the event leave with the data?', answer: 'Saving the order and publishing the event are two steps, and the second can fail. Write the event to an outbox table in the same transaction, and let a small job publish it.', doc: { label: 'microservices.io: Transactional outbox', url: 'https://microservices.io/patterns/data/transactional-outbox.html' } },
      { ask: 'What if the same message comes twice?', answer: 'It will. Keep the IDs you have handled, or make the change so that doing it again alters nothing.' },
      { ask: 'Does order matter?', answer: 'Usually only for one order or one customer. Use that ID as the ordering key (Pub/Sub), message group (SQS FIFO) or session (Service Bus).', doc: { label: 'Pub/Sub: order messages', url: `${G}/pubsub/docs/ordering` } },
      { ask: 'What does an event look like?', answer: 'Use one envelope for all: an ID, a source, a type and a time. CloudEvents is the open standard, and SAP and the clouds can send it.', doc: { label: 'CloudEvents 1.0', url: 'https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md' } },
      { ask: 'When do you give up on a message?', answer: 'After a set number of tries it goes to a dead-letter queue. Decide who looks there, how often, and how messages are sent again.', doc: { label: 'Amazon SQS: dead-letter queues', url: `${A}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html` } },
      { ask: 'How long may a receiver be down?', answer: 'Set the retention to longer than your longest repair, such as a long weekend.' },
    ],
    layers: [
      ['Publisher’s identity', 'May publish to one topic, and nothing else'],
      ['Broker', 'The place that keeps messages: queue, topic or stream'],
      ['Subscriber’s identity', 'May read one subscription'],
      ['Connection', 'Only outgoing from both sides, so no firewall needs to open inwards for pull'],
      ['Dead-letter queue', 'Where messages go that nobody could handle'],
    ],
    codes: [
      { code: 'Message ID returned', means: 'The broker has stored it', todo: 'Only now mark the event as sent' },
      { code: '2xx from a push receiver', means: 'Handled', todo: 'The broker deletes the message' },
      { code: 'Any other answer, or none in time', means: 'Not handled', todo: 'The broker delivers it again' },
      { code: 'Delivery count above the limit', means: 'It keeps failing', todo: 'Goes to the dead-letter queue. Read it, fix the cause, send it again' },
      { code: '413, message too large', means: 'Over the size limit', todo: 'Put the data in storage and send a link' },
    ],
    limits: [
      { what: 'Pub/Sub: message size; how long unread messages are kept', value: '10 MB; 7 days by default, up to 31', doc: { label: 'Pub/Sub subscription properties', url: `${G}/pubsub/docs/subscription-properties` } },
      { what: 'Pub/Sub: time to acknowledge', value: '10 seconds by default, up to 600', doc: { label: 'Pub/Sub subscription properties', url: `${G}/pubsub/docs/subscription-properties` } },
      { what: 'Pub/Sub: tries before the dead-letter topic', value: '5 to 100, approximately', doc: { label: 'Pub/Sub: dead-letter topics', url: `${G}/pubsub/docs/dead-letter-topics` } },
      { what: 'Amazon SQS: message size; how long messages are kept', value: '1 MiB; 4 days by default, up to 14', doc: { label: 'SQS message quotas', url: `${A}/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html` } },
      { what: 'Amazon SQS: time to finish before it is delivered again', value: '30 seconds by default, up to 12 hours', doc: { label: 'SQS message quotas', url: `${A}/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html` } },
      { what: 'Azure Service Bus: message size', value: '256 KB on Standard; up to 100 MB on Premium with AMQP', doc: { label: 'Service Bus quotas', url: `${M}/azure/service-bus-messaging/service-bus-quotas` } },
      { what: 'Azure Service Bus: lock on a message; tries before dead-letter', value: '1 minute by default, up to 5; 10 tries by default', doc: { label: 'Service Bus dead-letter queues', url: `${M}/azure/service-bus-messaging/service-bus-dead-letter-queues` } },
    ],
    secure: ['Separate rights to publish and to subscribe', 'A push receiver checks the token of the broker, not only the address', 'Keep personal data out of events, or send a thin event', 'Encrypt the topic with your own key if your rules ask for it', 'Dead-letter queues hold real data too: protect them the same way'],
    watch: [
      { what: 'Age of the oldest unread message', alarm: 'Older than the delay you promised' },
      { what: 'Messages in the dead-letter queue', alarm: 'More than zero' },
      { what: 'Messages waiting', alarm: 'Growing for 15 minutes' },
      { what: 'Deliveries for each message', alarm: 'Above 1.1 on average' },
    ],
    mistakes: [
      { wrong: 'Acknowledging first and working afterwards loses the message when the worker stops.', right: 'Work first, acknowledge last.' },
      { wrong: 'A dead-letter queue that nobody reads.', right: 'An alarm on the first message, and a written way to send it again.' },
      { wrong: 'One bad message blocks all the others.', right: 'Limit the tries, then move it aside.' },
      { wrong: 'Publishing “table row 42 changed”.', right: 'Name what happened in the business: “order created”.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'Pub/Sub', url: `${G}/pubsub/docs/overview` }, { label: 'Eventarc', url: `${G}/eventarc/docs/overview` }] },
      { platform: 'AWS', items: [{ label: 'Amazon SQS', url: `${A}/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html` }, { label: 'Amazon SNS', url: `${A}/sns/latest/dg/welcome.html` }, { label: 'Amazon EventBridge', url: `${A}/eventbridge/latest/userguide/eb-what-is.html` }] },
      { platform: 'Azure', items: [{ label: 'Service Bus', url: `${M}/azure/service-bus-messaging/service-bus-messaging-overview` }, { label: 'Event Grid', url: `${M}/azure/event-grid/overview` }, { label: 'Event Hubs', url: `${M}/azure/event-hubs/event-hubs-about` }] },
      { platform: 'SAP', items: [{ ...SAP_IS, label: 'Event Mesh in Integration Suite' }] },
      { platform: 'Infor', items: [ION] },
    ],
    code: {
      title: 'Python: a Pub/Sub receiver that handles each message once and acknowledges last',
      lines: ['import json', '', 'from google.cloud import pubsub_v1', '', '', 'def handle(message):', '    event = json.loads(message.data)', '    with db.transaction() as tx:  # db is your own database helper', '        # True only the first time this ID is stored', '        if tx.insert_once("handled_events", event["id"]):', '            tx.upsert_order(event["data"])', '    message.ack()  # last: a crash before this means it comes again', '', '', 'subscriber = pubsub_v1.SubscriberClient()', 'path = subscriber.subscription_path("PROJECT_ID", "orders-worker")', 'subscriber.subscribe(path, callback=handle).result()'],
    },
    checklist: ['The event leaves in the same transaction as the data', 'Receiving twice changes nothing', 'There is a dead-letter queue, an alarm and an owner', 'Messages are kept longer than your longest repair', 'The event has an ID, a type, a source and a time', 'Order is promised only where the broker can keep it'],
  },

  cdc: {
    compare: { fresh: 'Seconds to minutes', waits: 'Nobody', volume: 'Every change of whole tables', down: 'Changes wait in the source’s log', twice: 'Possible; the key decides', order: 'As in the source’s log', success: 'The position in the log moves on' },
    kinds: [
      { name: 'Log-based', what: 'Reads the database’s own transaction log. Hardly any load, and deletes are seen.', pick: 'Your own databases: PostgreSQL, MySQL, Oracle, SQL Server.' },
      { name: 'Trigger-based', what: 'Triggers write each change to a logging table. SAP LT Replication Server works this way.', pick: 'SAP ECC and S/4HANA in your own network.' },
      { name: 'Delta queue', what: 'The application itself keeps a list of what changed, such as ODP in SAP. SAP Note 3255746 is reported to prohibit customer and third-party apps from reading ODP over RFC, so check the note and how your tool connects.', pick: 'When you want business objects and not raw tables, over a route SAP permits.', doc: SAP_ODP },
      { name: 'Query by time stamp', what: 'Asks for rows changed since the last run. Simple, but it misses deletes.', pick: 'Small tables with a reliable “changed at” column.' },
      { name: 'Compare snapshots', what: 'Compares today’s copy with yesterday’s.', pick: 'Sources that offer only full exports.' },
    ],
    decide: [
      { ask: 'How do you start?', answer: 'Note the position in the log, copy the whole table, then apply every change from that position. Changes made during the copy are then not lost.' },
      { ask: 'Keep every change, or only the latest state?', answer: 'An append-only table keeps history and is cheap to write. A merged table is easy to query. Many teams keep the first and build the second from it.' },
      { ask: 'How are changes merged?', answer: 'By primary key, and only if the change is newer than what is there. BigQuery can do this for you when each row says UPSERT or DELETE.', doc: { label: 'BigQuery: change data capture', url: `${G}/bigquery/docs/change-data-capture` } },
      { ask: 'What about deletes?', answer: 'Decide on purpose: remove the row, or mark it as deleted. Also check what happens when the source archives old records.' },
      { ask: 'What if a column is added?', answer: 'New columns should pass through by themselves. A renamed or changed column should stop the flow with an alarm, and not write nulls.' },
      { ask: 'Which tables, really?', answer: 'Every table costs log, network and storage. Start with the ones a report needs, and leave out columns with personal data.' },
    ],
    layers: [
      ['Reader’s user', 'A database or SAP user that may read the log and the chosen tables only'],
      ['Connection', 'Private: a VPN, a private line or an agent beside the source'],
      ['Change log', 'Kept long enough for the target to be down'],
      ['Writer’s identity', 'May write to one dataset in the target'],
      ['Comparison', 'A regular count of rows on both sides'],
    ],
    codes: [
      { code: 'Position moved on', means: 'These changes are safely in the target', todo: 'The source may now clean its log' },
      { code: 'Position not found, or slot lost', means: 'The log was cleaned too early, or the slot was dropped or made invalid', todo: 'Changes may be missing. Copy the table again from the start', doc: { label: 'PostgreSQL: why a slot is lost', url: 'https://www.postgresql.org/docs/current/view-pg-replication-slots.html' } },
      { code: 'Schema mismatch', means: 'The source’s table changed', todo: 'Stop, change the target, go on from the same position' },
      { code: 'Duplicate key', means: 'The change was applied before', todo: 'Merge by key, so that it changes nothing' },
      { code: '403, 429 or quota exceeded at the target', means: 'Writing too often, or a limit is used up', todo: 'Read the reason first, as a 403 can also mean a missing role. Then write larger groups, less often', doc: { label: 'BigQuery: quota errors', url: `${G}/bigquery/docs/troubleshoot-quotas` } },
    ],
    limits: [
      { what: 'Amazon DynamoDB Streams: how long changes are kept', value: '24 hours', doc: { label: 'DynamoDB Streams', url: `${A}/amazondynamodb/latest/developerguide/Streams.html` } },
      { what: 'SQL Server change data capture: how long changes are kept', value: '3 days by default', doc: { label: 'SQL Server: change data capture', url: `${M}/sql/relational-databases/track-changes/about-change-data-capture-sql-server` } },
      { what: 'PostgreSQL: a replication slot nobody reads', value: 'Keeps the log for ever, until the disk is full', doc: { label: 'PostgreSQL: logical decoding', url: 'https://www.postgresql.org/docs/current/logicaldecoding-explanation.html' } },
      { what: 'BigQuery change data capture: columns in the key', value: 'A primary key is required, with up to 16 columns', doc: { label: 'BigQuery: change data capture', url: `${G}/bigquery/docs/change-data-capture` } },
    ],
    secure: [{ text: 'The reader sees every change of a table, so treat its user as an administrator’s', doc: { label: 'PostgreSQL: the REPLICATION role', url: 'https://www.postgresql.org/docs/current/sql-createrole.html' } }, 'Leave out or mask personal columns before they leave the source', 'Rights in the ERP do not travel with the data: set them again in the warehouse', { text: 'Before you copy data out of SAP, check that your licence allows it and that SAP permits the route your tool uses', doc: SAP_ODP }],
    watch: [
      { what: 'Delay between the source and the target', alarm: 'More than the reports allow' },
      { what: 'Size of the log that waits', alarm: 'Growing, or above half of the disk' },
      { what: 'Row counts and totals on both sides', alarm: 'Any difference at the daily check' },
      { what: 'Tables that have stopped', alarm: 'Any' },
    ],
    mistakes: [
      { wrong: 'A stopped reader fills the source’s disk and takes the ERP down.', right: 'Put an alarm on the log’s size, and set a limit to it.' },
      { wrong: 'Starting business processes from table changes.', right: 'Use business events. A row change does not say why it happened.' },
      { wrong: 'Trusting the copy without checking it.', right: 'Compare counts and totals every day.' },
      { wrong: 'Writing corrections into the copy.', right: 'Correct the source; the copy follows.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'Datastream', url: `${G}/datastream/docs/overview` }, { label: 'BigQuery Connector for SAP', url: `${G}/sap/docs/bq-connector/latest/overview` }] },
      { platform: 'AWS', items: [{ label: 'AWS Database Migration Service', url: `${A}/dms/latest/userguide/Welcome.html` }] },
      { platform: 'Azure', items: [{ label: 'Mirroring in Microsoft Fabric', url: `${M}/fabric/mirroring/overview` }, { label: 'Change data capture in Data Factory', url: `${M}/azure/data-factory/concepts-change-data-capture` }] },
    ],
    code: {
      title: 'SQL: apply a group of changes to the target, newest first and safe to repeat',
      plain: true,
      lines: ['MERGE orders AS t', 'USING (', '  SELECT * FROM order_changes', '  WHERE TRUE', '  QUALIFY ROW_NUMBER() OVER (PARTITION BY id ORDER BY log_position DESC) = 1', ') AS c', 'ON t.id = c.id', 'WHEN MATCHED AND c.op = \'D\' AND c.log_position > t.log_position THEN DELETE', 'WHEN MATCHED AND c.log_position > t.log_position THEN', '  UPDATE SET status = c.status, amount = c.amount, log_position = c.log_position', 'WHEN NOT MATCHED AND c.op <> \'D\' THEN', '  INSERT (id, status, amount, log_position)', '  VALUES (c.id, c.status, c.amount, c.log_position);'],
    },
    checklist: ['The first copy and the changes join without a gap', 'The log is kept longer than your longest repair', 'Deletes are handled on purpose', 'A changed column stops the flow and tells someone', 'Counts are compared every day', 'Only the tables and columns that are needed leave the source'],
  },

  batch: {
    compare: { fresh: 'Hours to a day', waits: 'Nobody', volume: 'Millions of rows in one go', down: 'The run is late', twice: 'If a run is repeated', order: 'Whole files, one after the other', success: 'The job’s end state, and the row count' },
    kinds: [
      { name: 'Full load', what: 'Everything, every time. Simple, and it heals itself.', pick: 'Small tables such as materials or cost centres.' },
      { name: 'Load of changes', what: 'Only what is new since the last run, by time stamp or number.', pick: 'Large tables that grow: orders, postings.' },
      { name: 'File drop', what: 'One side puts files in storage or on SFTP, the other picks them up.', pick: 'Banks, partners and older systems.' },
      { name: 'Bulk load', what: 'The warehouse reads many files at once with its own load command.', pick: 'Snowflake, BigQuery, Redshift, Fabric.' },
      { name: 'Small groups', what: 'The same job every few minutes.', pick: 'When an hour is too slow, but streaming is not worth it.' },
    ],
    decide: [
      { ask: 'Which format?', answer: 'Parquet for analytics: typed, compressed, and read by column. CSV only for systems that know nothing else; then agree on the separator, the encoding and the date format.' },
      { ask: 'How does the reader know a file is complete?', answer: 'Write under a temporary name and rename it, or write a small list of the files and their row counts last.' },
      { ask: 'What if a run is repeated?', answer: 'Load into a staging table, check it, then replace one day’s part or merge by key. Then you can run any day again.' },
      { ask: 'From where does the next run go on?', answer: 'Store the highest time stamp or number that was loaded, and move it only after the load is finished. Overlap a little, because records can arrive late.' },
      { ask: 'When does it run?', answer: 'After the source has closed its day, and in one stated time zone. Think of the two nights a year when the clocks change.' },
      { ask: 'How big is a file?', answer: 'Many tiny files are slow, and one huge file cannot be read side by side. Roughly 100 MB to 1 GB each is a good start.' },
    ],
    layers: [
      ['Job’s identity', 'Reads the source, writes to one bucket'],
      ['Connection', 'Private line or VPN for large volumes; transfer between clouds costs money'],
      ['Landing storage', 'Closed to the public, with files deleted after a set time'],
      ['Loader’s identity', 'Reads that bucket, writes to one dataset'],
      ['Scheduler', 'Starts the jobs in order, and starts them again if they fail'],
    ],
    codes: [
      { code: 'Done, 1,240,118 rows', means: 'Loaded', todo: 'Compare the count with the source, then move the mark on' },
      { code: 'Done, 0 rows', means: 'Perhaps right, perhaps not', todo: 'Raise an alarm on days when there should be data' },
      { code: 'Done with errors', means: 'Some rows were left out', todo: 'Set the limit for bad rows to zero, or look at each one' },
      { code: 'Checksum mismatch', means: 'A file was damaged or not complete', todo: 'Transfer it again; do not load it' },
      { code: 'Failed', means: 'Nothing, or a part, is loaded', todo: 'Run again. It is safe if you load to staging first' },
    ],
    limits: [
      { what: 'BigQuery: size of one load job; load jobs per table in a day', value: '15 TB; 1,500', doc: { label: 'BigQuery quotas', url: `${G}/bigquery/quotas` } },
      { what: 'Amazon S3: largest object; largest upload in one request', value: '48.8 TiB; 5 GB', doc: { label: 'S3 multipart upload limits', url: `${A}/AmazonS3/latest/userguide/qfacts.html` } },
      { what: 'Cloud Storage: largest object', value: '5 TiB', doc: { label: 'Cloud Storage quotas', url: `${G}/storage/quotas` } },
    ],
    secure: ['Keys in a vault, or better none: let the job sign in with its own identity', 'Encrypt files for partners as well as the way they travel', 'Delete landed files after a set time', 'Scan files from outside before you open them', 'Watch the network cost of moving data out of a cloud'],
    watch: [
      { what: 'End time of the last good run', alarm: 'Later than the time it was promised for' },
      { what: 'Rows loaded, compared with a normal day', alarm: 'Less than half, or more than double' },
      { what: 'Rows refused', alarm: 'More than zero' },
      { what: 'Length of the run', alarm: 'More than half of the time between runs' },
    ],
    mistakes: [
      { wrong: 'Reading a file while it is still being written.', right: 'Rename it when it is complete, or wait for the list.' },
      { wrong: 'A second run doubles the day’s sales.', right: 'Replace the day, or merge by key.' },
      { wrong: 'A job that fails without a sound; the report shows yesterday’s numbers.', right: 'Put an alarm on “no good run since”, and not only on errors.' },
      { wrong: 'Everything starts at midnight.', right: 'Spread the starts, and let one job start the next.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'Storage Transfer Service', url: `${G}/storage-transfer/docs/overview` }, { label: 'BigQuery batch loading', url: `${G}/bigquery/docs/batch-loading-data` }] },
      { platform: 'AWS', items: [{ label: 'AWS DataSync', url: `${A}/datasync/latest/userguide/what-is-datasync.html` }, { label: 'AWS Glue', url: `${A}/glue/latest/dg/what-is-glue.html` }, { label: 'AWS Transfer Family (SFTP)', url: `${A}/transfer/latest/userguide/what-is-aws-transfer-family.html` }] },
      { platform: 'Azure', items: [{ label: 'Azure Data Factory', url: `${M}/azure/data-factory/introduction` }] },
      { platform: 'Infor', items: [ION] },
    ],
    code: {
      title: 'BigQuery SQL: load one day so that running it again is safe',
      plain: true,
      lines: ['-- 1. Load the files of one day into a staging table', 'LOAD DATA OVERWRITE staging.orders', 'FROM FILES (', "  format = 'PARQUET',", "  uris = ['gs://acme-landing/orders/2026-12-21/*.parquet']", ');', '', '-- 2. Stop here if nothing arrived', "ASSERT (SELECT COUNT(*) FROM staging.orders) > 0 AS 'No orders for this day';", '', '-- 3. Replace that day, all or nothing', 'BEGIN TRANSACTION;', "DELETE FROM sales.orders WHERE order_date = '2026-12-21';", 'INSERT INTO sales.orders SELECT * FROM staging.orders;', 'COMMIT TRANSACTION;'],
    },
    checklist: ['Any day can be loaded again without harm', 'The reader sees only complete files', 'Row counts are compared with the source', 'An alarm goes off when no run has finished', 'Landed files are deleted after a set time', 'The time zone is written down'],
  },

  ipaas: {
    compare: { fresh: 'Depends on the flow', waits: 'Depends on the flow', volume: 'Many flows, middle volumes', down: 'The platform keeps and retries', twice: 'Depends on the flow', order: 'Can be set for each flow', success: 'The message’s state in the monitor' },
    kinds: [
      { name: 'Integration flows', what: 'You draw the steps: receive, map, check, route, send.', pick: 'Processes that cross several systems.' },
      { name: 'Ready-made content', what: 'Flows built by the vendor or a partner, which you configure.', pick: 'Standard pairs, such as SuccessFactors to S/4HANA.' },
      { name: 'Common format', what: 'Every system maps once to a shared format. Infor calls its messages business object documents (BODs).', pick: 'Many systems that exchange the same things.' },
      { name: 'Partner exchange (EDI, B2B)', what: 'EDIFACT, X12 or AS2 with receipts and partner profiles.', pick: 'Suppliers, customers and carriers.' },
      { name: 'Runtime at home', what: 'The flows are managed in the cloud, but run beside your systems.', pick: 'Data that must not leave your network.' },
    ],
    decide: [
      { ask: 'What belongs in the platform?', answer: 'Routing, mapping, protocols and retries. Business rules belong in the systems that own them, or nobody will find them later.' },
      { ask: 'Map each pair, or through a common format?', answer: 'With two or three systems, map directly. With many, a common format saves work: ten systems need ten mappings each way, and not ninety.' },
      { ask: 'Who may change a flow?', answer: 'Treat flows as code: version control, a test system, and a transport to production with an approval.' },
      { ask: 'What happens to a failed message?', answer: 'The platform keeps it with its error. Decide who corrects it, and whether it can be sent again without harm.' },
      { ask: 'One platform or several?', answer: 'It is normal to use the ERP vendor’s for the ERP and the cloud’s for the rest. Agree which one owns a connection between them.' },
    ],
    layers: [
      ['Way in', 'An address for each flow, with its own sign-in'],
      ['Flow', 'Map, check, route: the steps you see in the monitor'],
      ['Stored credentials', 'One entry for each target, kept in the platform’s own vault'],
      ['Agent at home', 'SAP Cloud Connector or an on-premises gateway: only outgoing connections'],
      ['Monitor', 'One list of all messages, with their content and their errors'],
    ],
    codes: [
      { code: '200 with an answer', means: 'The flow ran to its end', todo: 'Use the answer' },
      { code: '202 Accepted', means: 'The platform has the message', todo: 'Follow it in the monitor by its message ID' },
      { code: 'Completed', means: 'Delivered to every target', todo: 'Nothing' },
      { code: 'Retry', means: 'A target is down; the platform tries again', todo: 'Wait, and look at the target' },
      { code: 'Failed, mapping error', means: 'The content does not fit', todo: 'Correct the data or the mapping, then send it again' },
    ],
    limits: [
      { what: 'Azure Logic Apps (multitenant): one message; one run', value: '100 MB, or 1 GB in chunks; 90 days', doc: { label: 'Logic Apps limits', url: `${M}/azure/logic-apps/logic-apps-limits-and-config` } },
      { what: 'Azure Logic Apps (multitenant): time to answer a request', value: '120 seconds', doc: { label: 'Logic Apps limits', url: `${M}/azure/logic-apps/logic-apps-limits-and-config` } },
      { what: 'Google Application Integration: a synchronous run; all data of a run', value: '2 minutes; 30 MB', doc: { label: 'Application Integration quotas', url: `${G}/application-integration/docs/quotas` } },
      { what: 'Amazon AppFlow: flow runs in a month', value: '10 million for each account', doc: { label: 'AppFlow quotas', url: `${A}/appflow/latest/userguide/service-quotas.html` } },
    ],
    secure: ['The platform can reach every system, so protect its administrators first', 'One technical user for each target and flow, and not one for all', 'The monitor shows message content: limit who sees it, and for how long', 'Rotate stored credentials, and prefer certificates or OAuth to passwords'],
    watch: [
      { what: 'Failed messages', alarm: 'Any in an important flow' },
      { what: 'Messages in retry', alarm: 'Longer than 30 minutes' },
      { what: 'Time through the flow', alarm: 'Double the usual' },
      { what: 'Messages used, compared with the contract', alarm: 'Above 80% of the tier' },
    ],
    mistakes: [
      { wrong: 'Pricing rules hidden in a mapping.', right: 'Keep rules in the system that owns the price.' },
      { wrong: 'Changing a flow directly in production.', right: 'Test, transport, approve.' },
      { wrong: 'The platform as a data pipe for millions of rows.', right: 'Use change capture or files, and let the platform start and watch them.' },
      { wrong: 'Buying a platform for one connection.', right: 'Write that one connection yourself.' },
    ],
    services: [
      { platform: 'SAP', items: [{ ...SAP_IS, label: 'Cloud Integration in Integration Suite' }] },
      { platform: 'Infor', items: [ION] },
      { platform: 'Google Cloud', items: [{ label: 'Application Integration', url: `${G}/application-integration/docs/overview` }] },
      { platform: 'AWS', items: [{ label: 'Amazon AppFlow', url: `${A}/appflow/latest/userguide/what-is-appflow.html` }, { label: 'AWS Step Functions', url: `${A}/step-functions/latest/dg/welcome.html` }] },
      { platform: 'Azure', items: [{ label: 'Azure Logic Apps', url: `${M}/azure/logic-apps/logic-apps-overview` }] },
    ],
    code: {
      title: 'A mapping written down before it is built',
      plain: true,
      lines: ['Shop field          SAP field                    Rule', '------------------  ---------------------------  ---------------------------------', 'order.id            PurchaseOrderByCustomer      as it is; used to find repeats', 'customer.id         SoldToParty                  look up in the customer table', 'line.sku            to_Item/Material             upper case; error if not found', 'line.qty            to_Item/RequestedQuantity    text with a full stop', '(fixed)             SalesOrganization            1710', '(fixed)             DistributionChannel          10'],
    },
    checklist: ['Every mapping is written down with its rules', 'Flows are in version control and move by transport', 'Each target has its own technical user', 'Failed messages have an owner and can be sent again', 'No business rule lives only in the platform', 'You know what one more message costs'],
  },

  identity: {
    compare: { fresh: 'Not about data', waits: 'The caller, for the token', volume: 'One exchange an hour', down: 'No new tokens', twice: 'Harmless', order: 'Does not matter', success: '200 with a token that ends soon' },
    kinds: [
      { name: 'Workload to cloud', what: 'A workload’s own token is exchanged for the other cloud’s token, with no stored key.', pick: 'Apps, jobs and pipelines that call another cloud.' },
      { name: 'People to apps (OIDC, SAML)', what: 'People sign in at the company’s identity provider, and the app trusts its answer.', pick: 'Single sign-on.' },
      { name: 'On behalf of a person', what: 'An app passes on who the person is, so the target checks that person’s rights.', pick: 'Agents and portals that show SAP or Microsoft 365 data.' },
      { name: 'Certificates', what: 'A server proves itself with a certificate and gets short-lived credentials.', pick: 'Servers in your own data centre.' },
      { name: 'Accounts kept in step (SCIM)', what: 'Joiners, movers and leavers are copied to the other system.', pick: 'Together with single sign-on, so that leavers lose access.' },
    ],
    decide: [
      { ask: 'Whom exactly do you trust?', answer: 'Not the whole provider. Check the issuer, the audience and the subject: this one workload, in this one project.' , doc: { label: 'AWS: OIDC federation', url: `${A}/IAM/latest/UserGuide/id_roles_providers_oidc.html` } },
      { ask: 'Whose rights apply?', answer: 'The app’s own, or the person’s? If an app with wide rights answers for everyone, people see data they should not.' },
      { ask: 'How long does a token live?', answer: 'As short as the work allows. A short token is the reason a leak does little harm.' },
      { ask: 'When do you get the next token?', answer: 'Keep the token and renew it a few minutes before it ends. The vendors’ libraries do this.' },
      { ask: 'Which standard is behind it?', answer: 'Token exchange, RFC 8693, for Google Cloud and others. AWS has its own call, AssumeRoleWithWebIdentity, with the same idea.', doc: { label: 'RFC 8693: OAuth 2.0 Token Exchange', url: 'https://datatracker.ietf.org/doc/html/rfc8693' } },
    ],
    layers: [
      ['Home identity', 'A managed identity, role or service account'],
      ['Trust', 'The other side’s rule: issuer, audience, subject'],
      ['Exchange', 'A token service that swaps one token for another'],
      ['Permission', 'A role for the federated identity, as small as possible'],
      ['Audit', 'Both sides log it: who asked, and what was done'],
    ],
    codes: [
      { code: '200 with a token', means: 'Trusted', todo: 'Use it until shortly before it ends' },
      { code: '400 invalid_grant, or InvalidIdentityToken', means: 'The token is old, or from an unknown issuer', todo: 'Get a fresh one; check the clock and the issuer’s address' },
      { code: '403 AccessDenied at the exchange', means: 'The trust rule does not fit', todo: 'Compare audience and subject letter by letter' },
      { code: '403 at the target', means: 'The exchange worked; the role is missing', todo: 'Grant the role to the federated identity' },
      { code: '401 after an hour', means: 'The token has ended', todo: 'Renew before the end, and not after' },
    ],
    limits: [
      { what: 'AWS, AssumeRoleWithWebIdentity: life of the credentials', value: '1 hour by default; from 15 minutes to 12 hours', doc: { label: 'AssumeRoleWithWebIdentity', url: `${A}/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html` } },
      { what: 'Google Cloud: life of an access token', value: '1 hour at most; 12 if your organisation allows it', doc: { label: 'IAM quotas and limits', url: `${G}/iam/quotas` } },
      { what: 'Microsoft Entra: life of an access token', value: '60 to 90 minutes by default', doc: { label: 'Entra: token lifetimes', url: `${M}/entra/identity-platform/configurable-token-lifetimes` } },
      { what: 'Microsoft Entra: trust rules for one app or managed identity', value: '20', doc: { label: 'Entra: federation considerations', url: `${M}/entra/workload-id/workload-identity-federation-considerations` } },
    ],
    secure: ['Always check the subject. A rule with only the issuer lets in every workload of that provider', 'No wildcards in a trust rule for production', 'Delete old access keys once federation works, or they remain the easy way in', 'Give test and production different identities'],
    watch: [
      { what: 'Failed exchanges', alarm: 'Several in a minute: a broken rule, or someone trying' },
      { what: 'Use of old access keys', alarm: 'Any, once you have moved' },
      { what: 'Changes to trust rules', alarm: 'Every one' },
      { what: 'Sign-ins from unknown places', alarm: 'Every one for a workload' },
    ],
    mistakes: [
      { wrong: 'Trusting every GitHub repository, because only the issuer is checked.', right: 'Name the repository and the branch in the subject.' },
      { wrong: 'A new token for each call.', right: 'Keep it until shortly before it ends.' },
      { wrong: 'Federation is live, and the old key is still in the pipeline.', right: 'Delete the key on the same day.' },
      { wrong: 'One federated identity for all apps.', right: 'One for each app, so that the log tells them apart.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'Workload Identity Federation', url: `${G}/iam/docs/workload-identity-federation` }] },
      { platform: 'AWS', items: [{ label: 'IAM OIDC federation', url: `${A}/IAM/latest/UserGuide/id_roles_providers_oidc.html` }, { label: 'IAM Roles Anywhere (certificates)', url: `${A}/rolesanywhere/latest/userguide/introduction.html` }] },
      { platform: 'Azure', items: [{ label: 'Workload identity federation in Entra', url: `${M}/entra/workload-id/workload-identity-federation` }] },
    ],
    code: {
      title: 'AWS trust rule: one Google Cloud service account, and nobody else',
      plain: true,
      lines: ['{', '  "Version": "2012-10-17",', '  "Statement": [{', '    "Effect": "Allow",', '    "Principal": { "Federated": "accounts.google.com" },', '    "Action": "sts:AssumeRoleWithWebIdentity",', '    "Condition": {', '      "StringEquals": {', '        "accounts.google.com:sub": "SERVICE_ACCOUNT_UNIQUE_ID",', '        "accounts.google.com:oaud": "https://orders.acme.example"', '      }', '    }', '  }]', '}'],
    },
    checklist: ['Issuer, audience and subject are all checked', 'Every workload has its own identity', 'Tokens live for an hour or less', 'Tokens are kept and renewed in time', 'The old keys are deleted', 'Changes to trust rules raise an alarm'],
  },

  query: {
    compare: { fresh: 'As fresh as the files', waits: 'The person who asks', volume: 'Large to scan, small to return', down: 'The query fails', twice: 'Harmless', order: 'Does not matter', success: 'Rows, and the bytes that were scanned' },
    kinds: [
      { name: 'The engine goes to the data', what: 'The query service runs in the other cloud, beside the storage. BigQuery Omni works this way.', pick: 'Large files that should not move.' },
      { name: 'Federated query', what: 'Your engine sends a part of the query to the other database and gets rows back.', pick: 'A few current rows from an operational database.' },
      { name: 'Shortcut or external table', what: 'A table definition in your catalogue that points to files elsewhere.', pick: 'Open formats such as Parquet and Iceberg.' },
      { name: 'Data sharing', what: 'The owner opens a live, read-only view to another account.', pick: 'Partners and subsidiaries on the same platform.' },
      { name: 'Virtual layer', what: 'A tool shows many sources as one database. SAP Datasphere can use remote tables.', pick: 'Reports that mix SAP and other data.' },
    ],
    decide: [
      { ask: 'How much is scanned, and how much comes back?', answer: 'You pay for the scan where the data is, and for the way back between clouds. Filter by date and choose columns, so that both are small.' },
      { ask: 'How often is the same data read?', answer: 'Now and then: query it there. Every hour by many people: one copy is cheaper and faster.' },
      { ask: 'Which part runs at the far side?', answer: 'Filters and sums should. Look at the query plan: if whole tables come back, the filter was not passed on.', doc: { label: 'BigQuery: federated queries', url: `${G}/bigquery/docs/federated-queries-intro` } },
      { ask: 'What does it do to the source?', answer: 'A heavy query on the ERP’s database slows down the ERP. Read from a replica, or only at night.' },
      { ask: 'Whose rights apply?', answer: 'Often one connection for everybody. Then you must set row and column rules in your own catalogue.' },
    ],
    layers: [
      ['Connection object', 'Holds the identity that reads the far storage'],
      ['Trust', 'The other cloud’s role that trusts this connection'],
      ['Permission', 'Read on one bucket or schema'],
      ['Catalogue', 'Table names, columns and who may see them'],
      ['Region', 'The query service must be offered where the data is'],
    ],
    codes: [
      { code: 'Done, with bytes scanned', means: 'The rows are there', todo: 'Look at the bytes: they are the bill' },
      { code: '403 from the storage', means: 'The connection’s role may not read', todo: 'Fix the role in the other cloud' },
      { code: 'Not found in this location', means: 'The dataset and the data are in different regions', todo: 'Create the dataset in the matching region' },
      { code: 'Resources or transfer exceeded', means: 'Too much comes back', todo: 'Sum up at the far side, or copy the data' },
      { code: 'Timeout', means: 'The scan is too large', todo: 'Filter by partition, or change to Parquet' },
    ],
    limits: [
      { what: 'BigQuery Omni: moved between clouds by one job', value: '60 GB', doc: { label: 'BigQuery quotas', url: `${G}/bigquery/quotas` } },
      { what: 'BigQuery Omni: moved in a day; results in a day', value: '1 TB; 1 TB for each project', doc: { label: 'BigQuery quotas', url: `${G}/bigquery/quotas` } },
      { what: 'Amazon Athena: longest SELECT', value: '30 minutes by default; can be raised', doc: { label: 'Athena quotas', url: `${A}/general/latest/gr/athena.html` } },
    ],
    secure: ['The connection’s role reads one prefix, and not the whole bucket', 'Set row and column rules in the catalogue, because the source does not see the person', 'Ask whether results may leave the region, and not only whether the files may', 'Set a limit on the bytes a query may scan'],
    watch: [
      { what: 'Bytes scanned for each query and person', alarm: 'One query above your daily average' },
      { what: 'Bytes moved between clouds', alarm: 'Above the budget' },
      { what: 'Time of the usual reports', alarm: 'Double the usual' },
      { what: 'Load on the source database', alarm: 'Above what its owner agreed to' },
    ],
    mistakes: [
      { wrong: 'SELECT * on ten years of files.', right: 'Name the columns, and filter by the partition.' },
      { wrong: 'A dashboard that queries the other cloud at every click.', right: 'Copy the small summary it needs.' },
      { wrong: 'Joining two large tables in two clouds.', right: 'Sum up the far one first, or move one of them.' },
      { wrong: 'CSV files without partitions.', right: 'Parquet in folders by date.' },
    ],
    services: [
      { platform: 'Google Cloud', items: [{ label: 'BigQuery Omni', url: `${G}/bigquery/docs/omni-introduction` }, { label: 'BigQuery federated queries', url: `${G}/bigquery/docs/federated-queries-intro` }] },
      { platform: 'AWS', items: [{ label: 'Athena federated query', url: `${A}/athena/latest/ug/federated-queries.html` }, { label: 'Amazon Redshift Spectrum', url: `${A}/redshift/latest/dg/c-getting-started-using-spectrum.html` }] },
      { platform: 'Azure', items: [{ label: 'OneLake shortcuts in Fabric', url: `${M}/fabric/onelake/onelake-shortcuts` }] },
    ],
    code: {
      title: 'BigQuery SQL: files in Amazon S3 as a table, and a query that returns little',
      plain: true,
      lines: ['CREATE EXTERNAL TABLE aws_sales.orders', 'WITH CONNECTION `aws-us-east-1.s3-read`', 'OPTIONS (', "  format = 'PARQUET',", "  uris = ['s3://acme-orders/orders/*']", ');', '', '-- Runs in AWS; only the sums come back', 'SELECT region, SUM(amount) AS total', 'FROM aws_sales.orders', "WHERE order_date >= '2026-12-01'", 'GROUP BY region;'],
    },
    checklist: ['The region of the data is supported', 'Files are in Parquet or Iceberg, in folders by date', 'Queries filter and sum at the far side', 'There is a limit on the bytes scanned', 'Row and column rules are set in the catalogue', 'You have compared the cost with one copy'],
  },
}
