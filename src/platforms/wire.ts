import type { Kind } from '../explorer/types'

/**
 * What one call to a cloud service looks like: the request as it is sent
 * and the answer that comes back, in each vendor's own format. Names, IDs
 * and values are samples. SDKs build these requests for you, and some of
 * them use gRPC or a binary protocol where this shows the same call as JSON.
 */

/** How a service words its errors. */
export type Family = 'google' | 's3' | 'aws' | 'awsjson' | 'azure' | 'azureai' | 'sql' | 'redis' | 'odata' | 'http' | 'openai' | 'claude' | 'mongo' | 'slack' | 'file' | 'kafka' | 'dns'

export interface Exchange {
  /** The operation in a few words. */
  what: string
  family: Family
  /** The request. A line that is exactly {auth} stands for the sign-in. */
  req: string[]
  code: string
  res: string[]
  /** Something about this format that is easy to miss. */
  note?: string
}

/** The content of a run that the samples quote. */
export interface Sample {
  question: string
  answer: string
  /** Passages found for the question. */
  passages?: string[]
  file: string
}

export const SAMPLE: Sample = { question: 'Which orders are late?', answer: 'Order 1000123 is two days late.', file: 'incoming/today.csv' }

export type Op = (s: Sample) => Exchange

const j = (v: unknown) => JSON.stringify(v, null, 2).split('\n')
const http = (line: string, host: string, body: string[] = [], ...headers: string[]) => [`${line} HTTP/1.1`, `Host: ${host}`, '{auth}', ...headers, ...(body.length ? ['', ...body] : [])]
const JSON_TYPE = 'Content-Type: application/json'
const answer = (body: string[], ...headers: string[]) => [...headers, ...(headers.length && body.length ? [''] : []), ...body]
const short = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const path = (f: string) => f.replaceAll('/', '%2F')

const CSV = ['order,customer,amount,due', '1000123,C-204,1000.00,2026-12-21', '1000124,C-311,420.00,2026-12-24']
const VECTOR = '[0.0131, -0.0427, 0.0088, …]'
const isPdf = (f: string) => f.endsWith('.pdf')
const content = (f: string) => (isPdf(f) ? ['%PDF-1.7 …(the file’s bytes)'] : CSV)
const type = (f: string) => `Content-Type: ${isPdf(f) ? 'application/pdf' : 'text/csv'}`

/* ------------------------------------------------------------------ The same on every cloud */

const app = (host: string, what = 'Call your own API'): Op => (s) => ({
  what,
  family: 'http',
  req: http('POST /chat', host, j({ question: s.question }), JSON_TYPE, 'X-Request-ID: 7f3c9a2e'),
  code: '200 OK',
  res: answer(j({ answer: s.answer }), JSON_TYPE, 'X-Request-ID: 7f3c9a2e'),
})

/** What a name lookup, a web firewall and a dashboard exchange, whoever runs them. */
const EDGE: Record<string, Op> = {
  'dns.read': () => ({ what: 'Ask for an address', family: 'dns', req: ['shop.example.  IN  A  ?'], code: 'NOERROR', res: ['shop.example.  300  IN  A  203.0.113.10'], note: '300 is the lifetime (TTL) in seconds. Until then the answer is remembered, even if you change the record.' }),
  'waf.read': app('shop.example', 'Call through the firewall'),
  'bi.read': () => ({ what: 'Open a report', family: 'http', req: ['GET /reports/sales HTTP/1.1', 'Host: reports.example', 'Cookie: session=…'], code: '200 OK', res: ['Content-Type: application/json', '', ...j({ chart: 'Sales by region', rows: [['Asia', 418200], ['Europe', 391750]], updated: '2026-12-25T02:06:00Z' })] }),
}

const ORDER = { order: '1000123', status: 'open' }

/** The methods a reader can send to their own service: request line, body sent, status and body back. */
const METHODS: Record<string, { what: string; line: string; body?: unknown; code: string; res?: unknown }> = {
  'run.invoke': { what: 'Read an order', line: 'GET /orders/1000123', code: '200 OK', res: ORDER },
  'run.post': { what: 'Create an order', line: 'POST /orders', body: { customer: 'C-204', total: 1000 }, code: '201 Created', res: ORDER },
  'run.put': { what: 'Replace an order', line: 'PUT /orders/1000123', body: { customer: 'C-204', total: 1000, status: 'shipped' }, code: '200 OK', res: { order: '1000123', status: 'shipped' } },
  'run.delete': { what: 'Delete an order', line: 'DELETE /orders/1000123', code: '204 No Content' },
}

/** The call to your own app, sent with the method the reader chose. Any other exchange comes back as it is. */
export function withMethod(x: Exchange, action: string): Exchange {
  const m = METHODS[action]
  if (!m || !x.req[0].startsWith('POST /chat ')) return x
  const host = x.req[1].slice('Host: '.length)
  return {
    ...x,
    what: m.what,
    req: http(m.line, host, m.body ? j(m.body) : [], ...(m.body ? [JSON_TYPE] : []), ...(action === 'run.post' ? ['Idempotency-Key: 7f3c9a2e'] : []), 'X-Request-ID: 7f3c9a2e'),
    code: m.code,
    res: m.res ? answer(j(m.res), JSON_TYPE, 'X-Request-ID: 7f3c9a2e') : ['X-Request-ID: 7f3c9a2e'],
  }
}

const sql = (dialect = 'PostgreSQL'): Record<string, Op> => ({
  'sql.read': () => ({ what: 'Run a query', family: 'sql', req: ['-- parameters: $1 = \'open\'', 'SELECT id, status, due', 'FROM orders', 'WHERE status = $1', 'ORDER BY due LIMIT 50;'], code: 'SELECT 2', res: [' id      | status | due', '---------+--------+------------', ' 1000123 | open   | 2026-12-21', ' 1000124 | open   | 2026-12-24'], note: `${dialect} answers with a command tag, not an HTTP status. Errors carry a five-character SQLSTATE.` }),
  'sql.write': () => ({ what: 'Insert or update a row', family: 'sql', req: ['INSERT INTO orders (id, status, due)', 'VALUES ($1, $2, $3)', 'ON CONFLICT (id) DO UPDATE', '  SET status = EXCLUDED.status, due = EXCLUDED.due;'], code: 'INSERT 0 1', res: ['One row written.'], note: 'ON CONFLICT makes a repeat harmless: the same order sent twice still gives one row.' }),
  'sql.update': () => ({ what: 'Update a row', family: 'sql', req: ['UPDATE orders SET status = $2', 'WHERE id = $1;'], code: 'UPDATE 1', res: ['One row changed.'] }),
  'sql.delete': () => ({ what: 'Delete a row', family: 'sql', req: ['DELETE FROM orders WHERE id = $1;'], code: 'DELETE 1', res: ['One row deleted.'] }),
})

const redis: Record<string, Op> = {
  'memorystore.read': (s) => ({ what: 'Look up a cached answer', family: 'redis', req: [`GET answer:${short(s.question, 40)}`], code: 'nil', res: ['(nil)'], note: 'Redis has no status codes. nil means the key is not there, which is a normal answer.' }),
  'memorystore.hit': (s) => ({ what: 'Look up a cached answer', family: 'redis', req: [`GET answer:${short(s.question, 40)}`], code: 'value', res: [`"${s.answer}"`] }),
  'memorystore.write': (s) => ({ what: 'Store the answer', family: 'redis', req: [`SET answer:${short(s.question, 40)} "${short(s.answer, 60)}" EX 3600`], code: 'OK', res: ['OK'], note: 'EX 3600 makes the entry expire after an hour, so an old answer cannot live for ever.' }),
}

const toolCall = (s: Sample) => ({ name: 'search', args: { query: s.question } })
const asked = (s: Sample) => (s.passages?.length ? `Answer only from these passages and cite them:\n1. ${short(s.passages[0], 80)}\n…\nQuestion: ${s.question}` : s.question)

/** A mounted share is used with ordinary file calls; the operating system turns them into NFS or SMB. */
const files = (mount: string, note: string): Record<string, Op> => ({
  'files.read': (s) => ({ what: 'Read a shared file', family: 'file', req: [`# mounted once: ${mount}`, `open("/mnt/shared/${s.file}", "r")`, 'read()', 'close()'], code: 'Read', res: content(s.file), note }),
  'files.write': (s) => ({ what: 'Write a shared file', family: 'file', req: [`# mounted once: ${mount}`, `open("/mnt/shared/${s.file}", "w")`, 'write(…)', 'close()', '', ...content(s.file)], code: 'Written', res: ['Saved. Every machine that mounts the share can now read the file.'], note }),
})

/* ------------------------------------------------------------------ Google Cloud */

