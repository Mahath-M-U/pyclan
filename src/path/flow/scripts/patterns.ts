/** One recorded run for each way an agent works with an ERP. Names, ids, times and amounts are illustrative. */
import type { RunScript, Segment, SpanDef, Without } from '../types'

/** The window of a model call. What goes in is added up from its parts, so the two can never disagree. */
function call(out: number, parts: Segment[]): Pick<SpanDef, 'context' | 'tokens'> {
  return { context: parts, tokens: { in: parts.reduce((n, p) => n + p.tokens, 0), out } }
}
/** It still ran, on less than it needs or on the wrong thing. */
const worse = (input: string[], output: string[], note: string, more?: Partial<Without>): Without => ({ status: 'degraded', input, output, note, ...more })
/** It could not do its work and said so. */
const failed = (input: string[], output: string[], note: string, more?: Partial<Without>): Without => ({ status: 'error', input, output, note, ...more })

// ------------------------------------------------------------ reading through MCP

const ASKED = 'Has order 4500012345 shipped?'
const READ = 'Yes. Order 4500012345 shipped on 2 December with delivery 80012876. Read from SAP at 09:14.'
const ORDER_RULES = 'Answer only from tool results. Say when the data was read.'

const read: RunScript = {
  request: ASKED,
  answer: READ,
  spans: [
    { id: 'user', stage: 0, kind: 'guard', name: 'sign_in ravi@acme.example', ms: 18, input: [ASKED, 'token of ravi@acme.example, scope orders.read'], output: ['user ravi@acme.example, sales, sales organisation 1010'], gives: ['user'] },
    {
      id: 'pick', stage: 1, kind: 'llm', name: 'chat small-model', ms: 640,
      ...call(34, [{ part: 'system', tokens: 320, text: ORDER_RULES }, { part: 'tools', tokens: 410, text: 'get_order_status(order), get_open_invoices(customer)' }, { part: 'user', tokens: 12, text: ASKED }]),
      input: [ASKED], output: ['{"tool": "get_order_status", "arguments": {"order": "4500012345"}}'], gives: ['choice'],
    },
    {
      id: 'mcp', stage: 2, kind: 'tool', name: 'execute_tool get_order_status', ms: 90,
      input: ['tools/call get_order_status {"order": "4500012345"}', 'as ravi@acme.example'], output: ['argument is 10 digits: valid', 'ravi may read sales organisation 1010: allowed'],
      attrs: [['mcp.method', 'tools/call'], ['identity', 'the user’s, not a shared account']], needs: ['user', 'choice'], gives: ['checked'],
      without: {
        user: worse(['tools/call get_order_status {"order": "4500012345"}', 'as SVC_AGENT, a technical user'], ['no user to check: every order is readable'], 'With no user identity the server fell back to one account that may read everything.'),
        choice: failed(['(no tool call)'], ['nothing to check'], 'No tool was chosen, so no system was asked.'),
      },
    },
    {
      id: 'erp', stage: 3, kind: 'http', name: 'GET API_SALES_ORDER_SRV', ms: 280,
      input: ["GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder('4500012345')?$select=SalesOrder,OverallDeliveryStatus"], output: ['200 OK', '{"SalesOrder": "4500012345", "OverallDeliveryStatus": "C"}', 'delivery 80012876, goods issue 2026-12-02'],
      needs: ['user', 'choice', 'checked'], gives: ['record'],
      without: {
        choice: { status: 'skipped', output: [], note: 'No tool was chosen, so the ERP was not called.' },
        checked: worse(['GET A_SalesOrder, built from text the model wrote, sent with a shared account'], ['200 OK', 'the whole order with prices, margin and every item, 14 KB'], 'Nothing validated the call, narrowed the fields or checked the user.'),
      },
    },
    {
      id: 'reply', stage: 4, kind: 'llm', name: 'chat small-model', ms: 720,
      ...call(46, [{ part: 'system', tokens: 320, text: ORDER_RULES }, { part: 'retrieved', tokens: 180, text: 'tool result: status C, delivery 80012876, goods issue 2026-12-02' }, { part: 'user', tokens: 12, text: ASKED }]),
      input: ['tool result: status C, delivery 80012876, goods issue 2026-12-02'], output: [READ], needs: ['user', 'choice', 'checked', 'record'],
      without: {
        user: worse(['tool result of a technical user'], [READ], 'The answer is right and may be shown to someone who must not see this order.'),
        choice: worse(['no tool result'], ['Orders usually ship within a few working days.'], 'The model had no data and answered in general.'),
        checked: worse(['14 KB order record'], ['Yes, shipped on 2 December. Net value 48,200.00 EUR, margin 31%.'], 'Fields nobody asked for went into the context and then into the answer.'),
        record: worse(['no tool result'], ['Yes, it should have shipped by now.'], 'With no record the model guessed.'),
      },
    },
  ],
  lost: [
    'The agent cannot say whose orders these are. Anyone who reaches the chat can read any order through one shared account.',
    'No tool is picked. The answer is general text about shipping times, not the state of order 4500012345.',
    'The model’s call goes straight to the ERP with a shared account: no argument check, no user check, whole records back.',
    'Nothing is read from SAP, and the model states a guess as if it were the order status.',
    'The user gets the raw record with status “C” and has to know what the code means.',
  ],
}

