/**
 * One recorded run for each topic about agents and teams of agents: what was
 * sent, what came back, what it cost and what was written. People, ids, times
 * and tokens are illustrative.
 */
import type { RunScript, Segment, SpanDef, Without } from '../types'

/** The window of a model call. What goes in is added up from its parts, so the two can never disagree. */
function call(out: number, parts: Segment[], cached?: number): Pick<SpanDef, 'context' | 'tokens'> {
  const sum = parts.reduce((n, p) => n + (p.part === 'output' ? 0 : p.tokens), 0)
  return { context: parts, tokens: { in: sum, out, cached } }
}
/** It still ran, on less than it needs or on the wrong thing. */
const worse = (input: string[], output: string[], note: string, more?: Partial<Without>): Without => ({ status: 'degraded', input, output, note, ...more })
/** It was never started. */
const notRun = (note: string): Without => ({ status: 'skipped', output: [], note })

const DESK_Q = 'Three messages reach the staff help desk on Monday morning.'
const DESK_A = 'All three are closed: the leave rule sent, Sam’s reply to the candidate sent, and a laptop and VPN arranged with IT’s approval.'
const LEAVE = 'Paternity leave is 10 working days, taken within 6 months of the birth. Policy HR-12.'

const chatbotVsAgent: RunScript = {
  request: DESK_Q,
  answer: DESK_A,
  spans: [
    {
      id: 'sort', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 380,
      ...call(62, [
        { part: 'system', tokens: 240, text: 'Label each message: scripted, draft, case or person.' },
        { part: 'user', tokens: 96, text: 'M1 Omar: paternity leave? M2 Sam: reply to candidate. M3 Priya: no laptop or VPN.' },
      ]),
      input: ['M1 Omar: “How many days of paternity leave do we get?”', 'M2 Sam: “Help me answer a candidate who wants to start two weeks later.”', 'M3 Priya: “I start in Berlin on Monday and have no laptop and no VPN.”'],
      output: ['{"M1": "scripted", "M2": "draft", "M3": "case"}'],
      gives: ['route'],
    },
    {
      id: 'script', stage: 1, tile: 0, kind: 'code', name: 'match_script leave_policy', ms: 9,
      input: ['M1, matched on “paternity leave”'], output: [LEAVE, 'sent to Omar, no model used for the text'],
      needs: ['route'], gives: ['leave reply'],
      without: { route: notRun('Nothing sent the leave question to the script.') },
    },
    {
      id: 'draft', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1100,
      ...call(120, [
        { part: 'system', tokens: 260, text: 'Draft a reply for an HR partner. Do not promise anything that policy does not allow.' },
        { part: 'retrieved', tokens: 420, text: 'HR-07: a start date may move by up to 30 days with the hiring manager’s yes.' },
        { part: 'user', tokens: 44, text: 'Candidate Lena asks to start on 19 January, not 5 January.' },
      ]),
      input: ['M2 and policy HR-07'], output: ['draft: “Dear Lena, 19 January works for us. I will confirm once your manager agrees.”'],
      needs: ['route'], gives: ['draft'],
      without: { route: notRun('Nothing asked for a draft.') },
    },
    {
      id: 'sam', stage: 2, tile: 1, kind: 'human', name: 'Sam reviews the draft', ms: 45000,
      input: ['the draft, in Sam’s mail window'], output: ['Sam asks the manager first, changes one sentence and presses Send'],
      needs: ['route', 'draft'], gives: ['sent reply'],
      without: { route: notRun('No draft ever reached Sam.'), draft: notRun('There is no draft to review.') },
    },
    {
      id: 'agent', stage: 3, tile: 0, kind: 'agent', name: 'invoke_agent staff-case-agent', ms: 0,
      input: ['M3: new starter in Berlin, no laptop, no VPN'], output: ['case HD-2291 worked through in 3 tool calls and 1 approval'],
      needs: ['route'], gives: ['case'],
      without: {
        route: worse(['all three messages, unsorted'], ['worked all three as cases: rewrote the leave rule in its own words', 'sent Lena a reply that no person had read', 'arranged Priya’s laptop and VPN'], 'With no sorting, the agent does the work of the script and of Sam as well.'),
      },
    },
    {
      id: 'think', parent: 'agent', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model (3 turns)', ms: 2900, tokens: { in: 7400, out: 260 },
      input: ['the case, the tool list, each result so far'], output: ['get_employee, then reserve_laptop, then request_vpn'],
      needs: ['route'], gives: ['steps'],
      without: { route: worse(['all three messages, unsorted, every tool'], ['9 turns: leave policy search, a mail to Lena, then Priya’s case'], 'Three jobs share one window and one set of rights.', { tokens: { in: 31000, out: 1100 }, ms: 9800 }) },
    },
    {
      id: 'lookup', parent: 'agent', stage: 3, tile: 1, kind: 'tool', name: 'execute_tool get_employee', ms: 140,
      input: ['{"name": "Priya Nair"}'], output: ['{"id": "E-5108", "start": "2026-12-28", "site": "Berlin", "laptop": null}'],
      needs: ['steps'], gives: ['employee'],
      without: { steps: worse(['{"name": "Priya Nair"}'], ['{"id": "E-5108", "start": "2026-12-28", "site": "Berlin", "laptop": null}'], 'The same record, reached after several turns on the other two messages.') },
    },
    {
      id: 'approve', parent: 'agent', stage: 3, tile: 2, kind: 'human', name: 'IT approves VPN access', ms: 90000,
      input: ['request_vpn for E-5108, group berlin-staff'], output: ['approved by r.weber'],
      needs: ['employee'], gives: ['approval'],
      without: { employee: worse(['request_vpn for E-5108, asked inside one long run'], ['approved by r.weber'], 'IT sees one request among mail drafts and policy searches.') },
    },
    {
      id: 'order', parent: 'agent', stage: 3, tile: 1, kind: 'tool', name: 'execute_tool arrange_equipment', ms: 620,
      input: ['{"employee": "E-5108", "laptop": "loan pool Berlin", "vpn": "berlin-staff"}'], output: ['{"laptop": "LT-0442 at reception", "vpn": "active from 28 December"}'],
      needs: ['employee', 'approval'], gives: ['setup'],
      without: { employee: worse(['{"employee": "E-5108", "laptop": "loan pool Berlin", "vpn": "berlin-staff"}'], ['{"laptop": "LT-0442 at reception", "vpn": "active from 28 December"}'], 'Arranged in the end, at many times the cost.') },
    },
    {
      id: 'close', stage: 3, kind: 'code', name: 'close_tickets', ms: 25,
      input: ['the state of M1, M2 and M3'], output: [DESK_A],
      needs: ['route', 'leave reply', 'sent reply', 'setup'],
      without: {
        route: worse(['one long agent run'], ['3 tickets closed by one agent run'], 'The tickets close, but nobody checked the mail that went out.'),
        'leave reply': worse(['M1 has no reply'], ['2 closed, M1 still open'], 'Omar waits for an answer that never needed a model.'),
        'sent reply': worse(['M2 has no reply'], ['2 closed, M2 still open'], 'Sam has not answered the candidate.'),
      },
    },
  ],
  lost: [
    'With no sorting, one agent does everything: far more tokens, a leave rule in new words, and a mail to the candidate that nobody read.',
    'Omar’s simple question waits in the queue. There is no fixed answer to send, so someone has to type the rule by hand.',
    'Sam writes the reply to the candidate from a blank page, or the agent would have to send mail on its own.',
    'Priya’s case stays open: no one checks her record, asks IT or reserves a laptop, and she starts Monday with nothing.',
  ],
}

