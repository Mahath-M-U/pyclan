import type { Payload, Tone, Trace, TraceStep, Wire } from '../lib/trace'
import type { StepIO } from '../process/types'
import { codeNote } from './codeNotes'
import { lnProcess } from './engine'
import type { ProcessResult, ProcessStep } from './engine'
import { INV, NOTHING, PINV, PO, SO } from './model'

/**
 * A run of one of the Infor LN procedures as messages: what the person
 * enters in the session, what LN checks, what changes, and what goes to
 * Financials. Numbers are invented; ledger accounts are left out, because
 * the company’s own mapping scheme decides them.
 */

/** Through the API gateway of Infor OS. A sketch: each company copies the real path from its own gateway. */
const CREATE_BY_API: Payload[] = [
  { label: 'Request', lines: ['POST /TENANT/LN/lnapi/odata/SERVICE/Orders HTTP/1.1', 'Host: mingle-ionapi.inforcloudsuite.com', 'Authorization: Bearer eyJ0eXAi…', 'X-Infor-LnCompany: 1000', 'Content-Type: application/json', '', '{', '  "SoldToBusinessPartner": "BP000204",', '  "CustomerOrder": "PO-2026-118"', '}'] },
  { label: 'Answer', lines: ['{', `  "OrderNumber": "${SO}"`, '}', '', 'The path and the fields show the pattern only. Copy the real ones from the API’s page in Infor OS API Gateway.'], code: '201 Created', tone: 'ok' },
]

/** A step as messages. `also` adds the same step through the API. */
type Spec = Omit<StepIO, 'api'> & { api?: boolean }

