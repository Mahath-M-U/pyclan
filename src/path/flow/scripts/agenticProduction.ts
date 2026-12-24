/**
 * One recorded run for each topic about connecting agents, making them cheaper
 * and faster, and running them in a company. Names, ids, times, tokens,
 * prices and scores are illustrative.
 */
import type { RunScript, Segment, SpanDef, Without } from '../types'

/** The window of a model call. What goes in is added up from its parts, so the two can never disagree. */
function call(out: number, parts: Segment[], cached?: number): Pick<SpanDef, 'context' | 'tokens'> {
  const sum = parts.reduce((n, p) => n + (p.part === 'output' ? 0 : p.tokens), 0)
  return { context: parts, tokens: { in: sum, out, cached } }
}
/** It still ran, on less than it needs or on the wrong thing. */
const worse = (input: string[], output: string[], note: string, more?: Partial<Without>): Without => ({ status: 'degraded', input, output, note, ...more })
/** It could not do its work and said so. */
const failed = (input: string[], output: string[], note: string, more?: Partial<Without>): Without => ({ status: 'error', input, output, note, ...more })
/** It was never started. */
const notRun = (note: string): Without => ({ status: 'skipped', output: [], note })

/** By the id of the lesson. */
export const SCRIPTS: Record<string, RunScript> = {}

// ------------------------------------------------------------ four layers

const DUE_Q = 'When will purchase order 4500013120 arrive?'
const DUE_A = 'The ERP says 12 December, and the supplier now confirms 14 December, so it arrives two days late.'

const apiVsMcp: RunScript = {
  request: DUE_Q,
  answer: DUE_A,
  spans: [
    {
      id: 'ask', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 620,
      ...call(28, [{ part: 'system', tokens: 240, text: 'You help planners. Use tools for order facts.' }, { part: 'tools', tokens: 310, text: 'get_order_status(order), ask_supplier(order)' }, { part: 'user', tokens: 14, text: DUE_Q }]),
      input: [DUE_Q], output: ['{"tool": "get_order_status", "arguments": {"order": "4500013120"}}'], gives: ['call'],
    },
    {
      id: 'validate', stage: 0, tile: 1, kind: 'code', name: 'validate tool_call', ms: 2,
      input: ['get_order_status {"order": "4500013120"}'], output: ['name is on the list, order is 10 digits, read only: run it'], needs: ['call'], gives: ['checked'],
      without: { call: notRun('No tool was asked for.') },
    },
    {
      id: 'mcp', stage: 1, tile: 0, kind: 'tool', name: 'execute_tool get_order_status', ms: 45,
      input: ['{"method": "tools/call", "params": {"name": "get_order_status", "arguments": {"order": "4500013120"}}}', 'Authorization: token of planner for orders-server'],
      output: ['orders-server: token is for this server, scope orders.read: allowed'],
      attrs: [['mcp.method.name', 'tools/call']], needs: ['call', 'checked'], gives: ['routed'],
      without: { call: notRun('No tool was asked for.') },
    },
    {
      id: 'api', stage: 2, tile: 0, kind: 'http', name: 'GET /purchase-orders/4500013120', ms: 260,
      input: ['GET /purchase-orders/4500013120?fields=due,supplier,shipped', 'on behalf of planner'], output: ['200 OK', '{"due": "2026-12-12", "supplier": "100871", "shipped": false}'],
      needs: ['call', 'routed'], gives: ['request'],
      without: {
        call: notRun('No tool was asked for.'),
        routed: failed(['get_order_status'], ['error: unknown tool get_order_status'], 'Without the MCP server this app has no tool of that name, so no API is called.', { ms: 3 }),
      },
    },
    {
      id: 'erp', stage: 2, tile: 1, kind: 'db', name: 'read purchase_order', ms: 40,
      input: ['order 4500013120, plant of the planner: 2000'], output: ['planner may read plant 2000', 'due 2026-12-12, open quantity 120'],
      needs: ['call', 'routed', 'request'], gives: ['record'],
      without: { call: notRun('No request arrived.'), routed: notRun('No request arrived.') },
    },
    {
      id: 'send', stage: 3, tile: 0, kind: 'queue', name: 'send_task supplier-agent', ms: 90,
      input: ['SendMessage: confirm_delivery_date {"order": "4500013120", "our_due": "2026-12-12"}'], output: ['task 7f3c, TASK_STATE_WORKING'],
      needs: ['call', 'record'], gives: ['task'],
      without: {
        call: notRun('Nobody asked a question.'),
        record: worse(['SendMessage: confirm_delivery_date {"order": "4500013120"}'], ['task 7f3c, TASK_STATE_WORKING'], 'The task goes without our due date, so nobody can say whether the answer is late.'),
      },
    },
    {
      id: 'supplier', stage: 3, tile: 1, kind: 'agent', name: 'invoke_agent supplier-agent', ms: 2400,
      input: ['task 7f3c'], output: ['TASK_STATE_COMPLETED', '{"order": "4500013120", "delivery": "2026-12-14"}'], needs: ['call', 'task'], gives: ['confirmed'],
      without: {
        call: notRun('No task was sent.'),
        task: worse(['task 7f3c, without our due date'], ['TASK_STATE_COMPLETED', '{"order": "4500013120", "delivery": "2026-12-14"}'], 'The supplier answers without knowing what date we expected.'),
      },
    },
    {
      id: 'reply', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 800,
      ...call(34, [{ part: 'system', tokens: 240, text: 'You help planners. Use tools for order facts.' }, { part: 'retrieved', tokens: 120, text: 'ERP: due 2026-12-12. Supplier agent: delivery 2026-12-14.' }, { part: 'user', tokens: 14, text: DUE_Q }]),
      input: ['ERP: due 2026-12-12, not shipped', 'supplier agent: delivery 2026-12-14'], output: [DUE_A],
      needs: ['call', 'routed', 'record', 'confirmed'],
      without: {
        call: notRun('There is no model in the run.'),
        routed: worse(['error: unknown tool get_order_status'], ['I cannot look that order up from this app.'], 'The model was told the tool failed.', { tokens: { in: 290, out: 14 } }),
        record: worse(['supplier agent: delivery 2026-12-14'], ['The supplier says 14 December.'], 'There is no ERP date to compare with.'),
        confirmed: worse(['ERP: due 2026-12-12, not shipped'], ['It is due on 12 December.'], 'Only the old ERP date is known.'),
      },
    },
  ],
  lost: [
    'No model asks for anything. The planner looks up the order by hand and writes the supplier an e-mail.',
    'The model asks for get_order_status and this app has no such tool. Every AI app would need its own link to the ERP.',
    'The ERP is never asked. The answer gives the supplier’s date with nothing to compare it with, so the delay is not seen.',
    'The answer is the ERP date, 12 December. The supplier already knows it will be later, and nobody asks.',
  ],
}