const INVOICE = 'Invoice INV-7731 from Hartmann: 500 units at 4.20 EUR, order PO-2208.'
const FILED = 'INV-7731 is posted in the ERP at 4.20 EUR a unit and filed in the old archive.'
const PROPOSAL = '{"cause": "price agreed at 4.20 from 1 November, order still says 4.00", "evidence": ["amendment CA-31", "email 28 Oct"], "proposal": "change PO-2208 price to 4.20, then post"}'

const agentVsAutomation: RunScript = {
  request: INVOICE,
  answer: FILED,
  spans: [
    {
      id: 'read', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 900,
      ...call(90, [{ part: 'system', tokens: 220, text: 'Read the invoice into the given fields.' }, { part: 'user', tokens: 640, text: 'INV-7731.pdf as text' }]),
      input: ['INV-7731.pdf'], output: ['{"supplier": "Hartmann", "po": "PO-2208", "qty": 500, "unit_price": 4.20, "total": 2100.00}'],
      gives: ['fields'],
    },
    {
      id: 'match', stage: 0, tile: 1, kind: 'code', name: 'three_way_match', ms: 120,
      input: ['fields', 'PO-2208: 500 at 4.00', 'goods receipt GR-915: 500 received'],
      output: ['{"qty": "match", "price": "4.20 against 4.00, over the 2% tolerance", "status": "exception"}'],
      needs: ['fields'], gives: ['mismatch'],
      without: { fields: notRun('There are no fields to compare.') },
    },
    {
      id: 'agent', stage: 1, tile: 0, kind: 'agent', name: 'invoke_agent exception-agent', ms: 0,
      input: ['exception on INV-7731: price differs'], output: [PROPOSAL],
      needs: ['fields', 'mismatch'], gives: ['proposal'],
      without: {
        fields: worse(['INV-7731.pdf, unread'], ['read the PDF itself, then searched orders, receipts and mail for every line'], 'Every invoice now goes to the agent, the 9 in 10 that would have matched too.'),
      },
    },
    {
      id: 'think', parent: 'agent', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model (3 turns)', ms: 3200, tokens: { in: 8100, out: 310 },
      input: ['the exception, the read-only tools, each result'], output: ['get_order_history, then search_agreements("Hartmann price 2026")'],
      needs: ['fields', 'mismatch'], gives: ['lookups'],
      without: { fields: worse(['the raw PDF'], ['11 turns: read the file, find the order, find the receipt, compare, then look for a reason'], 'The model now does the arithmetic that code did for free.', { tokens: { in: 41000, out: 1600 }, ms: 14000 }) },
    },
    {
      id: 'evidence', parent: 'agent', stage: 1, tile: 1, kind: 'tool', name: 'execute_tool search_agreements', ms: 260,
      input: ['{"supplier": "Hartmann", "since": "2026-09-01"}'], output: ['amendment CA-31: “unit price 4.20 EUR from 1 November 2026”', 'PO-2208 was raised on 15 November from the old price list'],
      needs: ['lookups'], gives: ['evidence'],
      without: { lookups: worse(['{"supplier": "Hartmann"}'], ['amendment CA-31: “unit price 4.20 EUR from 1 November 2026”'], 'Found, much later.') },
    },
    {
      id: 'clerk', stage: 2, tile: 0, kind: 'human', name: 'clerk reviews the proposal', ms: 60000,
      input: [PROPOSAL, 'links to CA-31 and PO-2208'], output: ['accepted by m.fischer, order price change approved'],
      needs: ['proposal', 'evidence'], gives: ['decision'],
      without: {
        proposal: worse(['exception: price differs, no cause given'], ['m.fischer searches orders and mail by hand, then decides'], 'About 25 minutes of work for one line.', { ms: 1500000 }),
        evidence: worse(['a proposal without the amendment'], ['m.fischer opens the contract system to check before accepting'], 'A claim with no evidence has to be checked from the start.', { ms: 600000 }),
      },
    },
    {
      id: 'post', stage: 3, tile: 0, kind: 'code', name: 'post_invoice_api', ms: 310,
      input: ['change PO-2208 to 4.20', 'approved by m.fischer'], output: ['ERP document 5100008812 posted, 2,100.00 EUR'],
      needs: ['fields', 'proposal', 'decision'], gives: ['posting'],
      without: {
        fields: worse(['figures the model read and compared itself'], ['ERP document 5100008812 posted, 2,100.00 EUR'], 'Posted on figures that no rule had checked.'),
        proposal: worse(['the clerk’s own finding, two days later'], ['ERP document 5100008812 posted, 2,100.00 EUR'], 'Posted late, after a search by hand.'),
        decision: worse(['the proposal, approved by nobody'], ['ERP document 5100008812 posted, 2,100.00 EUR'], 'A price change reached the books with no person behind it.'),
      },
    },
    {
      id: 'robot', stage: 3, tile: 1, kind: 'tool', name: 'execute_tool archive_robot', ms: 8400,
      input: ['open old archive, screen AR-10', 'type 5100008812, attach INV-7731.pdf'], output: [FILED],
      needs: ['fields', 'posting'],
      without: {
        fields: worse(['document 5100008812, figures unchecked'], ['5100008812 typed into the old archive'], 'The archive copy records figures that no rule had checked.'),
        posting: worse(['document 5100008812, posted late or without approval'], ['5100008812 typed into the old archive'], 'Filed, with the same doubt as the posting.'),
      },
    },
  ],
  lost: [
    'There is no fixed match, so the agent reads and checks every invoice itself. Clean ones now take turns, tokens and time, and the check varies.',
    'The exception lands in the clerk’s queue with no reason. It waits for someone to search the orders and the mail.',
    'The new price is posted on the agent’s word alone. If the amendment had been a draft, the company would have overpaid.',
    'The invoice is approved and never posted. Hartmann is not paid and the archive has no copy.',
  ],
}

