import { Ban, Banknote, ClipboardCheck, ClipboardList, Copy, FileMinus, FileText, HandCoins, Handshake, Landmark, PackageCheck, PackagePlus, PackageX, PencilLine, Scale, ShoppingBag, ShieldAlert, Stamp, Undo2, Unlock } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { SAP_DOCS } from './docs'
import { io, NO_POSTING, openBook } from './model'
import type { Account, ProcessResult } from './model'

/** Procure to pay: from a department’s request to paying the supplier, with the ways it goes wrong. */

export type P2PSettings = {
  /** What is bought: stock, something used up by a department, or work. */
  buy: 'stock' | 'costCentre' | 'service'
  requisition: 'approved' | 'rework' | 'rejected'
  supplier: 'active' | 'blocked'
  orderApproval: 'notNeeded' | 'approved' | 'rejected'
  confirmation: 'asOrdered' | 'late' | 'declined'
  downPayment: 'none' | 'paid'
  valuation: 'moving' | 'standard'
  /** Units received before the invoice arrives (10 were ordered). */
  received: 10 | 8 | 0 | 12
  overDelivery: 'refused' | 'allowed'
  quality: 'none' | 'passed' | 'rejected'
  invoice: 'normal' | 'duplicate' | 'noOrder' | 'noOrderFound' | 'ers' | 'freight'
  invoicePrice: 'po' | 'higher'
  onVariance: 'block' | 'reduce'
  /** What happens after the invoice is posted. */
  followUp: 'nothing' | 'laterReceipt' | 'creditMemo' | 'poPrice' | 'grir' | 'cancelInvoice'
  manualBlock: boolean
  release: 'none' | 'auto' | 'manual'
  paymentRun: boolean
  payment: 'full' | 'discount' | 'noBank' | 'returned'
}

export const DEFAULT_P2P: P2PSettings = {
  buy: 'stock',
  requisition: 'approved',
  supplier: 'active',
  orderApproval: 'notNeeded',
  confirmation: 'asOrdered',
  downPayment: 'none',
  valuation: 'moving',
  received: 10,
  overDelivery: 'refused',
  quality: 'none',
  invoice: 'normal',
  invoicePrice: 'po',
  onVariance: 'block',
  followUp: 'nothing',
  manualBlock: false,
  release: 'none',
  paymentRun: true,
  payment: 'full',
}

const PO_PRICE = 50
const HIGH_PRICE = 55
const ORDERED = 10
const REJECTED = 2
const FREIGHT = 30
const DOWN = 150
const PO = '4500012345'
const INV = '5105600111'