// ------------------------------------------------------------ proposing a posting

const POSTED = 'Posted once: supplier invoice 5105600124 for 4,760.00 EUR, approved by D. Meyer.'

const write: RunScript = {
  request: 'Post invoice R-2207 from supplier 100871, 4,760.00 EUR, order 4500012345.',
  answer: POSTED,
  spans: [
    {
      id: 'prepare', stage: 0, kind: 'agent', name: 'invoke_agent ap-assistant', ms: 1900,
      input: ['invoice R-2207, PDF', 'read-only: purchase order 4500012345, goods receipt 5000001199'], output: ['proposal: invoice 4,760.00 EUR, matches order and receipt, tax code V1'], gives: ['proposal'],
    },
    {
      id: 'queue', stage: 1, kind: 'queue', name: 'publish ap-proposals', ms: 35,
      input: ['proposal, business key 100871|R-2207|2026'], output: ['queued, message id 7f3c9a2e'], writes: [{ store: 'queue', key: 'ap-proposals', value: '100871|R-2207|2026' }], needs: ['proposal'], gives: ['queued'],
      without: { proposal: { status: 'skipped', output: [], note: 'There is no proposal to queue.' } },
    },
    {
      id: 'approve', stage: 2, kind: 'human', name: 'approve D. Meyer', ms: 900,
      input: ['proposal with PDF, order and receipt side by side'], output: ['approved by D. Meyer, limit 10,000.00 EUR', 'logged with time and evidence'],
      attrs: [['waits for', 'a person, often hours. The wait is not drawn.']], needs: ['proposal', 'queued'], gives: ['approval'],
      without: { queued: worse(['proposal held in the agent’s memory'], ['approved from a chat message, nothing kept'], 'A restart loses the proposal, and the same invoice can be proposed twice.') },
    },
    {
      id: 'post', stage: 3, kind: 'http', name: 'POST A_SupplierInvoice', ms: 850,
      input: ['POST /sap/opu/odata/sap/API_SUPPLIERINVOICE_PROCESS_SRV/A_SupplierInvoice', 'key 100871|R-2207|2026: not posted before'], output: ['201 Created', POSTED],
      needs: ['proposal', 'queued', 'approval'], gives: ['posted'],
      without: {
        queued: worse(['POST A_SupplierInvoice, no business key checked'], ['201 Created', 'a timeout was retried: two invoices of 4,760.00 EUR'], 'Nothing carried the key that makes a retry safe.'),
        approval: worse(['POST A_SupplierInvoice, sent with the agent’s own proposal'], ['201 Created', POSTED], 'It was posted with no person accountable for it.'),
      },
    },
    {
      id: 'park', stage: 4, kind: 'queue', name: 'settle ap-proposals', ms: 25,
      input: ['result of the posting'], output: ['message completed', 'dead-letter queue: 0'], needs: ['proposal', 'queued', 'approval', 'posted'],
      without: { queued: worse(['result of the posting'], ['no message to complete'], 'There is no queue, so there is nowhere to park a failure either.') },
    },
  ],
  lost: [
    'Nobody prepares the posting. The clerk types order, amount and tax code from the PDF, as before.',
    'The proposal lives only in the agent’s process. A retry posts invoice R-2207 twice and SAP shows 9,520.00 EUR.',
    'The agent’s own proposal is posted. A wrong tax code or a fraudulent invoice goes into the ledger with no name on it.',
    'The approval is recorded and SAP never receives the invoice. The supplier is not paid.',
    'A rejected posting is retried for ever or dropped without a word, and nobody is alerted.',
  ],
}

