import { Award, Ban, Banknote, CalendarX, ClipboardList, FileSignature, FileText, Gauge, Handshake, ListChecks, MailQuestion, MessagesSquare, PackageCheck, RefreshCw, Scale, SearchCheck, ShieldAlert, ShoppingBag, UserCheck, UserX } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { SAP_DOCS } from './docs'
import { io, NO_POSTING, openBook } from './model'
import type { ProcessResult } from './model'

/** Source to pay: finding a supplier, agreeing a contract, ordering against it, paying, and judging the supplier. */

export type S2PSettings = {
  start: 'new' | 'contract' | 'offContract'
  quotes: 'three' | 'one' | 'none' | 'extended'
  qualification: 'qualified' | 'conditional' | 'failed'
  award: 'price' | 'value' | 'split'
  awardApproval: 'approved' | 'rejected'
  negotiation: 'agreed' | 'failed'
  agreement: 'quantity' | 'value' | 'spot'
  contractRelease: 'released' | 'waiting'
  callOff: 'within' | 'over' | 'overAmended' | 'expired' | 'renewed'
  invoice: 'match' | 'oldPrice' | 'oldPriceCorrected'
  payment: boolean
  rating: 'good' | 'poor' | 'ending'
}

export const DEFAULT_S2P: S2PSettings = {
  start: 'new',
  quotes: 'three',
  qualification: 'qualified',
  award: 'price',
  awardApproval: 'approved',
  negotiation: 'agreed',
  agreement: 'quantity',
  contractRelease: 'released',
  callOff: 'within',
  invoice: 'match',
  payment: true,
  rating: 'good',
}

const LIST = 55
const QTY = 10
const RFQ = '7000000120'
const CONTRACT = '4600000350'
const PO = '4500012500'

