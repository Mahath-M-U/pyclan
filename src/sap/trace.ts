import type { Payload, Tone, Trace, TraceStep, Wire } from '../lib/trace'
import type { StepIO } from '../process/types'
import { sapProcess } from './engine'
import type { BusinessDocument, JournalEntry, ProcessResult, ProcessStep } from './engine'

/**
 * A run of one of the SAP processes as messages: what the person enters on
 * the screen, what SAP checks, which document it saves, what it posts to
 * Finance, and the same step as an OData call where SAP offers one. The
 * numbers are invented; the calls carry only the main fields.
 */

const HOST = 'Host: my-s4.example.com'
const json = (v: unknown) => JSON.stringify(v, null, 2).split('\n')
const SALES = { SalesOrganization: '1710', DistributionChannel: '10', OrganizationDivision: '00' }

function odata(path: string, body: unknown, code: string, answer: unknown, ifMatch = false): Payload[] {
  return [
    { label: 'Request', lines: [`POST /sap/opu/odata/sap/${path} HTTP/1.1`, HOST, 'Authorization: Bearer eyJ0eXAi…', 'X-CSRF-Token: (fetched just before)', ...(ifMatch ? ['If-Match: (the ETag from reading it)'] : []), 'Content-Type: application/json', ...(body ? ['', ...json(body)] : [])] },
    { label: 'Answer', lines: json({ d: answer }), code, tone: 'ok' },
  ]
}

interface Ctx {
  doc: (type: string, nth?: number) => BusinessDocument | undefined
  entry: (step: string) => JournalEntry | undefined
  s: ProcessStep
  units: (d?: BusinessDocument) => string
}

/** A step as messages, with the document it saves and what it posts. */
type Spec = StepIO & { doc?: BusinessDocument; posting?: JournalEntry }

const FI = 'Finance (FI)'
const NO_POSTING: [string, string] = ['Accounting', 'Nothing is posted']

