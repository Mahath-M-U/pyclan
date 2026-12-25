import { AlertTriangle, Archive, Banknote, BellRing, Boxes, Check, CircleSlash, FileCheck2, Forward, Handshake, Hourglass, PackageCheck, Printer, Receipt, ShieldAlert, ShoppingCart, Trash2, Truck, Undo2 } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { LN_DOCS } from './docs'
import { INV, MAPPING, NOTHING, SO, io, openRun } from './model'
import type { ProcessResult } from './model'

/** Order to cash in Infor LN: the sales order procedure, and the money that follows it. */

export type O2CSettings = {
  item: 'inventory' | 'noninventory' | 'direct'
  cancelled: boolean
  confirmation: 'notUsed' | 'confirmed' | 'waiting'
  credit: 'within' | 'over' | 'overdue'
  release: 'none' | 'soft' | 'firm'
  releasedBy: 'you' | 'controller'
  customerPaid: boolean
  hold: 'none' | 'margin' | 'compliance' | 'priceStage'
  holdSolved: boolean
  stock: 'enough' | 'short'
  backorder: 'waiting' | 'delivered' | 'cancelled'
  mapping: 'ok' | 'error' | 'fixed'
  invoicing: 'released' | 'notReleased'
  returned: 'none' | 'credited' | 'notCredited'
  receipt: 'full' | 'short' | 'shortWrittenOff' | 'unallocated' | 'assigned' | 'reminded' | 'badDebt'
  processDelivered: boolean
}

export const DEFAULT_O2C: O2CSettings = {
  item: 'inventory',
  cancelled: false,
  confirmation: 'notUsed',
  credit: 'within',
  release: 'none',
  releasedBy: 'controller',
  customerPaid: false,
  hold: 'none',
  holdSolved: false,
  stock: 'enough',
  backorder: 'waiting',
  mapping: 'ok',
  invoicing: 'released',
  returned: 'none',
  receipt: 'full',
  processDelivered: true,
}

const HOLDS = {
  margin: { what: 'the margin is too low', check: ['margin on the line: 4%', 'lowest margin allowed: 10%'], who: 'Sales manager', fix: 'The sales manager accepts the low margin for this order and releases the hold.', session: 'Blocked Sales Order (Lines) (tdsls4520m000)' },
  compliance: { what: 'the export compliance check fails', check: ['country of the ship-to partner: licence needed', 'licence: none on file'], who: 'Compliance officer', fix: 'The export licence is recorded, the check is repeated and passes, and the hold is released.', session: 'Blocked Sales Order (Lines) (tdsls4520m000)' },
  priceStage: { what: 'the price is still provisional', check: ['price stage: provisional', 'this stage blocks the order'], who: 'Sales', fix: 'The final price is agreed and the price stage is updated. This hold cannot be released in Blocked Sales Order (Lines): only a new price stage removes it.', session: undefined },
}