export function runP2P(s: P2PSettings): ProcessResult {
  const b = openBook('p2p')
  const D = SAP_DOCS
  const stock = s.buy === 'stock'
  const service = s.buy === 'service'
  const unit = service ? 'hours' : 'units'
  /** Where the value of what was bought goes, and where a price variance goes. */
  const target: Account = stock ? 'Inventory' : 'Cost centre expense'
  const varAccount: Account = !stock ? 'Cost centre expense' : s.valuation === 'standard' ? 'Price differences' : 'Inventory'
  const facts = { deliveredQty: 0, billedAmount: 0, paid: false, blockReasons: [] as string[], released: false, openQty: ORDERED }
  const stop = (outcome: ProcessResult['outcome'], summary: string) => b.close(outcome, summary, facts)
  const MM = 'Purchasing (MM)'
  const IV = 'Invoice verification (MM)'
  const plain = stock
  const quality = stock && s.received ? s.quality : 'none'

  if (s.requisition !== 'approved') {
    b.step({
      at: 'request',
      title: 'Approver sends the requisition back',
      role: 'Approver',
      app: 'My Inbox',
      status: s.requisition === 'rejected' ? 'stopped' : 'info',
      why: s.requisition === 'rejected' ? 'The approver finds that the department already has what it asks for, and rejects the requisition. Nothing can be ordered from it.' : 'The approver asks for a reason and sends the requisition back for rework, with a comment the requester can read.',
      doc: D.procurementWorkflow,
      makes: ['Purchase requisition', '10004567', `${ORDERED} ${unit}`],
      io: io(MM, ['Requisition:       10004567', `Decision:          ${s.requisition === 'rejected' ? 'reject' : 'send back for rework'}`], s.requisition === 'rejected' ? 'Rejected' : 'Sent back', { check: ['workflow: the approver is responsible for this cost centre'], reply: s.requisition === 'rejected' ? 'Requisition 10004567 rejected.' : 'Requisition 10004567 is back with the requester.', facts: [NO_POSTING] }),
    })
    if (s.requisition === 'rejected') return stop('stopped', 'The requisition was rejected, so nothing is bought.')
  }
  b.step({
    at: 'request',
    title: s.requisition === 'rework' ? 'Purchase requisition corrected and approved' : 'Purchase requisition approved',
    role: 'Requester',
    transaction: s.requisition === 'rework' ? 'ME52N' : 'ME51N',
    status: 'done',
    why: `A department asks for ${service ? 'the work' : 'the material'}. The purchasing employee reviews requisitions and finds a supplier. No posting.`,
    doc: D.p2p,
    makes: s.requisition === 'rework' ? undefined : ['Purchase requisition', '10004567', `${ORDERED} ${unit}`],
    io: plain && s.requisition === 'approved' ? undefined : io(MM, [service ? 'Service:           Machine maintenance' : stock ? 'Material:          TG11' : 'Text:              Office chairs (no material number)', `Quantity:          ${ORDERED} ${unit}`, ...(stock ? [] : ['Account assignment: K, cost centre 17101301'])], 'Approved', { check: ['the release (approval) is given'], reply: 'Purchase requisition 10004567 approved.', facts: [NO_POSTING] }),
  })

  if (s.supplier === 'blocked') {
    b.step({
      at: 'supplierBlock',
      title: 'The supplier is blocked for purchasing',
      role: 'System',
      transaction: 'ME21N',
      status: 'blocked',
      why: 'The supplier’s master record has a purchasing block, for example after bad quality or a failed check. No purchase order can be created, so the purchaser has to choose another supplier or have the block lifted.',
      doc: D.sourcing,
      io: io(MM, ['Supplier:          17300001'], 'Blocked', { check: ['purchasing block: set'], reply: 'Supplier 17300001 is blocked for purchasing.', facts: [NO_POSTING] }),
    })
    return stop('blocked', 'The supplier is blocked, so no purchase order can be created.')
  }

  b.step({
    at: 'order',
    title: `Purchase order sent: ${ORDERED} ${unit} at ${PO_PRICE}`,
    role: 'Purchaser',
    transaction: 'ME21N',
    status: 'done',
    why: 'The purchase order is the agreement with the supplier, and the reference for goods receipt and invoice. It posts nothing to accounting.',
    doc: D.postings,
    makes: ['Purchase order', PO, `${ORDERED} ${unit} at ${PO_PRICE}`],
    io: plain && s.orderApproval === 'notNeeded' ? undefined : io(MM, ['Supplier:          17300001', `Item 10:           ${ORDERED} ${unit} at ${PO_PRICE}`, ...(stock ? [] : ['Account assignment: K, cost centre 17101301'])], s.orderApproval === 'notNeeded' ? 'Sent' : 'In approval', { check: [s.orderApproval === 'notNeeded' ? 'value is below the approval limit' : 'value is above the approval limit'], reply: `Standard PO created under the number ${PO}.`, facts: [NO_POSTING] }),
  })

  if (s.orderApproval !== 'notNeeded') {
    const yes = s.orderApproval === 'approved'
    b.step({
      at: 'approve',
      title: yes ? 'Purchase order approved' : 'Purchase order rejected',
      role: 'Purchasing manager',
      app: 'My Inbox',
      status: yes ? 'done' : 'stopped',
      why: yes ? 'The value is above a limit, so the workflow asked the manager. Only an approved order is sent to the supplier.' : 'The manager finds the price too high and rejects the order. It was never sent, so the supplier knows nothing of it.',
      doc: D.procurementWorkflow,
      simplified: 'Who approves, from which value and in how many steps, is set per company in the workflow.',
      io: io(MM, [`Purchase order:    ${PO}`, `Value:             ${ORDERED * PO_PRICE}`, `Decision:          ${yes ? 'approve' : 'reject'}`], yes ? 'Approved' : 'Rejected', { reply: `Purchase order ${PO} ${yes ? 'approved and sent' : 'rejected'}.`, facts: [NO_POSTING] }),
    })
    if (!yes) return stop('stopped', 'The purchase order was rejected, so it was never sent.')
  }

  if (s.confirmation !== 'asOrdered') {
    const late = s.confirmation === 'late'
    b.step({
      at: 'confirm',
      title: late ? 'Supplier confirms a later date' : 'Supplier cannot deliver',
      role: 'Supplier',
      status: late ? 'info' : 'stopped',
      why: late ? 'The supplier’s order confirmation has a date two weeks later. The purchaser enters it, so that planning works with the date that is true.' : 'The supplier declines the order. The purchaser deletes the open item and looks for another source; the requisition can be ordered again.',
      doc: D.sourcing,
      io: io(MM, [`Purchase order:    ${PO}`, `Confirmation:      ${late ? 'all, two weeks later' : 'declined'}`], late ? 'Later date' : 'Declined', { change: [late ? 'Planned receipt:   moved by two weeks' : 'Item 10:           deletion indicator set'], reply: `Standard PO ${PO} changed.`, facts: [NO_POSTING] }),
    })
    if (!late) return stop('stopped', 'The supplier declined, so the order item was closed. Another supplier is needed.')
  }

  if (s.downPayment === 'paid')
    b.step({
      at: 'down',
      title: `Down payment of ${DOWN} to the supplier`,
      role: 'Accounts payable',
      transaction: 'F-48',
      status: 'done',
      why: 'The supplier wants money before work starts. It is posted apart from normal payables, because nothing has been received for it yet.',
      doc: D.supplierDownPayments,
      makes: ['Down payment', '1500000900', `Paid in advance, ${DOWN}`],
      posts: ['Down payment to supplier', ['Supplier down payments', DOWN, 0], ['Bank', 0, DOWN]],
      io: io('Finance (FI)', ['Supplier:          17300001', `Amount:            ${DOWN}`, `Purchase order:    ${PO}`], 'Paid', { check: ['the purchase order asks for a down payment'], reply: 'Document 1500000900 was posted.' }),
    })

  // Receipt.
  const over = s.received === 12
  const taken = over && s.overDelivery === 'refused' ? ORDERED : s.received
  let g: number = taken
  if (over && s.overDelivery === 'refused')
    b.step({
      at: 'over',
      title: '12 units arrive, 2 too many are refused',
      role: 'Warehouse clerk',
      transaction: 'MIGO',
      status: 'info',
      why: 'The order item has no overdelivery tolerance, so SAP gives an error for 12 units. The clerk posts the 10 that were ordered and hands 2 back to the driver.',
      doc: D.tolerances,
      io: io('Inventory (MM-IM)', [`Purchase order:    ${PO}`, `Quantity:          12 ${unit}`], 'Too many', { check: ['ordered 10, received 12 → ERROR', 'overdelivery tolerance: 0%'], reply: `PU ordered quantity exceeded by 2 ${unit}.`, facts: [NO_POSTING] }),
    })
  if (g > 0) {
    b.step({
      at: 'receipt',
      title: service ? `Service entry: ${g} of ${ORDERED} hours accepted` : over && g === 12 ? '12 units received, 2 more than ordered' : `Goods receipt: ${g} of ${ORDERED} units arrive`,
      role: service ? 'Service requester' : 'Warehouse clerk',
      transaction: service ? 'ML81N' : 'MIGO',
      status: 'done',
      why: service
        ? 'There are no goods, so the hours are written on a service entry sheet. Once it is approved, the cost is posted to the cost centre against the GR/IR clearing account.'
        : stock
          ? `The goods receipt checks the quantity against the purchase order and debits inventory against the GR/IR clearing account, at the PO price.${g === 12 ? ' The overdelivery is within the tolerance on the order item, so no message appears.' : ''}`
          : 'The goods are used up by a department, so they do not enter stock. The receipt debits the cost centre against the GR/IR clearing account, at the PO price.',
      doc: service ? D.services : g === 12 ? D.tolerances : D.postings,
      makes: [service ? 'Service entry sheet' : 'Material document', service ? '1000000050' : '5000006789', service ? `${g} hours accepted` : `Goods receipt, ${g} units`],
      posts: ['Goods receipt', [target, g * PO_PRICE, 0], ['GR/IR clearing', 0, g * PO_PRICE]],
      io: plain && g !== 12 ? undefined : io(service ? 'Services (MM-SRV)' : 'Inventory (MM-IM)', [`Purchase order:    ${PO}`, `Quantity:          ${g} ${unit}`], 'Posted', { check: [service ? 'approved by the person responsible for the order' : g === 12 ? 'overdelivery tolerance: 20% → allowed' : 'purchase order item is still open'], reply: service ? 'Service entry sheet 1000000050 accepted.' : 'Material document 5000006789 posted.' }),
    })
    if (quality !== 'none' && stock) {
      const ok = quality === 'passed'
      b.step({
        at: 'inspect',
        title: ok ? 'Quality inspection passed' : `Quality inspection rejects ${REJECTED} units`,
        role: 'Quality inspector',
        status: ok ? 'done' : 'info',
        why: ok ? 'The goods were received into inspection stock, which nobody can use. After the usage decision they are free to use. The value does not change.' : `${REJECTED} units fail. They go to blocked stock, and the supplier has to take them back. The good ones are free to use.`,
        doc: D.supplierReturns,
        io: io('Quality (QM)', [`Inspection lot:    010000000123, ${g} units`, `Usage decision:    ${ok ? 'accept' : `accept ${g - REJECTED}, reject ${REJECTED}`}`], ok ? 'Accepted' : 'Partly rejected', { change: [ok ? `Inspection stock → free stock: ${g}` : `Inspection stock → free stock: ${g - REJECTED}, blocked stock: ${REJECTED}`], reply: 'Usage decision saved.', facts: [NO_POSTING] }),
      })
      if (!ok) {
        g -= REJECTED
        b.step({
          at: 'sendBack',
          title: `${REJECTED} units sent back to the supplier`,
          role: 'Warehouse clerk',
          transaction: 'MIGO',
          status: 'done',
          why: 'The return delivery refers to the goods receipt and takes its value back out of stock and GR/IR. The open quantity of the order rises again.',
          doc: D.tolerances,
          makes: ['Return delivery', '5000006795', `Sent back, ${REJECTED} units`],
          posts: ['Return delivery', ['GR/IR clearing', REJECTED * PO_PRICE, 0], ['Inventory', 0, REJECTED * PO_PRICE]],
          io: io('Inventory (MM-IM)', ['Refers to:         material document 5000006789', `Quantity:          ${REJECTED} units`, 'Movement type:     122 (return to supplier)'], 'Posted', { reply: 'Material document 5000006795 posted.' }),
        })
      }
    }
  } else {
    b.step({ at: 'receipt', title: service ? 'No work accepted yet' : 'No goods received yet', role: service ? 'Service requester' : 'Warehouse clerk', status: 'skipped', why: service ? 'The invoice arrives before the work was accepted.' : 'The invoice arrives before the goods.', doc: D.variances, io: service ? io('Services (MM-SRV)', [`Purchase order:    ${PO}`, 'Accepted so far:   0 of 10 hours'], 'Not yet', { facts: [NO_POSTING] }) : undefined })
  }
  facts.deliveredQty = g
  facts.openQty = Math.max(0, ORDERED - g)

  // Invoice.
  const ers = s.invoice === 'ers'
  if (ers && g === 0) {
    b.step({ at: 'invoice', title: 'Nothing to settle', role: 'System', transaction: 'MRRL', status: 'stopped', why: 'With evaluated receipt settlement there is no supplier invoice: SAP pays for what was received. Nothing was received, so nothing is owed.', doc: D.ers, io: io(IV, [`Purchase order:    ${PO}`, 'Received:          0'], 'Nothing due', { facts: [NO_POSTING] }) })
    return stop('open', 'Nothing has been received, so evaluated receipt settlement has nothing to pay.')
  }
  if (s.invoice === 'noOrder' || s.invoice === 'noOrderFound') {
    b.step({
      at: 'check',
      title: 'Invoice arrives without a purchase order number',
      role: 'Accounts payable clerk',
      transaction: 'MIR7',
      status: 'blocked',
      why: 'Without an order number there is nothing to match the invoice with. It is parked: saved, but not posted, while somebody finds out who ordered.',
      doc: D.liv,
      io: io(IV, ['Supplier’s ref.:   INV-7781', 'Purchase order:    (missing)', 'Action:            Park'], 'Parked', { check: ['purchase order: not given'], reply: `Invoice ${INV} was parked.`, facts: [NO_POSTING] }),
    })
    if (s.invoice === 'noOrder') return stop('blocked', 'The invoice is parked, because nobody knows which order it belongs to. The supplier waits for the money.')
    b.step({
      at: 'check',
      title: 'Purchaser finds the order number',
      role: 'Purchaser',
      status: 'done',
      why: 'The purchaser recognises the order and adds the number, so the invoice can be matched like any other.',
      doc: D.liv,
      io: io(IV, [`Parked invoice:    ${INV}`, `Purchase order:    ${PO}`], 'Completed', { reply: 'The parked invoice was changed.', facts: [NO_POSTING] }),
    })
  }
  if (s.invoice === 'duplicate')
    b.step({
      at: 'check',
      title: 'The same invoice arrives twice',
      role: 'System',
      transaction: 'MIRO',
      status: 'info',
      why: 'The supplier sent it by e-mail and by post. The check for duplicates compares supplier, currency and amount, and where it is switched on also company code, reference and invoice date. The second copy is not entered.',
      doc: D.duplicate,
      simplified: 'Whether the message is a warning or an error is set per company; here it is an error. The check only runs if a reference number is entered.',
      io: io(IV, ['Supplier’s ref.:   INV-7781 (second copy)', 'Amount:            the same'], 'Duplicate', { check: ['same supplier, amount, date and reference as an invoice already entered'], reply: 'Check whether the invoice has already been entered.', facts: [NO_POSTING] }),
    })

  const p = s.invoicePrice === 'higher' && !ers ? HIGH_PRICE : PO_PRICE
  const billedQty = ers ? g : ORDERED
  const matched = Math.min(g, billedQty)
  const missing = billedQty - matched
  const variance = (qty: number) => qty * (p - PO_PRICE)
  const freight = s.invoice === 'freight' ? FREIGHT : 0
  const reasons: string[] = []
  if (missing > 0) reasons.push('Quantity')
  if (p !== PO_PRICE) reasons.push('Price')
  const reduce = s.onVariance === 'reduce' && reasons.length > 0
  const total = billedQty * p + freight
  facts.billedAmount = total
  facts.blockReasons = reduce ? [] : reasons

  if (reduce) {
    const right = matched * PO_PRICE + freight
    b.step({
      at: 'invoice',
      title: `Supplier invoice posted and reduced from ${total} to ${right}`,
      role: 'Accounts payable clerk',
      transaction: 'MIRO',
      status: s.manualBlock ? 'blocked' : 'done',
      why: `The mistake is the supplier’s, so the clerk marks it as a supplier error. SAP posts the invoice as it was sent and, in a second document, a credit memo for the ${total - right} too much. The supplier gets a letter that explains it. Nothing is blocked.${s.manualBlock ? ' A manual payment block was also set on the invoice header.' : ''}`,
      doc: D.reduction,
      makes: ['Supplier invoice', INV, `${billedQty} ${unit} at ${p}, reduced to ${right}`],
      posts: ['Supplier invoice, reduced', ['GR/IR clearing', matched * PO_PRICE, 0], [varAccount, freight, 0], ['Payables (supplier)', total - right, 0], ['Payables (supplier)', 0, total]],
      io: io(IV, ['Supplier’s ref.:   INV-7781', `Amount:            ${total}`, `Correction:        supplier error, reduce to ${right}`], s.manualBlock ? 'Posted, blocked' : 'Posted, reduced', { check: [`received ${matched}, invoiced ${billedQty}`, `ordered at ${PO_PRICE}, invoiced at ${p}`], reply: `Document no. ${INV} created. A letter of complaint will be printed.` }),
    })
  } else {
    const undelivered = missing
    const blocked = reasons.length > 0 || s.manualBlock
    const usual = plain && s.invoice !== 'ers' && s.invoice !== 'freight' && quality !== 'rejected' && s.received !== 12
    b.step({
      at: 'invoice',
      title: ers ? `SAP settles the receipt itself: ${total}` : blocked ? `Supplier invoice posted, blocked for payment (${[...reasons, ...(s.manualBlock ? ['Manual block'] : [])].join(', ')})` : 'Supplier invoice posted and matched',
      role: ers ? 'System' : 'Accounts payable clerk',
      transaction: ers ? 'MRRL' : 'MIRO',
      status: blocked ? 'blocked' : 'done',
      why: ers
        ? `The supplier has agreed to evaluated receipt settlement and sends no invoice. SAP creates the document from the quantity received and the price on the order, so a price or quantity difference cannot occur.${s.manualBlock ? ' A manual payment block was also set on the invoice header.' : ''}`
        : (reasons.length
            ? `Three-way match: the invoice is compared with the purchase order and the goods receipt. ${reasons.includes('Quantity') ? `It bills ${ORDERED} ${unit} but only ${g} were ${quality === 'rejected' && g < taken ? 'received and kept' : 'received'}. ` : ''}${reasons.includes('Price') ? `It charges ${p} a unit against a PO price of ${PO_PRICE}, above the tolerance. ` : ''}An invoice above a tolerance limit can still be posted, but it is automatically blocked for payment, and the block applies to the whole invoice.`
            : 'Three-way match: quantity and price agree with the purchase order and the goods receipt, so the invoice is not blocked.') +
          (s.manualBlock ? ' A manual payment block was also set on the invoice header.' : '') +
          (freight ? ` It also has ${freight} for freight that nobody planned. These unplanned delivery costs are entered in a field of their own and spread over the items.` : '') +
          ` The posting debits GR/IR, credits the supplier’s payable${variance(matched) ? `, and posts the price variance of ${variance(matched)} to ${!stock ? 'the cost centre' : s.valuation === 'standard' ? 'a price difference account (standard price)' : 'the stock account (moving average price)'}` : ''}${undelivered ? `; the value of the ${undelivered} undelivered ${unit} stays in GR/IR` : ''}.`,
      doc: ers ? D.ers : D.variances,
      simplified: s.invoicePrice === 'higher' && !ers ? 'Tolerance limits are set per company code; the simulator assumes a 10% price difference is above them. With a moving average price it assumes enough stock is on hand to absorb the variance.' : undefined,
      makes: [ers ? 'ERS document' : 'Supplier invoice', INV, `${billedQty} ${unit} at ${p}${freight ? `, freight ${freight}` : ''}`],
      posts: ['Supplier invoice', ['GR/IR clearing', matched * PO_PRICE + undelivered * p, 0], [varAccount, variance(matched) + freight, 0], ['Payables (supplier)', 0, total]],
      io: usual
        ? undefined
        : io(IV, ers ? [`Purchase order:    ${PO}`, `Received:          ${g} ${unit}`, `Order price:       ${PO_PRICE}`] : ['Supplier’s ref.:   INV-7781', `Amount:            ${total}`, `Quantity, price:   ${billedQty} ${unit} at ${p}`, ...(freight ? [`Unplanned costs:   ${freight}`] : [])], blocked ? 'Posted, blocked' : 'Posted', {
            check: ers ? ['supplier takes part in ERS', 'price on the order is final'] : [`ordered 10, received ${g}, invoiced ${billedQty} → ${missing ? 'DIFFERENCE: Quantity' : 'no more invoiced than received'}`, `ordered at ${PO_PRICE}, invoiced at ${p} → ${p === PO_PRICE ? 'match' : 'DIFFERENCE: Price'}`],
            reply: `Document no. ${INV} created${blocked ? ' (blocked for payment)' : ''}.`,
          }),
    })
  }
  const blocked = (!reduce && reasons.length > 0) || s.manualBlock

  if (s.downPayment === 'paid' && s.followUp !== 'cancelInvoice')
    b.step({
      at: 'invoice',
      title: `Down payment of ${DOWN} cleared against the invoice`,
      role: 'Accounts payable',
      transaction: 'F-54',
      status: 'done',
      why: 'What was paid in advance is taken off the payable, so only the rest is still owed.',
      doc: D.supplierDownPayments,
      posts: ['Down payment cleared', ['Payables (supplier)', DOWN, 0], ['Supplier down payments', 0, DOWN]],
      io: io('Finance (FI)', ['Supplier:          17300001', `Down payment:      ${DOWN}`, `Clear against:     invoice ${INV}`], 'Cleared', { reply: `Down payment of ${DOWN} cleared.` }),
    })

  // What follows a difference.
  const valid = new Set(reduce ? [] : reasons)
  const undelivered = reduce ? 0 : missing
  const grirNow = () => Math.round(b.balance('GR/IR clearing') * 100) / 100
  if (s.followUp === 'laterReceipt' && undelivered > 0) {
    const cost = undelivered * p
    const standard = stock && s.valuation === 'standard'
    b.step({
      at: 'later',
      title: `Remaining ${undelivered} ${unit} received`,
      role: service ? 'Service requester' : 'Warehouse clerk',
      transaction: service ? 'ML81N' : 'MIGO',
      status: 'done',
      why: `The rest ${service ? 'of the work is accepted' : quality === 'rejected' ? 'arrives, with a replacement for what was sent back' : 'of the delivery arrives'}. ${service ? 'Hours' : 'Units'} already invoiced are valued at the invoice price, which clears what was left in GR/IR. The quantity block is no longer valid.`,
      doc: D.variances,
      makes: [service ? 'Service entry sheet' : 'Material document', service ? '1000000051' : '5000006790', service ? `${undelivered} hours accepted` : `Goods receipt, ${undelivered} units`],
      posts: ['Later goods receipt', [target, standard ? undelivered * PO_PRICE : cost, 0], ['Price differences', standard ? variance(undelivered) : 0, 0], ['GR/IR clearing', 0, cost]],
      io: plain && quality !== 'rejected' && s.received !== 0 ? undefined : io(service ? 'Services (MM-SRV)' : 'Inventory (MM-IM)', [`Purchase order:    ${PO}`, `Quantity:          ${undelivered} ${unit}`], 'Posted', { check: ['purchase order item is still open'], reply: service ? 'Service entry sheet 1000000051 accepted.' : 'Material document 5000006790 posted.' }),
    })
    valid.delete('Quantity')
    facts.deliveredQty += undelivered
    facts.openQty = 0
  } else if (s.followUp === 'creditMemo' && undelivered > 0) {
    const cost = undelivered * p
    b.step({
      at: 'memo',
      title: `Supplier credit memo for the ${undelivered} missing ${unit}`,
      role: 'Accounts payable clerk',
      transaction: 'MIRO',
      status: 'done',
      why: `The supplier will not ${quality === 'rejected' ? 'replace what was sent back' : 'send the rest'}, so a credit memo takes the undelivered ${unit} off the invoice. That makes the quantity block obsolete.`,
      doc: D.release,
      simplified: 'The credit memo is shown reversing exactly the undelivered value in GR/IR.',
      makes: ['Supplier credit memo', '5105600112', `${undelivered} ${unit} at ${p}`],
      posts: ['Supplier credit memo', ['Payables (supplier)', cost, 0], ['GR/IR clearing', 0, cost]],
      io: plain ? undefined : io(IV, ['Transaction:       Credit memo', `Amount:            ${cost}`], 'Posted', { check: [`refers to invoice ${INV}`], reply: 'Document no. 5105600112 created.' }),
    })
    valid.delete('Quantity')
  } else if (s.followUp === 'poPrice' && valid.has('Price')) {
    valid.delete('Price')
    b.step({ at: 'price', title: `Purchase order price changed to ${p}`, role: 'Purchaser', transaction: 'ME22N', status: 'done', why: 'The buyer confirms the supplier’s new price and changes the purchase order. That makes the price block obsolete.', doc: D.release, simplified: 'The simulator does not re-value postings made before the price change.' })
  } else if (s.followUp === 'cancelInvoice') {
    b.step({
      at: 'cancelInvoice',
      title: 'Invoice cancelled',
      role: 'Accounts payable clerk',
      transaction: 'MR8M',
      status: 'stopped',
      why: 'The invoice belongs to another company of the group. A posted invoice is not deleted: cancelling creates a credit memo that takes everything back, and GR/IR waits for the right invoice again.',
      doc: D.liv,
      makes: ['Cancellation document', '5105600113', `Reverses ${INV}`],
      posts: reduce
        ? ['Invoice cancelled', ['Payables (supplier)', matched * PO_PRICE + freight, 0], [varAccount, 0, freight], ['GR/IR clearing', 0, matched * PO_PRICE]]
        : ['Invoice cancelled', ['Payables (supplier)', total, 0], ['GR/IR clearing', 0, matched * PO_PRICE + undelivered * p], [varAccount, 0, variance(matched) + freight]],
      io: io(IV, [`Invoice:           ${INV}`, 'Reversal reason:   wrong company code'], 'Cancelled', { check: ['the invoice is not paid yet'], reply: 'Document no. 5105600113 created.' }),
    })
    return stop('open', `The invoice was cancelled. ${g ? `GR/IR holds ${Math.abs(grirNow())} for goods still to be invoiced.` : 'Nothing is owed.'}`)
  } else if (s.followUp === 'grir' && grirNow() !== 0) {
    const left = grirNow()
    b.step({
      at: 'grir',
      title: `GR/IR balance of ${Math.abs(left)} cleared by hand`,
      role: 'Accounts payable lead',
      transaction: 'MR11',
      status: 'done',
      why: left > 0 ? `The missing ${unit} were invoiced but will never come, and there will be no credit memo. After a review, the leftover in GR/IR is written off as a cost.` : `More was received than will ever be invoiced. After a review, the leftover in GR/IR is taken out against ${stock ? 'the value of the stock' : 'the cost centre'}.`,
      doc: D.grir,
      simplified: 'SAP’s advice is to look at every line before clearing it: most open lines only wait for an invoice or a delivery.',
      makes: ['Account maintenance', '5400000010', `GR/IR, ${Math.abs(left)}`],
      posts: left > 0 ? ['GR/IR maintenance', ['Price differences', left, 0], ['GR/IR clearing', 0, left]] : ['GR/IR maintenance', ['GR/IR clearing', -left, 0], [varAccount, 0, -left]],
      io: io(IV, [`Purchase order:    ${PO}`, `Received ${g}, invoiced ${billedQty}`, 'Action:            Clear the difference'], 'Cleared', { check: ['no more deliveries or invoices are expected'], reply: 'Account maintenance document 5400000010 posted.' }),
    })
  } else if (s.followUp !== 'nothing') {
    b.step({ at: 'invoice', title: 'Follow-up action does not apply', role: 'System', status: 'skipped', why: 'Nothing on this invoice needs that action.' })
  }

  // Release and payment.
  let released = !blocked
  const release = { at: 'release', transaction: 'MRBR', app: 'Release Blocked Invoices', doc: D.release }
  if (blocked) {
    if (s.release === 'auto') {
      if (valid.size === 0 && !s.manualBlock) {
        released = true
        b.step({ ...release, title: 'Automatic release: every blocking reason is gone', role: 'System', status: 'done', why: 'Automatic release checks each blocking reason, deletes those no longer valid, and releases the invoice when none are left.' })
      } else {
        const still = [...valid, ...(s.manualBlock ? ['manual header block'] : [])].join(' and ')
        b.step({
          ...release,
          title: 'Automatic release leaves the invoice blocked',
          role: 'System',
          status: 'blocked',
          why:
            s.manualBlock && valid.size === 0
              ? 'All variance reasons are gone, but the invoice also has a manual payment block on its header. Such invoices are not released automatically and must be released separately.'
              : `Automatic release only deletes reasons that are no longer valid. Still valid: ${still}.`,
        })
      }
    } else if (s.release === 'manual') {
      released = true
      b.step({ ...release, title: 'Invoice released manually', role: 'Accounts payable lead', status: 'done', why: 'An authorised person releases the invoice, accepting any remaining variance. Authorisation objects control which blocking reasons a user may delete.' })
    } else {
      b.step({ at: 'release', title: 'Nobody has released the invoice', role: 'Accounts payable', status: 'blocked', why: 'A blocked invoice must be released in a separate step before it can be paid.', doc: D.release })
    }
  }
  facts.released = released

  const owed = -b.balance('Payables (supplier)')
  const FI = 'Payment program (FI)'
  const payInput = ['Run date, ID:      today, PAY01', 'Company code:      1710', 'Payment method:    T (transfer)', 'Supplier:          17300001']
  let trouble = ''
  if (s.paymentRun) {
    const pay = { at: 'pay', role: 'Accounts payable', transaction: 'F110' }
    if (!released) {
      b.step({ ...pay, title: 'Payment run skips the blocked invoice', status: 'blocked', why: 'The payment program only pays invoices with no payment block.', doc: D.p2p })
    } else if (owed <= 0) {
      b.step({ ...pay, title: 'Nothing left to pay', status: 'info', why: owed < 0 ? `The supplier owes you ${-owed}: more was paid in advance or credited than was invoiced. It is offset against the next invoice.` : 'The invoice and the credit memo cancel each other out, so no money moves.', doc: D.paymentRun, io: io(FI, payInput, 'Nothing due', { check: [`balance of the supplier: ${owed}`], reply: 'No payment was created.', facts: [NO_POSTING] }) })
    } else if (s.payment === 'noBank') {
      trouble = 'The supplier has no valid bank details, so the invoice is on the exception list and was not paid.'
      b.step({ ...pay, at: 'exception', title: 'Payment run cannot find bank details', status: 'blocked', why: 'The invoice is due and free, but the supplier’s master record has no valid bank account for this payment method. The item goes on the exception list. A change of bank details is confirmed with the supplier by phone, because fraudsters ask for it too.', doc: D.paymentRun, io: io(FI, payInput, 'Exception', { check: [`invoice ${INV}: due, no payment block`, 'bank details for method T: none'], reply: `Invoice ${INV} is on the exception list.`, facts: [NO_POSTING] }) })
    } else {
      const off = s.payment === 'discount' ? Math.round(owed * 2) / 100 : 0
      const net = owed - off
      b.step({
        ...pay,
        title: off ? `Payment run pays ${net} and takes ${off} off` : `Payment run pays the supplier ${owed}`,
        status: 'done',
        why: off ? 'The run pays within the discount period, so it keeps 2% as the payment terms allow. The payable is cleared in full.' : 'With no block, the payment program pays the invoice: payables are debited and the bank is credited.',
        doc: off ? D.paymentRun : D.postings,
        makes: ['Payment document', '1500000999', `Paid ${net}`],
        posts: ['Payment run', ['Payables (supplier)', owed, 0], ['Cash discount taken', 0, off], ['Bank', 0, net]],
        io: off ? io(FI, payInput, 'Paid', { check: [`invoice ${INV}: due, no payment block`, `cash discount: 2% of ${owed} = ${off}`], reply: 'Payment document 1500000999 posted, bank file created.' }) : undefined,
      })
      facts.paid = s.payment !== 'returned'
      if (s.payment === 'returned') {
        trouble = `The bank sent the payment back, so ${owed} is owed again.`
        b.step({
          at: 'exception',
          title: 'The bank returns the payment',
          role: 'Accounts payable',
          transaction: 'FBRA',
          status: 'blocked',
          why: 'The supplier’s account was closed. The clearing is reset and the payment reversed, so the invoice is open again and can be paid once the bank details are right.',
          doc: D.bankStatement,
          makes: ['Reversal document', '1500001000', 'Reverses 1500000999'],
          posts: ['Payment returned', ['Bank', owed, 0], ['Payables (supplier)', 0, owed]],
          io: io('Finance (FI)', ['Clearing document: 1500000999', 'Action:            Reset and reverse'], 'Open again', { check: ['return reason: account closed'], reply: 'Document 1500001000 was posted.' }),
        })
      }
    }
  }

  const grir = grirNow()
  const settled = facts.paid || (s.paymentRun && released && owed <= 0)
  if (trouble) return stop('blocked', trouble)
  if (settled) {
    if (grir !== 0) return stop('open', `The supplier was paid ${Math.max(0, owed)}, but GR/IR still holds ${Math.abs(grir)}: goods and invoice do not match yet.`)
    return stop('complete', owed > 0 ? `Procure to pay complete: the supplier was paid ${s.payment === 'discount' ? owed - Math.round(owed * 2) / 100 : owed} and GR/IR is back to zero.` : 'Procure to pay complete: nothing is owed, and GR/IR is back to zero.')
  }
  if (released) return stop('open', 'The invoice is released but has not been paid yet.')
  return stop('blocked', valid.size || s.manualBlock ? `The invoice is blocked for payment (${[...valid, ...(s.manualBlock ? ['manual block'] : [])].join(', ')}).` : 'Every blocking reason is gone, but nobody has released the invoice yet.')
}