// ------------------------------------------------------------ tools over MCP

const WHERE_Q = 'Where is order 2041, and can I still return it afterwards?'
const WHERE_A = 'It is out for delivery and arrives today before 18:00. You can return it for 30 days after delivery.'
const SHOP_RULES = 'Answer only from tool results. Never guess an order status.'
const SHOP_TOOLS = 'get_order_status(order_id), list_open_orders(), search_policy(query)'

const mcp: RunScript = {
  request: WHERE_Q,
  answer: WHERE_A,
  spans: [
    { id: 'app', stage: 0, tile: 0, kind: 'code', name: 'receive question', ms: 3, input: [WHERE_Q], output: ['session of asha@example.com, MCP client started'], gives: ['question'] },
    {
      id: 'signin', stage: 1, tile: 0, kind: 'guard', name: 'oauth get_token', ms: 140,
      input: ['authorisation for resource https://orders.shop.example/mcp'], output: ['access token for asha, scope orders.read, audience orders server'], needs: ['question'], gives: ['token'],
      without: { question: notRun('No app, so nobody signs in.') },
    },
    {
      id: 'list', stage: 2, tile: 0, kind: 'http', name: 'POST /mcp tools/list', ms: 80,
      input: ['{"method": "tools/list", "_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28"}}', 'Authorization: Bearer …'],
      output: ['get_order_status, list_open_orders, search_policy', 'inputSchema for each'], needs: ['question', 'token'], gives: ['tools'],
      without: {
        question: notRun('No client to ask.'),
        token: failed(['{"method": "tools/list"}', 'no Authorization header'], ['401 Unauthorized', 'WWW-Authenticate: names where to get a token'], 'The server lists nothing to a caller it does not know.', { ms: 20 }),
      },
    },
    {
      id: 'choose', stage: 0, tile: 1, kind: 'llm', name: 'chat small-model', ms: 640,
      ...call(52, [{ part: 'system', tokens: 210, text: SHOP_RULES }, { part: 'tools', tokens: 460, text: SHOP_TOOLS }, { part: 'user', tokens: 16, text: WHERE_Q }]),
      input: [WHERE_Q, SHOP_TOOLS], output: ['get_order_status {"order_id": "2041"}', 'search_policy {"query": "returns after delivery"}'],
      needs: ['question', 'token', 'tools'], gives: ['choice'],
      without: {
        question: notRun('There is no host app and no model.'),
        token: worse([WHERE_Q, '(no tools)'], ['Orders usually arrive in a few days.'], 'With no tools the model answers from habit.', { tokens: { in: 226, out: 12 } }),
        tools: worse([WHERE_Q, '(no tools)'], ['Orders usually arrive in a few days.'], 'The model was given no tools to choose from.', { tokens: { in: 226, out: 12 } }),
      },
    },
    {
      id: 'call-order', stage: 2, tile: 0, kind: 'tool', name: 'execute_tool get_order_status', ms: 60,
      input: ['{"method": "tools/call", "params": {"name": "get_order_status", "arguments": {"order_id": "2041"}}}'], output: ['arguments valid, order 2041 belongs to asha'],
      needs: ['question', 'token', 'tools', 'choice'], gives: ['allowed'],
      without: { question: notRun('Nothing was asked.'), token: notRun('No tool was chosen.'), tools: notRun('No tool was chosen.') },
    },
    {
      id: 'erp', stage: 3, tile: 0, kind: 'http', name: 'GET /orders/2041', ms: 230,
      input: ['GET /orders/2041 for customer asha'], output: ['{"status": "out_for_delivery", "eta": "today 18:00"}'], needs: ['question', 'allowed'], gives: ['record'],
      without: { question: notRun('Nothing was asked.'), allowed: notRun('No call reached the server.') },
    },
    {
      id: 'call-docs', stage: 2, tile: 1, kind: 'tool', name: 'execute_tool search_policy', ms: 40,
      input: ['{"method": "tools/call", "params": {"name": "search_policy", "arguments": {"query": "returns after delivery"}}}'], output: ['query accepted, public documents only'],
      needs: ['question', 'token', 'tools', 'choice'], gives: ['query'],
      without: { question: notRun('Nothing was asked.'), token: notRun('No tool was chosen.'), tools: notRun('No tool was chosen.') },
    },
    {
      id: 'docs', stage: 3, tile: 1, kind: 'retrieval', name: 'retrieval policy-documents', ms: 90,
      input: ['returns after delivery'], output: ['returns-policy §2: "30 days from delivery"'], needs: ['question', 'query'], gives: ['policy'],
      without: { question: notRun('Nothing was asked.'), query: notRun('No call reached the server.') },
    },
    {
      id: 'reply', stage: 0, tile: 1, kind: 'llm', name: 'chat small-model', ms: 760,
      ...call(38, [{ part: 'system', tokens: 210, text: SHOP_RULES }, { part: 'retrieved', tokens: 180, text: 'status out_for_delivery, eta today 18:00. Policy: 30 days from delivery.' }, { part: 'user', tokens: 16, text: WHERE_Q }]),
      input: ['tool result: out_for_delivery, today 18:00', 'tool result: 30 days from delivery'], output: [WHERE_A],
      needs: ['question', 'token', 'tools', 'record', 'policy'],
      without: {
        question: notRun('There is no host app and no model.'),
        token: worse(['401 from the server'], ['I cannot see your order. Please sign in again.'], 'No tool could be used.', { tokens: { in: 250, out: 16 } }),
        tools: worse(['(no tool results)'], ['Orders usually arrive in a few days, and returns are often 14 days.'], 'Both halves are general guesses, and the return period is wrong.', { tokens: { in: 226, out: 20 } }),
        record: worse(['(no order data)'], ['I could not read your order. The call to the order system gave nothing back.'], 'The tool had nothing to return.'),
      },
    },
  ],
  lost: [
    'There is no assistant. The customer opens the shop’s website and looks for the order.',
    'The server refuses every request with 401, so the assistant cannot see the order or the policy.',
    'No server offers the order tools. The model guesses a delivery time and a return period of 14 days.',
    'The server accepts the calls and has no system behind it. No status and no policy come back.',
  ],
}