const GP = 'projects/PROJECT_ID'
const GL = `${GP}/locations/us-central1`
const AI = 'us-central1-aiplatform.googleapis.com'

const gcp: Record<string, Op> = {
  'kafka.write': () => ({ what: 'Send a record', family: 'kafka', req: ['PRODUCE topic=orders acks=all', 'key: 1000123', 'value: { "order": "1000123" }'], code: 'Acknowledged', res: ['partition: 0', 'offset: 5012'], note: 'Records with the same key stay in order, because they go to the same partition.' }),
  'kafka.read': () => ({ what: 'Read records', family: 'kafka', req: ['FETCH topic=orders group=orders-worker', 'from offset: 5012'], code: 'Records', res: ['partition: 0, offset: 5012', 'key: 1000123', 'value: { "order": "1000123" }'], note: 'Reading does not delete a record. The group stores how far it has read.' }),
  ...files('mount -t nfs 10.0.0.2:/shared /mnt/shared', 'File locks do not work when Cloud Run mounts the share, so let one writer change a file at a time.'),
  ...sql(),
  ...redis,
  'storage.read': (s) => ({ what: 'Read one object', family: 'google', req: http(`GET /storage/v1/b/acme-orders/o/${path(s.file)}?alt=media`, 'storage.googleapis.com'), code: '200 OK', res: answer(content(s.file), type(s.file), 'x-goog-generation: 1766448000123456') }),
  'storage.write': (s) => ({ what: 'Create an object', family: 'google', req: http(`POST /upload/storage/v1/b/acme-orders/o?uploadType=media&name=${path(s.file)}`, 'storage.googleapis.com', content(s.file), type(s.file)), code: '200 OK', res: j({ kind: 'storage#object', name: s.file, bucket: 'acme-orders', generation: '1766448000123456' }) }),
  'storage.list': () => ({ what: 'List objects', family: 'google', req: http('GET /storage/v1/b/acme-orders/o?prefix=incoming/', 'storage.googleapis.com'), code: '200 OK', res: j({ kind: 'storage#objects', items: [{ name: 'incoming/today.csv', size: '18204' }, { name: '… 23 more' }] }), note: 'A long list comes in pages. Ask again with nextPageToken until there is none.' }),
  'storage.delete': (s) => ({ what: 'Delete an object', family: 'google', req: http(`DELETE /storage/v1/b/acme-orders/o/${path(s.file)}`, 'storage.googleapis.com'), code: '204 No Content', res: [] }),
  'storage.signedUrl': (s) => ({ what: 'Open a signed URL', family: 'google', req: [`GET /acme-orders/${s.file}?X-Goog-Algorithm=GOOG4-RSA-SHA256`, '    &X-Goog-Credential=app%40PROJECT_ID.iam.gserviceaccount.com%2F…', '    &X-Goog-Expires=900', '    &X-Goog-Signature=5b1f… HTTP/1.1', 'Host: storage.googleapis.com'], code: '200 OK', res: answer(content(s.file), type(s.file)), note: 'There is no Authorization header. The signature in the address is the access, for 900 seconds.' }),
  'storage.lifecycle': () => ({ what: 'Set a lifecycle rule', family: 'google', req: http('PATCH /storage/v1/b/acme-orders', 'storage.googleapis.com', j({ lifecycle: { rule: [{ action: { type: 'SetStorageClass', storageClass: 'NEARLINE' }, condition: { age: 30 } }] } }), JSON_TYPE), code: '200 OK', res: j({ kind: 'storage#bucket', name: 'acme-orders' }) }),
  'run.read': app('orders-abc123-uc.a.run.app'),
  'functions.read': app('orders-fn-abc123-uc.a.run.app'),
  'gke.read': app('orders.internal.example.com'),
  'gce.read': app('orders-vm.internal.example.com'),
  'run.deploy': () => ({ what: 'Deploy a revision', family: 'google', req: http(`PATCH /v2/${GL}/services/orders`, 'run.googleapis.com', j({ template: { containers: [{ image: 'us-central1-docker.pkg.dev/PROJECT_ID/app/orders:v2' }] } }), JSON_TYPE), code: '200 OK', res: j({ name: `${GL}/operations/OPERATION_ID`, done: false }), note: '200 means the deployment has started. Ask the operation until done is true.' }),
  'secret.read': () => ({ what: 'Read a secret’s latest version', family: 'google', req: http(`GET /v1/${GP}/secrets/api-key/versions/latest:access`, 'secretmanager.googleapis.com'), code: '200 OK', res: j({ name: 'projects/123456789/secrets/api-key/versions/3', payload: { data: '(the secret, Base64)' } }) }),
  'secret.write': () => ({ what: 'Add a secret version', family: 'google', req: http(`POST /v1/${GP}/secrets/api-key:addVersion`, 'secretmanager.googleapis.com', j({ payload: { data: '(the new secret, Base64)' } }), JSON_TYPE), code: '200 OK', res: j({ name: 'projects/123456789/secrets/api-key/versions/4', state: 'ENABLED' }) }),
  'bigquery.read': () => ({ what: 'Run a query', family: 'google', req: http(`POST /bigquery/v2/${GP}/queries`, 'bigquery.googleapis.com', j({ query: 'SELECT region, SUM(amount) AS sales FROM sales.orders GROUP BY region', useLegacySql: false, maximumBytesBilled: '2000000000' }), JSON_TYPE), code: '200 OK', res: j({ jobComplete: true, totalRows: '12', totalBytesProcessed: '1288490188', rows: [{ f: [{ v: 'Asia' }, { v: '418200' }] }, '… 11 more'] }), note: 'jobComplete can be false on a long query. Then ask for the results again with the job’s ID.' }),
  'bigquery.write': () => ({ what: 'Stream rows into a table', family: 'google', req: http(`POST /bigquery/v2/${GP}/datasets/sales/tables/orders/insertAll`, 'bigquery.googleapis.com', j({ rows: [{ insertId: '1000123', json: { id: '1000123', amount: 1000, due: '2026-12-21' } }] }), JSON_TYPE), code: '200 OK', res: j({ kind: 'bigquery#tableDataInsertAllResponse' }), note: 'A bad row still answers 200. Always look for insertErrors in the body.' }),
  'bigquery.change': () => ({ what: 'Change rows with SQL', family: 'google', req: http(`POST /bigquery/v2/${GP}/queries`, 'bigquery.googleapis.com', j({ query: "UPDATE sales.orders SET status = 'shipped' WHERE id = '1000123'", useLegacySql: false }), JSON_TYPE), code: '200 OK', res: j({ jobComplete: true, numDmlAffectedRows: '1' }) }),
  'pubsub.write': () => ({ what: 'Publish a message', family: 'google', req: http(`POST /v1/${GP}/topics/orders:publish`, 'pubsub.googleapis.com', j({ messages: [{ data: 'eyJvcmRlciI6IjEwMDAxMjMifQ==', attributes: { type: 'order.created' } }] }), JSON_TYPE), code: '200 OK', res: j({ messageIds: ['13280042119930'] }), note: 'data is Base64. 200 means Pub/Sub has stored the message, not that anyone has handled it.' }),
  'pubsub.read': () => ({ what: 'Pull messages', family: 'google', req: http(`POST /v1/${GP}/subscriptions/orders-worker:pull`, 'pubsub.googleapis.com', j({ maxMessages: 10 }), JSON_TYPE), code: '200 OK', res: j({ receivedMessages: [{ ackId: 'RVNEUAYWLF1…', message: { data: 'eyJvcmRlciI6IjEwMDAxMjMifQ==', messageId: '13280042119930' } }] }), note: 'The message comes back again unless you acknowledge its ackId in time.' }),
  'tasks.read': () => ({ what: 'Add a task', family: 'google', req: http(`POST /v2/${GL}/queues/orders/tasks`, 'cloudtasks.googleapis.com', j({ task: { httpRequest: { httpMethod: 'POST', url: 'https://orders-abc123-uc.a.run.app/work', body: 'eyJvcmRlciI6IjEwMDAxMjMifQ==', oidcToken: { serviceAccountEmail: 'tasks@PROJECT_ID.iam.gserviceaccount.com' } } } }), JSON_TYPE), code: '200 OK', res: j({ name: `${GL}/queues/orders/tasks/2917360`, scheduleTime: '2026-12-23T09:00:00Z' }) }),
  'workflows.read': () => ({ what: 'Start a workflow', family: 'google', req: http(`POST /v1/${GL}/workflows/orders/executions`, 'workflowexecutions.googleapis.com', j({ argument: '{"order":"1000123"}' }), JSON_TYPE), code: '200 OK', res: j({ name: `projects/123456789/locations/us-central1/workflows/orders/executions/EXECUTION_ID`, state: 'ACTIVE' }), note: 'ACTIVE means it has started. Ask the execution for its result.' }),
  'firestore.read': () => ({ what: 'Read a document', family: 'google', req: http(`GET /v1/${GP}/databases/(default)/documents/sessions/asha-42`, 'firestore.googleapis.com'), code: '200 OK', res: j({ name: `${GP}/databases/(default)/documents/sessions/asha-42`, fields: { turns: { integerValue: '2' }, last: { stringValue: 'Can I return a sale item?' } }, updateTime: '2026-12-23T08:58:11Z' }), note: 'Client libraries make the same call over gRPC.' }),
  'firestore.write': () => ({ what: 'Write a document', family: 'google', req: http(`PATCH /v1/${GP}/databases/(default)/documents/orders/1000123?updateMask.fieldPaths=status`, 'firestore.googleapis.com', j({ fields: { status: { stringValue: 'shipped' } } }), JSON_TYPE), code: '200 OK', res: j({ name: `${GP}/databases/(default)/documents/orders/1000123`, updateTime: '2026-12-23T09:00:00Z' }) }),
  'firestore.delete': () => ({ what: 'Delete a document', family: 'google', req: http(`DELETE /v1/${GP}/databases/(default)/documents/orders/1000123`, 'firestore.googleapis.com'), code: '200 OK', res: ['{}'], note: 'Deleting a document that is not there also answers 200.' }),
  'gemini.read': (s) => ({ what: 'Generate an answer', family: 'google', req: http(`POST /v1/${GL}/publishers/google/models/MODEL_ID:generateContent`, AI, j({ contents: [{ role: 'user', parts: [{ text: asked(s) }] }] }), JSON_TYPE), code: '200 OK', res: j({ candidates: [{ content: { role: 'model', parts: [{ text: s.answer }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 412, candidatesTokenCount: 58, totalTokenCount: 470 } }), note: 'Check finishReason. MAX_TOKENS or SAFETY also come with 200, and the text is then cut short or missing.' }),
  'gemini.plan': (s) => ({ what: 'Ask which tool to call', family: 'google', req: http(`POST /v1/${GL}/publishers/google/models/MODEL_ID:generateContent`, AI, j({ contents: [{ role: 'user', parts: [{ text: s.question }] }], tools: [{ functionDeclarations: [{ name: 'search', description: 'Find passages in the handbook' }] }] }), JSON_TYPE), code: '200 OK', res: j({ candidates: [{ content: { role: 'model', parts: [{ functionCall: toolCall(s) }] }, finishReason: 'STOP' }] }), note: 'The model asks for a call. It never makes the call itself.' }),
  'embeddings.read': (s) => ({ what: 'Turn text into a vector', family: 'google', req: http(`POST /v1/${GL}/publishers/google/models/gemini-embedding-001:predict`, AI, j({ instances: [{ content: s.question }] }), JSON_TYPE), code: '200 OK', res: ['{ "predictions": [{ "embeddings": {', '    "statistics": { "token_count": 9 },', `    "values": ${VECTOR}`, '} }] }'] }),
  'vectorsearch.read': () => ({ what: 'Find the nearest vectors', family: 'google', req: http(`POST /v1/${GL}/indexEndpoints/ENDPOINT_ID:findNeighbors`, 'ENDPOINT_DOMAIN', ['{ "deployedIndexId": "handbook",', '  "queries": [{', `    "datapoint": { "featureVector": ${VECTOR} },`, '    "neighborCount": 3', '} ] }'], JSON_TYPE), code: '200 OK', res: j({ nearestNeighbors: [{ neighbors: [{ datapoint: { datapointId: 'handbook-p4-1' }, distance: 0.87 }, { datapoint: { datapointId: 'handbook-p4-2' }, distance: 0.83 }, { datapoint: { datapointId: 'handbook-p5-1' }, distance: 0.79 }] }] }), note: 'It returns IDs, not text. The app looks the text up by ID.' }),
  'vectorsearch.write': () => ({ what: 'Add vectors to the index', family: 'google', req: http(`POST /v1/${GL}/indexes/INDEX_ID:upsertDatapoints`, AI, ['{ "datapoints": [', `  { "datapointId": "handbook-p4-1", "featureVector": ${VECTOR} },`, '  … 47 more', '] }'], JSON_TYPE), code: '200 OK', res: ['{}'] }),
  'docai.read': (s) => ({ what: 'Read a document’s text', family: 'google', req: http(`POST /v1/${GP}/locations/us/processors/PROCESSOR_ID:process`, 'us-documentai.googleapis.com', j({ rawDocument: { mimeType: 'application/pdf', content: `(${s.file}, Base64)` } }), JSON_TYPE), code: '200 OK', res: j({ document: { text: 'Returns: items can be returned within 30 days…', pages: [{ pageNumber: 1 }, '… 11 more'] } }) }),
  'agent.read': (s) => ({ what: 'Ask the agent', family: 'google', req: http(`POST /v1/${GL}/reasoningEngines/AGENT_ID:query`, AI, j({ input: { message: s.question } }), JSON_TYPE), code: '200 OK', res: j({ output: { text: s.answer } }), note: 'What goes in input and output depends on the methods your agent offers.' }),
  'apigw.read': app('orders-gateway-abc123.uc.gateway.dev', 'Call through the gateway'),
  'lb.read': app('app.example.com', 'Call through the load balancer'),
  'cdn.read': app('app.example.com', 'Call through the CDN'),
  'spark.read': () => ({ what: 'Submit a Spark job', family: 'google', req: http(`POST /v1/${GP}/locations/us-central1/batches?batchId=sales-20261224`, 'dataproc.googleapis.com', j({ pysparkBatch: { mainPythonFileUri: 'gs://acme-orders/jobs/sales.py', args: ['--day=2026-12-24'] }, environmentConfig: { executionConfig: { serviceAccount: 'report@PROJECT_ID.iam.gserviceaccount.com' } } }), JSON_TYPE), code: '200 OK', res: j({ name: `${GP}/regions/us-central1/operations/OPERATION_ID` }), note: 'The answer is an operation, not the result. The API kept its address from the time when the service was called Dataproc.' }),
}

/* ------------------------------------------------------------------ AWS */

const R = 'eu-west-1'
const arn = (service: string, rest: string) => `arn:aws:${service}:${R}:111122223333:${rest}`
const target = (host: string, action: string, body: unknown, version = '1.1') => http('POST /', host, Array.isArray(body) ? (body as string[]) : j(body), `X-Amz-Target: ${action}`, `Content-Type: application/x-amz-json-${version}`)
const BEDROCK = `bedrock-runtime.${R}.amazonaws.com`

const aws: Record<string, Op> = {
  ...files('mount -t efs -o tls,iam fs-0123456789abcdef0:/ /mnt/shared', 'NFS locks are advisory: they protect a file only if every program asks for the lock.'),
  ...sql(),
  ...redis,
  'storage.read': (s) => ({ what: 'Read one object', family: 's3', req: http(`GET /${s.file}`, `acme-orders.s3.${R}.amazonaws.com`), code: '200 OK', res: answer(content(s.file), type(s.file), 'ETag: "9b2cf535f27731c974343645a3985328"', 'x-amz-request-id: 4F1C8B2E9D7A6053'), note: 'Keep x-amz-request-id in your logs. AWS Support asks for it.' }),
  'storage.write': (s) => ({ what: 'Create an object', family: 's3', req: http(`PUT /${s.file}`, `acme-orders.s3.${R}.amazonaws.com`, content(s.file), type(s.file)), code: '200 OK', res: ['ETag: "9b2cf535f27731c974343645a3985328"', 'x-amz-request-id: 4F1C8B2E9D7A6053'] }),
  'storage.list': () => ({ what: 'List objects', family: 's3', req: http('GET /?list-type=2&prefix=incoming/', `acme-orders.s3.${R}.amazonaws.com`), code: '200 OK', res: ['<ListBucketResult>', '  <KeyCount>24</KeyCount>', '  <IsTruncated>false</IsTruncated>', '  <Contents><Key>incoming/today.csv</Key><Size>18204</Size></Contents>', '  …', '</ListBucketResult>'], note: 'One answer holds at most 1,000 keys. IsTruncated says whether there are more.' }),
  'storage.delete': (s) => ({ what: 'Delete an object', family: 's3', req: http(`DELETE /${s.file}`, `acme-orders.s3.${R}.amazonaws.com`), code: '204 No Content', res: ['x-amz-request-id: 4F1C8B2E9D7A6053'] }),
  'storage.signedUrl': (s) => ({ what: 'Open a presigned URL', family: 's3', req: [`GET /${s.file}?X-Amz-Algorithm=AWS4-HMAC-SHA256`, '    &X-Amz-Credential=ASIA…%2F20261223%2Feu-west-1%2Fs3%2Faws4_request', '    &X-Amz-Expires=900', '    &X-Amz-Signature=5b1f… HTTP/1.1', `Host: acme-orders.s3.${R}.amazonaws.com`], code: '200 OK', res: answer(content(s.file), type(s.file)), note: 'There is no Authorization header. The signature in the address is the access, for 900 seconds.' }),
  'storage.restore': (s) => ({ what: 'Restore an archived object', family: 's3', req: http(`POST /${s.file}?restore`, `acme-orders.s3.${R}.amazonaws.com`, ['<RestoreRequest>', '  <Days>7</Days>', '  <GlacierJobParameters><Tier>Standard</Tier></GlacierJobParameters>', '</RestoreRequest>']), code: '202 Accepted', res: ['x-amz-request-id: 4F1C8B2E9D7A6053'], note: '202 means the restore has started. Reading the object before it ends gives 403 InvalidObjectState.' }),
  'storage.lifecycle': () => ({ what: 'Set a lifecycle rule', family: 's3', req: http('PUT /?lifecycle', `acme-orders.s3.${R}.amazonaws.com`, ['<LifecycleConfiguration><Rule>', '  <ID>cool-down</ID><Status>Enabled</Status><Filter/>', '  <Transition><Days>30</Days><StorageClass>STANDARD_IA</StorageClass></Transition>', '</Rule></LifecycleConfiguration>']), code: '200 OK', res: ['x-amz-request-id: 4F1C8B2E9D7A6053'], note: 'This replaces every rule the bucket had, so send the old ones too.' }),
  'run.read': app('orders.internal.example.com'),
  'functions.read': app(`abc123.lambda-url.${R}.on.aws`, 'Call the function URL'),
  'gke.read': app('orders.internal.example.com'),
  'gce.read': app('orders-vm.internal.example.com'),
  'run.deploy': () => ({ what: 'Deploy a new version', family: 'awsjson', req: target(`ecs.${R}.amazonaws.com`, 'AmazonEC2ContainerServiceV20141113.UpdateService', { cluster: 'shop', service: 'orders', taskDefinition: 'orders:2' }), code: '200 OK', res: j({ service: { serviceName: 'orders', deployments: [{ status: 'PRIMARY', rolloutState: 'IN_PROGRESS' }] } }), note: '200 means the rollout has started. Wait for rolloutState COMPLETED.' }),
  'functions.deploy': () => ({ what: 'Upload new code', family: 'aws', req: http('PUT /2015-03-31/functions/orders/code', `lambda.${R}.amazonaws.com`, j({ S3Bucket: 'acme-builds', S3Key: 'orders-v2.zip' }), JSON_TYPE), code: '200 OK', res: j({ FunctionName: 'orders', LastUpdateStatus: 'InProgress' }), note: 'Wait until LastUpdateStatus is Successful before you call it.' }),
  'secret.read': () => ({ what: 'Read a secret', family: 'awsjson', req: target(`secretsmanager.${R}.amazonaws.com`, 'secretsmanager.GetSecretValue', { SecretId: 'orders/api-key' }), code: '200 OK', res: j({ Name: 'orders/api-key', SecretString: '(the secret)', VersionStages: ['AWSCURRENT'] }) }),
  'secret.write': () => ({ what: 'Add a secret version', family: 'awsjson', req: target(`secretsmanager.${R}.amazonaws.com`, 'secretsmanager.PutSecretValue', { SecretId: 'orders/api-key', SecretString: '(the new secret)' }), code: '200 OK', res: j({ Name: 'orders/api-key', VersionStages: ['AWSCURRENT'] }) }),
  'bigquery.read': () => ({ what: 'Start a query', family: 'awsjson', req: target(`athena.${R}.amazonaws.com`, 'AmazonAthena.StartQueryExecution', { QueryString: 'SELECT region, SUM(amount) AS sales FROM sales.orders GROUP BY region', WorkGroup: 'reports' }), code: '200 OK', res: j({ QueryExecutionId: 'a1b2c3d4-5678-90ab-cdef-111122223333' }), note: 'The answer is only an ID. Ask GetQueryExecution until it says SUCCEEDED, then read the 12 rows with GetQueryResults.' }),
  'pubsub.write': () => ({ what: 'Publish a message', family: 'aws', req: http('POST /', `sns.${R}.amazonaws.com`, [`Action=Publish&TopicArn=${arn('sns', 'orders')}`, '&Message={"order":"1000123","type":"order.created"}', '&Version=2010-03-31'], 'Content-Type: application/x-www-form-urlencoded'), code: '200 OK', res: ['<PublishResponse><PublishResult>', '  <MessageId>94f20ce6-13c5-43a0-9a9e-ca52d816e90b</MessageId>', '</PublishResult></PublishResponse>'], note: 'The body is shown before URL encoding. 200 means SNS has the message, not that a subscriber handled it.' }),
  'tasks.write': () => ({ what: 'Send a message', family: 'awsjson', req: target(`sqs.${R}.amazonaws.com`, 'AmazonSQS.SendMessage', { QueueUrl: `https://sqs.${R}.amazonaws.com/111122223333/orders`, MessageBody: '{"order":"1000123"}' }, '1.0'), code: '200 OK', res: j({ MessageId: '5fea7756-0ea4-451a-a703-a558b933e274', MD5OfMessageBody: 'fafb00f5732ab283681e124bf8747ed1' }) }),
  'tasks.read': () => ({ what: 'Receive messages', family: 'awsjson', req: target(`sqs.${R}.amazonaws.com`, 'AmazonSQS.ReceiveMessage', { QueueUrl: `https://sqs.${R}.amazonaws.com/111122223333/orders`, MaxNumberOfMessages: 10, WaitTimeSeconds: 20 }, '1.0'), code: '200 OK', res: j({ Messages: [{ MessageId: '5fea7756-0ea4-451a-a703-a558b933e274', ReceiptHandle: 'AQEBwJnKyrHigUMZj6…', Body: '{"order":"1000123"}' }] }), note: 'Delete the message with its ReceiptHandle when you are done, or it comes back.' }),
  'eventbridge.write': () => ({ what: 'Put an event on the bus', family: 'awsjson', req: target(`events.${R}.amazonaws.com`, 'AWSEvents.PutEvents', { Entries: [{ Source: 'acme.orders', DetailType: 'order.created', Detail: '{"order":"1000123"}', EventBusName: 'shop' }] }), code: '200 OK', res: j({ FailedEntryCount: 0, Entries: [{ EventId: '11710aed-b79e-4468-a20b-bb3c0c3b4860' }] }), note: '200 can still hide a failure. Check FailedEntryCount.' }),
  'kinesis.write': () => ({ what: 'Put a record on the stream', family: 'awsjson', req: target(`kinesis.${R}.amazonaws.com`, 'Kinesis_20131202.PutRecord', { StreamName: 'orders', PartitionKey: '1000123', Data: 'eyJvcmRlciI6IjEwMDAxMjMifQ==' }), code: '200 OK', res: j({ ShardId: 'shardId-000000000000', SequenceNumber: '49546986683135544286507457936321625675700192471156785154' }), note: 'Records with the same PartitionKey stay in order.' }),
  'kinesis.read': () => ({ what: 'Read records from a shard', family: 'awsjson', req: target(`kinesis.${R}.amazonaws.com`, 'Kinesis_20131202.GetRecords', { ShardIterator: 'AAAAAAAAAAHSywl…', Limit: 100 }), code: '200 OK', res: j({ Records: [{ PartitionKey: '1000123', Data: 'eyJvcmRlciI6IjEwMDAxMjMifQ==' }], NextShardIterator: 'AAAAAAAAAAEDOW3…', MillisBehindLatest: 0 }), note: 'An empty Records list is normal. Go on with NextShardIterator.' }),
  'workflows.read': () => ({ what: 'Start a state machine', family: 'awsjson', req: target(`states.${R}.amazonaws.com`, 'AWSStepFunctions.StartExecution', { stateMachineArn: arn('states', 'stateMachine:orders'), input: '{"order":"1000123"}' }, '1.0'), code: '200 OK', res: j({ executionArn: arn('states', 'execution:orders:7f3c9a2e'), startDate: 1766480400 }), note: '200 means it has started. DescribeExecution gives the result.' }),
  'firestore.read': () => ({ what: 'Read an item', family: 'awsjson', req: target(`dynamodb.${R}.amazonaws.com`, 'DynamoDB_20120810.GetItem', { TableName: 'sessions', Key: { id: { S: 'asha-42' } } }, '1.0'), code: '200 OK', res: j({ Item: { id: { S: 'asha-42' }, turns: { N: '2' }, last: { S: 'Can I return a sale item?' } } }), note: 'An item that does not exist answers 200 with an empty body, not 404.' }),
  'firestore.write': () => ({ what: 'Write an item', family: 'awsjson', req: target(`dynamodb.${R}.amazonaws.com`, 'DynamoDB_20120810.PutItem', { TableName: 'orders', Item: { id: { S: '1000123' }, status: { S: 'shipped' } } }, '1.0'), code: '200 OK', res: ['{}'] }),
  'firestore.update': () => ({ what: 'Update an item', family: 'awsjson', req: target(`dynamodb.${R}.amazonaws.com`, 'DynamoDB_20120810.UpdateItem', { TableName: 'orders', Key: { id: { S: '1000123' } }, UpdateExpression: 'SET #s = :s', ExpressionAttributeNames: { '#s': 'status' }, ExpressionAttributeValues: { ':s': { S: 'shipped' } } }, '1.0'), code: '200 OK', res: ['{}'] }),
  'firestore.delete': () => ({ what: 'Delete an item', family: 'awsjson', req: target(`dynamodb.${R}.amazonaws.com`, 'DynamoDB_20120810.DeleteItem', { TableName: 'orders', Key: { id: { S: '1000123' } } }, '1.0'), code: '200 OK', res: ['{}'] }),
  'gemini.read': (s) => ({ what: 'Generate an answer', family: 'aws', req: http('POST /model/MODEL_ID/converse', BEDROCK, j({ messages: [{ role: 'user', content: [{ text: asked(s) }] }] }), JSON_TYPE), code: '200 OK', res: j({ output: { message: { role: 'assistant', content: [{ text: s.answer }] } }, stopReason: 'end_turn', usage: { inputTokens: 412, outputTokens: 58, totalTokens: 470 } }), note: 'Check stopReason. max_tokens also comes with 200, and the text is then cut short.' }),
  'gemini.plan': (s) => ({ what: 'Ask which tool to call', family: 'aws', req: http('POST /model/MODEL_ID/converse', BEDROCK, j({ messages: [{ role: 'user', content: [{ text: s.question }] }], toolConfig: { tools: [{ toolSpec: { name: 'search', description: 'Find passages in the handbook' } }] } }), JSON_TYPE), code: '200 OK', res: j({ output: { message: { role: 'assistant', content: [{ toolUse: { toolUseId: 'tooluse_kZJMlvQm', name: 'search', input: toolCall(s).args } }] } }, stopReason: 'tool_use' }), note: 'The model asks for a call. It never makes the call itself. The tool’s input schema is left out here.' }),
  'embeddings.read': (s) => ({ what: 'Turn text into a vector', family: 'aws', req: http('POST /model/amazon.titan-embed-text-v2:0/invoke', BEDROCK, j({ inputText: s.question }), JSON_TYPE), code: '200 OK', res: [`{ "embedding": ${VECTOR},`, '  "inputTextTokenCount": 9 }'] }),
  'vectorsearch.read': (s) => ({ what: 'Find the nearest vectors', family: 'aws', req: http('POST /handbook/_search', `abc123.${R}.aoss.amazonaws.com`, ['{ "size": 3,', '  "query": { "knn": { "embedding": {', `    "vector": ${VECTOR},`, '    "k": 3 } } } }'], JSON_TYPE), code: '200 OK', res: ['{ "hits": { "hits": [', `  { "_id": "p4-1", "_score": 0.87, "_source": { "text": "${short(s.passages?.[0] ?? 'Returns: items can be returned within 30 days…', 60)}" } },`, '  … 2 more', '] } }'] }),
  'vectorsearch.write': () => ({ what: 'Add vectors to the index', family: 'aws', req: http('POST /handbook/_bulk', `abc123.${R}.aoss.amazonaws.com`, ['{ "index": {} }', `{ "embedding": ${VECTOR}, "text": "Returns: items can…" }`, '… 47 more pairs'], 'Content-Type: application/x-ndjson'), code: '200 OK', res: ['{ "errors": false, "items": [ … 48 items ] }'], note: 'A bulk call answers 200 even when some items failed. Check errors.' }),
  'docai.read': (s) => ({ what: 'Read a document’s text', family: 'awsjson', req: target(`textract.${R}.amazonaws.com`, 'Textract.StartDocumentAnalysis', { DocumentLocation: { S3Object: { Bucket: 'acme-orders', Name: s.file } }, FeatureTypes: ['TABLES', 'FORMS'] }), code: '200 OK', res: j({ JobId: 'f3a1c0d9e2…' }), note: 'A document with several pages runs as a job. Read the blocks with GetDocumentAnalysis when it is done.' }),
  'agent.read': (s) => ({ what: 'Ask the agent', family: 'aws', req: http('POST /runtimes/AGENT_RUNTIME_ARN/invocations', `bedrock-agentcore.${R}.amazonaws.com`, j({ prompt: s.question }), JSON_TYPE, 'X-Amzn-Bedrock-AgentCore-Runtime-Session-Id: session-asha-42-7f3c9a2e-0000000001'), code: '200 OK', res: j({ result: s.answer }), note: 'Your agent decides what the body looks like. The session ID keeps one conversation together.' }),
  'gateway.read': () => ({ what: 'Call a tool through MCP', family: 'http', req: http('POST /mcp', `GATEWAY_ID.gateway.bedrock-agentcore.${R}.amazonaws.com`, j({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'orders___getOrder', arguments: { id: '1000123' } } }), JSON_TYPE), code: '200 OK', res: j({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: '{"id":"1000123","status":"late"}' }], isError: false } }), note: 'A tool that fails also answers 200. isError says whether it worked.' }),
  'apigw.read': app(`abc123.execute-api.${R}.amazonaws.com`, 'Call through the gateway'),
  'cdn.invalidate': () => ({ what: 'Clear a path from the cache', family: 'aws', req: http('POST /2020-05-31/distribution/DISTRIBUTION_ID/invalidation', 'cloudfront.amazonaws.com', ['<InvalidationBatch>', '  <Paths><Quantity>1</Quantity><Items><Path>/index.html</Path></Items></Paths>', '  <CallerReference>2026-12-23-1</CallerReference>', '</InvalidationBatch>']), code: '201 Created', res: ['<Invalidation><Id>I2J0I21PCUYOIK</Id><Status>InProgress</Status></Invalidation>'] }),
  'lb.read': app('app.example.com', 'Call through the load balancer'),
  'spark.read': () => ({ what: 'Submit a Spark job', family: 'aws', req: http('POST /applications/APPLICATION_ID/jobruns', `emr-serverless.${R}.amazonaws.com`, j({ clientToken: 'sales-2026-12-24', executionRoleArn: 'arn:aws:iam::111122223333:role/sales-job', jobDriver: { sparkSubmit: { entryPoint: 's3://acme-orders/jobs/sales.py', entryPointArguments: ['--day=2026-12-24'] } } }), JSON_TYPE), code: '200 OK', res: j({ applicationId: 'APPLICATION_ID', jobRunId: 'JOB_RUN_ID', arn: arn('emr-serverless', '/applications/APPLICATION_ID/jobruns/JOB_RUN_ID') }), note: 'The answer is only an ID. Ask GetJobRun until the state is SUCCESS or FAILED.' }),
  'cdn.read': app('app.example.com', 'Call through the CDN'),
  'redshift.read': sql('Amazon Redshift')['sql.read'],
  'redshift.write': () => ({ what: 'Load files from S3', family: 'sql', req: ['COPY sales.orders', "FROM 's3://acme-orders/incoming/'", "IAM_ROLE 'arn:aws:iam::111122223333:role/redshift-load'", "FORMAT AS CSV IGNOREHEADER 1;"], code: 'COPY', res: ['INFO: Load into table \'orders\' completed, 41667 record(s) loaded successfully.'], note: 'COPY loads many rows at once. Single INSERT statements are slow in a warehouse.' }),
}