export function runO2C(s: O2CSettings): ProcessResult {
  const b = openRun('o2c')
  const { facts, stop } = b
  const D = LN_DOCS
  const direct = s.item === 'direct'

  b.step({ at: 'create', title: 'Create the sales order', role: 'Sales', session: 'Sales Order - Lines (tdsls4100m900)', status: 'done', why: 'Orders can also come from contracts, quotations or EDI, or be copied from another order.', doc: D.salesProcedure })

  if (s.cancelled) {
    b.step({ at: 'cancel', title: 'Customer cancels the order', role: 'Sales', session: 'Sales Order - Lines (tdsls4100m900)', status: 'stopped', why: 'Nothing has shipped, so the order lines are cancelled with a reason. The order stays in the system and can be found later.', doc: D.salesProcedure, io: io('Sales', [`Order:             ${SO}`, 'Action:            Cancel', 'Reason:            customer request'], 'Cancelled', { check: ['delivered: 0 of 10 pcs'], change: ['Order lines:       cancelled'], reply: 'The order lines are cancelled.', facts: [NOTHING] }) })
    return stop('stopped', 'The customer cancelled before anything shipped. Nothing was delivered or invoiced.')
  }

  const creditHold = s.credit !== 'within'
  if (creditHold) {
    facts.blockedAt = 'creation'
    const overdue = s.credit === 'overdue'
    b.step({
      at: 'hold',
      title: overdue ? 'Order is blocked: overdue invoices' : 'Order is blocked: credit',
      role: 'LN',
      status: 'blocked',
      why: overdue ? 'The customer has invoices that are past their due date for longer than the company allows, so LN puts the order on hold.' : 'The open order balance exceeds the customer’s credit limit, so LN puts the order on hold with a credit hold reason.',
      doc: D.blocking,
      simplified: 'Where the block applies is set per order type (“Block As of Activity”). Here it applies when the order is created and again at release to Warehousing.',
      io: overdue ? io('Sales', [`Order:             ${SO}`, 'Business partner:  BP000204'], 'Blocked', { check: ['oldest open invoice: 45 days overdue', 'allowed: 30 days'], change: ['Order:             on hold', 'Hold reason:       overdue invoices'], reply: 'The order is on hold.', facts: [NOTHING] }) : undefined,
    })
    if (s.release === 'none') return stop('blocked', 'The order is on credit hold and nobody has released it.')
    if (s.releasedBy === 'you') {
      b.step({ at: 'hold', title: 'Try to release the credit hold', role: 'You', session: 'Blocked Sales Order (Lines) (tdsls4520m000)', status: 'blocked', why: 'Your Sales User Profile (tdsls0139m000) does not have “Can Release Credit Held Orders”, so you cannot release it.', doc: D.blocking, simplified: 'Whether a user may release is a setting in each company; here you lack it.' })
      return stop('blocked', 'You are not allowed to release credit-held orders. Someone with that authority must do it.')
    }
    b.step({ at: 'release', title: `${s.release === 'soft' ? 'Soft' : 'Firm'} release of the credit hold`, role: 'Credit controller', session: 'Blocked Sales Order (Lines) (tdsls4520m000)', status: 'done', why: s.release === 'soft' ? 'A soft release lets the order continue, but LN blocks it again at the next phase if the credit criteria still apply.' : 'A firm release does not block the order again for the same credit reason.', doc: D.blocking })
  }

  if (s.hold !== 'none') {
    const h = HOLDS[s.hold]
    b.step({ at: 'hold', title: `Order is on hold: ${h.what}`, role: 'LN', status: 'blocked', why: `LN found that ${h.what}, and gave the order a hold reason. An order can have several hold reasons, and each one has to go.`, doc: D.blocking, io: io('Sales', [`Order:             ${SO}`], 'On hold', { check: h.check, change: ['Order:             on hold'], reply: 'The order is on hold.', facts: [NOTHING] }) })
    if (!s.holdSolved) return stop('blocked', `The order is on hold because ${h.what}.`)
    b.step({ at: 'release', title: 'The reason for the hold is settled', role: h.who, session: h.session, status: 'done', why: h.fix, doc: D.blocking, io: io('Sales', [`Order:             ${SO}`, s.hold === 'priceStage' ? 'Price stage:       final' : 'Action:            release'], 'Released', { check: ['the user has the authority'], change: ['Order:             no longer on hold'], reply: 'The hold is gone.', facts: [NOTHING] }) })
  }

  if (s.confirmation === 'waiting') {
    b.step({ at: 'confirm', title: 'Wait for the customer to confirm', role: 'Customer', status: 'stopped', why: 'Use Confirmation is set in the order terms, so the customer must confirm the goods before the order can be approved.', doc: D.salesProcedure })
    return stop('stopped', 'The order waits for the customer’s confirmation before it can be approved.')
  }
  if (s.confirmation === 'confirmed') b.step({ at: 'confirm', title: 'Customer confirms the goods', role: 'Customer', status: 'done', why: 'Use Confirmation is set, and the customer has confirmed.', doc: D.salesProcedure })

  b.step({ at: 'approve', title: 'Approve the sales order', role: 'Sales', session: 'Approve Sales Orders (tdsls4211m000)', status: 'done', why: 'Approval is a mandatory step in the sales order procedure.', doc: D.salesProcedure })
  facts.approved = true
  b.step({ at: 'print', title: 'Print the acknowledgement (optional)', role: 'Sales', session: 'Print Sales Order Acknowledgements/RMAs (tdsls4401m000)', status: 'info', why: 'Optional. After printing, the order can still be changed.', doc: D.salesProcedure })

  let shipped = 10
  if (s.item === 'inventory') {
    if (creditHold && s.release === 'soft' && !s.customerPaid) {
      facts.blockedAt = 'release to Warehousing'
      b.step({ at: 'hold', title: 'Release to Warehousing: blocked again', role: 'LN', session: 'Release Sales Orders to Warehousing (tdsls4246m000)', status: 'blocked', why: s.credit === 'overdue' ? 'It was a soft release and the invoices are still overdue, so LN blocks the order again at this phase.' : 'It was a soft release and the customer is still over the credit limit, so LN blocks the order again at this phase.', doc: D.blocking, io: io('Sales', [`Order from, to:    ${SO}, ${SO}`, 'Action:            Release'], 'Blocked again', { check: ['it was a soft release, so credit is checked again', s.credit === 'overdue' ? 'invoices are still overdue' : 'open balance is still over the credit limit'], reply: 'The order is on credit hold again.', facts: [NOTHING] }) })
      return stop('blocked', 'The soft release did not last: the order is blocked again at release to Warehousing.')
    }
    b.step({ at: 'toWarehouse', title: 'Release to Warehousing', role: 'Sales', session: 'Release Sales Orders to Warehousing (tdsls4246m000)', status: 'done', why: 'Tells the warehouse what to ship and creates a warehousing order (whinh2100m000). The order type must be linked to a warehousing order type.', doc: D.salesProcedure })
    const issue = { step: 'Shipment from the warehouse (a warehouse issue)', what: `An integration transaction for Financials. ${MAPPING}` }
    if (s.stock === 'enough') {
      b.step({ at: 'ship', title: 'Ship and confirm the shipment', role: 'Warehouse', status: 'done', why: 'Confirmed shipments are reported back to Sales (Sales Order Actual Delivery Lines, tdsls4106m000).', doc: D.salesProcedure, finance: issue })
    } else {
      const ship = (qty: number, title: string, why: string) => b.step({ at: 'ship', title, role: 'Warehouse', status: 'done', why, doc: D.salesBackorders, finance: { ...issue, step: `Shipment of ${qty} units from the warehouse (a warehouse issue)` }, io: io('Warehousing', [`Warehousing order: for ${SO}`, `Picked, shipped:   ${qty} pcs`, 'Action:            Confirm shipment'], 'Shipped', { change: [`Stock TG11:        ${qty} pcs less`], sends: { to: 'Sales', tag: 'Delivery', lines: [`Order ${SO}: ${qty} pcs delivered`] }, reply: 'Shipment confirmed.' }) })
      ship(6, 'Ship 6 of 10 units', 'Only 6 units are in stock. They are shipped, and the 4 that are missing are reported back to Sales.')
      const cancel = s.backorder === 'cancelled'
      const back = { at: 'backorder', role: 'Sales', doc: D.salesBackorders }
      b.step({ ...back, title: cancel ? 'The backorder of 4 units is cancelled' : 'A backorder of 4 units is confirmed', status: cancel ? 'stopped' : 'info', why: cancel ? 'The customer no longer wants the rest. The backorder quantity is set to zero, and the line counts as finished with 6 units.' : 'LN proposes a backorder for what was not shipped. Sales confirms it with a new date, and it becomes a new delivery on the same order line.', io: io('Sales', [`Order:             ${SO}`, 'Delivered:         6 of 10 pcs', `Backorder:         ${cancel ? '0' : '4'} pcs`], cancel ? 'Cancelled' : 'Confirmed', { check: ['ordered 10, delivered 6 → 4 short'], reply: cancel ? 'No backorder is created.' : 'The backorder is confirmed.', facts: [NOTHING] }) })
      if (s.backorder === 'delivered') ship(4, 'Ship the backorder of 4 units', 'New stock has arrived, and the rest is shipped on the same order line.')
      shipped = s.backorder === 'delivered' ? 10 : 6
    }
  } else if (direct) {
    b.step({ at: 'toWarehouse', title: 'Release to Warehousing', role: 'Sales', status: 'skipped', why: 'Direct deliveries are never released to Warehousing: your warehouse does not touch the goods.', doc: D.directDelivery })
    b.step({ at: 'direct', title: 'Purchase order for the direct delivery', role: 'Buyer', status: 'done', why: 'The sales order line leads to a purchase advice, which becomes a purchase order by itself or by hand. The supplier is told to ship to your customer. The order type has to allow purchase orders.', doc: D.directDelivery, io: io('Purchase', [`For sales order:   ${SO}`, 'Item, quantity:    TG11, 10 pcs', 'Ship to:           the customer, BP000204'], 'Created', { check: ['Allow Purchase Orders on the order type: yes'], change: ['Purchase order:    PUR000460'], reply: 'Purchase order PUR000460 is saved.', facts: [NOTHING] }) })
    b.step({ at: 'direct', title: 'Supplier ships to the customer', role: 'Supplier', status: 'done', why: 'The supplier reports the shipment. The receipt is recorded on the purchase order, and the sales line counts as delivered. If less arrives than ordered, a backorder is created in Sales.', doc: D.directDelivery, finance: { step: 'Direct delivery', what: `The cost of the goods comes from the purchase, not from your stock. ${MAPPING}` }, io: io('Purchase', ['Purchase order:    PUR000460', 'Delivered:         10 pcs'], 'Delivered', { change: ['Purchase line:     received'], sends: { to: 'Sales', tag: 'Delivery', lines: [`Order ${SO}: 10 pcs delivered`] }, reply: 'The delivery is recorded.' }) })
  } else {
    b.step({ at: 'toWarehouse', title: 'Release to Warehousing', role: 'Sales', status: 'skipped', why: 'A noninventory item is not released to Warehousing. Direct deliveries are never released to Warehousing either.', doc: D.salesProcedure })
    b.step({ at: 'record', title: 'Record the delivery in Sales', role: 'Sales', session: 'Sales Deliveries (tdsls4101m200)', status: 'done', why: 'Deliveries of items not released to Warehousing are recorded in Sales.', doc: D.salesProcedure })
  }
  facts.shipped = true

  if (s.mapping !== 'ok' && s.item !== 'noninventory') {
    const base = { at: 'mapping', doc: D.integrationTransactions }
    b.step({ ...base, title: 'The integration transaction has a mapping error', role: 'LN', session: 'Integration Transactions (tfgld4582m000)', status: 'blocked', why: 'The mapping scheme has no ledger account for this item group. The goods have left, and Sales sees nothing wrong, but Financials does not know about the cost.', io: io('Financials', ['Origin:            shipment', 'Status:            Mapping Error'], 'Mapping error', { check: ['mapping element item group: no ledger account'], reply: 'The transaction is not posted.' }) })
    if (s.mapping === 'fixed') b.step({ ...base, title: 'Mapping scheme corrected and posting repeated', role: 'Financial controller', session: 'Integration Transactions (tfgld4582m000)', status: 'done', why: 'The missing account is added to a new version of the mapping scheme, the scheme is activated, and the transaction is mapped and posted again.', io: io('Financials', ['Mapping scheme:    item group added, active', 'Action:            map and post again'], 'Posted', { check: ['ledger account found', 'period is open'], reply: 'The transaction is posted.' }) })
  }

  if (s.invoicing === 'notReleased') {
    b.step({ at: 'toInvoicing', title: 'Release to Invoicing', role: 'Sales', session: 'Release Sales Orders/Schedules to Invoicing (tdsls4247m000)', status: 'stopped', why: 'Not done yet, so the invoicing batch has nothing to process: it takes only lines that are Confirmed in Invoicing.', doc: D.salesProcedure })
    return stop('open', 'Delivered, but not released to Invoicing, so no invoice exists yet.')
  }
  const part = shipped < 10 ? ` for ${shipped} units` : ''
  b.step({ at: 'toInvoicing', title: 'Release to Invoicing', role: 'Sales', session: 'Release Sales Orders/Schedules to Invoicing (tdsls4247m000)', status: 'done', why: 'The invoicing data becomes “Confirmed in Invoicing” and the invoice line “Released in Sales”.', doc: D.salesProcedure, io: part ? io('Sales', [`Order from, to:    ${SO}, ${SO}`, 'Action:            Release'], 'Released', { check: [`${shipped} of 10 pcs are delivered`], sends: { to: 'Invoicing', tag: 'Invoice data', lines: [`Order ${SO}, ${shipped} pcs`, 'Status:            Confirmed in Invoicing'] }, reply: 'Released to Invoicing.', facts: [NOTHING] }) : undefined })
  b.step({ at: 'invoice', title: 'Create an invoicing batch, then compose, print and post', role: 'Invoicing', session: 'Compose/Print/Post Invoices (cisli2200m000)', status: 'done', why: 'The invoicing data becomes “Posted in Invoicing” and the sales line “Invoiced in Sales”.', doc: D.salesProcedure, finance: { step: 'Posting the sales invoice', what: `The invoice is posted from Invoicing towards Financials. ${MAPPING}` } })
  facts.invoicePosted = true

  if (s.returned !== 'none') {
    const credited = s.returned === 'credited'
    b.step({ at: 'return', title: 'Return order for 2 damaged units', role: 'Sales', session: 'Sales Order - Lines (tdsls4100m900)', status: 'done', why: 'A return is a sales order of its own, with a return order type and negative quantities. Copy from Original Document takes the item, the price and the link to the first order.', doc: D.salesReturns, finance: { step: 'Receipt of the returned goods', what: `An integration transaction, the other way round from the shipment. ${MAPPING}` }, io: io('Sales', ['Order type:        return order', `Original order:    ${SO}`, 'Quantity:          −2 pcs', 'Return reason:     damaged'], 'Received back', { check: ['at least 2 pcs were delivered on the original order'], change: ['Return order:      SAL000131'], sends: { to: 'Warehousing', tag: 'Order', lines: ['Expect back for SAL000131', 'TG11, 2 pcs, to be inspected'] }, reply: 'Return order SAL000131 is saved, and the goods are received.' }) })
    b.step({ at: 'credit', title: credited ? 'Credit note for the returned units' : 'Return order not released to Invoicing', role: credited ? 'Invoicing' : 'Sales', session: credited ? 'Invoicing 360 (cisli3600m000)' : undefined, status: credited ? 'done' : 'blocked', why: credited ? 'The return order goes through Invoicing like any other order. Because the quantity is negative, the result is a credit note, which lowers what the customer owes.' : 'The goods are back, but the return order was not released to Invoicing. The customer still gets reminders for goods they no longer have.', doc: D.salesReturns, finance: credited ? { step: 'Posting the credit note', what: `The credit note lowers the open amount of the customer. ${MAPPING}` } : undefined, io: io('Invoicing', ['Return order:      SAL000131', `Released:          ${credited ? 'yes' : 'no'}`], credited ? 'Credited' : 'Not credited', credited ? { check: ['line is Confirmed in Invoicing'], change: ['Credit note:       SLC 00000045, 2 pcs'], reply: 'Credit note SLC 00000045 is posted.' } : { facts: [NOTHING] }) })
    if (!credited) return stop('blocked', 'The goods came back, but the customer has not been credited.')
  }

  const CMG = 'Cash Management'
  const AR = 'Accounts Receivable'
  const open: string[] = []
  const receipt = (title: string, status: 'done' | 'info' | 'blocked', why: string, lines: string[], code: string, check: string[]) => b.step({ at: 'receipt', title, role: 'Cash management', session: 'Bank Transactions (tfcmg2500m000)', status, why, doc: D.creditControl, finance: { step: 'Customer receipt', what: 'The bank transaction is posted to the ledger. Accounts depend on your setup.' }, io: io(CMG, ['Pay-by BP:         BP000204', ...lines], code, { check, reply: 'The bank transaction is saved.' }) })
  switch (s.receipt) {
    case 'full':
      receipt('Customer pays the invoice', 'done', 'The receipt is entered against the invoice, or comes in with the electronic bank statement. The open amount becomes zero.', [`Invoice:           ${INV}`, 'Amount:            in full'], 'Paid', ['amount = open amount'])
      facts.paid = true
      break
    case 'short':
    case 'shortWrittenOff': {
      receipt('Customer pays a little less than invoiced', 'info', 'The receipt is assigned to the invoice, and a small difference stays open.', [`Invoice:           ${INV}`, 'Amount:            3 less than invoiced'], 'Paid in part', ['amount < open amount: 3 left'])
      if (s.receipt === 'short') open.push('a payment difference of 3 is still open')
      else {
        b.step({ at: 'writeOff', title: 'Payment difference written off', role: 'Accounts receivable', session: 'Write Off Payment Differences (tfacr2240m000)', status: 'done', why: 'Small differences cost more to chase than they are worth. This session writes off everything below the tolerance in one go.', doc: D.creditControl, finance: { step: 'Payment difference', what: 'The difference is posted to an account for payment differences.' }, io: io(AR, [`Invoice:           ${INV}`, 'Difference:        3'], 'Written off', { check: ['3 is within the tolerance'], change: ['Open amount:       0'], reply: 'The difference is written off.' }) })
        facts.paid = true
      }
      break
    }
    case 'unallocated':
    case 'assigned':
      receipt('A receipt that names no invoice', 'blocked', 'The customer is known, but the text does not say what the money is for. It is entered as an unallocated receipt, so the invoice still looks unpaid.', ['Invoice:           (none)', 'Type:              unallocated receipt'], 'Unallocated', ['no invoice number in the text'])
      if (s.receipt === 'unallocated') open.push('the receipt is not assigned to the invoice')
      else {
        b.step({ at: 'receipt', title: 'Receipt assigned to the invoice', role: 'Accounts receivable', session: 'Assign Unallocated/Advance Receipts to Invoices (tfcmg2105s000)', status: 'done', why: 'The clerk finds the invoice with the same amount and assigns the receipt to it.', doc: D.creditControl, io: io(CMG, ['Receipt:           unallocated', `Assign to:         ${INV}`], 'Assigned', { check: ['same business partner', 'amount = open amount'], change: ['Invoice:           paid', 'Unallocated:       0'], reply: 'The receipt is assigned.' }) })
        facts.paid = true
      }
      break
    case 'reminded':
    case 'badDebt':
      b.step({ at: 'remind', title: 'Overdue: a reminder letter is sent', role: 'Credit controller', session: 'Reminder Advice by Credit Analyst (tfacr3605m000)', status: 'info', why: 'When the due date and some days of margin have passed, LN creates a reminder advice. It is checked, and then the letter is printed. Each round can use a stricter text.', doc: D.creditControl, io: io(AR, ['Pay-by BP:         BP000204', 'Reminder advice:   checked'], 'Reminded', { check: [`${INV}: past its due date`, 'no dispute is recorded'], reply: 'The reminder letter is printed.', facts: [NOTHING] }) })
      if (s.receipt === 'reminded') open.push('the customer was reminded and has not paid')
      else {
        b.step({ at: 'writeOff', title: 'Bad debt written off', role: 'Authorised employee', session: 'Write Off Bad Debts (tfacr2255m000)', status: 'stopped', why: 'The customer is bankrupt. Above the limit of the user, somebody else has to approve the write-off. The sale stays in the books; the loss is posted next to it.', doc: D.badDebts, finance: { step: 'Bad debt', what: 'The open amount is posted as a loss.' }, io: io(AR, [`Invoice:           ${INV}`, 'Reason:            bankruptcy'], 'Written off', { check: ['amount is above the user limit: approved by a second person'], change: ['Open amount:       0'], reply: 'The invoice is written off.' }) })
      }
  }

  if (!s.processDelivered) return stop('open', open.length ? `Invoiced, but not processed to history yet, and ${open.join(', and ')}.` : 'Invoiced, but the order has not been processed to history yet.')
  if (s.stock === 'short' && s.item === 'inventory' && s.backorder === 'waiting') {
    b.step({ at: 'history', title: 'Process delivered orders', role: 'Sales', session: 'Process Delivered Sales Orders (tdsls4223m000)', status: 'skipped', why: 'The order still has an open backorder of 4 units, so it is not finished and stays in the regular database.', doc: D.salesProcedure, io: io('Sales', [`Order from, to:    ${SO}, ${SO}`], 'Not finished', { check: ['backorder of 4 pcs: open'], facts: [NOTHING] }) })
    return stop('open', `6 of 10 units are delivered and invoiced. A backorder of 4 is open${open.length ? `, and ${open.join(', and ')}` : ''}.`)
  }
  b.step({ at: 'history', title: 'Process delivered orders', role: 'Sales', session: 'Process Delivered Sales Orders (tdsls4223m000)', status: 'done', why: 'Moves finished orders from the regular database to the history database.', doc: D.salesProcedure })
  facts.history = true
  if (s.mapping === 'error' && s.item !== 'noninventory') open.unshift('the cost of the goods has not reached the ledger')
  if (s.receipt === 'badDebt') return stop('stopped', 'The order is finished, but the customer never paid, and the debt was written off.')
  if (open.length) return stop('open', `The order is in history, but ${open.join(', and ')}.`)
  if (s.returned === 'credited') return stop('complete', 'Sales order complete: delivered, invoiced, 2 units returned and credited, and moved to history.')
  if (shipped < 10) return stop('complete', 'Sales order complete with 6 of 10 units: the rest was cancelled.')
  return stop('complete', 'Sales order complete: approved, delivered, invoiced and moved to history.')
}