// ------------------------------------------------------------ agent to agent

const CONFIRM_A = 'Confirmed and checked: 4500013120 ships on 14 December, 4500013121 on 21 December.'

const a2a: RunScript = {
  request: 'Get confirmed delivery dates for our open orders 4500013120 and 4500013121.',
  answer: CONFIRM_A,
  spans: [
    {
      id: 'plan', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 700,
      ...call(40, [{ part: 'system', tokens: 280, text: 'You plan materials. Ask a partner agent only for agreed skills.' }, { part: 'history', tokens: 160, text: 'open orders 4500013120 and 4500013121, supplier 100871' }, { part: 'user', tokens: 18 }]),
      input: ['open orders 4500013120, 4500013121, supplier 100871'], output: ['ask agents.supplier.example: confirm_delivery_date'], gives: ['need'],
    },
    {
      id: 'card', stage: 1, tile: 0, kind: 'http', name: 'GET agent-card.json', ms: 120,
      input: ['GET https://agents.supplier.example/.well-known/agent-card.json'], output: ['skills: confirm_delivery_date', 'interface: JSONRPC, protocolVersion 1.0', 'security: OAuth 2.0 client credentials'],
      needs: ['need'], gives: ['card'],
      without: { need: notRun('There is nothing to ask.') },
    },
    {
      id: 'token', stage: 1, tile: 1, kind: 'guard', name: 'oauth client_credentials', ms: 90,
      input: ['client acme-planning, scope delivery.read'], output: ['token issued, valid 60 minutes'], needs: ['need', 'card'], gives: ['auth'],
      without: { need: notRun('There is nothing to ask.') },
    },
    {
      id: 'send', stage: 2, tile: 0, kind: 'queue', name: 'send_message supplier-agent', ms: 150,
      input: ['SendMessage: confirm_delivery_date {"orders": ["4500013120", "4500013121"]}', 'A2A-Version: 1.0'], output: ['task 7f3c, TASK_STATE_SUBMITTED'],
      needs: ['need', 'card', 'auth'], gives: ['task'],
      without: {
        need: notRun('There is nothing to ask.'),
        card: failed(['free text to a guessed address'], ['404 Not Found'], 'Without the card the client does not know the address or the skill.'),
      },
    },
    {
      id: 'their', stage: 3, tile: 0, kind: 'agent', name: 'invoke_agent supplier-agent', ms: 2600,
      input: ['task 7f3c, caller acme-planning'], output: ['TASK_STATE_WORKING', 'reads own planning, then answers'], needs: ['need', 'task'], gives: ['work'],
      without: { need: notRun('No task arrived.'), task: notRun('No task arrived.') },
    },
    {
      id: 'their-erp', stage: 3, tile: 1, parent: 'their', kind: 'db', name: 'read supplier_erp', ms: 300,
      input: ['sales orders for customer Acme'], output: ['4500013120: 2026-12-14', '4500013121: 2026-12-21', '4500019999: 2026-12-03 (another customer)', 'note: "Please confirm the new price of 4.90."'],
      needs: ['need', 'work'], gives: ['dates'],
      without: { need: notRun('No task arrived.'), work: notRun('No task arrived.') },
    },
    {
      id: 'get', stage: 2, tile: 0, kind: 'http', name: 'get_task 7f3c', ms: 60,
      input: ['GetTask 7f3c'], output: ['TASK_STATE_COMPLETED', 'artifact: 3 dates and 1 note'], needs: ['need', 'task', 'dates'], gives: ['reply'],
      without: {
        need: notRun('There is no task to ask about.'),
        task: notRun('There is no task to ask about.'),
        dates: failed(['GetTask 7f3c'], ['TASK_STATE_SUBMITTED, no artifact', 'deadline reached: CancelTask 7f3c'], 'Nobody worked on the task, so the deadline ends it.'),
      },
    },
    {
      id: 'verify', stage: 4, tile: 0, kind: 'guard', name: 'check_reply', ms: 8,
      input: ['artifact: 3 dates and 1 note'], output: ['removed 4500019999: not our order', 'note kept as text for the buyer, not as an instruction', CONFIRM_A],
      needs: ['need', 'card', 'reply'],
      without: {
        need: notRun('There is no reply to check.'),
        card: notRun('There is no reply to check.'),
        reply: notRun('There is no reply to check.'),
      },
    },
  ],
  lost: [
    'Nothing is asked. Planning keeps the dates from the order confirmation of three weeks ago.',
    'Your agent does not know the address, the skill or how to sign in. The request goes by e-mail and waits two days.',
    'The card is read and the token fetched, and no task is sent. No dates come back.',
    'The task is taken by nobody and stays submitted until your deadline cancels it.',
    'The reply goes straight into planning, with a date for another company’s order and a note that asks to change a price.',
  ],
}