function salesSpec(s: ProcessStep): Spec {
  const t = s.title
  const good = s.status === 'done'
  if (t.startsWith('Create the sales order')) return { module: 'Sales', input: ['Sold-to BP:        BP000204', 'Order type:        standard order', 'Item, quantity:    TG11, 10 pcs', 'Customer order:    PO-2026-118'], check: ['business partner is active', 'item may be sold'], change: [`Sales order:       ${SO}`, 'Status:            Free'], reply: `Sales order ${SO} is saved.`, code: 'Created', facts: [NOTHING], api: true }
  if (t.startsWith('Order is blocked')) return { module: 'Sales', input: [`Order:             ${SO}`, 'Business partner:  BP000204'], check: ['open balance + this order > credit limit'], change: ['Order:             on hold', 'Hold reason:       credit'], reply: 'The order is on credit hold.', code: 'Blocked', facts: [NOTHING] }
  if (t.startsWith('Try to release')) return { module: 'Sales', input: [`Blocked order:     ${SO}`, 'Action:            release'], check: ['Sales User Profile (tdsls0139m000)', 'Can Release Credit Held Orders: no'], reply: 'Not released.', code: 'Not allowed', facts: [NOTHING] }
  if (t.includes('release of the credit hold')) return { module: 'Sales', input: [`Blocked order:     ${SO}`, `Action:            ${t.startsWith('Soft') ? 'soft' : 'firm'} release`], check: ['Sales User Profile (tdsls0139m000)', 'Can Release Credit Held Orders: yes'], change: ['Order:             no longer on hold', `Checked again:     ${t.startsWith('Soft') ? 'yes, at the next phase' : 'no, not for this reason'}`], reply: 'Released.', code: 'Released', facts: [NOTHING] }
  if (t.startsWith('Wait for the customer')) return { module: 'Sales', input: [`Order:             ${SO}`, 'Use Confirmation:  yes', 'Confirmed:         no'], code: 'Waiting', facts: [NOTHING] }
  if (t.startsWith('Customer confirms')) return { module: 'Sales', input: [`Order:             ${SO}`, 'Goods:             confirmed'], change: ['Confirmed:         yes'], reply: 'Thank you, the order goes on.', code: 'Confirmed', facts: [NOTHING] }
  if (t.startsWith('Approve')) return { module: 'Sales', input: [`Order from, to:    ${SO}, ${SO}`, 'Action:            Approve'], check: ['the order is not on hold', 'customer confirmation: given or not used'], change: ['Status:            Free → Approved'], reply: 'Order approved.', code: 'Approved', facts: [NOTHING] }
  if (t.startsWith('Print')) return { module: 'Sales', input: [`Order from, to:    ${SO}, ${SO}`, 'Device:            PDF'], reply: 'Acknowledgement printed.', code: 'Printed', facts: [['Must it be done', 'No, it is optional'], NOTHING] }
  if (t.startsWith('Release to Warehousing')) {
    if (s.status === 'skipped') return { module: 'Sales', input: ['Item type:         noninventory', 'Warehouse:         not involved'], code: 'Not needed', facts: [NOTHING] }
    return { module: 'Sales', input: [`Order from, to:    ${SO}, ${SO}`, 'Action:            Release'], check: good ? ['the order is approved and not on hold', 'a warehousing order type is linked'] : ['it was a soft release, so credit is checked again', 'open balance is still over the credit limit'], sends: good ? { to: 'Warehousing', tag: 'Order', lines: [`Warehousing order for ${SO}`, 'Session:           whinh2100m000', 'Issue:             TG11, 10 pcs'] } : undefined, reply: good ? 'Released to Warehousing.' : 'The order is on credit hold again.', code: good ? 'Released' : 'Blocked again', facts: [NOTHING] }
  }
  if (t.startsWith('Ship and confirm')) return { module: 'Warehousing', input: [`Warehousing order: for ${SO}`, 'Picked, shipped:   10 pcs', 'Action:            Confirm shipment'], check: ['stock on hand covers 10 pcs'], change: ['Stock TG11:        10 pcs less', 'Shipment:          Confirmed'], sends: { to: 'Sales', tag: 'Delivery', lines: [`Order ${SO}: 10 pcs delivered`, 'Seen in:           tdsls4106m000'] }, reply: 'Shipment confirmed.', code: 'Shipped' }
  if (t.startsWith('Record the delivery')) return { module: 'Sales', input: [`Order:             ${SO}`, 'Delivered:         10'], change: ['Delivered quantity: 10'], reply: 'Delivery recorded.', code: 'Delivered', facts: [NOTHING] }
  if (t.startsWith('Release to Invoicing')) return good
    ? { module: 'Sales', input: [`Order from, to:    ${SO}, ${SO}`, 'Action:            Release'], check: ['the line is delivered'], change: ['Invoice line:      Released in Sales'], sends: { to: 'Invoicing', tag: 'Invoice data', lines: [`Order ${SO}, 10 pcs`, 'Status:            Confirmed in Invoicing'] }, reply: 'Released to Invoicing.', code: 'Released', facts: [NOTHING] }
    : { module: 'Sales', input: [`Order:             ${SO}`, 'Delivered:         yes', 'Released to Invoicing: no'], code: 'Not done yet', facts: [NOTHING] }
  if (t.startsWith('Create an invoicing batch')) return { module: 'Invoicing', input: ['Invoicing batch:   1', `Orders:            ${SO}`, 'Actions:           Compose, Print, Post'], check: ['line is Confirmed in Invoicing'], change: [`Invoice:           ${INV}`, 'Invoice data:      Posted in Invoicing', 'Sales line:        Invoiced in Sales'], reply: `Invoice ${INV} is posted.`, code: 'Posted' }
  return { module: 'Sales', input: [`Order from, to:    ${SO}, ${SO}`], check: ['every line is delivered and invoiced'], change: ['Order:             moved to history'], reply: 'Order processed.', code: 'In history', facts: [NOTHING] }
}

