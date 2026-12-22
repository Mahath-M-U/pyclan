import { Award, BadgeCheck, Ban, Banknote, CalendarX, ClipboardList, FileSignature, FileText, Gauge, Handshake, Mail, MailQuestion, MessagesSquare, PackageCheck, RefreshCw, Scale, ShoppingBag, Tags, UserX } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { LN_DOCS } from './docs'
import { MAPPING, NOTHING, PINV, PO, io, openRun } from './model'
import type { ProcessResult } from './model'

/** Source to pay in Infor LN: request for quotation, contract, call-off, and the purchase that follows. */

export type S2PSettings = {
  need: 'rfq' | 'contract' | 'rejected'
  responses: 'three' | 'noBids' | 'late'
  negotiation: boolean
  award: 'one' | 'split' | 'nobody'
  convertTo: 'contract' | 'order' | 'priceBook'
  activation: 'active' | 'noPrice' | 'unconfirmed' | 'fixed'
  callOff: 'within' | 'tolerance' | 'over' | 'overExtended' | 'expired'
  invoice: 'same' | 'over' | 'credited'
  review: 'onTrack' | 'behind' | 'renew'
}

export const DEFAULT_S2P: S2PSettings = {
  need: 'rfq',
  responses: 'three',
  negotiation: false,
  award: 'one',
  convertTo: 'contract',
  activation: 'active',
  callOff: 'within',
  invoice: 'same',
  review: 'onTrack',
}

const RFQ = 'RFQ000031'
const CON = 'PCO000077'

