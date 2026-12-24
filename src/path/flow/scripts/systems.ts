/**
 * The run of each whole design, on the reader's cloud. The calls are in the
 * vendor's own format (platforms/wire). What is handed from stage to stage, and
 * what goes wrong without a stage, is written for each design below. Names,
 * amounts, ids and times are illustrative.
 */
import { BLUEPRINTS } from '../../../blueprints/data'
import type { Kind } from '../../../explorer/types'
import { cloudOp } from '../../../platforms/wire'
import type { Cloud } from '../../../platforms/wire'
import type { FlowDef, PathLesson } from '../../tasks/types'
import type { RunScript, SpanDef, SpanKind, Without } from '../types'

/**
 * What one stage hands on, and how the whole job ends without it. `instead` is
 * what the next stage is given when the work carries on without this one; left
 * out, nothing after it can start. `ops` says which call each cloud part makes,
 * where it is not the usual one.
 */
type Step = [out: string, lost: string, instead?: string, ops?: string]
type Run = [request: string, answer: string, ...steps: Step[]]

const RUNS: Record<string, Run> = {}

/** The span kind, the usual time in ms and the usual call of each cloud part. */
const PARTS: Partial<Record<Kind, [SpanKind, number, string]>> = {
  iam: ['guard', 40, 'read'],
  lb: ['http', 8, 'read'],
  cdn: ['http', 6, 'read'],
  apigw: ['http', 25, 'read'],
  run: ['code', 90, 'read'],
  functions: ['code', 120, 'read'],
  gke: ['code', 60, 'read'],
  storage: ['db', 60, 'read'],
  sql: ['db', 18, 'read'],
  firestore: ['db', 15, 'read'],
  memorystore: ['memory', 3, 'read'],
  bigquery: ['db', 1800, 'read'],
  pubsub: ['queue', 30, 'write'],
  tasks: ['queue', 35, 'write'],
  workflows: ['code', 80, 'read'],
  secret: ['http', 20, 'read'],
  gemini: ['llm', 1400, 'read'],
  embeddings: ['embedding', 40, 'read'],
  vectorsearch: ['retrieval', 35, 'read'],
  agent: ['agent', 700, 'read'],
  docai: ['tool', 2600, 'read'],
}

/** A service proving who it is, which the simulators have no sample call for. */
const IDENTITY: Record<Cloud, [wire: string[], code: string]> = {
  gcp: [['POST /v1/token HTTP/1.1', 'Host: sts.googleapis.com'], '200 OK  Short-lived token issued'],
  aws: [['POST / HTTP/1.1  Action=AssumeRoleWithWebIdentity', 'Host: sts.amazonaws.com'], '200 OK  Temporary credentials issued'],
  azure: [['POST /TENANT_ID/oauth2/v2.0/token HTTP/1.1', 'Host: login.microsoftonline.com'], '200 OK  Access token issued'],
}

const PEOPLE = /review|officer|worker|approval|owner|team/i

/** Parts that run the design’s own code: the sample’s host is real, its path is not about this job. */
const OWN: Kind[] = ['lb', 'cdn', 'apigw', 'run', 'functions', 'gke']

/** How the pieces that are not cloud services are reached. */
function reach(name: string): string {
  if (/SAP API|Released SAP API|credit memo/.test(name)) return 'HTTPS to a released SAP API, with a token of a limited user'
  if (/SAP EWM API/.test(name)) return 'HTTPS to an SAP EWM API, with a token of a limited user'
  if (/ION API/.test(name)) return 'HTTPS through the Infor ION API gateway, with an OAuth 2.0 token'
  if (/Data Lake/.test(name)) return 'Read from the Infor Data Lake: only objects added since the last read'
  if (/Infor ION/.test(name)) return 'Infor ION: a Business Object Document (BOD) moves along its data flow'
  if (/SAP (HR system )?events|SAP event|Event Mesh|ABAP SDK/.test(name)) return 'SAP raises a business event that carries the key of the object'
  if (/replication|Connector|migration cockpit|ECC|exports/.test(name)) return `Run of: ${name}`
  if (PEOPLE.test(name)) return `Work list of: ${name}`
  return `Call to: ${name}`
}

/** The first lines of a sample request: enough to see which API is called. */
function wireOf(cloud: Cloud, kind: Kind, op: string, request: string, answer: string, id: string, stage: string): { wire: string[]; code: string; what: string; note?: string } {
  if (kind === 'iam') {
    const [wire, code] = IDENTITY[cloud]
    return { wire, code, what: 'Get a short-lived token' }
  }
  const got = cloudOp(cloud, kind, op)?.({ question: request, answer, file: `incoming/${id}.pdf` })
  if (!got) return { wire: ['HTTPS'], code: '200 OK', what: 'Call the service' }
  if (got.family === 'sql') {
    const write = op === 'write'
    return { wire: [write ? 'SQL over TLS: a parameterised INSERT that is safe to repeat' : 'SQL over TLS: a parameterised query'], code: write ? 'INSERT 0 1' : 'rows returned', what: got.what, note: got.note }
  }
  if (got.family === 'redis') return { wire: [`${op === 'write' ? 'SET' : 'GET'} ${id}:{key}`], code: 'OK', what: op === 'write' ? 'Store a value' : 'Look up a value' }
  const wire = [...got.req.slice(0, 2), ...got.req.filter((line) => line.startsWith('X-Amz-Target'))].filter((line) => line !== '{auth}')
  if (!OWN.includes(kind)) return { wire, code: got.code, what: got.what, note: got.note }
  const path = stage.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return { wire: [`POST /${path} HTTP/1.1`, ...wire.slice(1)], code: got.code, what: kind === 'run' || kind === 'functions' || kind === 'gke' ? 'Your code ran' : got.what, note: got.note }
}

/** The window of the one model call of a stage. */
function windowOf(request: string, given: string): Pick<SpanDef, 'context' | 'tokens'> {
  return {
    context: [
      { part: 'system', tokens: 380, text: 'Use only what is given. Say when something is missing.' },
      { part: 'retrieved', tokens: 1250, text: given },
      { part: 'user', tokens: 60, text: request },
    ],
    tokens: { in: 1690, out: 140 },
  }
}

const NAMES: Partial<Record<Kind, string>> = { gemini: 'chat small-model', embeddings: 'embeddings embed-small', vectorsearch: 'retrieval search-index', docai: 'execute_tool read_document', agent: 'invoke_agent assistant' }

/** The run of a blueprint, worked out from its stages. */
export function scriptOf(lesson: PathLesson, flow: FlowDef): RunScript | undefined {
  const id = lesson.id.slice('systems/'.length)
  const blueprint = BLUEPRINTS.find((b) => b.id === id)
  const run = RUNS[id]
  if (!blueprint || !run) return undefined
  const [request, answer, ...steps] = run
  if (steps.length !== blueprint.stages.length) return undefined
  const cloud: Cloud = flow.picture?.type === 'blueprint' ? flow.picture.cloud : 'gcp'

  const spans = blueprint.stages.flatMap((stage, i): SpanDef[] => {
    const [out, , , ops] = steps[i]
    const given = i ? steps[i - 1][0] : request
    const services = flow.stages[i].parts?.split(', ') ?? []
    const tiles = [...stage.kinds.map((kind) => ({ kind, other: undefined })), ...(stage.other ?? []).map((other) => ({ kind: undefined, other }))]
    const calls = ops?.split(',') ?? []

    return tiles.map(({ kind, other }, t): SpanDef => {
      const first = t === 0
      const last = t === tiles.length - 1
      const person = other !== undefined && PEOPLE.test(other)
      const [spanKind, ms, usual] = kind ? (PARTS[kind] ?? ['code', 100, 'read']) : ([person ? 'human' : 'http', person ? 900 : 350, 'read'] as const)
      const op = calls[t] || (kind === 'storage' && i === 0 ? 'write' : usual)
      const call = kind ? wireOf(cloud, kind, op, request, answer, id, stage.name) : undefined
      const wire = call ? call.wire : [reach(other!)]
      const input = [...wire, ...(first ? [given] : [])]
      const result = [call ? `${call.code}  ${call.what}` : person ? 'Decision recorded, with name and time' : 'Accepted', ...(last ? [out] : []), ...(last && i === steps.length - 1 ? [answer] : [])]

      // Without an earlier stage, the work either cannot start or goes on with something worse.
      const without: Record<string, Without> = {}
      for (let j = 0; j < i; j++) {
        const instead = steps[j][2]
        if (!instead) continue
        const name = blueprint.stages[j].name
        without[`s${j}`] = {
          status: 'degraded',
          input: [...wire, ...(first ? [j === i - 1 ? instead : `${given} [made without “${name}”]`] : [])],
          output: [result[0], ...(last ? [`${out} [made without “${name}”]`] : []), ...(last && i === steps.length - 1 ? [answer] : [])],
          note: `It ran, but the work never went through “${name}”.`,
        }
      }

      const part = kind ? (services[t] ?? kind) : other!
      return {
        id: `s${i}-${t}`,
        stage: i,
        tile: t,
        kind: spanKind,
        name: (kind && NAMES[kind]) || `${stage.name}: ${part}`,
        ms,
        ...(kind === 'gemini' ? windowOf(request, given) : kind === 'embeddings' ? { tokens: { in: 60, out: 0 } } : {}),
        input,
        output: result,
        attrs: [...(first ? [['does', stage.what] as [string, string]] : []), ['service', part], ...(call?.note ? [['note', call.note] as [string, string]] : []), ...(person ? [['waits for', 'a person, often hours. The wait is not drawn.'] as [string, string]] : [])],
        needs: i ? Array.from({ length: i }, (_, j) => `s${j}`) : undefined,
        gives: [`s${i}`],
        without: Object.keys(without).length ? without : undefined,
      }
    })
  })

  return { request, answer, spans, lost: steps.map((s) => s[1]) }
}