function purchaseSpec(s: ProcessStep): Spec {
  const t = s.title
  const good = s.status === 'done'
  const all = !t.includes('8 of 10')
  if (t.startsWith('Create the purchase order')) return { module: 'Purchase', input: ['Buy-from BP:       BP000731', 'Item, quantity:    TG11, 10 pcs', 'Price:             50'], check: ['business partner is active', 'item may be bought'], change: [`Purchase order:    ${PO}`], reply: `Purchase order ${PO} is saved.`, code: 'Created', facts: [NOTHING] }
  if (t.startsWith('Approve the purchase order')) return { module: 'Purchase', input: [`Order:             ${PO}`, 'Action:            Approve'], change: ['Status:            Approved'], reply: 'Order approved.', code: 'Approved', facts: [NOTHING] }
  if (t.startsWith('Print')) return { module: 'Purchase', input: [`Order from, to:    ${PO}, ${PO}`], reply: 'Order printed for the supplier.', code: 'Printed', facts: [NOTHING] }
  if (t.startsWith('Release to Warehousing')) return { module: 'Purchase', input: [`Order from, to:    ${PO}, ${PO}`, 'Action:            Release'], check: ['the order is approved'], sends: { to: 'Warehousing', tag: 'Order', lines: [`Expect for ${PO}`, 'TG11, 10 pcs'] }, reply: 'Released to Warehousing.', code: 'Released', facts: [NOTHING] }
  if (t.startsWith('Receive')) return good
    ? { module: 'Warehousing', input: [`Purchase order:    ${PO}`, `Received:          ${all ? 10 : 8} pcs`, 'Packing slip:      PS-5521'], check: ['the order was released to Warehousing', `expected 10, received ${all ? 10 : 8}`], change: [`Stock TG11:        ${all ? 10 : 8} pcs more, after inspection`], sends: { to: 'Purchase', tag: 'Receipt', lines: [`Order ${PO}: ${all ? 10 : 8} of 10 pcs received`] }, reply: 'Receipt confirmed.', code: all ? 'Received' : 'Partly received' }
    : { module: 'Warehousing', input: [`Purchase order:    ${PO}`, 'Expected:          10 pcs', 'Received:          0 pcs'], code: 'Waiting', facts: [NOTHING] }
  if (t.startsWith('Register the supplier invoice')) return { module: 'Accounts Payable', input: ['Invoice-from BP:   BP000731', 'Supplier invoice:  INV-7781', `Order:             ${PO}`, 'Quantity:          10 pcs'], change: [`Purchase invoice:  ${PINV}`, 'Status:            registered, not matched'], reply: `Invoice ${PINV} is registered.`, code: 'Registered' }
  if (t.startsWith('Match the invoice')) {
    if (!good) { const none = s.why.startsWith('There is no receipt'); return { module: 'Accounts Payable', input: [`Invoice:           ${PINV}, 10 pcs`, `Receipts for ${PO}: ${none ? 'none' : '8 pcs'}`], check: [`matched:            ${none ? 0 : 8} pcs`, `amount unassigned:  ${none ? 'all of it' : 'the value of 2 pcs'}`, 'an invoice is approved at zero, or within tolerance'], reply: 'The invoice is not fully matched.', code: 'Not matched' } }
    const over = s.why.includes('more than the tolerance')
    const near = s.why.includes('within tolerance')
    return { module: 'Accounts Payable', input: [`Invoice:           ${PINV}, 10 pcs`, `Receipts for ${PO}: 10 pcs`], check: ['quantity:  10 = 10', over ? 'price:     higher, above the tolerance' : near ? 'price:     different, within the tolerance' : 'price:     50 = 50'], change: ['Invoice lines:     matched to the receipt', ...(over ? ['Price difference:  must be approved'] : [])], reply: 'Matched.', code: over ? 'Matched, price open' : 'Matched' }
  }
  if (t.startsWith('Approve the price')) return { module: 'Accounts Payable', input: [`Invoice:           ${PINV}`, `Price difference:  ${good ? 'approve' : 'not approved yet'}`], ...(good && { check: ['the employee is authorised for price differences'], reply: 'Difference approved.' }), code: good ? 'Approved' : 'Waiting' }
  if (t.startsWith('Approve the invoice')) return { module: 'Accounts Payable', input: [`Invoice:           ${PINV}`, 'Action:            Approve'], check: ['unassigned amount: zero, or within tolerance', 'price differences: none open'], change: ['Status:            Approved'], reply: 'Invoice approved.', code: 'Approved' }
  if (t.startsWith('Authorise')) return { module: 'Accounts Payable', input: [`Invoice:           ${PINV}`, `Authorised:        ${good ? 'yes' : 'no'}`], ...(good && { check: ['the user may authorise this amount'], change: ['Payment:           approved'], reply: 'Authorised for payment.' }), code: good ? 'Authorised' : 'Waiting', facts: [NOTHING] }
  if (t.startsWith('Select')) return { module: 'Cash Management', input: ['Payment batch:     1', `Invoice:           ${PINV}`, `Selected:          ${good ? 'yes' : 'no'}`], ...(good && { check: ['the invoice is approved', 'payment is authorised, or need not be'], reply: 'Selected for the next payment.' }), code: good ? 'Selected' : 'Not selected' }
  return { module: 'Purchase', input: [`Order from, to:    ${PO}, ${PO}`], check: ['received, invoiced and finished'], change: ['Order:             processed'], reply: 'Order processed.', code: 'Processed', facts: [NOTHING] }
}

