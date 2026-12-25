import { Archive, Ban, Banknote, Check, ClipboardCheck, ClipboardList, Copy, FileCheck2, FileText, Forward, Hourglass, KeyRound, ListChecks, PackageCheck, PackagePlus, Printer, Scale, ShoppingBag, Undo2 } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { LN_DOCS } from './docs'
import { MAPPING, NOTHING, PINV, PO, io, openRun } from './model'
import type { ProcessResult } from './model'

/** Procure to pay in Infor LN: the purchase order procedure, the invoice and the payment. */

export type P2PSettings = {
  start: 'order' | 'requisition' | 'rejected' | 'costInvoice'
  receipt: 'full' | 'partial' | 'none' | 'over'
  hardStop: 'no' | 'warn' | 'block'
  inspection: 'none' | 'passed' | 'returned' | 'destroyed'
  rest: 'open' | 'arrives' | 'cancelled'
  duplicate: boolean
  invoicePrice: 'same' | 'within' | 'over'
  priceApproved: boolean
  hold: boolean
  paymentApproval: 'notRequired' | 'required'
  authorized: boolean
  selected: boolean
  payment: 'paid' | 'auditError' | 'auditFixed'
  processDelivered: boolean
}

export const DEFAULT_P2P: P2PSettings = {
  start: 'order',
  receipt: 'full',
  hardStop: 'warn',
  inspection: 'none',
  rest: 'open',
  duplicate: false,
  invoicePrice: 'same',
  priceApproved: false,
  hold: false,
  paymentApproval: 'notRequired',
  authorized: false,
  selected: true,
  payment: 'paid',
  processDelivered: true,
}