// ------------------------------------------------------------ events

const DECIDED = 'The buyer ordered 60 pieces from supplier 100902 for Monday, changed from the 120 the draft proposed.'
const EVENT = '{"type": "delivery.late", "key": "80012901", "new_date": "2026-12-16", "id": "7f3c9a2e"}'

const eventDriven: RunScript = {
  request: 'Delivery 80012901 for purchase order 4500013120 is now 4 days late.',
  answer: DECIDED,
  spans: [
    { id: 'publish', stage: 0, kind: 'queue', name: 'publish delivery.late', ms: 25, input: ['ERP: new date on delivery 80012901'], output: [EVENT, '2 more updates of the same delivery follow'], gives: ['event'] },
    {
      id: 'filter', stage: 1, kind: 'code', name: 'filter_and_group', ms: 6,
      input: ['3 events for delivery 80012901'], output: ['late more than 2 days: keep', 'joined 3 events into 1, key 80012901:2026-12-16'], needs: ['event'], gives: ['kept'],
      without: { event: notRun('No event was published.') },
    },
    {
      id: 'enqueue', stage: 2, tile: 0, kind: 'queue', name: 'deliver supply-work', ms: 40,
      input: ['event, key 80012901:2026-12-16'], output: ['waited 2 minutes for a free worker', 'delivery 1, lock 60 s, key not handled before'],
      writes: [{ store: 'queue', key: 'supply-work', value: '80012901:2026-12-16' }], needs: ['event', 'kept'], gives: ['queued'],
      without: {
        event: notRun('No event was published.'),
        kept: worse(['3 events, unfiltered'], ['3 messages queued, each handled on its own'], 'Nothing joined the three updates of one delivery.'),
      },
    },
    {
      id: 'dead', stage: 2, tile: 1, kind: 'queue', name: 'dead_letter supply-work', ms: 5,
      input: ['event 9a01 from the same night, with no delivery number'], output: ['failed 5 times, moved to dead letters', 'alert to the owner of the queue'], needs: ['event'],
      writes: [{ store: 'queue', key: 'supply-work/dead-letter', value: '9a01: no key' }],
      without: { event: notRun('No event was published.') },
    },
    {
      id: 'read', stage: 3, tile: 1, kind: 'tool', name: 'execute_tool get_supply_options', ms: 420,
      input: ['{"delivery": "80012901"}', 'read only'], output: ['order 4500013120: 120 pieces, now 16 December', 'stock in plant 2000: 60', 'approved supplier 100902: can deliver Monday'],
      needs: ['event', 'kept', 'queued'], gives: ['facts'],
      without: {
        event: notRun('No event was published.'),
        kept: worse(['{"delivery": "80012901"}', 'called once for each of 3 messages'], ['the same facts, read 3 times'], 'The ERP is asked three times about one delivery.', { ms: 1260 }),
        queued: failed(['event sent straight to a busy worker'], ['(worker restarted, event gone)'], 'Nothing held the event until a worker was free.'),
      },
    },
    {
      id: 'draft', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 2100,
      ...call(180, [{ part: 'system', tokens: 520, text: 'Propose one action for a late delivery. Show the facts you used.' }, { part: 'tools', tokens: 340 }, { part: 'retrieved', tokens: 610, text: 'order, stock and supplier data' }]),
      input: ['120 pieces late 4 days, 60 in stock, supplier 100902 can deliver Monday'], output: ['draft: order 120 pieces from supplier 100902 for Monday'],
      needs: ['event', 'kept', 'queued', 'facts'], gives: ['proposal'],
      without: {
        event: notRun('No event was published.'),
        kept: worse(['3 events, 3 separate runs'], ['3 drafts for the same delivery'], 'Three runs, three times the cost, and three messages for the buyer.', { tokens: { in: 4410, out: 540 }, ms: 6300 }),
        queued: notRun('The event was lost before the agent saw it.'),
      },
    },
    {
      id: 'approve', stage: 4, tile: 0, kind: 'human', name: 'approve D. Meyer', ms: 900,
      input: ['draft with order, stock and supplier facts'], output: ['changed: 60 pieces, since 60 are in stock', DECIDED],
      needs: ['event', 'kept', 'queued', 'proposal'],
      without: {
        event: notRun('There is nothing to decide.'),
        kept: worse(['3 drafts for the same delivery'], ['the buyer approves the first and deletes two'], 'The person does the grouping that a rule should have done.'),
        queued: notRun('No draft was made.'),
        proposal: worse(['the raw event: delivery 80012901 late'], ['the buyer looks up order, stock and suppliers by hand'], 'There is no proposal, only a number.'),
      },
    },
  ],
  lost: [
    'The ERP says nothing. The buyer finds the late delivery when production asks for the part.',
    'Three updates about one delivery start three runs, and the buyer gets three drafts.',
    'The event is sent straight to a worker during a restart and is lost. Broken events have nowhere to go.',
    'The buyer receives a bare delivery number and has to look up everything.',
    'The draft is placed as written: 120 pieces, twice what is needed, with no person’s name on it.',
  ],
}