const TONE: Record<ProcessStep['status'], Tone> = { done: 'ok', blocked: 'bad', stopped: 'warn', skipped: 'info', info: 'info' }
export function inforTrace(r: ProcessResult, settings: string[]): Trace {
  const steps = r.steps.map((s): TraceStep => {
    // Exceptions bring their own messages; the plain order procedures are worded here.
    const x: Spec = s.io ? { ...s.io, api: false } : r.process === 'o2c' ? salesSpec(s) : purchaseSpec(s)
    const tone = TONE[s.status]
    const person = s.role === 'LN' ? (s.io ? 'LN, by itself' : x.module === 'Purchase' ? 'Purchase' : 'Sales') : s.role === x.module ? `${s.role} clerk` : s.role
    const wires: Wire[] = [{ tag: x.reply ? 'Input' : 'State', from: x.reply ? person : x.module, to: x.module, lines: x.input, tone: x.reply ? 'info' : tone, code: x.reply ? undefined : x.code, how: s.session ? `Session ${s.session}` : undefined }]
    if (x.check) wires.push({ tag: 'Check', from: x.module, to: x.module, lines: x.check, code: s.status === 'blocked' ? 'Not passed' : 'Passed', tone: s.status === 'blocked' ? 'bad' : 'ok' })
    if (x.change) wires.push({ tag: 'Change', from: x.module, to: x.module, lines: x.change, code: 'Saved', tone: 'ok' })
    if (x.sends) wires.push({ tag: x.sends.tag, from: x.module, to: x.sends.to, lines: x.sends.lines, code: 'Handed over', tone: 'ok', how: 'Inside LN' })
    const sent = s.finance
    // Logistics reaches the ledger through an integration transaction; the financial modules post to it directly.
    const direct = /^(Accounts|Cash|General|Fixed|Financials|Group)/.test(x.module)
    if (sent) wires.push({ tag: direct ? 'Ledger entries' : 'Integration transaction', from: x.module, to: x.module === 'Financials' ? 'General Ledger' : 'Financials', lines: [`From: ${sent.step.charAt(0).toLowerCase()}${sent.step.slice(1)}`, direct ? 'Accounts: as your setup says' : 'Accounts: as your mapping scheme says'], code: 'Sent', tone: 'ok', how: 'Inside LN' })
    if (x.reply) wires.push({ tag: 'Answer', from: x.module, to: person, lines: [x.reply], code: x.code, tone })
    return {
      title: s.title,
      sub: [s.role, s.session].filter(Boolean).join(' · '),
      text: s.why,
      tone,
      code: x.code,
      wires,
      facts: [['Done by', s.role], ['Works in', x.module], ...(s.session ? [['Session', s.session, codeNote(s.session)] as TraceStep['facts'][number]] : []), ...(sent ? [['Financials', sent.what] as [string, string]] : (x.facts ?? []))],
      docs: s.doc ? [s.doc] : undefined,
      simplified: s.simplified,
      at: s.at,
      also: x.api ? { title: 'The same step from another system', parts: CREATE_BY_API } : undefined,
    }
  })
  return {
    input: { label: lnProcess(r.process).name, lines: settings },
    output: {
      label: 'What is there afterwards',
      lines: [r.summary, '', 'Sent to Financials:', ...(r.integrations.length ? r.integrations.map((i) => `- ${i.step}`) : ['- nothing yet'])],
      code: { complete: 'Complete', open: 'Open', blocked: 'Blocked', stopped: 'Stopped' }[r.outcome],
      tone: { complete: 'ok', open: 'warn', blocked: 'bad', stopped: 'bad' }[r.outcome] as Tone,
    },
    steps,
  }
}