export function runS2P(s: S2PSettings): ProcessResult {
  const b = openRun('s2p')
  const { facts, stop } = b
  const D = LN_DOCS
  const P = 'Purchase'
  const fromRfq = s.need === 'rfq'
  const contract = s.need === 'contract' || s.convertTo === 'contract'

  const rejected = s.need === 'rejected'
  b.step({ at: 'need', title: 'Requisition for a new need', role: 'Requester', session: 'Submit Purchase Requisitions (tdpur2203m000)', status: 'done', why: 'The department says what it needs. The requisition goes through its approval list before a buyer works on it.', doc: D.requisitions, io: io(P, ['Requisition:       REQ000090', 'Item, quantity:    TG11, 100 pcs a year', 'Supplier:          (unknown)'], 'Submitted', { reply: 'The requisition is submitted.', facts: [NOTHING] }) })
  b.step({ at: 'approval', title: rejected ? 'Requisition rejected' : 'Requisition approved', role: 'Approver', session: 'Purchase Requisition Approval Progress (tdpur2506m000)', status: rejected ? 'stopped' : 'done', why: rejected ? 'There is no budget for it this year. No supplier is asked.' : 'Everyone on the approval list has agreed.', doc: D.requisitions, io: io(P, ['Requisition:       REQ000090', `Decision:          ${rejected ? 'reject' : 'approve'}`], rejected ? 'Rejected' : 'Approved', { reply: rejected ? 'The requisition is rejected.' : 'The requisition is approved.', facts: [NOTHING] }) })
  if (rejected) return stop('stopped', 'The requisition was rejected, so no supplier was asked.')

  if (fromRfq) {
    const end = request()
    if (end) return end
  }
  if (contract) {
    const end = orderFromContract()
    if (end) return end
  }
  return pay()

  function request(): ProcessResult | undefined {
    b.step({ at: 'rfq', title: 'Request for quotation sent to three bidders', role: 'Buyer', session: 'Request for Quotation (tdpur1600m000)', status: 'done', why: 'The approved requisition is converted to a request for quotation. Bidders and items are added, a return date is set, and it is sent.', doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, 'Bidders:           A BP000731, B BP000732, C BP000733', 'Return date:       in 14 days'], 'Sent', { check: ['at least one bidder per line', 'the return date is in the future'], reply: `${RFQ} is sent.`, facts: [NOTHING] }) })
    if (s.responses === 'noBids') {
      b.step({ at: 'noBid', title: 'Every bidder declines', role: 'Buyer', session: 'RFQ Responses (tdpur1506m000)', status: 'stopped', why: 'The buyer sets each response to No Bid by hand, so it is clear that the bidders have answered and were not forgotten.', doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, 'Responses:         3 × No Bid'], 'No bids', { facts: [NOTHING] }) })
      return stop('stopped', 'All bidders declined. The request needs other bidders or other terms.')
    }
    if (s.responses === 'late') b.step({ at: 'noBid', title: 'One bidder has not answered by the return date', role: 'Buyer', session: 'RFQ Responses (tdpur1506m000)', status: 'info', why: 'Bidder C has not answered. The buyer sends a reminder and, when nothing comes, sets the response to No Bid.', doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, 'Bidder C:          No Bid'], 'No Bid', { check: ['return date: passed'], reply: 'The response is updated.', facts: [NOTHING] }) })
    const two = s.responses === 'late'
    b.step({ at: 'responses', title: two ? 'Two responses are entered' : 'Three responses are entered', role: 'Bidders', session: 'RFQ Responses (tdpur1506m000)', status: 'done', why: 'Prices, discounts and delivery times are recorded for each bidder and line.', doc: D.rfq, io: io(P, ['Bidder A:          50, 5 days', 'Bidder B:          48, 10 days', two ? 'Bidder C:          No Bid' : 'Bidder C:          52, 5 days'], 'Received', { reply: 'The responses are saved.', facts: [NOTHING] }) })
    if (s.negotiation) b.step({ at: 'negotiate', title: 'Bidder B is asked for a better price', role: 'Buyer', session: 'RFQ Negotiations (tdpur1606m000)', status: 'done', why: 'The negotiation is recorded next to the response, with the first and the new price. Bidder B goes from 48 to 47.', doc: D.rfq, io: io(P, ['Bidder:            B BP000732', 'Price:             48 → 47'], 'Agreed', { reply: 'The negotiation is saved.', facts: [NOTHING] }) })
    b.step({ at: 'compare', title: 'Responses are compared', role: 'Buyer', session: 'RFQ Compare Responses', status: 'done', why: 'LN ranks the responses by price and by criteria the company has weighted, such as delivery time or quality.', doc: D.rfq, simplified: 'The criteria and their weights are left out here.', io: io(P, [`RFQ:               ${RFQ}`], 'Ranked', { check: [`B ${s.negotiation ? 47 : 48}, A 50${two ? '' : ', C 52'}`], reply: 'The responses are ranked.', facts: [NOTHING] }) })
    if (s.award === 'nobody') {
      b.step({ at: 'award', title: 'All responses are rejected', role: 'Buyer', session: 'RFQ Responses (tdpur1506m000)', status: 'stopped', why: 'Every price is above the budget. The buyer sets the responses to Rejected, and the ones that will not be converted are processed so that the request can be closed.', doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, 'Responses:         Rejected'], 'Rejected', { reply: 'The responses are rejected.', facts: [NOTHING] }) })
      return stop('stopped', 'No response was accepted, so the request ends without a supplier.')
    }
    const split = s.award === 'split'
    b.step({ at: 'award', title: split ? 'Responses of B and A are accepted' : 'Response of bidder B is accepted', role: 'Buyer', session: 'RFQ Responses (tdpur1506m000)', status: 'done', why: split ? 'B gets 70 units and A gets 30, so that one supplier can fail without stopping production. A response becomes Accepted by hand.' : 'The best response is set to Accepted by hand; LN ranks, but it does not decide.', doc: D.rfq, simplified: split ? 'From here on the simulator follows the part of bidder B.' : undefined, io: io(P, split ? ['Bidder B:          Accepted, 70 pcs', 'Bidder A:          Accepted, 30 pcs'] : ['Bidder B:          Accepted'], 'Accepted', { reply: 'The response is accepted.', facts: [NOTHING] }) })
    b.step({ at: 'letter', title: 'Letter to the unsuccessful bidders', role: 'Buyer', session: 'Print Letter for Unsuccessful Bidders (tdpur1410m000)', status: 'info', why: 'A short answer costs little and keeps the others willing to bid next time. Their responses are processed with Process Non-Converted RFQ Responses (tdpur1223m000).', doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, 'Bidders:           not accepted'], 'Printed', { reply: 'The letters are printed.', facts: [NOTHING] }) })
    const to = { contract: 'a purchase contract', order: 'a purchase order', priceBook: 'a price book' }[s.convertTo]
    b.step({ at: s.convertTo === 'priceBook' ? 'priceBook' : s.convertTo === 'order' ? 'order' : 'contract', title: `Accepted response converted to ${to}`, role: 'Buyer', session: 'Convert RFQs (tdpur1202m000)', status: 'done', why: { contract: 'The need comes back every month, so price and quantity are agreed for a year.', order: 'The need comes once, so the response becomes an order directly.', priceBook: 'The price is kept in a price book. Every later order for this supplier and item takes it from there, without a promise about quantity.' }[s.convertTo], doc: D.rfq, io: io(P, [`RFQ:               ${RFQ}`, `Convert to:        ${to.replace('a ', '')}`], 'Converted', { check: ['the response is Accepted'], change: [s.convertTo === 'contract' ? `Contract:          ${CON}, status Free` : s.convertTo === 'order' ? `Purchase order:    ${PO}` : 'Price book:        TG11, BP000732'], reply: 'The response is converted.', facts: [NOTHING] }) })
    if (s.convertTo === 'priceBook') b.step({ at: 'order', title: 'Purchase order takes the price from the price book', role: 'Buyer', session: 'Purchase Order (tdpur4100m900)', status: 'done', why: 'LN looks for a price and finds the one from the request for quotation.', doc: D.purchaseProcedure, io: io(P, ['Buy-from BP:       BP000732', 'Item, quantity:    TG11, 10 pcs'], 'Created', { check: ['contract price: none', 'price book: found'], change: [`Purchase order:    ${PO}`], reply: `Purchase order ${PO} is saved.`, facts: [NOTHING] }) })
    return undefined
  }

  function orderFromContract(): ProcessResult | undefined {
    if (fromRfq) {
      if (s.activation !== 'active') {
        const unconfirmed = s.activation === 'unconfirmed'
        b.step({ at: 'activation', title: unconfirmed ? 'Contract waits for the supplier’s confirmation' : 'Contract cannot be activated: no active price', role: unconfirmed ? 'Supplier' : 'LN', session: 'Purchase Contracts (tdpur3100m000)', status: 'blocked', why: unconfirmed ? 'The terms ask for a confirmation by the supplier, and it has not come yet. Until then the contract cannot become active.' : 'A contract line needs an active price revision. The buyer entered the price but did not activate the revision, so LN refuses.', doc: D.contracts, io: io(P, [`Contract:          ${CON}`, 'Action:            Activate'], 'Not active', { check: [unconfirmed ? 'supplier confirmation: missing' : 'price revision: not active'], reply: 'The contract is not activated.', facts: [NOTHING] }) })
        if (s.activation !== 'fixed') return stop('blocked', unconfirmed ? 'The supplier has not confirmed the contract, so it is not active.' : 'The contract has no active price, so it cannot be activated or used.')
        b.step({ at: 'activation', title: 'Price revision activated', role: 'Buyer', session: 'Purchase Contract Lines (tdpur3101m000)', status: 'done', why: 'A price revision has a start date and a status of its own, so prices can change during a contract without a new contract.', doc: D.contracts, io: io(P, [`Contract:          ${CON}, line 10`, 'Price revision:    1, activate'], 'Active', { reply: 'The price revision is active.', facts: [NOTHING] }) })
      }
      b.step({ at: 'active', title: 'Contract activated', role: 'Buyer', session: 'Purchase Contracts (tdpur3100m000)', status: 'done', why: 'The line is not expired, its price is active and any confirmation is there. From now on LN finds the contract for each order by itself.', doc: D.contracts, io: io(P, [`Contract:          ${CON}`, 'Agreed:            100 pcs in 12 months'], 'Active', { check: ['price revision: active', 'line: not expired'], change: ['Status:            Free → Active'], reply: 'The contract is active.', facts: [NOTHING] }) })
    } else b.step({ at: 'active', title: 'An active contract is found', role: 'LN', session: 'Purchase Contracts (tdpur3100m000)', status: 'done', why: 'There is already a contract for this item and supplier, so no quotation is needed.', doc: D.contracts, io: io(P, ['Item:              TG11'], 'Found', { check: [`${CON}: active, not expired`], reply: `Contract ${CON} is used.`, facts: [NOTHING] }) })

    if (s.callOff === 'expired') {
      b.step({ at: 'expired', title: 'The contract line has expired', role: 'LN', session: 'Purchase Order (tdpur4100m900)', status: 'blocked', why: 'The order date is after the end of the contract. LN does not link the order to it, and the agreed price is gone.', doc: D.contracts, io: io(P, ['Item, quantity:    TG11, 10 pcs', `Contract:          ${CON}`], 'Expired', { check: ['expiry date: last month'], reply: 'No valid contract line was found.', facts: [NOTHING] }) })
      return stop('blocked', 'The contract has expired, so the order gets no contract price. It has to be renewed or tendered again.')
    }
    if (s.callOff === 'over' || s.callOff === 'overExtended') {
      b.step({ at: 'limit', title: 'The order is above the maximum of the contract', role: 'LN', session: 'Purchase Order (tdpur4100m900)', status: 'blocked', why: '98 of 100 units have been called off, and this order asks for 10. That is outside the tolerance, so LN skips the line and reports an error.', doc: D.contracts, io: io(P, ['Item, quantity:    TG11, 10 pcs', `Contract:          ${CON}`], 'Line skipped', { check: ['agreed 100, called off 98', '98 + 10 = 108, tolerance up to 105'], reply: 'The maximum quantity is exceeded.', facts: [NOTHING] }) })
      if (s.callOff === 'over') return stop('blocked', 'The contract is used up, so the order line was skipped.')
      b.step({ at: 'limit', title: 'Agreed quantity raised', role: 'Buyer', session: 'Purchase Contract Lines (tdpur3101m000)', status: 'done', why: 'The supplier agrees to 50 more units at the same price, and the line is changed.', doc: D.contracts, io: io(P, [`Contract:          ${CON}, line 10`, 'Agreed quantity:   100 → 150 pcs'], 'Changed', { reply: 'The contract line is saved.', facts: [NOTHING] }) })
    }
    const near = s.callOff === 'tolerance'
    b.step({ at: 'order', title: near ? 'Purchase order slightly above the contract maximum' : 'Purchase order against the contract', role: 'Buyer', session: 'Purchase Order (tdpur4100m900)', status: near ? 'info' : 'done', why: near ? '94 units have been called off and 10 more are ordered. That is over 100 but within the tolerance of 5, so LN warns and lets the order through.' : 'The order is linked to the contract line, takes its price and adds to the called-off quantity.', doc: D.contracts, io: io(P, ['Item, quantity:    TG11, 10 pcs', `Contract:          ${CON}`], near ? 'Warning' : 'Created', { check: near ? ['agreed 100, called off 94', '94 + 10 = 104, tolerance up to 105'] : ['contract is active', 'agreed quantity is not used up'], change: [`Purchase order:    ${PO}`], reply: near ? 'Warning: the maximum quantity is exceeded.' : `Purchase order ${PO} is saved.`, facts: [NOTHING] }) })
    return undefined
  }

  function pay(): ProcessResult {
    b.step({ at: 'receive', title: 'Receive all 10 units', role: 'Warehouse', session: 'Purchase Receipts (tdpur4106m000)', status: 'done', why: 'The order is approved and released to Warehousing, and the goods arrive. What can go wrong here is part of procure to pay.', doc: D.purchaseProcedure, finance: { step: 'Receipt into the warehouse', what: `Assumed to create an integration transaction for Financials. ${MAPPING}` }, io: io('Warehousing', [`Purchase order:    ${PO}`, 'Received:          10 pcs'], 'Received', { check: ['expected 10, received 10'], reply: 'Receipt confirmed.' }) })
    facts.approved = true
    facts.shipped = true
    const over = s.invoice !== 'same'
    b.step({ at: 'match', title: over ? 'Invoice does not match: the old price was billed' : 'Invoice matched and approved', role: 'Accounts payable', session: 'Match/Approve Purchase Invoices by Range (tfacp2280m000)', status: over ? 'blocked' : 'done', why: over ? 'The supplier bills 55, and the agreed price is lower. The difference is above the tolerance, so the invoice is not approved.' : 'Quantity and price agree with the receipt and the order, which took its price from the agreement.', doc: D.matchApprove, finance: over ? undefined : { step: 'Approving the purchase invoice', what: 'General Ledger entries are created on approval, using the ledger accounts your setup defines.' }, io: io('Accounts Payable', [`Invoice:           ${PINV}, 10 pcs`, `Order:             ${PO}`], over ? 'Price open' : 'Approved', { check: ['quantity:  10 = 10', over ? 'price:     55, above the tolerance' : 'price:     as agreed'], reply: over ? 'The price difference must be approved or credited.' : 'Invoice approved.' }) })
    if (over) {
      if (s.invoice === 'over') return stop('blocked', 'The supplier billed the old price, so the invoice waits.')
      b.step({ at: 'credit', title: 'Supplier credits the difference', role: 'Buyer', session: 'Purchase Invoice Entry (tfacp2600m000)', status: 'done', why: 'The buyer sends the supplier the agreed price instead of approving the difference. The credit note is matched with the invoice, and both are approved.', doc: D.matchApprove, finance: { step: 'Approving the invoice and its credit note', what: 'General Ledger entries are created on approval, using the ledger accounts your setup defines.' }, io: io('Accounts Payable', ['Credit note:       PCN 00000023', `Refers to:         ${PINV}`], 'Approved', { check: ['invoice − credit note = agreed price'], reply: 'Invoice and credit note approved.' }) })
    }
    facts.invoiceApproved = true
    facts.invoicePosted = true
    b.step({ at: 'pay', title: 'Payment processed', role: 'Cash management', session: 'Process Payments (tfcmg1240m000)', status: 'done', why: 'The invoice is selected, the batch is audited, and the supplier is paid.', doc: D.payments, finance: { step: 'Payment to the supplier', what: 'The payment is posted to the ledger. Accounts depend on your payment method.' }, io: io('Cash Management', ['Payment batch:     1', `Invoice:           ${PINV}`], 'Paid', { check: ['selected and audited'], reply: 'The payment batch is processed.' }) })
    facts.selectedForPayment = true
    facts.paid = true

    if (!contract) return stop('complete', s.convertTo === 'priceBook' ? 'Source to pay complete: the supplier is paid, and the price is in the price book for the next order.' : 'Source to pay complete: one request, one order, one payment.')
    const track = s.review === 'onTrack'
    const behind = s.review === 'behind'
    b.step({ at: 'evaluate', title: track ? 'Contract evaluated: on track' : behind ? 'Contract evaluated: far less ordered than agreed' : 'Contract evaluated: almost used up', role: 'Buyer', session: 'Evaluate Purchase Contracts (tdpur3420m000)', status: track ? 'done' : 'info', why: track ? 'Orders so far fit the agreed quantity for this part of the year.' : behind ? 'After nine months only 30 of 100 units have been ordered. Either the need was smaller, or people buy elsewhere. The supplier gave its price for 100.' : 'Most of the quantity is used and the end date is near.', doc: D.contracts, io: io(P, [`Contract:          ${CON}`], track ? 'On track' : behind ? 'Behind' : 'Nearly used up', { check: [track ? 'agreed for this date 50, ordered 52' : behind ? 'agreed for this date 75, ordered 30' : 'agreed 100, ordered 92'], reply: 'The report is printed.', facts: [NOTHING] }) })
    if (s.review === 'renew') {
      b.step({ at: 'again', title: 'A new request for quotation is prepared', role: 'Buyer', session: 'Request for Quotation (tdpur1600m000)', status: 'info', why: 'Starting now leaves time to compare bids. Source to pay is a loop, not a line.', doc: D.rfq, io: io(P, ['RFQ:               RFQ000044', `Copied from:       ${RFQ}`], 'Created', { reply: 'RFQ000044 is saved.', facts: [NOTHING] }) })
      return stop('complete', 'Source to pay complete, and the next request for quotation is on its way before the contract ends.')
    }
    return stop('complete', behind ? 'The supplier is paid, but far less is ordered than was agreed in the contract.' : 'Source to pay complete: the supplier is paid at the contract price, and the contract is on track.')
  }
}