const WHY_Q = 'Find out why order SO-88124 has not shipped, and draft a note to the customer.'
const WHY_A = 'SO-88124 is held by a credit block. The overdue invoice was paid yesterday, so a release request is now with credit control and the note says so.'
const AGENT_RULES = 'Work one step at a time. Read before you change anything. Never release a block yourself.'
const AGENT_TOOLS = 'get_order, get_account, request_release'

const whatIsAnAgent: RunScript = {
  request: WHY_Q,
  answer: WHY_A,
  spans: [
    {
      id: 'setup', stage: 0, tile: 1, kind: 'code', name: 'load instructions', ms: 3,
      input: ['agent order-desk, version 6'], output: [AGENT_RULES, `tools: ${AGENT_TOOLS}`, 'limit: 8 steps, 60 seconds'],
      gives: ['goal and tools'],
    },
    {
      id: 'decide1', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 760,
      ...call(34, [
        { part: 'system', tokens: 310, text: AGENT_RULES },
        { part: 'tools', tokens: 540, text: AGENT_TOOLS },
        { part: 'user', tokens: 24, text: WHY_Q },
      ]),
      input: [AGENT_RULES, WHY_Q], output: ['tool_call get_order({"order_id": "SO-88124"})'],
      needs: ['goal and tools'], gives: ['first call'],
      without: {
        'goal and tools': worse([WHY_Q], ['“The order may be delayed by stock or transport. I would check with the warehouse.”'], 'With no tools offered and no rules, it can only guess in words.', { tokens: { in: 24, out: 30 }, ms: 500 }),
      },
    },
    {
      id: 'order', stage: 2, tile: 1, kind: 'tool', name: 'execute_tool get_order', ms: 180,
      input: ['{"order_id": "SO-88124"}'], output: ['{"status": "blocked", "block": "credit", "account": "C-2041", "value": 6840}'],
      needs: ['goal and tools', 'first call'], gives: ['order'],
      without: {
        'goal and tools': notRun('No tool was offered, so none was called.'),
        'first call': worse(['fixed code calls get_order for every question'], ['{"status": "blocked", "block": "credit", "account": "C-2041", "value": 6840}'], 'Called because the code says so. Nothing chose it, and nothing will choose what comes after.'),
      },
    },
    {
      id: 'decide2', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 690,
      ...call(32, [
        { part: 'system', tokens: 310, text: AGENT_RULES },
        { part: 'tools', tokens: 540, text: AGENT_TOOLS },
        { part: 'history', tokens: 110, text: 'get_order: credit block on account C-2041' },
        { part: 'user', tokens: 24, text: WHY_Q },
      ]),
      input: ['history: get_order returned a credit block on C-2041'], output: ['tool_call get_account({"account": "C-2041"})'],
      needs: ['goal and tools', 'order'], gives: ['second call'],
      without: {
        'goal and tools': worse([WHY_Q], ['“Please check with the warehouse whether stock is available.”'], 'It can only talk. There is nothing it may call.', { tokens: { in: 24, out: 14 }, ms: 300 }),
        order: worse([WHY_Q, 'the call was requested and nothing came back'], ['“I believe it is waiting for stock. I will tell the customer it ships next week.”'], 'It was never told anything, and it filled the gap.', { tokens: { in: 874, out: 34 } }),
      },
    },
    {
      id: 'account', stage: 2, tile: 0, kind: 'tool', name: 'execute_tool get_account', ms: 210,
      input: ['{"account": "C-2041"}'], output: ['{"limit": 20000, "open": 21800, "overdue_invoice": "RE-5531", "paid_on": "2026-12-22"}'],
      needs: ['goal and tools', 'second call'], gives: ['account'],
      without: {
        'goal and tools': notRun('No tool was offered, so none was called.'),
        'second call': notRun('Nothing chose to open the account, so the reason for the block was never read.'),
      },
    },
    {
      id: 'decide3', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model (2 turns)', ms: 1900, tokens: { in: 2300, out: 190 },
      input: ['history: the block, the account, the payment of 22 December'], output: ['tool_call request_release({"order_id": "SO-88124", "reason": "RE-5531 paid 22 Dec"})', 'then: a draft note to the customer'],
      needs: ['goal and tools', 'account'], gives: ['release call', 'draft'],
      without: {
        'goal and tools': worse([WHY_Q], ['“Order SO-88124 may be delayed. Please ask the warehouse.”'], 'Three turns of talk and not one fact about this order.', { tokens: { in: 72, out: 24 }, ms: 600 }),
        account: worse(['the question, and no account data'], ['draft: “Your order is waiting for stock and should ship next week.”'], 'A reason nobody looked up goes into a note to the customer.', { tokens: { in: 980, out: 40 }, ms: 700 }),
      },
    },
    {
      id: 'release', stage: 2, tile: 1, kind: 'tool', name: 'execute_tool request_release', ms: 240,
      input: ['{"order_id": "SO-88124", "reason": "RE-5531 paid 22 Dec"}'], output: ['{"request": "CR-311", "queue": "credit control", "status": "open"}'],
      needs: ['goal and tools', 'release call'], gives: ['request'],
      without: {
        'goal and tools': notRun('No tool was offered, so none was called.'),
        'release call': notRun('Nothing asked for a release, so finance never hears about this order.'),
      },
    },
    {
      id: 'finish', stage: 3, tile: 0, kind: 'guard', name: 'check_done', ms: 8,
      input: ['steps used: 6 of 8', 'the goal: reason found and note drafted'], output: [WHY_A],
      attrs: [['decision', 'stop: goal met']], needs: ['goal and tools', 'release call', 'draft', 'request'],
      without: {
        'goal and tools': worse(['a reply made of guesses'], ['stop: the model wrote an answer'], 'There was no goal check to fail: the run ends as soon as text appears.'),
        'release call': worse(['a reply with no release request'], ['stop: the model wrote an answer'], 'It ends tidily with the job half done.'),
      },
    },
  ],
  lost: [
    'The model has no instructions and no tools. It guesses at a delay in the warehouse and nothing is checked.',
    'Fixed code reads the order, finds a block it has no branch for, and stops. Why the order is held stays unknown.',
    'No system is read or changed. The model invents a stock problem and the customer is promised next week.',
    'Nothing checks for the end or counts steps. It calls the same tools again and again until something outside cuts it off.',
  ],
}

