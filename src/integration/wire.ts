import { SAMPLE, cloudOp } from '../platforms/wire'
import type { Exchange, Op } from '../platforms/wire'
import { isCloud } from './services'
import type { Service } from './services'

/**
 * The call each service answers, for both ends of an integration. The clouds
 * come from the shared table; this adds SAP, Infor and everything else.
 */

const j = (v: unknown) => JSON.stringify(v, null, 2).split('\n')
const http = (line: string, host: string, body: string[] = [], ...headers: string[]) => [`${line} HTTP/1.1`, `Host: ${host}`, '{auth}', ...headers, ...(body.length ? ['', ...body] : [])]
const TYPE = 'Content-Type: application/json'

const SKETCH = 'The path shows the pattern only. Copy the real one from the API’s page in Infor OS API Gateway.'
const S4_READ = "GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder('1000123')?$select=SalesOrder,SoldToParty,TotalNetAmount&$format=json"
const s4 = (host: string): [Op, Op] => [
  () => ({ what: 'Read a sales order', family: 'odata', req: http(S4_READ, host, [], 'Accept: application/json'), code: '200 OK', res: j({ d: { SalesOrder: '1000123', SoldToParty: '17100001', TotalNetAmount: '1000.00' } }), note: 'An order that does not exist gives 404 with an OData error body.' }),
  () => ({
    what: 'Create a sales order',
    family: 'odata',
    req: http('POST /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder', host, j({ SalesOrderType: 'OR', SalesOrganization: '1710', DistributionChannel: '10', OrganizationDivision: '00', SoldToParty: '17100001', PurchaseOrderByCustomer: 'WEB-1000123', to_Item: [{ Material: 'TG11', RequestedQuantity: '1' }] }), TYPE, 'x-csrf-token: k3J9…', 'Cookie: SAP_SESSIONID_…'),
    code: '201 Created',
    res: ["Location: …/A_SalesOrder('1000123')", '', ...j({ d: { SalesOrder: '1000123', SoldToParty: '17100001', TotalNetAmount: '1000.00' } })],
    note: 'Fetch the x-csrf-token first, with a GET that sends “x-csrf-token: fetch”, and send its cookie back too. Without them the answer is 403.',
  }),
]

const sqlRead = (note?: string): Op => () => ({ what: 'Run a query', family: 'sql', req: ["SELECT id, status, due", 'FROM orders', "WHERE status = 'open'", 'ORDER BY due LIMIT 50;'], code: '2 rows', res: ['id      | status | due', '1000123 | open   | 2026-12-21', '1000124 | open   | 2026-12-24'], note })