const v = (s: Values) => s as unknown as O2CSettings
const held = (s: Values) => v(s).credit !== 'within'

export const O2C_DEF: ProcessDef = {
  id: 'o2c',
  name: 'Order to cash',
  summary: 'The sales order procedure, from the order to the customer’s payment.',
  usual: { ...DEFAULT_O2C },
  fields: [
    { key: 'item', group: 'Order', label: 'Item', options: [['inventory', 'An inventory item, shipped from the warehouse'], ['noninventory', 'A noninventory item'], ['direct', 'Direct delivery by the supplier']] },
    { key: 'cancelled', group: 'Order', label: 'The customer', options: [['false', 'Keeps the order'], ['true', 'Cancels it']] },
    { key: 'confirmation', group: 'Order', label: 'Customer confirmation', options: [['notUsed', 'Not used in the order terms'], ['confirmed', 'Used, and the customer confirmed'], ['waiting', 'Used, waiting for the customer']] },
    { key: 'credit', group: 'Holds', label: 'Credit check', options: [['within', 'Within the credit limit'], ['over', 'Over the credit limit'], ['overdue', 'Invoices are overdue']] },
    { key: 'release', group: 'Holds', label: 'Credit hold release', options: [['none', 'Not released'], ['soft', 'Soft release'], ['firm', 'Firm release']], when: held },
    { key: 'releasedBy', group: 'Holds', label: 'Who releases it', options: [['controller', 'Credit controller with the authority'], ['you', 'You, without the authority']], when: (s) => held(s) && v(s).release !== 'none' },
    { key: 'customerPaid', group: 'Holds', label: 'Customer’s overdue invoices', options: [['false', 'Still unpaid'], ['true', 'Paid, now within the limit']], when: (s) => held(s) && v(s).release === 'soft' },
    { key: 'hold', group: 'Holds', label: 'Other hold reason', options: [['none', 'None'], ['margin', 'Margin too low'], ['compliance', 'Export compliance'], ['priceStage', 'Provisional price']] },
    { key: 'holdSolved', group: 'Holds', label: 'That hold reason', options: [['false', 'Not settled'], ['true', 'Settled']], when: (s) => v(s).hold !== 'none' },
    { key: 'stock', group: 'Delivery', label: 'Stock', options: [['enough', 'All 10 units'], ['short', 'Only 6 units']], when: (s) => v(s).item === 'inventory' },
    { key: 'backorder', group: 'Delivery', label: 'Backorder for the rest', options: [['waiting', 'Confirmed, not shipped yet'], ['delivered', 'Shipped later'], ['cancelled', 'Cancelled']], when: (s) => v(s).item === 'inventory' && v(s).stock === 'short' },
    { key: 'mapping', group: 'Delivery', label: 'Posting to Financials', options: [['ok', 'Works'], ['error', 'Mapping error'], ['fixed', 'Mapping error, then corrected']], when: (s) => v(s).item !== 'noninventory' },
    { key: 'invoicing', group: 'Invoicing', label: 'Release to Invoicing', options: [['released', 'Released'], ['notReleased', 'Not released yet']] },
    { key: 'returned', group: 'Invoicing', label: 'Goods sent back', options: [['none', 'None'], ['credited', '2 units, credited'], ['notCredited', '2 units, credit forgotten']], when: (s) => v(s).invoicing === 'released' },
    { key: 'receipt', group: 'Payment', label: 'Customer payment', options: [['full', 'In full'], ['short', 'A little too little'], ['shortWrittenOff', 'Too little, then written off'], ['unallocated', 'Without an invoice number'], ['assigned', 'Without a number, then assigned'], ['reminded', 'Overdue and reminded'], ['badDebt', 'Never: bad debt']], when: (s) => v(s).invoicing === 'released' },
    { key: 'processDelivered', group: 'Payment', label: 'Process delivered orders', options: [['true', 'Run'], ['false', 'Not run yet']], when: (s) => v(s).invoicing === 'released' },
  ],
  map: {
    lanes: ['Customer', 'Sales', 'Control', 'Warehouse', 'Supplier', 'Invoicing', 'Financials'],
    nodes: [
      { id: 'create', label: 'Sales order', icon: ShoppingCart, lane: 1, col: 0, main: true },
      { id: 'cancel', label: 'Cancelled', icon: CircleSlash, lane: 0, col: 1 },
      { id: 'hold', label: 'Order on hold', icon: ShieldAlert, lane: 2, col: 1 },
      { id: 'release', label: 'Hold released', icon: Check, lane: 2, col: 2 },
      { id: 'confirm', label: 'Confirmation', icon: Handshake, lane: 0, col: 2 },
      { id: 'approve', label: 'Approve', icon: FileCheck2, lane: 1, col: 3, main: true },
      { id: 'print', label: 'Print', icon: Printer, lane: 1, col: 4, main: true },
      { id: 'toWarehouse', label: 'Release to Warehousing', icon: Forward, lane: 1, col: 5, main: true },
      { id: 'ship', label: 'Ship', icon: Truck, lane: 3, col: 6, main: true },
      { id: 'backorder', label: 'Backorder', icon: Hourglass, lane: 1, col: 6 },
      { id: 'record', label: 'Record the delivery', icon: PackageCheck, lane: 1, col: 6 },
      { id: 'direct', label: 'Direct delivery', icon: Boxes, lane: 4, col: 6 },
      { id: 'mapping', label: 'Mapping error', icon: AlertTriangle, lane: 6, col: 7 },
      { id: 'toInvoicing', label: 'Release to Invoicing', icon: Forward, lane: 1, col: 8, main: true },
      { id: 'invoice', label: 'Sales invoice', icon: Receipt, lane: 5, col: 8, main: true },
      { id: 'return', label: 'Return order', icon: Undo2, lane: 1, col: 9 },
      { id: 'credit', label: 'Credit note', icon: Receipt, lane: 5, col: 9 },
      { id: 'remind', label: 'Reminder', icon: BellRing, lane: 6, col: 9 },
      { id: 'receipt', label: 'Customer receipt', icon: Banknote, lane: 6, col: 10, main: true },
      { id: 'writeOff', label: 'Write-off', icon: Trash2, lane: 6, col: 11 },
      { id: 'history', label: 'To history', icon: Archive, lane: 1, col: 11, main: true },
    ],
  },
  cases: [
    { id: 'noninventory', group: 'Order', title: 'Noninventory item', what: 'The delivery is recorded in Sales, not in the warehouse.', set: { item: 'noninventory' } },
    { id: 'direct', group: 'Order', title: 'Direct delivery', what: 'The supplier ships to your customer.', set: { item: 'direct' } },
    { id: 'cancelled', group: 'Order', title: 'Order cancelled', what: 'Nothing has shipped, so nothing is posted.', set: { cancelled: true } },
    { id: 'confirmed', group: 'Order', title: 'Customer has to confirm', what: 'The order is approved after the confirmation.', set: { confirmation: 'confirmed' } },
    { id: 'unconfirmed', group: 'Order', title: 'Confirmation missing', what: 'The order cannot be approved.', set: { confirmation: 'waiting' } },
    { id: 'credit', group: 'Holds', title: 'Over the credit limit', what: 'Nobody has released the order.', set: { credit: 'over' } },
    { id: 'notYou', group: 'Holds', title: 'Release without the authority', what: 'The user profile does not allow it.', set: { credit: 'over', release: 'firm', releasedBy: 'you' } },
    { id: 'soft', group: 'Holds', title: 'Soft release blocks again', what: 'Credit is checked again at the next phase.', set: { credit: 'over', release: 'soft' } },
    { id: 'softPaid', group: 'Holds', title: 'Soft release after a payment', what: 'The second check passes.', set: { credit: 'over', release: 'soft', customerPaid: true } },
    { id: 'firm', group: 'Holds', title: 'Firm release', what: 'The same reason does not block again.', set: { credit: 'over', release: 'firm' } },
    { id: 'overdue', group: 'Holds', title: 'Overdue invoices', what: 'The order is held although the limit is not reached.', set: { credit: 'overdue' } },
    { id: 'margin', group: 'Holds', title: 'Margin too low', what: 'The price is far too close to the cost.', set: { hold: 'margin' } },
    { id: 'marginOk', group: 'Holds', title: 'Low margin accepted', what: 'A manager releases the hold.', set: { hold: 'margin', holdSolved: true } },
    { id: 'compliance', group: 'Holds', title: 'Export compliance fails', what: 'A licence is missing.', set: { hold: 'compliance' } },
    { id: 'complianceOk', group: 'Holds', title: 'Export licence recorded', what: 'The check is repeated and passes.', set: { hold: 'compliance', holdSolved: true } },
    { id: 'price', group: 'Holds', title: 'Provisional price', what: 'Only a new price stage removes this hold.', set: { hold: 'priceStage' } },
    { id: 'priceOk', group: 'Holds', title: 'Final price agreed', what: 'The price stage is updated.', set: { hold: 'priceStage', holdSolved: true } },
    { id: 'back', group: 'Delivery', title: 'Short stock with a backorder', what: '6 units ship now, 4 stay open.', set: { stock: 'short' } },
    { id: 'backShipped', group: 'Delivery', title: 'Backorder shipped later', what: 'Two shipments complete the order line.', set: { stock: 'short', backorder: 'delivered' } },
    { id: 'backCancelled', group: 'Delivery', title: 'Backorder cancelled', what: 'The order ends with 6 units.', set: { stock: 'short', backorder: 'cancelled' } },
    { id: 'mapping', group: 'Delivery', title: 'Mapping error', what: 'The goods are gone, but the ledger does not know.', set: { mapping: 'error' } },
    { id: 'mappingFixed', group: 'Delivery', title: 'Mapping error corrected', what: 'The scheme is fixed and the posting repeated.', set: { mapping: 'fixed' } },
    { id: 'notReleased', group: 'Invoicing', title: 'Not released to Invoicing', what: 'Delivered, but no invoice exists.', set: { invoicing: 'notReleased' } },
    { id: 'return', group: 'Invoicing', title: 'Return with a credit note', what: 'A return order with negative quantities.', set: { returned: 'credited' } },
    { id: 'noCredit', group: 'Invoicing', title: 'Return without a credit note', what: 'The customer still owes money for goods sent back.', set: { returned: 'notCredited' } },
    { id: 'short', group: 'Payment', title: 'Customer pays too little', what: 'A small difference stays open.', set: { receipt: 'short' } },
    { id: 'shortOff', group: 'Payment', title: 'Payment difference written off', what: 'It is below the tolerance.', set: { receipt: 'shortWrittenOff' } },
    { id: 'unallocated', group: 'Payment', title: 'Receipt without an invoice number', what: 'The money is there, the invoice still open.', set: { receipt: 'unallocated' } },
    { id: 'assigned', group: 'Payment', title: 'Receipt assigned by hand', what: 'A clerk finds the right invoice.', set: { receipt: 'assigned' } },
    { id: 'reminded', group: 'Payment', title: 'Reminder letter', what: 'Selected, checked, then printed.', set: { receipt: 'reminded' } },
    { id: 'badDebt', group: 'Payment', title: 'Bad debt written off', what: 'A second person approves it.', set: { receipt: 'badDebt' } },
    { id: 'notProcessed', group: 'Payment', title: 'Order not moved to history', what: 'Finished orders pile up in the regular database.', set: { processDelivered: false } },
  ],
}
