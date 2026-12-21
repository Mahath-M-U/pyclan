import type { DocLink } from '../explorer/types'
import { SAP_DOCS } from './docs'

/**
 * A small model of two SAP S/4HANA business processes, order-to-cash and
 * procure-to-pay. It follows SAP Learning: which steps create documents,
 * which post to accounting and how, and what blocks a step. Amounts are
 * invented, taxes are left out, and each simplification is labelled.
 */

export type ProcessId = 'o2c' | 'p2p'

export interface O2CSettings {
  /** A stocked material ships before billing; a service is billed from the order. */
  product: 'material' | 'service'
  stock: 'enough' | 'short'
  partial: boolean
  credit: 'within' | 'exceeded'
  creditDecision: 'none' | 'release' | 'reject'
  customerPays: boolean
}

export interface P2PSettings {
  valuation: 'moving' | 'standard'
  /** Units received before the invoice arrives (10 were ordered). */
  received: 10 | 8 | 0
  invoicePrice: 'po' | 'higher'
  /** What happens after the invoice is posted. */
  followUp: 'nothing' | 'laterReceipt' | 'creditMemo' | 'poPrice'
  manualBlock: boolean
  release: 'none' | 'auto' | 'manual'
  paymentRun: boolean
}

export type Account =
  | 'Receivables (customer)'
  | 'Sales revenue'
  | 'Cost of goods sold'
  | 'Inventory'
  | 'GR/IR clearing'
  | 'Payables (supplier)'
  | 'Price differences'
  | 'Bank'

export interface Line {
  account: Account
  debit: number
  credit: number
}

export interface JournalEntry {
  step: string
  lines: Line[]
}

export type StepStatus = 'done' | 'blocked' | 'stopped' | 'skipped' | 'info'

export interface ProcessStep {
  title: string
  role: string
  /** The classic SAP GUI transaction, where one is commonly used. */
  transaction?: string
  /** A named SAP Fiori app, only where SAP Learning names it. */
  app?: string
  status: StepStatus
  why: string
  doc?: DocLink
  simplified?: string
}

export interface BusinessDocument {
  type: string
  number: string
  note: string
}

export interface ProcessResult {
  process: ProcessId
  steps: ProcessStep[]
  documents: BusinessDocument[]
  journal: JournalEntry[]
  /** Account balances, debit positive. */
  balances: Partial<Record<Account, number>>
  outcome: 'complete' | 'open' | 'blocked' | 'stopped'
  summary: string
  /** Facts the challenges check. */
  facts: {
    deliveredQty: number
    billedAmount: number
    paid: boolean
    blockReasons: string[]
    released: boolean
    creditCase: boolean
    openQty: number
  }
}

const PRICE = 100
const COST = 60
const SERVICE_PRICE = 400
const PO_PRICE = 50
const HIGH_PRICE = 55
const ORDERED = 10

function balancesOf(journal: JournalEntry[]): Partial<Record<Account, number>> {
  const b: Partial<Record<Account, number>> = {}
  for (const e of journal) for (const l of e.lines) b[l.account] = (b[l.account] ?? 0) + l.debit - l.credit
  return b
}

const post = (step: string, ...lines: [Account, number, number][]): JournalEntry => ({
  step,
  lines: lines.filter(([, d, c]) => d !== 0 || c !== 0).map(([account, debit, credit]) => ({ account, debit, credit })),
})

export const DEFAULT_O2C: O2CSettings = { product: 'material', stock: 'enough', partial: false, credit: 'within', creditDecision: 'none', customerPays: true }
export const DEFAULT_P2P: P2PSettings = { valuation: 'moving', received: 10, invoicePrice: 'po', followUp: 'nothing', manualBlock: false, release: 'none', paymentRun: true }