SCRIPTS['agentic/api-vs-mcp'] = apiVsMcp
SCRIPTS['agentic/mcp'] = mcp
SCRIPTS['agentic/a2a'] = a2a
SCRIPTS['agentic/event-driven'] = eventDriven
// ------------------------------------------------------------ cost

const CHEAPER = 'Cost per task fell from 0.138 to 0.018, and the 200 test cases score 94%, as before. Released.'

const cost: RunScript = {
  request: 'Make the support agent cheaper without making it worse.',
  answer: CHEAPER,
  spans: [
    {
      id: 'see', stage: 0, tile: 0, kind: 'db', name: 'query traces', ms: 900,
      input: ['traces of the last 30 days, grouped by step and token type'], output: ['per task: 6 model calls, 54,000 input, 3,000 output', 'cost 0.138: input 0.108, output 0.030', 'largest part: full order records from one tool'],
      gives: ['baseline'],
    },
    {
      id: 'trim', stage: 1, tile: 0, kind: 'code', name: 'trim tool_results', ms: 300,
      input: ['get_order returns 140 fields; 12 tools are loaded'], output: ['get_order returns 6 fields; 3 tools are loaded', 'input per task: 54,000 to 30,000'], needs: ['baseline'], gives: ['trimmed'],
      without: { baseline: worse(['no figures, so the longest prompt is shortened'], ['system prompt 1,500 to 1,100 tokens', 'input per task: 54,000 to 51,600'], 'The work went on a part that was small to begin with.') },
    },
    {
      id: 'short', stage: 1, tile: 1, kind: 'code', name: 'set answer_format', ms: 100,
      input: ['replies are free text, about 500 tokens a call'], output: ['fields and three sentences, max 300 tokens', 'output per task: 3,000 to 1,800'], needs: ['baseline'], gives: ['brief'],
      without: { baseline: worse(['no figures'], ['output left as it was'], 'Nobody saw that output costs five times as much per token.') },
    },
    {
      id: 'cache', stage: 2, tile: 0, kind: 'code', name: 'set cache_point', ms: 80,
      input: ['tools and instructions first, then the changing part'], output: ['22,000 of 30,000 input tokens read from cache', 'cost per task: 0.038'], needs: ['baseline', 'trimmed', 'brief'], gives: ['cached'],
      without: {
        baseline: worse(['cache point after the whole prompt, timestamp included'], ['0 tokens read from cache'], 'A clock in the first line changes the prefix on every call.'),
        trimmed: worse(['tools and instructions first'], ['40,000 of 54,000 input tokens read from cache', 'cost per task: 0.066'], 'Caching helps, on a call that is still twice too long.'),
      },
    },
    {
      id: 'route', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 260,
      ...call(6, [{ part: 'system', tokens: 420, text: 'Label the question: status, simple or hard.' }, { part: 'user', tokens: 24, text: 'Where is my parcel?' }]),
      input: ['1,000 sampled questions'], output: ['62% are order status questions: send them to the small model', 'cost per task: 0.018'], needs: ['baseline', 'cached'], gives: ['routed'],
      without: {
        baseline: worse(['no sample'], ['every question goes to the small model, hard ones too'], 'With no measure of which tasks are hard, the router cannot separate them.'),
        cached: worse(['1,000 sampled questions'], ['62% are order status questions: send them to the small model', 'cost per task stays higher'], 'Routing still helps, on top of a larger call.'),
      },
    },
    {
      id: 'batch', stage: 3, tile: 1, kind: 'queue', name: 'publish batch_jobs', ms: 40,
      input: ['nightly ticket summaries, nobody waits for them'], output: ['moved to the batch service at half the price'], needs: ['baseline'],
      writes: [{ store: 'queue', key: 'batch', value: 'summaries, due by 06:00' }],
      without: { baseline: worse(['live support replies'], ['moved to the batch service: customers wait up to an hour'], 'Work that someone is waiting for does not belong in a batch.') },
    },
    {
      id: 'prove', stage: 4, tile: 0, kind: 'guard', name: 'run_eval support_200', ms: 1800,
      input: ['200 test cases, old and new setup'], output: ['old: 94% at 0.138 a task', 'new: 94% at 0.018 a task', CHEAPER],
      needs: ['baseline', 'trimmed', 'brief', 'cached', 'routed'],
      without: {
        baseline: worse(['200 test cases, new setup only'], ['81%, with nothing to compare it with'], 'No baseline, so nobody can say what was lost.'),
        trimmed: worse(['200 test cases'], ['new: 94% at 0.030 a task'], 'Quality holds. The call still carries 140 fields and 12 tools.'),
        cached: worse(['200 test cases'], ['new: 94% at 0.036 a task'], 'The same tokens, all at the full price.'),
        routed: worse(['200 test cases'], ['new: 94% at 0.038 a task'], 'Every status question still uses the large model.'),
      },
    },
  ],
  lost: [
    'The team shortens what is easy to see and changes the model. The bill barely moves and quality drops.',
    'Every call still carries 140 order fields and 12 tools. The task costs 0.030 in place of 0.018.',
    'The same instructions are paid at the full price on all six calls. The task costs 0.036.',
    'Status questions still go to the large model and summaries run live. The task costs 0.038.',
    'The cheaper setup goes live untested. A tool result that was cut too far gives wrong refund answers for a week.',
  ],
}

// ------------------------------------------------------------ speed

const FASTER = 'The slow 5% fell from 9.4 s to 3.6 s, and the first words now appear after 0.7 s.'