function specOf({ doc, entry, s, units }: Ctx): Spec {
  const later = s.title.startsWith('Remaining')
  const order = doc('Sales order')
  const po = doc('Purchase order')
  const invoice = doc('Supplier invoice') ?? doc('ERS document')
  switch (s.transaction) {
    case 'VA01': {
      const service = s.title.includes('service')
      const item = service ? { Material: 'SRV-INSTALL', RequestedQuantity: '1' } : { Material: 'TG11', RequestedQuantity: '10' }
      return {
        module: 'Sales (SD)',
        input: ['Order type:        OR (standard order)', 'Sales area:        1710 / 10 / 00', 'Sold-to party:     17100001', 'Customer ref.:     PO-2026-118', `Item 10:           ${item.Material}, ${item.RequestedQuantity} ${service ? 'service' : 'units'}`],
        check: ['customer exists in this sales area', 'price found through the pricing procedure', 'no required field is empty'],
        doc: order,
        reply: `Standard order ${order?.number} has been saved.`,
        code: 'Saved',
        facts: [NO_POSTING],
        api: odata('API_SALES_ORDER_SRV/A_SalesOrder', { SalesOrderType: 'OR', ...SALES, SoldToParty: '17100001', PurchaseOrderByCustomer: 'PO-2026-118', to_Item: [item] }, '201 Created', { SalesOrder: order?.number, OverallSDProcessStatus: 'A' }),
      }
    }
    case 'VL01N': {
      const d = doc('Outbound delivery')
      return {
        module: 'Shipping (LE)',
        input: ['Shipping point:    1710', 'Selection date:    today', `Order:             ${order?.number}`],
        check: ['order is not blocked', `confirmed quantity: ${units(d)}`],
        doc: d,
        reply: `Outbound delivery ${d?.number} has been saved.`,
        code: 'Saved',
        facts: [['Refers to', `Sales order ${order?.number}`], NO_POSTING],
        api: odata('API_OUTBOUND_DELIVERY_SRV;v=0002/A_OutbDeliveryHeader', { ShippingPoint: '1710', to_DeliveryDocumentItem: { results: [{ ReferenceSDDocument: order?.number, ReferenceSDDocumentItem: '10' }] } }, '201 Created', { DeliveryDocument: d?.number, OverallGoodsMovementStatus: 'A' }),
      }
    }
    case 'VL02N': {
      const d = doc('Outbound delivery')
      const m = doc('Material document')
      return {
        module: 'Shipping (LE)',
        input: [`Outbound delivery: ${d?.number}`, `Picked quantity:   ${units(m)}`, 'Action:            Post goods issue'],
        check: ['picked quantity equals the delivery quantity', 'the posting period is open'],
        doc: m,
        posting: entry('Goods issue'),
        reply: `Goods issue posted for delivery ${d?.number}.`,
        code: 'Posted',
        facts: [['Refers to', `Outbound delivery ${d?.number}`], ['Movement type', '601, goods issue for a delivery']],
        api: odata(`API_OUTBOUND_DELIVERY_SRV;v=0002/PostGoodsIssue?DeliveryDocument='${d?.number}'`, undefined, '200 OK', { PostGoodsIssue: { GoodsMovementStatus: 'C' } }, true),
      }
    }
    case 'VF01': {
      const b = doc('Billing document')
      const from = doc('Outbound delivery') ?? order
      return {
        module: 'Billing (SD)',
        input: [`Document to bill:  ${from?.number} (${from?.type.toLowerCase()})`, 'Billing type:      F2 (invoice)', 'Billing date:      today'],
        check: ['the item is relevant for billing', from?.type === 'Outbound delivery' ? 'goods issue is posted' : 'no goods issue needed for a service', 'the customer has a receivables account'],
        doc: b,
        posting: entry('Billing'),
        reply: `Document ${b?.number} has been saved.`,
        code: 'Posted',
        facts: [['Refers to', `${from?.type} ${from?.number}`], ['Through an API', 'SAP offers a separate one for this, “Billing Document – Create with SD Document Reference”. API_BILLING_DOCUMENT_SRV is the one to read it afterwards']],
      }
    }
    case 'F-28': {
      const b = doc('Billing document')
      const j = doc('Journal entry')
      const amount = entry('Incoming payment')?.lines[0]?.debit
      return { module: FI, input: ['Company code:      1710', `Bank account:      amount ${amount}`, 'Customer:          17100001', `Open item:         ${b?.number}, ${amount}`], check: [`payment ${amount} equals the open item`, 'the posting period is open'], doc: j, posting: entry('Incoming payment'), reply: `Document ${j?.number} was posted in company code 1710.`, code: 'Cleared', facts: [['Clears', `The receivable from billing document ${b?.number}`], ['In practice', 'Most payments come from the bank statement, and SAP matches them by itself']] }
    }
    case 'ME51N': {
      const d = doc('Purchase requisition')
      return {
        module: 'Purchasing (MM)',
        input: ['Material:          TG11', `Quantity:          ${units(d)}`, 'Plant:             1710', 'Delivery date:     in 14 days'],
        check: ['material exists in this plant', 'the release (approval) is given'],
        doc: d,
        reply: `Purchase requisition ${d?.number} created.`,
        code: 'Approved',
        facts: [NO_POSTING],
        api: odata('API_PURCHASEREQ_PROCESS_SRV/A_PurchaseRequisitionHeader', { PurchaseRequisitionType: 'NB', to_PurchaseReqnItem: [{ PurchaseRequisitionItem: '10', Material: 'TG11', Plant: '1710', RequestedQuantity: '10' }] }, '201 Created', { PurchaseRequisition: d?.number }),
      }
    }
    case 'ME21N': {
      return {
        module: 'Purchasing (MM)',
        input: ['Supplier:          17300001', 'Purchasing org.:   1710', `Item 10:           TG11, ${po?.note}`, `Reference:         requisition ${doc('Purchase requisition')?.number}`],
        check: ['supplier exists and is not blocked', 'price agreed with the supplier: 50'],
        doc: po,
        reply: `Standard PO created under the number ${po?.number}.`,
        code: 'Sent',
        facts: [['Refers to', `Purchase requisition ${doc('Purchase requisition')?.number}`], NO_POSTING],
        api: odata('API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder', { PurchaseOrderType: 'NB', CompanyCode: '1710', PurchasingOrganization: '1710', PurchasingGroup: '001', Supplier: '17300001', to_PurchaseOrderItem: [{ PurchaseOrderItem: '10', Material: 'TG11', Plant: '1710', OrderQuantity: '10', NetPriceAmount: '50.00' }] }, '201 Created', { PurchaseOrder: po?.number }),
      }
    }
    case 'ME22N':
      return { module: 'Purchasing (MM)', input: [`Purchase order:    ${po?.number}`, 'Item 10 net price: 50 → 55'], check: ['the user may change this order', 'the new price is the invoice price'], reply: `Standard PO ${po?.number} changed.`, code: 'Changed', facts: [['Effect on the invoice', 'The price block is no longer valid, but it stays until a release'], NO_POSTING] }
    case 'MIGO': {
      const d = doc('Material document', later ? doc('Material document', 1) ? 1 : 0 : 0)
      const qty = units(d).replace(' units', '')
      return {
        module: 'Inventory (MM-IM)',
        input: ['Action:            A01 goods receipt', `Purchase order:    ${po?.number}`, `Quantity:          ${qty}`, 'Storage location:  171A', 'Movement type:     101'],
        check: ['purchase order item is still open', `${qty} units are not more than the order allows`],
        doc: d,
        posting: entry(later ? 'Later goods receipt' : 'Goods receipt'),
        reply: `Material document ${d?.number} posted.`,
        code: 'Posted',
        facts: [['Refers to', `Purchase order ${po?.number}`], ['Movement type', '101, goods receipt for an order']],
        api: odata('API_MATERIAL_DOCUMENT_SRV/A_MaterialDocumentHeader', { GoodsMovementCode: '01', PostingDate: '2026-12-21T00:00:00', to_MaterialDocumentItem: [{ Material: 'TG11', Plant: '1710', StorageLocation: '171A', GoodsMovementType: '101', PurchaseOrder: po?.number, PurchaseOrderItem: '10', GoodsMovementRefDocType: 'B', QuantityInEntryUnit: qty }] }, '201 Created', { MaterialDocument: d?.number, MaterialDocumentYear: '2026' }),
      }
    }
    case 'MIRO': {
      const memo = s.title.startsWith('Supplier credit memo')
      const d = memo ? doc('Supplier credit memo') : invoice
      const e = entry(memo ? 'Supplier credit memo' : 'Supplier invoice')
      const amount = e?.lines.find((l) => l.account.startsWith('Payables'))
      const total = (amount?.debit || amount?.credit) ?? 0
      const received = Number(units(doc('Material document')).replace(' units', '')) || 0
      const price = Number(invoice?.note.match(/at (\d+)/)?.[1])
      const receivedFirst = entry('Goods receipt') ? received : 0
      return {
        module: 'Invoice verification (MM)',
        input: [`Transaction:       ${memo ? 'Credit memo' : 'Invoice'}`, 'Invoice date:      today', 'Supplier’s ref.:   INV-7781', `Amount:            ${total}`, `Purchase order:    ${po?.number}`, `Quantity, price:   ${d?.note}`],
        check: memo ? [`refers to invoice ${invoice?.number}`, `takes off ${d?.note}`] : [`ordered 10, received ${receivedFirst}, invoiced 10 → ${receivedFirst === 10 ? 'match' : 'DIFFERENCE: Quantity'}`, `ordered at 50, invoiced at ${price} → ${price === 50 ? 'match' : 'DIFFERENCE: Price'}`, ...(s.title.includes('Manual block') ? ['payment block set by hand on the header'] : [])],
        doc: d,
        posting: e,
        reply: `Document no. ${d?.number} created${s.status === 'blocked' ? ' (blocked for payment)' : ''}.`,
        code: s.status === 'blocked' ? 'Posted, blocked' : 'Posted',
        facts: [['Refers to', `Purchase order ${po?.number}${receivedFirst && !memo ? ' and its goods receipt' : ''}`], ...(s.status === 'blocked' ? [['What the block does', 'The debt is in the books, but the payment run leaves it out'] as [string, string]] : [])],
        api: odata('API_SUPPLIERINVOICE_PROCESS_SRV/A_SupplierInvoice', { CompanyCode: '1710', DocumentDate: '2026-12-21T00:00:00', InvoicingParty: '17300001', SupplierInvoiceIDByInvcgParty: 'INV-7781', DocumentCurrency: 'USD', InvoiceGrossAmount: total.toFixed(2), ...(memo && { SupplierInvoiceIsCreditMemo: 'S' }), to_SuplrInvcItemPurOrdRef: [{ SupplierInvoiceItem: '1', PurchaseOrder: po?.number, PurchaseOrderItem: '10', QuantityInPurchaseOrderUnit: units(d).replace(' units', ''), SupplierInvoiceItemAmount: total.toFixed(2) }] }, '201 Created', { SupplierInvoice: d?.number, FiscalYear: '2026' }),
      }
    }
    case 'MRBR': {
      const auto = s.role === 'System'
      const free = s.status === 'done'
      return { module: 'Invoice verification (MM)', input: ['Company code:      1710', `Invoice:           ${invoice?.number}`, `Release:           ${auto ? 'automatic' : 'manual'}`], check: auto ? [free ? 'every blocking reason has gone' : 'at least one reason is still valid'] : ['the user may delete these blocking reasons'], reply: free ? `Invoice ${invoice?.number} released.` : `Invoice ${invoice?.number} stays blocked.`, code: free ? 'Released' : 'Still blocked', facts: [NO_POSTING, ['Through an API', 'The supplier invoice API has a Release action for this']] }
    }
    case 'F110': {
      const d = doc('Payment document')
      const paid = s.status === 'done'
      return { module: 'Payment program (FI)', input: ['Run date, ID:      today, PAY01', 'Company code:      1710', 'Payment method:    T (transfer)', 'Supplier:          17300001'], check: [`invoice ${invoice?.number}: ${paid ? 'due, no payment block' : 'payment block is set'}`], doc: d, posting: paid ? entry('Payment run') : undefined, reply: paid ? `Payment document ${d?.number} posted, bank file created.` : `Invoice ${invoice?.number} is on the exception list.`, code: paid ? 'Paid' : 'Left out', facts: paid ? [['Clears', `The payable from invoice ${invoice?.number}`]] : [NO_POSTING] }
    }
  }
  // Steps without a transaction: checks by the system, decisions, and waiting.
  const t = s.title
  if (t.startsWith('Credit check')) {
    const fails = s.status === 'blocked'
    return { module: 'Credit Management', input: [`Order:             ${order?.number}`, 'Customer:          17100001', 'Credit segment:    1000'], check: [fails ? 'open amounts + this order > credit limit' : 'open amounts + this order ≤ credit limit'], reply: fails ? 'Credit case created, the order is blocked.' : 'Within the limit.', code: fails ? 'Blocked' : 'Passed', facts: [NO_POSTING] }
  }
  if (t.startsWith('Credit analyst') || t.startsWith('Waiting for the credit')) {
    const code = t.includes('releases') ? 'Released' : t.includes('rejects') ? 'Rejected' : 'Waiting'
    return { module: 'Credit Management', input: ['App:               Manage Documented Credit Decisions', `Case for order:    ${order?.number}`, `Decision:          ${code === 'Waiting' ? '(none yet)' : code === 'Released' ? 'release' : 'reject, with a reason and a note'}`], reply: code === 'Waiting' ? undefined : `Case ${code.toLowerCase()}.`, code, facts: [NO_POSTING] }
  }
  if (t.startsWith('Availability check') || t.startsWith('Delivery waits')) {
    const got = t.match(/confirms (?:all )?(\d+)/)?.[1] ?? '6'
    const waits = t.startsWith('Delivery waits')
    return { module: 'Availability (ATP)', input: ['Material, plant:   TG11, 1710', 'Requested:         10 units, on the requested date'], check: waits ? ['partial delivery: not allowed', 'full quantity: only on a later date'] : [`available on that date: ${got === '10' ? 'at least 10' : got}`], reply: waits ? undefined : got === '10' ? 'Confirmed: 10 units on the requested date.' : `Confirmed: ${got} units on the requested date, ${10 - Number(got)} later.`, code: waits ? 'Waiting' : got === '10' ? 'Confirmed' : 'Partly confirmed', facts: [NO_POSTING] }
  }
  if (t.startsWith('Waiting for the customer')) return { module: FI, input: ['Customer:          17100001', `Open item:         ${doc('Billing document')?.number}, ${entry('Billing')?.lines[0]?.debit}`, 'Payment:           none yet'], code: 'Open', facts: [['Next', 'A reminder (dunning) once the due date has passed'], NO_POSTING] }
  if (t.startsWith('No goods')) return { module: 'Inventory (MM-IM)', input: [`Purchase order:    ${po?.number}`, 'Received so far:   0 of 10'], code: 'Not yet', facts: [NO_POSTING] }
  if (t.startsWith('Nobody has released')) return { module: 'Invoice verification (MM)', input: [`Invoice:           ${invoice?.number}`, 'Payment block:     set', 'Release:           nobody yet'], code: 'Still blocked', facts: [NO_POSTING] }
  if (t.startsWith('No shipping')) return { module: 'Shipping (LE)', input: ['Item category:     service', 'Relevant for delivery: no'], code: 'Not needed', facts: [NO_POSTING] }
  return { module: 'Invoice verification (MM)', input: [`Invoice:           ${invoice?.number}`, 'Nothing on it calls for this action.'], code: 'Not needed', facts: [NO_POSTING] }
}