// ------------------------------------------------------------ events start the work

const DRAFTED = 'Draft to the buyer: delivery 80012901 is 4 days late, 60 pieces free in plant 2000, one other supplier can ship Monday.'

const eventTriggered: RunScript = {
  request: 'Delivery 80012901 for purchase order 4500013120 is now 4 days late.',
  answer: DRAFTED,
  spans: [
    { id: 'publish', stage: 0, kind: 'queue', name: 'publish delivery.late', ms: 30, input: ['delivery 80012901 missed its date'], output: ['{"type": "delivery.late", "key": "80012901", "id": "7f3c9a2e"}'], gives: ['event'] },
    {
      id: 'topic', stage: 1, kind: 'queue', name: 'deliver supply-events', ms: 45,
      input: ['event 7f3c9a2e'], output: ['held 2 minutes while workers were busy, then delivered, attempt 1'], needs: ['event'], gives: ['delivered'],
      without: { event: { status: 'skipped', output: [], note: 'No event was published.' } },
    },
    {
      id: 'worker', stage: 2, kind: 'agent', name: 'invoke_agent supply-worker', ms: 3200,
      input: ['event 7f3c9a2e, seen before: no', 'read: order 4500013120, stock of plant 2000, approved suppliers'], output: ['late 4 days, 60 pieces in plant 2000, supplier 100902 can ship Monday'],
      needs: ['event', 'delivered'], gives: ['finding'],
      without: {
        delivered: worse(['event sent straight to a busy worker', 'no retry'], ['(event lost while the worker restarted)'], 'With no topic there is nothing to keep the event until a worker is free.'),
      },
    },
    {
      id: 'result', stage: 3, kind: 'tool', name: 'execute_tool create_draft', ms: 220,
      input: ['late 4 days, 60 pieces in plant 2000, supplier 100902 can ship Monday'], output: [DRAFTED], needs: ['event', 'delivered', 'finding'], gives: ['draft'],
      without: {
        delivered: { status: 'skipped', output: [], note: 'The work was lost before it produced anything.' },
        finding: { status: 'skipped', output: [], note: 'The agent did not run, so there is nothing to send.' },
      },
    },
    {
      id: 'settle', stage: 4, kind: 'queue', name: 'ack supply-events', ms: 12,
      input: ['event 7f3c9a2e handled'], output: ['acknowledged', 'dead-letter topic: 0'], needs: ['event', 'delivered', 'finding', 'draft'],
      without: { delivered: worse(['(nothing to acknowledge)'], ['nothing parked, nothing recorded'], 'The lost event leaves no trace.') },
    },
  ],
  lost: [
    'The ERP says nothing. The buyer finds the late delivery when production asks for the part.',
    'The event is sent straight at a worker. It arrives during a restart and is gone.',
    'The event sits in the topic and no one reads it. The buyer gets no draft and no alternative.',
    'The agent works out what to do and the result stays in its log. The buyer hears nothing.',
    'A broken event is delivered again and again, costs tokens each time and blocks the ones behind it.',
  ],
}

// ------------------------------------------------------------ a copy for analytics

const BLOCKED = 'Supplier 100871 had the most blocked invoices this quarter: 17 of 64. Query shown below.'
const QUESTION = 'Which suppliers had the most blocked invoices this quarter?'