export function runO2C(s: O2CSettings): ProcessResult {
  const steps: ProcessStep[] = []
  const documents: BusinessDocument[] = []
  const journal: JournalEntry[] = []
  const service = s.product === 'service'
  let creditCase = false
  const finish = (outcome: ProcessResult['outcome'], summary: string, delivered: number, billed: number, paid: boolean, openQty: number): ProcessResult => ({
    process: 'o2c',
    steps,
    documents,
    journal,
    balances: balancesOf(journal),
    outcome,
    summary,
    facts: { deliveredQty: delivered, billedAmount: billed, paid, blockReasons: [], released: false, creditCase, openQty },
  })

  documents.push({ type: 'Sales order', number: '1000123', note: service ? '1 service item' : `${ORDERED} units at ${PRICE} each` })
  steps.push({
    title: service ? 'Sales order created for a service' : `Sales order created for ${ORDERED} units`,
    role: 'Sales representative',
    transaction: 'VA01',
    status: 'done',
    why: 'A sales order is a commitment to the customer. It posts nothing to accounting yet.',
    doc: SAP_DOCS.postings,
  })

  if (s.credit === 'exceeded') {
    creditCase = true
    steps.push({
      title: 'Credit check fails: the order is blocked',
      role: 'System',
      status: 'blocked',
      why: 'The order value takes the customer over the credit limit in their credit segment, so SAP Credit Management blocks the order and creates a credit case, a documented credit decision, for a credit analyst.',
      doc: SAP_DOCS.credit,
      simplified: 'Which follow-on steps a credit block stops depends on configuration; the simulator stops the whole process until the case is decided.',
    })
    if (s.creditDecision === 'none') {
      steps.push({ title: 'Waiting for the credit analyst', role: 'Credit analyst', app: 'Manage Documented Credit Decisions', status: 'stopped', why: 'Nobody has decided the credit case yet, so the order goes no further.', doc: SAP_DOCS.credit })
      return finish('blocked', 'The order is blocked by the credit check and waits for a credit analyst.', 0, 0, false, ORDERED)
    }
    if (s.creditDecision === 'reject') {
      steps.push({ title: 'Credit analyst rejects the case', role: 'Credit analyst', app: 'Manage Documented Credit Decisions', status: 'stopped', why: 'The analyst rejects the credit case with a reason and a note, so the order is not processed further.', doc: SAP_DOCS.credit })
      return finish('stopped', 'The credit analyst rejected the order. Nothing was delivered or billed.', 0, 0, false, ORDERED)
    }
    steps.push({ title: 'Credit analyst releases the order', role: 'Credit analyst', app: 'Manage Documented Credit Decisions', status: 'done', why: 'The analyst reviews the case and releases it for further processing.', doc: SAP_DOCS.credit })
  } else {
    steps.push({ title: 'Credit check passes', role: 'System', status: 'info', why: 'The order stays within the customer’s credit limit, so it is not blocked.', doc: SAP_DOCS.credit })
  }

  if (service) {
    steps.push({ title: 'No shipping step for a service', role: 'System', status: 'skipped', why: 'A service is not shipped, so billing is triggered directly from the sales order.', doc: SAP_DOCS.o2c })
    documents.push({ type: 'Billing document', number: '90000456', note: `Service, ${SERVICE_PRICE}` })
    journal.push(post('Billing', ['Receivables (customer)', SERVICE_PRICE, 0], ['Sales revenue', 0, SERVICE_PRICE]))
    steps.push({ title: 'Billing document posts the receivable', role: 'Billing clerk', transaction: 'VF01', status: 'done', why: 'Billing debits the customer’s receivable and credits sales revenue. There is no cost of goods sold, because no goods left stock.', doc: SAP_DOCS.sdIntegration })
    return payment(SERVICE_PRICE, 0, 0)
  }

  const available = s.stock === 'enough' ? ORDERED : 6
  if (available < ORDERED) {
    steps.push({
      title: `Availability check confirms ${available} of ${ORDERED} today`,
      role: 'System',
      status: 'info',
      why: 'Only part of the quantity is available on the requested date, so ATP proposes a later date for the rest. Whether the customer gets a partial delivery depends on the delivery agreements in the order.',
      doc: SAP_DOCS.atp,
    })
    if (!s.partial) {
      steps.push({ title: 'Delivery waits for the full quantity', role: 'Shipping specialist', status: 'stopped', why: 'The order does not allow partial delivery, so nothing ships until all units are available on the proposed later date.', doc: SAP_DOCS.atp })
      return finish('open', `Only ${available} of ${ORDERED} units are available, and the order does not allow partial delivery, so nothing ships today.`, 0, 0, false, ORDERED)
    }
  } else {
    steps.push({ title: `Availability check confirms all ${ORDERED} units`, role: 'System', status: 'info', why: 'There is enough stock on the requested date, so the item is confirmed and the material is reserved for it.', doc: SAP_DOCS.atp })
  }

  documents.push({ type: 'Outbound delivery', number: '80000789', note: `${available} units` })
  steps.push({ title: `Outbound delivery created for ${available} units`, role: 'Shipping specialist', transaction: 'VL01N', status: 'done', why: 'The delivery copies the confirmed quantity from the order and is the basis for picking and goods issue. It posts nothing to accounting.', doc: SAP_DOCS.postings })

  const cogs = available * COST
  documents.push({ type: 'Material document', number: '4900001234', note: `Goods issue, ${available} units` })
  journal.push(post('Goods issue', ['Cost of goods sold', cogs, 0], ['Inventory', 0, cogs]))
  steps.push({ title: 'Goods issue posted: stock leaves the warehouse', role: 'Shipping specialist', transaction: 'VL02N', status: 'done', why: `Goods issue debits cost of goods sold and credits inventory, at the material’s value (${COST} a unit here).`, doc: SAP_DOCS.sdIntegration })

  const billed = available * PRICE
  documents.push({ type: 'Billing document', number: '90000456', note: `${available} units, ${billed}` })
  journal.push(post('Billing', ['Receivables (customer)', billed, 0], ['Sales revenue', 0, billed]))
  steps.push({ title: 'Billing document posts the receivable', role: 'Billing clerk', transaction: 'VF01', status: 'done', why: 'Billing, after goods issue, debits the customer’s receivable and credits sales revenue.', doc: SAP_DOCS.sdIntegration })

  return payment(billed, available, ORDERED - available)

  function payment(amount: number, delivered: number, open: number): ProcessResult {
    if (!s.customerPays) {
      steps.push({ title: 'Waiting for the customer’s payment', role: 'Accounts receivable', status: 'stopped', why: 'The receivable stays open until the customer pays.', doc: SAP_DOCS.postings })
      return finish('open', `Billed ${amount}; the receivable is still open.`, delivered, amount, false, open)
    }
    documents.push({ type: 'Journal entry', number: '1400000321', note: `Incoming payment, ${amount}` })
    journal.push(post('Incoming payment', ['Bank', amount, 0], ['Receivables (customer)', 0, amount]))
    steps.push({ title: 'Incoming payment clears the receivable', role: 'Accounts receivable', transaction: 'F-28', status: 'done', why: 'The payment debits the bank and credits the receivable, so the open item is cleared.', doc: SAP_DOCS.postings })
    if (open > 0) return finish('open', `Delivered, billed and paid for ${delivered} units. ${open} units are still open for a later delivery.`, delivered, amount, true, open)
    return finish('complete', `Order to cash complete: billed and paid ${amount}.`, delivered, amount, true, 0)
  }
}