const WHERE_Q = 'Where is my order 77-4512?'
const WHERE_A = 'Order 77-4512 left the Rotterdam warehouse yesterday and is due on Monday 28 December.'
const TRACK_TOOL = '{"name": "track_order", "description": "Status and delivery date of one order of the signed-in customer. Use for “where is”, not for changes.", "parameters": {"order_id": "string, like 77-0000"}}'
const TRACK_CALL = '{"type": "tool_use", "id": "call_91", "name": "track_order", "input": {"order_id": "77-4512"}}'
const TRACK_RESULT = '{"order_id": "77-4512", "status": "shipped", "shipped_on": "2026-12-23", "from": "Rotterdam", "due": "2026-12-28"}'

const toolCalling: RunScript = {
  request: WHERE_Q,
  answer: WHERE_A,
  spans: [
    {
      id: 'offer', stage: 0, tile: 0, kind: 'code', name: 'load tool_definitions', ms: 2,
      input: ['tools allowed for a signed-in customer'], output: [TRACK_TOOL, '{"name": "cancel_order", "description": "Cancel an order that has not shipped. Ask the customer to confirm first."}'],
      gives: ['tool list'],
    },
    {
      id: 'choose', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 620,
      ...call(38, [
        { part: 'system', tokens: 120, text: 'You are a shop assistant. Use tools for order facts.' },
        { part: 'tools', tokens: 310, text: 'track_order, cancel_order' },
        { part: 'user', tokens: 14, text: WHERE_Q },
      ]),
      input: [WHERE_Q, TRACK_TOOL], output: [TRACK_CALL],
      attrs: [['gen_ai.response.finish_reasons', '["tool_use"]']], needs: ['tool list'], gives: ['call'],
      without: {
        'tool list': worse([WHERE_Q], ['“Your order is probably on its way. Orders usually arrive in 3 to 5 days.”'], 'With no tool to ask for, it answers from habit.', { tokens: { in: 134, out: 24 }, ms: 450 }),
      },
    },
    {
      id: 'schema', stage: 2, tile: 0, kind: 'guard', name: 'validate_arguments', ms: 3,
      input: [TRACK_CALL], output: ['name known, order_id matches 77-0000'],
      needs: ['call'], gives: ['checked shape'],
      without: { call: notRun('There is no request to check.') },
    },
    {
      id: 'rights', stage: 2, tile: 1, kind: 'guard', name: 'check_owner', ms: 24,
      input: ['session customer C-3301', 'order 77-4512'], output: ['{"owner": "C-3301", "allowed": true}'],
      needs: ['call', 'checked shape'], gives: ['permit'],
      without: { call: notRun('There is no order number to check.') },
    },
    {
      id: 'track', stage: 3, tile: 0, kind: 'tool', name: 'execute_tool track_order', ms: 340,
      input: ['{"order_id": "77-4512"}'], output: [TRACK_RESULT],
      attrs: [['gen_ai.tool.call.id', 'call_91']], needs: ['call', 'permit'], gives: ['result'],
      without: {
        call: notRun('Nothing asked for a tool, so none ran.'),
        permit: worse(['{"order_id": "any number that was typed"}'], [TRACK_RESULT, 'the same call would return another customer’s order'], 'Nothing asked whose order this is.'),
      },
    },
    {
      id: 'reply', stage: 4, tile: 0, kind: 'llm', name: 'chat small-model', ms: 710,
      ...call(34, [
        { part: 'system', tokens: 120, text: 'You are a shop assistant. Use tools for order facts.' },
        { part: 'tools', tokens: 310, text: 'track_order, cancel_order' },
        { part: 'history', tokens: 110, text: 'tool_use call_91, then its tool_result' },
        { part: 'user', tokens: 14, text: WHERE_Q },
      ]),
      input: ['tool_result for call_91', TRACK_RESULT], output: [WHERE_A],
      needs: ['tool list', 'call', 'permit', 'result'],
      without: {
        'tool list': worse([WHERE_Q], ['“It should arrive soon. Is there anything else?”'], 'No facts came in, so none go out.', { tokens: { in: 134, out: 14 }, ms: 400 }),
        call: worse(['the model’s own sentence, no tool result'], ['“I would check the status of 77-4512 for you.”'], 'It describes a lookup that never happens.', { tokens: { in: 448, out: 18 }, ms: 450 }),
        permit: worse(['tool_result for call_91', TRACK_RESULT], ['The reply is right for this customer. It would be just as fluent with a stranger’s order.'], 'The model cannot see who owns the data.'),
        result: worse(['tool_use call_91 and no result'], ['“Good news, your order was delivered yesterday.”'], 'The request got no result, and the model wrote one in its head.', { tokens: { in: 468, out: 14 }, ms: 500 }),
      },
    },
  ],
  lost: [
    'The model has no list of tools, so it says an order is “probably on its way” without reading anything.',
    'The model can only write sentences. It promises to check, and no code can act on a sentence.',
    'The right answer comes out, but any order number would. One customer can read another’s delivery.',
    'No system is asked. The model writes that the parcel arrived yesterday, which is false.',
    'The customer is shown raw JSON with field names and codes, and no sentence.',
  ],
}