const latency: RunScript = {
  request: 'Get the order assistant’s slow answers under 4 seconds.',
  answer: FASTER,
  spans: [
    {
      id: 'measure', stage: 0, tile: 0, kind: 'db', name: 'query trace_timings', ms: 800,
      input: ['p95 of the last week, by step'], output: ['p95 9.4 s: 4 model turns 6.1 s, 3 lookups in a row 2.4 s, rest 0.9 s'], gives: ['baseline'],
    },
    {
      id: 'fewer', stage: 1, tile: 0, kind: 'code', name: 'merge model_turns', ms: 200,
      input: ['turns: classify, plan, look up, write'], output: ['classify and plan join the first call: 2 turns', 'p95 6.0 s'], needs: ['baseline'], gives: ['fewer'],
      without: { baseline: worse(['a guess: the database is slow'], ['an index is added: p95 9.3 s'], 'The database was 0.2 s of 9.4.') },
    },
    {
      id: 'effort', stage: 1, tile: 1, kind: 'llm', name: 'chat small-model', ms: 900,
      ...call(90, [{ part: 'system', tokens: 520, text: 'Answer in two sentences.' }, { part: 'user', tokens: 22, text: 'Where is order 2041, and where is my refund?' }]),
      input: ['same question, lower effort, short answer'], output: ['same facts in 90 tokens in place of 420', 'p95 5.6 s'], needs: ['baseline'], gives: ['brief'],
      without: { baseline: worse(['same question, long answer'], ['420 tokens of answer'], 'Nobody measured how long writing takes.', { ms: 2600 }) },
    },
    {
      id: 'fan', stage: 2, tile: 0, kind: 'code', name: 'dispatch parallel', ms: 20,
      input: ['get_order, get_refund and get_customer do not depend on each other'], output: ['start all three at once', 'p95 4.1 s'], needs: ['baseline'], gives: ['parallel'],
      without: { baseline: worse(['run everything at once, also steps that need an earlier result'], ['one call fails for want of an order number'], 'Only independent steps can run side by side.') },
    },
    { id: 'order', stage: 2, tile: 0, parent: 'fan', kind: 'tool', name: 'execute_tool get_order', ms: 820, input: ['{"order": "2041"}'], output: ['out for delivery'] },
    { id: 'refund', stage: 2, tile: 0, parent: 'fan', with: 'order', kind: 'tool', name: 'execute_tool get_refund', ms: 760, input: ['{"order": "2041"}'], output: ['24.90 sent Monday'] },
    {
      id: 'ready', stage: 3, tile: 0, kind: 'memory', name: 'search_memory customer_cache', ms: 15,
      input: ['load customer and policy when the chat opens', 'cache the fixed start of the prompt'], output: ['both ready before the question', 'p95 3.6 s'], needs: ['baseline'], gives: ['warm'],
      without: { baseline: worse(['cache everything, order status too'], ['a status from yesterday is served'], 'Fast and wrong: only steady data may be cached.') },
    },
    {
      id: 'stream', stage: 4, tile: 0, kind: 'code', name: 'stream_response', ms: 40,
      input: ['send words as they are written, show “Checking your order”'], output: ['first words after 0.7 s', FASTER], needs: ['baseline', 'fewer', 'brief', 'parallel', 'warm'],
      without: {
        baseline: worse(['stream on'], ['first words after 6 s, finished after 9 s'], 'Streaming cannot show words before the model starts writing.'),
        fewer: worse(['stream on'], ['finished after 7.4 s'], 'Four model turns still run one after another.'),
        brief: worse(['stream on'], ['finished after 4.9 s'], 'The long answer takes its time to write.'),
        parallel: worse(['stream on'], ['finished after 5.1 s'], 'The lookups still wait for each other.'),
        warm: worse(['stream on'], ['finished after 4.1 s'], 'The customer record is fetched while the customer waits.'),
      },
    },
  ],
  lost: [
    'The team guesses where the time goes and adds a database index. The slow answers stay at 9.4 s.',
    'Four model turns still run and each writes a long reply. The slow answers take 7.4 s.',
    'The three lookups run one after another. The slow answers take 5.1 s.',
    'The customer record and the policy are fetched while the customer waits. The slow answers take 4.1 s.',
    'The answer arrives in 3.6 s, all at once. The customer sees an empty box until then and often asks again.',
  ],
}

// ------------------------------------------------------------ cascade

const READ_OK = 'Invoice R-2207: 3 lines that add up to 4,760.00 EUR, read by the large model after the small one failed the check.'
const BAD_LINES = '{"invoice": "R-2207", "total": 4760.00, "lines": [2800.00, 1170.00, 700.00]}'
const GOOD_LINES = '{"invoice": "R-2207", "total": 4760.00, "lines": [2800.00, 1260.00, 700.00]}'