const analytics: RunScript = {
  request: QUESTION,
  answer: BLOCKED,
  spans: [
    { id: 'replicate', stage: 0, offline: true, kind: 'db', name: 'replicate invoice_headers', ms: 41000, input: ['changes from SAP table RBKP'], output: ['1,204 inserts, 311 updates, 9 deletes applied, 4 minutes behind'], writes: [{ store: 'database', key: 'raw.invoice_header', value: '+1,204 rows' }], gives: ['rows'] },
    {
      id: 'model', stage: 1, offline: true, kind: 'db', name: 'refresh view fin.blocked_invoices', ms: 2400,
      input: ['raw.invoice_header'], output: ['view fin.blocked_invoices: supplier, amount_eur, blocked, block_reason, invoice_date'], needs: ['rows'], gives: ['view'],
      without: { rows: worse(['raw.invoice_header, last loaded in September'], ['view over old rows'], 'Nothing new has arrived since the last load.') },
    },
    {
      id: 'plan', stage: 2, kind: 'llm', name: 'chat small-model', ms: 1100,
      ...call(120, [{ part: 'system', tokens: 380, text: 'Write one read-only SQL query over the views. Show it.' }, { part: 'tools', tokens: 520, text: 'describe_view, run_query (row limit 1000)' }, { part: 'user', tokens: 14, text: QUESTION }]),
      input: [QUESTION], output: ['SELECT supplier, COUNT(*) FROM fin.blocked_invoices WHERE blocked AND invoice_date >= DATE \'2026-10-01\' GROUP BY supplier ORDER BY 2 DESC LIMIT 5'], needs: ['view'], gives: ['sql'],
      without: { view: worse(['only raw tables: RBKP with columns LIFNR, ZLSPR, BLDAT'], ['SELECT LIFNR, COUNT(*) FROM RBKP WHERE ZLSPR <> \'\' GROUP BY LIFNR'], 'The model guessed what the column codes mean and filtered on the wrong one.') },
    },
    {
      id: 'query', stage: 2, kind: 'tool', name: 'execute_tool run_query', ms: 1900,
      input: ['SELECT supplier, COUNT(*) FROM fin.blocked_invoices …'], output: ['100871: 17, 100902: 9, 100444: 7', BLOCKED], needs: ['view', 'sql'],
      without: { view: worse(['query over raw tables'], ['rows for the wrong column', BLOCKED], 'The query runs and answers a different question.') },
    },
  ],
  lost: [
    'The warehouse still holds September. The agent names the worst supplier of the last quarter as this one.',
    'The agent guesses what LIFNR and ZLSPR mean, filters the wrong column and reports a confident wrong total.',
    'The copy and the views are ready, and the analyst has to write the SQL alone.',
  ],
}

// ------------------------------------------------------------ documents with permissions

const TERMS = 'Payment is due 45 days after invoice date, with 2% discount within 14 days. [Contract C-2291, section 7.2]'
const TERMS_Q = 'What are the payment terms in our contract with supplier 100871?'
const PASSAGE = 'C-2291 §7.2 "Payment 45 days net after invoice date, 2% discount within 14 days."'

const rag: RunScript = {
  request: TERMS_Q,
  answer: TERMS,
  spans: [
    { id: 'export', stage: 0, offline: true, kind: 'code', name: 'export attachments', ms: 9000, input: ['contracts attached to suppliers in SAP'], output: ['1,840 files with supplier, type, date and access group'], gives: ['files'] },
    {
      id: 'embed', stage: 1, offline: true, kind: 'embedding', name: 'embeddings embed-small', ms: 14000, tokens: { in: 1260000, out: 0 },
      input: ['1,840 files, cut by clause'], output: ['22,000 passages with vectors, source and group'], needs: ['files'], gives: ['index'],
      without: { files: { status: 'skipped', output: [], note: 'There are no files to cut.' } },
    },
    {
      id: 'search', stage: 2, kind: 'retrieval', name: 'retrieval supplier-contracts', ms: 55,
      input: [TERMS_Q, 'filter: group in (procurement-emea), supplier = 100871'], output: [PASSAGE], needs: ['files', 'index'], gives: ['passages'],
      without: {
        files: worse([TERMS_Q], ['0 passages'], 'The index is empty.'),
        index: worse([TERMS_Q], ['0 passages'], 'Nothing was indexed.'),
      },
    },
    {
      id: 'answer', stage: 3, kind: 'llm', name: 'chat small-model', ms: 1300,
      ...call(52, [{ part: 'system', tokens: 290, text: 'Answer only from the passages. Cite document and section.' }, { part: 'retrieved', tokens: 940, text: PASSAGE }, { part: 'user', tokens: 18, text: TERMS_Q }]),
      input: [PASSAGE], output: [TERMS], needs: ['files', 'index', 'passages'],
      without: {
        files: worse(['(no passages)'], ['I found no contract for this supplier.'], 'Nothing was there to find.'),
        index: worse(['(no passages)'], ['I found no contract for this supplier.'], 'The search came back empty.'),
        passages: worse(['(no passages)'], ['Payment is usually due 30 days after the invoice date.'], 'With no passage the model gave the common case, not your contract.'),
      },
    },
  ],
  lost: [
    '“No contract found.” The documents never left the ERP, so the index has nothing in it.',
    'The files are copied and not indexed. Searching by meaning is impossible and the answer is “no contract found”.',
    'No search and no filter: the model answers with the usual 30 days, while the contract says 45.',
    'The buyer gets the raw clause and others like it, and has to read them to find the term that applies.',
  ],
}