const TONE: Record<ProcessStep['status'], Tone> = { done: 'ok', blocked: 'bad', stopped: 'warn', skipped: 'info', info: 'info' }
const money = (n: number) => (n ? String(n) : '').padStart(8)

export const postingLines = (e: JournalEntry) => [`${'Account'.padEnd(31)}${'Debit'.padStart(8)}${'Credit'.padStart(8)}`, ...e.lines.map((l) => `${l.account.padEnd(31)}${money(l.debit)}${money(l.credit)}`)]

/** One trace step for each step of the run. `settings` is what the reader chose, line by line. */
export function sapTrace(r: ProcessResult, settings: string[]): Trace {
  const units = (d?: BusinessDocument) => d?.note.match(/\d+ units/)?.[0] ?? '0 units'
  const steps = r.steps.map((s): TraceStep => {
    const doc = (type: string, nth = 0) => r.documents.filter((d) => d.type === type)[nth]
    const entry = (step: string) => r.journal.find((e) => e.step === step)
    // Exceptions bring their own messages; the plain order and purchase are worded here.
    const x: Spec = s.io ? { ...s.io, doc: s.made, posting: s.posted } : specOf({ doc, entry, s, units })
    const person = s.role === 'System' ? (/Credit check|Availability/.test(s.title) ? 'Sales (SD)' : s.io ? 'SAP, by itself' : 'Scheduled job') : s.role
    const waits = s.status === 'stopped' && !x.reply
    const tone = TONE[s.status]
    const wires: Wire[] = [{ tag: waits || !x.reply ? 'State' : 'Input', from: waits || !x.reply ? x.module : person, to: x.module, lines: x.input, tone: x.reply ? 'info' : tone, code: x.reply ? undefined : x.code, how: s.app ? `Fiori app ${s.app}` : s.transaction ? `Transaction ${s.transaction}` : undefined }]
    if (x.check) wires.push({ tag: 'Check', from: x.module, to: x.module, lines: x.check, code: s.status === 'blocked' ? 'Not passed' : s.status === 'stopped' && !x.reply ? 'Not yet' : 'Passed', tone: s.status === 'blocked' ? 'bad' : s.status === 'stopped' && !x.reply ? 'warn' : 'ok' })
    if (x.change) wires.push({ tag: 'Change', from: x.module, to: x.module, lines: x.change, code: 'Saved', tone: 'ok' })
    if (x.doc) wires.push({ tag: 'Document', from: x.module, to: x.module, lines: [`Type:    ${x.doc.type}`, `Number:  ${x.doc.number}`, `Content: ${x.doc.note}`], code: 'Saved', tone: 'ok' })
    if (x.posting?.lines.length) wires.push({ tag: 'Posting', from: x.module, to: x.module === FI ? 'General ledger' : FI, lines: postingLines(x.posting), code: 'Balanced', tone: 'ok', how: 'In the same step, inside SAP' })
    if (x.sends) wires.push({ tag: x.sends.tag, from: x.module, to: x.sends.to, lines: x.sends.lines, code: 'Sent', tone: 'ok' })
    if (x.reply) wires.push({ tag: 'Answer', from: x.module, to: person, lines: [x.reply], code: x.code, tone })
    return { title: s.title, sub: [s.role, s.transaction ?? s.app].filter(Boolean).join(' · '), text: s.why, tone, code: x.code, wires, facts: [['Done by', s.role], ['Works in', x.module], ...(x.facts ?? [])], docs: s.doc ? [s.doc] : undefined, simplified: s.simplified, also: x.api && { title: 'The same step from another system', parts: x.api }, at: s.at }
  })
  const balances = Object.entries(r.balances).filter(([, v]) => v)
  return {
    input: { label: sapProcess(r.process).name, lines: settings },
    output: {
      label: 'What is there afterwards',
      lines: [r.summary, '', ...r.documents.map((d) => `${d.type.padEnd(22)}${d.number}`), ...(balances.length ? ['', 'Balances left:', ...balances.map(([a, v]) => `${a.padEnd(31)}${String(Math.abs(v!)).padStart(6)} ${v! > 0 ? 'debit' : 'credit'}`)] : [])],
      code: { complete: 'Complete', open: 'Open', blocked: 'Blocked', stopped: 'Stopped' }[r.outcome],
      tone: { complete: 'ok', open: 'warn', blocked: 'bad', stopped: 'bad' }[r.outcome] as Tone,
    },
    steps,
  }
}