// ------------------------------------------------------------ invoices, cash and finance

Object.assign(RUNS, {
  'ap-automation': [
    'Invoice NW-8841 from Nordwerk GmbH arrives by email: 18,420.00 EUR for purchase order 4500012345.',
    'Supplier invoice 5105600123 is in SAP, matched to order 4500012345, with the PDF kept as received.',
    ['NW-8841.pdf stored unchanged, 2 pages', 'No original is kept. When the auditor asks for invoice NW-8841, there is only what a model read from it.', 'NW-8841.pdf only as a mail attachment in one inbox'],
    ['Work item queued: NW-8841.pdf, key sha256:9f2c…', 'The PDF lies in the bucket and nothing picks it up. The supplier calls after 30 days about an unpaid invoice.'],
    ['supplier "Nordwerk GmbH" 0.98, PO 4500012345 0.97, total 18,420.00 0.62 (stamp over the digits)', 'Nobody reads the fields, so the invoice is typed by hand again and the month end queue grows.'],
    ['Person corrects total: 13,420.00 read, 18,420.00 on paper', 'A total read as 13,420.00 is posted unchecked. SAP blocks it for a price difference, or worse, pays the wrong amount.', 'total 13,420.00 (confidence 0.62, not checked)'],
    ['SAP invoice 5105600123 created, three-way match passed', 'The fields are correct and checked, but they stay outside SAP. Nothing is matched and nothing is paid.'],
  ],
  'erp-analytics': [
    'Finance asks: open payables by company code, as of this morning.',
    'Open payables: 2,418,300 EUR in company 1010 and 911,040 EUR in 1710, from data 12 minutes old.',
    ['Change records: 1,204 inserts, 311 updates, 9 deletes from BSEG and BSIK', 'Nothing is copied. Every report runs on SAP itself and competes with month end posting.'],
    ['1,524 change rows appended to raw.bseg_changes', 'Only modelled tables exist. When a mapping turns out wrong, history cannot be rebuilt without loading SAP again.', 'change rows go straight into the report tables, updates applied in place'],
    ['view fin.open_payables: supplier, company_code, amount_eur, due_date', 'Dashboards read raw tables with technical names, count cleared items as open, and two reports disagree.', 'raw.bseg_changes, with every old version of each line still in it'],
    ['Dashboard tile and assistant answer from fin.open_payables', 'The curated numbers exist, but the people who asked cannot see them.'],
  ],
  'finance-assistant': [
    'Meera asks: can I still book the 4,200.00 EUR hotel invoice to cost centre 4100 this month?',
    'Yes until 28 December [Closing calendar p.2]. Cost centre 4100 has 6,100.00 EUR of budget left [ERP view, today].',
    ['Signed-in user meera@acme.example, groups finance, cc-4100', 'The question reaches the model with no identity, so it cannot limit the answer to what Meera may see.', 'question from an unknown user'],
    ['3 passages: closing calendar p.2, booking policy §4, travel policy §7', 'The answer is made from the model’s training and gives a generic deadline that is not your company’s.', '(no policy passages)'],
    ['tool budget_left("4100") returned 6,100.00 EUR', 'The answer quotes the policy but cannot say whether budget is left, and Meera opens SAP anyway.', '(no figures)'],
    ['answer with 2 sources', 'The passages and the figure are found, and nobody turns them into an answer.'],
  ],
  'payment-alerts': [
    'Payment proposal run F110 contains 214 payments, one of 96,000.00 EUR to a bank account changed yesterday.',
    'Payment to vendor 100871 is held. Treasury confirms the new account was not requested by the vendor.',
    ['214 events on topic payments-proposed, key document number', 'The checks never hear of the run. The bank file goes out at 16:00 with the changed account.'],
    ['score 0.91: new bank account 1 day old, amount 4x the vendor’s usual', 'Every proposal looks the same. Either all 214 wait for a person, or none does.', 'no scores: all payments look alike'],
    ['task for treasury; payment blocked with reason A in SAP', 'The score of 0.91 is logged and nothing acts on it. The money leaves the account.'],
  ],
  'group-consolidation': [
    'Close the group revenue for November across the SAP company and the Infor LN plant.',
    'Group revenue 12.41 million EUR: SAP 9.02, Infor LN 3.39, intercompany 0.62 removed, all reconciled to both ledgers.',
    ['Infor ION: 8,410 invoice and journal BODs for November', 'The plant’s 3.39 million is missing. The group report shows revenue far below the ledgers.', 'no Infor LN documents for November'],
    ['SAP: 21,706 journal lines for November', 'Only the plant is reported. The group figure is a quarter of what it should be.', 'no SAP journal lines for November'],
    ['one model: company, account 4000 = LN 800100, material map applied, 0.62 million intercompany removed', 'Two charts of accounts are added as they are. Intercompany sales count twice and revenue is 0.62 million too high.', 'two unmapped sets of codes, added together'],
    ['report with totals per source and a check against each ledger', 'The harmonised tables are right, but no report or check reads them.'],
  ],
  'supplier-portal': [
    'Supplier Baltic Castings opens order 4500013001 and confirms 800 pieces for 14 January.',
    'SAP shows the confirmation: 800 pieces, 14 January, entered by the supplier once.',
    ['supplier user signed in, sees only vendor 200114', 'Suppliers have no way in. Confirmations go back to e-mail and are typed by a buyer.'],
    ['open orders of vendor 200114 from cache, 45 s old', 'Every page load calls SAP. On Monday morning the order list takes 20 seconds or times out.', 'every list read straight from the ERP'],
    ['confirmation queued, retried until SAP answers 201', 'The supplier sees “saved”, and nothing reaches SAP. Planning still expects the old date.'],
  ],
  'kyc-onboarding': [
    'New customer Orchard Foods Ltd uploads its registration certificate and a director’s ID.',
    'Customer 17100456 is created in SAP after a reviewer approved, with both documents kept encrypted.',
    ['2 files stored encrypted, case KYC-2207', 'The documents stay in the upload request. There is no file to check again when an auditor asks.'],
    ['company no. 08812345 matches the form; ID expiry 2025-11-30 is past', 'A reviewer compares two documents with the form by eye and misses that the ID expired.', 'form values only, documents not read'],
    ['Reviewer rejects, asks for a valid ID, then approves', 'The customer is created because the fields matched, with no person accountable for the decision.', 'approved automatically'],
    ['SAP business partner 17100456 created', 'The case is approved in the workflow and no customer exists to take an order.'],
  ],
  'cash-application': [
    'Bank statement for account DE89… holds 318 incoming payments, one 4,912.00 EUR with the note “NW inv 8802 + 8803 less credit”.',
    '301 payments cleared automatically and 17 after review. The 4,912.00 EUR clears invoices 8802, 8803 and credit note 771.',
    ['statement.xml stored unchanged, 318 lines', 'The file is processed from the download folder. Nobody can later show what the bank sent.', 'statement lines with no stored original'],
    ['301 matched by rule, 17 suggestions; 4,912.00 = 3,100.00 + 2,050.00 - 238.00', 'All 318 lines are matched by hand, and open items stay open until someone finds time.', 'no matches, only raw lines'],
    ['Clerk confirms 15, changes 2', 'Model guesses are posted as fact. Two payments clear the wrong customer’s invoices and dunning letters go out.', '17 unchecked suggestions, taken as matches'],
    ['318 lines posted, open items cleared', 'The matches are decided and SAP still shows the invoices as open. The customer gets a reminder for a paid bill.'],
  ],
  'usage-billing': [
    'Customer C-204 made 1,284,551 API calls in November, sent as events with unique ids.',
    'One billing item of 642.28 EUR for C-204 is in SAP, and the customer saw the same figure during the month.',
    ['events accepted, 1,284,612 received including 61 retries', 'Products write to a file of their own. One product’s usage never arrives and is never billed.'],
    ['1,284,612 raw events appended, nothing changed', 'Only daily totals are kept. A disputed invoice cannot be recalculated.', 'events counted and thrown away'],
    ['61 repeats removed, 1,284,551 units x 0.0005 = 642.28 EUR', 'Raw events go to billing. Retries are charged twice and no contract price is applied.', '1,284,612 units, no price'],
    ['billing request 9000012 for C-204, period 2026-11', 'The amount is rated and no invoice is ever created in SAP.'],
    ['portal: 642.28 EUR so far, updated daily', 'The invoice is the first time the customer sees the number, and they dispute it.'],
  ],
  'expense-checks': [
    'Ravi photographs a taxi receipt for 68.40 EUR and submits it with project P-118.',
    '68.40 EUR is approved by his manager and posted to SAP for payment, with the photo attached.',
    ['receipt.jpg stored, claim EX-5521', 'The photo stays on the phone. When audited, the claim has no receipt.'],
    ['date 2026-11-28, amount 68.40, currency EUR, merchant City Cabs', 'Someone types the four fields from the photo, with the usual typing errors.', 'fields typed by the employee, unchecked'],
    ['within taxi limit, no duplicate found; model suggests category travel', 'The same receipt submitted twice is paid twice, and limits are checked only if a manager remembers them.', 'claim passed on with no rule checks'],
    ['manager sees claim, photo, no marks: approves', 'Claims are paid with nobody accountable. A private dinner goes through.', 'approved without a person'],
    ['SAP document 1900000442, payment run Friday', 'Approved claims sit in the queue of the app and Ravi is never paid.'],
  ],
  'month-end-commentary': [
    'Draft the November commentary for plant 1010: what moved against plan and against October?',
    'Controller approves 4 paragraphs, for example: freight +182,000 EUR (+31%) from 9 air shipments in week 47.',
    ['journal lines to 30 November in the warehouse, 41,880 rows', 'The commentary is written from last week’s export, so late postings are missing from the explanation.', 'last week’s export'],
    ['4 changes above 100,000 EUR, with their rows', 'The model gets the whole ledger and picks its own “large” changes, some of them noise.', 'all 41,880 rows, no changes chosen'],
    ['4 paragraphs, each naming the rows it used', 'The controller writes all paragraphs by hand from the query results.', 'query results without text'],
    ['controller edits one sentence, approves', 'A sentence that blames the wrong supplier goes to management unread.', 'model draft, not approved'],
    ['report published to 26 readers', 'The approved text sits in the tool and nobody receives it.'],
  ],
  'credit-release': [
    'Sales order 9120 for 54,000.00 EUR is blocked: customer C-311 is over the credit limit of 200,000.',
    'The controller releases order 9120 with the reason “guarantee received”, and SAP ships it.',
    ['event: order 9120 blocked by credit check', 'Nobody is told. The order waits until the customer asks where the goods are.'],
    ['exposure 231,400.00, overdue 0.00, last 12 payments 2 days late on average', 'The controller opens four SAP screens to find the same figures, and the order waits a day.', 'order number only'],
    ['3 sentences from those figures, no recommendation', 'The controller reads the raw figures. Nothing is wrong, only slower.', 'raw figures without summary'],
    ['controller releases, reason recorded', 'The order is released or refused by a model or a rule that nobody signed for.', 'released with no decision by a person'],
    ['SAP release posted, status 9120 delivered to shipping', 'The decision is made in the app and SAP still blocks the order.'],
  ],
  'cash-position': [
    'Morning of 3 December: 6 banks should each have sent a statement.',
    'Cash position 8.42 million EUR today across 5 banks. Bank 6 is marked missing.',
    ['5 files stored unchanged', 'Files are loaded from e-mail. A changed file cannot be told from the original.', '5 files read from a mailbox'],
    ['5 of 6 arrived; opening equals yesterday’s closing for all 5', 'The missing sixth file is not noticed, and the position is short by 1.1 million without saying so.', 'files loaded with no completeness check'],
    ['5 statements imported into SAP, bank accounts updated', 'SAP still shows yesterday. Open items paid overnight look unpaid.'],
    ['balances, receivables and payables by currency and due date', 'Treasury sees bank balances only and cannot tell what leaves this week.', 'bank balances only'],
    ['view with 5 banks, 1 missing', 'The figures are ready and treasury still builds its own spreadsheet.'],
  ],
  'regulatory-reporting': [
    'Produce the quarterly exposure report for the supervisor, Q4.',
    'Report submitted: total 412.7 million EUR, each figure traceable to documents and query version 14.',
    ['ledger lines and master data with document numbers, as of 31 December', 'Figures are typed from SAP screens. No line can be traced to a document.'],
    ['warehouse total equals ledger total; 3 missing counterparties listed', 'A gap of 3 counterparties is calculated into the report and found by the supervisor.', 'data taken as complete'],
    ['figures by query v14, input snapshot id stored', 'Figures come from a spreadsheet. Next quarter nobody can reproduce them.'],
    ['preparer and second approver sign; 2 manual changes explained', 'A manual change of 4 million goes out with one person’s knowledge only.', 'unsigned figures'],
    ['report and data locked for the retention period', 'The submitted figures can be overwritten by the next run, and you cannot show what was sent.'],
  ],
  'e-invoicing': [
    'Invoice 2024551 to a customer in a country that requires clearance before delivery.',
    'The authority accepts invoice 2024551, the customer receives it, and the ERP shows status Accepted.',
    ['invoice XML from the ERP, 2,180.00 EUR', 'The ERP creates no structured invoice. A PDF by mail is not a legal invoice there.'],
    ['mandatory fields and VAT number valid', 'An invoice with a wrong VAT number is sent, rejected by the authority, and found days later.', 'invoice sent without checks'],
    ['signed and sent; authority returns id IT-88431', 'The invoice never reaches the authority. Legally it was never issued.'],
    ['status Accepted in one list', 'A rejection arrives and nobody sees it. The customer does not pay an invoice that does not exist for them.', 'sent, answer not tracked'],
    ['signed original and answer stored 10 years; ERP status updated', 'At an audit the signed original is gone, and the ERP still says “sent”.'],
  ],
  'cloud-cost-chargeback': [
    'Charge November cloud costs to the teams: 3 clouds, 214,800 EUR.',
    'One posting per cost centre in SAP, 214,800 EUR in total, after finance approved.',
    ['3 billing exports, 1.9 million rows', 'Teams get a total from the invoice only and nobody can say who spent what.'],
    ['one format; 4% of cost has no label and is listed for owners', 'Three formats are added by hand and unlabelled cost is split by guesswork.', 'raw exports in three formats'],
    ['each team sees its cost; alert: team data up 38%', 'Teams learn about a cost jump when finance posts it, a month late.', 'no team view'],
    ['journal entries posted after approval', 'The report exists and SAP cost centres never carry the cost.'],
  ],
  'project-costs': [
    'Forecast project ETO-1180 for plant machinery: budget 2.40 million EUR.',
    'Cost at completion 2.71 million EUR. Activity “frame welding” is 62% spent at 40% progress.',
    ['budget, actuals, hours and commitments per activity', 'The forecast is made from last month’s spreadsheet and misses new purchase orders.'],
    ['EAC = actual + commitments + remaining estimate, per activity', 'Each project lead uses their own formula and the portfolio cannot be compared.', 'actuals and budget, no forecast'],
    ['2 activities marked: spend ahead of progress', 'The overrun is visible only when the budget is used up.', 'forecast with nothing marked'],
    ['lead lowers progress to 35%, writes reason', 'Progress stays as booked, so the forecast looks better than the shop floor.', 'progress not reviewed'],
    ['one page per project from reviewed figures', 'Management reads the raw activity list or nothing.'],
  ],
  'carbon-report': [
    'Produce the 2026 carbon figures from purchases, energy bills and shipments of both ERPs.',
    'Scope 1 to 3 figures published, with factor version and data source behind every line.',
    ['48,210 purchase lines, 96 energy bills, 7,900 shipments', 'Figures come from supplier surveys and invoices collected by hand, months late.'],
    ['materials categorised; model suggested 312 new ones, person confirmed', 'New materials have no category and drop out of the total without a trace.', 'uncategorised lines'],
    ['quantity x factor, factor set 2026.1 recorded per line', 'Spend and quantities are reported, with no emissions figure.'],
    ['owners replace 14 estimates with supplier data', 'A unit error that triples a site’s figure is published.', 'unreviewed totals'],
    ['approved figures locked and exported', 'The figures change after publication and cannot be assured.'],
  ],
} satisfies Record<string, Run>)