export function runS2P(s: S2PSettings): ProcessResult {
  const b = openBook('s2p')
  const D = SAP_DOCS
  const MM = 'Purchasing (MM)'
  const SRC = 'Sourcing (MM)'
  const facts = { deliveredQty: 0, billedAmount: 0, paid: false, blockReasons: [] as string[], released: false, openQty: QTY }
  const stop = (outcome: ProcessResult['outcome'], summary: string) => b.close(outcome, summary, facts)
  const offContract = s.start === 'offContract'
  const spot = s.start === 'new' && s.agreement === 'spot'
  const onlyOne = s.quotes === 'one'
  /** Supplier B asks the lowest price; supplier A costs a little more and delivers better. */
  const best = !onlyOne && s.award === 'value' ? 'A' : 'B'
  const split = !onlyOne && s.award === 'split'
  let price = s.start !== 'new' ? 48 : best === 'A' ? 50 : 48

  b.step({
    at: 'need',
    title: 'A need is recorded',
    role: 'Requester',
    transaction: 'ME51N',
    status: 'done',
    why: 'The department says what it needs, how much and by when. Sourcing starts from this, before any supplier is chosen.',
    doc: D.sourcing,
    makes: ['Purchase requisition', '10004700', `${QTY} units a month, 100 a year`],
    io: io(MM, ['Material:          TG11', `Quantity:          ${QTY} a month, about 100 a year`, 'Plant:             1710'], 'Saved', { reply: 'Purchase requisition 10004700 created.', facts: [NO_POSTING] }),
  })

  const determine = { at: 'source', role: 'System', doc: D.sourceDetermination }
  if (s.start === 'contract')
    b.step({ ...determine, title: 'A valid contract is found', status: 'done', why: 'Source determination looks for a quota arrangement, then for an entry in the source list, and finds a contract that is valid for this material and plant. There is no reason to ask for quotations again.', io: io(SRC, ['Material, plant:   TG11, 1710'], 'Found', { check: ['quota arrangement: none', `source list: contract ${CONTRACT}, valid today`], reply: `Contract ${CONTRACT} is assigned as the source.`, facts: [NO_POSTING] }) })
  else if (offContract)
    b.step({ ...determine, title: 'A contract exists, but it is ignored', status: 'info', why: `The source list names contract ${CONTRACT} at ${price} a unit. The requester already called a supplier they know.`, io: io(SRC, ['Material, plant:   TG11, 1710'], 'Ignored', { check: [`source list: contract ${CONTRACT}, valid today`], reply: 'A source exists, but no source was assigned.', facts: [NO_POSTING] }) })
  else
    b.step({ ...determine, title: 'No source of supply is found', status: 'info', why: 'There is no quota arrangement, no source list entry, no contract and no info record for this material. A supplier has to be found.', io: io(SRC, ['Material, plant:   TG11, 1710'], 'No source', { check: ['quota arrangement: none', 'source list: empty', 'contract, info record: none'], reply: 'No source of supply was found.', facts: [NO_POSTING] }) })

  if (offContract) {
    price = LIST
    b.step({
      at: 'maverick',
      title: `Order placed outside the contract, at ${LIST}`,
      role: 'Requester',
      transaction: 'ME21N',
      status: 'info',
      why: `This is maverick buying. The same material costs 48 under the contract, so ${(LIST - 48) * QTY} is lost on this order, and the quantity does not count towards what was promised to the contract supplier.`,
      doc: D.sourceList,
      simplified: 'With the source list requirement switched on, SAP refuses an order to a supplier that is not on the list. Here it is switched off.',
      makes: ['Purchase order', PO, `${QTY} units at ${LIST}, no contract`],
      io: io(MM, ['Supplier:          17300099', `Item 10:           TG11, ${QTY} units at ${LIST}`, 'Contract:          (none)'], 'Off contract', { check: ['source list requirement: off'], reply: `Standard PO created under the number ${PO}.`, facts: [NO_POSTING, ['Lost saving', String((LIST - 48) * QTY)]] }),
    })
    return deliver()
  }

  if (s.start === 'new') {
    const source = sourceIt()
    if (source) return source
  }
  if (!spot) {
    const limit = callOff()
    if (limit) return limit
  }
  return deliver()

  function sourceIt(): ProcessResult | undefined {
    b.step({
      at: 'rfq',
      title: 'Request for quotation sent to three suppliers',
      role: 'Purchaser',
      app: 'Manage RFQs',
      status: 'done',
      why: 'The request invites suppliers to bid on the same quantity, terms and deadline, so that the answers can be compared. It is published, not posted.',
      doc: D.rfq,
      makes: ['Request for quotation', RFQ, '100 units, 3 suppliers'],
      io: io(SRC, ['Material, quantity: TG11, 100 units', 'Bidders:           A 17300001, B 17300002, C 17300003', 'Quotation deadline: in 14 days', `Reference:         requisition 10004700`], 'Published', { reply: `RFQ ${RFQ} published.`, facts: [NO_POSTING] }),
    })
    if (s.quotes === 'none') {
      b.step({ at: 'noQuotes', title: 'The deadline passes without a quotation', role: 'Purchaser', status: 'stopped', why: 'Nobody has answered. The usual reasons are too little time, a specification nobody can meet, or the wrong suppliers. The request is changed and sent again.', doc: D.rfq, io: io(SRC, [`RFQ:               ${RFQ}`, 'Quotations:        0 of 3'], 'No bids', { facts: [NO_POSTING] }) })
      return stop('stopped', 'No supplier answered, so there is nothing to award. The request has to be changed and sent again.')
    }
    if (s.quotes === 'extended')
      b.step({ at: 'noQuotes', title: 'Too few quotations: the deadline is extended', role: 'Purchaser', app: 'Manage RFQs', status: 'info', why: 'Shortly before the deadline only one supplier had answered. The purchaser is warned, reminds the others and gives everybody the same extra week.', doc: D.rfq, io: io(SRC, [`RFQ:               ${RFQ}`, 'Quotations:        1 of 3', 'Quotation deadline: one week later'], 'Extended', { check: ['deadline is close, few quotations received'], reply: `RFQ ${RFQ} changed. All bidders are informed.`, facts: [NO_POSTING] }) })
    b.step({
      at: 'quotes',
      title: onlyOne ? 'Only one supplier quotes' : 'Three quotations arrive',
      role: 'Suppliers',
      app: 'Manage Supplier Quotations',
      status: onlyOne ? 'info' : 'done',
      why: onlyOne ? 'With one bid there is no competition to judge the price by. The purchaser compares it with the list price and writes down why one bid is enough.' : 'Each supplier gives a price and terms. They are entered as supplier quotations that refer to the request, or arrive through SAP Business Network.',
      doc: D.quotations,
      makes: ['Supplier quotations', onlyOne ? '8000000211' : '8000000210 to 212', onlyOne ? 'B at 48' : 'A at 50, B at 48, C at 52'],
      io: io(SRC, onlyOne ? ['B 17300002:        48 a unit'] : ['A 17300001:        50 a unit, delivers in 5 days', 'B 17300002:        48 a unit, delivers in 10 days', 'C 17300003:        52 a unit, delivers in 5 days'], onlyOne ? 'Single bid' : 'Submitted', { check: ['received before the deadline'], reply: 'Quotations submitted.', facts: [NO_POSTING] }),
    })

    if (s.qualification === 'failed') {
      b.step({ at: 'disqualified', title: 'The lowest bidder fails the qualification', role: 'Supplier manager', status: 'blocked', why: 'The questionnaire and the documents show that a required certificate is missing. The qualification is denied, so this supplier may not win the business, whatever the price.', doc: D.qualification, io: io('Supplier management (SAP Ariba)', ['Supplier:          B 17300002', 'Questionnaire:     answered', 'ISO certificate:   expired'], 'Denied', { check: ['required certificate: not valid'], reply: 'Qualification denied.', facts: [NO_POSTING] }) })
      return stop('blocked', 'The lowest bidder did not qualify. The purchaser has to award another bidder or wait for a new certificate.')
    }
    const conditional = s.qualification === 'conditional'
    b.step({ at: 'qualify', title: conditional ? 'Supplier qualifies with a condition' : 'Supplier is qualified', role: 'Supplier manager', status: conditional ? 'info' : 'done', why: conditional ? 'One document is still missing. The supplier may deliver for three months, and has to send it by then or lose the qualification.' : 'The supplier has answered the questionnaire, and finances, quality and compliance have been checked. A qualification counts for certain goods and regions, and it can expire.', doc: D.qualification, simplified: 'Qualification projects are part of SAP Ariba Supplier Lifecycle and Performance; without it, companies check suppliers in their own way.', io: io('Supplier management (SAP Ariba)', [`Supplier:          ${best}`, 'Questionnaire:     answered'], conditional ? 'Conditional' : 'Qualified', { check: ['finances, quality, compliance', conditional ? 'insurance document: still to come' : 'all documents valid'], reply: conditional ? 'Approved until the end of the third month.' : 'Qualified.', facts: [NO_POSTING] }) })

    b.step({
      at: 'compare',
      title: split ? 'Quotations compared, order split between two suppliers' : best === 'A' ? 'Quotations compared: best value wins' : onlyOne ? 'The single quotation is checked' : 'Quotations compared: lowest price wins',
      role: 'Purchaser',
      app: 'Compare Supplier Quotations',
      status: 'done',
      why: split
        ? 'Supplier B gets 70% and supplier A 30%. That costs a little more than giving everything to B, but one failed supplier no longer stops the plant.'
        : best === 'A'
          ? 'The app ranks by price, and B is cheapest. The purchaser also looks at delivery time and past quality, which the ranking leaves out, and awards A. The reason is written down.'
          : onlyOne
            ? 'The price is 7 below the list price of 55, so the bid is accepted without a second one.'
            : 'The app ranks the quotations by price. B is lowest, and nothing else speaks against it.',
      doc: D.quotations,
      simplified: split ? 'From here on the simulator follows the part of supplier B.' : undefined,
      io: io(SRC, [`RFQ:               ${RFQ}`, split ? 'Award:             B 70 units, A 30 units' : `Award:             ${best}, 100 units`], 'Proposed', { check: onlyOne ? ['48 is below the list price of 55'] : ['ranking by price: B 48, A 50, C 52', 'delivery time and quality are not in the ranking'], reply: 'Award sent for approval.', facts: [NO_POSTING] }),
    })

    const yes = s.awardApproval === 'approved'
    b.step({ at: 'award', title: yes ? 'Award approved' : 'Award rejected', role: 'Purchasing manager', app: 'My Inbox', status: yes ? 'done' : 'stopped', why: yes ? 'A second person approves the choice before the supplier hears of it. The other bidders are told that they did not win.' : 'The manager misses a reason for the choice, so nothing is awarded. The purchaser compares again or starts a new round.', doc: D.procurementWorkflow, io: io(SRC, [`RFQ:               ${RFQ}`, `Decision:          ${yes ? 'approve' : 'reject'}`], yes ? 'Awarded' : 'Rejected', { reply: yes ? 'Quotation awarded.' : 'The quotation was not awarded.', facts: [NO_POSTING] }) })
    if (!yes) return stop('stopped', 'The award was rejected, so no supplier has the business yet.')

    if (spot) {
      b.step({ at: 'order', title: `Purchase order created from the quotation: ${QTY} units at ${price}`, role: 'Purchaser', transaction: 'ME21N', status: 'done', why: 'The need is not repeated often enough for a contract, so the awarded quotation becomes a standard purchase order directly.', doc: D.quotations, makes: ['Purchase order', PO, `${QTY} units at ${price}`], io: io(MM, ['Follow-on document: standard purchase order', `Reference:         quotation of ${best}`], 'Sent', { reply: `Standard PO created under the number ${PO}.`, facts: [NO_POSTING] }) })
      return undefined
    }

    const agreed = s.negotiation === 'agreed'
    b.step({ at: 'negotiate', title: agreed ? 'Terms agreed with the supplier' : 'Negotiation fails', role: 'Purchaser', status: agreed ? 'done' : 'stopped', why: agreed ? 'Price, delivery, liability and notice period are settled for one year. Legal checks every clause that differs from the standard text.' : 'The supplier does not accept the liability clause, and legal does not give it up. The purchaser goes back to the second-best quotation.', doc: D.sourcing, io: io(SRC, ['Price:             fixed for 12 months', `Liability clause:  ${agreed ? 'accepted' : 'refused by the supplier'}`], agreed ? 'Agreed' : 'Not agreed', { facts: [NO_POSTING] }) })
    if (!agreed) return stop('stopped', 'The parties could not agree on the terms, so there is no contract. The second-best quotation is next.')

    const quantity = s.agreement === 'quantity'
    const target = quantity ? '100 units' : `a value of ${100 * price}`
    const live = s.contractRelease === 'released'
    b.step({
      at: 'contract',
      title: `${quantity ? 'Quantity' : 'Value'} contract created for ${target}`,
      role: 'Purchaser',
      transaction: 'ME31K',
      app: 'Manage Purchase Contracts',
      status: 'done',
      why: quantity ? 'A quantity contract is fulfilled when the agreed number of units has been ordered. It has no delivery dates: those come with each order.' : 'A value contract is fulfilled when orders against it reach the agreed amount. It suits a group of materials whose mix is not known yet.',
      doc: D.contracts,
      makes: ['Purchase contract', CONTRACT, `${target}, ${price} a unit, 12 months`],
      io: io(MM, [`Agreement type:    ${quantity ? 'MK (quantity contract)' : 'WK (value contract)'}`, `Target:            ${target}`, `Price:             ${price} a unit`, 'Valid:             12 months'], live ? 'Saved' : 'In approval', { reply: `Contract created under the number ${CONTRACT}.`, facts: [NO_POSTING] }),
    })
    if (!live) {
      b.step({ at: 'contractWait', title: 'Contract waits for its release', role: 'Purchasing manager', app: 'My Inbox', status: 'blocked', why: 'Until the contract is released, no order can refer to it. Buying without it now would mean the list price.', doc: D.procurementWorkflow, io: io(MM, [`Contract:          ${CONTRACT}`, 'Release:           waiting'], 'Not released', { check: ['release strategy: one signature missing'], reply: 'The contract cannot be used yet.', facts: [NO_POSTING] }) })
      return stop('blocked', 'The contract is not released yet, so nobody can order against it.')
    }
    b.step({ at: 'sourceList', title: 'Contract entered in the source list', role: 'Purchaser', transaction: 'ME01', status: 'done', why: 'The source list says which suppliers may deliver this material to this plant, and from when to when. From now on requisitions find the contract by themselves.', doc: D.sourceList, io: io(MM, ['Material, plant:   TG11, 1710', `Contract:          ${CONTRACT}`, 'Valid:             12 months', 'Fixed source:      yes'], 'Saved', { reply: 'Source list has been changed.', facts: [NO_POSTING] }) })
    return undefined
  }

  function callOff(): ProcessResult | undefined {
    if (s.callOff === 'expired' || s.callOff === 'renewed') {
      b.step({ at: 'expired', title: 'The contract has expired', role: 'System', status: 'blocked', why: 'The order date is after the end of the contract, so the price of the contract no longer counts. Contracts that will expire soon can be listed in time; here nobody looked.', doc: D.contracts, io: io(MM, [`Contract:          ${CONTRACT}`, 'Order date:        today'], 'Expired', { check: ['valid until: last month'], reply: `Contract ${CONTRACT} is not valid on this date.`, facts: [NO_POSTING] }) })
      if (s.callOff === 'expired') return stop('blocked', 'The contract has run out, so the order cannot use it. It has to be extended or sourced again.')
      b.step({ at: 'expired', title: 'Contract extended by twelve months', role: 'Purchaser', transaction: 'ME32K', status: 'done', why: 'Both sides agree to go on at the same price, and the end date is changed. A long extension without new quotations should be the exception.', doc: D.contracts, io: io(MM, [`Contract:          ${CONTRACT}`, 'Valid until:       in 12 months'], 'Extended', { reply: `Contract ${CONTRACT} changed.`, facts: [NO_POSTING] }) })
    }
    if (s.callOff === 'over' || s.callOff === 'overAmended') {
      b.step({ at: 'limit', title: 'The order goes beyond the target of the contract', role: 'System', status: 'blocked', why: '95 of 100 units have already been ordered, and this order asks for 10. The release documentation shows it: 5 units are more than was agreed.', doc: D.contracts, simplified: 'Whether SAP warns or refuses depends on how the message is set; here it refuses.', io: io(MM, [`Contract:          ${CONTRACT}`, `Quantity:          ${QTY} units`], 'Over the target', { check: ['target 100, ordered so far 95, open 5'], reply: 'The target quantity is exceeded by 5 units.', facts: [NO_POSTING] }) })
      if (s.callOff === 'over') return stop('blocked', 'The contract is used up, so the order is refused until the target is raised.')
      b.step({ at: 'limit', title: 'Target raised with the supplier', role: 'Purchaser', transaction: 'ME32K', status: 'done', why: 'The supplier agrees to 50 more units, at the same price. The change goes through the same release as the contract did.', doc: D.contracts, io: io(MM, [`Contract:          ${CONTRACT}`, 'Target:            100 → 150 units'], 'Changed', { reply: `Contract ${CONTRACT} changed.`, facts: [NO_POSTING] }) })
    }
    b.step({ at: 'order', title: `Release order against the contract: ${QTY} units at ${price}`, role: 'Purchaser', transaction: 'ME21N', status: 'done', why: 'A release order is a purchase order that refers to the contract. It takes the price from there, and the ordered quantity is added to the release documentation.', doc: D.contracts, makes: ['Purchase order', PO, `${QTY} units at ${price}, contract ${CONTRACT}`], io: io(MM, [`Reference:         contract ${CONTRACT}`, `Item 10:           TG11, ${QTY} units`], 'Sent', { check: ['contract is valid and released', 'target is not used up'], reply: `Standard PO created under the number ${PO}.`, facts: [NO_POSTING, ['Saved against the list price', String((LIST - price) * QTY)]] }) })
    return undefined
  }

  function deliver(): ProcessResult {
    const value = QTY * price
    b.step({ at: 'receipt', title: `Goods receipt: ${QTY} units`, role: 'Warehouse clerk', transaction: 'MIGO', status: 'done', why: 'The goods arrive and are posted against the purchase order. What can go wrong here is part of procure to pay.', doc: D.postings, makes: ['Material document', '5000006900', `Goods receipt, ${QTY} units`], posts: ['Goods receipt', ['Inventory', value, 0], ['GR/IR clearing', 0, value]], io: io('Inventory (MM-IM)', [`Purchase order:    ${PO}`, `Quantity:          ${QTY} units`], 'Posted', { reply: 'Material document 5000006900 posted.' }) })
    facts.deliveredQty = QTY
    facts.openQty = 0

    const wrong = !offContract && s.invoice !== 'match'
    const billed = wrong ? LIST : price
    const total = QTY * billed
    const extra = total - value
    facts.billedAmount = total
    b.step({
      at: 'invoice',
      title: wrong ? 'Supplier bills the old list price: payment blocked' : 'Supplier invoice matches the order',
      role: 'Accounts payable clerk',
      transaction: 'MIRO',
      status: wrong ? 'blocked' : 'done',
      why: wrong ? `The invoice says ${LIST} a unit, the contract ${price}. The three-way match finds it because the order took its price from the contract. The invoice is posted, but blocked for payment.` : `Quantity, price and receipt agree.${offContract ? ' The match cannot see that the price should have been lower: the order itself was wrong.' : ' The price came from the agreement, so the saving is kept all the way to the payment.'}`,
      doc: D.variances,
      makes: ['Supplier invoice', '5105600300', `${QTY} units at ${billed}`],
      posts: ['Supplier invoice', ['GR/IR clearing', value, 0], ['Inventory', extra, 0], ['Payables (supplier)', 0, total]],
      io: io('Invoice verification (MM)', ['Supplier’s ref.:   INV-9001', `Amount:            ${total}`, `Purchase order:    ${PO}`], wrong ? 'Posted, blocked' : 'Posted', { check: [`received ${QTY}, invoiced ${QTY} → match`, `ordered at ${price}, invoiced at ${billed} → ${wrong ? 'DIFFERENCE: Price' : 'match'}`], reply: `Document no. 5105600300 created${wrong ? ' (blocked for payment)' : ''}.` }),
    })
    if (wrong) {
      facts.blockReasons = ['Price']
      if (s.invoice === 'oldPrice') {
        if (s.payment) b.step({ at: 'pay', title: 'Payment run skips the blocked invoice', role: 'Accounts payable', transaction: 'F110', status: 'blocked', why: 'The payment program only pays invoices with no payment block.', doc: D.paymentRun, io: io('Payment program (FI)', ['Supplier:          17300002'], 'Left out', { check: ['invoice 5105600300: payment block is set'], reply: 'Invoice 5105600300 is on the exception list.', facts: [NO_POSTING] }) })
        return stop('blocked', `The supplier billed ${extra} more than the contract allows, and the invoice stays blocked until that is settled.`)
      }
      b.step({ at: 'dispute', title: `Supplier credits the ${extra} too much`, role: 'Purchaser', transaction: 'MIRO', status: 'done', why: 'The purchaser sends the supplier the contract price. The supplier sends a credit memo for the difference, and the block is no longer needed.', doc: D.release, makes: ['Supplier credit memo', '5105600301', `Price difference, ${extra}`], posts: ['Supplier credit memo', ['Payables (supplier)', extra, 0], ['Inventory', 0, extra]], io: io('Invoice verification (MM)', ['Refers to:         invoice 5105600300', `Amount:            ${extra}`], 'Credited', { check: [`contract price: ${price}`], reply: 'Document no. 5105600301 created. The invoice was released.' }) })
    }
    facts.released = true
    if (!s.payment) return stop('open', 'The invoice is free for payment, but the payment run has not started yet.')
    b.step({ at: 'pay', title: `Payment run pays the supplier ${value}`, role: 'Accounts payable', transaction: 'F110', status: 'done', why: 'The invoice is due and free, so the payment program pays it.', doc: D.paymentRun, makes: ['Payment document', '1500001200', `Paid ${value}`], posts: ['Payment run', ['Payables (supplier)', value, 0], ['Bank', 0, value]], io: io('Payment program (FI)', ['Run date, ID:      today, PAY02', `Amount:            ${value}`], 'Paid', { check: ['invoice 5105600300: due, no payment block'], reply: 'Payment document 1500001200 posted.' }) })
    facts.paid = true

    if (offContract) {
      b.step({ at: 'evaluate', title: 'Spend report shows the order outside the contract', role: 'Category manager', status: 'info', why: 'Orders without a contract reference stand out in the report. The remedy is not a reprimand but an easier way: the contract is put in the catalogue the requester uses.', doc: D.sourcing, io: io(SRC, [`Purchase order:    ${PO}`, 'Contract:          none, although one was valid'], 'Off contract', { facts: [['Paid too much', String((LIST - 48) * QTY)], NO_POSTING] }) })
      return stop('complete', `Paid ${value}, which is ${(LIST - 48) * QTY} more than the contract price would have cost.`)
    }
    const saved = (LIST - price) * QTY
    const poor = s.rating === 'poor'
    b.step({ at: 'evaluate', title: poor ? 'Supplier evaluation: poor' : 'Supplier evaluation: good', role: 'Category manager', transaction: 'ME61', status: poor ? 'info' : 'done', why: poor ? 'Two of the last five deliveries were late and one had defects. The score falls below the limit the company has set.' : 'Price, quality, delivery and service are scored from the receipts and invoices of the period. The score helps in the next award.', doc: D.supplierEvaluation, io: io(MM, [`Supplier:          ${s.start === 'new' && best === 'A' ? '17300001' : '17300002'}`], poor ? 'Score 48' : 'Score 91', { check: poor ? ['delivery: 40 of 100', 'quality: 55 of 100'] : ['delivery: 95 of 100', 'quality: 92 of 100'], reply: 'Evaluation saved.', facts: [NO_POSTING] }) })
    if (s.rating !== 'good') {
      b.step({ at: 'again', title: poor ? 'Business is put out to tender again' : 'Contract is ending: renew or tender again', role: 'Category manager', status: 'info', why: poor ? 'The supplier gets a plan to improve. At the same time a new request for quotation starts, so that the plant does not depend on it. Source to pay is a loop, not a line.' : 'Most of the target is used and the end date is near. Starting now leaves time for new quotations; starting late means renewing at whatever price is offered.', doc: D.contracts, io: io(SRC, [`${spot ? `Purchase order:    ${PO}` : `Contract:          ${CONTRACT}`}`, `Decision:          ${poor ? 'new request for quotation' : 'compare a renewal with new quotations'}`], poor ? 'New tender' : 'To be renewed', { facts: [NO_POSTING] }) })
      return stop('complete', poor ? `Paid ${value}. The supplier performs badly, so the business is sourced again.` : `Paid ${value}. The ${spot ? 'need comes back' : 'contract is almost used up'}, so sourcing starts again in time.`)
    }
    return stop('complete', `Source to pay complete: paid ${value}, ${saved} less than the list price.`)
  }
}