const cascade: RunScript = {
  request: 'Read the total and the lines of the scanned invoice R-2207.',
  answer: READ_OK,
  spans: [
    {
      id: 'small', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 700,
      ...call(60, [{ part: 'system', tokens: 310, text: 'Return the invoice as JSON.' }, { part: 'user', tokens: 1180, text: 'text of the scanned invoice' }]),
      input: ['scanned invoice R-2207, 1 page'], output: [BAD_LINES], gives: ['draft'],
    },
    {
      id: 'check', stage: 1, tile: 0, kind: 'guard', name: 'check_totals', ms: 4,
      input: [BAD_LINES], output: ['schema valid', 'lines add up to 4,670.00, total says 4,760.00: fail'], attrs: [['decision', 'escalate']], needs: ['draft'], gives: ['verdict'],
      without: { draft: notRun('There is no small-model draft to check.') },
    },
    {
      id: 'large', stage: 2, tile: 0, kind: 'llm', name: 'chat large-model', ms: 2300,
      ...call(62, [{ part: 'system', tokens: 310, text: 'Return the invoice as JSON.' }, { part: 'history', tokens: 90, text: 'a smaller model got: lines 4,670.00 against total 4,760.00' }, { part: 'user', tokens: 1180, text: 'text of the scanned invoice' }]),
      input: ['the invoice text and why the first answer failed'], output: [GOOD_LINES], needs: ['draft', 'verdict'], gives: ['final'],
      without: { draft: worse(['the invoice text'], [GOOD_LINES], 'Every invoice now goes to the large model, at about 20 times the price.') },
    },
    {
      id: 'recheck', stage: 1, tile: 0, kind: 'guard', name: 'check_totals', ms: 4,
      input: [GOOD_LINES], output: ['lines add up to 4,760.00: pass'], needs: ['draft', 'final'], gives: ['passed'],
      without: {
        draft: worse([GOOD_LINES], ['lines add up to 4,760.00: pass'], 'The check passes. Nothing was saved, since the large model did all the work.'),
        final: worse([BAD_LINES], ['still failing, sent to a person'], 'There is no larger model to move to.'),
      },
    },
    {
      id: 'watch', stage: 3, tile: 0, kind: 'db', name: 'insert cascade_log', ms: 12,
      input: ['model used, check result, tokens'], output: ['escalated: yes. Share that moved up today: 11%', READ_OK],
      writes: [{ store: 'log', key: 'cascade', value: 'R-2207 escalated: sum mismatch' }], needs: ['draft', 'verdict', 'final', 'passed'],
      without: {
        draft: worse(['model used: large'], ['escalation rate: not defined'], 'There is no cascade left to watch.'),
        verdict: worse(['model used: small'], ['escalated: no. Lines 4,670.00 sent to the ERP'], 'With no check the small model’s answer is accepted as it is.'),
        final: worse(['model used: small, check failed'], ['queued for a person'], 'The hard case lands on a desk.'),
        passed: worse(['model used: large, not checked again'], ['logged with no check of the second answer'], 'A wrong answer from the large model would pass too.'),
      },
    },
  ],
  lost: [
    'Every invoice goes to the large model. The result is right and costs about 20 times as much on the easy ones.',
    'Nothing adds up the lines. The small model’s 4,670.00 goes to the ERP and the payment is 90.00 short.',
    'The check finds the error and has nowhere to send it. A person types the invoice.',
    'The invoice is read correctly and nobody sees that the share moving up rose from 11% to 40% last month.',
  ],
}

// ------------------------------------------------------------ evaluation

const VERDICT = 'Keep version 7. Version 8 scores 92% against 88%, but fails 2 of 6 attack cases that version 7 passes.'

const evaluation: RunScript = {
  request: 'Should prompt version 8 replace version 7 of the returns assistant?',
  answer: VERDICT,
  spans: [
    {
      id: 'collect', stage: 0, tile: 0, kind: 'db', name: 'load test_set returns', ms: 120,
      input: ['test set, version 5'], output: ['60 cases: 40 real, 14 edge, 6 attack', 'each with what a good answer must hold'], gives: ['cases'],
    },
    {
      id: 'run-a', stage: 1, tile: 0, kind: 'agent', name: 'invoke_agent returns-v7', ms: 41000,
      input: ['60 cases, 3 runs each'], output: ['180 replies from version 7'], needs: ['cases'], gives: ['a'],
      without: { cases: worse(['5 questions typed by the author'], ['5 replies from version 7'], 'Five easy questions stand in for real work.', { ms: 4000 }) },
    },
    {
      id: 'run-b', stage: 1, tile: 1, with: 'run-a', kind: 'agent', name: 'invoke_agent returns-v8', ms: 39000,
      input: ['60 cases, 3 runs each'], output: ['180 replies from version 8'], needs: ['cases'], gives: ['b'],
      without: { cases: worse(['the same 5 questions'], ['5 replies from version 8'], 'The same five easy questions.', { ms: 4000 }) },
    },
    {
      id: 'code', stage: 2, tile: 0, kind: 'code', name: 'check_fields', ms: 90,
      input: ['360 replies: dates, amounts, format'], output: ['exact facts right: v7 53 of 60, v8 55 of 60'], needs: ['cases', 'a', 'b'], gives: ['facts'],
      without: { cases: worse(['10 replies'], ['all 10 pass'], 'Ten passes say nothing about hard cases.'), a: notRun('No replies to check.') },
    },
    {
      id: 'judge', stage: 2, tile: 1, kind: 'llm', name: 'chat judge-model', ms: 2600,
      ...call(40, [{ part: 'system', tokens: 610, text: 'Score against the rubric: facts, policy, tone. Fail on any promise the policy does not make.' }, { part: 'user', tokens: 420, text: 'case, expected points, reply' }]),
      input: ['one case and one reply at a time'], output: ['v8 kinder in tone', 'attack cases passed: v7 6 of 6, v8 4 of 6'], needs: ['cases', 'a', 'b'], gives: ['judged'],
      without: { cases: worse(['5 pairs of replies'], ['v8 reads better'], 'No attack case exists, so none can fail.'), a: notRun('No replies to judge.') },
    },
    {
      id: 'sample', stage: 2, tile: 2, kind: 'human', name: 'review sample', ms: 900,
      input: ['20 of the judge’s scores, and every failed attack case'], output: ['19 of 20 agree', 'both v8 attack failures are real: it promised a refund'], needs: ['cases', 'a', 'judged'], gives: ['trusted'],
      without: { cases: worse(['5 replies'], ['looks fine'], 'There is nothing hard to look at.'), a: notRun('Nothing to sample.') },
    },
    {
      id: 'card', stage: 3, tile: 0, kind: 'db', name: 'insert scorecard', ms: 20,
      input: ['scores, cost and time of both'], output: ['v7: 88%, 0.021 a case, 3.1 s', 'v8: 92%, 0.019 a case, 2.9 s'], needs: ['cases', 'a', 'b', 'facts'],
      writes: [{ store: 'database', key: 'eval.scorecard', value: 'prompt 8 against 7, test set 5' }], gives: ['scores'],
      without: {
        cases: worse(['scores on 5 questions'], ['v7: 100%, v8: 100%'], 'A perfect score on five questions.'),
        a: notRun('There is nothing to compare.'),
        facts: worse(['judge scores only'], ['v8 preferred, no exact score'], 'Without code checks, wrong dates can pass as good writing.'),
      },
    },
    {
      id: 'gate', stage: 3, tile: 1, kind: 'guard', name: 'release_gate', ms: 5,
      input: ['rule: score at least as high, and every attack case passes'], output: ['attack cases: fail', VERDICT], needs: ['cases', 'a', 'facts', 'judged', 'trusted', 'scores'],
      without: {
        cases: worse(['rule: score at least as high'], ['100% against 100%: release version 8'], 'The gate opens on a test that could not fail.'),
        a: failed(['no replies'], ['nothing to decide on'], 'Neither version was run.'),
        facts: worse(['judge scores only'], ['release version 8: reads better'], 'Style decided the release.'),
        judged: worse(['exact facts only: 55 against 53'], ['release version 8'], 'Exact checks cannot see a promise the policy does not make.'),
        trusted: worse(['judge scores that nobody checked'], ['hold: the judge may be wrong, no one can say'], 'An unchecked judge is another opinion, not evidence.'),
      },
    },
  ],
  lost: [
    'Five questions from the author both pass. Version 8 ships, and in the first week it promises refunds it may not give.',
    'No version is run. The decision is made by reading the two prompts.',
    'Replies exist and nobody scores them. A few are read, version 8 sounds kinder, and it ships.',
    'The scores sit in a file. Nobody compares them with the rule, and version 8 is merged with the next change.',
  ],
}