/** Reading first, then writing, by service. */
const CALLS: Record<string, [Op, Op?]> = {
  'gcp-adk': [
    (s) => ({
      what: 'Send the agent a message, with A2A',
      family: 'http',
      req: http('POST /', 'orders-agent-abc123-uc.a.run.app', j({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: '7f3c9a2e', role: 'ROLE_USER', parts: [{ text: s.question }] } } }), TYPE),
      code: '200 OK',
      res: j({ jsonrpc: '2.0', id: 1, result: { message: { messageId: '91b0d4c7', role: 'ROLE_AGENT', parts: [{ text: s.answer }] } } }),
      note: 'Long work comes back as a task with a state. Ask for the task again until it is done.',
    }),
  ],
  'sap-aicore': [
    (s) => ({
      what: 'Generate an answer',
      family: 'http',
      req: http('POST /v2/inference/deployments/DEPLOYMENT_ID/chat/completions?api-version=2024-10-21', 'api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com', j({ messages: [{ role: 'user', content: s.question }] }), 'AI-Resource-Group: default', TYPE),
      code: '200 OK',
      res: j({ choices: [{ message: { role: 'assistant', content: s.answer }, finish_reason: 'stop' }], usage: { prompt_tokens: 412, completion_tokens: 58, total_tokens: 470 } }),
      note: 'The path after the deployment depends on the model’s vendor. This is the form for an OpenAI model.',
    }),
  ],
  'sap-btpapp': [() => ({ what: 'Read an order from the app', family: 'http', req: http("GET /odata/v4/orders/Orders('1000123')", 'orders.cfapps.eu10.hana.ondemand.com', [], 'Accept: application/json'), code: '200 OK', res: j({ ID: '1000123', status: 'open', due: '2026-12-21' }) })],
  'sap-hana': [sqlRead(), () => ({ what: 'Insert or change a row', family: 'sql', req: ["UPSERT orders (id, status, due)", "VALUES ('1000123', 'open', '2026-12-21')", "WHERE id = '1000123';"], code: '1 row', res: ['One row written.'], note: 'UPSERT makes a repeat harmless: the same order sent twice still gives one row.' })],
  'sap-datasphere': [sqlRead('Only views that are exposed for consumption can be read from outside.')],
  'sap-sac': [
    () => ({ what: 'Export facts from a model', family: 'http', req: http('GET /api/v1/dataexport/providers/sac/MODEL_ID/FactData?$top=2', 'acme.eu10.hcs.cloud.sap', [], 'Accept: application/json'), code: '200 OK', res: j({ value: [{ Date: '202612', Region: 'Asia', Amount: 418200 }, { Date: '202612', Region: 'Europe', Amount: 377100 }] }) }),
    () => ({ what: 'Create an import job', family: 'http', req: http('POST /api/v1/dataimport/models/MODEL_ID/factData', 'acme.eu10.hcs.cloud.sap', j({ Mapping: { Region: 'region', Amount: 'amount' } }), 'x-csrf-token: k3J9…', TYPE), code: '201 Created', res: j({ jobID: 'JOB_ID' }), note: 'The job is only the start. Post the rows to it, then run it.' }),
  ],
  'sap-is': [() => ({ what: 'Send a message to an integration flow', family: 'http', req: http('POST /http/orders', 'acme.it-cpi001-rt.cfapps.eu10.hana.ondemand.com', j({ order: '1000123', status: 'open' }), TYPE), code: '200 OK', res: ['SAP_MessageProcessingLogID: AGcK3xF…'], note: 'Keep the message ID. It finds the run in Integration Suite’s monitor.' })],
  'sap-s4cloud': s4('my300000-api.s4hana.cloud.sap'),
  'sap-s4private': s4('sap-s4.example.internal:44300'),
  'sap-sf': [
    () => ({ what: 'Read an employee', family: 'odata', req: http("GET /odata/v2/User('U1001')?$select=userId,firstName,department&$format=json", 'api4.successfactors.com'), code: '200 OK', res: j({ d: { userId: 'U1001', firstName: 'Asha', department: 'Finance' } }) }),
    () => ({ what: 'Change an employee', family: 'odata', req: http('POST /odata/v2/upsert?$format=json', 'api4.successfactors.com', j({ __metadata: { uri: "User('U1001')" }, department: 'Finance' }), TYPE), code: '200 OK', res: j({ d: [{ key: 'User/userId=U1001', status: 'OK', editStatus: 'UPSERTED', httpCode: 204 }] }), note: 'An upsert answers 200 even when a record fails. Check status for each one.' }),
  ],
  'sap-ariba': [() => ({ what: 'Read purchase requisitions', family: 'http', req: http('GET /api/API_NAME/v1/prod/RESOURCE?realm=acme', 'openapi.ariba.com', [], 'apiKey: APPLICATION_KEY'), code: '200 OK', res: j({ Records: [{ UniqueName: 'PR1000123' }, '… 9 more'], PageToken: 'NEXT_PAGE' }), note: 'Copy the path from the API’s page in the SAP Ariba developer portal. Every call needs both the token and the application key.' })],
  'sap-concur': [
    () => ({ what: 'Read an expense report', family: 'http', req: http('GET /expensereports/v4/users/USER_ID/context/TRAVELER/reports/REPORT_ID', 'us.api.concursolutions.com'), code: '200 OK', res: j({ reportId: 'REPORT_ID', name: 'Customer visit', approvalStatus: 'Not Submitted' }) }),
    () => ({ what: 'Change an expense report', family: 'http', req: http('PATCH /expensereports/v4/users/USER_ID/context/TRAVELER/reports/REPORT_ID', 'us.api.concursolutions.com', j({ businessPurpose: 'Customer visit in Chennai' }), TYPE), code: '204 No Content', res: [] }),
  ],
  'infor-ln': [
    () => ({ what: 'Read a sales order', family: 'http', req: http("GET /TENANT/LN/lnapi/odata/SERVICE/Orders(OrderNumber='1000123')", 'mingle-ionapi.inforcloudsuite.com', [], 'X-Infor-LnCompany: 1000', 'Accept: application/json'), code: '200 OK', res: j({ OrderNumber: '1000123', SoldToBusinessPartner: 'BP000204', OrderStatus: 'Approved' }), note: SKETCH }),
    () => ({ what: 'Create a sales order', family: 'http', req: http('POST /TENANT/LN/lnapi/odata/SERVICE/Orders', 'mingle-ionapi.inforcloudsuite.com', j({ SoldToBusinessPartner: 'BP000204', CustomerOrder: 'WEB-1000123' }), 'X-Infor-LnCompany: 1000', TYPE), code: '201 Created', res: j({ OrderNumber: '1000123' }), note: SKETCH }),
  ],
  'infor-mongoose': [
    () => ({ what: 'Load records from an IDO', family: 'http', req: http('GET /TENANT/APP/IDORequestService/ido/load/IDO_NAME?properties=OrderNum,Status&recordCap=2', 'mingle-ionapi.inforcloudsuite.com', [], 'X-Infor-MongooseConfig: CONFIG'), code: '200 OK', res: j({ Items: [{ OrderNum: '1000123', Status: 'Open' }], Success: true, Message: null }), note: `A failed request can still answer 200. Check Success. ${SKETCH}` }),
    () => ({ what: 'Change a record in an IDO', family: 'http', req: http('POST /TENANT/APP/IDORequestService/ido/update/IDO_NAME', 'mingle-ionapi.inforcloudsuite.com', j({ Changes: [{ Action: 2, Properties: [{ Name: 'Status', Value: 'Closed', Modified: true }] }] }), 'X-Infor-MongooseConfig: CONFIG', TYPE), code: '200 OK', res: j({ Success: true, Message: null }), note: `A failed request can still answer 200. Check Success. ${SKETCH}` }),
  ],
  'infor-idm': [
    () => ({ what: 'Find a document', family: 'http', req: http('GET /TENANT/IDM/api/items/search?$query=/Invoice[@Order="1000123"]', 'mingle-ionapi.inforcloudsuite.com', [], 'Accept: application/json'), code: '200 OK', res: j({ items: { item: [{ pid: 'Invoice-42-1-LATEST', filename: 'invoice.pdf' }] } }), note: SKETCH }),
    () => ({ what: 'Store a document', family: 'http', req: http('POST /TENANT/IDM/api/items', 'mingle-ionapi.inforcloudsuite.com', j({ item: { entityName: 'Invoice', attrs: { attr: [{ name: 'Order', value: '1000123' }] }, resrs: { res: [{ filename: 'invoice.pdf', base64: '(the file, Base64)' }] } } }), TYPE), code: '200 OK', res: j({ item: { pid: 'Invoice-42-1-LATEST' } }), note: SKETCH }),
  ],
  'infor-lake': [
    () => ({ what: 'Start a query with Compass', family: 'http', req: http('POST /TENANT/DATAFABRIC/compass/v2/jobs', 'mingle-ionapi.inforcloudsuite.com', ["SELECT region, SUM(amount) AS sales FROM orders GROUP BY region"], 'Content-Type: text/plain'), code: '202 Accepted', res: j({ queryId: 'QUERY_ID', status: 'RUNNING' }), note: `The answer is only an ID. Ask for the status until it is finished, then for the result. ${SKETCH}` }),
    () => ({ what: 'Send a data object', family: 'http', req: http('POST /TENANT/DATAFABRIC/ingestion/v1/dataobjects', 'mingle-ionapi.inforcloudsuite.com', ['(compressed file of newline-delimited JSON)', '{"id":"1000123","status":"open"}', '…'], 'Content-Type: multipart/form-data'), code: '202 Accepted', res: j({ status: 'ACCEPTED' }), note: SKETCH }),
  ],
  'infor-birst': [() => ({ what: 'Read a report’s data', family: 'http', req: http('GET /TENANT/BIRST/REPORT_PATH', 'mingle-ionapi.inforcloudsuite.com', [], 'Accept: application/json'), code: '200 OK', res: j({ rows: [['Asia', 418200], ['Europe', 377100]] }), note: SKETCH })],
  'infor-ion': [() => ({ what: 'Send a business document', family: 'http', req: http('POST /TENANT/IONSERVICES/api/ion/messaging/service/v3/multipartMessage', 'mingle-ionapi.inforcloudsuite.com', ['documentName: Sync.SalesOrder', 'messageId: 7f3c9a2e', 'fromLogicalId: lid://infor.ims.orders', '', '<SyncSalesOrder> … </SyncSalesOrder>'], 'Content-Type: multipart/form-data'), code: '201 Created', res: j({ status: 'OK' }), note: `ION has the document now. The flow behind it runs later. ${SKETCH}` })],
  'other-openai': [
    (s) => ({ what: 'Generate an answer', family: 'openai', req: http('POST /v1/responses', 'api.openai.com', j({ model: 'MODEL_ID', input: s.question }), TYPE), code: '200 OK', res: j({ id: 'resp_67c…', status: 'completed', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: s.answer }] }], usage: { input_tokens: 412, output_tokens: 58, total_tokens: 470 } }), note: 'Check status. “incomplete” also comes with 200, and the text is then cut short.' }),
  ],
  'other-claude': [
    (s) => ({ what: 'Generate an answer', family: 'claude', req: http('POST /v1/messages', 'api.anthropic.com', j({ model: 'MODEL_ID', max_tokens: 1024, messages: [{ role: 'user', content: s.question }] }), 'anthropic-version: 2023-06-01', TYPE), code: '200 OK', res: j({ id: 'msg_01X…', type: 'message', role: 'assistant', content: [{ type: 'text', text: s.answer }], stop_reason: 'end_turn', usage: { input_tokens: 412, output_tokens: 58 } }), note: 'Check stop_reason. “max_tokens” also comes with 200, and the text is then cut short.' }),
  ],
  'other-github': [
    () => ({ what: 'Read the last workflow run', family: 'http', req: http('GET /repos/acme/orders/actions/runs?per_page=1', 'api.github.com', [], 'Accept: application/vnd.github+json', 'X-GitHub-Api-Version: 2022-11-28'), code: '200 OK', res: j({ total_count: 812, workflow_runs: [{ id: 30433642, name: 'Deploy', status: 'completed', conclusion: 'success' }] }) }),
    () => ({ what: 'Start a workflow', family: 'http', req: http('POST /repos/acme/orders/actions/workflows/deploy.yml/dispatches', 'api.github.com', j({ ref: 'main', inputs: { version: 'v2' } }), 'Accept: application/vnd.github+json', 'X-GitHub-Api-Version: 2022-11-28'), code: '204 No Content', res: [], note: 'This means the run is asked for, not that it passed.' }),
  ],
  'other-onprem': [
    () => ({ what: 'Read an order', family: 'http', req: http('GET /orders/1000123', 'orders.dc.example.com', [], 'X-Request-ID: 7f3c9a2e'), code: '200 OK', res: j({ id: '1000123', status: 'open', due: '2026-12-21' }) }),
    () => ({ what: 'Create or change an order', family: 'http', req: http('PUT /orders/1000123', 'orders.dc.example.com', j({ status: 'open', due: '2026-12-21' }), TYPE, 'X-Request-ID: 7f3c9a2e'), code: '200 OK', res: j({ id: '1000123', status: 'open' }), note: 'PUT with the order’s own number makes a repeat harmless.' }),
  ],
  'other-atlas': [
    () => ({ what: 'Find documents', family: 'mongo', req: ['db.orders.find(', '  { status: "open" },', '  { due: 1 }', ').sort({ due: 1 }).limit(50)'], code: 'ok: 1', res: ['{ _id: "1000123", due: ISODate("2026-12-21") }', '{ _id: "1000124", due: ISODate("2026-12-24") }'], note: 'MongoDB has its own protocol, so there is no HTTP status.' }),
    () => ({ what: 'Insert or change a document', family: 'mongo', req: ['db.orders.updateOne(', '  { _id: "1000123" },', '  { $set: { status: "open", due: ISODate("2026-12-21") } },', '  { upsert: true }', ')'], code: 'ok: 1', res: ['{ acknowledged: true, matchedCount: 0, upsertedId: "1000123" }'], note: 'upsert on the order’s number makes a repeat harmless.' }),
  ],
  'other-snowflake': [
    () => ({ what: 'Run a query with the SQL API', family: 'http', req: http('POST /api/v2/statements', 'acme-prod.snowflakecomputing.com', j({ statement: 'SELECT region, SUM(amount) AS sales FROM orders GROUP BY region', warehouse: 'REPORTS', database: 'SALES', schema: 'PUBLIC', timeout: 60 }), TYPE), code: '200 OK', res: j({ code: '090001', statementHandle: '01b2c3d4-…', data: [['Asia', '418200'], ['Europe', '377100']] }), note: '202 instead of 200 means the query is still running. Ask again with the statement handle.' }),
    () => ({ what: 'Merge a row with the SQL API', family: 'http', req: http('POST /api/v2/statements?requestId=7f3c9a2e-0000-0000-0000-000001000123', 'acme-prod.snowflakecomputing.com', j({ statement: "MERGE INTO orders o USING (SELECT ? AS id, ? AS status) n ON o.id = n.id WHEN MATCHED THEN UPDATE SET o.status = n.status WHEN NOT MATCHED THEN INSERT (id, status) VALUES (n.id, n.status)", bindings: { 1: { type: 'TEXT', value: '1000123' }, 2: { type: 'TEXT', value: 'open' } }, warehouse: 'LOADS' }), TYPE), code: '200 OK', res: j({ code: '090001', statementHandle: '01b2c3d4-…', stats: { numRowsInserted: 1, numRowsUpdated: 0 } }), note: 'MERGE on the order’s number makes a repeat harmless.' }),
  ],
  'other-databricks': [
    () => ({ what: 'Run a query', family: 'http', req: http('POST /api/2.0/sql/statements', 'dbc-a1b2345c-d6e7.cloud.databricks.com', j({ warehouse_id: 'WAREHOUSE_ID', statement: 'SELECT region, SUM(amount) AS sales FROM sales.orders GROUP BY region', wait_timeout: '30s' }), TYPE), code: '200 OK', res: j({ statement_id: '01ee…', status: { state: 'SUCCEEDED' }, result: { data_array: [['Asia', '418200'], ['Europe', '377100']] } }), note: 'A failed query also answers 200. Check status.state.' }),
    () => ({ what: 'Merge a row', family: 'http', req: http('POST /api/2.0/sql/statements', 'dbc-a1b2345c-d6e7.cloud.databricks.com', j({ warehouse_id: 'WAREHOUSE_ID', statement: "MERGE INTO sales.orders o USING (SELECT :id AS id, :status AS status) n ON o.id = n.id WHEN MATCHED THEN UPDATE SET o.status = n.status WHEN NOT MATCHED THEN INSERT (id, status) VALUES (n.id, n.status)", parameters: [{ name: 'id', value: '1000123' }, { name: 'status', value: 'open' }] }), TYPE), code: '200 OK', res: j({ statement_id: '01ee…', status: { state: 'SUCCEEDED' } }), note: 'A failed statement also answers 200. Check status.state.' }),
  ],
  'other-salesforce': [
    () => ({ what: 'Read an account', family: 'http', req: http('GET /services/data/v62.0/sobjects/Account/ERP_Id__c/C-204?fields=Name,Industry', 'acme.my.salesforce.com'), code: '200 OK', res: j({ attributes: { type: 'Account' }, Name: 'Northwind', Industry: 'Retail' }) }),
    () => ({ what: 'Create or change an account', family: 'http', req: http('PATCH /services/data/v62.0/sobjects/Account/ERP_Id__c/C-204', 'acme.my.salesforce.com', j({ Name: 'Northwind' }), TYPE), code: '201 Created', res: j({ id: '001D000000IqhSLIAZ', success: true, created: true, errors: [] }), note: 'Using your own ID in the address makes a repeat harmless: the second call changes the same record.' }),
  ],
  'other-servicenow': [
    () => ({ what: 'Read incidents', family: 'http', req: http('GET /api/now/table/incident?sysparm_query=correlation_id=1000123&sysparm_fields=number,state&sysparm_limit=1', 'acme.service-now.com', [], 'Accept: application/json'), code: '200 OK', res: j({ result: [{ number: 'INC0010042', state: '2' }] }) }),
    () => ({ what: 'Create an incident', family: 'http', req: http('POST /api/now/table/incident', 'acme.service-now.com', j({ short_description: 'Order 1000123 is late', correlation_id: '1000123' }), TYPE), code: '201 Created', res: j({ result: { number: 'INC0010042', sys_id: 'c537bae64f411200adf9f8e18110c76e' } }), note: 'A repeat makes a second incident. Look for the correlation_id first.' }),
  ],
  'other-m365': [
    () => ({ what: 'Read list items', family: 'http', req: http('GET /v1.0/sites/SITE_ID/lists/LIST_ID/items?$expand=fields&$top=2', 'graph.microsoft.com'), code: '200 OK', res: j({ value: [{ id: '1', fields: { Title: 'Order 1000123', Status: 'Late' } }], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/sites/…' }), note: 'Follow @odata.nextLink until it is no longer there.' }),
    () => ({ what: 'Upload a file', family: 'http', req: http('PUT /v1.0/sites/SITE_ID/drive/root:/orders/today.csv:/content', 'graph.microsoft.com', ['order,customer,amount,due', '1000123,C-204,1000.00,2026-12-21'], 'Content-Type: text/csv'), code: '201 Created', res: j({ id: '01NKDM7HMOJTVYMDOSXFDK2QJDXCDI3WUK', name: 'today.csv', size: 58 }), note: 'The second upload to the same path answers 200 and replaces the file.' }),
  ],
  'other-dynamics': [
    () => ({ what: 'Read an order', family: 'http', req: http("GET /api/data/v9.2/salesorders?$select=ordernumber,totalamount&$filter=ordernumber eq '1000123'", 'acme.crm.dynamics.com', [], 'OData-Version: 4.0', 'Accept: application/json'), code: '200 OK', res: j({ value: [{ ordernumber: '1000123', totalamount: 1000 }] }) }),
    () => ({ what: 'Create or change an account', family: 'http', req: http("PATCH /api/data/v9.2/accounts(accountnumber='C-204')", 'acme.crm.dynamics.com', j({ name: 'Northwind' }), 'OData-Version: 4.0', TYPE), code: '204 No Content', res: ['OData-EntityId: https://acme.crm.dynamics.com/api/data/v9.2/accounts(…)'], note: 'Your own number in the address makes a repeat harmless. It needs an alternate key on that column.' }),
  ],
  'other-slack': [
    () => ({ what: 'Read a channel', family: 'slack', req: http('GET /api/conversations.history?channel=C0123456789&limit=2', 'slack.com'), code: '200 OK', res: j({ ok: true, messages: [{ type: 'message', user: 'U0123456789', text: 'Is order 1000123 late?', ts: '1766480400.000100' }], has_more: true }), note: 'Slack answers 200 for most errors too. Always check ok.' }),
    () => ({ what: 'Post a message', family: 'slack', req: http('POST /api/chat.postMessage', 'slack.com', j({ channel: 'C0123456789', text: 'Order 1000123 is two days late.' }), 'Content-Type: application/json; charset=utf-8'), code: '200 OK', res: j({ ok: true, channel: 'C0123456789', ts: '1766480400.000200' }), note: 'Slack answers 200 for most errors too. Always check ok. A repeat posts a second message.' }),
  ],
}

/** Cloud services without a kind of their own, by the name the shared table knows them by. */
const CLOUD_NAME: Record<string, string> = { 'aws-gateway': 'gateway', 'gcp-kafka': 'kafka', 'azure-appservice': 'run', 'aws-eventbridge': 'eventbridge', 'aws-kinesis': 'kinesis', 'aws-redshift': 'redshift', 'azure-eventhubs': 'eventhubs' }

export function exchangeOf(s: Service, access: 'read' | 'write', sample = SAMPLE): Exchange {
  const own = CALLS[s.id]
  const op = own ? ((access === 'write' ? own[1] : undefined) ?? own[0]) : isCloud(s.platform) ? cloudOp(s.platform, CLOUD_NAME[s.id] ?? s.kind ?? '', access) : undefined
  // From outside, Azure Files is reached with its REST API; a mounted share is for machines close to it.
  if (s.id === 'azure-files') return cloudOp('azure', 'files-rest', access)!(sample)
  if (!op) throw new Error(`No call for ${s.id}`)
  return op(sample)
}

/** Many records in one go, for replication and batch files. Services without such a call take the ordinary one. */
export function bulkOf(s: Service, what: 'changes' | 'file'): Exchange {
  if (what === 'file' && s.id === 'gcp-bigquery')
    return { what: 'Load the file into a table', family: 'google', req: http('POST /bigquery/v2/projects/PROJECT_ID/jobs', 'bigquery.googleapis.com', j({ jobReference: { projectId: 'PROJECT_ID', jobId: 'orders-2026-12-22' }, configuration: { load: { sourceUris: ['gs://acme-landing/orders/2026-12-22/*.csv'], destinationTable: { projectId: 'PROJECT_ID', datasetId: 'sales', tableId: 'orders$20261222' }, sourceFormat: 'CSV', skipLeadingRows: 1, writeDisposition: 'WRITE_TRUNCATE' } } }), TYPE), code: '200 OK', res: j({ jobReference: { jobId: 'orders-2026-12-22' }, status: { state: 'RUNNING' } }), note: 'The job ID is yours to choose. Sending the same one twice gives 409, so a re-run cannot load the day twice.' }
  if (s.kind === 'sql' && what === 'file') return { what: 'Load the file into a table', family: 'sql', req: ['BEGIN;', 'CREATE TEMP TABLE new_orders (LIKE orders);', "COPY new_orders FROM STDIN WITH (FORMAT csv, HEADER);", 'INSERT INTO orders SELECT * FROM new_orders', '  ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;', 'COMMIT;'], code: 'COPY 41667', res: ['41,667 rows copied, then merged in one transaction.'] }
  if (s.id === 'other-snowflake' && what === 'file') return { what: 'Load the file into a table', family: 'http', req: http('POST /api/v2/statements', 'acme-prod.snowflakecomputing.com', j({ statement: "COPY INTO orders FROM @landing/orders/2026-12-22/ FILE_FORMAT = (TYPE = CSV SKIP_HEADER = 1)", warehouse: 'LOADS' }), TYPE), code: '200 OK', res: j({ code: '090001', data: [['orders/2026-12-22/part-0.csv', 'LOADED', '41667', '41667']] }), note: 'Snowflake remembers which files it has loaded and skips them the next time.' }
  if (s.id === 'other-databricks' && what === 'file') return { what: 'Load the file into a table', family: 'http', req: http('POST /api/2.0/sql/statements', 'dbc-a1b2345c-d6e7.cloud.databricks.com', j({ warehouse_id: 'WAREHOUSE_ID', statement: "COPY INTO sales.orders FROM '/Volumes/sales/landing/orders/2026-12-22' FILEFORMAT = CSV FORMAT_OPTIONS ('header' = 'true')" }), TYPE), code: '200 OK', res: j({ statement_id: '01ee…', status: { state: 'SUCCEEDED' } }), note: 'COPY INTO skips files it has loaded before.' }
  return exchangeOf(s, 'write')
}