// ------------------------------------------------------------ sales, service and the warehouse

Object.assign(RUNS, {
  'claim-intake': [
    'Policyholder reports water damage in the kitchen and uploads 4 photos and a plumber’s bill.',
    'Claim CL-30418 reaches a handler complete, with a summary and links. She approves 2,340.00 EUR.',
    ['claim CL-30418 opened; 5 files stored', 'The report arrives by phone or e-mail, and photos sit in different inboxes.'],
    ['plumber bill read: 2,340.00 EUR, dated 2026-11-19, IBAN present', 'The handler opens each file and types the amounts, days later.', '5 files with no fields'],
    ['needed for water damage: photos, bill, policy number; all present', 'A missing bill is noticed by the handler a week later, and the customer is asked again.', 'file passed on with no completeness check'],
    ['summary of 6 lines, each with a link to its source', 'The handler reads all five files before knowing what the claim is about.', 'files without a summary'],
    ['handler approves 2,340.00 EUR with a note', 'Nobody decides. The claim is either paid by a program or waits for ever.'],
  ],
  'web-shop-orders': [
    'Customer orders 3 pumps in the web shop, 1,290.00 EUR, order W-77120.',
    'SAP sales order 14082 confirms delivery on 9 January, and the customer is told.',
    ['page served; product images from the edge', 'Every visit reaches the application. A campaign day takes the shop down.', 'request reaches the app without cache'],
    ['order W-77120 saved in the shop database, “received” shown', 'The order goes straight to SAP. When SAP is down for maintenance, the shop cannot sell.', 'order not saved by the shop'],
    ['task W-77120 queued, key = order number', 'A retry after a timeout creates the sales order twice, and 6 pumps are shipped.', 'order sent directly, with no retry key'],
    ['SAP sales order 14082, credit and stock checks passed', 'The customer got a receipt and SAP never hears of the order.'],
    ['confirmed date 9 January sent to the shop and the customer', 'SAP refuses the order for credit and the customer still waits for a parcel.'],
  ],
  'product-finder': [
    'Customer types: “quiet pump for a garden pond”.',
    '3 pumps with price and live stock, led by model AQ-20: 184.00 EUR, 37 in stock.',
    ['4,120 product descriptions as vectors', 'Search only matches words. “Quiet” finds nothing, because the catalogue says “low noise”.', 'keyword index only'],
    ['shop copy updated: AQ-20 stock 37, price 184.00', 'The shop shows stock from last night and sells pumps that are gone.', 'stock as of last night'],
    ['nearest: AQ-20, AQ-15, PD-8', 'The text search returns every pump, sorted by name.'],
    ['AQ-20 184.00 EUR, 37 in stock', 'The customer sees the right pumps with no price or stock, and leaves.'],
  ],
  'dealer-ordering': [
    'Dealer D-55 posts 40 lines of spare parts to the ordering API.',
    'Receipt R-90221 at once. Infor LN sales order SO-440871 is created and its status is visible to the dealer.',
    ['dealer D-55 authenticated, 12 of 600 calls this hour', 'Anyone who knows the address can order, and one looping script stops all other dealers.', 'caller unknown, no limit'],
    ['40 lines valid; D-55 may order 39, line 17 blocked', 'Wrong item codes reach Infor LN and fail one by one, hours later.', '40 unchecked lines'],
    ['queued with receipt R-90221', 'The dealer waits while Infor LN works, times out, sends again and gets two orders.', 'order sent while the dealer waits'],
    ['Infor LN order SO-440871, credit check passed', 'The dealer holds a receipt and no order exists in Infor LN.'],
    ['status table: R-90221 = confirmed, SO-440871', 'The order exists, and the dealer phones to ask because no status is shown.'],
  ],
  'mail-triage': [
    'Email: “The seal on pump AQ-20 leaks again, we need help before Friday.”',
    'An employee sends an edited reply within 20 minutes, with the right help article.',
    ['notification of message 8812 accepted with 200', 'The mailbox is read by hand. The urgent mail waits behind 300 others.'],
    ['message 8812 queued', 'On a busy Monday, notifications time out and some mails are never processed.', 'mail processed while the sender waits'],
    ['topic: leak or damage; urgent: yes', 'All mails look the same, and the urgent one is answered on Friday evening.', 'no topic, no urgency'],
    ['draft based on article HA-114 “Replacing the shaft seal”', 'The employee writes the reply from nothing and searches the articles alone.', 'mail without a draft'],
    ['employee edits 2 lines and sends; correction stored', 'A draft with a wrong part number goes to the customer unread.', 'draft sent with no person'],
  ],
  'delivery-tracking': [
    'Goods issue for delivery 8001442 with carrier tracking number JD0146 9912 3400.',
    'The customer sees “out for delivery, today” and got a message when the date moved.',
    ['event: delivery 8001442, tracking JD0146…', 'The page knows no shipments. Nothing can be tracked.'],
    ['carrier webhook: signature valid, status “AR”, queued', 'Carrier updates are lost or forged. The page stays on “shipped”.'],
    ['“AR” from this carrier = “at depot”', 'Customers see raw carrier codes, a different set for each carrier.', 'raw carrier code “AR”'],
    ['page updated; date moved one day, message sent', 'Statuses are stored and no customer sees them, so they phone.'],
  ],
  'machine-maintenance': [
    'Vibration of pump P-07 rises to 9.8 mm/s; its normal range is 2 to 4.',
    'Maintenance order MO-2291 for the bearing is in Infor LN, planned for Saturday.',
    ['214 readings in the last minute, 9.8 mm/s latest', 'Readings stay in the plant. The bearing fails in production.'],
    ['above limit 7.1 for 6 minutes: flag', 'Readings are stored and nobody looks. The rise is seen after the failure.', 'readings with no flag'],
    ['readings appended to history', 'Limits can never be improved, because the past is gone.', 'flag without history'],
    ['planner sees trend, last repair and proposed bearing change: accepts', 'Every spike becomes an order. Technicians stop trusting them.', 'order proposed with no planner'],
    ['Infor LN maintenance order MO-2291', 'The planner accepts and no order exists, so nobody comes on Saturday.'],
  ],
  'quality-reports': [
    'Engineer asks: have we seen a hairline crack near the weld on bracket B-220 before?',
    '3 similar cases, the closest QN-1871 from 2023: “fissure at the seam”, cause wrong preheating.',
    ['11,400 reports with item and order numbers', 'Reports stay in mailboxes and shared drives, so most are never found.'],
    ['text read from scans; one record per report', 'Scanned reports, half the archive, are invisible to search.', 'scans without text'],
    ['passages indexed with report number and item', 'Only exact words are found: “crack” misses the report that says “fissure”.', 'records with keyword search only'],
    ['3 cases with their sources', 'The index exists and the engineer has no way to ask it.'],
  ],
  'service-desk': [
    'Lena asks in chat: how many sick days need a doctor’s note? Then: and for part-time staff?',
    'From the third day [HR article 42]. Part-time staff: the same rule, counted in working days.',
    ['user lena@acme.example, site Leeds', 'Anyone who finds the bot can read internal answers.', 'anonymous message'],
    ['earlier turns loaded: topic sick leave', '“And for part-time staff?” arrives alone and the bot asks what you mean.', 'last message only'],
    ['2 articles Lena may read', 'The model answers from general knowledge, with another country’s rule.', '(no articles)'],
    ['answer with a link to article 42', 'The right article is found and the employee has to read six pages herself.'],
    ['good answer: no ticket', 'When there is no answer the chat just ends, and the problem is lost.'],
  ],
  'joiner-mover-leaver': [
    'HR: Tom Ek starts 4 January as maintenance planner in Gothenburg.',
    'Accounts and roles are ready on 4 January, the laptop is ordered, and the manager sees 9 of 9 done.',
    ['event: hire, Tom Ek, position 50012, start 2027-01-04', 'IT hears of Tom on his first morning. A leaver keeps access for weeks.'],
    ['9 tasks from role planner, site Gothenburg', 'Each case is remembered by hand, and steps differ from manager to manager.', 'event with no task list'],
    ['account created; groups planner-se, mnt-ln', 'Accounts are made by copying a colleague’s rights, including rights Tom should not have.'],
    ['laptop and badge tasks sent to the right people', 'Accounts exist, and there is no laptop or badge on 4 January.', 'no hand tasks created'],
    ['manager view: 9 of 9 done', 'Nobody knows a step failed until Tom says so.'],
  ],
  'contract-search': [
    'Purchasing asks: which steel supplier contracts end without notice before June?',
    '2 contracts need notice by 31 March, each quoted with the page.',
    ['3,200 signed PDFs stored unchanged', 'Contracts stay on personal drives. The signed version cannot be proven.'],
    ['parties, end date, notice 3 months; person confirmed', 'Notice dates are not extracted, and an unwanted contract renews for a year.', 'PDFs with no fields'],
    ['clauses indexed with contract and page', 'Search finds file names only, not the clause inside.', 'fields only, no clause search'],
    ['answer with contract numbers and page links', 'Legal can search, but must open and read every hit.'],
  ],
  'access-review': [
    'Quarterly access review: 1,840 accounts across SAP, Infor LN and 3 clouds.',
    '212 rights removed, 7 conflicts fixed, and every decision is stored where it cannot be changed.',
    ['exports: users, roles, last use, dated 1 December', 'Each system is reviewed from its own screen, or not at all.'],
    ['1,840 accounts matched to 1,310 people', 'jsmith, SMITHJ and john.smith look like three people, so conflicts across systems are missed.', 'accounts not matched to people'],
    ['7 conflicts: create supplier and pay supplier', 'Managers approve long role lists and nobody sees that one person can create and pay a supplier.', 'role lists with no conflicts marked'],
    ['managers keep 1,628 rights, remove 212', 'A report lists the problems and nothing is ever removed.', 'no decisions'],
    ['decisions and removals written once, locked', 'Rights are removed, and nine months later you cannot show the auditor who decided.'],
  ],
  'customer-view': [
    'Agent opens customer Harbour Foods while they are on the phone.',
    'One page in 300 ms: 2 open orders from SAP, 1 open ticket, and the last call note.',
    ['changes from SAP, CRM and tickets as events', 'The page is as old as the last nightly load. Today’s order is missing.'],
    ['3 records linked to one customer; 1 unclear pair to a steward', 'Harbour Foods appears as 3 customers, each with a part of the history.', 'records not linked'],
    ['view row per customer, updated 4 s ago', 'Each page load calls 3 systems and takes 8 seconds while the caller waits.', 'three live calls per page'],
    ['page limited to the agent’s role', 'The combined data exists and agents still switch between three screens.'],
  ],
  returns: [
    'Customer returns 1 pump from order 14082: “arrived damaged”, with 2 photos.',
    'Refund of 430.00 EUR by credit memo 90000812, four days after the parcel arrived.',
    ['return RT-5531 registered, 2 photos', 'Returns start by phone and nothing is recorded until the box arrives.'],
    ['within 30 days, item returnable: accepted', 'A return after 400 days is accepted, and nobody notices until the money is gone.', 'return accepted without rules'],
    ['SAP returns order 60000123; label sent', 'The warehouse receives a box with no order to book it against.'],
    ['goods receipt, condition “damaged”', 'The refund is paid before anyone has seen the goods, or never.'],
    ['credit memo 90000812, 430.00 EUR', 'The pump is back on the shelf and the customer is still waiting for the money.'],
  ],
  'purchase-approval': [
    'Jonas needs 20 safety harnesses for the new site, about 3,000.00 EUR.',
    'Purchase order 4500013410 to the contract supplier, approved by the site manager in 3 hours.',
    ['need: “20 harnesses, site North”', 'Requests come by e-mail in free text, with half the facts missing.'],
    ['contract item H-440 at 142.00, material group safety', 'Jonas picks a web shop. The contract price of 142.00 is lost.', 'free text, no item'],
    ['budget ok, supplier approved, 2,840.00 needs site manager', 'An order over budget or to a blocked supplier is found at invoice time.', 'request with no rule checks'],
    ['site manager approves on phone', 'Orders are placed with no approval, and limits mean nothing.', 'ordered without approval'],
    ['SAP requisition and order 4500013410', 'The approval sits in the app, the supplier never gets an order, and no invoice can match.'],
  ],
  'warehouse-robots': [
    'SAP EWM releases warehouse order 100482: move 2 totes from bin 07-03 to packing station 4.',
    'Robot R-12 delivers both totes and EWM shows the task confirmed once.',
    ['warehouse order 100482 published for robots', 'Robots get no work. People carry the totes.'],
    ['assigned to fleet A, zone 07; task state “assigned”', 'No service tracks the task. Two fleets drive for the same tote, or none does.', 'order sent to the fleet with no tracked state'],
    ['R-12: picked up 09:14, delivered 09:17', 'The task is assigned and nothing moves it. The packing station waits.'],
    ['confirmation posted once to EWM', 'The tote arrives, EWM still shows it in bin 07-03, and stock is wrong.'],
    ['board: 14 waiting, 6 running, 0 failed', 'A stuck robot is found only when packing runs out of totes.'],
  ],
  'time-to-payroll': [
    'Terminal at gate 2 sends 14 clock-ins collected while it was offline.',
    '412 employees’ hours reach SAP one day before the payroll cut-off, with 9 gaps corrected.',
    ['14 late events accepted with their original times', 'Offline clock-ins are lost and people are paid too little.'],
    ['1 missing clock-out, 2 short breaks marked', 'Gaps reach payroll and are found on the payslip.', 'raw times, unchecked'],
    ['employee adds 17:02; lead approves', 'Gaps are filled by a guess or stay empty.', 'marked gaps, not corrected'],
    ['approved hours for 412 people sent to SAP', 'The hours are right in the app and payroll runs on last month’s plan hours.'],
  ],
  'erp-security-events': [
    'At 23:10 the emergency user FF_01 is used in SAP and 40,000 customer records are downloaded.',
    'An analyst gets the alert at 23:12 with person, system and steps, and the session is ended.',
    ['SAP audit log and cloud audit logs streamed', 'The central monitor sees the clouds and is blind to SAP.'],
    ['raw lines stored, locked', 'An attacker with rights in SAP clears the log, and no other copy exists.', 'events not kept'],
    ['rules hit: emergency user at night, mass download', '2 million log lines a day are kept and nobody notices the two that matter.', 'events with no rules applied'],
    ['alert to the analyst with playbook', 'The rule fires into a log. The download is found in the next audit.'],
  ],
  's4-migration': [
    'Move 84,000 customers and 310,000 open items from ECC to S/4HANA.',
    'All objects loaded, counts and totals match, and each business owner has signed.',
    ['6,200 duplicates, 11,900 unused customers found', 'Old errors are copied into the new system, where they are harder to remove.', 'data moved as it is'],
    ['owners merge 5,800 duplicates, drop 11,900', 'The problem list is produced and nothing on it is fixed.', 'uncorrected records'],
    ['simulation clean, then load: customers before open items', 'Data is loaded by scripts in the wrong order and thousands of items fail.'],
    ['counts and totals equal; open items 48,112,903.10 both sides', 'A lost batch of open items is found by the first dunning run.', 'loaded data, not compared'],
    ['owners confirm, go-live approved', 'IT declares success and the business finds errors in week one with no way back.'],
  ],
  'clean-core-app': [
    'Sales order 14090 is changed in SAP, and the extension must check the delivery risk.',
    'The extension stores risk “high” for order 14090 and writes a note back through a released API.',
    ['event: SalesOrder 14090 changed', 'The extension has to poll SAP all day and still sees changes late.'],
    ['risk computed outside SAP: high', 'The logic is written inside SAP, and the next upgrade must test it again.'],
    ['extension row: order 14090, risk high, reason', 'The result is gone after a restart, and no screen can show the history.', 'result not stored'],
    ['note posted through the released API, ETag checked', 'The risk is known only in the extension. Sales staff in SAP never see it.'],
  ],
} satisfies Record<string, Run>)