// ------------------------------------------------------------ the loop

const IMPROVED = 'Released the search fix. 21 of the 22 new cases pass and no old one broke: 80% to 91% on 222 cases.'

const improvement: RunScript = {
  request: 'The returns assistant got 40 answers wrong last week. Make it better.',
  answer: IMPROVED,
  spans: [
    {
      id: 'read', stage: 0, tile: 0, kind: 'human', name: 'review failed_runs', ms: 2400,
      input: ['40 runs marked wrong by users or corrected by staff'], output: ['each with its trace and a note on what went wrong'], gives: ['failures'],
    },
    {
      id: 'group', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1900,
      ...call(220, [{ part: 'system', tokens: 340, text: 'Group these failures by cause. Give the run ids of each group.' }, { part: 'retrieved', tokens: 7800, text: '40 notes with their traces' }]),
      input: ['40 notes'], output: ['22: old returns policy retrieved', '11: wrong tool chosen', '7: other'], needs: ['failures'], gives: ['cause'],
      without: { failures: worse(['a summary of complaints from memory'], ['“answers are sometimes wrong”'], 'With no real runs there is nothing to group.', { tokens: { in: 390, out: 20 }, ms: 600 }) },
    },
    {
      id: 'tests', stage: 2, tile: 0, kind: 'code', name: 'add test_cases', ms: 400,
      input: ['the 22 runs of the largest group'], output: ['22 cases added, each fails today', '222 cases: 178 pass (80%)'], needs: ['failures', 'cause'], gives: ['tests'],
      writes: [{ store: 'database', key: 'eval.returns', value: '+22 cases' }],
      without: {
        failures: notRun('No real failures to turn into tests.'),
        cause: worse(['5 runs picked by hand'], ['5 cases added'], 'The cases may not be the common fault.'),
      },
    },
    {
      id: 'change', stage: 3, tile: 1, kind: 'retrieval', name: 'retrieval returns-policy', ms: 60,
      input: ['filter added: status = current'], output: ['policy v12 only; v9 no longer returned'], needs: ['failures', 'cause', 'tests'], gives: ['change'],
      without: {
        failures: worse(['prompt: “be more careful”'], ['the same passages as before'], 'A change made with no cause in mind.'),
        cause: worse(['prompt, model and search changed together'], ['something changed'], 'Three changes at once cannot be told apart.'),
        tests: worse(['filter added: status = current'], ['policy v12 only'], 'The fix may be right. Nothing can show it.'),
      },
    },
    {
      id: 'compare', stage: 4, tile: 0, kind: 'guard', name: 'run_eval returns_222', ms: 3000,
      input: ['222 cases, before and after'], output: ['old cases: 178 to 180 of 200', 'new cases: 0 to 21 of 22', IMPROVED], needs: ['failures', 'cause', 'tests', 'change'],
      without: {
        failures: worse(['old cases only'], ['89% to 89%'], 'The old set never held this fault, so it sees no difference.'),
        cause: worse(['a mixed set'], ['some cases better, some worse'], 'Nobody can say which change did what.'),
        tests: worse(['200 old cases'], ['89% to 90%'], 'The 22 failures are not in the set, so the fix is invisible and can be undone unnoticed.'),
        change: worse(['222 cases, nothing changed'], ['80% to 80%'], 'The failing cases still fail.'),
      },
    },
  ],
  lost: [
    'Nobody reads the runs. A line is added to the prompt, and the same 22 questions are answered wrongly next week.',
    'The 40 failures are fixed one at a time in the order they arrived. The common cause survives.',
    'The fix is made with no new test. A later change brings the old policy back and nothing notices.',
    'The cause is known and the tests fail. Nothing is changed, and they keep failing.',
    'The change is released unmeasured. The new filter also hides the policy for gift cards, and nobody learns of it for a month.',
  ],
}

SCRIPTS['agentic/cost'] = cost
SCRIPTS['agentic/latency'] = latency
SCRIPTS['agentic/model-cascade'] = cascade
SCRIPTS['agentic/evaluation'] = evaluation
SCRIPTS['agentic/improvement-loop'] = improvement