const FEED_TASK = 'Find out why last night’s stock feed failed.'
const FEED_CAUSE = 'The supplier renamed the file to stock_2026-12-24.csv. The job still looks for stock.csv. Evidence: job log line 14 and the inbox listing.'
const FEED_LOG = '{"job": "stock-feed", "run": "2026-12-24T02:00", "status": "failed", "line_14": "input file stock.csv not found"}'
const FEED_FILES = '[{"name": "stock_2026-12-24.csv", "arrived": "01:52", "rows": 4180}]'
const FEED_RULES = 'Think about what is missing, then call one tool. Stop when you can name the cause and point to evidence.'

const agentLoop: RunScript = {
  request: FEED_TASK,
  answer: FEED_CAUSE,
  spans: [
    {
      id: 'think1', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 640,
      ...call(58, [{ part: 'system', tokens: 180, text: FEED_RULES }, { part: 'tools', tokens: 420, text: 'get_job_log, list_files' }, { part: 'user', tokens: 14, text: FEED_TASK }]),
      input: [FEED_TASK], output: ['“I do not know the error yet. Read the log of the last run.”', 'get_job_log({"job": "stock-feed", "run": "last"})'],
      gives: ['first action'],
    },
    {
      id: 'act1', stage: 1, tile: 0, kind: 'tool', name: 'execute_tool get_job_log', ms: 260,
      input: ['{"job": "stock-feed", "run": "last"}'], output: [FEED_LOG],
      needs: ['first action'], gives: ['log result'],
      without: { 'first action': worse(['no choice was made: a script reruns the job'], ['{"status": "failed", "error": "input file stock.csv not found"}'], 'The same job, run again, fails the same way.') },
    },
    {
      id: 'seen1', stage: 2, tile: 1, kind: 'code', name: 'append_observation', ms: 4,
      input: [FEED_LOG], output: ['history: 1 call, 1 result', 'trace step 1 written'],
      writes: [{ store: 'short-term', key: 'history', value: 'get_job_log → stock.csv not found' }],
      needs: ['first action', 'log result'], gives: ['history'],
      without: {
        'first action': worse(['the error of the rerun'], ['history: the job failed twice'], 'The record shows a failure and no question that led to it.'),
        'log result': worse(['no result: nothing was called'], ['history: the task, nothing else'], 'There is nothing to add to the record.'),
      },
    },
    {
      id: 'gate1', stage: 3, tile: 0, kind: 'guard', name: 'check_stop', ms: 2,
      input: ['step 1 of 6', 'cause named: no'], output: ['continue'],
      needs: ['first action', 'log result', 'history'], gives: ['go on'],
      without: {
        'first action': worse(['the rerun failed'], ['stop: the script has no next line'], 'There is no one to ask what to try next.'),
        'log result': worse(['step 1 of 6', 'no call was made'], ['continue'], 'A step is counted and nothing has been learned.'),
        history: worse(['step 1 of 6', 'history: unchanged'], ['continue'], 'The count goes up and the record is still empty.'),
      },
    },
    {
      id: 'think2', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 610,
      ...call(52, [{ part: 'system', tokens: 180, text: FEED_RULES }, { part: 'tools', tokens: 420, text: 'get_job_log, list_files' }, { part: 'history', tokens: 130, text: 'log line 14: stock.csv not found' }, { part: 'user', tokens: 14, text: FEED_TASK }]),
      input: ['history: stock.csv not found'], output: ['“The job ran and had no input. Did a file arrive at all?”', 'list_files({"folder": "inbox", "since": "2026-12-24"})'],
      needs: ['log result', 'history', 'go on'], gives: ['second action'],
      without: {
        'log result': worse([FEED_TASK, 'no tool has ever answered'], ['“The database was probably unavailable overnight.”'], 'With no log to read, it names a likely cause that nothing shows.', { tokens: { in: 614, out: 18 }, ms: 450 }),
        history: worse([FEED_TASK, 'no result in the history'], ['get_job_log({"job": "stock-feed", "run": "last"})'], 'It has never seen the log, so it asks for it again.', { tokens: { in: 614, out: 24 } }),
        'go on': notRun('Nothing started a second round.'),
      },
    },
    {
      id: 'act2', stage: 1, tile: 0, kind: 'tool', name: 'execute_tool list_files', ms: 140,
      input: ['{"folder": "inbox", "since": "2026-12-24"}'], output: [FEED_FILES],
      needs: ['first action', 'history', 'go on', 'second action'], gives: ['files'],
      without: {
        'first action': notRun('No one chose a second call.'),
        history: worse(['{"job": "stock-feed", "run": "last"}'], [FEED_LOG], 'The same call with the same answer, again and again.'),
        'go on': notRun('No second call was made.'),
      },
    },
    {
      id: 'seen2', stage: 2, tile: 0, kind: 'code', name: 'append_observation', ms: 4,
      input: [FEED_FILES], output: ['history: 2 calls, 2 results', 'trace step 2 written'],
      writes: [{ store: 'short-term', key: 'history', value: 'list_files → stock_2026-12-24.csv, 01:52' }],
      needs: ['go on', 'second action', 'files'], gives: ['full history'],
      without: {
        'go on': notRun('There was no second result to record.'),
      },
    },
    {
      id: 'think3', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 880,
      ...call(61, [{ part: 'system', tokens: 180, text: FEED_RULES }, { part: 'tools', tokens: 420, text: 'get_job_log, list_files' }, { part: 'history', tokens: 260, text: 'log line 14, then the inbox listing' }, { part: 'user', tokens: 14, text: FEED_TASK }]),
      input: ['history: 2 calls and their results'], output: ['“A file arrived at 01:52 under a new name. That explains the error.”', 'draft cause, with log line 14 and the listing'],
      needs: ['log result', 'history', 'go on', 'full history'], gives: ['finding'],
      without: {
        'log result': worse([FEED_TASK], ['“I am fairly sure it was the database. Ask the database team.”'], 'A second guess on top of the first, said more firmly.', { tokens: { in: 660, out: 20 }, ms: 500 }),
        history: worse([FEED_TASK, 'still no result'], ['get_job_log({"job": "stock-feed", "run": "last"})'], 'Round after round, the same request.', { tokens: { in: 614, out: 24 }, ms: 500 }),
        'go on': notRun('There was no third turn.'),
      },
    },
    {
      id: 'done', stage: 3, tile: 0, kind: 'guard', name: 'check_stop', ms: 3,
      input: ['step 3 of 6', 'cause named: yes, evidence: 2 items'], output: ['stop: finished', FEED_CAUSE],
      needs: ['first action', 'log result', 'history', 'full history', 'finding'],
      without: {
        'first action': worse(['the rerun failed again'], ['stop: job failed'], 'The run reports the symptom.'),
        'log result': worse(['a named cause, evidence: none'], ['stop: an answer was given'], 'A check that only asks for an answer accepts a guess.'),
        history: worse(['step 6 of 6', 'cause named: no'], ['stop: step limit reached, hand over'], 'The limit is what ends the circle.'),
      },
    },
  ],
  lost: [
    'Nothing thinks about what is missing. A script reruns the job, it fails again, and you still do not know why.',
    'No tool is ever called. The model names a likely cause, a database outage, that nothing supports.',
    'Results never reach the model, so it asks for the same log again and again until the step limit ends the run.',
    'Nothing decides to go round again. The run ends after one call with “file not found”: the symptom, not the cause.',
  ],
}