/* ------------------------------------------------------------------ Azure */

const BLOB = 'acmeorders.blob.core.windows.net'
const VER = 'x-ms-version: 2024-11-04'
const AOAI = 'YOUR_RESOURCE.openai.azure.com'
const ARM = 'management.azure.com'
const RG = '/subscriptions/SUBSCRIPTION_ID/resourceGroups/shop'

const azure: Record<string, Op> = {
  'files-rest.read': (s) => ({ what: 'Read a file from the share', family: 'azure', req: http(`GET /shared/${s.file}`, 'acmeorders.file.core.windows.net', [], 'x-ms-version: 2025-05-05', 'x-ms-file-request-intent: backup'), code: '200 OK', res: answer(content(s.file), type(s.file)), note: 'The intent header is required with an Entra sign-in. Access lists on single files are skipped.' }),
  'files-rest.write': (s) => ({ what: 'Write a file to the share', family: 'azure', req: http(`PUT /shared/${s.file}?comp=range`, 'acmeorders.file.core.windows.net', content(s.file), 'x-ms-version: 2025-05-05', 'x-ms-file-request-intent: backup', 'x-ms-write: update', 'x-ms-range: bytes=0-94'), code: '201 Created', res: ['ETag: "0x8DD…"'], note: 'A first call creates the empty file with its size. This one fills it. The SDK does both.' }),
  ...files('mount -t cifs //acmeorders.file.core.windows.net/shared /mnt/shared', 'Networks often block SMB (port 445) to the internet, so reach the share through a private endpoint or a VPN.'),
  ...sql(),
  ...redis,
  'storage.read': (s) => ({ what: 'Read one blob', family: 'azure', req: http(`GET /${s.file}`, BLOB, [], VER), code: '200 OK', res: answer(content(s.file), type(s.file), 'ETag: "0x8DD23A1B2C3D4E5"', 'x-ms-request-id: 4f1c8b2e-901e-0043-1a2b-3c4d5e000000') }),
  'storage.write': (s) => ({ what: 'Create a blob', family: 'azure', req: http(`PUT /${s.file}`, BLOB, content(s.file), VER, 'x-ms-blob-type: BlockBlob', type(s.file)), code: '201 Created', res: ['ETag: "0x8DD23A1B2C3D4E5"', 'x-ms-request-id: 4f1c8b2e-901e-0043-1a2b-3c4d5e000000'] }),
  'storage.list': () => ({ what: 'List blobs', family: 'azure', req: http('GET /incoming?restype=container&comp=list', BLOB, [], VER), code: '200 OK', res: ['<EnumerationResults ContainerName="incoming">', '  <Blobs>', '    <Blob><Name>today.csv</Name></Blob>', '    …', '  </Blobs>', '  <NextMarker/>', '</EnumerationResults>'], note: 'A NextMarker that is not empty means there are more pages.' }),
  'storage.delete': (s) => ({ what: 'Delete a blob', family: 'azure', req: http(`DELETE /${s.file}`, BLOB, [], VER), code: '202 Accepted', res: ['x-ms-request-id: 4f1c8b2e-901e-0043-1a2b-3c4d5e000000'] }),
  'storage.signedUrl': (s) => ({ what: 'Open a link with a SAS', family: 'azure', req: [`GET /${s.file}?sv=2024-11-04&sr=b&sp=r`, '    &se=2026-12-23T09%3A15%3A00Z', '    &skoid=…&sktid=…', '    &sig=5b1f… HTTP/1.1', `Host: ${BLOB}`], code: '200 OK', res: answer(content(s.file), type(s.file)), note: 'There is no Authorization header. The signature in the address is the access, until the time in se.' }),
  'storage.restore': (s) => ({ what: 'Bring a blob back from Archive', family: 'azure', req: http(`PUT /${s.file}?comp=tier`, BLOB, [], VER, 'x-ms-access-tier: Hot'), code: '202 Accepted', res: ['x-ms-request-id: 4f1c8b2e-901e-0043-1a2b-3c4d5e000000'], note: '202 means the change has started. Reading the blob before it ends gives 409 BlobArchived.' }),
  'storage.lifecycle': () => ({ what: 'Set a lifecycle rule', family: 'azure', req: http(`PUT ${RG}/providers/Microsoft.Storage/storageAccounts/acmeorders/managementPolicies/default?api-version=2024-01-01`, ARM, j({ properties: { policy: { rules: [{ name: 'cool-down', type: 'Lifecycle', definition: { actions: { baseBlob: { tierToCool: { daysAfterModificationGreaterThan: 30 } } }, filters: { blobTypes: ['blockBlob'] } } }] } } }), JSON_TYPE), code: '200 OK', res: j({ name: 'DefaultManagementPolicy' }) }),
  'run.read': app('orders.happyhill-1a2b3c4d.westeurope.azurecontainerapps.io'),
  'functions.read': app('acme-orders.azurewebsites.net', 'Call the function'),
  'gke.read': app('orders.internal.example.com'),
  'gce.read': app('orders-vm.internal.example.com'),
  'run.deploy': () => ({ what: 'Deploy a revision', family: 'azure', req: http(`PATCH ${RG}/providers/Microsoft.App/containerApps/orders?api-version=2024-03-01`, ARM, j({ properties: { template: { containers: [{ name: 'orders', image: 'acme.azurecr.io/orders:v2' }] } } }), JSON_TYPE), code: '202 Accepted', res: [`Location: https://${ARM}/subscriptions/SUBSCRIPTION_ID/providers/Microsoft.App/locations/westeurope/…`], note: '202 means the change has started. Follow the Location address for the result.' }),
  'functions.deploy': () => ({ what: 'Upload a new package', family: 'azure', req: http('POST /api/publish?type=zip', 'acme-orders.scm.azurewebsites.net', ['(orders-v2.zip)'], 'Content-Type: application/zip'), code: '202 Accepted', res: ['(empty; ask the deployment status until it ends)'] }),
  'secret.read': () => ({ what: 'Read a secret', family: 'azure', req: http('GET /secrets/api-key?api-version=7.4', 'acme-vault.vault.azure.net'), code: '200 OK', res: j({ value: '(the secret)', id: 'https://acme-vault.vault.azure.net/secrets/api-key/4387e9f3d6e14c459867679a90fd0f79', attributes: { enabled: true } }) }),
  'secret.write': () => ({ what: 'Add a secret version', family: 'azure', req: http('PUT /secrets/api-key?api-version=7.4', 'acme-vault.vault.azure.net', j({ value: '(the new secret)' }), JSON_TYPE), code: '200 OK', res: j({ id: 'https://acme-vault.vault.azure.net/secrets/api-key/9f1b2c3d4e5f60718293a4b5c6d7e8f9', attributes: { enabled: true } }) }),
  'bigquery.read': () => ({ what: 'Run a query', family: 'sql', req: ['SELECT region, SUM(amount) AS sales', 'FROM sales.orders', 'GROUP BY region;'], code: '12 rows', res: ['region | sales', 'Asia   | 418200', '… 11 more'], note: 'This is T-SQL over an encrypted database connection, so there is no HTTP status.' }),
  'pubsub.write': () => ({ what: 'Publish an event', family: 'azure', req: http('POST /api/events?api-version=2018-01-01', 'orders.westeurope-1.eventgrid.azure.net', j([{ specversion: '1.0', type: 'order.created', source: '/shop', id: '7f3c9a2e', data: { order: '1000123' } }]), 'Content-Type: application/cloudevents-batch+json'), code: '200 OK', res: [], note: 'The body is empty. 200 means Event Grid has the event, not that a handler ran.' }),
  'tasks.write': () => ({ what: 'Send a message', family: 'azure', req: http('POST /orders/messages', 'acme.servicebus.windows.net', j({ order: '1000123' }), 'BrokerProperties: {"MessageId":"1000123"}', JSON_TYPE), code: '201 Created', res: [], note: 'SDKs use AMQP. With duplicate detection on, a second message with the same MessageId is dropped.' }),
  'tasks.read': () => ({ what: 'Receive and lock a message', family: 'azure', req: http('POST /orders/messages/head?timeout=60', 'acme.servicebus.windows.net'), code: '201 Created', res: answer(j({ order: '1000123' }), 'BrokerProperties: {"DeliveryCount":1,"LockToken":"7da9cfd5-…","MessageId":"1000123"}'), note: 'The message is locked, not gone. Delete it with its LockToken, or it comes back. 204 means the queue is empty.' }),
  'eventhubs.write': () => ({ what: 'Send an event', family: 'azure', req: http('POST /orders/messages', 'acme.servicebus.windows.net', j({ order: '1000123' }), 'BrokerProperties: {"PartitionKey":"1000123"}', JSON_TYPE), code: '201 Created', res: [], note: 'This is the REST form. SDKs and Kafka clients keep one connection open and send in batches.' }),
  'eventhubs.read': () => ({ what: 'Read events from a partition', family: 'azure', req: ['ATTACH receiver', '  source: orders/ConsumerGroups/worker/Partitions/0', "  filter: amqp.annotation.x-opt-offset > '4294967296'", 'FLOW credit=300'], code: 'TRANSFER', res: ['x-opt-sequence-number: 5012', 'x-opt-partition-key: 1000123', '', '{ "order": "1000123" }'], note: 'Reading goes over AMQP, which has no HTTP status. The reader keeps its own place in the stream.' }),
  'workflows.read': () => ({ what: 'Start a logic app', family: 'azure', req: http('POST /workflows/WORKFLOW_ID/triggers/manual/paths/invoke?api-version=2016-10-01', 'prod-12.westeurope.logic.azure.com', j({ order: '1000123' }), JSON_TYPE), code: '202 Accepted', res: ['x-ms-workflow-run-id: 08584…'], note: '202 means the run has started. A workflow with a Response action answers with its own status.' }),
  'firestore.read': () => ({ what: 'Read an item', family: 'azure', req: http('GET /dbs/shop/colls/sessions/docs/asha-42', 'acme.documents.azure.com', [], 'x-ms-version: 2018-12-31', 'x-ms-documentdb-partitionkey: ["asha-42"]'), code: '200 OK', res: answer(j({ id: 'asha-42', turns: 2, last: 'Can I return a sale item?' }), 'x-ms-request-charge: 1'), note: 'x-ms-request-charge is what the call cost in request units.' }),
  'firestore.write': () => ({ what: 'Write an item', family: 'azure', req: http('POST /dbs/shop/colls/orders/docs', 'acme.documents.azure.com', j({ id: '1000123', status: 'shipped' }), 'x-ms-version: 2018-12-31', 'x-ms-documentdb-is-upsert: True', 'x-ms-documentdb-partitionkey: ["1000123"]'), code: '201 Created', res: ['x-ms-request-charge: 6.3'], note: 'With upsert on, a repeat answers 200 and changes nothing more.' }),
  'gemini.read': (s) => ({ what: 'Generate an answer', family: 'azureai', req: http('POST /openai/deployments/YOUR_DEPLOYMENT/chat/completions?api-version=2024-10-21', AOAI, j({ messages: [{ role: 'user', content: asked(s) }] }), JSON_TYPE), code: '200 OK', res: j({ choices: [{ message: { role: 'assistant', content: s.answer }, finish_reason: 'stop' }], usage: { prompt_tokens: 412, completion_tokens: 58, total_tokens: 470 } }), note: 'Check finish_reason. length also comes with 200, and the text is then cut short.' }),
  'gemini.plan': (s) => ({ what: 'Ask which tool to call', family: 'azureai', req: http('POST /openai/deployments/YOUR_DEPLOYMENT/chat/completions?api-version=2024-10-21', AOAI, j({ messages: [{ role: 'user', content: s.question }], tools: [{ type: 'function', function: { name: 'search', description: 'Find passages in the handbook' } }] }), JSON_TYPE), code: '200 OK', res: j({ choices: [{ message: { role: 'assistant', tool_calls: [{ id: 'call_abc123', type: 'function', function: { name: 'search', arguments: JSON.stringify(toolCall(s).args) } }] }, finish_reason: 'tool_calls' }] }), note: 'The model asks for a call. It never makes the call itself.' }),
  'embeddings.read': (s) => ({ what: 'Turn text into a vector', family: 'azureai', req: http('POST /openai/deployments/YOUR_DEPLOYMENT/embeddings?api-version=2024-10-21', AOAI, j({ input: s.question }), JSON_TYPE), code: '200 OK', res: [`{ "data": [{ "index": 0, "embedding": ${VECTOR} }],`, '  "usage": { "prompt_tokens": 9, "total_tokens": 9 } }'] }),
  'vectorsearch.read': (s) => ({ what: 'Find the nearest passages', family: 'azure', req: http('POST /indexes/handbook/docs/search?api-version=2024-07-01', 'acme-search.search.windows.net', ['{ "select": "id,text",', '  "vectorQueries": [{ "kind": "vector", "fields": "embedding",', `    "vector": ${VECTOR}, "k": 3 }] }`], JSON_TYPE), code: '200 OK', res: ['{ "value": [', `  { "@search.score": 0.87, "id": "p4-1", "text": "${short(s.passages?.[0] ?? 'Returns: items can be returned within 30 days…', 60)}" },`, '  … 2 more', '] }'] }),
  'vectorsearch.write': () => ({ what: 'Add passages to the index', family: 'azure', req: http('POST /indexes/handbook/docs/index?api-version=2024-07-01', 'acme-search.search.windows.net', ['{ "value": [', `  { "@search.action": "mergeOrUpload", "id": "p4-1", "text": "Returns: items can…", "embedding": ${VECTOR} },`, '  … 47 more', '] }'], JSON_TYPE), code: '200 OK', res: j({ value: [{ key: 'p4-1', status: true, statusCode: 201 }, '… 47 more'] }), note: '207 instead of 200 means that some of the items failed. Check status on each.' }),
  'docai.read': (s) => ({ what: 'Read a document’s text', family: 'azure', req: http('POST /documentintelligence/documentModels/prebuilt-layout:analyze?api-version=2024-11-30', 'YOUR_RESOURCE.cognitiveservices.azure.com', j({ base64Source: `(${s.file}, Base64)` }), JSON_TYPE), code: '202 Accepted', res: ['Operation-Location: https://YOUR_RESOURCE.cognitiveservices.azure.com/documentintelligence/documentModels/prebuilt-layout/analyzeResults/RESULT_ID', 'Retry-After: 1'], note: 'The text is not in this answer. Ask the Operation-Location address until its status is succeeded.' }),
  'agent.read': (s) => ({ what: 'Ask the agent', family: 'azure', req: http('POST /api/projects/YOUR_PROJECT/agents/YOUR_AGENT/endpoint/protocols/openai/responses?api-version=v1', 'YOUR_RESOURCE.services.ai.azure.com', j({ input: [{ role: 'user', content: s.question }] }), JSON_TYPE), code: '200 OK', res: j({ status: 'completed', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: s.answer }] }] }) }),
  'apigw.read': app('acme.azure-api.net', 'Call through the gateway'),
  'lb.read': app('app.example.com', 'Call through the gateway'),
  'spark.read': () => ({ what: 'Run a Spark job definition', family: 'azure', req: http('POST /v1/workspaces/WORKSPACE_ID/items/ITEM_ID/jobs/instances?jobType=sparkjob', 'api.fabric.microsoft.com', j({ executionData: { commandLineArguments: '--day=2026-12-24' } }), JSON_TYPE), code: '202 Accepted', res: ['Location: https://api.fabric.microsoft.com/v1/workspaces/WORKSPACE_ID/items/ITEM_ID/jobs/instances/INSTANCE_ID', 'Retry-After: 60'], note: 'The result is not in this answer. Ask the Location address until the status is Completed.' }),
  'cdn.read': app('app.example.com', 'Call through the CDN'),
}