const v = (s: Values) => s as unknown as S2PSettings
const asked = (s: Values) => v(s).need === 'rfq'
const answered = (s: Values) => asked(s) && v(s).responses !== 'noBids'
const awarded = (s: Values) => answered(s) && v(s).award !== 'nobody'
const useful = (s: Values) => v(s).need === 'contract' || (awarded(s) && v(s).convertTo === 'contract' && ['active', 'fixed'].includes(v(s).activation))
const ordered = (s: Values) => (useful(s) && !['over', 'expired'].includes(v(s).callOff)) || (awarded(s) && v(s).convertTo !== 'contract')

export const S2P_DEF: ProcessDef = {
  id: 's2p',
  name: 'Source to pay',
  summary: 'From a request for quotation to a contract, its orders and the payment.',
  usual: { ...DEFAULT_S2P },
  fields: [
    { key: 'need', group: 'Request for quotation', label: 'Where it starts', options: [['rfq', 'A new need, no supplier yet'], ['contract', 'A contract already exists'], ['rejected', 'The requisition is rejected']] },
    { key: 'responses', group: 'Request for quotation', label: 'Responses', options: [['three', 'All three bidders'], ['late', 'One bidder does not answer'], ['noBids', 'Every bidder declines']], when: asked },
    { key: 'negotiation', group: 'Request for quotation', label: 'Negotiation', options: [['false', 'Not needed'], ['true', 'A better price is agreed']], when: answered },
    { key: 'award', group: 'Request for quotation', label: 'Accepted response', options: [['one', 'The best one'], ['split', 'Two bidders share it'], ['nobody', 'None']], when: answered },
    { key: 'convertTo', group: 'Contract', label: 'Response is converted to', options: [['contract', 'A purchase contract'], ['order', 'One purchase order'], ['priceBook', 'A price book']], when: awarded },
    { key: 'activation', group: 'Contract', label: 'Contract activation', options: [['active', 'Works'], ['noPrice', 'Price revision is not active'], ['fixed', 'Not active, then corrected'], ['unconfirmed', 'Supplier has not confirmed']], when: (s) => awarded(s) && v(s).convertTo === 'contract' },
    { key: 'callOff', group: 'Contract', label: 'Order against the contract', options: [['within', 'Within the maximum'], ['tolerance', 'Above it, within tolerance'], ['over', 'Above the tolerance'], ['overExtended', 'Above it, then raised'], ['expired', 'After the contract has expired']], when: useful },
    { key: 'invoice', group: 'Payment and review', label: 'Invoice price', options: [['same', 'As agreed'], ['over', 'The old, higher price'], ['credited', 'Too high, then credited']], when: ordered },
    { key: 'review', group: 'Payment and review', label: 'Contract evaluation', options: [['onTrack', 'On track'], ['behind', 'Far less ordered than agreed'], ['renew', 'Almost used up']], when: (s) => ordered(s) && useful(s) && v(s).invoice !== 'over' },
  ],
  map: {
    lanes: ['Requester', 'Approver', 'Buyer', 'Bidders', 'Contracts', 'Warehouse', 'Finance'],
    nodes: [
      { id: 'need', label: 'Requisition', icon: ClipboardList, lane: 0, col: 0, main: true },
      { id: 'approval', label: 'Approval', icon: BadgeCheck, lane: 1, col: 0, main: true },
      { id: 'rfq', label: 'Request for quotation', icon: MailQuestion, lane: 2, col: 1, main: true },
      { id: 'noBid', label: 'No bid', icon: UserX, lane: 3, col: 1 },
      { id: 'responses', label: 'Responses', icon: MessagesSquare, lane: 3, col: 2, main: true },
      { id: 'negotiate', label: 'Negotiation', icon: Handshake, lane: 3, col: 3 },
      { id: 'compare', label: 'Compare responses', icon: Scale, lane: 2, col: 3, main: true },
      { id: 'award', label: 'Accept a response', icon: Award, lane: 2, col: 4, main: true },
      { id: 'letter', label: 'Letter to the others', icon: Mail, lane: 3, col: 4, main: true },
      { id: 'contract', label: 'Purchase contract', icon: FileSignature, lane: 4, col: 5, main: true },
      { id: 'priceBook', label: 'Price book', icon: Tags, lane: 2, col: 6 },
      { id: 'activation', label: 'Cannot be activated', icon: Ban, lane: 4, col: 6 },
      { id: 'active', label: 'Active contract', icon: BadgeCheck, lane: 4, col: 7, main: true },
      { id: 'expired', label: 'Contract expired', icon: CalendarX, lane: 4, col: 8 },
      { id: 'limit', label: 'Above the maximum', icon: Gauge, lane: 4, col: 8 },
      { id: 'order', label: 'Purchase order', icon: ShoppingBag, lane: 2, col: 8, main: true },
      { id: 'receive', label: 'Receipt', icon: PackageCheck, lane: 5, col: 9, main: true },
      { id: 'match', label: 'Match the invoice', icon: FileText, lane: 6, col: 9, main: true },
      { id: 'credit', label: 'Credit note', icon: Handshake, lane: 6, col: 10 },
      { id: 'pay', label: 'Payment', icon: Banknote, lane: 6, col: 11, main: true },
      { id: 'evaluate', label: 'Evaluate contract', icon: Gauge, lane: 4, col: 11, main: true },
      { id: 'again', label: 'Next request', icon: RefreshCw, lane: 2, col: 11 },
    ],
  },
  cases: [
    { id: 'existing', group: 'Request for quotation', title: 'A contract already exists', what: 'LN finds it, and no quotation is needed.', set: { need: 'contract' } },
    { id: 'rejected', group: 'Request for quotation', title: 'Requisition rejected', what: 'No supplier is asked.', set: { need: 'rejected' } },
    { id: 'noBids', group: 'Request for quotation', title: 'Every bidder declines', what: 'Each response is set to No Bid.', set: { responses: 'noBids' } },
    { id: 'late', group: 'Request for quotation', title: 'A bidder does not answer', what: 'The others are compared.', set: { responses: 'late' } },
    { id: 'negotiated', group: 'Request for quotation', title: 'Better price negotiated', what: 'First and new price are kept.', set: { negotiation: true } },
    { id: 'split', group: 'Request for quotation', title: 'Two responses accepted', what: 'The quantity is shared.', set: { award: 'split' } },
    { id: 'nobody', group: 'Request for quotation', title: 'No response accepted', what: 'The request ends without a supplier.', set: { award: 'nobody' } },
    { id: 'order', group: 'Contract', title: 'Response becomes one order', what: 'For a need that comes once.', set: { convertTo: 'order' } },
    { id: 'priceBook', group: 'Contract', title: 'Response becomes a price book', what: 'A price without a promise about quantity.', set: { convertTo: 'priceBook' } },
    { id: 'noPrice', group: 'Contract', title: 'Contract without an active price', what: 'It cannot be activated.', set: { activation: 'noPrice' } },
    { id: 'fixed', group: 'Contract', title: 'Price revision activated', what: 'Then the contract becomes active.', set: { activation: 'fixed' } },
    { id: 'unconfirmed', group: 'Contract', title: 'Supplier has not confirmed', what: 'The contract waits.', set: { activation: 'unconfirmed' } },
    { id: 'tolerance', group: 'Contract', title: 'Slightly above the maximum', what: 'A warning, and the order goes through.', set: { need: 'contract', callOff: 'tolerance' } },
    { id: 'over', group: 'Contract', title: 'Far above the maximum', what: 'The order line is skipped with an error.', set: { need: 'contract', callOff: 'over' } },
    { id: 'raised', group: 'Contract', title: 'Agreed quantity raised', what: 'The order fits again.', set: { need: 'contract', callOff: 'overExtended' } },
    { id: 'expired', group: 'Contract', title: 'Contract expired', what: 'The agreed price is gone.', set: { need: 'contract', callOff: 'expired' } },
    { id: 'oldPrice', group: 'Payment and review', title: 'Supplier bills the old price', what: 'The invoice is not approved.', set: { need: 'contract', invoice: 'over' } },
    { id: 'credited', group: 'Payment and review', title: 'Price difference credited', what: 'A credit note, not an approval.', set: { need: 'contract', invoice: 'credited' } },
    { id: 'behind', group: 'Payment and review', title: 'Contract hardly used', what: 'Far less is ordered than agreed.', set: { need: 'contract', review: 'behind' } },
    { id: 'renew', group: 'Payment and review', title: 'Contract almost used up', what: 'The next request starts in time.', set: { need: 'contract', review: 'renew' } },
  ],
}