const v = (s: Values) => s as unknown as P2PSettings

export const P2P_DEF: ProcessDef = {
  id: 'p2p',
  name: 'Procure to pay',
  summary: 'From a department’s request to paying the supplier.',
  usual: DEFAULT_P2P,
  fields: [
    { key: 'buy', group: 'Request and order', label: 'What is bought', options: [['stock', 'Material for stock'], ['costCentre', 'Goods used by a department'], ['service', 'A service, 10 hours']] },
    { key: 'requisition', group: 'Request and order', label: 'Requisition approval', options: [['approved', 'Approved'], ['rework', 'Sent back, then approved'], ['rejected', 'Rejected']] },
    { key: 'supplier', group: 'Request and order', label: 'Supplier', options: [['active', 'Active'], ['blocked', 'Blocked for purchasing']] },
    { key: 'orderApproval', group: 'Request and order', label: 'Purchase order approval', options: [['notNeeded', 'Not needed at this value'], ['approved', 'Needed, and approved'], ['rejected', 'Needed, and rejected']] },
    { key: 'confirmation', group: 'Request and order', label: 'Supplier’s confirmation', options: [['asOrdered', 'As ordered'], ['late', 'Two weeks later'], ['declined', 'Cannot deliver']] },
    { key: 'downPayment', group: 'Request and order', label: 'Down payment', options: [['none', 'None'], ['paid', '150 paid in advance']] },
    { key: 'valuation', group: 'Receipt', label: 'Material price control', options: [['moving', 'Moving average price'], ['standard', 'Standard price']], when: (s) => v(s).buy === 'stock' },
    { key: 'received', group: 'Receipt', label: 'Received before the invoice', options: [['10', 'All 10 units'], ['8', '8 units'], ['0', 'Nothing yet'], ['12', '12 units, 2 too many']] },
    { key: 'overDelivery', group: 'Receipt', label: 'Overdelivery', options: [['refused', 'No tolerance: refused'], ['allowed', 'Within tolerance: accepted']], when: (s) => v(s).received === 12 },
    { key: 'quality', group: 'Receipt', label: 'Quality inspection', options: [['none', 'Not needed'], ['passed', 'Passed'], ['rejected', '2 units rejected and sent back']], when: (s) => v(s).buy === 'stock' && v(s).received !== 0 },
    { key: 'invoice', group: 'Invoice', label: 'How the invoice arrives', options: [['normal', 'Normally, once'], ['duplicate', 'Twice: a duplicate'], ['noOrder', 'Without an order number'], ['noOrderFound', 'Without a number, then found'], ['ers', 'Not at all: SAP settles the receipt (ERS)'], ['freight', 'With 30 unplanned freight']] },
    { key: 'invoicePrice', group: 'Invoice', label: 'Invoice price', options: [['po', '50 a unit, as on the PO'], ['higher', '55 a unit, above tolerance']], when: (s) => v(s).invoice !== 'ers' },
    { key: 'onVariance', group: 'Invoice', label: 'If the invoice is too high', options: [['block', 'Post and block for payment'], ['reduce', 'Reduce the invoice']], when: (s) => v(s).invoice !== 'ers' && (v(s).invoicePrice === 'higher' || v(s).received < 10 || v(s).quality === 'rejected') },
    { key: 'manualBlock', group: 'Invoice', label: 'Manual payment block', options: [['false', 'None'], ['true', 'Set on the invoice header']] },
    { key: 'followUp', group: 'Differences', label: 'After the invoice', options: [['nothing', 'Nothing'], ['laterReceipt', 'Receive the remaining units'], ['creditMemo', 'Supplier credit memo for missing units'], ['poPrice', 'Buyer changes the PO price'], ['grir', 'Clear what is left in GR/IR'], ['cancelInvoice', 'Cancel the invoice']] },
    { key: 'release', group: 'Differences', label: 'Release blocked invoice', options: [['none', 'Nobody releases it'], ['auto', 'Automatic release'], ['manual', 'Manual release by an authorised person']] },
    { key: 'paymentRun', group: 'Payment', label: 'Payment run', options: [['true', 'Runs'], ['false', 'Not run yet']] },
    { key: 'payment', group: 'Payment', label: 'Outcome of the payment', options: [['full', 'Paid in full'], ['discount', '2% cash discount taken'], ['noBank', 'No valid bank details'], ['returned', 'Returned by the bank']], when: (s) => v(s).paymentRun },
  ],
  map: {
    lanes: ['Department', 'Purchasing', 'Supplier', 'Warehouse', 'Accounts payable', 'Payment'],
    nodes: [
      { id: 'request', label: 'Purchase requisition', icon: ClipboardList, lane: 0, col: 0, main: true },
      { id: 'supplierBlock', label: 'Supplier blocked', icon: ShieldAlert, lane: 1, col: 1 },
      { id: 'order', label: 'Purchase order', icon: ShoppingBag, lane: 1, col: 1, main: true },
      { id: 'approve', label: 'Order approval', icon: Stamp, lane: 1, col: 2 },
      { id: 'confirm', label: 'Late or declined', icon: Handshake, lane: 2, col: 2 },
      { id: 'down', label: 'Down payment', icon: HandCoins, lane: 5, col: 2 },
      { id: 'over', label: 'Overdelivery', icon: PackagePlus, lane: 3, col: 2 },
      { id: 'receipt', label: 'Goods receipt', icon: PackageCheck, lane: 3, col: 3, main: true },
      { id: 'inspect', label: 'Quality inspection', icon: ClipboardCheck, lane: 3, col: 4 },
      { id: 'sendBack', label: 'Return to supplier', icon: Undo2, lane: 2, col: 4 },
      { id: 'check', label: 'Duplicate or no order', icon: Copy, lane: 4, col: 4 },
      { id: 'invoice', label: 'Supplier invoice', icon: FileText, lane: 4, col: 5, main: true },
      { id: 'later', label: 'Later receipt', icon: PackageX, lane: 3, col: 6 },
      { id: 'memo', label: 'Credit memo', icon: FileMinus, lane: 2, col: 6 },
      { id: 'price', label: 'Order price changed', icon: PencilLine, lane: 1, col: 6 },
      { id: 'grir', label: 'Clear GR/IR', icon: Scale, lane: 4, col: 6 },
      { id: 'cancelInvoice', label: 'Cancel the invoice', icon: Ban, lane: 4, col: 6 },
      { id: 'release', label: 'Release the block', icon: Unlock, lane: 4, col: 7 },
      { id: 'pay', label: 'Payment run', icon: Banknote, lane: 5, col: 8, main: true },
      { id: 'exception', label: 'Payment exception', icon: Landmark, lane: 5, col: 9 },
    ],
  },
  cases: [
    { id: 'rework', group: 'Request and order', title: 'Requisition sent back for rework', what: 'It is corrected and then approved.', set: { requisition: 'rework' } },
    { id: 'rejected', group: 'Request and order', title: 'Requisition rejected', what: 'Nothing is bought.', set: { requisition: 'rejected' } },
    { id: 'supplierBlocked', group: 'Request and order', title: 'Supplier is blocked', what: 'No purchase order can be created.', set: { supplier: 'blocked' } },
    { id: 'approved', group: 'Request and order', title: 'Order above the approval limit', what: 'A manager approves it before it is sent.', set: { orderApproval: 'approved' } },
    { id: 'orderRejected', group: 'Request and order', title: 'Order rejected', what: 'The supplier never receives it.', set: { orderApproval: 'rejected' } },
    { id: 'late', group: 'Request and order', title: 'Supplier confirms a later date', what: 'Planning gets the date that is true.', set: { confirmation: 'late' } },
    { id: 'declined', group: 'Request and order', title: 'Supplier cannot deliver', what: 'The item is closed and another source is needed.', set: { confirmation: 'declined' } },
    { id: 'down', group: 'Request and order', title: 'Down payment to the supplier', what: '150 in advance, cleared against the invoice.', set: { downPayment: 'paid' } },
    { id: 'costCentre', group: 'Receipt', title: 'Goods used by a department', what: 'The receipt posts to a cost centre, not to stock.', set: { buy: 'costCentre' } },
    { id: 'service', group: 'Receipt', title: 'Service with an entry sheet', what: 'Accepted hours take the place of a goods receipt.', set: { buy: 'service' } },
    { id: 'overRefused', group: 'Receipt', title: 'Too much delivered, refused', what: 'SAP gives an error above the tolerance.', set: { received: 12 } },
    { id: 'overAccepted', group: 'Receipt', title: 'Too much delivered, accepted', what: 'GR/IR holds the value of 2 units nobody billed.', set: { received: 12, overDelivery: 'allowed' } },
    { id: 'overCleared', group: 'Receipt', title: 'Overdelivery never invoiced', what: 'The leftover in GR/IR is cleared by hand.', set: { received: 12, overDelivery: 'allowed', followUp: 'grir' } },
    { id: 'inspectOk', group: 'Receipt', title: 'Quality inspection passed', what: 'Stock is locked until the usage decision.', set: { quality: 'passed' } },
    { id: 'inspectBad', group: 'Receipt', title: 'Rejected goods, supplier credits them', what: '2 units go back, and a credit memo clears the block.', set: { quality: 'rejected', followUp: 'creditMemo', release: 'auto' } },
    { id: 'inspectReplace', group: 'Receipt', title: 'Rejected goods, supplier replaces them', what: 'A later receipt clears the block.', set: { quality: 'rejected', followUp: 'laterReceipt', release: 'auto' } },
    { id: 'quantity', group: 'Invoice', title: 'Billed for more than received', what: 'The whole invoice is blocked for payment.', set: { received: 8 } },
    { id: 'before', group: 'Invoice', title: 'Invoice before the goods', what: 'It posts, but nobody may pay it yet.', set: { received: 0 } },
    { id: 'price', group: 'Invoice', title: 'Price above tolerance', what: 'The whole invoice is blocked for payment.', set: { invoicePrice: 'higher' } },
    { id: 'priceStandard', group: 'Invoice', title: 'Price variance with a standard price', what: 'It goes to price differences, not to stock.', set: { invoicePrice: 'higher', valuation: 'standard', release: 'manual' } },
    { id: 'reduce', group: 'Invoice', title: 'Invoice reduced', what: 'You pay what is right, and the supplier gets a letter.', set: { received: 8, onVariance: 'reduce' } },
    { id: 'duplicate', group: 'Invoice', title: 'Duplicate invoice', what: 'The second copy is caught.', set: { invoice: 'duplicate' } },
    { id: 'noOrder', group: 'Invoice', title: 'Invoice without an order number', what: 'It is parked while someone finds the order.', set: { invoice: 'noOrder' } },
    { id: 'orderFound', group: 'Invoice', title: 'Missing order number found', what: 'The parked invoice is completed and matched.', set: { invoice: 'noOrderFound' } },
    { id: 'ers', group: 'Invoice', title: 'No invoice at all (ERS)', what: 'SAP settles the goods receipt itself.', set: { invoice: 'ers' } },
    { id: 'ersNothing', group: 'Invoice', title: 'ERS with nothing received', what: 'There is nothing to settle.', set: { invoice: 'ers', received: 0 } },
    { id: 'freight', group: 'Invoice', title: 'Unplanned freight costs', what: 'They are spread over the items.', set: { invoice: 'freight' } },
    { id: 'later', group: 'Differences', title: 'The rest arrives later', what: 'The block becomes obsolete and is released automatically.', set: { received: 8, followUp: 'laterReceipt', release: 'auto' } },
    { id: 'credit', group: 'Differences', title: 'The rest never arrives', what: 'A credit memo takes it off the invoice.', set: { received: 8, followUp: 'creditMemo', release: 'auto' } },
    { id: 'poPrice', group: 'Differences', title: 'Buyer accepts the new price', what: 'The order is changed, and the block goes away.', set: { invoicePrice: 'higher', followUp: 'poPrice', release: 'auto' } },
    { id: 'manual', group: 'Differences', title: 'Released with the variance', what: 'An authorised person accepts it.', set: { invoicePrice: 'higher', release: 'manual' } },
    { id: 'autoFails', group: 'Differences', title: 'Automatic release finds the block still valid', what: 'Nothing was done about the cause.', set: { received: 8, release: 'auto' } },
    { id: 'header', group: 'Differences', title: 'Manual block on the header', what: 'Automatic release never removes it.', set: { manualBlock: true, release: 'auto' } },
    { id: 'grirCost', group: 'Differences', title: 'Paid for goods that never came', what: 'The leftover in GR/IR becomes a cost.', set: { received: 8, followUp: 'grir', release: 'manual' } },
    { id: 'cancel', group: 'Differences', title: 'Invoice posted by mistake', what: 'It is cancelled, and GR/IR opens again.', set: { followUp: 'cancelInvoice' } },
    { id: 'notRun', group: 'Payment', title: 'Payment run not started', what: 'The invoice is free but still unpaid.', set: { paymentRun: false } },
    { id: 'discount', group: 'Payment', title: 'Cash discount taken', what: 'Paying early saves 2%.', set: { payment: 'discount' } },
    { id: 'noBank', group: 'Payment', title: 'No bank details', what: 'The invoice lands on the exception list.', set: { payment: 'noBank' } },
    { id: 'returned', group: 'Payment', title: 'Payment returned by the bank', what: 'The clearing is reset, and the debt is back.', set: { payment: 'returned' } },
  ],
}