const TABLE = { gcp: { ...gcp, ...EDGE }, aws: { ...aws, ...EDGE }, azure: { ...azure, ...EDGE } }
export type Cloud = keyof typeof TABLE

/** A call to a cloud service. Falls back to reading, then to writing, when a service has no such operation. */
export function cloudOp(cloud: Cloud, kind: Kind | string, op = 'read'): Op | undefined {
  const t = TABLE[cloud]
  return t[`${kind}.${op}`] ?? t[`${kind}.read`] ?? t[`${kind}.write`]
}

/** What a direct action in the simulator sends, where its own name does not already say so. */
const ACTION_OP: Record<string, string> = {
  'storage.download': 'storage.read',
  'storage.upload': 'storage.write',
  'secret.access': 'secret.read',
  'secret.addVersion': 'secret.write',
  'bq.query': 'bigquery.read',
  'bq.insert': 'bigquery.write',
  'bq.update': 'bigquery.change',
  'bq.delete': 'bigquery.change',
  'ps.pull': 'pubsub.read',
  'fs.read': 'firestore.read',
  'fs.write': 'firestore.write',
  'fs.update': 'firestore.write',
  'fs.delete': 'firestore.delete',
  'sql.insert': 'sql.write',
  'vs.query': 'vectorsearch.read',
  'docai.process': 'docai.read',
  'apigw.invoke': 'apigw.read',
  'sqs.receive': 'tasks.read',
  'ddb.get': 'firestore.read',
  'ddb.put': 'firestore.write',
  'ddb.update': 'firestore.update',
  'ddb.delete': 'firestore.delete',
  'rds.connect': 'sql.read',
  'aoss.query': 'vectorsearch.read',
  'textract.analyze': 'docai.read',
  'sb.receive': 'tasks.read',
  'cosmos.read': 'firestore.read',
  'cosmos.write': 'firestore.write',
  'pg.connect': 'sql.read',
  'search.query': 'vectorsearch.read',
  'search.upload': 'vectorsearch.write',
  'docint.analyze': 'docai.read',
}