export function runP2P(s: P2PSettings): ProcessResult {
  const b = openRun('p2p')
  const { facts, stop } = b
  const D = LN_DOCS
  const AP = 'Accounts Payable'
  const cost = s.start === 'costInvoice'
  /** Units that count: received, accepted and paid for. */
  let qty = 10

  if (s.start === 'requisition' || s.start === 'rejected') {
    const ok = s.start === 'requisition'
    b.step({ at: 'requisition', title: 'Submit a purchase requisition', role: 'Requester', session: 'Submit Purchase Requisitions (tdpur2203m000)', status: 'done', why: 'Anyone may ask for goods without being a buyer. The requisition is a request: it orders nothing.', doc: D.requisitions, io: io('Purchase', ['Requisition:       REQ000088', 'Item, quantity:    TG11, 10 pcs', 'Needed by:         in two weeks'], 'Submitted', { change: ['Status:            Pending Approval'], reply: 'The requisition is submitted.', facts: [NOTHING] }) })
    b.step({ at: 'reqApproval', title: ok ? 'Requisition approved' : 'Requisition rejected', role: 'Approver', session: 'Purchase Requisition Approval Progress (tdpur2506m000)', status: ok ? 'done' : 'stopped', why: ok ? 'Everyone on the approval list has agreed. The session shows who has approved and whose turn it is.' : 'An approver on the list says no and gives a reason. The requester can change the requisition and submit it again.', doc: D.requisitions, io: io('Purchase', ['Requisition:       REQ000088', `Decision:          ${ok ? 'approve' : 'reject'}`], ok ? 'Approved' : 'Rejected', { reply: ok ? 'The requisition is approved.' : 'The requisition is rejected.', facts: [NOTHING] }) })
    if (!ok) return stop('stopped', 'The requisition was rejected, so nothing is ordered.')
    b.step({ at: 'order', title: 'Convert the requisition to a purchase order', role: 'Buyer', session: 'Convert Purchase Requisitions (tdpur2201m000)', status: 'done', why: 'An approved requisition becomes a purchase order, or a request for quotation if there is no supplier yet.', doc: D.requisitions, io: io('Purchase', ['Requisition:       REQ000088', 'Convert to:        purchase order', 'Buy-from BP:       BP000731'], 'Converted', { check: ['the requisition is approved', 'a supplier and a price are filled in'], change: [`Purchase order:    ${PO}`], reply: `Purchase order ${PO} is saved.`, facts: [NOTHING] }) })
  } else if (!cost) b.step({ at: 'order', title: 'Create the purchase order', role: 'Buyer', session: 'Purchase Order (tdpur4100m900)', status: 'done', why: 'Created manually, by copying, or automatically, for example from planning.', doc: D.purchaseProcedure })

  if (!cost) {
    b.step({ at: 'approve', title: 'Approve the purchase order', role: 'Buyer', status: 'done', why: 'Approval is a mandatory step in the purchase order procedure.', doc: D.purchaseProcedure })
    facts.approved = true
    b.step({ at: 'print', title: 'Print the purchase order', role: 'Buyer', session: 'Print Purchase Orders (tdpur4401m000)', status: 'info', why: 'Mandatory only if you send the order to the supplier by mail or EDI.', doc: D.purchaseProcedure })
    b.step({ at: 'toWarehouse', title: 'Release to Warehousing', role: 'Buyer', session: 'Release Purchase Orders to Warehousing (tdpur4246m000)', status: 'done', why: 'The warehouse now knows which goods to expect.', doc: D.purchaseProcedure })
    const refused = receive()
    if (refused) return refused
  }

  if (s.duplicate) b.step({ at: 'duplicate', title: 'The same invoice arrives twice', role: 'Accounts payable', session: 'Duplicate Invoices (tfacp2504m000)', status: 'info', why: 'The supplier sent the invoice by mail and on paper. LN compares supplier, invoice number, date and amount, as set in ACP Parameters, and warns. The second copy is not registered.', doc: D.duplicates, io: io(AP, ['Invoice-from BP:   BP000731', 'Supplier invoice:  INV-7781'], 'Duplicate', { check: ['INV-7781 of the same partner: already there'], reply: 'A duplicate invoice was found.', facts: [NOTHING] }) })

  if (cost) {
    b.step({ at: 'register', title: 'Register a cost invoice', role: 'Accounts payable', session: 'Purchase Invoice Entry (tfacp2600m000)', status: 'done', why: 'The electricity bill has no purchase order. It is registered as a cost invoice, and the clerk enters the ledger account. There is nothing to match it with, so approval is the only check.', doc: D.matchApprove, io: io(AP, ['Invoice-from BP:   BP000802', 'Invoice type:      cost invoice', 'Order:             (none)', 'Ledger account:    entered by the clerk'], 'Registered', { check: ['cost invoice: no matching'], change: [`Purchase invoice:  ${PINV}`], reply: `Invoice ${PINV} is registered.` }) })
  } else {
    b.step({ at: 'register', title: 'Register the supplier invoice', role: 'Accounts payable', session: 'Purchase Invoice Entry (tfacp2600m000)', status: 'done', why: 'The invoice is for all 10 units.', doc: D.matchApprove })
    const open = match()
    if (open) return open
  }

  if (s.hold) {
    b.step({ at: 'hold', title: 'Invoice is on hold', role: 'Accounts payable', session: 'ACP Parameters (tfacp0100m000)', status: 'blocked', why: 'This company gives every registered invoice a hold reason until a document has been checked. While the reason is there, the invoice cannot be paid.', doc: D.matchApprove, io: io(AP, [`Invoice:           ${PINV}`, 'Hold reason:       tax document missing'], 'On hold', { check: ['Hold Reason for Registered Invoices: filled in'], reply: 'The invoice is on hold.', facts: [NOTHING] }) })
    return stop('blocked', 'The invoice is on hold until the missing document has been checked and the hold reason is removed.')
  }

  b.step({ at: 'approveInvoice', title: 'Approve the invoice', role: 'Accounts payable', session: 'Process Purchase Invoices (tfacp2107m000)', status: 'done', why: 'The invoice gets the status Approved, and General Ledger entries are created.', doc: D.matchApprove, finance: { step: 'Approving the purchase invoice', what: 'General Ledger entries are created on approval, using the ledger accounts your setup defines.' } })
  facts.invoiceApproved = true
  facts.invoicePosted = true

  if (s.paymentApproval === 'required') {
    if (!s.authorized) {
      b.step({ at: 'authorize', title: 'Authorise for payment', role: 'Authorised user', session: 'Authorize Purchase Invoices (tfacp1142m000)', status: 'blocked', why: 'This company requires payment approval (a company policy, kept in ACP Parameters), and nobody has authorised the invoice. Only payment-approved invoices can be selected for payment.', doc: D.matchApprove })
      return stop('blocked', 'Approved, but not authorised for payment, so it cannot be paid.')
    }
    b.step({ at: 'authorize', title: 'Authorise for payment', role: 'Authorised user', session: 'Authorize Purchase Invoices (tfacp1142m000)', status: 'done', why: 'The invoice is approved for payment.', doc: D.matchApprove })
  }

  if (!s.selected) {
    b.step({ at: 'select', title: 'Select the invoice for payment', role: 'Cash management', session: 'Select Invoices for Payment (tfcmg1220m000)', status: 'stopped', why: 'Not selected yet.', doc: D.matchApprove })
    return stop('open', 'Approved and ready, but not yet selected for payment.')
  }
  b.step({ at: 'select', title: 'Select the invoice for payment', role: 'Cash management', session: 'Select Invoices for Payment (tfcmg1220m000)', status: 'done', why: 'The invoice goes into the next payment.', doc: D.matchApprove })
  facts.selectedForPayment = true

  const CMG = 'Cash Management'
  if (s.payment !== 'paid') {
    b.step({ at: 'audit', title: 'The audit of the payment batch finds an error', role: 'Cash management', session: 'Audit Payments (tfcmg1255m000)', status: 'blocked', why: 'Before a batch is processed, LN checks every payment in it. The supplier’s bank account is missing, so this one cannot be sent.', doc: D.payments, io: io(CMG, ['Payment batch:     1', `Invoice:           ${PINV}`], 'Error', { check: ['bank account of the pay-to partner: missing'], reply: 'The batch has errors.', facts: [NOTHING] }) })
    if (s.payment === 'auditError') return stop('blocked', 'The payment batch has an error, so the supplier has not been paid.')
    b.step({ at: 'audit', title: 'Bank details completed, audit passes', role: 'Cash management', session: 'Audit Payments (tfcmg1255m000)', status: 'done', why: 'The bank account is confirmed with the supplier by phone, on a number already on file. New bank details that arrive by mail are a known way to steal a payment.', doc: D.payments, io: io(CMG, ['Payment batch:     1', 'Bank account:      confirmed by phone'], 'Audited', { check: ['every payment in the batch: complete'], reply: 'The batch has no errors.', facts: [NOTHING] }) })
  }
  b.step({ at: 'pay', title: 'Process the payment', role: 'Cash management', session: 'Process Payments (tfcmg1240m000)', status: 'done', why: 'The batch is processed: LN creates the file for the bank and posts the payments. The invoice is closed when the bank statement confirms it.', doc: D.payments, finance: { step: 'Payment to the supplier', what: 'The payment is posted to the ledger. Accounts depend on your payment method.' }, io: io(CMG, ['Payment batch:     1', 'Payment method:    bank transfer'], 'Paid', { check: ['the batch has been audited'], change: [`Invoice ${PINV}: paid`], reply: 'The payment batch is processed.' }) })
  facts.paid = true

  if (cost) return stop('complete', 'Cost invoice complete: registered, approved and paid, without a purchase order.')
  if (!s.processDelivered) return stop('open', 'Paid for, but the purchase order has not been processed yet.')
  b.step({ at: 'history', title: 'Process delivered purchase orders', role: 'Buyer', session: 'Process Delivered Purchase Orders (tdpur4223m000)', status: 'done', why: 'All purchase orders must be processed in this session when they are finished.', doc: D.purchaseProcedure })
  facts.history = true
  return stop('complete', qty === 10 ? 'Purchase order complete: received, invoice matched and approved, paid, and processed.' : `Purchase order complete: ${qty} units received and paid, and the order is processed.`)

  function receive(): ProcessResult | undefined {
    const base = { at: 'receive', role: 'Warehouse', session: 'Purchase Receipts (tdpur4106m000)', doc: D.purchaseProcedure }
    const sent = (step: string) => ({ step, what: `Assumed to create an integration transaction for Financials: Infor’s overview gives a warehouse issue as its example, and this page assumes receipts work the same way. ${MAPPING}` })
    if (s.receipt === 'none') {
      b.step({ ...base, title: 'Receive the goods', status: 'stopped', why: 'Nothing has arrived yet.' })
      return undefined
    }
    if (s.receipt === 'over') {
      const block = s.hardStop === 'block'
      const free = s.hardStop === 'no'
      b.step({ at: 'over', title: block ? '12 units arrive: LN stops the receipt' : '12 units arrive instead of 10', role: 'Warehouse', session: 'Inbound Order Lines (whinh2110m000)', status: block ? 'blocked' : 'info', why: block ? 'Hard Stop on Quantity is set to Block, so more than the tolerance cannot be received. The driver takes 2 units back, and 10 are received.' : free ? 'Hard Stop on Quantity is set to No, so LN says nothing. The clerk notices the 2 extra units on the packing slip and sends them back.' : 'Hard Stop on Quantity is set to Warn. The clerk reads the message, decides not to keep the 2 extra units and gives them back to the driver.', doc: D.receiptTolerance, io: io('Warehousing', [`Purchase order:    ${PO}`, 'Packing slip:      12 pcs'], block ? 'Blocked' : free ? 'No message' : 'Warning', { check: ['ordered 10, tolerance 5%, arrived 12', `Hard Stop on Quantity: ${block ? 'Block' : free ? 'No' : 'Warn'}`], reply: block ? 'The quantity is above the tolerance.' : free ? 'The quantity may be entered.' : 'Warning: the quantity is above the tolerance.', facts: [NOTHING] }) })
    }
    const partial = s.receipt === 'partial'
    b.step({ ...base, title: partial ? 'Receive 8 of 10 units' : 'Receive all 10 units', status: 'done', why: 'Goods released to Warehousing go through its inbound and inspection procedures.', finance: sent('Receipt into the warehouse') })
    facts.shipped = true
    if (partial) qty = 8

    if (s.inspection !== 'none') {
      const ok = s.inspection === 'passed'
      b.step({ at: 'inspect', title: ok ? 'Inspection: all units accepted' : 'Inspection: 2 units rejected', role: 'Quality inspector', session: 'Warehouse Inspections Overview (whinh3122m000)', status: ok ? 'done' : 'blocked', why: ok ? 'The goods were in the inspection area until now. After approval they are put away and can be used.' : 'Two units are scratched. They are rejected with a reason and moved to a place for rejected goods, where nobody can pick them.', doc: D.inspections, io: io('Warehousing', [`Received:          ${qty} pcs`, `Approved:          ${ok ? qty : qty - 2} pcs`, `Rejected:          ${ok ? 0 : 2} pcs`], ok ? 'Accepted' : '2 rejected', { check: ['approved + rejected = received'], reply: 'The inspection is processed.', facts: [NOTHING] }) })
      if (!ok) {
        const back = s.inspection === 'returned'
        b.step({ at: 'reject', title: back ? 'Rejected units go back to the supplier' : 'Rejected units are destroyed', role: back ? 'Buyer' : 'Warehouse', status: 'done', why: back ? 'A purchase order of the type Return Rejects sends the units back. The supplier credits them, so only what was accepted is paid for.' : 'The supplier agrees that sending them back costs more than they are worth. The units are destroyed, and the supplier credits them.', doc: D.purchaseReturns, finance: { step: 'Rejected goods', what: `Two units leave the stock again. ${MAPPING}` }, io: io(back ? 'Purchase' : 'Warehousing', [`Original order:    ${PO}`, back ? 'Order type:        Return Rejects' : 'Disposition:       destroy', 'Quantity:          2 pcs'], back ? 'Returned' : 'Destroyed', { change: ['Rejected stock:    0 pcs'], reply: back ? 'Return order PUR000470 is saved.' : 'The units are written off.' }) })
        qty -= 2
      }
    }

    if (partial && s.rest !== 'open') {
      if (s.rest === 'arrives') {
        b.step({ at: 'backorder', title: 'The remaining 2 units arrive', role: 'Warehouse', session: 'Purchase Receipts (tdpur4106m000)', status: 'done', why: 'LN had listed the 2 missing units as a potential backorder, and the buyer confirmed it. The second receipt completes the order line.', doc: D.purchaseProcedure, finance: sent('Receipt of the backorder'), io: io('Warehousing', [`Purchase order:    ${PO}, backorder`, 'Received:          2 pcs'], 'Received', { check: ['open on this line: 2 pcs'], change: ['Stock TG11:        2 pcs more'], sends: { to: 'Purchase', tag: 'Receipt', lines: [`Order ${PO}: 10 of 10 pcs received`] }, reply: 'Receipt confirmed.' }) })
        qty += 2
      } else b.step({ at: 'backorder', title: 'The backorder of 2 units is cancelled', role: 'Buyer', session: 'Potential Purchase Backorders (tdpur4101m700)', status: 'stopped', why: 'The supplier cannot deliver the rest. The buyer sets the backorder to zero and asks for a credit note, because the invoice is for all 10 units.', doc: D.purchaseProcedure, io: io('Purchase', [`Purchase order:    ${PO}`, 'Backorder:         0 pcs'], 'Cancelled', { check: ['ordered 10, received 8 → 2 short'], reply: 'No backorder is created.', facts: [NOTHING] }) })
    }
    return undefined
  }

  function match(): ProcessResult | undefined {
    const base = { at: 'match', role: 'Accounts payable', doc: D.matchApprove }
    const range = 'Match/Approve Purchase Invoices by Range (tfacp2280m000)'
    if (s.receipt === 'none' || (s.receipt === 'partial' && s.rest === 'open')) {
      b.step({ ...base, title: 'Match the invoice to receipts', status: 'blocked', why: s.receipt === 'none' ? 'There is no receipt to match the invoice lines to.' : 'Only 8 units were received, so part of the invoice amount stays unassigned. An invoice is approved once its unassigned amount is zero or within tolerance.', simplified: 'This company matches invoices to receipts (Automatic Match Procedure in ACP Parameters, tfacp0100m000). Matching to orders works differently.' })
      return stop('blocked', 'The invoice cannot be fully matched, so it cannot be approved yet.')
    }
    const over = s.invoicePrice === 'over'
    const price = over ? 'price:     higher, above the tolerance' : s.invoicePrice === 'within' ? 'price:     different, within the tolerance' : 'price:     50 = 50'
    if (qty < 10) {
      const n = 10 - qty
      b.step({ ...base, title: `Match the invoice and a credit note for ${n} units`, session: range, status: 'done', why: `The invoice is for 10 units, and ${qty} are kept. The supplier’s credit note for ${n} units is matched together with it, so the unassigned amount is zero.${over ? ' The price is higher than the order price by more than the tolerance.' : ''}`, io: io(AP, [`Invoice:           ${PINV}, 10 pcs`, `Credit note:       PCN 00000022, ${n} pcs`, `Kept from ${PO}: ${qty} pcs`], over ? 'Matched, price open' : 'Matched', { check: [`quantity:  10 − ${n} = ${qty}`, price], change: ['Invoice lines:     matched'], reply: 'Matched.' }) })
    } else b.step({ ...base, title: 'Match the invoice to receipts', session: range, status: 'done', why: over ? 'Quantities match the receipt, but the price is higher than the order price by more than the tolerance.' : s.invoicePrice === 'same' ? 'Quantity, unit price and amount agree with the receipt.' : 'There is a price difference, but within tolerance, so the lines still match.', simplified: over ? 'Tolerances are set in Automatic Matching Settings by Invoice-from BP (tfacp0107m000) or ACP Parameters (tfacp0100m000).' : undefined })
    if (!over) return undefined
    if (!s.priceApproved) {
      b.step({ ...base, at: 'price', title: 'Approve the price difference', role: 'Authorised employee', status: 'blocked', why: 'Because the difference exceeds tolerance, an authorised employee must approve the price difference before the invoice can be approved.' })
      return stop('blocked', 'The invoice waits for an authorised employee to approve the price difference.')
    }
    b.step({ ...base, at: 'price', title: 'Approve the price difference', role: 'Authorised employee', status: 'done', why: 'The difference is approved, so the invoice can now be approved.' })
    return undefined
  }
}