export function runP2P(s: P2PSettings): ProcessResult {
  const steps: ProcessStep[] = []
  const documents: BusinessDocument[] = []
  const journal: JournalEntry[] = []
  const g = s.received
  const p = s.invoicePrice === 'higher' ? HIGH_PRICE : PO_PRICE
  const variance = (qty: number) => qty * (p - PO_PRICE)
  const varAccount: Account = s.valuation === 'standard' ? 'Price differences' : 'Inventory'

  documents.push({ type: 'Purchase requisition', number: '10004567', note: `${ORDERED} units` })
  steps.push({ title: 'Purchase requisition approved', role: 'Requester', transaction: 'ME51N', status: 'done', why: 'A department asks for the material. The purchasing employee reviews requisitions and finds a supplier. No posting.', doc: SAP_DOCS.p2p })
  documents.push({ type: 'Purchase order', number: '4500012345', note: `${ORDERED} units at ${PO_PRICE}` })
  steps.push({ title: `Purchase order sent: ${ORDERED} units at ${PO_PRICE}`, role: 'Purchaser', transaction: 'ME21N', status: 'done', why: 'The purchase order is the agreement with the supplier, and the reference for goods receipt and invoice. It posts nothing to accounting.', doc: SAP_DOCS.postings })

  if (g > 0) {
    documents.push({ type: 'Material document', number: '5000006789', note: `Goods receipt, ${g} units` })
    journal.push(post('Goods receipt', ['Inventory', g * PO_PRICE, 0], ['GR/IR clearing', 0, g * PO_PRICE]))
    steps.push({ title: `Goods receipt: ${g} of ${ORDERED} units arrive`, role: 'Warehouse clerk', transaction: 'MIGO', status: 'done', why: 'The goods receipt checks the quantity against the purchase order and debits inventory against the GR/IR clearing account, at the PO price.', doc: SAP_DOCS.postings })
  } else {
    steps.push({ title: 'No goods received yet', role: 'Warehouse clerk', status: 'skipped', why: 'The invoice arrives before the goods.', doc: SAP_DOCS.variances })
  }

  // Invoice for all 10 units at price p.
  const reasons: string[] = []
  if (ORDERED > g) reasons.push('Quantity')
  if (p !== PO_PRICE) reasons.push('Price')
  const undelivered = ORDERED - g
  documents.push({ type: 'Supplier invoice', number: '5105600111', note: `${ORDERED} units at ${p}` })
  journal.push(
    post(
      'Supplier invoice',
      ['GR/IR clearing', g * PO_PRICE + undelivered * p, 0],
      [varAccount, variance(g), 0],
      ['Payables (supplier)', 0, ORDERED * p],
    ),
  )
  const blocked = reasons.length > 0 || s.manualBlock
  steps.push({
    title: blocked ? `Supplier invoice posted, blocked for payment (${[...reasons, ...(s.manualBlock ? ['Manual block'] : [])].join(', ')})` : 'Supplier invoice posted and matched',
    role: 'Accounts payable clerk',
    transaction: 'MIRO',
    status: blocked ? 'blocked' : 'done',
    why:
      (reasons.length
        ? `Three-way match: the invoice is compared with the purchase order and the goods receipt. ${reasons.includes('Quantity') ? `It bills ${ORDERED} units but only ${g} were received. ` : ''}${reasons.includes('Price') ? `It charges ${p} a unit against a PO price of ${PO_PRICE}, above the tolerance. ` : ''}An invoice above a tolerance limit can still be posted, but it is automatically blocked for payment, and the block applies to the whole invoice.`
        : 'Three-way match: quantity and price agree with the purchase order and the goods receipt, so the invoice is not blocked.') +
      (s.manualBlock ? ' A manual payment block was also set on the invoice header.' : '') +
      ` The posting debits GR/IR, credits the supplier’s payable${variance(g) ? `, and posts the price variance of ${variance(g)} to ${s.valuation === 'standard' ? 'a price difference account (standard price)' : 'the stock account (moving average price)'}` : ''}${undelivered ? `; the value of the ${undelivered} undelivered units stays in GR/IR` : ''}.`,
    doc: SAP_DOCS.variances,
    simplified: s.invoicePrice === 'higher' ? 'Tolerance limits are set per company code; the simulator assumes a 10% price difference is above them. With a moving average price it assumes enough stock is on hand to absorb the variance.' : undefined,
  })

  const valid = new Set(reasons)
  if (s.followUp === 'laterReceipt' && undelivered > 0) {
    const value = undelivered * p
    documents.push({ type: 'Material document', number: '5000006790', note: `Goods receipt, ${undelivered} units` })
    journal.push(
      post('Later goods receipt', ['Inventory', s.valuation === 'standard' ? undelivered * PO_PRICE : value, 0], ['Price differences', s.valuation === 'standard' ? variance(undelivered) : 0, 0], ['GR/IR clearing', 0, value]),
    )
    valid.delete('Quantity')
    steps.push({ title: `Remaining ${undelivered} units received`, role: 'Warehouse clerk', transaction: 'MIGO', status: 'done', why: 'The rest of the delivery arrives. Units already invoiced are valued at the invoice price, which clears what was left in GR/IR. The quantity block is no longer valid.', doc: SAP_DOCS.variances })
  } else if (s.followUp === 'creditMemo' && undelivered > 0) {
    const value = undelivered * p
    documents.push({ type: 'Supplier credit memo', number: '5105600112', note: `${undelivered} units at ${p}` })
    journal.push(post('Supplier credit memo', ['Payables (supplier)', value, 0], ['GR/IR clearing', 0, value]))
    valid.delete('Quantity')
    steps.push({ title: `Supplier credit memo for the ${undelivered} missing units`, role: 'Accounts payable clerk', transaction: 'MIRO', status: 'done', why: 'The supplier will not send the rest, so a credit memo takes the undelivered units off the invoice. That makes the quantity block obsolete.', doc: SAP_DOCS.release, simplified: 'The credit memo is shown reversing exactly the undelivered value in GR/IR.' })
  } else if (s.followUp === 'poPrice' && p !== PO_PRICE) {
    valid.delete('Price')
    steps.push({ title: `Purchase order price changed to ${p}`, role: 'Purchaser', transaction: 'ME22N', status: 'done', why: 'The buyer confirms the supplier’s new price and changes the purchase order. That makes the price block obsolete.', doc: SAP_DOCS.release, simplified: 'The simulator does not re-value postings made before the price change.' })
  } else if (s.followUp !== 'nothing') {
    steps.push({ title: 'Follow-up action does not apply', role: 'System', status: 'skipped', why: 'Nothing on this invoice needs that action.' })
  }

  let released = !blocked
  if (blocked) {
    if (s.release === 'auto') {
      if (valid.size === 0 && !s.manualBlock) {
        released = true
        steps.push({ title: 'Automatic release: every blocking reason is gone', role: 'System', transaction: 'MRBR', app: 'Release Blocked Invoices', status: 'done', why: 'Automatic release checks each blocking reason, deletes those no longer valid, and releases the invoice when none are left.', doc: SAP_DOCS.release })
      } else {
        const still = [...valid, ...(s.manualBlock ? ['manual header block'] : [])].join(' and ')
        steps.push({
          title: 'Automatic release leaves the invoice blocked',
          role: 'System',
          transaction: 'MRBR',
          app: 'Release Blocked Invoices',
          status: 'blocked',
          why: s.manualBlock && valid.size === 0
            ? 'All variance reasons are gone, but the invoice also has a manual payment block on its header. Such invoices are not released automatically and must be released separately.'
            : `Automatic release only deletes reasons that are no longer valid. Still valid: ${still}.`,
          doc: SAP_DOCS.release,
        })
      }
    } else if (s.release === 'manual') {
      released = true
      steps.push({ title: 'Invoice released manually', role: 'Accounts payable lead', transaction: 'MRBR', app: 'Release Blocked Invoices', status: 'done', why: 'An authorised person releases the invoice, accepting any remaining variance. Authorization objects control which blocking reasons a user may delete.', doc: SAP_DOCS.release })
    } else {
      steps.push({ title: 'Nobody has released the invoice', role: 'Accounts payable', status: 'blocked', why: 'A blocked invoice must be released in a separate step before it can be paid.', doc: SAP_DOCS.release })
    }
  }

  const balances = balancesOf(journal)
  const owed = -(balances['Payables (supplier)'] ?? 0)
  let paid = false
  if (s.paymentRun) {
    if (released) {
      documents.push({ type: 'Payment document', number: '1500000999', note: `Paid ${owed}` })
      journal.push(post('Payment run', ['Payables (supplier)', owed, 0], ['Bank', 0, owed]))
      paid = true
      steps.push({ title: `Payment run pays the supplier ${owed}`, role: 'Accounts payable', transaction: 'F110', status: 'done', why: 'With no block, the payment program pays the invoice: payables are debited and the bank is credited.', doc: SAP_DOCS.postings })
    } else {
      steps.push({ title: 'Payment run skips the blocked invoice', role: 'Accounts payable', transaction: 'F110', status: 'blocked', why: 'The payment program only pays invoices with no payment block.', doc: SAP_DOCS.p2p })
    }
  }

  const final = balancesOf(journal)
  const grir = final['GR/IR clearing'] ?? 0
  const outcome: ProcessResult['outcome'] = paid ? (grir === 0 ? 'complete' : 'open') : released ? 'open' : 'blocked'
  const summary = paid
    ? grir === 0
      ? `Procure to pay complete: the supplier was paid ${owed} and GR/IR is back to zero.`
      : `The supplier was paid ${owed}, but GR/IR still holds ${Math.abs(grir)}: goods and invoice do not match yet.`
    : released
      ? 'The invoice is released but has not been paid yet.'
      : valid.size || s.manualBlock
        ? `The invoice is blocked for payment (${[...valid, ...(s.manualBlock ? ['manual block'] : [])].join(', ')}).`
        : 'Every blocking reason is gone, but nobody has released the invoice yet.'

  return {
    process: 'p2p',
    steps,
    documents,
    journal,
    balances: final,
    outcome,
    summary,
    facts: { deliveredQty: g + (s.followUp === 'laterReceipt' ? undelivered : 0), billedAmount: ORDERED * p, paid, blockReasons: reasons, released, creditCase: false, openQty: undelivered },
  }
}