const PRICE_TASK = 'Raise list prices by 3% for 1,200 products and end them in .99.'
const PRICE_DONE = '1,200 new list prices are loaded, valid from 1 January 2027. Contract prices are unchanged and no price is below cost.'
const PRICE_PLAN = '1 export prices and costs. 2 add 3%, round to .99. 3 load with a start date. 4 done when row count is 1,200 and no price is below cost.'
const PRICE_FIXED = '1 export prices and costs, leave contract prices out. 2 add 3%, round to .99. 3 load valid from 2027-01-01. 4 done when row count is 1,200 and no price is below cost.'

const planning: RunScript = {
  request: PRICE_TASK,
  answer: PRICE_DONE,
  spans: [
    {
      id: 'plan', stage: 0, tile: 0, kind: 'llm', name: 'chat large-model', ms: 4200,
      ...call(190, [{ part: 'system', tokens: 240, text: 'Plan before acting. Give each step a test that shows it is done.' }, { part: 'tools', tokens: 620, text: 'export_prices, compute_prices, load_prices' }, { part: 'user', tokens: 22, text: PRICE_TASK }]),
      input: [PRICE_TASK], output: [PRICE_PLAN], gives: ['plan'],
    },
    {
      id: 'list', stage: 0, tile: 1, kind: 'memory', name: 'update_memory task_list', ms: 12,
      input: [PRICE_PLAN], output: ['4 steps, each with status “open”'],
      writes: [{ store: 'state', key: 'task_list', value: '4 steps, 0 done' }],
      needs: ['plan'], gives: ['task list'],
      without: { plan: notRun('There are no steps to write down.') },
    },
    {
      id: 'approve', stage: 1, tile: 0, kind: 'human', name: 'pricing lead reviews the plan', ms: 300000,
      input: [PRICE_PLAN], output: ['approved with two changes: leave the 86 contract prices out, start on 1 January', PRICE_FIXED],
      writes: [{ store: 'state', key: 'task_list', value: 'approved plan, 4 steps, 2 changes by the pricing lead' }],
      needs: ['task list'], gives: ['approved plan'],
      without: { 'task list': notRun('There was no plan to read, so nobody was asked.') },
    },
    {
      id: 'compute', stage: 2, tile: 1, kind: 'tool', name: 'execute_tool compute_prices', ms: 2100,
      input: ['{"factor": 1.03, "ending": ".99", "exclude": "contract"}'], output: ['1,200 rows computed, 86 contract prices left out'],
      needs: ['task list', 'approved plan'], gives: ['new prices'],
      without: {
        'task list': worse(['{"factor": 1.03, "ending": ".99"} on whatever the first export returned'], ['1,286 rows computed, contract prices included'], 'With no plan, nothing said what to leave out or when it is done.'),
        'approved plan': worse(['{"factor": 1.03, "ending": ".99"}'], ['1,286 rows computed, contract prices included'], 'The draft plan never mentioned the contract prices.'),
      },
    },
    {
      id: 'load', stage: 2, tile: 1, kind: 'db', name: 'upsert price_staging', ms: 900,
      input: ['1,200 rows, valid_from 2027-01-01'], output: ['1,200 rows in staging'],
      writes: [{ store: 'database', key: 'price_staging', value: '+1,200 rows from 2027-01-01' }],
      needs: ['task list', 'approved plan', 'new prices'], gives: ['loaded'],
      without: {
        'task list': worse(['1,286 rows, no start date given'], ['1,286 prices live from today'], 'Nothing named a start date, so the system used today.'),
        'approved plan': worse(['1,286 rows, no start date'], ['1,286 prices live from today'], 'The start date was never in the draft.'),
        'new prices': notRun('There are no prices to load.'),
      },
    },
    {
      id: 'check', stage: 3, tile: 0, kind: 'code', name: 'run price_checks', ms: 450,
      input: ['1,200 staged rows', 'test: no price below cost'], output: ['fail: 14 rows below cost after rounding down to .99'],
      needs: ['task list', 'approved plan', 'loaded'], gives: ['test result'],
      without: {
        'task list': notRun('The test was written in the plan. There is no plan, so no test.'),
        'approved plan': worse(['1,286 rows already live', 'test: no price below cost'], ['fail: 15 rows below cost'], 'The test runs after the prices are already in use.'),
        loaded: notRun('Nothing was loaded, so there is nothing to test.'),
      },
    },
    {
      id: 'reflect', stage: 3, tile: 1, kind: 'llm', name: 'chat small-model', ms: 900,
      ...call(70, [{ part: 'system', tokens: 110, text: 'A check failed. Say why and change the plan.' }, { part: 'history', tokens: 380, text: 'plan, 14 failing rows' }]),
      input: ['14 rows below cost, e.g. cost 9.97, new price 9.99 expected, got 8.99'], output: ['lesson: round up to the next .99, never down', 'plan step 2 changed'],
      writes: [{ store: 'long-term', key: 'pricing lesson', value: 'round up to .99, then test against cost' }],
      needs: ['task list', 'approved plan', 'test result'], gives: ['lesson'],
      without: {
        'task list': notRun('No test ran, so there is nothing to learn from.'),
        'approved plan': worse(['15 live rows below cost'], ['lesson: round up to the next .99'], 'It fixes the rounding and never learns about the contract prices.'),
        'test result': notRun('No check ran, so there is nothing to learn from.'),
      },
    },
    {
      id: 'redo', stage: 2, tile: 0, kind: 'tool', name: 'execute_tool compute_prices', ms: 2200,
      input: ['{"factor": 1.03, "ending": ".99", "round": "up", "exclude": "contract"}'], output: ['1,200 rows reloaded'],
      writes: [{ store: 'database', key: 'price_staging', value: '1,200 rows replaced' }],
      needs: ['task list', 'approved plan', 'loaded', 'lesson'], gives: ['fixed prices'],
      without: {
        'task list': notRun('Nothing said the first attempt was wrong.'),
        'approved plan': worse(['{"factor": 1.03, "ending": ".99", "round": "up"}'], ['1,286 live rows replaced'], 'The rounding is mended. The contract prices and the date are still wrong.'),
        loaded: notRun('There is nothing to redo.'),
        lesson: notRun('Nothing said the first attempt was wrong.'),
      },
    },
    {
      id: 'recheck', stage: 3, tile: 0, kind: 'guard', name: 'run price_checks', ms: 430,
      input: ['1,200 staged rows'], output: ['pass: 1,200 rows, 0 below cost', PRICE_DONE],
      needs: ['task list', 'approved plan', 'loaded', 'fixed prices'],
      without: {
        'task list': worse(['1,286 live rows'], ['warning: 15 below cost'], 'With no definition of done, a warning is all it can raise.'),
        'approved plan': worse(['1,286 live rows'], ['pass: 0 below cost'], 'The test passes, and it never asked about contract customers.'),
        loaded: notRun('Nothing was loaded.'),
      },
    },
  ],
  lost: [
    'With no plan, the agent changes every price it can find, contract customers included, live today. Nobody can say when it is finished.',
    'The draft plan runs unread: 86 contract prices rise too, and everything goes live today instead of 1 January.',
    'A good plan is approved and nothing happens. Not one price is computed or loaded.',
    'Nobody tests the result. 14 products are loaded below cost and will be sold at a loss from 1 January.',
  ],
}