// ------------------------------------------------------------ agents, planning and the shop floor

Object.assign(RUNS, {
  'order-status-agent': [
    'Customer C-311 asks in chat: where is my order 1000123?',
    'Order 1000123 left the warehouse on 2 December and should arrive on 4 December.',
    ['customer C-311 authenticated, message 1 of 30 this minute', 'The agent cannot know who is asking, so anyone can read any order by guessing its number.', 'question with no known customer'],
    ['agent chooses tool order_status(order="1000123")', 'No tool is chosen. The customer gets a general text about delivery times.'],
    ['order 1000123 of C-311: shipped 2 December, due 4 December', 'The model has no order data and invents a plausible delivery date.', 'no order record'],
    ['answer cached 60 s for this customer and order', 'The same question asked 5 times calls the ERP 5 times, and a busy day slows order entry.', 'answer not cached'],
  ],
  'master-data-sync': [
    'SAP changes the address of customer 17100456.',
    'Infor LN business partner BP000812 has the new address, and both systems agree.',
    ['SAP change event for customer 17100456; LN publishes its own', 'Changes are typed into the second ERP by hand, or never.'],
    ['event on topic masters, ordered by key 17100456', 'One ERP calls the other directly. While LN is down, the change is lost.', 'direct call with no retry'],
    ['17100456 = BP000812, country DE = DEU, required fields present', 'SAP codes are written into LN fields. Country and tax codes are wrong or rejected.', 'record in SAP codes, unmapped'],
    ['LN record updated; 0 conflicts', 'The mapped record is ready and Infor LN still ships to the old address.'],
  ],
  'demand-forecast': [
    'Forecast demand for item PUMP-AQ20 at plant 2000 for the next 8 weeks.',
    'Planned demand for week 3: 140 pieces (range 110 to 175) is in the ERP after planner review.',
    ['3 years of orders and shipments copied, to yesterday', 'The forecast runs on a planner’s own export, which is months old.'],
    ['8 weekly figures with low and high', 'Planners guess from last month, and stock runs out or piles up.', 'history, no forecast'],
    ['planner raises week 3 from 120 to 140 for a campaign', 'The model does not know about next week’s campaign, and the forecast goes in without it.', 'forecast as computed'],
    ['planned demand posted for 8 weeks', 'The approved figures stay in the dashboard and MRP plans with the old demand.'],
  ],
  'one-sign-in': [
    'Nina, a buyer, signs in at 08:00 and needs the ERP, a cloud report and a nightly service.',
    'One sign-in with a second factor opens both clouds and the ERP, and the service runs with no stored password.',
    ['nina@acme.example signed in with second factor; groups buyers, emea', 'Each system keeps its own password. A leaver is removed in some and forgotten in others.'],
    ['group buyers mapped to role report-reader in each cloud', 'Every cloud has its own users and keys, and nobody can list what Nina may do.', 'no group mapping, local cloud users'],
    ['ERP accepts the assertion; user NINAK', 'Nina keeps a separate ERP password, without the second factor.', 'separate ERP password'],
    ['service exchanged its token for one that expires in 1 hour', 'A long-lived key sits in a config file and still works after its owner leaves.'],
  ],
  'quote-to-order': [
    'Sales configures pump station PS-4 with a 7.5 kW motor for customer BP000812.',
    'Quote Q-2026-311 version 2 is accepted and becomes Infor LN sales order SO-441002.',
    ['configuration valid: PS-4, 7.5 kW, IE4, sensor kit B', 'Sales can offer a combination that cannot be built. It is found in engineering, after the order.'],
    ['cost 18,200.00, list 26,000.00, margin 30% from LN costs', 'Price comes from an old spreadsheet and the order is sold below cost.', 'price from last year’s list'],
    ['discount 12% above 10% limit: manager approves', 'A 30% discount goes out with nobody having seen the margin.', 'quote sent without approval'],
    ['quote document v2 stored', 'Sales writes the document by hand and the version the customer accepted cannot be shown.'],
    ['LN sales order SO-441002 with the quoted lines', 'The customer accepts and someone retypes the order, with a different motor.'],
  ],
  'edi-schedules': [
    'Customer sends a weekly delivery schedule: 26 lines for part 7788-A.',
    'Infor LN sales schedule is updated, a jump of +40% in week 4 is flagged, and the dispatch advice goes back.',
    ['schedule message stored as received', 'A disputed quantity cannot be checked against what the customer really sent.'],
    ['26 lines in the internal format', 'Each customer’s layout is typed by hand, and a week is shifted.', 'message in the customer’s own format'],
    ['week 4: 500 to 700 (+40%), marked', 'A doubled quantity is loaded silently, and material is missing four weeks later.', 'schedule loaded with no comparison'],
    ['LN schedule release updated', 'The schedule is checked and Infor LN still produces to last week’s numbers.'],
    ['dispatch advice and invoice sent', 'The customer’s system does not expect the delivery and charges a penalty.'],
  ],
  'field-service': [
    'Customer reports: pump station serial PS4-00912 stops after 10 minutes.',
    'Technician fixes it on the first visit with a thermal switch from the van. Order SRV-7781 is invoiced.',
    ['call logged with serial PS4-00912', 'The fault is noted on paper with no serial number.'],
    ['3 similar repairs; likely part: thermal switch TS-9', 'The technician drives out without the part and comes a second time.', 'call with no suggestion'],
    ['technician and TS-9 reserved in LN service order SRV-7781', 'Two technicians are booked for one job, or the part is used elsewhere first.', 'visit booked, no parts reserved'],
    ['job held offline in a basement, sent at 14:05', 'With no signal the app loses the report, and hours and parts are written down from memory.'],
    ['hours 1.5, part TS-9, signature: order closed', 'The work is done and never invoiced.'],
  ],
  'shop-floor': [
    'Production order PRD-10022 for 200 brackets goes to line 3.',
    'Infor LN shows operation 20 complete: 196 good, 4 scrap, 6.2 hours, posted once.',
    ['order PRD-10022 with operations sent to the plant', 'The plant works from printed lists that are a day old.'],
    ['operator: 196 good, 4 scrap; counter: 201 cycles', 'Progress is typed in at the end of the shift, or not at all.'],
    ['report buffered 20 minutes while the line was down', 'While the link or LN is down, reports are lost and stock is wrong.', 'reports sent straight to the ERP'],
    ['196 + 4 = 200 started: plausible', '2,000 good parts instead of 200 are accepted, and stock shows material that does not exist.', 'unchecked quantities'],
    ['posted once: operation 20, key PRD-10022-20-1', 'The terminal says saved and Infor LN still shows the order as not started.'],
  ],
  'shortage-warning': [
    'After the night planning run: which customer orders are at risk from missing material?',
    'Order SO-440871 is at risk from 9 December: bearing BR-6204, supplier 6 days late. The buyer expedites.',
    ['planned orders, stock, purchase lines copied 05:30', 'Buyers find shortages when the line stops.'],
    ['supplier now confirms 15 December, not 9', 'The plan uses the date on the purchase order, which the supplier already moved.', 'order dates without confirmations'],
    ['1: SO-440871, 84,000 EUR, 9 December', '300 shortages in no order. The one that matters is read on page 4.', 'unranked shortages'],
    ['“SO-440871 waits for BR-6204 from supplier 100871, now 15 Dec.”', 'The buyer reads the raw rows and follows the order numbers by hand.', 'ranked rows without text'],
    ['buyer records: expedite, ordered in LN', 'Warnings are read and nobody records or does anything.'],
  ],
  'engineering-changes': [
    'Design releases change ECN-204: bracket B-220 rev C replaces rev B.',
    'Infor LN items and bills of material change on 11 January, after stock of rev B is used up.',
    ['ECN-204 with drawings and part list stored', 'Drawings go by e-mail and the plant builds from an old one.'],
    ['differences: B-220 B out, C in; bolt M8x25 new', 'Someone compares two parts lists by eye and misses the bolt.', 'change with no comparison'],
    ['140 pieces rev B in stock, 2 purchase orders open', 'The old part is scrapped or still on order, and nobody knew.', 'differences with no impact list'],
    ['effective date 11 January agreed', 'Engineering changes the date alone, while purchasing still buys rev B.', 'changed with no agreed date'],
    ['LN bill of material updated with effective date', 'Everyone agreed and Infor LN still plans rev B.'],
  ],
  'ln-lakehouse': [
    'Management wants on-time delivery by site, from Infor LN.',
    'On-time delivery 91.4% for Gothenburg in November, from one agreed definition.',
    ['new objects in the Data Lake for sales and shipments', 'Reports query Infor LN directly and slow it down.'],
    ['1,812 new objects copied as files, with their ids', 'Data exists only in the lake and every rebuild reads it all again.'],
    ['duplicates by id removed, latest variation kept', 'An order changed three times is counted three times.', 'raw versions, duplicates included'],
    ['measure: shipped on or before the confirmed date', 'Each report defines “on time” its own way and the figures disagree.', 'clean tables with no shared measure'],
    ['report reads the defined layer', 'The measure is defined and nobody can see it.'],
  ],
  'sanctions-screening': [
    'New supplier “Ivanov Trading LLC” is created in SAP and blocked until screened.',
    'One possible match reviewed as a different company. The supplier is released with the reason recorded.',
    ['partner 100999 sent, status blocked', 'New partners are used at once and screened at month end, after payment.'],
    ['lists loaded, dated 3 December', 'Screening runs on an old list and misses a name added last week.', 'comparison against last month’s lists'],
    ['1 possible match, score 0.86, other country', 'Only exact names are compared. A spelling with one letter changed passes.', 'no comparison done'],
    ['reviewer: not the same company, address and number differ', 'A score decides alone: a listed company passes, or an innocent one is blocked.', 'released with no review'],
    ['block removed in SAP', 'The review says clear and the partner stays blocked, so goods do not move.'],
  ],
  'lot-recall': [
    'Supplier reports that steel lot H-55821 is faulty.',
    '2 finished lots, 318 pieces at 4 customers, identified in 4 minutes. Remaining stock is blocked.',
    ['receipts, consumption and shipments with lot numbers', 'Movements stay in two ERPs and paper, and tracing takes days.'],
    ['H-55821 to sub-lot S-19 to FG-771 and FG-772', 'Each movement is known alone, and nothing connects raw steel to shipped pumps.', 'movements not linked'],
    ['318 pieces shipped, 62 in stock', 'The links exist and nobody can follow them quickly under pressure.', 'linked steps, not searched'],
    ['62 pieces blocked in both ERPs', 'Faulty stock keeps shipping while the list is being checked.', 'stock not blocked'],
    ['list: 4 customers with quantities', 'Stock is blocked, and the recall team has no list of who already has it.'],
  ],
  'privacy-requests': [
    'A former customer asks for a copy of their data, then for deletion.',
    'Copy delivered by expiring link, data deleted or blocked in 4 systems, and each one confirmed.',
    ['identity verified, request DSR-311', 'Anyone can send an email and receive another person’s data.'],
    ['records found in SAP, Infor LN, CRM and mail: 61', 'Someone searches the systems they remember, and one is missed.'],
    ['2 records hold others’ data; invoices kept by law', 'The copy includes a colleague’s name and notes about other people.', 'raw result of all systems'],
    ['copy shared, link expires in 7 days', 'The copy is mailed as an attachment and stays in every mailbox on the way.'],
    ['4 confirmations; invoices blocked, not deleted', 'The person is told it is deleted, and the records are still there.'],
  ],
  'intercompany-orders': [
    'SAP sales company orders 500 brackets from the Infor LN factory: purchase order 4500014001.',
    'LN sales order SO-441090 confirms 14 January. Shipping notice and invoice reach SAP under 4500014001.',
    ['order 4500014001 sent from SAP', 'The buyer mails a PDF and the factory types it.'],
    ['material 100234 = LN item BRK-220, tax code mapped', 'SAP codes mean nothing to Infor LN. The order fails or orders the wrong part.', 'order in SAP codes'],
    ['LN sales order SO-441090, price and date confirmed', 'The factory never sees the order, and SAP expects goods that are not planned.'],
    ['confirmation, notice and invoice back to SAP', 'The factory ships and SAP knows nothing, so the invoice cannot be matched.'],
    ['open amounts equal in both companies', 'A missing invoice shows up only at group close as an unexplained difference.'],
  ],
  'group-stock': [
    'Planner at plant 1010 needs 50 bearings BR-6204 today and has none.',
    'Plant 2000 has 120. A transfer request is created there.',
    ['stock change events from both ERPs', 'Each plant sees only its own stock and buys what another plant already has.'],
    ['LN item BRG6204 = group item BR-6204, unit PCE = pieces', 'One part has two numbers, so the group shows no stock for it.', 'items with each plant’s own numbers'],
    ['latest stock per item and plant', 'Each search queries every ERP and takes too long to be used.', 'live queries to both ERPs'],
    ['plant 2000: 120 free; plant 3000: 0', 'Figures are kept and planners keep phoning each other.'],
    ['transfer request created in plant 2000', 'The planner finds the stock and the request is made by mail, so the parts are used elsewhere first.'],
  ],
  'erp-api-layer': [
    'A portal asks for order status of customer 17100456 across both ERPs.',
    'One JSON answer with 2 orders, one from SAP and one from Infor LN, in the same format.',
    ['app portal-web authenticated, limit 100 per second', 'Every app calls the ERPs directly with its own user, and one busy app slows order entry.', 'unknown caller, no limit'],
    ['company 1000 on SAP, company 200 on Infor LN', 'Each app must know which company runs where, and breaks when one moves.', 'request with no target system'],
    ['two ERP answers turned into one order format', 'Apps get two different formats and both are copied into every app.', 'raw ERP formats'],
    ['cached 30 s; writes queued', 'Reads repeat against the ERPs and a write is lost when one is down.'],
  ],
  'cross-erp-agent': [
    'Buyer asks: what did both plants pay for bearing BR-6204 this year, and what does the contract say?',
    'Plant 1010 paid 4.10 and plant 2000 paid 4.65. The contract sets 4.10, clause 5.2. Draft request ready.',
    ['buyer signed in, purchasing role', 'Anyone who can open the chat sees prices, with no record of who asked.', 'question with no user'],
    ['tools: price_history(both ERPs), contract_search', 'The model answers from memory, with prices that exist nowhere.'],
    ['SAP: 4.10 x 1,200; LN: 4.65 x 800, with the buyer’s rights', 'The agent reads with a technical user and shows prices the buyer may not see.', 'no price rows'],
    ['clause 5.2: 4.10 per piece until 31 December', 'The difference is found, and nobody knows which price is agreed.', 'prices without the contract clause'],
    ['comparison and draft request; buyer sends it', 'The agent creates the request by itself, and a misread price is ordered.', 'request sent with no check'],
  ],
  'erp-archive': [
    'Retire the old Infor system of the Ghent plant: 12 years of records.',
    '38 million rows archived, verified and locked. Auditors find an invoice in seconds.',
    ['exports with table descriptions, 38,114,902 rows', 'The old server is switched off and ten years of invoices are gone.'],
    ['counts, totals and checksums match the source', 'A truncated export is discovered years later, when the source no longer exists.', 'files with no proof'],
    ['files locked until 2037', 'Anyone with rights can delete or edit the archive.', 'files in an ordinary folder'],
    ['invoice INV-2019-4471 found by number', 'The files exist and no auditor can find anything in them.'],
    ['owner approves deletion when the period ends', 'Data is kept for ever, against the retention rule.'],
  ],
  'loan-application': [
    'Applicant asks for a loan of 15,000.00 EUR and uploads payslips and ID.',
    'A credit officer approves 15,000.00 EUR. The decision, reasons and rule version are kept.',
    ['application LA-882, 4 files through expiring links', 'Documents come by e-mail and stay in mailboxes.'],
    ['income 3,400.00 on payslip, form says 4,300.00: mismatch', 'The form is trusted, and the swapped digits are lent on.', 'form values only'],
    ['rules passed; bureau score 712; rule set v7', 'Each officer applies the policy from memory and like cases get unlike answers.', 'fields with no assessment'],
    ['officer approves, 2 reasons recorded', 'The score decides alone, with no person the applicant can ask.', 'approved by score alone'],
    ['decision, inputs, reasons, rule v7 stored', 'Two years later nobody can say why this applicant was refused or accepted.'],
  ],
  'call-notes': [
    'A 6 minute call ends: customer wants a replacement seal and a call back on Monday.',
    'Note saved 40 seconds after the call: reason leaking seal, promise replacement, next step call Monday.',
    ['recording stored, caller was informed', 'There is nothing to write from except memory.'],
    ['transcript, 38 lines, card number removed', 'The note is typed by hand and the card number may be in it.'],
    ['reason: leak; promise: send seal; next: call Monday', 'The agent reads the whole transcript to write three lines.', 'transcript without a note'],
    ['agent changes Monday to Tuesday and saves', 'A promise the model misheard is stored as fact.', 'draft saved unread'],
    ['reason counted: seal leaks up 40% this month', 'Each call is noted and nobody sees that seals are failing.'],
  ],
  'cross-cloud-analytics': [
    'Analyst needs revenue per product, with orders in one cloud and product data in another.',
    'Report in 8 seconds from 2 clouds, with only the result crossing for the large table.',
    ['catalogue: orders in cloud A, products in cloud B, owners named', 'People copy whatever they find, and nobody knows which copy is current.'],
    ['read access to one path, with short-lived credentials', 'A long-lived key to the other cloud is pasted into a notebook.'],
    ['1.2 billion order rows filtered next to the data', 'All rows are moved for each question and transfer is paid every time.', 'no result from the large table'],
    ['products copied nightly, 40 MB', 'A small table joined all day is read across clouds each time, slowly and at a price.', 'join across clouds on every query'],
    ['dashboard reads prepared results', 'Every screen refresh runs the cross-cloud query again.'],
  ],
  'cloud-event-bridge': [
    'Cloud A records order 1000130, and cloud B must react.',
    'Cloud B’s service handles the event once, 2 seconds later. Nothing is lost.',
    ['order and event saved together in the outbox', 'The order is saved and the program stops before publishing. Cloud B never hears of it.'],
    ['event id 7f3c moved with a short-lived token', 'Nothing crosses. Each system is right about itself and they drift apart.'],
    ['format ok, not seen before, email field removed', 'A redelivery ships the order twice, and personal data crosses the border.', 'raw event, repeats included'],
    ['analytics and fulfilment each read it', 'Events arrive on the other side and nobody consumes them.'],
    ['0 events in the dead-letter queue', 'A bad event is retried for ever and blocks the ones behind it, or is dropped.'],
  ],
  'cloud-file-exchange': [
    'A partner places orders_2026-12-03.csv, 18,220 rows, in storage of another cloud.',
    'File checked and delivered at 02:14. The calendar shows it as received.',
    ['file copied, size and checksum recorded', 'Files are downloaded by hand, when someone remembers.'],
    ['file waits in quarantine', 'The receiving system reads a half-written or infected file.', 'file placed straight in the live folder'],
    ['no virus, checksum ok, 18,220 rows as announced', 'A truncated file with 9,000 rows is processed as complete.', 'unchecked file'],
    ['receiver told: orders file ready', 'The good file sits there and the receiving system runs on yesterday’s.'],
    ['calendar: 14 of 15 expected files, 1 late', 'A file that never comes raises no error, and it is missed for days.'],
  ],
  'legacy-replacement': [
    'Move “price quote” out of a 15 year old application without a big switch-over.',
    'Quote calls go to the new service for 10% of users, results match, and the way back is one setting.',
    ['/quotes goes to new, everything else to old', 'The only choice is to replace everything on one weekend.'],
    ['quote service with its own database', 'The entry routes to a function that does not exist, so nothing is modernised.'],
    ['adapter maps old codes to the new model', 'Old codes and tables leak into the new service, which becomes a copy of the old.', 'old data model used directly'],
    ['customer changes copied both ways', 'The two sides hold different prices and users see both.', 'new service reads stale data'],
    ['10,000 quotes compared: 3 differ, explained', 'A rounding difference reaches customers for weeks before someone notices.', 'switched with no comparison'],
  ],
  'second-region': [
    'The first region fails at 10:12.',
    'Traffic runs in the second region at 10:34. 40 seconds of data was lost.',
    ['health check fails 3 times, traffic moved', 'Users keep reaching the dead region until someone changes DNS by hand.'],
    ['standby application started from the same image', 'Traffic arrives in a region where nothing runs.'],
    ['replica 40 seconds behind, promoted', 'The application starts with an empty database or last night’s copy.', 'last nightly backup'],
    ['locked backups available, unaffected', 'A deletion or ransomware is replicated to the second region, and both copies are gone.', 'replica only, no separate backup'],
    ['drill 3 weeks ago: 22 minutes, plan fixed', 'The first real switch finds a missing secret and takes hours.', 'plan never tried'],
  ],
  'referral-letters': [
    'A clinic uploads a referral: patient with a new lump, “please see soon”.',
    'Appointment requested in the hospital system as urgent, after a nurse confirmed, and the patient is informed.',
    ['letter stored encrypted, case REF-219', 'Letters wait as paper in an in-tray and some are misplaced.'],
    ['patient, sender, department surgery, reason; confidence 0.91', 'Staff type every letter before anyone can sort them.', 'scan with no fields'],
    ['moved up: keyword “new lump”', 'An urgent letter waits its turn behind 200 routine ones.', 'letters in order of arrival'],
    ['nurse confirms patient, urgency and department', 'A wrong patient match books a stranger, and no clinician has seen it.', 'booked with no clinical check'],
    ['FHIR ServiceRequest sent; patient messaged', 'The letter is sorted and confirmed, and no appointment is ever made.'],
  ],
  'permit-applications': [
    'Citizen applies for permission to build a garage, form saved twice before sending.',
    'Permit granted on day 34, with reasons, and the applicant saw each step.',
    ['form B-771 submitted, 6 attachments', 'People apply on paper and lose half-filled forms.'],
    ['1 missing: site plan; applicant told at once', 'The missing plan is found by a case worker three weeks later.', 'incomplete file passed on'],
    ['sent to planning, water, fire; due in 14 days', 'The file moves from desk to desk and deadlines pass unseen.'],
    ['case worker decides and signs, reasons given', 'A rule engine refuses a citizen with nobody who decided.', 'decision with no case worker'],
    ['status updates and decision sent', 'The decision is taken and the applicant still phones to ask.'],
  ],
} satisfies Record<string, Run>)

/** What each stage of a design hands on, for the reading that goes with its run. */
export const handsOn = (id: string): string[] => (RUNS[id]?.slice(2) as Step[] | undefined)?.map((step) => step[0]) ?? []
