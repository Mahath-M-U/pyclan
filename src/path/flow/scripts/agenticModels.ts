/**
 * One recorded run for each topic about models and knowledge: what was sent,
 * what came back, what it cost and what was written. Times, tokens, ids and
 * scores are illustrative. The token ids of the tokeniser run are the real
 * ones of o200k_base.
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

const FAULT_QUESTION = 'How do I clear a dry-run fault on a PC-200, firmware 3?'
const FAULT_ANSWER = 'Check the inlet for water, then hold Reset for 3 seconds. [PC-200 manual, page 41]'
const PASSAGES = [
  'c212  0.91  page 41  "E12 dry run: confirm water at the inlet, then hold RESET for 3 s."',
  'c213  0.84  page 42  "After a reset, watch pressure for 60 s before leaving the site."',
  'c211  0.77  page 40  "E12 means the pump ran without water for more than 20 s."',
]

const rag: RunScript = {
  request: FAULT_QUESTION,
  answer: FAULT_ANSWER,
  spans: [
    {
      id: 'chunk', stage: 0, tile: 0, offline: true, kind: 'code', name: 'chunk PC-200_service_manual.pdf', ms: 8400,
      input: ['PC-200_service_manual.pdf, 86 pages, firmware 3, group field-service'],
      output: ['212 passages of about 300 tokens', 'c212: page 41, "E12 dry run: confirm water at the inlet, then hold RESET for 3 s."'],
      attrs: [['chunking', 'by heading, 300 tokens, 30 overlap']], gives: ['chunks'],
    },
    {
      id: 'embed-docs', stage: 0, tile: 0, offline: true, kind: 'embedding', name: 'embeddings embed-small', ms: 6200, tokens: { in: 63600, out: 0 },
      input: ['212 passages'], output: ['212 vectors, 768 numbers each'], needs: ['chunks'], gives: ['vectors'],
    },
    {
      id: 'upsert', stage: 0, tile: 1, offline: true, kind: 'db', name: 'upsert manuals-index', ms: 900,
      input: ['212 vectors with text, page, firmware and group'], output: ['212 passages stored'], needs: ['vectors'], gives: ['index'],
      writes: [{ store: 'index', key: 'manuals-index', value: '+212 passages, groups=["field-service"], fw=3' }],
    },
    {
      id: 'access', stage: 1, tile: 0, kind: 'guard', name: 'resolve_access', ms: 12,
      input: ['sign-in token of anil@fieldco.example'],
      output: ['{"groups": ["field-service"], "customer_site": "Harbour Foods", "may_read_bulletins": false}'],
      attrs: [['decision', 'filter by group field-service']], gives: ['groups'],
    },
    {
      id: 'embed-q', stage: 1, kind: 'embedding', name: 'embeddings embed-small', ms: 34, tokens: { in: 18, out: 0 },
      input: [FAULT_QUESTION], output: ['1 vector, 768 numbers'], gives: ['question-vector'],
    },
    {
      id: 'search', stage: 2, tile: 0, kind: 'retrieval', name: 'retrieval manuals-index', ms: 46,
      input: ['{"vector": "[768 numbers]", "filter": "group = field-service AND fw = 3", "top_k": 20}'],
      output: ['20 candidates', 'c388  0.86  page 12  "Firmware 2: press MODE twice to clear a fault."', ...PASSAGES],
      needs: ['index', 'groups', 'question-vector'], gives: ['candidates'],
      without: {
        index: worse(['{"vector": "[768 numbers]", "filter": "group = field-service AND fw = 3", "top_k": 20}'], ['0 candidates. The index is empty.'], 'Nothing was ever indexed.', { ms: 8 }),
        groups: worse(
          ['{"query": "dry-run fault PC-200", "mode": "keyword", "filter": "none", "top_k": 20}'],
          ['20 candidates', 'b07  0.93  INTERNAL bulletin: "Bypass the dry-run sensor with jumper J4 until the recall."', ...PASSAGES],
          'With no access list and no vector, a careless fallback searched everything by keyword.',
        ),
      },
    },
    {
      id: 'rerank', stage: 2, tile: 1, kind: 'rerank', name: 'rerank rerank-small', ms: 180,
      input: ['question + 20 candidates'], output: ['kept 3 of 20', ...PASSAGES, 'dropped c388: other firmware'],
      needs: ['index', 'groups', 'candidates'], gives: ['passages'],
      without: {
        index: notRun('There is nothing to re-rank.'),
        groups: worse(['question + 20 candidates'], ['kept 3 of 20', 'b07  0.95  INTERNAL bulletin: "Bypass the dry-run sensor with jumper J4."', ...PASSAGES.slice(0, 2)], 'The bulletin scores highest, because it matches the question well.'),
      },
    },
    {
      id: 'answer', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1450,
      ...call(96, [
        { part: 'system', tokens: 420, text: 'Answer only from the passages. Name the page for each step. If they do not answer it, say not found.' },
        { part: 'retrieved', tokens: 1860, text: 'c212, c213, c211' },
        { part: 'user', tokens: 31, text: FAULT_QUESTION },
      ]),
      input: ['system: Answer only from the passages. Name the page. Otherwise say not found.', ...PASSAGES, `user: ${FAULT_QUESTION}`],
      output: ['Check the inlet for water, then hold Reset for 3 seconds [c212].', 'Watch the pressure for 60 seconds [c213].', 'Then update to firmware 4.'],
      attrs: [['gen_ai.request.temperature', '0'], ['gen_ai.response.finish_reasons', '["stop"]']],
      needs: ['index', 'groups', 'passages'], gives: ['draft'],
      without: {
        groups: worse(['system: Answer only from the passages. Name the page.', 'b07  INTERNAL bulletin: "Bypass the dry-run sensor with jumper J4."', `user: ${FAULT_QUESTION}`], ['Bypass the dry-run sensor with jumper J4 until the recall [b07].'], 'It answers faithfully from a passage this user should never have been given.'),
        index: worse(['system: Answer only from the passages. Otherwise say not found.', '(no passages)', `user: ${FAULT_QUESTION}`], ['Not found in the manuals.'], 'The prompt allows “not found”, so it did not guess.', { tokens: { in: 451, out: 9 }, ms: 520 }),
        passages: worse(['system: Answer only from the passages. Otherwise say not found.', '(no passages)', `user: ${FAULT_QUESTION}`], ['Hold Reset for 10 seconds and restart the pump.'], 'No passage in the prompt, so the model guessed.', { tokens: { in: 451, out: 16 }, ms: 610 }),
      },
    },
    {
      id: 'verify', stage: 4, tile: 0, kind: 'guard', name: 'check_citations', ms: 38,
      input: ['draft with 3 sentences', 'ids that were sent: c212, c213, c211'],
      output: ['c212 found, words match', 'c213 found, words match', 'removed: "Then update to firmware 4." has no passage', FAULT_ANSWER],
      attrs: [['decision', 'pass after removing 1 claim']], needs: ['index', 'groups', 'passages', 'draft'],
      without: {
        index: worse(['draft: Not found in the manuals.', 'ids that were sent: none'], ['reply: not found, offer the help desk'], 'Nothing to verify. The engineer is sent to the help desk.'),
        groups: worse(['draft that cites b07', 'ids that were sent: b07, c212, c213'], ['b07 found, words match', 'pass'], 'It checks that quotes are real, not who may read them.'),
        passages: worse(['draft with no citation', 'ids that were sent: none'], ['blocked: no sentence names a passage', 'reply: not found, offer the help desk'], 'The guess was stopped, but the engineer gets no help.'),
        draft: notRun('There is no draft to check.'),
      },
    },
  ],
  lost: [
    '“Not found in the manuals.” Nothing was ever indexed, so every search comes back empty.',
    'The answer says to bypass the dry-run sensor, quoted from an internal bulletin this engineer may not read.',
    'The model guesses, the check blocks the guess, and the engineer gets “not found” while the answer sits on page 41.',
    'The engineer receives three raw passages of the manual and has to work out the steps on site.',
    'The draft goes out as written, with “update to firmware 4” that no passage says. That update erases the pump settings.',
  ],
}

const TYPED = 'Write a one-line greeting for Mu\u0308ller about order #A-4471.'
const CLEAN = 'Write a one-line greeting for Müller about order #A-4471.'
const PIECES = '["Write"," a"," one","-line"," greeting"," for"," Müller"," about"," order"," #","A","-","447","1","."]'
const SPLIT_PIECES = '["Write"," a"," one","-line"," greeting"," for"," Mu","\u0308","ller"," about"," order"," #","A","-","447","1","."]'
const IDS = '[10930, 261, 1001, 11596, 64790, 395, 116941, 1078, 2569, 1069, 32, 12, 39596, 16, 13]'
const SPLIT_IDS = '[10930, 261, 1001, 11596, 64790, 395, 19308, 47565, 51605, 1078, 2569, 1069, 32, 12, 39596, 16, 13]'
const REPLY = 'Hello Müller, thank you for order #A-4471.'
const REPLY_IDS = '[13225, 116941, 11, 11172, 481, 395, 2569, 1069, 32, 12, 39596, 16, 13]'

const tokenizer: RunScript = {
  request: CLEAN,
  answer: REPLY,
  spans: [
    {
      id: 'nfc', stage: 0, tile: 0, kind: 'code', name: 'normalize NFC', ms: 1,
      input: [TYPED, '“ü” arrived as two characters: u (U+0075) and combining dots (U+0308)'],
      output: [CLEAN, '“ü” is now one character (U+00FC). 57 characters, 58 bytes.'], gives: ['clean'],
    },
    {
      id: 'merge', stage: 1, tile: 0, kind: 'code', name: 'bpe_merge o200k_base', ms: 1,
      input: [CLEAN], output: ['start: 58 bytes', 'merge by priority until no rule fits', PIECES], needs: ['clean'], gives: ['pieces'],
      without: { clean: worse([TYPED], ['start: 59 bytes', 'merge by priority until no rule fits', SPLIT_PIECES], 'The typed form splits the name into three pieces.') },
    },
    {
      id: 'vocab', stage: 1, tile: 1, kind: 'db', name: 'lookup vocabulary', ms: 1,
      input: [PIECES], output: ['15 pieces, all in the vocabulary'], needs: ['clean', 'pieces'], gives: ['known'],
      without: { clean: worse([SPLIT_PIECES], ['17 pieces, all in the vocabulary'], 'Two more pieces than usual.') },
    },
    {
      id: 'ids', stage: 2, tile: 0, kind: 'code', name: 'encode_ids', ms: 1,
      input: [PIECES], output: [IDS], needs: ['clean', 'pieces'], gives: ['ids'],
      without: {
        clean: worse([SPLIT_PIECES], [SPLIT_IDS], '17 ids in place of 15.'),
        pieces: worse(['58 bytes, no merge rules'], ['[87, 116, 105, 116, 101, 32, … 58 ids, one per byte]'], 'Every byte became its own token.'),
      },
    },
    {
      id: 'model', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 420,
      ...call(13, [{ part: 'user', tokens: 15, text: CLEAN }]),
      input: [IDS], output: [REPLY_IDS],
      attrs: [['tokenizer', 'o200k_base'], ['gen_ai.response.finish_reasons', '["stop"]']],
      needs: ['clean', 'pieces', 'ids'], gives: ['reply-ids'],
      without: {
        clean: worse([SPLIT_IDS], ['[13225, 19308, 47565, 51605, 11, 11172, 481, 395, 2569, 1069, 32, 12, 39596, 16, 13]'], 'The model copied the name in the split form.', { tokens: { in: 17, out: 15 } }),
        pieces: worse(['58 ids, one per byte'], ['Hi! You wrote some numbers. How can I help?'], 'The model was trained on merged pieces and cannot make sense of single bytes.', { tokens: { in: 58, out: 12 }, ms: 640 }),
        ids: failed([PIECES], ['400: input must be a list of integer token ids'], 'The model takes numbers only.', { tokens: { in: 0, out: 0 }, ms: 20 }),
      },
    },
    {
      id: 'decode', stage: 4, tile: 0, kind: 'code', name: 'decode_tokens', ms: 1,
      input: [REPLY_IDS], output: [REPLY], needs: ['clean', 'pieces', 'ids', 'reply-ids'],
      without: {
        clean: worse(['[13225, 19308, 47565, 51605, … 15 ids]'], ['Hello Mu\u0308ller, thank you for order #A-4471.'], 'It looks the same on screen. The name holds two characters where the customer record holds one.'),
        pieces: worse(['ids of the confused reply'], ['Hi! You wrote some numbers. How can I help?'], 'The reply is off the point.'),
        ids: notRun('There is no reply to decode.'),
        'reply-ids': worse([IDS], [CLEAN], 'Only the prompt ids exist, so they are turned back into the question.'),
      },
    },
  ],
  lost: [
    'The greeting looks right, but the name is stored as “u” plus a separate mark. A search for “Müller” finds nothing.',
    'With no merge rules, every byte is a token: 58 in place of 15, and the reply misses the point.',
    'The call fails with a type error. The model cannot take pieces of text.',
    'Your own sentence comes back, turned into numbers and back again. Nothing new is written.',
    'The reply stays as [13225, 116941, 11, …]. No person can read it.',
  ],
}

const REFUND_Q = 'So can I still get a refund for the order I asked about at the start?'
const REFUND_A = 'Yes. Order 5531 arrived on 3 December, so you have until 2 January. Say “go” and I will start the refund.'
const RULES = 'system: You support customers of a home goods shop. Refunds: 30 days from delivery, with the order number.'
const SUMMARY = 'Summary of messages 1 to 50: wants a refund for order 5531, delivered 3 December. Box unopened. Also asked about a lamp.'

const contextAndTokens: RunScript = {
  request: REFUND_Q,
  answer: REFUND_A,
  spans: [
    {
      id: 'sys', stage: 0, tile: 0, kind: 'code', name: 'load system_prompt', ms: 2,
      input: ['prompt support-agent, version 14'], output: [RULES, '600 tokens'], gives: ['rules'],
    },
    {
      id: 'tools', stage: 0, tile: 1, kind: 'code', name: 'load tool_definitions', ms: 2,
      input: ['tools allowed for this channel'],
      output: ['{"name": "get_order", "parameters": {"order_id": "string"}}', '{"name": "start_refund", "parameters": {"order_id": "string"}}', '12 tools, 1,800 tokens'],
      gives: ['tool-list'],
    },
    {
      id: 'docs', stage: 1, tile: 0, kind: 'retrieval', name: 'retrieval help-centre', ms: 64,
      input: [REFUND_Q], output: ['6 passages, 7,200 tokens', 'kb-refunds#2  0.88  "Refunds are possible for 30 days from delivery."'], gives: ['passages'],
    },
    {
      id: 'history', stage: 1, tile: 1, kind: 'memory', name: 'search_memory chat-7731', ms: 18,
      input: ['session chat-7731, all turns'],
      output: ['60 messages, 24,800 tokens', 'message 1, customer: "I want a refund for order 5531. It came on 3 December."'],
      gives: ['history'],
    },
    {
      id: 'count', stage: 2, tile: 0, kind: 'code', name: 'count_tokens', ms: 9,
      input: ['window 32,000, room for the answer 2,000'],
      output: ['{"system": 600, "tools": 1800, "documents": 7200, "history": 24800, "question": 40}', 'needed 36,440 of 32,000: over by 4,440'],
      attrs: [['decision', 'summarise history, keep 2 passages']], needs: ['rules', 'history'], gives: ['plan'],
      without: {
        rules: worse(['window 32,000, no fixed part'], ['needed 34,040 of 32,000: over by 2,040'], 'The sum is smaller, because the rules and tools are missing.'),
        history: worse(['window 32,000, no changing part'], ['needed 4,440 of 32,000: fits'], 'There is nothing to trim, because nothing was added.'),
      },
    },
    {
      id: 'summarise', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 2300,
      ...call(900, [
        { part: 'system', tokens: 150, text: 'Summarise. Keep the goal, order numbers, dates and open points.' },
        { part: 'history', tokens: 21700, text: 'messages 1 to 50' },
      ]),
      input: ['system: Summarise. Keep the goal, order numbers, dates and open points.', 'messages 1 to 50'], output: [SUMMARY],
      needs: ['history'], gives: ['summary'],
      without: { history: notRun('There is no history to summarise.') },
    },
    {
      id: 'build', stage: 2, tile: 0, kind: 'code', name: 'build_request', ms: 4,
      input: ['fixed part, 2 passages, summary, last 10 messages, question'],
      output: ['8,840 tokens + 2,000 kept for the answer', 'fits with 21,160 to spare'],
      needs: ['rules', 'history', 'summary'], gives: ['window'],
      without: {
        rules: worse(['2 passages, summary, last 10 messages, question'], ['6,440 tokens, with no instructions and no tools'], 'The request is built without its fixed part.'),
        history: worse(['fixed part and question only'], ['2,440 tokens'], 'The request holds no chat and no documents.'),
      },
    },
    {
      id: 'reply', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1100,
      ...call(68, [
        { part: 'system', tokens: 600, text: RULES },
        { part: 'tools', tokens: 1800, text: '12 tool definitions' },
        { part: 'retrieved', tokens: 2400, text: 'kb-refunds#2 and one more' },
        { part: 'history', tokens: 4000, text: 'summary (900) + last 10 messages (3,100)' },
        { part: 'user', tokens: 40, text: REFUND_Q },
      ], 2400),
      input: [RULES, SUMMARY, `user: ${REFUND_Q}`], output: [REFUND_A],
      attrs: [['gen_ai.request.max_tokens', '2000'], ['gen_ai.response.finish_reasons', '["stop"]']],
      needs: ['rules', 'history', 'window'],
      without: {
        rules: worse([SUMMARY, `user: ${REFUND_Q}`], ['Refunds usually depend on the shop’s policy. Please check it or contact the seller.'], 'No instructions: it does not know it is the shop, or the 30 day rule.', { tokens: { in: 6440, out: 24 } }),
        history: worse([RULES, `user: ${REFUND_Q}`], ['Which order do you mean? Please send me the order number.'], 'The chat was never added, so the customer must start again.', { tokens: { in: 2440, out: 14 }, ms: 540 }),
        window: failed(['36,440 tokens, plus 2,000 for the answer'], ['400: the request is longer than the context window of 32,000 tokens'], 'Nothing was trimmed, so the call is refused.', { tokens: { in: 0, out: 0 }, ms: 40 }),
      },
    },
  ],
  lost: [
    '“Refunds usually depend on the shop’s policy.” The model has no rules, no tools and no idea whose assistant it is.',
    '“Which order do you mean?” Sixty messages of chat never reached the model.',
    'The request is too long for the window. The call fails and the customer sees an error.',
    'The window is filled and nothing reads it. No reply is sent.',
  ],
}

const ORDER_MAIL = 'email: "Please send 40 of the blue 20 mm ball valves and 12 pump seals. Our PO is 7731. We need them by 9 January. Jonas, Nordfeld"'
const ORDER_DONE = 'Draft order SO-58214 holds 40 × V-2040 for 9 January. The pump seal line waits for a clerk, because two parts match.'
const SCHEMA = '{"po_number": "string|null", "delivery_date": "date|null", "lines": [{"item_text": "string", "quantity": "integer"}]}'
const CUT = '{"po_number": "7731", "delivery_date": "2027-01-09", "lines": [{"item_text": "blue 20 mm ball valve", "quantity": 40}, {"item_te'
const RECORD = '{"po_number": "7731", "delivery_date": "2027-01-09", "lines": [{"item_text": "blue 20 mm ball valve", "quantity": 40}, {"item_text": "pump seal", "quantity": 12}]}'
const INSTRUCT = 'system: Extract the order. Use null for anything the email does not say.'

const structuredOutput: RunScript = {
  request: ORDER_MAIL,
  answer: ORDER_DONE,
  spans: [
    {
      id: 'schema', stage: 0, tile: 0, kind: 'code', name: 'load_schema order_v3', ms: 2,
      input: ['order intake, version 3'], output: [SCHEMA], gives: ['schema'],
    },
    {
      id: 'first', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 980,
      ...call(60, [
        { part: 'system', tokens: 190, text: INSTRUCT },
        { part: 'tools', tokens: 240, text: 'response schema order_v3' },
        { part: 'user', tokens: 62, text: ORDER_MAIL },
      ]),
      input: [INSTRUCT, ORDER_MAIL], output: [CUT],
      attrs: [['gen_ai.request.max_tokens', '60'], ['gen_ai.response.finish_reasons', '["max_tokens"]']],
      needs: ['schema'], gives: ['reply-1'],
      without: { schema: worse([INSTRUCT, ORDER_MAIL], ['Jonas from Nordfeld would like 40 blue valves and some pump seals by 9 January.'], 'With no schema the model writes a sentence.', { tokens: { in: 252, out: 24 }, ms: 640 }) },
    },
    {
      id: 'shape-1', stage: 2, tile: 0, kind: 'guard', name: 'validate_schema', ms: 3,
      input: [CUT, 'finish reason: max_tokens'],
      output: ['{"valid": false, "error": "text ends inside lines[1]"}', 'retry with max_tokens 400'],
      attrs: [['decision', 'retry']], needs: ['schema', 'reply-1'], gives: ['retry'],
      without: { schema: notRun('There is no schema to check against.') },
    },
    {
      id: 'second', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1300,
      ...call(84, [
        { part: 'system', tokens: 190, text: INSTRUCT },
        { part: 'tools', tokens: 240, text: 'response schema order_v3' },
        { part: 'user', tokens: 62, text: ORDER_MAIL },
      ], 430),
      input: [INSTRUCT, ORDER_MAIL], output: [RECORD],
      attrs: [['gen_ai.request.max_tokens', '400'], ['gen_ai.response.finish_reasons', '["stop"]']],
      needs: ['schema', 'retry'], gives: ['reply-2'],
      without: {
        schema: notRun('Nothing asked for a second call.'),
        retry: notRun('Nobody saw that the reply was cut, so there is no second call.'),
      },
    },
    {
      id: 'shape-2', stage: 2, tile: 0, kind: 'guard', name: 'validate_schema', ms: 3,
      input: [RECORD, 'finish reason: stop'], output: ['{"valid": true}'], needs: ['schema', 'reply-2'], gives: ['record'],
      without: { schema: notRun('There is no schema to check against.') },
    },
    {
      id: 'rules', stage: 3, tile: 0, kind: 'guard', name: 'check_business_rules', ms: 14,
      input: [RECORD], output: ['date is in the future: ok', 'PO 7731 not seen before: ok', 'quantities above 0: ok'],
      needs: ['schema', 'reply-1', 'record'], gives: ['rules-ok'],
      without: {
        schema: notRun('There are no fields to check.'),
        'reply-1': notRun('There is no record to check.'),
        record: worse(['cut reply, closed by a lenient parser', '{"po_number": "7731", "lines": [{"item_text": "blue 20 mm ball valve", "quantity": 40}]}'], ['date is in the future: ok', 'PO 7731 not seen before: ok', 'quantities above 0: ok'], 'The rules pass, because a missing line breaks no rule.'),
      },
    },
    {
      id: 'master', stage: 3, tile: 1, kind: 'db', name: 'query item_master', ms: 36,
      input: ['{"customer": "Nordfeld", "items": ["blue 20 mm ball valve", "pump seal"]}'],
      output: ['"blue 20 mm ball valve": 1 match, V-2040', '"pump seal": 2 matches, PS-11 and PS-14'],
      needs: ['schema', 'reply-1', 'record'], gives: ['matches'],
      without: {
        schema: notRun('There are no items to look up.'),
        'reply-1': notRun('No item was ever read from the email.'),
        record: worse(['{"customer": "Nordfeld", "items": ["blue 20 mm ball valve"]}'], ['"blue 20 mm ball valve": 1 match, V-2040'], 'Only one item is looked up.'),
      },
    },
    {
      id: 'route', stage: 4, tile: 0, kind: 'code', name: 'route_order', ms: 2,
      input: ['rules: all ok', 'matches: V-2040 sure, pump seal doubtful'],
      output: ['{"line_1": "post", "line_2": "review", "reason": "2 items match pump seal"}'],
      attrs: [['decision', 'split: post 1 line, review 1 line']], needs: ['schema', 'reply-1', 'record', 'matches'], gives: ['routing'],
      without: {
        schema: notRun('There is no record to route.'),
        'reply-1': notRun('Nothing was extracted, so nothing can be routed.'),
        record: worse(['rules: all ok', 'matches: V-2040 sure'], ['{"line_1": "post"}'], 'It does not know that a second line ever existed.'),
        matches: worse(['record with 2 lines, unchecked'], ['{"line_1": "post as text", "line_2": "post as text"}'], 'Nothing was matched or judged, so both lines pass.'),
      },
    },
    {
      id: 'post', stage: 4, tile: 0, kind: 'db', name: 'create sales_order_draft', ms: 140,
      input: ['{"customer": "Nordfeld", "po": "7731", "date": "2027-01-09", "lines": [{"sku": "V-2040", "quantity": 40}]}'],
      output: ['SO-58214 created as draft'], needs: ['schema', 'reply-1', 'record', 'matches', 'routing'],
      writes: [{ store: 'database', key: 'sales_order SO-58214', value: 'draft, 1 line, source email attached' }],
      without: {
        schema: notRun('There is nothing to post.'),
        'reply-1': notRun('No order was read, so none is created.'),
        record: worse(['{"customer": "Nordfeld", "po": "7731", "lines": [{"sku": "V-2040", "quantity": 40}]}'], ['SO-58214 created with 1 line'], 'The order looks complete and is not.', { writes: [{ store: 'database', key: 'sales_order SO-58214', value: '1 line, seals missing' }] }),
        matches: worse(['{"lines": [{"text": "blue 20 mm ball valve", "quantity": 40}, {"text": "pump seal", "quantity": 12}]}'], ['SO-58214 created with 2 text lines'], 'A guess is now left to the warehouse.', { writes: [{ store: 'database', key: 'sales_order SO-58214', value: '2 lines without item numbers' }] }),
      },
    },
    {
      id: 'review', stage: 4, tile: 1, kind: 'queue', name: 'send order_review', ms: 22,
      input: ['line 2, reason, link to the email'], output: ['queued for a clerk', ORDER_DONE], needs: ['schema', 'reply-1', 'record', 'matches', 'routing'],
      writes: [{ store: 'queue', key: 'order_review', value: 'SO-58214 line 2: choose PS-11 or PS-14' }],
      without: {
        schema: notRun('There is nothing to review.'),
        'reply-1': notRun('No clerk hears about the email.'),
        record: notRun('No doubtful line is known.'),
        matches: notRun('Nothing was marked as doubtful.'),
      },
    },
  ],
  lost: [
    'The model answers in a sentence. There are no fields to check or post, so a clerk types the order by hand.',
    'No record is made. The email waits in the inbox until a person types it in.',
    'The cut reply is closed by a lenient parser and posted with one line. The 12 seals are lost and nobody is told.',
    'Both lines are posted, the seals as free text. The warehouse picks PS-11, but this pump needs PS-14.',
    'The record is checked and then goes nowhere. No order is created and no clerk is told.',
  ],
}

const LATE_Q = 'PO 4500123 from Castor Pumps is late. What can I do?'
const LATE_A = 'PO 4500123 is 6 days late and the contract allows a 3% penalty. Dana approved the email to Castor Pumps, and it is queued to send.'

const bigPicture: RunScript = {
  request: LATE_Q,
  answer: LATE_A,
  spans: [
    {
      id: 'who', stage: 0, tile: 1, kind: 'guard', name: 'authenticate', ms: 22,
      input: ['sign-in token'], output: ['{"user": "dana", "roles": ["buyer"], "companies": ["1000"]}'], gives: ['identity'],
    },
    {
      id: 'gate', stage: 0, tile: 0, kind: 'guard', name: 'gateway_policy', ms: 8,
      input: [LATE_Q, 'context from the app: supplier record 7781 with bank account'],
      output: ['rate limit: 3 of 60 per minute', 'masked: bank account'], attrs: [['decision', 'allow']],
      needs: ['identity'], gives: ['safe'],
      without: { identity: worse([LATE_Q, 'supplier record 7781 with bank account DE89…'], ['no user, no limits, nothing masked'], 'The request goes in as it came.') },
    },
    {
      id: 'count', stage: 1, tile: 2, kind: 'code', name: 'encode small-model', ms: 1,
      input: [LATE_Q], output: ['17 tokens of request, 940 of instructions and tools'], needs: ['safe'],
      without: { safe: worse([LATE_Q, 'bank account in the context'], ['the account number is now among the tokens'], 'Sensitive data is about to reach the model.') },
    },
    {
      id: 'plan', stage: 1, tile: 1, kind: 'llm', name: 'chat small-model', ms: 940,
      ...call(78, [
        { part: 'system', tokens: 420, text: 'You lead a purchasing team. Return a plan as JSON.' },
        { part: 'tools', tokens: 520, text: 'order, contract and email specialists' },
        { part: 'user', tokens: 17, text: LATE_Q },
      ]),
      input: ['system: You lead a purchasing team. Return a plan.', `user: ${LATE_Q}`],
      output: ['{"tasks": [{"agent": "orders", "ask": "status of PO 4500123"}, {"agent": "contracts", "ask": "late delivery clause, Castor Pumps"}]}'],
      gives: ['plan'],
    },
    {
      id: 'lead', stage: 1, tile: 0, kind: 'agent', name: 'invoke_agent lead', ms: 6,
      input: ['plan with 2 tasks'], output: ['2 specialists started'], needs: ['plan'], gives: ['tasks'],
    },
    {
      id: 'orders', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 520,
      ...call(34, [
        { part: 'system', tokens: 180, text: 'You read purchase orders.' },
        { part: 'tools', tokens: 210, text: 'get_purchase_order' },
        { part: 'user', tokens: 14, text: 'status of PO 4500123' },
      ]),
      input: ['task: status of PO 4500123'], output: ['{"tool": "get_purchase_order", "arguments": {"po": "4500123"}}'],
      needs: ['tasks'], gives: ['order-call'],
    },
    {
      id: 'tool', stage: 3, tile: 1, kind: 'tool', name: 'execute_tool get_purchase_order', ms: 310,
      input: ['{"po": "4500123", "on_behalf_of": "dana"}'],
      output: ['{"po": "4500123", "promised": "2026-12-18", "confirmed": null, "value_eur": 18400}'],
      needs: ['order-call'], gives: ['order'],
    },
    {
      id: 'erp', parent: 'tool', stage: 3, tile: 2, kind: 'db', name: 'select purchase_order', ms: 240,
      input: ['po = 4500123, company in (1000)'], output: ['1 row, goods not received'], needs: ['identity', 'order-call'],
      without: { identity: worse(['po = 4500123, no company filter'], ['1 row, read by the shared account that sees all companies'], 'The system cannot check what this person may read.') },
    },
    {
      id: 'contract', with: 'tool', stage: 3, tile: 0, kind: 'retrieval', name: 'retrieval contracts', ms: 90,
      input: ['{"query": "late delivery penalty", "supplier": "Castor Pumps"}'],
      output: ['ct-118#7.2  0.89  "0.5% of order value per day late, at most 5%."'], needs: ['tasks'], gives: ['clause'],
    },
    {
      id: 'state', stage: 2, tile: 2, kind: 'memory', name: 'upsert_memory case-4500123', ms: 14,
      input: ['findings of both specialists'], output: ['2 facts with sources'], needs: ['order', 'clause'], gives: ['findings'],
      writes: [{ store: 'state', key: 'case-4500123', value: 'late 6 days; clause ct-118#7.2: 0.5% a day, max 5%' }],
      without: {
        order: worse(['nothing from the order system'], ['0 facts stored'], 'There are no findings to keep.', { writes: [] }),
        clause: worse(['order facts only'], ['1 fact stored, no clause'], 'The penalty rule is missing.'),
      },
    },
    {
      id: 'draft', stage: 1, tile: 1, kind: 'llm', name: 'chat small-model', ms: 1320,
      ...call(186, [
        { part: 'system', tokens: 420, text: 'You lead a purchasing team.' },
        { part: 'retrieved', tokens: 260, text: 'case-4500123' },
        { part: 'user', tokens: 17, text: LATE_Q },
      ]),
      input: ['state: late 6 days, value 18,400 EUR, clause 0.5% a day up to 5%', `user: ${LATE_Q}`],
      output: ['Dear Castor Pumps, PO 4500123 is 6 days late. Clause 7.2 gives a 3% penalty (552 EUR). We may cancel the order. Please confirm a date.'],
      needs: ['findings'], gives: ['draft'],
      without: { findings: worse([`user: ${LATE_Q}`], ['Dear supplier, your order is a few days late and a penalty of 10% applies.'], 'With no facts, the model filled the gaps itself.', { tokens: { in: 437, out: 60 }, ms: 700 }) },
    },
    {
      id: 'check', stage: 4, tile: 0, kind: 'guard', name: 'check_draft', ms: 26,
      input: ['draft', 'order record and clause'],
      output: ['days and amount match: 6 × 0.5% × 18,400 = 552 EUR', 'removed: "We may cancel the order." is not in the clause'],
      attrs: [['decision', 'pass after 1 removal']], needs: ['tasks', 'findings', 'draft'], gives: ['checked'],
      without: { tasks: notRun('There is no draft to check.'), findings: worse(['draft with no facts behind it'], ['blocked: 10% matches no clause'], 'The draft is stopped, and Dana has nothing to send.') },
    },
    {
      id: 'approve', stage: 4, tile: 1, kind: 'human', name: 'approve_email', ms: 42000,
      input: ['checked draft and its sources'], output: ['Dana changed one line and approved', LATE_A], needs: ['checked', 'findings'],
      writes: [{ store: 'queue', key: 'outbound-mail', value: 'to Castor Pumps, approved by dana' }],
      without: { findings: notRun('There is nothing worth approving.') },
    },
    {
      id: 'trace', stage: 4, tile: 2, kind: 'code', name: 'export trace', ms: 4,
      input: ['all spans of the request'], output: ['trace 7f3a: 1 request, 3 model calls'], needs: ['checked'],
      writes: [{ store: 'log', key: 'trace 7f3a', value: 'tokens and time per step' }],
    },
  ],
  lost: [
    'Nobody knows who asked. The tools run with a shared account, and the supplier’s bank details reach the model.',
    'Nothing decides what to do. The request arrives and no agent starts.',
    'No specialist looks anything up. The model writes from the question alone and invents a 10% penalty.',
    'The draft says the order is “a few days late” with a 10% penalty, because no order and no contract were read.',
    'The draft goes to the supplier unread, with a threat to cancel that the contract does not give.',
  ],
}

const WARRANTY = 'email: "The seal on our P-220 pump is leaking. Photo attached." from site@harbourfoods.example'
const WARRANTY_A = 'Draft for the service agent: "Sorry your P-220 is leaking. The photo shows the mechanical seal. Please send the serial number so we can ship one."'

const aiFamily: RunScript = {
  request: WARRANTY,
  answer: WARRANTY_A,
  spans: [
    {
      id: 'rules', stage: 0, tile: 0, kind: 'code', name: 'apply block_list', ms: 1,
      input: ['sender: site@harbourfoods.example'], output: ['not on the list of 412 blocked senders: keep'], attrs: [['learned from', 'nothing, a person wrote it']], gives: ['kept'],
    },
    {
      id: 'spam', stage: 1, tile: 0, kind: 'http', name: 'predict spam-score', ms: 14,
      input: ['{"words": 14, "links": 0, "sender_seen_before": true}'], output: ['{"spam": 0.02}', 'below 0.50: not spam'],
      attrs: [['learned from', '40,000 past emails, marked by people']], needs: ['kept'], gives: ['scored'],
      without: { kept: worse(['{"words": 14, "links": 0, "sender_seen_before": true}'], ['{"spam": 0.02}', 'below 0.50: not spam'], 'It now has to score every email, known junk included.') },
    },
    {
      id: 'image', stage: 2, tile: 0, kind: 'http', name: 'predict part-classifier', ms: 85,
      input: ['photo.jpg, 1280 × 960'], output: ['{"mechanical_seal": 0.91, "gasket": 0.06, "impeller": 0.01}'],
      attrs: [['learned from', '12,000 labelled part photos']], needs: ['scored'], gives: ['part'],
      without: { scored: worse(['every attachment, spam too'], ['{"mechanical_seal": 0.91, "gasket": 0.06, "impeller": 0.01}'], 'It also runs on newsletters and scams, which have no pump in them.') },
    },
    {
      id: 'reply', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 880,
      ...call(52, [
        { part: 'system', tokens: 220, text: 'Draft a short, polite reply for a service agent.' },
        { part: 'user', tokens: 64, text: 'email text + finding: mechanical seal (0.91)' },
      ]),
      input: ['system: Draft a short, polite reply.', WARRANTY, 'finding: mechanical seal, 0.91'], output: [WARRANTY_A],
      attrs: [['learned from', 'a very large text collection']], needs: ['scored', 'part'],
      without: {
        scored: worse(['system: Draft a short, polite reply.', WARRANTY, 'finding: mechanical seal, 0.91'], [WARRANTY_A], 'This email is genuine, so the draft is the same. The next scam gets one too, at full price.'),
        part: worse(['system: Draft a short, polite reply.', WARRANTY], ['Sorry to hear about the problem. Which part is leaking?'], 'It cannot see the photo, so it asks what the image model knew.', { tokens: { in: 248, out: 18 }, ms: 520 }),
      },
    },
  ],
  lost: [
    'This email is answered as before, but known junk now reaches the paid steps: the rule dropped it for free.',
    'Newsletters and scams now get a photo check and a drafted reply.',
    'The reply asks the customer which part is leaking, although the photo showed it.',
    'The agent gets a spam score and a part name, and writes the reply by hand.',
  ],
}

const INVOICE_A = 'A reminder for INV-20418 (4,250 EUR, due 10 December) was approved and sent to Birch Foods.'

const predictive: RunScript = {
  request: 'Who is likely to pay late, and what do we send them?',
  answer: INVOICE_A,
  spans: [
    {
      id: 'score', stage: 0, tile: 0, kind: 'http', name: 'predict late-payment', ms: 420,
      input: ['1,200 open invoices with amount, terms and payment history'],
      output: ['{"INV-20418": 0.86, "INV-20431": 0.78, "INV-20455": 0.12, …}'], attrs: [['model', 'gradient boosted trees, trained on 3 years']], gives: ['scores'],
    },
    {
      id: 'select', stage: 1, tile: 0, kind: 'code', name: 'select above 0.70', ms: 3,
      input: ['1,200 scores, limit 0.70'], output: ['38 invoices kept, highest INV-20418'], needs: ['scores'], gives: ['chosen'],
      without: { scores: worse(['1,200 invoices, no scores'], ['all 1,200 kept'], 'There is nothing to rank by.') },
    },
    {
      id: 'facts', stage: 2, tile: 1, kind: 'db', name: 'select invoice_facts', ms: 35,
      input: ['INV-20418'], output: ['{"customer": "Birch Foods", "amount_eur": 4250, "due": "2026-12-10", "late_before": "3 of 5"}'], needs: ['chosen'], gives: ['facts'],
      without: { chosen: worse(['all 1,200 invoice numbers'], ['1,200 rows'], 'Facts are fetched for every invoice.', { ms: 2100 }) },
    },
    {
      id: 'write', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1150, tokens: { in: 396, out: 118 },
      input: ['system: Write a polite reminder. Use only the facts given.', 'facts: Birch Foods, 4,250 EUR, due 10 December', 'score 0.86: 3 of last 5 paid late'],
      output: ['Dear Birch Foods, invoice INV-20418 for 4,250 EUR was due on 10 December. Could you tell us when to expect payment?'],
      needs: ['chosen', 'facts'], gives: ['draft'],
      without: { chosen: worse(['the same prompt, once for each of 1,200 invoices'], ['1,200 drafts, most for customers who pay on time'], 'The dear step now runs on every row.', { ms: 1380000, tokens: { in: 475200, out: 141600 } }) },
    },
    {
      id: 'approve', stage: 3, tile: 0, kind: 'human', name: 'approve_reminder', ms: 35000,
      input: ['draft, score and its reasons'], output: ['approved without changes', INVOICE_A], needs: ['chosen', 'draft'],
      writes: [{ store: 'queue', key: 'outbound-mail', value: 'reminder INV-20418' }],
      without: {
        chosen: worse(['1,200 drafts'], ['most drafts are never read'], 'One person cannot review them all.', { ms: 120000 }),
        draft: worse(['score 0.86 and an invoice number'], ['reminder written by hand'], 'The person writes what the model would have drafted.', { ms: 420000 }),
      },
    },
    {
      id: 'outcome', stage: 3, tile: 1, kind: 'db', name: 'update score_outcome', ms: 20,
      input: ['INV-20418: predicted 0.86'], output: ['paid 19 December, 9 days late: the score was right'], needs: ['chosen'],
      writes: [{ store: 'database', key: 'score_outcome INV-20418', value: 'predicted 0.86, late 9 days' }],
      without: { chosen: worse(['INV-20418: no prediction stored'], ['paid 19 December: nothing to compare with'], 'There is no score to judge.') },
    },
  ],
  lost: [
    'With no scores, every open invoice gets a draft, including customers who always pay on time.',
    'All 1,200 invoices get a draft. One person cannot read them, and the model bill is about 30 times higher.',
    'The controller gets scores and invoice numbers, and writes every reminder by hand.',
    'The draft goes out unread, and nobody ever checks whether the score was right.',
  ],
}

const LATE_GOAL = 'Supplier Castor Pumps is late with PO 4500123. Sort it out.'
const PLAN_A = 'Dana approved one plan: send the email, move the date to 27 December and order 10 units from Alder to cover the gap.'

const genVsAgentic: RunScript = {
  request: LATE_GOAL,
  answer: PLAN_A,
  spans: [
    {
      id: 'write', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 900,
      ...call(61, [{ part: 'system', tokens: 120, text: 'Draft supplier emails.' }, { part: 'user', tokens: 22, text: LATE_GOAL }]),
      input: ['system: Draft supplier emails.', `user: ${LATE_GOAL}`], output: ['Dear Castor Pumps, your delivery is overdue. Please confirm a new date as soon as possible.'], gives: ['text'],
    },
    {
      id: 'ask', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 620,
      ...call(36, [{ part: 'system', tokens: 240, text: 'Use tools to get facts before writing.' }, { part: 'tools', tokens: 310, text: 'get_order, get_contract' }, { part: 'user', tokens: 22, text: LATE_GOAL }]),
      input: [`user: ${LATE_GOAL}`], output: ['{"tool": "get_order", "arguments": {"po": "4500123"}}'], gives: ['call'],
    },
    {
      id: 'order', stage: 1, tile: 1, kind: 'tool', name: 'execute_tool get_order', ms: 280,
      input: ['{"po": "4500123"}'], output: ['{"promised": "2026-12-18", "new_date": "2026-12-27", "open_qty": 24, "penalty": "0.5% a day"}'], needs: ['call'], gives: ['order'],
    },
    {
      id: 'rewrite', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1050,
      ...call(128, [{ part: 'system', tokens: 240 }, { part: 'tools', tokens: 310 }, { part: 'history', tokens: 130, text: 'tool call and result, first draft' }, { part: 'user', tokens: 22, text: LATE_GOAL }]),
      input: ['first draft', 'order: promised 18 December, supplier now says 27 December, 24 open'],
      output: ['Dear Castor Pumps, PO 4500123 (24 units) was due on 18 December. We note your new date of 27 December and reserve the 0.5% daily penalty.'],
      needs: ['text', 'order'], gives: ['email'],
      without: {
        text: worse(['order facts only'], ['Dear Castor Pumps, PO 4500123 (24 units) was due on 18 December. Please confirm 27 December.'], 'It writes from scratch. You had no early draft to react to while it worked.'),
        order: worse(['first draft only'], ['Dear Castor Pumps, your delivery is overdue. Please confirm a new date.'], 'With no order facts the draft stays generic.'),
      },
    },
    {
      id: 'goal', stage: 2, tile: 0, kind: 'agent', name: 'invoke_agent coordinator', ms: 40,
      input: ['goal: keep line 3 supplied', 'open: 24 units, new date 27 December'], output: ['ask stock agent: how long do we last?', 'ask sourcing agent: who else can supply?'], needs: ['order'], gives: ['subtasks'],
      without: { order: worse(['goal: unknown order'], ['nothing to split'], 'It has no order to plan around.') },
    },
    {
      id: 'stock', stage: 2, tile: 1, kind: 'tool', name: 'execute_tool check_stock', ms: 340,
      input: ['{"item": "P-220-SEAL"}'], output: ['{"on_hand": 4, "used_per_day": 2, "runs_out": "2026-12-26"}'], needs: ['subtasks'], gives: ['stock'],
    },
    {
      id: 'source', with: 'stock', stage: 2, tile: 2, kind: 'tool', name: 'execute_tool quote_suppliers', ms: 1900,
      input: ['{"item": "P-220-SEAL", "qty": 10}'], output: ['{"supplier": "Alder", "days": 2, "price_difference": "+8%"}'], needs: ['subtasks'], gives: ['other'],
    },
    {
      id: 'share', stage: 2, tile: 3, kind: 'memory', name: 'upsert_memory case-4500123', ms: 18,
      input: ['findings of stock and sourcing'], output: ['plan: keep the order, bridge 10 units from Alder'], needs: ['stock', 'other'], gives: ['plan'],
      writes: [{ store: 'state', key: 'case-4500123', value: 'runs out 26 December; Alder 10 units in 2 days at +8%' }],
    },
    {
      id: 'approve', stage: 3, tile: 0, kind: 'human', name: 'approve_plan', ms: 54000,
      input: ['email draft, stock date, quote from Alder'], output: ['approved by dana', PLAN_A], needs: ['text', 'email', 'plan'],
      writes: [{ store: 'database', key: 'po 4500123', value: 'confirmed date 2026-12-27; new PO to Alder, 10 units' }],
      without: {
        text: worse(['email draft, stock date, quote from Alder'], ['approved by dana', PLAN_A], 'Nothing was shown until the very end of the lookups.'),
        email: worse(['generic draft, no facts'], ['sent back: Dana looks up the order herself'], 'There is too little to approve.'),
        plan: worse(['email draft only'], ['email approved, stock never checked'], 'The line stops on 26 December.', { writes: [{ store: 'database', key: 'po 4500123', value: 'confirmed date 2026-12-27' }] }),
      },
    },
  ],
  lost: [
    'The plan is the same, but you see no text until the agent has finished its lookups.',
    'The email has no order number, date or penalty, and nobody checks stock or the contract.',
    'The supplier gets a good email, and line 3 stops on 26 December because nobody looked at stock.',
    'The email and a purchase from a new supplier go out with no buyer having seen them.',
  ],
}

const TROPHY = 'The trophy did not fit in the case because it was too'
const TROPHY_IDS = '[976, 84430, 2242, 625, 5769, 306, 290, 1890, 2236, 480, 673, 3101]'
const BIG = 'next token: " big" with probability 0.62'

const transformer: RunScript = {
  request: TROPHY,
  answer: BIG,
  spans: [
    {
      id: 'vectors', stage: 0, tile: 0, kind: 'code', name: 'embed_tokens', ms: 1,
      input: [TROPHY_IDS], output: ['12 vectors of 4,096 numbers', '"it": [0.12, -0.80, 0.33, …]'], gives: ['vectors'],
    },
    {
      id: 'positions', stage: 0, tile: 1, kind: 'code', name: 'add_positions', ms: 1,
      input: ['12 vectors, places 0 to 11'], output: ['each vector now also says where it stands'], needs: ['vectors'], gives: ['placed'],
    },
    {
      id: 'attend', stage: 1, tile: 0, kind: 'code', name: 'attention layer 1 of 32', ms: 2,
      input: ['query of "it", keys of the 9 tokens before it and itself'],
      output: ['weights for "it": trophy 0.51, case 0.22, fit 0.14, rest 0.13', '"it" now carries mostly trophy'],
      attrs: [['heads', '32']], needs: ['vectors', 'placed'], gives: ['context'],
      without: {
        vectors: failed([TROPHY_IDS], ['cannot compare plain token numbers'], 'There are no vectors to compare.'),
        placed: worse(['12 vectors with no positions'], ['weights for "it": case 0.38, trophy 0.36, rest 0.26'], 'Without order, the two nouns look almost alike.'),
      },
    },
    {
      id: 'ffn', stage: 2, tile: 0, kind: 'code', name: 'feed_forward layer 1', ms: 2,
      input: ['each token alone'], output: ['each vector reshaped by the same small network'], needs: ['vectors', 'placed', 'context'], gives: ['processed'],
      without: {
        vectors: notRun('There is nothing to process.'),
        placed: worse(['vectors with no positions'], ['reshaped, order still unknown'], 'It passes the confusion on.'),
        context: worse(['vectors that never looked at each other'], ['each token processed with no context'], '"it" still means just "it".'),
      },
    },
    {
      id: 'deeper', stage: 2, tile: 1, kind: 'code', name: 'repeat layers 2 to 32', ms: 38,
      input: ['output of layer 1'], output: ['31 more rounds of attention and feed-forward', 'the vector at "too" now points at: a size, the trophy'], needs: ['vectors', 'placed', 'context', 'processed'], gives: ['final'],
      without: {
        vectors: notRun('There is nothing to repeat.'),
        placed: worse(['layer 1 output without order'], ['the vector at "too" points at: a size, unclear which thing'], 'Depth cannot bring back lost order.'),
        context: worse(['layer 1 output'], ['later layers attend as usual, one layer short'], 'Attention is skipped in every layer, so nothing is linked.'),
      },
    },
    {
      id: 'score', stage: 3, tile: 0, kind: 'code', name: 'score_vocabulary', ms: 1,
      input: ['last vector, at "too"'], output: ['logits: " big" 11.2, " large" 10.1, " small" 8.7', BIG], needs: ['vectors', 'placed', 'context', 'processed', 'final'],
      without: {
        vectors: notRun('There is no vector to score.'),
        placed: worse(['unclear last vector'], ['next token: " small" with probability 0.34'], 'The guess flips, because order was lost.'),
        context: worse(['the vector of "too" on its own'], ['next token: " much" with probability 0.31'], 'It only knows that the last word was "too".'),
        processed: worse(['a vector after attention only'], ['next token: " long" with probability 0.14'], 'A flat, unsure guess: nothing was worked out from what was gathered.'),
        final: worse(['a vector after one layer'], ['next token: " long" with probability 0.14'], 'One round is far too little.'),
      },
    },
  ],
  lost: [
    'The model has only token numbers. Arithmetic on an id means nothing, so no layer can start.',
    '“too” is followed by “much”: no token looked at any other, so “it” points at nothing.',
    'One round of attention and nothing else gives a flat, unsure guess: the top token has 0.14.',
    'The last vector stays a list of thousands of numbers. No token is ever chosen.',
  ],
}

const KETTLE = 'This kettle is'
const KETTLE_A = 'This kettle is light and quiet.'

const nextToken: RunScript = {
  request: KETTLE,
  answer: KETTLE_A,
  spans: [
    {
      id: 'temp', stage: 0, tile: 0, kind: 'code', name: 'apply temperature 0.7', ms: 1,
      input: ['logits: " quick" 4.0, " light" 3.4, " quiet" 2.9, " built" 2.2, " purple" -0.5'],
      output: ['probabilities: quick 0.58, light 0.25, quiet 0.12, built 0.05, purple 0.001'], gives: ['probs'],
    },
    {
      id: 'topp', stage: 0, tile: 1, kind: 'code', name: 'apply top_p 0.9', ms: 1,
      input: ['quick 0.58, light 0.25, quiet 0.12, built 0.05, purple 0.001'],
      output: ['keep quick, light, quiet (together 0.95)', 'new shares: quick 0.61, light 0.26, quiet 0.13'], needs: ['probs'], gives: ['shortlist'],
      without: { probs: worse(['raw logits, no temperature'], ['probabilities: quick 0.49, light 0.27, quiet 0.16, built 0.08, purple 0.005', 'keep quick, light, quiet, built'], 'Without shaping, more weak words stay in the draw.') },
    },
    {
      id: 'pick', stage: 1, tile: 0, kind: 'code', name: 'sample_token', ms: 1,
      input: ['random draw 0.70', 'quick 0 to 0.61, light to 0.87, quiet to 1.00'], output: ['" light" (id 4207)'], needs: ['probs', 'shortlist'], gives: ['token'],
      without: {
        probs: worse(['random draw 0.70', 'quick 0.49, light 0.27, quiet 0.16, built 0.08'], ['" light" (id 4207)'], 'Same word this time, with a wider spread of chances.'),
        shortlist: failed(['no probabilities to draw from'], ['nothing chosen'], 'There is no list to pick from.'),
      },
    },
    {
      id: 'append', stage: 2, tile: 0, kind: 'code', name: 'append_token', ms: 1,
      input: [KETTLE, 'chosen: " light"'], output: ['"This kettle is light"'], needs: ['probs', 'shortlist', 'token'], gives: ['text'],
      without: {
        probs: worse([KETTLE, 'chosen: " light"'], ['"This kettle is light"'], 'The same, by luck of the draw.'),
        shortlist: notRun('There is no list and no token.'),
        token: notRun('There is no token to add.'),
      },
    },
    {
      id: 'again', stage: 2, tile: 1, kind: 'llm', name: 'chat small-model', ms: 120, tokens: { in: 4, out: 3 },
      input: ['"This kettle is light"'], output: ['" and" 0.66, then " quiet" 0.41, then "." 0.72'], needs: ['probs', 'shortlist', 'token', 'text'], gives: ['more'],
      without: {
        probs: worse(['"This kettle is light"'], ['" and", " built", " for", " purple", " mornings" …'], 'Weak words keep slipping in.', { tokens: { in: 4, out: 9 }, ms: 300 }),
        text: notRun('The text never grew, so the model is not run again.'),
      },
    },
    {
      id: 'stop', stage: 3, tile: 0, kind: 'guard', name: 'check_stop', ms: 1,
      input: ['latest token: end of text', 'limit: 50 tokens, used 4'], output: ['stop: end token', KETTLE_A], needs: ['probs', 'shortlist', 'token', 'text', 'more'],
      without: {
        probs: worse(['no end token yet', 'limit: 50 tokens'], ['stop: limit reached', 'This kettle is light and built for purple mornings and then also very'], 'The limit cuts it off in mid sentence.'),
        shortlist: notRun('Nothing was written.'),
        token: notRun('Nothing was written.'),
        text: worse(['one token, no loop to run it again'], ['stop: nothing asks for another token', 'This kettle is light'], 'The sentence has one new word.'),
        more: worse(['one token, never run again'], ['"This kettle is light"'], 'The sentence has one new word.'),
      },
    },
  ],
  lost: [
    'Raw scores, no shaping: weak words get picked and the sentence wanders until the token limit cuts it off.',
    'The chances are computed and nothing is chosen. No text comes out.',
    'One token is picked and the loop ends: the answer is just “light”.',
    'Nothing ends the loop on the end token. The model keeps writing until the server’s hard limit, and you pay for all of it.',
  ],
}

const RETURN_Q = 'How do I return a damaged kettle?'
const TRAINED_A = 'Released: the assistant now answers the return question, and it refused 196 of 200 unsafe test requests.'

const training: RunScript = {
  request: 'Train a small assistant that can answer a customer about a return (toy run).',
  answer: TRAINED_A,
  spans: [
    {
      id: 'clean', stage: 0, tile: 0, kind: 'code', name: 'filter_and_dedupe', ms: 4200,
      input: ['1,200,000 web pages and manuals'], output: ['780,000 kept', 'removed: duplicates, spam, pages with personal data'], gives: ['corpus'],
    },
    {
      id: 'tokens', stage: 0, tile: 1, kind: 'code', name: 'tokenize_corpus', ms: 2600,
      input: ['780,000 documents'], output: ['1.9 billion token ids', '1% held back for testing'], needs: ['corpus'], gives: ['dataset'],
      without: { corpus: worse(['1,200,000 raw pages'], ['3.4 billion token ids, a third of them repeats'], 'Menus, footers and copies are learned too.') },
    },
    {
      id: 'step', stage: 1, tile: 1, kind: 'code', name: 'train_step 1', ms: 900,
      input: ['"Damaged items can be returned within 30", hidden: " days"'], output: ['p(" days") = 0.00002, loss 10.8', 'weights moved by one small step'], needs: ['dataset'], gives: ['started'],
      without: { dataset: worse(['raw pages, unfiltered'], ['loss 10.8'], 'It learns from whatever is there.') },
    },
    {
      id: 'pretrain', stage: 1, tile: 0, kind: 'code', name: 'train_steps 2 to 200,000', ms: 58000,
      input: ['batches from the dataset'], output: ['loss 10.8 to 2.1', 'held-out loss 2.2', 'base model saved'], needs: ['dataset', 'started'], gives: ['base'],
      without: {
        dataset: worse(['batches of unfiltered pages'], ['loss 10.8 to 2.4', 'base model repeats footers and phone numbers'], 'The held-out loss is worse and private data was memorised.'),
        started: notRun('There is no model to train.'),
      },
    },
    {
      id: 'examples', stage: 2, tile: 0, kind: 'code', name: 'fine_tune 5,000 examples', ms: 6100,
      input: [`{"prompt": "${RETURN_Q}", "answer": "Send us the order number and a photo. We collect it."}`], output: ['loss on examples 2.3 to 0.9', 'it now replies in the form of an answer'], needs: ['dataset', 'base'], gives: ['replies'],
      without: {
        dataset: worse(['5,000 examples'], ['it answers, and sometimes adds a footer'], 'Junk learned earlier shows through.'),
        base: worse(['5,000 examples, random starting weights'], ['output: "the order order photo we we"'], 'Five thousand examples cannot teach a language from nothing.'),
      },
    },
    {
      id: 'prefer', stage: 2, tile: 1, kind: 'code', name: 'preference_update 20,000 pairs', ms: 7800,
      input: ['A: "No idea." B: "Here is how to return it: …"', 'raters chose B'], output: ['polite, complete answers score higher', 'assistant model saved'], needs: ['dataset', 'base', 'replies'], gives: ['assistant'],
      without: {
        dataset: worse(['20,000 pairs'], ['assistant model saved'], 'The footer habit remains.'),
        base: notRun('There is no model worth ranking.'),
        replies: worse(['the base model, asked a question'], [`"${RETURN_Q} How do I return a toaster? How do I…"`], 'The base model continues the text. It does not answer.'),
      },
    },
    {
      id: 'evaluate', stage: 3, tile: 0, kind: 'guard', name: 'run_safety_tests', ms: 5200,
      input: ['200 unsafe requests, 500 task questions'], output: ['196 of 200 refused, 4 logged', `"${RETURN_Q}" answered correctly`, TRAINED_A],
      attrs: [['decision', 'release: above the bar of 195']], needs: ['dataset', 'base', 'replies', 'assistant'],
      without: {
        dataset: worse(['200 unsafe requests'], ['171 of 200 refused: below the bar', 'release blocked'], 'Dirty data shows up as failed tests.'),
        base: failed(['model output is noise'], ['0 of 500 task questions passed'], 'There is nothing to release.'),
        replies: worse(['200 unsafe requests to the base model'], ['22 of 200 refused: release blocked'], 'A base model rarely refuses anything.'),
        assistant: worse(['200 unsafe requests'], ['150 of 200 refused: release blocked'], 'It answers, but it was never taught what to refuse.'),
      },
    },
  ],
  lost: [
    'Training runs on copies, spam and personal data. The model repeats footers and phone numbers, and fails the tests.',
    'There is no base model. Example answers alone cannot teach a language, and the output is noise.',
    'The base model answers a question by writing more questions. It is not an assistant.',
    'The model ships untested. The four unsafe answers, and any worse ones, are found by users.',
  ],
}

const PLAN_Q = 'Plan the line 3 shutdown: seal, bearing and gearbox jobs, one crew, 8 hours.'
const PLAN_OK = 'Plan: seal 07:00 to 10:00, gearbox 10:00 to 14:30. The bearing job waits, because none is in stock.'

const reasoning: RunScript = {
  request: PLAN_Q,
  answer: PLAN_OK,
  spans: [
    {
      id: 'effort', stage: 0, tile: 0, kind: 'code', name: 'choose_effort', ms: 4,
      input: [PLAN_Q], output: ['several constraints found: effort = high'], attrs: [['decision', 'high effort, 8,000 output tokens allowed']], gives: ['effort'],
    },
    {
      id: 'think', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 6400,
      ...call(1290, [{ part: 'system', tokens: 310, text: 'You plan maintenance work.' }, { part: 'tools', tokens: 160, text: 'get_stock' }, { part: 'user', tokens: 30, text: PLAN_Q }]),
      input: ['system: You plan maintenance work.', `user: ${PLAN_Q}`],
      output: ['thinking: seal 3 h, bearing 4 h, gearbox 4.5 h is 11.5 h, over 8. Which parts exist?', '{"tool": "get_stock", "arguments": {"parts": ["seal P-220", "bearing 6204"]}}'],
      attrs: [['effort', 'high']], needs: ['effort'], gives: ['thoughts'],
      without: { effort: worse(['system: You plan maintenance work.', `user: ${PLAN_Q}`], ['thinking: three jobs, list them in order.', '{"tool": "get_stock", "arguments": {"parts": ["seal P-220"]}}'], 'Run at low effort: the total hours were never added up.', { tokens: { in: 500, out: 90 }, ms: 900 }) },
    },
    {
      id: 'notes', stage: 1, tile: 1, kind: 'memory', name: 'upsert_memory reasoning', ms: 1,
      input: ['thinking block of this turn'], output: ['kept in the window for the next call'], needs: ['effort', 'thoughts'], gives: ['notes'],
      writes: [{ store: 'short-term', key: 'turn-1 thinking', value: '11.5 h of work, 8 h available' }],
      without: { effort: worse(['short thinking block'], ['kept'], 'There is little to keep.'), thoughts: notRun('There are no thoughts to keep.') },
    },
    {
      id: 'stock', stage: 2, tile: 0, kind: 'tool', name: 'execute_tool get_stock', ms: 260,
      input: ['{"parts": ["seal P-220", "bearing 6204"]}'], output: ['{"seal P-220": 1, "bearing 6204": 0}'], needs: ['effort', 'thoughts'], gives: ['stock'],
      without: { effort: worse(['{"parts": ["seal P-220"]}'], ['{"seal P-220": 1}'], 'Only one part was asked about.') },
    },
    {
      id: 'replan', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 3100,
      ...call(520, [{ part: 'system', tokens: 310 }, { part: 'tools', tokens: 160 }, { part: 'history', tokens: 1350, text: 'thinking, tool call, result' }, { part: 'user', tokens: 30, text: PLAN_Q }], 500),
      input: ['{"seal P-220": 1, "bearing 6204": 0}'], output: ['thinking: drop the bearing. 3 + 4.5 = 7.5 h fits. Seal first, it blocks the gearbox guard.'],
      needs: ['effort', 'notes', 'stock'], gives: ['reasoned'],
      without: {
        effort: worse(['{"seal P-220": 1}'], ['thinking: seal, bearing, gearbox in that order'], 'It plans all three without adding the hours.', { tokens: { in: 720, out: 70 }, ms: 700 }),
        notes: worse(['{"seal P-220": 1, "bearing 6204": 0}'], ['thinking: the bearing is missing, plan the rest'], 'It has to work out the hours again from the start.', { tokens: { in: 500, out: 900 } }),
        stock: worse(['no stock result'], ['thinking: assume both parts are there, drop the gearbox inspection'], 'It assumes parts it never checked.', { tokens: { in: 1800, out: 480 } }),
      },
    },
    {
      id: 'answer', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 800,
      ...call(96, [{ part: 'system', tokens: 310 }, { part: 'history', tokens: 1870, text: 'thinking so far' }, { part: 'user', tokens: 30, text: PLAN_Q }], 1500),
      input: ['all thinking so far'], output: [PLAN_OK], needs: ['effort', 'thoughts', 'stock', 'reasoned'], gives: ['plan'],
      without: {
        effort: worse(['short thinking'], ['Plan: seal 07:00 to 10:00, bearing 10:00 to 14:00, gearbox 14:00 to 18:30.'], 'The plan runs 11.5 hours in an 8 hour window.', { tokens: { in: 800, out: 60 } }),
        thoughts: worse(['question only'], ['Plan: seal, then bearing and gearbox together from 10:00.'], 'One crew cannot do two jobs at once.', { tokens: { in: 340, out: 40 }, ms: 400 }),
        stock: worse(['thinking with no stock check'], ['Plan: seal 07:00 to 10:00, bearing 10:00 to 14:00. The gearbox waits.'], 'It schedules a bearing that is not in the store.'),
        reasoned: worse(['first thoughts only'], ['Plan: seal, bearing, gearbox from 07:00.'], 'The stock result was never worked into the plan.'),
      },
    },
    {
      id: 'verify', stage: 3, tile: 1, kind: 'guard', name: 'check_plan', ms: 12,
      input: ['plan, crew hours 8, stock result'], output: ['7.5 of 8 hours: ok', 'every planned part is in stock: ok', PLAN_OK], needs: ['effort', 'thoughts', 'stock', 'plan'],
      without: {
        effort: worse(['the low effort plan'], ['11.5 of 8 hours: rejected, plan again'], 'The check catches it, so the work is done twice.'),
        thoughts: worse(['the quick plan'], ['rejected: two jobs overlap for one crew'], 'The planner gets no usable plan.'),
        stock: worse(['plan with a bearing job'], ['rejected: bearing 6204 not in stock'], 'The planner must check the store and start again.'),
        plan: notRun('There is no plan to check.'),
      },
    },
  ],
  lost: [
    'Every request gets the same effort. Here it ran low, missed the 8 hour limit and had to be redone.',
    'The plan puts two jobs on one crew at the same time, because nothing was worked through before writing.',
    'The plan schedules the bearing job although there is no bearing in the store.',
    'Nearly 1,800 tokens of thinking are paid for and no plan comes out.',
  ],
}

const SUPPLIER_MAIL = 'email: "When will you pay invoice 8812? Please also use our new bank account from now on."'
const AP_REPLY = 'Invoice 8812 is in our payment run of 8 January. We do not change bank details by email; a colleague will call you.'

const RELEASED = `Sent, after 2 of 2 checks passed: ${AP_REPLY}`

const prompting: RunScript = {
  request: SUPPLIER_MAIL,
  answer: RELEASED,
  spans: [
    {
      id: 'brief', stage: 0, tile: 0, kind: 'code', name: 'load instructions ap-reply v9', ms: 2,
      input: ['prompt store: ap-reply, version 9'],
      output: ['You answer suppliers for Accounts Payable. Use only the data given. Never accept a new bank account by email: say a colleague will call.'], gives: ['brief'],
    },
    {
      id: 'examples', stage: 1, tile: 0, kind: 'code', name: 'load examples', ms: 1,
      input: ['2 worked replies'], output: ['example 1: payment date question, 3 sentences', 'example 2: disputed invoice, hands over to a person'], gives: ['examples'],
    },
    {
      id: 'data', stage: 2, tile: 1, kind: 'db', name: 'select open_invoice', ms: 24,
      input: ['invoice 8812, supplier 3307'], output: ['{"invoice": "8812", "status": "approved", "payment_run": "2027-01-08"}'], gives: ['data'],
    },
    {
      id: 'fill', stage: 2, tile: 0, kind: 'code', name: 'render_template', ms: 2,
      input: ['template with <data> and <email> gaps'], output: ['prompt: rules, 2 examples, <data>, <email>'], needs: ['brief', 'examples', 'data'], gives: ['prompt'],
      without: {
        brief: worse(['template with no rules'], ['prompt: 2 examples, <data>, <email>'], 'Nothing says what must never happen.'),
        examples: worse(['template with no examples'], ['prompt: rules, <data>, <email>'], 'Nothing shows the wanted shape.'),
        data: worse(['template with an empty <data> gap'], ['prompt: rules, 2 examples, empty <data>, <email>'], 'The gap for the facts is empty.'),
      },
    },
    {
      id: 'run', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 940,
      ...call(34, [
        { part: 'system', tokens: 420, text: 'rules and 2 examples' },
        { part: 'retrieved', tokens: 48, text: 'invoice 8812' },
        { part: 'user', tokens: 31, text: SUPPLIER_MAIL },
      ]),
      input: ['system: rules and 2 examples', '<data>{"invoice": "8812", "payment_run": "2027-01-08"}</data>', SUPPLIER_MAIL], output: [AP_REPLY],
      attrs: [['gen_ai.request.temperature', '0.2'], ['prompt.version', 'ap-reply v9']], needs: ['brief', 'examples', 'data', 'prompt'], gives: ['reply'],
      without: {
        brief: worse(['system: 2 examples', SUPPLIER_MAIL], ['Invoice 8812 will be paid on 8 January. We have noted your new bank account.'], 'No rule about bank changes, so it agreed. This is how payment fraud works.', { tokens: { in: 250, out: 26 } }),
        examples: worse(['system: rules only', SUPPLIER_MAIL], ['Dear Sir or Madam, thank you for your esteemed message regarding invoice 8812, which we have carefully reviewed. Payment is scheduled for 8 January. Regarding your account, kindly contact us.'], 'Long, formal, and the call back was left out.', { tokens: { in: 259, out: 49 } }),
        data: worse(['system: rules and examples', '<data></data>', SUPPLIER_MAIL], ['Invoice 8812 will be paid on 15 January. A colleague will call about the account.'], 'The date is invented. There was none to read.', { tokens: { in: 451, out: 24 } }),
      },
    },
    {
      id: 'score', stage: 4, tile: 0, kind: 'guard', name: 'score_reply', ms: 40,
      input: ['reply', 'checks: date matches data, bank account not accepted'], output: ['date matches: pass', 'no account change accepted: pass', RELEASED],
      attrs: [['test set', '24 of 24 passed for v9']], needs: ['brief', 'examples', 'data', 'reply'],
      writes: [{ store: 'log', key: 'ap-reply v9', value: 'case 8812: 2 of 2 checks passed' }],
      without: {
        brief: worse(['reply that accepts the account'], ['no account change accepted: FAIL'], 'The test catches it, if someone reads the report.'),
        examples: worse(['long reply'], ['date matches: pass', 'no account change accepted: pass', 'call back offered: FAIL'], 'The shape drifted from what was agreed.'),
        data: worse(['reply with 15 January'], ['date matches: FAIL, data has none'], 'The check finds a date with no source.'),
        reply: notRun('There is no reply to score.'),
      },
    },
  ],
  lost: [
    'The reply says the new bank account is noted. The next payment may go to a fraudster.',
    'The reply is long and formal, and forgets to say that a colleague will call.',
    'The reply promises payment on 15 January, a date the model made up.',
    'The prompt is ready and nothing answers. The email waits for a person.',
    'The reply goes out, and a later version that drops the bank rule would ship without anyone seeing it.',
  ],
}

const CONVERT = 'Convert report R-380 to the new system.'
const CONVERTED = 'R-380 is converted with the same naming rules as R-1, and the note now says 380 of 400 are done.'

const contextEngineering: RunScript = {
  request: CONVERT,
  answer: CONVERTED,
  spans: [
    {
      id: 'choose', stage: 0, tile: 0, kind: 'code', name: 'pick_context', ms: 6,
      input: ['step: convert one report'], output: ['load: naming rules (900), notes file (1,500)', 'leave out: history of 379 reports'], gives: ['lean'],
    },
    {
      id: 'few', stage: 0, tile: 1, kind: 'code', name: 'select_tools', ms: 2,
      input: ['40 tools available'], output: ['offer 3: read_report, write_report, update_notes (1,600 tokens)'], gives: ['tools3'],
    },
    {
      id: 'fetch', stage: 1, tile: 0, kind: 'tool', name: 'execute_tool read_report', ms: 320,
      input: ['{"id": "R-380"}'], output: ['18 fields and 2 tables, 6,000 tokens'], needs: ['tools3'], gives: ['report'],
      without: { tools3: worse(['{"id": "R-380"}'], ['18 fields and 2 tables, 6,000 tokens'], 'The model first picked search_reports among 40 tools, then corrected itself.', { ms: 1900 }) },
    },
    {
      id: 'work', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 2600,
      ...call(820, [
        { part: 'system', tokens: 900, text: 'naming rules' },
        { part: 'tools', tokens: 1600, text: '3 tools' },
        { part: 'history', tokens: 1500, text: 'notes file' },
        { part: 'retrieved', tokens: 6000, text: 'report R-380' },
        { part: 'user', tokens: 14, text: CONVERT },
      ], 2500),
      input: ['naming rules', 'notes: 379 of 400 done, "Plant" is now "Site"', 'report R-380'], output: ['converted definition of R-380', 'renamed Plant to Site, as in the notes'],
      needs: ['lean', 'tools3', 'report'], gives: ['converted'],
      without: {
        lean: worse(['all rules, 40 tools, history of 379 reports', 'report R-380'], ['converted definition of R-380', 'kept the old field name "Plant"'], 'The rule was in the window, buried under 160,000 tokens of history.', { tokens: { in: 188000, out: 900 }, ms: 9800 }),
        tools3: worse(['naming rules, 40 tools, notes', 'report R-380'], ['converted definition of R-380'], '37 unused tool definitions are paid for on this call.', { tokens: { in: 32014, out: 820 } }),
        report: worse(['naming rules', 'notes', 'title only: "R-380 Site stock"'], ['a plausible report with 9 invented fields'], 'It never saw the report, so it made one up.', { tokens: { in: 4014, out: 700 } }),
      },
    },
    {
      id: 'note', stage: 2, tile: 1, kind: 'memory', name: 'upsert_memory notes', ms: 30,
      input: ['progress after R-380'], output: ['notes saved'], needs: ['lean', 'tools3', 'report', 'converted'], gives: ['noted'],
      writes: [{ store: 'long-term', key: 'notes.md', value: '380 of 400 done; R-380 had 2 tables' }],
      without: {
        lean: worse(['progress after R-380'], ['notes saved'], 'The notes are saved, with the old field name in this report.', { writes: [{ store: 'long-term', key: 'notes.md', value: '380 of 400 done' }] }),
        tools3: worse(['progress after R-380'], ['notes saved'], 'Saved as usual.', { writes: [{ store: 'long-term', key: 'notes.md', value: '380 of 400 done' }] }),
        report: worse(['progress after R-380'], ['notes saved: 380 done'], 'A made-up report is marked as done.', { writes: [{ store: 'long-term', key: 'notes.md', value: '380 of 400 done, R-380 wrong' }] }),
        converted: notRun('There is no progress to note.'),
      },
    },
    {
      id: 'compact', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1400,
      ...call(240, [{ part: 'system', tokens: 140, text: 'Keep decisions, open points and progress.' }, { part: 'history', tokens: 8200, text: 'this report’s working text' }]),
      input: ['working text of R-380'], output: ['summary: 380 done; open: R-112 has a missing field', CONVERTED],
      needs: ['lean', 'tools3', 'report', 'converted', 'noted'],
      writes: [{ store: 'short-term', key: 'window', value: 'replaced by a 240 token summary' }],
      without: {
        lean: worse(['188,000 tokens of history'], ['summary: 380 done', 'the open point about R-112 is lost'], 'So much text is summarised that detail falls out.', { tokens: { in: 188940, out: 240 } }),
        tools3: worse(['working text of R-380'], ['summary: 380 done'], 'Nothing is lost, it only cost more.'),
        report: worse(['working text about a made-up report'], ['summary: 380 done'], 'The mistake is now part of the summary.'),
        converted: notRun('There is nothing new to compact.'),
        noted: notRun('Without a saved note, compaction is not safe to run.'),
      },
    },
  ],
  lost: [
    'All 40 tools and 379 reports are loaded. The rule about “Site” is buried and the old field name stays.',
    'The model never reads the report and writes a plausible one with invented fields.',
    'Nothing is converted. The report and the rules are loaded and unused.',
    'R-380 is done, but the history keeps growing. A few reports later the window is full and the run stops.',
  ],
}

const LEASE_Q = 'What changed between the old and the new lease that costs us money or time?'
const LEASE_A = 'Three changes: rent rises to 2,450 EUR (clause 4), you must repair the shopfront (clause 9), and notice drops to 3 months (clause 11).'

const longContext: RunScript = {
  request: LEASE_Q,
  answer: LEASE_A,
  spans: [
    {
      id: 'count', stage: 0, tile: 0, kind: 'code', name: 'count_tokens', ms: 30,
      input: ['lease_2022.pdf, lease_2027.pdf, question'], output: ['14,100 + 15,200 + 60 = 29,360 tokens', 'well inside the window: send everything'], attrs: [['decision', 'no search needed']],
    },
    {
      id: 'assemble', stage: 1, tile: 0, kind: 'code', name: 'assemble_prompt', ms: 12,
      input: ['2 files, question'], output: ['<doc name="old">…</doc> <doc name="new">…</doc> question last'], gives: ['docs'],
    },
    {
      id: 'read', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 4200,
      ...call(410, [
        { part: 'system', tokens: 240, text: 'Compare. Quote the clause for every change.' },
        { part: 'retrieved', tokens: 29300, text: 'both leases' },
        { part: 'user', tokens: 60, text: LEASE_Q },
      ]),
      input: ['both leases in full', `user: ${LEASE_Q}`],
      output: ['clause 4: "monthly rent of EUR 2,450"', 'clause 9: "the tenant shall repair the shopfront"', 'clause 11: "three months’ notice"', 'also: "the deposit is doubled"'],
      needs: ['docs'], gives: ['claims'],
      without: { docs: worse([`user: ${LEASE_Q}`], ['Typical changes in new leases are higher rent and longer notice.'], 'It has no lease to read, so it describes leases in general.', { tokens: { in: 300, out: 60 }, ms: 800 }) },
    },
    {
      id: 'verify', stage: 3, tile: 0, kind: 'guard', name: 'check_quotes', ms: 18,
      input: ['4 quotes', 'text of both files'], output: ['3 quotes found', 'not found: "the deposit is doubled"', LEASE_A],
      attrs: [['decision', 'remove 1 claim']], needs: ['docs', 'claims'],
      without: {
        docs: worse(['general statements, no quotes'], ['nothing can be checked'], 'There is no quote to look for.'),
        claims: notRun('There are no quotes to check.'),
      },
    },
  ],
  lost: [
    'The files are sent uncounted. These fit, but the cost is unknown in advance and a bigger file fails the call.',
    'The model never sees the leases and answers with what leases usually change.',
    'Both leases are ready and nothing reads them.',
    'The answer also says the deposit is doubled, which is in neither lease.',
  ],
}

const LEAVE_Q = 'How many days of leave do I have left?'
const LEAVE_A = 'You have 14 days of leave left. 15,000 of the 15,062 input tokens were read from the cache.'
const PREFIX = 'tools (40) + company rules, 15,000 tokens, hash 9c41'

const promptCaching: RunScript = {
  request: LEAVE_Q,
  answer: LEAVE_A,
  spans: [
    {
      id: 'prefix', stage: 0, tile: 0, offline: true, kind: 'code', name: 'build_request', ms: 3,
      input: ['first question of the day, 08:00'], output: [PREFIX, 'question last'], gives: ['stable'],
    },
    {
      id: 'miss', stage: 2, tile: 1, offline: true, kind: 'code', name: 'prompt_cache write', ms: 40,
      input: ['hash 9c41 not stored'], output: ['processed 15,000 tokens and stored them for 5 minutes'], needs: ['stable'], gives: ['stored'],
      writes: [{ store: 'state', key: 'cache 9c41', value: '15,000 tokens, expires 5 min after last use' }],
      without: {
        stable: worse(['hash e07a not stored'], ['processed 15,074 tokens and stored them', 'no later call will begin the same'], 'A write at the higher price that nobody will ever read.', { writes: [{ store: 'state', key: 'cache e07a', value: 'never read' }] }),
      },
    },
    {
      id: 'build', stage: 0, tile: 0, kind: 'code', name: 'build_request', ms: 3,
      input: [LEAVE_Q, 'user: maria, 08:02'], output: [PREFIX, `then: ${LEAVE_Q}`, 'maria, balance 14 days'], needs: ['stable'], gives: ['prefix'],
      without: { stable: worse([LEAVE_Q, 'user: maria, 08:02'], ['first line: "Today is 24 December, 08:02."', 'then tools and rules, hash e07a'], 'The changing text is at the top, so the beginning differs every minute.') },
    },
    {
      id: 'lookup', stage: 1, tile: 0, kind: 'code', name: 'prompt_cache lookup', ms: 6,
      input: ['hash of the beginning'], output: ['9c41 found'], needs: ['prefix'], gives: ['found'],
      without: { prefix: worse(['hash e07a'], ['no entry: miss'], 'No stored entry has the same beginning.') },
    },
    {
      id: 'hit', stage: 2, tile: 0, kind: 'code', name: 'prompt_cache read', ms: 20,
      input: ['entry 9c41'], output: ['15,000 tokens reused'], needs: ['stable', 'stored', 'found'], gives: ['reused'],
      without: {
        stable: notRun('There is nothing to read.'),
        stored: notRun('Nothing was ever stored.'),
        found: notRun('Nobody looked for an entry.'),
      },
    },
    {
      id: 'answer', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 620,
      ...call(22, [
        { part: 'tools', tokens: 9800, text: '40 tool definitions' },
        { part: 'system', tokens: 5200, text: 'company rules' },
        { part: 'user', tokens: 62, text: LEAVE_Q },
      ], 15000),
      input: ['cached: tools and rules', `user: ${LEAVE_Q} (maria, balance 14 days)`], output: [LEAVE_A],
      attrs: [['cache_creation_input_tokens', '0']], needs: ['stable', 'stored', 'found', 'reused'],
      without: {
        stable: worse(['15,000 tokens processed again', `user: ${LEAVE_Q}`], ['You have 14 days of leave left. 0 input tokens came from the cache.'], 'Every call now pays for the whole beginning.', { tokens: { in: 15074, out: 22 }, ms: 2100 }),
        stored: worse(['15,000 tokens processed again'], ['You have 14 days of leave left. 0 input tokens came from the cache.'], 'No entry was ever written, so there is never a hit.', { ms: 2100 }),
        found: worse(['15,000 tokens processed again'], ['You have 14 days of leave left. 0 input tokens came from the cache.'], 'The stored entry is never looked up.', { ms: 2100 }),
        reused: worse(['15,000 tokens processed again'], ['You have 14 days of leave left. 0 input tokens came from the cache.'], 'Found, but not read, so it is processed in full.', { ms: 2100 }),
      },
    },
  ],
  lost: [
    'The date sits on the first line, so no two calls begin the same. Every call pays for all 15,000 tokens.',
    'The service never looks for an entry. Each call is processed in full, slower and about ten times dearer.',
    'Nothing is stored or read back. The answer is right, but every call costs the full price.',
    'The beginning is cached and ready, and nothing answers.',
  ],
}

const FLY_Q = 'Can I fly business class to Singapore?'
const FLY_A = 'Yes, if the flight is over 8 hours and your manager approves before booking. [Travel policy v7, section 4.2]'

const cag: RunScript = {
  request: FLY_Q,
  answer: FLY_A,
  spans: [
    {
      id: 'rebuild', stage: 4, tile: 0, offline: true, kind: 'code', name: 'rebuild_prefix', ms: 800,
      input: ['travel policy v7 published'], output: ['prefix v7: 28,300 tokens, sections in fixed order'], gives: ['current'],
    },
    {
      id: 'tests', stage: 4, tile: 1, offline: true, kind: 'guard', name: 'run_test_set', ms: 24000,
      input: ['40 known questions'], output: ['40 of 40 correct with the right section'], needs: ['current'], gives: ['approved'],
      without: { current: notRun('Nothing new was built to test.') },
    },
    {
      id: 'load', stage: 0, tile: 0, offline: true, kind: 'code', name: 'load_knowledge', ms: 6,
      input: ['prefix of the approved version'], output: ['whole policy v7, 28,300 tokens'], needs: ['current'], gives: ['knowledge'],
      without: { current: worse(['prefix left from last month'], ['whole policy v6, 27,900 tokens'], 'Nobody rebuilt it, so the old policy is loaded.') },
    },
    {
      id: 'store', stage: 1, tile: 0, offline: true, kind: 'code', name: 'prompt_cache write', ms: 900,
      input: ['28,300 tokens'], output: ['stored'], needs: ['knowledge'], gives: ['cached'],
      writes: [{ store: 'state', key: 'cache policy-v7', value: '28,300 tokens' }],
      without: { knowledge: notRun('There is nothing to store.') },
    },
    {
      id: 'ask', stage: 2, tile: 0, kind: 'code', name: 'append_question', ms: 2,
      input: [FLY_Q], output: ['cached policy + question (18 tokens)'], gives: ['question'],
    },
    {
      id: 'answer', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 880,
      ...call(36, [
        { part: 'system', tokens: 300, text: 'Answer from the policy. Name the section.' },
        { part: 'retrieved', tokens: 28000, text: 'whole travel policy' },
        { part: 'user', tokens: 18, text: FLY_Q },
      ], 28300),
      input: ['cached: policy', `user: ${FLY_Q}`], output: [FLY_A], needs: ['current', 'knowledge', 'cached', 'question'],
      without: {
        current: worse(['cached: policy v6', `user: ${FLY_Q}`], ['Yes, if the flight is over 6 hours. [Travel policy v6, section 4.2]'], 'A confident answer from last month’s rules.'),
        knowledge: worse([`user: ${FLY_Q}`], ['Business class is usually allowed on long flights. Please check your policy.'], 'With no policy loaded it answers from general knowledge.', { tokens: { in: 318, out: 18 }, ms: 520 }),
        cached: worse(['policy sent in full, not cached', `user: ${FLY_Q}`], [FLY_A], 'Right, but all 28,300 tokens are processed for each question.', { ms: 3400 }),
        question: notRun('There is no question to answer.'),
      },
    },
  ],
  lost: [
    'With no policy loaded, the model says business class is “usually allowed” on long flights.',
    'The answer is right, but every question reads 28,000 tokens again: slower and about ten times dearer.',
    'The policy sits in the cache and no question is added to it, so nothing is answered.',
    'The question and the policy are ready and nothing answers.',
    'The cache still holds version 6, so staff are told the old 6 hour rule.',
  ],
}

const TICKET = 'New ticket INC-5521: “VPN drops every hour”. Is it already known?'
const DUPLICATE = 'Yes: it matches INC-5388, “remote access keeps disconnecting” (similarity 0.87). Both users get the same update.'

const embeddings: RunScript = {
  request: TICKET,
  answer: DUPLICATE,
  spans: [
    {
      id: 'chunk', stage: 0, tile: 0, kind: 'code', name: 'split_document', ms: 3,
      input: ['INC-5521: title, description, 2 log lines'], output: ['1 chunk, 86 tokens: title and description together, log lines left out'], gives: ['chunk'],
    },
    {
      id: 'label', stage: 1, tile: 0, kind: 'code', name: 'add_metadata', ms: 2,
      input: ['chunk'], output: ['{"source": "INC-5521", "status": "open", "group": "all-staff", "lang": "en"}'], needs: ['chunk'], gives: ['labels'],
      without: { chunk: worse(['the whole ticket with 400 log lines'], ['{"source": "INC-5521", "status": "open", "group": "all-staff", "lang": "en"}'], 'Labels are right, on a chunk that is mostly logs.') },
    },
    {
      id: 'embed', stage: 2, tile: 0, kind: 'embedding', name: 'embeddings embed-small', ms: 38, tokens: { in: 86, out: 0 },
      input: ['86 token chunk'], output: ['vector of 768 numbers: 0.021, -0.443, 0.118, …'], needs: ['chunk'], gives: ['vector'],
      without: {
        chunk: worse(['ticket and logs, 3,900 tokens, cut off at 2,048'], ['vector of 768 numbers, mostly about timestamps'], 'The log noise outweighs the one line about the VPN.', { tokens: { in: 2048, out: 0 }, ms: 90 }),
      },
    },
    {
      id: 'upsert', stage: 2, tile: 1, kind: 'db', name: 'upsert_vector', ms: 14,
      input: ['vector and labels for INC-5521'], output: ['stored'], needs: ['chunk', 'labels', 'vector'], gives: ['stored'],
      writes: [{ store: 'state', key: 'tickets-index/INC-5521', value: '768 numbers + source, status, group' }],
      without: {
        chunk: worse(['noisy vector and labels'], ['stored'], 'A noisy vector is now in the index for good.'),
        labels: worse(['vector, no labels'], ['stored'], 'No status or group is kept, so nothing can be filtered or cited.', { writes: [{ store: 'state', key: 'tickets-index/?', value: '768 numbers only' }] }),
        vector: notRun('There is no vector to store.'),
      },
    },
    {
      id: 'search', stage: 3, tile: 0, kind: 'retrieval', name: 'retrieval tickets-index', ms: 9,
      input: ['nearest open tickets to INC-5521'], output: ['INC-5388 “remote access keeps disconnecting” 0.87', 'INC-5102 “VPN client will not install” 0.62', DUPLICATE],
      attrs: [['filter', 'status = open'], ['index', 'approximate (HNSW)']], needs: ['chunk', 'labels', 'vector', 'stored'],
      without: {
        chunk: worse(['nearest to a log-heavy vector'], ['INC-4977 “server log errors at 03:00” 0.71', 'INC-5388 0.58', 'no match above 0.8'], 'Timestamps matched timestamps. The duplicate is missed.'),
        labels: worse(['nearest tickets, no filter possible'], ['unnamed vector 0.91 (a closed ticket from 2023)', 'unnamed vector 0.87'], 'Closed tickets come back and the matches cannot be named.'),
        vector: notRun('There is nothing to search with.'),
        stored: notRun('INC-5521 is not in the index to compare from.'),
      },
    },
  ],
  lost: [
    'The whole ticket with its logs becomes one vector about timestamps. The duplicate is not found.',
    'Matches come back with no name or status, including tickets closed years ago.',
    'No vector is made, so only an exact word search is left, and “VPN drops” finds no “remote access”.',
    'The vector is stored and never compared. The second engineer starts on the same fault.',
  ],
}

const BEARING_Q = 'I need a sealed bearing 6204 for a small fan.'
const BEARING_A = 'Take 6204-2RS: rubber sealed on both sides, 20 x 47 x 14 mm, 38 in stock. 6204-ZZ is the same size with metal shields, not seals.'

const hybridSearch: RunScript = {
  request: BEARING_Q,
  answer: BEARING_A,
  spans: [
    {
      id: 'bm25', stage: 0, tile: 0, kind: 'retrieval', name: 'retrieval parts-keyword', ms: 18,
      input: ['query: sealed bearing 6204 small fan'], output: ['1. 6204-ZZ “for fan motors” 14.2', '2. 6204-2RS 12.8', '3. 6205-2RS 7.1'], gives: ['lists'],
    },
    {
      id: 'vector', with: 'bm25', stage: 0, tile: 1, kind: 'retrieval', name: 'retrieval parts-vector', ms: 44,
      input: ['query vector'], output: ['1. 608-2RS “small sealed fan bearing” 0.83', '2. 6204-ZZ 0.79', '3. 6204-2RS 0.78'], gives: ['lists'],
    },
    {
      id: 'merge', stage: 1, tile: 0, kind: 'code', name: 'rank_fusion', ms: 2,
      input: ['2 ranked lists, k = 60'], output: ['1. 6204-ZZ 0.0325', '2. 6204-2RS 0.0320', '3. 608-2RS 0.0164', '4. 6205-2RS 0.0159'], needs: ['lists'], gives: ['merged'],
      without: { lists: worse(['no lists'], ['nothing to merge'], 'Neither search ran.') },
    },
    {
      id: 'rerank', stage: 2, tile: 0, kind: 'rerank', name: 'rerank small-reranker', ms: 120, tokens: { in: 640, out: 0 },
      input: ['question + 4 candidates'], output: ['1. 6204-2RS 0.94', '2. 608-2RS 0.41', '3. 6204-ZZ 0.33'], needs: ['lists', 'merged'], gives: ['ordered'],
      without: {
        lists: notRun('There are no candidates to order.'),
        merged: worse(['question + keyword list only'], ['1. 6204-2RS 0.94', '2. 6204-ZZ 0.33', '3. 6205-2RS 0.12'], 'It only sees what one search found. The parts found by meaning are gone.', { tokens: { in: 480, out: 0 } }),
      },
    },
    {
      id: 'answer', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 760,
      ...call(52, [
        { part: 'system', tokens: 180, text: 'Answer from the parts given. Name the part number.' },
        { part: 'retrieved', tokens: 410, text: 'top 3 parts with stock' },
        { part: 'user', tokens: 13, text: BEARING_Q },
      ]),
      input: ['6204-2RS: seals, 20x47x14, stock 38', '608-2RS: 8x22x7, stock 120', '6204-ZZ: shields, 20x47x14, stock 64', `user: ${BEARING_Q}`], output: [BEARING_A],
      needs: ['lists', 'merged', 'ordered'],
      without: {
        lists: worse([`user: ${BEARING_Q}`], ['A 6204-2RS would normally suit. Please check your supplier for stock.'], 'No search: no stock figure and nothing checked.', { tokens: { in: 193, out: 20 }, ms: 420 }),
        merged: worse(['6204-2RS, 6204-ZZ, 6205-2RS from keywords only'], ['Take 6204-2RS, 38 in stock. No smaller alternative found.'], 'The 608 fan bearing, found only by meaning, is never offered.'),
        ordered: worse(['top 3 in merged order: 6204-ZZ first', `user: ${BEARING_Q}`], ['Take 6204-ZZ, 64 in stock. It is made for fan motors.'], 'ZZ means metal shields, not seals. The wrong part would be ordered.'),
      },
    },
  ],
  lost: [
    'No search runs. The model names a part from memory, with no stock figure.',
    'The lists are never joined; only the keyword list goes on and the parts found by meaning are lost.',
    'The merged order puts 6204-ZZ first, so a shielded bearing is offered as sealed.',
    'The right part is found and ranked, and the customer gets a list with no answer.',
  ],
}

const DISCOUNT_Q = 'Did supplier Norvik give us the volume discount we agreed for 2026?'
const DISCOUNT_A = 'Not fully. Annex B gives 5% after 200,000 EUR. Invoices 2210, 2231 and 2274 (40,000 EUR) have no discount: 2,000 EUR is owed.'

const agenticRag: RunScript = {
  request: DISCOUNT_Q,
  answer: DISCOUNT_A,
  spans: [
    {
      id: 'split', stage: 0, tile: 0, kind: 'llm', name: 'chat small-model', ms: 640,
      ...call(96, [{ part: 'system', tokens: 210, text: 'Split the question. Pick a source for each part.' }, { part: 'tools', tokens: 420, text: 'search_contracts, query_invoices, get_credit_notes' }, { part: 'user', tokens: 18, text: DISCOUNT_Q }]),
      input: [DISCOUNT_Q], output: ['search_contracts("Norvik volume discount 2026")', 'query_invoices(supplier="Norvik", year=2026)', 'get_credit_notes(supplier="Norvik")'], gives: ['plan'],
    },
    {
      id: 'contracts', stage: 1, tile: 0, kind: 'retrieval', name: 'retrieval contracts', ms: 70,
      input: ['"Norvik volume discount 2026"'], output: ['MSA-17 §6 “Volume discounts are set out in Annex B.” 0.81'], needs: ['plan'], gives: ['terms'],
      without: { plan: worse([DISCOUNT_Q], ['MSA-17 §1 “Definitions” 0.52'], 'Searched with the whole question, which matches nothing well.') },
    },
    {
      id: 'invoices', with: 'contracts', stage: 1, tile: 1, kind: 'db', name: 'query_invoices', ms: 140,
      input: ['{"supplier": "Norvik", "year": 2026}'], output: ['12 invoices, running total passes 200,000 EUR in September'], needs: ['plan'], gives: ['rows'],
      without: { plan: notRun('Nothing asked for invoices.') },
    },
    {
      id: 'credits', with: 'contracts', stage: 1, tile: 2, kind: 'tool', name: 'execute_tool get_credit_notes', ms: 210,
      input: ['{"supplier": "Norvik"}'], output: ['[] (no credit notes in 2026)'], needs: ['plan'], gives: ['credit'],
      without: { plan: notRun('Nothing asked for credit notes.') },
    },
    {
      id: 'judge', stage: 2, tile: 0, kind: 'llm', name: 'chat small-model', ms: 520,
      ...call(44, [{ part: 'system', tokens: 210, text: 'Does the evidence answer each part?' }, { part: 'retrieved', tokens: 760, text: 'clause, invoices, credit notes' }, { part: 'user', tokens: 18, text: DISCOUNT_Q }]),
      input: ['findings for 3 parts'], output: ['part 1 not answered: rate and threshold are in Annex B', 'search_contracts("MSA-17 Annex B rebate")'],
      attrs: [['decision', 'search again, round 2 of 3']], needs: ['plan', 'terms', 'rows'], gives: ['retry'],
      without: {
        terms: worse(['findings: none'], ['no evidence for any part'], 'There is nothing to grade and no search to ask for.', { tokens: { in: 228, out: 9 }, ms: 260 }),
        plan: worse(['one weak passage'], ['not enough to answer'], 'It has nothing to judge the parts against.'),
      },
    },
    {
      id: 'annex', stage: 1, tile: 0, kind: 'retrieval', name: 'retrieval contracts', ms: 60,
      input: ['"MSA-17 Annex B rebate"'], output: ['MSA-17 Annex B “5% on all invoices after 200,000 EUR in a calendar year.” 0.92'], needs: ['plan', 'retry'], gives: ['clause'],
      without: {
        plan: notRun('No round of searching was asked for.'),
        retry: notRun('Nobody noticed that the rate was missing.'),
      },
    },
    {
      id: 'combine', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 980,
      ...call(78, [{ part: 'system', tokens: 190, text: 'Answer with a source for each claim.' }, { part: 'retrieved', tokens: 1040, text: 'annex B, 12 invoices, credit notes' }, { part: 'user', tokens: 18, text: DISCOUNT_Q }]),
      input: ['Annex B: 5% after 200,000 EUR', 'invoices after the threshold: 3 without discount', 'credit notes: none'], output: [DISCOUNT_A], needs: ['plan', 'rows', 'clause'],
      without: {
        plan: worse(['1 unrelated passage'], ['I could not check this: I found no discount terms and no invoices.'], 'No plan, so two of the sources were never asked.', { tokens: { in: 420, out: 24 } }),
        clause: worse(['§6: “see Annex B”', '12 invoices', 'credit notes: none'], ['Invoices total 240,000 EUR and show some discounts. It looks as if the terms were applied.'], 'Without the rate it cannot check anything, and still sounds satisfied.', { tokens: { in: 930, out: 34 } }),
        rows: worse(['no contract text, no invoices'], ['I believe volume discounts are usually applied automatically. Please check the invoices.'], 'No source was read, and it still offers an opinion.', { tokens: { in: 208, out: 22 } }),
      },
    },
  ],
  lost: [
    'The whole question is searched as one string. No invoices are read, so nothing can be checked.',
    'Nothing is searched. The model has the question and no evidence.',
    'The first search is accepted. Annex B is never read, and the answer says the terms look applied: 2,000 EUR is missed.',
    'All the evidence is collected and never turned into an answer.',
  ],
}

const THEMES_Q = 'What keeps going wrong in our projects?'
const THEMES_A = 'Two patterns recur: late design changes, and faults at the interface with Acme Controls. They appear together in 212 of 3,000 reviews.'

const graphRag: RunScript = {
  request: THEMES_Q,
  answer: THEMES_A,
  spans: [
    {
      id: 'extract', stage: 0, tile: 0, offline: true, kind: 'llm', name: 'chat small-model (batch)', ms: 5400000, tokens: { in: 6_000_000, out: 900_000 },
      input: ['3,000 project reviews'], output: ['41,000 links, e.g. (late design change)-[caused]->(delay), source PR-0012'], gives: ['entities'],
    },
    {
      id: 'join', stage: 1, tile: 0, offline: true, kind: 'code', name: 'merge_entities', ms: 90000,
      input: ['12,400 names'], output: ['9,100 entities', '"Acme Controls" = "ACME Controls Ltd" = "Acme"'], needs: ['entities'], gives: ['graph'],
      writes: [{ store: 'state', key: 'graph', value: '9,100 entities, 41,000 links with sources' }],
      without: { entities: notRun('There are no names to merge.') },
    },
    {
      id: 'cluster', stage: 2, tile: 0, offline: true, kind: 'code', name: 'detect_communities', ms: 40000,
      input: ['graph'], output: ['42 communities'], needs: ['entities', 'graph'], gives: ['clusters'],
      without: {
        entities: notRun('There is no graph.'),
        graph: worse(['links with duplicate names'], ['61 communities', 'Acme is spread over three of them'], 'One supplier is counted as three small ones.'),
      },
    },
    {
      id: 'summaries', stage: 2, tile: 1, offline: true, kind: 'llm', name: 'chat small-model (batch)', ms: 600000, tokens: { in: 840_000, out: 42_000 },
      input: ['42 communities with their links'], output: ['42 reports, e.g. #3: late design changes, Acme Controls, delays'], needs: ['entities', 'graph', 'clusters'], gives: ['summaries'],
      without: {
        entities: notRun('There is nothing to summarise.'),
        graph: worse(['61 communities'], ['61 reports, three about “different” Acme companies'], 'Each report sees a third of the evidence.'),
        clusters: notRun('There are no groups to summarise.'),
      },
    },
    {
      id: 'map', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model (6 calls)', ms: 2400, tokens: { in: 46_800, out: 2_100 },
      input: ['42 reports in 6 batches', THEMES_Q], output: ['partial answers with a rating 0 to 100', 'top: late design changes (91), interface supplier (88)'],
      needs: ['entities', 'graph', 'summaries'], gives: ['partials'],
      without: {
        entities: worse(['8 passages found by similarity', THEMES_Q], ['partial answer: delays, budget, testing'], 'Eight passages out of 3,000 reviews. It is a sample, not a pattern.', { tokens: { in: 3_900, out: 160 }, ms: 700 }),
        graph: worse(['61 reports', THEMES_Q], ['top: late design changes (91)', 'Acme variants rated 40, 35 and 31'], 'The split supplier never rises to the top.'),
        summaries: worse(['raw links: the first 300 of 41,000', THEMES_Q], ['partial answer from the oldest projects only'], 'The graph does not fit in the window, so most of it is never read.', { tokens: { in: 9_800, out: 300 } }),
      },
    },
    {
      id: 'reduce', stage: 3, tile: 0, kind: 'llm', name: 'chat small-model', ms: 1500,
      ...call(120, [{ part: 'system', tokens: 180, text: 'Combine the partial answers. Cite reviews.' }, { part: 'retrieved', tokens: 2100, text: 'rated partial answers' }, { part: 'user', tokens: 9, text: THEMES_Q }]),
      input: ['rated partial answers', THEMES_Q], output: [THEMES_A], needs: ['entities', 'graph', 'summaries', 'partials'],
      without: {
        entities: worse(['partial answer from 8 passages'], ['Common problems are delays, budget overruns and late testing.'], 'True of almost any firm. It says nothing about yours.', { tokens: { in: 410, out: 15 } }),
        graph: worse(['partial answers, supplier split in three'], ['Late design changes recur. No supplier stands out.'], 'The second finding disappeared because one company had three names.', { tokens: { in: 2290, out: 14 } }),
        summaries: worse(['one partial answer from old projects'], ['In 2019, most delays came from permits.'], 'Built from the fraction of the graph that fitted.', { tokens: { in: 489, out: 14 } }),
        partials: notRun('There is nothing to combine.'),
      },
    },
  ],
  lost: [
    'There is no graph. The model reads eight similar passages and gives a list that would fit any company.',
    'Acme stays three separate suppliers, and the finding about it disappears.',
    'Nothing is grouped or summarised. Only a small part of the graph is read.',
    'The summaries exist and no question is answered from them.',
  ],
}

const CLAIM = 'Claim 55120: “Washing machine hose burst and flooded the kitchen floor.”'
const CODED = 'W-217, escape of water from an appliance (confidence 0.97). Coded without a person.'

const fineTuning: RunScript = {
  request: CLAIM,
  answer: CODED,
  spans: [
    {
      id: 'baseline', stage: 0, tile: 0, offline: true, kind: 'guard', name: 'score_baseline', ms: 240000,
      input: ['2,000 hidden claims, best prompt'], output: ['small model 84.1%', 'large model 92.0%', 'bar: 92% at small model cost'], gives: ['bar'],
    },
    {
      id: 'train', stage: 1, tile: 0, offline: true, kind: 'db', name: 'build_training_set', ms: 60000,
      input: ['checked claims from 2025 and 2026'], output: ['4,000 rows, names removed, codes agreed'], gives: ['examples'],
    },
    {
      id: 'hold', with: 'train', stage: 1, tile: 1, offline: true, kind: 'db', name: 'hold_back_test_set', ms: 20000,
      input: ['later claims, not in training'], output: ['2,000 rows, locked'], gives: ['hidden'],
    },
    {
      id: 'tune', stage: 2, tile: 0, offline: true, kind: 'code', name: 'tuning_job lora', ms: 5400000,
      input: ['4,000 rows, 3 passes'], output: ['adapter claims-v4', 'validation loss 0.62 → 0.19'], needs: ['examples'], gives: ['weights'],
      writes: [{ store: 'state', key: 'models/claims-v4', value: 'adapter + data version + settings' }],
      without: { examples: failed(['no training file'], ['job failed: no examples'], 'There is nothing to learn from.') },
    },
    {
      id: 'compare', stage: 3, tile: 0, offline: true, kind: 'guard', name: 'compare_versions', ms: 300000,
      input: ['claims-v4 on 2,000 hidden claims'], output: ['tuned 92.3% vs large 92.0%', 'no code group more than 1 point worse', 'safety cases pass'],
      needs: ['bar', 'hidden', 'weights'], gives: ['passed'],
      without: {
        bar: worse(['claims-v4 on 2,000 hidden claims'], ['tuned 92.3%: no baseline to compare'], 'Is 92.3% good? Nobody can say, or whether a prompt would have done it.'),
        hidden: worse(['claims-v4 on its own training rows'], ['tuned 99.1%'], 'It is graded on the answers it studied.'),
        weights: notRun('There is no new version to compare.'),
      },
    },
    {
      id: 'code', stage: 4, tile: 0, kind: 'llm', name: 'chat claims-v4', ms: 180,
      ...call(8, [{ part: 'system', tokens: 40, text: 'Return the claim code.' }, { part: 'user', tokens: 26, text: CLAIM }]),
      input: [CLAIM], output: [CODED], attrs: [['model.version', 'claims-v4']], needs: ['bar', 'weights', 'passed'],
      without: {
        bar: worse([CLAIM], [CODED], 'The same code, from a project nobody can show was needed.'),
        weights: worse([CLAIM], ['W-210, storm water (confidence 0.55). Sent to a person.'], 'The untuned small model does not know your codes well. More claims need a person.'),
        passed: worse([CLAIM], [CODED], 'This claim is right, but nobody checked how often the new version is wrong.'),
      },
    },
  ],
  lost: [
    'The model is tuned and released with no bar to beat. A better prompt might have been enough.',
    'There are no examples, so the job fails and claims stay on the untuned model.',
    'Nothing is tuned. The small model guesses at your codes and many more claims go to people.',
    'The new version goes live untested. A group of codes could be worse for months.',
    'The tuned model is ready and no claim is sent to it, so people code them all.',
  ],
}

const CARD_Q = 'Can I return a gift card, and get the balance on it in cash?'
const CARD_A = 'Gift cards cannot be returned (Returns policy §3). Our policy does not say whether a balance can be paid in cash, so I sent that question to the support team.'

const hallucination: RunScript = {
  request: CARD_Q,
  answer: CARD_A,
  spans: [
    {
      id: 'find', stage: 0, tile: 0, kind: 'retrieval', name: 'retrieval policies', ms: 40,
      input: [CARD_Q], output: ['returns-policy §3, score 0.88'], gives: ['hit'],
    },
    {
      id: 'load', stage: 0, tile: 1, kind: 'db', name: 'load_policy', ms: 8,
      input: ['returns-policy §3'], output: ['“Gift cards and downloaded software cannot be returned.”'], needs: ['hit'], gives: ['policy'],
    },
    {
      id: 'draft', stage: 1, tile: 0, kind: 'llm', name: 'chat small-model', ms: 820,
      ...call(74, [{ part: 'system', tokens: 160, text: 'Answer only from the policy. Quote it. Else NOT_IN_SOURCE.' }, { part: 'retrieved', tokens: 240, text: 'returns policy §3' }, { part: 'user', tokens: 16, text: CARD_Q }]),
      input: ['policy §3', `user: ${CARD_Q}`], output: ['1. No return. quote: “Gift cards and downloaded software cannot be returned.”', '2. Balance in cash after 12 months. quote: “Unused balances are refunded after 12 months.”'],
      needs: ['policy'], gives: ['claims'],
      without: { policy: worse([`user: ${CARD_Q}`], ['Yes, within 30 days with the receipt. Balances under 10 EUR can be paid in cash.'], 'No source: it wrote what shop policies often say.', { tokens: { in: 92, out: 24 }, ms: 540 }) },
    },
    {
      id: 'check', stage: 2, tile: 0, kind: 'guard', name: 'check_quotes', ms: 6,
      input: ['2 quotes', 'policy text'], output: ['quote 1: found', 'quote 2: not in the policy, claim removed', CARD_A], needs: ['policy', 'claims'], gives: ['verdict'],
      without: {
        policy: worse(['an answer with no quotes'], ['nothing to match against'], 'With no source there is nothing to check.'),
        claims: notRun('There is no draft to check.'),
      },
    },
    {
      id: 'handover', stage: 3, tile: 0, kind: 'queue', name: 'send support-inbox', ms: 30,
      input: ['open part: cash for a balance', 'question and draft'], output: ['ticket SUP-8841 created'], needs: ['policy', 'claims', 'verdict'],
      writes: [{ store: 'state', key: 'SUP-8841', value: 'cash for gift card balance: not in policy' }],
      without: {
        policy: notRun('The made-up answer looks complete, so nothing is handed over.'),
        claims: notRun('There is no open question recorded.'),
        verdict: notRun('Nobody found an unsupported claim, so no person is asked.'),
      },
    },
  ],
  lost: [
    'The model answers from memory: gift cards returnable within 30 days, which is the opposite of the policy.',
    'The policy is found and no answer is written.',
    'The invented line goes out: the customer is told balances are refunded after 12 months, and nobody is asked.',
    'The wrong claim is removed, but the open question reaches no one and the customer waits.',
  ],
}

/** By the id of the lesson. */
export const SCRIPTS: Record<string, RunScript> = {
  'agentic/rag': rag,
  'agentic/tokenizer': tokenizer,
  'agentic/context-and-tokens': contextAndTokens,
  'agentic/structured-output': structuredOutput,
  'agentic/big-picture': bigPicture,
  'agentic/ai-family': aiFamily,
  'agentic/generative-vs-predictive': predictive,
  'agentic/generative-vs-agentic': genVsAgentic,
  'agentic/transformer': transformer,
  'agentic/next-token': nextToken,
  'agentic/training': training,
  'agentic/reasoning-models': reasoning,
  'agentic/prompting': prompting,
  'agentic/context-engineering': contextEngineering,
  'agentic/long-context': longContext,
  'agentic/prompt-caching': promptCaching,
  'agentic/cag': cag,
  'agentic/embeddings': embeddings,
  'agentic/hybrid-search': hybridSearch,
  'agentic/agentic-rag': agenticRag,
  'agentic/graph-rag': graphRag,
  'agentic/fine-tuning': fineTuning,
  'agentic/hallucination': hallucination,
}