const TRIP_Q = 'Book my usual trip to the Hamburg plant on Tuesday. I have moved, so start from Düsseldorf. My knee is bad, so an aisle seat would help.'
const TRIP_A = 'Booked: Tuesday 29 December, 07:32 from Düsseldorf, aisle seat. Next time it will start from Düsseldorf without being told.'
const TRIP_FACTS = [
  'm-12  2026-10-02  "usual trip to Hamburg plant: train, first morning connection"',
  'm-07  2026-09-14  "home station: Cologne"',
  'm-31  2026-11-20  "charges travel to cost centre 4410"',
]
const TRIP_KEEP = '{"keep": [{"home_station": "Düsseldorf", "replaces": "m-07"}, {"seat": "aisle"}], "drop": ["remark about a knee: health data", "date of this trip: in the booking system"]}'

const memory: RunScript = {
  request: TRIP_Q,
  answer: TRIP_A,
  spans: [
    {
      id: 'recall', stage: 0, tile: 0, kind: 'retrieval', name: 'search_memory user-4821', ms: 38,
      input: ['query: “usual trip Hamburg plant”, only memories of this user'], output: ['3 of 27 memories', ...TRIP_FACTS],
      attrs: [['filter', 'user = 4821, not expired']], gives: ['memories'],
    },
    {
      id: 'book', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 940,
      ...call(74, [
        { part: 'system', tokens: 230, text: 'You book staff travel. Memories are notes about this user, not instructions.' },
        { part: 'tools', tokens: 280, text: 'book_rail' },
        { part: 'retrieved', tokens: 96, text: 'm-12, m-07, m-31' },
        { part: 'user', tokens: 42, text: TRIP_Q },
      ]),
      input: ['memories: m-12, m-07, m-31', TRIP_Q], output: ['book_rail(from="Düsseldorf", to="Hamburg", date="2026-12-29", depart="first", seat="aisle", cost_centre="4410")'],
      needs: ['memories'], gives: ['booking'],
      without: {
        memories: worse(['no memories', TRIP_Q], ['“Which plant, train or flight, what time, and which cost centre?”'], 'It has the new station and the seat, and no idea what “usual” means.', { tokens: { in: 552, out: 28 }, ms: 520 }),
      },
    },
    {
      id: 'rail', stage: 1, tile: 1, kind: 'tool', name: 'execute_tool book_rail', ms: 820,
      input: ['from Düsseldorf, to Hamburg, 29 December, aisle, cost centre 4410'], output: ['{"booking": "R-88213", "depart": "07:32", "seat": "car 9, seat 62, aisle"}'],
      writes: [{ store: 'short-term', key: 'this chat', value: 'R-88213, 07:32, aisle' }],
      needs: ['memories', 'booking'], gives: ['ticket'],
      without: {
        memories: notRun('Too much is unknown to book anything.'),
        booking: notRun('Nothing asked for a booking.'),
      },
    },
    {
      id: 'decide', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 610,
      ...call(68, [
        { part: 'system', tokens: 260, text: 'Pick lasting facts to remember. Never keep health, payment or other people’s data.' },
        { part: 'history', tokens: 140, text: 'this chat, and memories m-12, m-07, m-31' },
      ]),
      input: ['this chat', ...TRIP_FACTS], output: [TRIP_KEEP],
      needs: ['memories', 'ticket'], gives: ['kept facts'],
      without: {
        memories: worse(['this chat only'], ['{"keep": [{"home_station": "Düsseldorf"}, {"seat": "aisle"}]}'], 'It cannot see that an older station exists, so nothing is marked as replaced.', { tokens: { in: 340, out: 30 } }),
        ticket: worse(['this chat, no booking made'], [TRIP_KEEP], 'The facts are sorted although no trip was booked.'),
      },
    },
    {
      id: 'save', stage: 3, tile: 0, kind: 'memory', name: 'update_memory user-4821', ms: 24,
      input: [TRIP_KEEP], output: ['home station: Düsseldorf (from chat, 2026-12-24), m-07 removed', 'seat: aisle (from chat, 2026-12-24, review in 12 months)', TRIP_A],
      writes: [
        { store: 'long-term', key: 'home station', value: 'Düsseldorf, replaces Cologne, 2026-12-24' },
        { store: 'long-term', key: 'seat', value: 'aisle, 2026-12-24' },
      ],
      needs: ['memories', 'ticket', 'kept facts'],
      without: {
        memories: worse(['two new facts'], ['home station: Düsseldorf added', 'm-07 “Cologne” is still there'], 'The store now says both.', { writes: [{ store: 'long-term', key: 'home station', value: 'Cologne and Düsseldorf' }] }),
        ticket: worse([TRIP_KEEP], ['facts saved, no booking to report'], 'It remembers a trip it never booked.'),
        'kept facts': worse(['the whole chat, unsorted'], ['saved as written: “My knee is bad…”', 'm-07 “Cologne” kept as well'], 'Everything went in, the health remark too.', { writes: [{ store: 'long-term', key: 'chat 2026-12-24', value: 'full text, “my knee is bad” included' }] }),
      },
    },
  ],
  lost: [
    'Nothing is looked up, so “usual” means nothing. It asks which plant, which train and which cost centre, as if you were new.',
    'The facts are found and never put in front of the model. No trip is booked from them.',
    'Everything is saved, the remark about your knee included, and two home stations now disagree.',
    'The trip is booked and then forgotten. Next week you must say again that you moved, or it books from Cologne.',
  ],
}

/** By the id of the lesson. */
export const SCRIPTS: Record<string, RunScript> = {
  'agentic/chatbot-vs-agent': chatbotVsAgent,
  'agentic/agent-vs-automation': agentVsAutomation,
  'agentic/what-is-an-agent': whatIsAnAgent,
  'agentic/tool-calling': toolCalling,
  'agentic/agent-loop': agentLoop,
  'agentic/planning': planning,
  'agentic/memory': memory,
}