export function actionOp(cloud: Cloud, action: string, kind: Kind): Op | undefined {
  return TABLE[cloud][ACTION_OP[action] ?? action] ?? cloudOp(cloud, kind)
}

/* ------------------------------------------------------------------ When it goes wrong */

export type Trouble = 'refused' | 'signin' | 'busy' | 'down' | 'invalid'
interface Failure {
  code: string
  res: string[]
}

const g = (code: number, status: string, message: string) => j({ error: { code, message, status } })

/** The error a service gives, in its own words. */
export function failure(family: Family, trouble: Trouble, about = 'this resource'): Failure {
  const say = (code: string, res: string[]): Failure => ({ code, res })
  switch (family) {
    case 'google':
      return { refused: say('403 Forbidden', g(403, 'PERMISSION_DENIED', `Permission denied on ${about}.`)), signin: say('401 Unauthorized', g(401, 'UNAUTHENTICATED', 'Request had invalid authentication credentials.')), busy: say('429 Too Many Requests', g(429, 'RESOURCE_EXHAUSTED', 'Quota exceeded.')), down: say('503 Service Unavailable', g(503, 'UNAVAILABLE', 'The service is currently unavailable.')), invalid: say('400 Bad Request', g(400, 'INVALID_ARGUMENT', 'Request contains an invalid argument.')) }[trouble]
    case 's3': {
      const xml = (c: string, m: string) => ['<Error>', `  <Code>${c}</Code>`, `  <Message>${m}</Message>`, '  <RequestId>4F1C8B2E9D7A6053</RequestId>', '</Error>']
      return { refused: say('403 Forbidden', xml('AccessDenied', `Not authorized to perform the action on ${about}`)), signin: say('403 Forbidden', xml('InvalidAccessKeyId', 'The AWS Access Key Id you provided does not exist in our records.')), busy: say('503 Slow Down', xml('SlowDown', 'Please reduce your request rate.')), down: say('503 Service Unavailable', xml('ServiceUnavailable', 'Reduce your request rate.')), invalid: say('400 Bad Request', xml('InvalidRequest', 'The request is not valid.')) }[trouble]
    }
    case 'aws':
    case 'awsjson': {
      const body = (type: string, message: string) => j({ __type: type, message })
      const refused = family === 'aws' ? '403 Forbidden' : '400 Bad Request'
      return { refused: say(refused, body('AccessDeniedException', `The caller is not authorized to perform the action on ${about}`)), signin: say(refused, body('UnrecognizedClientException', 'The security token included in the request is invalid.')), busy: say(family === 'aws' ? '429 Too Many Requests' : '400 Bad Request', body('ThrottlingException', 'Rate exceeded')), down: say('503 Service Unavailable', body('ServiceUnavailable', 'The service is temporarily unavailable.')), invalid: say('400 Bad Request', body('ValidationException', 'One or more parameter values were invalid.')) }[trouble]
    }
    case 'azure':
    case 'azureai': {
      const body = (code: string, message: string) => j({ error: { code, message } })
      return { refused: family === 'azureai' ? say('401 Unauthorized', body('PermissionDenied', `The principal lacks the required data action on ${about}.`)) : say('403 Forbidden', body('AuthorizationPermissionMismatch', `This request is not authorized to perform this operation on ${about}.`)), signin: say('401 Unauthorized', body('InvalidAuthenticationToken', 'The access token is missing, expired or for another audience.')), busy: say('429 Too Many Requests', body('TooManyRequests', 'Rate limit exceeded. Try again after the time in Retry-After.')), down: say('503 Service Unavailable', body('ServerBusy', 'The server is currently unable to receive requests.')), invalid: say('400 Bad Request', body('BadRequest', 'The request is not valid.')) }[trouble]
    }
    case 'sql':
      return { refused: say('SQLSTATE 42501', ['ERROR: permission denied for table orders']), signin: say('SQLSTATE 28P01', ['FATAL: password authentication failed for user "app"']), busy: say('SQLSTATE 53300', ['FATAL: too many connections']), down: say('SQLSTATE 57P03', ['FATAL: the database system is not accepting connections']), invalid: say('SQLSTATE 22008', ['ERROR: date/time field value out of range: "2026-31-12"']) }[trouble]
    case 'redis':
      return { refused: say('NOPERM', ['(error) NOPERM this user has no permissions to run the command']), signin: say('WRONGPASS', ['(error) WRONGPASS invalid username-password pair or user is disabled.']), busy: say('ERR', ['(error) ERR max number of clients reached']), down: say('No answer', ['Connection refused']), invalid: say('WRONGTYPE', ['(error) WRONGTYPE Operation against a key holding the wrong kind of value']) }[trouble]
    case 'file':
      return { refused: say('EACCES', ['Permission denied']), signin: say('EACCES', ['mount: access denied by server']), busy: say('EDQUOT', ['Disk quota exceeded']), down: say('No answer', ['The server is not responding, still trying']), invalid: say('ENOENT', ['No such file or directory']) }[trouble]
    case 'kafka':
      return { refused: say('Error 29', ['TOPIC_AUTHORIZATION_FAILED: Not authorized to access topics: [orders]']), signin: say('Error 58', ['SASL_AUTHENTICATION_FAILED: SASL Authentication failed.']), busy: say('Throttled', ['throttle_time_ms: 1200']), down: say('Error 5', ['LEADER_NOT_AVAILABLE: There is no leader for this topic-partition.']), invalid: say('Error 87', ['INVALID_RECORD: The broker could not validate the record.']) }[trouble]
    case 'mongo':
      return { refused: say('Code 13', ['MongoServerError: not authorized on shop to execute command', 'codeName: Unauthorized']), signin: say('Code 18', ['MongoServerError: Authentication failed.', 'codeName: AuthenticationFailed']), busy: say('Code 262', ['MongoServerError: operation exceeded time limit', 'codeName: ExceededTimeLimit']), down: say('No answer', ['MongoServerSelectionError: connection timed out']), invalid: say('Code 121', ['MongoServerError: Document failed validation', 'codeName: DocumentValidationFailure']) }[trouble]
    case 'odata': {
      const body = (code: string, value: string) => j({ error: { code, message: { lang: 'en', value } } })
      return { refused: say('403 Forbidden', body('/IWFND/MED/170', `No authorization to access ${about}`)), signin: say('401 Unauthorized', ['(the server’s sign-in page or an empty body)']), busy: say('429 Too Many Requests', ['Retry-After: 30']), down: say('503 Service Unavailable', ['(an HTML page from the web dispatcher, not JSON)']), invalid: say('400 Bad Request', body('V1/306', 'Enter a valid sold-to party.')) }[trouble]
    }
    case 'openai': {
      const body = (type: string, message: string) => j({ error: { message, type } })
      return { refused: say('403 Forbidden', body('permission_error', `This project has no access to ${about}.`)), signin: say('401 Unauthorized', body('invalid_request_error', 'Incorrect API key provided.')), busy: say('429 Too Many Requests', body('rate_limit_error', 'Rate limit reached for requests.')), down: say('503 Service Unavailable', body('server_error', 'The engine is currently overloaded, please try again later.')), invalid: say('400 Bad Request', body('invalid_request_error', 'The request is not valid.')) }[trouble]
    }
    case 'claude': {
      const body = (type: string, message: string) => j({ type: 'error', error: { type, message } })
      return { refused: say('403 Forbidden', body('permission_error', `Your credentials do not have permission to use ${about}.`)), signin: say('401 Unauthorized', body('authentication_error', 'invalid x-api-key')), busy: say('429 Too Many Requests', body('rate_limit_error', 'This request would exceed your rate limit.')), down: say('529 Overloaded', body('overloaded_error', 'Overloaded')), invalid: say('400 Bad Request', body('invalid_request_error', 'The request is not valid.')) }[trouble]
    }
    case 'slack': {
      const body = (error: string) => j({ ok: false, error })
      return { refused: say('200 OK', body('missing_scope')), signin: say('200 OK', body('invalid_auth')), busy: say('429 Too Many Requests', ['Retry-After: 30']), down: say('503 Service Unavailable', ['(empty)']), invalid: say('200 OK', body('channel_not_found')) }[trouble]
    }
    default: {
      const body = (error: string) => j({ error })
      return { refused: say('403 Forbidden', body(`No permission for ${about}`)), signin: say('401 Unauthorized', body('Token missing, expired or for another audience')), busy: say('429 Too Many Requests', ['Retry-After: 30', '', ...body('Too many requests')]), down: say('503 Service Unavailable', body('Service unavailable')), invalid: say('400 Bad Request', body('due must be a date')) }[trouble]
    }
  }
}

/** The way a call travels, for the line under a message. */
export const carried = (f: Family) => ({ sql: 'SQL over TLS', redis: 'Redis protocol', mongo: 'MongoDB protocol over TLS', file: 'NFS or SMB file protocol', dns: 'DNS', kafka: 'Kafka protocol over TLS' })[f as string] ?? 'HTTPS'