// ------------------------------------------------------------ agent to agent

const DATES = 'Supplier confirms: 4500013120 ships 14 December, 4500013121 ships 21 December. Checked against the order lines.'

const a2a: RunScript = {
  request: 'Ask the supplier for confirmed dates of open orders 4500013120 and 4500013121.',
  answer: DATES,
  spans: [
    { id: 'discover', stage: 0, kind: 'http', name: 'GET agent-card.json', ms: 120, input: ['GET /.well-known/agent-card.json', 'Host: agents.supplier.example'], output: ['skill confirm_delivery_date, authentication: mutual TLS'], gives: ['card'] },
    {
      id: 'auth', stage: 1, kind: 'guard', name: 'mutual_tls agents.supplier.example', ms: 60,
      input: ['our certificate CN=acme-planning'], output: ['both certificates verified'], needs: ['card'], gives: ['channel'],
      without: { card: worse(['address and method from an old e-mail'], ['connected to whatever answers there'], 'Without the card the client guesses where to go and how to sign in.') },
    },
    {
      id: 'task', stage: 2, kind: 'agent', name: 'invoke_agent supplier-agent', ms: 2600,
      input: ['SendMessage: confirm_delivery_date {"orders": ["4500013120", "4500013121"]}'], output: ['task completed: 2026-12-14, 2026-12-21', 'validated: both orders are ours, dates are dates', DATES], needs: ['card', 'channel'], gives: ['reply'],
      without: {
        card: worse(['free text to a guessed address'], ['a reply nobody can parse', DATES], 'The request used no agreed skill or fields.'),
        channel: worse(['the same request, caller not proven'], ['dates from an unknown party', DATES], 'Neither side knows who it is talking to.'),
      },
    },
    {
      id: 'log', stage: 3, kind: 'db', name: 'insert exchange_log', ms: 15,
      input: ['request, reply, task id, both identities'], output: ['1 row'], writes: [{ store: 'log', key: 'a2a.exchange', value: 'task 7f3c, 2 orders' }], needs: ['card', 'channel', 'reply'],
      without: { channel: worse(['request and reply, identity unknown'], ['1 row with no proven caller'], 'The log cannot show who the other side was.') },
    },
  ],
  lost: [
    'Your agent does not know what the other one offers or how to sign in, and the dates are asked by e-mail again.',
    'Anyone who finds the address can ask about your orders, and you cannot tell whose dates came back.',
    'Both sides are proven and nothing is asked. Planning keeps the old dates.',
    'The dates arrive. When the supplier later disputes them, neither side can show what was asked or answered.',
  ],
}

/** By the id of the lesson. */
export const SCRIPTS: Record<string, RunScript> = {
  'integration/read-through-mcp': read,
  'integration/write-with-approval': write,
  'integration/event-triggered': eventTriggered,
  'integration/analytics-copy': analytics,
  'integration/rag-over-documents': rag,
  'integration/agent-to-agent': a2a,
}