const v = (s: Values) => s as unknown as S2PSettings
const fresh = (s: Values) => v(s).start === 'new'
const awarded = (s: Values) => fresh(s) && v(s).quotes !== 'none' && v(s).qualification !== 'failed'
const contracted = (s: Values) => v(s).start === 'contract' || (awarded(s) && v(s).agreement !== 'spot')

export const S2P_DEF: ProcessDef = {
  id: 's2p',
  name: 'Source to pay',
  summary: 'From finding a supplier and a contract to paying and judging them.',
  usual: DEFAULT_S2P,
  fields: [
    { key: 'start', group: 'Sourcing', label: 'Where it starts', options: [['new', 'A new need, no supplier yet'], ['contract', 'A contract already exists'], ['offContract', 'A contract exists, but is ignored']] },
    { key: 'quotes', group: 'Sourcing', label: 'Quotations received', options: [['three', 'Three'], ['one', 'Only one'], ['none', 'None'], ['extended', 'Three, after a longer deadline']], when: fresh },
    { key: 'qualification', group: 'Sourcing', label: 'Supplier qualification', options: [['qualified', 'Qualified'], ['conditional', 'With a condition'], ['failed', 'Denied']], when: (s) => fresh(s) && v(s).quotes !== 'none' },
    { key: 'award', group: 'Award and contract', label: 'Award goes to', options: [['price', 'The lowest price'], ['value', 'The best value'], ['split', 'Two suppliers, 70 and 30%']], when: (s) => awarded(s) && v(s).quotes !== 'one' },
    { key: 'awardApproval', group: 'Award and contract', label: 'Award approval', options: [['approved', 'Approved'], ['rejected', 'Rejected']], when: awarded },
    { key: 'agreement', group: 'Award and contract', label: 'What follows the award', options: [['quantity', 'A quantity contract'], ['value', 'A value contract'], ['spot', 'One purchase order, no contract']], when: awarded },
    { key: 'negotiation', group: 'Award and contract', label: 'Negotiation of the terms', options: [['agreed', 'Agreed'], ['failed', 'No agreement']], when: (s) => awarded(s) && contracted(s) },
    { key: 'contractRelease', group: 'Award and contract', label: 'Contract release', options: [['released', 'Released'], ['waiting', 'Still waiting']], when: (s) => awarded(s) && contracted(s) },
    { key: 'callOff', group: 'Ordering', label: 'Order against the contract', options: [['within', 'Within the target'], ['over', 'Beyond the target'], ['overAmended', 'Beyond it, then the target is raised'], ['expired', 'After the contract has expired'], ['renewed', 'Expired, then extended']], when: contracted },
    { key: 'invoice', group: 'Invoice and payment', label: 'Invoice price', options: [['match', 'As agreed'], ['oldPrice', 'The old list price'], ['oldPriceCorrected', 'The list price, then credited']], when: (s) => v(s).start !== 'offContract' },
    { key: 'payment', group: 'Invoice and payment', label: 'Payment run', options: [['true', 'Runs'], ['false', 'Not run yet']] },
    { key: 'rating', group: 'Supplier performance', label: 'Supplier evaluation', options: [['good', 'Good'], ['poor', 'Poor: source again'], ['ending', 'Good, but the contract is ending']], when: (s) => v(s).payment && v(s).start !== 'offContract' },
  ],
  map: {
    lanes: ['Department', 'Sourcing', 'Supplier', 'Approval and legal', 'Purchasing', 'Warehouse', 'Finance'],
    nodes: [
      { id: 'need', label: 'Need', icon: ClipboardList, lane: 0, col: 0, main: true },
      { id: 'source', label: 'Look for a source', icon: SearchCheck, lane: 1, col: 1, main: true },
      { id: 'maverick', label: 'Off contract', icon: Ban, lane: 0, col: 2 },
      { id: 'rfq', label: 'Request for quotation', icon: MailQuestion, lane: 1, col: 2, main: true },
      { id: 'noQuotes', label: 'Too few bids', icon: UserX, lane: 1, col: 3 },
      { id: 'quotes', label: 'Quotations', icon: MessagesSquare, lane: 2, col: 3, main: true },
      { id: 'qualify', label: 'Qualification', icon: UserCheck, lane: 1, col: 4, main: true },
      { id: 'disqualified', label: 'Not qualified', icon: ShieldAlert, lane: 1, col: 4 },
      { id: 'compare', label: 'Compare quotations', icon: Scale, lane: 1, col: 5, main: true },
      { id: 'award', label: 'Award approval', icon: Award, lane: 3, col: 5, main: true },
      { id: 'negotiate', label: 'Negotiate terms', icon: Handshake, lane: 1, col: 6, main: true },
      { id: 'contractWait', label: 'Not released', icon: Gauge, lane: 3, col: 7 },
      { id: 'contract', label: 'Contract', icon: FileSignature, lane: 4, col: 6, main: true },
      { id: 'sourceList', label: 'Source list', icon: ListChecks, lane: 4, col: 7, main: true },
      { id: 'expired', label: 'Contract expired', icon: CalendarX, lane: 4, col: 7 },
      { id: 'limit', label: 'Target used up', icon: Gauge, lane: 4, col: 7 },
      { id: 'order', label: 'Purchase order', icon: ShoppingBag, lane: 4, col: 8, main: true },
      { id: 'receipt', label: 'Goods receipt', icon: PackageCheck, lane: 5, col: 8, main: true },
      { id: 'invoice', label: 'Supplier invoice', icon: FileText, lane: 6, col: 8, main: true },
      { id: 'dispute', label: 'Price corrected', icon: Handshake, lane: 2, col: 9 },
      { id: 'pay', label: 'Payment run', icon: Banknote, lane: 6, col: 9, main: true },
      { id: 'evaluate', label: 'Supplier evaluation', icon: Gauge, lane: 1, col: 9, main: true },
      { id: 'again', label: 'Source again', icon: RefreshCw, lane: 1, col: 10 },
    ],
  },
  cases: [
    { id: 'existing', group: 'Sourcing', title: 'A contract already exists', what: 'Source determination finds it, and sourcing is skipped.', set: { start: 'contract' } },
    { id: 'maverick', group: 'Sourcing', title: 'Maverick buying', what: 'A valid contract is ignored, and the saving is lost.', set: { start: 'offContract' } },
    { id: 'single', group: 'Sourcing', title: 'Only one quotation', what: 'The price is checked in another way.', set: { quotes: 'one' } },
    { id: 'none', group: 'Sourcing', title: 'No quotations', what: 'The request has to be changed and sent again.', set: { quotes: 'none' } },
    { id: 'extended', group: 'Sourcing', title: 'Deadline extended', what: 'All bidders get the same extra week.', set: { quotes: 'extended' } },
    { id: 'conditional', group: 'Sourcing', title: 'Qualified with a condition', what: 'A missing document has a deadline.', set: { qualification: 'conditional' } },
    { id: 'denied', group: 'Sourcing', title: 'Supplier fails the qualification', what: 'The cheapest bid cannot win.', set: { qualification: 'failed' } },
    { id: 'value', group: 'Award and contract', title: 'Best value instead of lowest price', what: 'Delivery and quality count too.', set: { award: 'value' } },
    { id: 'split', group: 'Award and contract', title: 'Award split between two suppliers', what: 'It lowers the risk of a stop.', set: { award: 'split' } },
    { id: 'awardRejected', group: 'Award and contract', title: 'Award rejected', what: 'Nobody has the business yet.', set: { awardApproval: 'rejected' } },
    { id: 'noDeal', group: 'Award and contract', title: 'Negotiation fails', what: 'The second-best quotation is next.', set: { negotiation: 'failed' } },
    { id: 'valueContract', group: 'Award and contract', title: 'Value contract', what: 'It counts money, not units.', set: { agreement: 'value' } },
    { id: 'spot', group: 'Award and contract', title: 'One-time purchase', what: 'The quotation becomes an order directly.', set: { agreement: 'spot' } },
    { id: 'waiting', group: 'Award and contract', title: 'Contract not released', what: 'Nobody can order against it.', set: { contractRelease: 'waiting' } },
    { id: 'over', group: 'Ordering', title: 'Contract target used up', what: 'The order is refused.', set: { start: 'contract', callOff: 'over' } },
    { id: 'amended', group: 'Ordering', title: 'Target raised', what: 'The order goes through after the change.', set: { start: 'contract', callOff: 'overAmended' } },
    { id: 'expired', group: 'Ordering', title: 'Contract expired', what: 'Its price no longer counts.', set: { start: 'contract', callOff: 'expired' } },
    { id: 'renewed', group: 'Ordering', title: 'Expired contract extended', what: 'Both sides go on at the same price.', set: { start: 'contract', callOff: 'renewed' } },
    { id: 'oldPrice', group: 'Invoice and payment', title: 'Supplier bills the old price', what: 'The match against the contract price blocks it.', set: { start: 'contract', invoice: 'oldPrice' } },
    { id: 'credited', group: 'Invoice and payment', title: 'Old price corrected', what: 'A credit memo brings it back to the contract.', set: { start: 'contract', invoice: 'oldPriceCorrected' } },
    { id: 'unpaid', group: 'Invoice and payment', title: 'Payment run not started', what: 'The invoice is free but unpaid.', set: { start: 'contract', payment: false } },
    { id: 'poor', group: 'Supplier performance', title: 'Supplier performs badly', what: 'The business is tendered again.', set: { start: 'contract', rating: 'poor' } },
    { id: 'ending', group: 'Supplier performance', title: 'Contract about to end', what: 'Sourcing starts again in time.', set: { start: 'contract', rating: 'ending' } },
  ],
}