const v = (s: Values) => s as unknown as P2PSettings
const goods = (s: Values) => v(s).start !== 'costInvoice' && v(s).start !== 'rejected'
const came = (s: Values) => goods(s) && v(s).receipt !== 'none'
const billed = (s: Values) => v(s).start === 'costInvoice' || (came(s) && !(v(s).receipt === 'partial' && v(s).rest === 'open'))

export const P2P_DEF: ProcessDef = {
  id: 'p2p',
  name: 'Procure to pay',
  summary: 'The purchase order procedure, from the request to paying the supplier.',
  usual: { ...DEFAULT_P2P },
  fields: [
    { key: 'start', group: 'Order', label: 'Where it starts', options: [['order', 'A purchase order'], ['requisition', 'A requisition, approved'], ['rejected', 'A requisition, rejected'], ['costInvoice', 'An invoice without an order']] },
    { key: 'receipt', group: 'Receipt', label: 'Received before the invoice', options: [['full', 'All 10 units'], ['partial', '8 of 10 units'], ['none', 'Nothing yet'], ['over', '12 units']], when: goods },
    { key: 'hardStop', group: 'Receipt', label: 'Hard Stop on Quantity', options: [['no', 'No'], ['warn', 'Warn'], ['block', 'Block']], when: (s) => goods(s) && v(s).receipt === 'over' },
    { key: 'inspection', group: 'Receipt', label: 'Inspection', options: [['none', 'Not needed'], ['passed', 'All units accepted'], ['returned', '2 rejected and sent back'], ['destroyed', '2 rejected and destroyed']], when: came },
    { key: 'rest', group: 'Receipt', label: 'The 2 missing units', options: [['open', 'Still open'], ['arrives', 'Arrive later'], ['cancelled', 'Cancelled and credited']], when: (s) => goods(s) && v(s).receipt === 'partial' },
    { key: 'duplicate', group: 'Invoice', label: 'Invoice sent twice', options: [['false', 'No'], ['true', 'Yes']], when: (s) => v(s).start !== 'rejected' },
    { key: 'invoicePrice', group: 'Invoice', label: 'Invoice price', options: [['same', 'Same as the order'], ['within', 'Higher, within tolerance'], ['over', 'Higher, above tolerance']], when: (s) => came(s) && billed(s) },
    { key: 'priceApproved', group: 'Invoice', label: 'Price difference', options: [['false', 'Not approved'], ['true', 'Approved by an authorised employee']], when: (s) => came(s) && billed(s) && v(s).invoicePrice === 'over' },
    { key: 'hold', group: 'Invoice', label: 'Hold reason on the invoice', options: [['false', 'None'], ['true', 'Document missing']], when: billed },
    { key: 'paymentApproval', group: 'Payment', label: 'Payment approval in ACP Parameters', options: [['notRequired', 'Not required'], ['required', 'Required']], when: billed },
    { key: 'authorized', group: 'Payment', label: 'Authorised for payment', options: [['false', 'No'], ['true', 'Yes']], when: (s) => billed(s) && v(s).paymentApproval === 'required' },
    { key: 'selected', group: 'Payment', label: 'Selected for payment', options: [['true', 'Yes'], ['false', 'Not yet']], when: billed },
    { key: 'payment', group: 'Payment', label: 'Payment batch', options: [['paid', 'Processed'], ['auditError', 'Error in the audit'], ['auditFixed', 'Error, then corrected']], when: (s) => billed(s) && v(s).selected },
    { key: 'processDelivered', group: 'Payment', label: 'Process delivered purchase orders', options: [['true', 'Run'], ['false', 'Not run yet']], when: (s) => came(s) && billed(s) },
  ],
  map: {
    lanes: ['Requester', 'Approver', 'Buyer', 'Warehouse', 'Accounts payable', 'Cash management'],
    nodes: [
      { id: 'requisition', label: 'Requisition', icon: ClipboardList, lane: 0, col: 0 },
      { id: 'reqApproval', label: 'Approval', icon: Check, lane: 1, col: 0 },
      { id: 'order', label: 'Purchase order', icon: ShoppingBag, lane: 2, col: 1, main: true },
      { id: 'approve', label: 'Approve', icon: FileCheck2, lane: 2, col: 2, main: true },
      { id: 'print', label: 'Print', icon: Printer, lane: 2, col: 3, main: true },
      { id: 'toWarehouse', label: 'Release to Warehousing', icon: Forward, lane: 2, col: 4, main: true },
      { id: 'over', label: 'Too much delivered', icon: PackagePlus, lane: 3, col: 4 },
      { id: 'receive', label: 'Receipt', icon: PackageCheck, lane: 3, col: 5, main: true },
      { id: 'inspect', label: 'Inspection', icon: ClipboardCheck, lane: 3, col: 6 },
      { id: 'reject', label: 'Rejected goods', icon: Undo2, lane: 2, col: 6 },
      { id: 'backorder', label: 'Backorder', icon: Hourglass, lane: 2, col: 7 },
      { id: 'duplicate', label: 'Duplicate invoice', icon: Copy, lane: 4, col: 6 },
      { id: 'register', label: 'Register the invoice', icon: FileText, lane: 4, col: 7, main: true },
      { id: 'match', label: 'Match', icon: Scale, lane: 4, col: 8, main: true },
      { id: 'price', label: 'Price difference', icon: KeyRound, lane: 1, col: 8 },
      { id: 'hold', label: 'Invoice on hold', icon: Ban, lane: 4, col: 9 },
      { id: 'approveInvoice', label: 'Approve the invoice', icon: FileCheck2, lane: 4, col: 9, main: true },
      { id: 'authorize', label: 'Authorise payment', icon: KeyRound, lane: 1, col: 9 },
      { id: 'select', label: 'Select for payment', icon: ListChecks, lane: 5, col: 9, main: true },
      { id: 'audit', label: 'Audit finds errors', icon: Ban, lane: 5, col: 10 },
      { id: 'pay', label: 'Payment', icon: Banknote, lane: 5, col: 11, main: true },
      { id: 'history', label: 'To history', icon: Archive, lane: 2, col: 11, main: true },
    ],
  },
  cases: [
    { id: 'requisition', group: 'Order', title: 'Starts with a requisition', what: 'It is approved and converted to an order.', set: { start: 'requisition' } },
    { id: 'rejected', group: 'Order', title: 'Requisition rejected', what: 'Nothing is ordered.', set: { start: 'rejected' } },
    { id: 'cost', group: 'Order', title: 'Invoice without an order', what: 'A cost invoice is approved, not matched.', set: { start: 'costInvoice' } },
    { id: 'partial', group: 'Receipt', title: 'Billed for more than received', what: 'Part of the invoice stays unassigned.', set: { receipt: 'partial' } },
    { id: 'none', group: 'Receipt', title: 'Invoice before the goods', what: 'There is no receipt to match it to.', set: { receipt: 'none' } },
    { id: 'later', group: 'Receipt', title: 'Backorder arrives', what: 'The second receipt completes the line.', set: { receipt: 'partial', rest: 'arrives' } },
    { id: 'cancelled', group: 'Receipt', title: 'Backorder cancelled', what: 'A credit note covers the missing units.', set: { receipt: 'partial', rest: 'cancelled' } },
    { id: 'overWarn', group: 'Receipt', title: 'Too much delivered: a warning', what: 'The clerk decides.', set: { receipt: 'over' } },
    { id: 'overBlock', group: 'Receipt', title: 'Too much delivered: blocked', what: 'LN refuses the extra units.', set: { receipt: 'over', hardStop: 'block' } },
    { id: 'overNo', group: 'Receipt', title: 'Too much delivered: no message', what: 'Only an attentive clerk notices.', set: { receipt: 'over', hardStop: 'no' } },
    { id: 'inspectOk', group: 'Receipt', title: 'Inspection passed', what: 'The goods can be used after approval.', set: { inspection: 'passed' } },
    { id: 'inspectBack', group: 'Receipt', title: 'Rejected goods sent back', what: 'A return order, and a credit note.', set: { inspection: 'returned' } },
    { id: 'inspectGone', group: 'Receipt', title: 'Rejected goods destroyed', what: 'Sending them back costs too much.', set: { inspection: 'destroyed' } },
    { id: 'duplicate', group: 'Invoice', title: 'Duplicate invoice', what: 'LN finds the same number twice.', set: { duplicate: true } },
    { id: 'within', group: 'Invoice', title: 'Price within tolerance', what: 'The invoice still matches.', set: { invoicePrice: 'within' } },
    { id: 'over', group: 'Invoice', title: 'Price above tolerance', what: 'Somebody authorised has to approve it.', set: { invoicePrice: 'over' } },
    { id: 'overOk', group: 'Invoice', title: 'Price difference approved', what: 'The invoice goes on.', set: { invoicePrice: 'over', priceApproved: true } },
    { id: 'hold', group: 'Invoice', title: 'Invoice on hold', what: 'A document is missing.', set: { hold: true } },
    { id: 'unauthorized', group: 'Payment', title: 'Not authorised for payment', what: 'Approved, but it cannot be selected.', set: { paymentApproval: 'required' } },
    { id: 'authorized', group: 'Payment', title: 'Authorised for payment', what: 'A second approval before the money leaves.', set: { paymentApproval: 'required', authorized: true } },
    { id: 'notSelected', group: 'Payment', title: 'Not selected yet', what: 'The invoice waits for the next batch.', set: { selected: false } },
    { id: 'audit', group: 'Payment', title: 'Error in the payment batch', what: 'The bank account is missing.', set: { payment: 'auditError' } },
    { id: 'auditFixed', group: 'Payment', title: 'Payment batch corrected', what: 'Bank details are confirmed by phone.', set: { payment: 'auditFixed' } },
    { id: 'notProcessed', group: 'Payment', title: 'Order not processed', what: 'Paid, but still in the list of open orders.', set: { processDelivered: false } },
  ],
}
