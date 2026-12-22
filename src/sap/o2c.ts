import { AlertTriangle, Ban, BadgePercent, Banknote, Bell, ClipboardList, FileMinus, FileText, FileX, Gavel, Hand, HandCoins, Hourglass, PackageCheck, PackageMinus, PackageSearch, RefreshCw, Send, ShieldCheck, ShoppingCart, Trash2, Truck, Undo2 } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { SAP_DOCS } from './docs'
import { io, NO_POSTING, openBook } from './model'
import type { ProcessResult } from './model'

/** Order to cash: a customer’s order, from entry to money in the bank, with the ways it goes wrong. */

export type O2CSettings = {
  /** A stocked material ships before billing; a service is billed from the order; a third-party item ships from the supplier. */
  product: 'material' | 'service' | 'thirdParty'
  orderData: 'complete' | 'missing' | 'completed'
  orderChange: 'none' | 'cancelled'
  credit: 'within' | 'exceeded'
  creditDecision: 'none' | 'release' | 'reject'
  deliveryBlock: 'none' | 'set' | 'removed'
  downPayment: 'none' | 'paid' | 'unpaid'
  stock: 'enough' | 'short' | 'none'
  partial: boolean
  /** What becomes of the units that cannot ship today. */
  rest: 'open' | 'later' | 'cancelled'
  picking: 'full' | 'short'
  goodsIssue: 'posts' | 'periodClosed' | 'periodFixed'
  billing: 'posts' | 'block' | 'blockRemoved' | 'accountError' | 'accountFixed' | 'cancelRebill'
  complaint: 'none' | 'return' | 'scrap' | 'replace' | 'price' | 'underbilled'
  customerPays: boolean
  payment: 'full' | 'discount' | 'tolerance' | 'partial' | 'residual' | 'over' | 'unmatched' | 'unmatchedFixed' | 'bounced'
  overdue: 'waiting' | 'dunned' | 'writtenOff'
}

export const DEFAULT_O2C: O2CSettings = {
  product: 'material',
  orderData: 'complete',
  orderChange: 'none',
  credit: 'within',
  creditDecision: 'none',
  deliveryBlock: 'none',
  downPayment: 'none',
  stock: 'enough',
  partial: false,
  rest: 'open',
  picking: 'full',
  goodsIssue: 'posts',
  billing: 'posts',
  complaint: 'none',
  customerPays: true,
  payment: 'full',
  overdue: 'waiting',
}

const PRICE = 100
const COST = 60
const DROP_COST = 70
const SERVICE_PRICE = 400
const ORDERED = 10
const RETURNED = 2
const SO = '1000123'

export function runO2C(s: O2CSettings): ProcessResult {
  const b = openBook('o2c')
  const D = SAP_DOCS
  const service = s.product === 'service'
  const drop = s.product === 'thirdParty'
  /** Units that left the warehouse, or went straight from the supplier. */
  let sent = drop ? ORDERED : 0
  const facts = { deliveredQty: 0, billedAmount: 0, paid: false, creditCase: false, openQty: service ? 0 : ORDERED }
  const stop = (outcome: ProcessResult['outcome'], summary: string) => b.close(outcome, summary, facts)

  b.step({
    at: 'order',
    title: service ? 'Sales order created for a service' : `Sales order created for ${ORDERED} units`,
    role: 'Sales representative',
    transaction: 'VA01',
    status: 'done',
    why: 'A sales order is a commitment to the customer. It posts nothing to accounting yet.',
    doc: D.postings,
    makes: ['Sales order', SO, service ? '1 service item' : `${ORDERED} units at ${PRICE} each`],
  })

  if (s.orderData !== 'complete') {
    const fixed = s.orderData === 'completed'
    b.step({
      at: 'incomplete',
      title: 'Order is incomplete: the payment terms are missing',
      role: 'System',
      status: 'blocked',
      why: 'The incompletion log lists the fields that are still empty. The order is saved, but it cannot go on to delivery or billing until they are filled.',
      doc: D.salesOrder,
      simplified: 'Which fields must be filled, and which later steps their absence stops, is set in the incompletion procedure of each company.',
      io: io('Sales (SD)', [`Order:             ${SO}`, 'Incompletion log:  1 entry'], 'Incomplete', { check: ['header: terms of payment are empty'], reply: `Order ${SO} is saved, but incomplete.`, facts: [NO_POSTING] }),
    })
    if (!fixed) return stop('blocked', 'The order is incomplete, so it cannot be delivered or billed until somebody fills the missing field.')
    b.step({
      at: 'incomplete',
      title: 'Missing data is filled in',
      role: 'Sales representative',
      transaction: 'VA02',
      status: 'done',
      why: 'With the last missing field filled, the order is complete and the next steps are open to it.',
      doc: D.salesOrder,
      io: io('Sales (SD)', [`Order:             ${SO}`, 'Terms of payment:  30 days net'], 'Complete', { check: ['incompletion log is empty'], reply: `Order ${SO} has been saved.`, facts: [NO_POSTING] }),
    })
  }

  if (s.credit === 'exceeded') {
    facts.creditCase = true
    b.step({
      at: 'credit',
      title: 'Credit check fails: the order is blocked',
      role: 'System',
      status: 'blocked',
      why: 'The order value takes the customer over the credit limit in their credit segment, so SAP Credit Management blocks the order and creates a credit case, a documented credit decision, for a credit analyst.',
      doc: D.credit,
      simplified: 'Which follow-on steps a credit block stops depends on configuration; the simulator stops the whole process until the case is decided.',
    })
    const decide = { at: 'case', role: 'Credit analyst', app: 'Manage Documented Credit Decisions', doc: D.credit }
    if (s.creditDecision === 'none') {
      b.step({ ...decide, title: 'Waiting for the credit analyst', status: 'stopped', why: 'Nobody has decided the credit case yet, so the order goes no further.' })
      return stop('blocked', 'The order is blocked by the credit check and waits for a credit analyst.')
    }
    if (s.creditDecision === 'reject') {
      b.step({ ...decide, title: 'Credit analyst rejects the case', status: 'stopped', why: 'The analyst rejects the credit case with a reason and a note, so the order is not processed further.' })
      return stop('stopped', 'The credit analyst rejected the order. Nothing was delivered or billed.')
    }
    b.step({ ...decide, title: 'Credit analyst releases the order', status: 'done', why: 'The analyst reviews the case and releases it for further processing.' })
  } else {
    b.step({ at: 'credit', title: 'Credit check passes', role: 'System', status: 'info', why: 'The order stays within the customer’s credit limit, so it is not blocked.', doc: D.credit })
  }

  if (s.orderChange === 'cancelled') {
    b.step({
      at: 'cancel',
      title: 'Customer cancels: every item gets a reason for rejection',
      role: 'Sales representative',
      transaction: 'VA02',
      status: 'stopped',
      why: 'An order that already exists is not deleted. The items are rejected with a reason, so they are neither delivered nor billed and the history stays readable.',
      doc: D.salesOrder,
      io: io('Sales (SD)', [`Order:             ${SO}`, 'Item 10:           reason for rejection “customer cancelled”'], 'Rejected', { check: ['no delivery exists for the item yet'], reply: `Order ${SO} has been saved. Nothing is open.`, facts: [NO_POSTING, ['After goods issue', 'It is too late to reject; the way back is a return']] }),
    })
    facts.openQty = 0
    return stop('stopped', 'The customer cancelled before delivery. The items are rejected, and nothing was posted.')
  }

  if (s.deliveryBlock !== 'none') {
    const input = [`Order:             ${SO}`, 'Delivery block:    set in the header']
    b.step({
      at: 'dblock',
      title: 'A delivery block holds the order',
      role: 'Sales manager',
      status: 'blocked',
      why: 'Somebody set a delivery block, for example because the address or an export document has to be checked first. While it is set, no delivery can be created.',
      doc: D.salesOrder,
      io: io('Sales (SD)', input, 'Blocked', { check: ['delivery block: set'], reply: 'No delivery can be created for this order.', facts: [NO_POSTING] }),
    })
    if (s.deliveryBlock === 'set') return stop('blocked', 'A delivery block is still set on the order, so nothing can ship.')
    b.step({
      at: 'dblock',
      title: 'Delivery block removed',
      role: 'Sales manager',
      transaction: 'VA02',
      status: 'done',
      why: 'The reason has been dealt with, so the block is taken off, at header or at item level, wherever it was set.',
      doc: D.salesOrder,
      io: io('Sales (SD)', [`Order:             ${SO}`, 'Delivery block:    (empty)'], 'Unblocked', { reply: `Order ${SO} has been saved.`, facts: [NO_POSTING] }),
    })
  }

  const value = service ? SERVICE_PRICE : ORDERED * PRICE
  const down = value * 0.3
  if (s.downPayment !== 'none') {
    b.step({
      at: 'down',
      title: `Down payment of ${down} requested`,
      role: 'Billing clerk',
      transaction: 'VF01',
      status: s.downPayment === 'paid' ? 'done' : 'stopped',
      why: 'The order asks for 30% in advance. The request is a noted item: the customer sees it, but it changes no balance.',
      doc: D.downPayments,
      simplified: 'The simulator holds the delivery until the down payment arrives. In a real system that depends on how the order is set up.',
      makes: ['Down payment request', '90000455', `30%, ${down}`],
      io: io('Billing (SD)', [`Order:             ${SO}`, 'Billing type:      FAZ (down payment request)', `Amount:            ${down}`], s.downPayment === 'paid' ? 'Requested' : 'Not paid', { reply: 'Document 90000455 has been saved.', facts: [['Accounting', 'A noted item, with no effect on balances']] }),
    })
    if (s.downPayment === 'unpaid') return stop('open', `The customer has not paid the down payment of ${down}, so delivery waits.`)
    b.step({
      at: 'down',
      title: 'Down payment received',
      role: 'Accounts receivable',
      transaction: 'F-29',
      status: 'done',
      why: 'The money is in the bank, but nothing has been sold yet. It is kept apart from normal receivables, as something owed to the customer until the invoice.',
      doc: D.downPayments,
      makes: ['Down payment', '1400000300', `Received, ${down}`],
      posts: ['Down payment received', ['Bank', down, 0], ['Customer down payments', 0, down]],
      io: io('Finance (FI)', ['Customer:          17100001', `Amount:            ${down}`, 'Special G/L:       A (down payment)', `For order:         ${SO}`], 'Posted', { check: ['a down payment request is open'], reply: 'Document 1400000300 was posted in company code 1710.' }),
    })
  }

  let bills = 0
  const bill = (qty: number, amount: number) => {
    bills++
    const again = bills > 1
    const no = `9000045${5 + bills}`
    const from = service ? `order ${SO}` : drop ? `order ${SO}, after the supplier’s invoice` : `delivery 8000078${8 + bills}`
    const what = service ? `Service, ${amount}` : `${qty} units, ${amount}`

    if (!again && (s.billing === 'block' || s.billing === 'blockRemoved')) {
      b.step({
        at: 'billBlock',
        title: 'A billing block stops the invoice',
        role: 'System',
        status: 'blocked',
        why: 'A billing block on the order keeps it out of billing, for example while a price is still being agreed. What was delivered stays unbilled.',
        doc: D.salesOrder,
        io: io('Billing (SD)', [`Document to bill:  ${from}`], 'Blocked', { check: ['billing block: set'], reply: 'No billing document was created.', facts: [NO_POSTING] }),
      })
      if (s.billing === 'block') return false
      b.step({
        at: 'billBlock',
        title: 'Billing block removed',
        role: 'Sales manager',
        transaction: 'VA02',
        status: 'done',
        why: 'The price is agreed, so the block is taken off and the billing due list picks the order up.',
        doc: D.salesOrder,
        io: io('Sales (SD)', [`Order:             ${SO}`, 'Billing block:     (empty)'], 'Unblocked', { reply: `Order ${SO} has been saved.`, facts: [NO_POSTING] }),
      })
    }

    if (!again && (s.billing === 'accountError' || s.billing === 'accountFixed')) {
      b.step({
        at: 'billError',
        title: 'Invoice saved, but not posted to accounting',
        role: 'System',
        transaction: 'VF01',
        status: 'blocked',
        why: 'The billing document exists, but SAP cannot find a revenue account: an account assignment group is missing on the customer or the material. Sales thinks the order is billed, while finance sees no receivable.',
        doc: D.accountDetermination,
        makes: ['Billing document', no, what],
        io: io('Billing (SD)', [`Document to bill:  ${from}`], 'Not posted', { check: ['revenue account: none found', 'account assignment group: empty'], reply: `Document ${no} saved (no accounting document generated).`, facts: [NO_POSTING] }),
      })
      if (s.billing === 'accountError') return false
      b.step({
        at: 'billError',
        title: 'Master data corrected and invoice released to accounting',
        role: 'Billing clerk',
        transaction: 'VF02',
        status: 'done',
        why: 'The missing group is added to the master record, and the billing document is released to accounting by hand. Billing it a second time would be wrong: the invoice already exists.',
        doc: D.accountDetermination,
        posts: ['Billing', ['Receivables (customer)', amount, 0], ['Sales revenue', 0, amount]],
        io: io('Billing (SD)', [`Billing document:  ${no}`, 'Action:            Release to accounting'], 'Posted', { check: ['revenue account: found'], reply: `Document ${no} has been released to accounting.` }),
      })
      return true
    }

    if (!again && s.billing === 'cancelRebill') {
      const wrong = Math.round(amount * 1.1)
      b.step({
        at: 'bill',
        title: `Billing document posts the wrong amount: ${wrong}`,
        role: 'Billing clerk',
        transaction: 'VF01',
        status: 'info',
        why: `An old price was used, so the invoice says ${wrong} instead of ${amount}. A posted invoice cannot be edited.`,
        doc: D.sdIntegration,
        makes: ['Billing document', '90000450', `Wrong price, ${wrong}`],
        posts: ['Billing, wrong price', ['Receivables (customer)', wrong, 0], ['Sales revenue', 0, wrong]],
        io: io('Billing (SD)', [`Document to bill:  ${from}`, 'Billing type:      F2 (invoice)'], 'Posted', { reply: 'Document 90000450 has been saved.' }),
      })
      b.step({
        at: 'cancelBill',
        title: 'Billing document cancelled',
        role: 'Billing clerk',
        transaction: 'VF11',
        app: 'Manage Billing Documents',
        status: 'done',
        why: 'A cancellation document takes over the data of the original and reverses its posting. The delivery is open for billing again.',
        doc: D.billingCancel,
        makes: ['Cancellation document', '90000451', 'Reverses 90000450'],
        posts: ['Billing cancelled', ['Sales revenue', wrong, 0], ['Receivables (customer)', 0, wrong]],
        io: io('Billing (SD)', ['Billing document:  90000450', 'Action:            Cancel'], 'Cancelled', { check: ['the invoice is not paid yet'], reply: 'Cancellation document 90000451 has been saved.' }),
      })
    }

    b.step({
      at: 'bill',
      title: again ? `Second billing document for ${qty} units` : 'Billing document posts the receivable',
      role: 'Billing clerk',
      transaction: 'VF01',
      status: 'done',
      why: service
        ? 'Billing debits the customer’s receivable and credits sales revenue. There is no cost of goods sold, because no goods left stock.'
        : drop
          ? 'A third-party item becomes due for billing once the supplier’s invoice is in. Billing debits the customer’s receivable and credits sales revenue.'
          : 'Billing, after goods issue, debits the customer’s receivable and credits sales revenue.',
      doc: drop ? D.thirdParty : D.sdIntegration,
      makes: ['Billing document', no, what],
      posts: [again ? 'Second billing' : 'Billing', ['Receivables (customer)', amount, 0], ['Sales revenue', 0, amount]],
      io: again || drop || s.billing === 'cancelRebill' ? io('Billing (SD)', [`Document to bill:  ${from}`, 'Billing type:      F2 (invoice)', 'Billing date:      today'], 'Posted', { check: ['the item is relevant for billing', drop ? 'the supplier’s invoice is posted' : 'goods issue is posted'], reply: `Document ${no} has been saved.` }) : undefined,
    })
    return true
  }

  if (service) {
    b.step({ at: 'atp', title: 'No shipping step for a service', role: 'System', status: 'skipped', why: 'A service is not shipped, so billing is triggered directly from the sales order.', doc: D.o2c })
    if (!bill(1, SERVICE_PRICE)) return stop('blocked', billStuck())
    facts.billedAmount = SERVICE_PRICE
    return afterBilling()
  }

  if (drop) {
    const cost = ORDERED * DROP_COST
    b.step({
      at: 'drop',
      title: 'Purchase requisition created by the sales order',
      role: 'System',
      status: 'done',
      why: 'The item has a third-party item category (TAS in the standard system), so saving the order creates a purchase requisition by itself. No stock is checked, because yours is not used.',
      doc: D.thirdParty,
      makes: ['Purchase requisition', '10004600', `${ORDERED} units, deliver to the customer`],
      io: io('Purchasing (MM)', [`Order:             ${SO}, item 10`, 'Item category:     TAS (third party)'], 'Created', { check: ['schedule line category asks for a requisition'], reply: 'Purchase requisition 10004600 created.', facts: [NO_POSTING] }),
    })
    b.step({
      at: 'drop',
      title: 'Purchase order sends the supplier to your customer',
      role: 'Purchaser',
      transaction: 'ME21N',
      status: 'done',
      why: 'The requisition becomes a purchase order whose delivery address is the customer’s. The goods never enter your warehouse.',
      doc: D.thirdParty,
      makes: ['Purchase order', '4500012400', `${ORDERED} units at ${DROP_COST}, to the customer`],
      io: io('Purchasing (MM)', ['Supplier:          17300001', `Item 10:           TG11, ${ORDERED} units at ${DROP_COST}`, 'Deliver to:        customer 17100001'], 'Sent', { reply: 'Standard PO created under the number 4500012400.', facts: [NO_POSTING] }),
    })
    b.step({
      at: 'dropInvoice',
      title: 'Supplier ships and sends you the invoice',
      role: 'Accounts payable clerk',
      transaction: 'MIRO',
      status: 'done',
      why: 'The supplier has delivered to your customer and bills you. The cost goes straight to cost of goods sold, since nothing passed through stock.',
      doc: D.thirdParty,
      simplified: 'Some companies also post a statistical goods receipt when the supplier reports the delivery; the simulator leaves it out.',
      makes: ['Supplier invoice', '5105600200', `${ORDERED} units at ${DROP_COST}`],
      posts: ['Supplier invoice, third party', ['Cost of goods sold', cost, 0], ['Payables (supplier)', 0, cost]],
      io: io('Invoice verification (MM)', ['Purchase order:    4500012400', `Amount:            ${cost}`], 'Posted', { check: ['quantity and price agree with the purchase order'], reply: 'Document no. 5105600200 created.', facts: [['Still to do', 'Paying this supplier is part of procure to pay']] }),
    })
    facts.deliveredQty = ORDERED
    facts.openQty = 0
    if (!bill(ORDERED, ORDERED * PRICE)) return stop('blocked', billStuck())
    facts.billedAmount = ORDERED * PRICE
    return afterBilling()
  }

  // Goods from your own stock.
  const available = s.stock === 'enough' ? ORDERED : s.stock === 'short' ? 6 : 0
  let first = available
  if (available < ORDERED) {
    b.step({
      at: 'atp',
      title: available ? `Availability check confirms ${available} of ${ORDERED} today` : 'Availability check confirms nothing today',
      role: 'System',
      status: 'info',
      why: available
        ? 'Only part of the quantity is available on the requested date, so ATP proposes a later date for the rest. Whether the customer gets a partial delivery depends on the delivery agreements in the order.'
        : 'There is no stock on the requested date, so ATP proposes a later date for the whole quantity. The order is a back order until then.',
      doc: D.atp,
      io: available ? undefined : io('Availability (ATP)', ['Material, plant:   TG11, 1710', 'Requested:         10 units, on the requested date'], 'Not confirmed', { check: ['available on that date: 0'], reply: 'Confirmed: 0 units on the requested date, 10 later.', facts: [NO_POSTING] }),
    })
    if (!s.partial || !available) {
      b.step({
        at: 'wait',
        title: available ? 'Delivery waits for the full quantity' : 'Delivery waits for new stock',
        role: 'Shipping specialist',
        status: 'stopped',
        why: available ? 'The order does not allow partial delivery, so nothing ships until all units are available on the proposed later date.' : 'Nothing can ship until stock arrives. Production or purchasing now sees the open requirement.',
        doc: D.atp,
        io: available ? undefined : io('Availability (ATP)', ['Material, plant:   TG11, 1710', 'Confirmed today:   0 of 10 units'], 'Waiting', { facts: [NO_POSTING] }),
      })
      if (s.rest === 'open')
        return stop('open', available ? `Only ${available} of ${ORDERED} units are available, and the order does not allow partial delivery, so nothing ships today.` : 'Nothing is in stock, so the whole order is a back order.')
      if (s.rest === 'cancelled') {
        rejectRest(ORDERED)
        return stop('stopped', 'The customer did not want to wait, so the order was rejected before anything shipped.')
      }
      first = ORDERED
      arrives(ORDERED - available)
    }
  } else {
    b.step({ at: 'atp', title: `Availability check confirms all ${ORDERED} units`, role: 'System', status: 'info', why: 'There is enough stock on the requested date, so the item is confirmed and the material is reserved for it.', doc: D.atp })
  }

  sent = first
  const ship = (qty: number, nth: number) => {
    const second = nth === 2
    const no = `8000078${8 + nth}`
    b.step({
      at: 'delivery',
      title: second ? `Second delivery created for ${qty} units` : `Outbound delivery created for ${qty} units`,
      role: 'Shipping specialist',
      transaction: 'VL01N',
      status: 'done',
      why: 'The delivery copies the confirmed quantity from the order and is the basis for picking and goods issue. It posts nothing to accounting.',
      doc: D.postings,
      makes: ['Outbound delivery', no, `${qty} units`],
      io: second ? io('Shipping (LE)', ['Shipping point:    1710', `Order:             ${SO}`], 'Saved', { check: [`confirmed quantity: ${qty} units`], reply: `Outbound delivery ${no} has been saved.`, facts: [NO_POSTING] }) : undefined,
    })
    let picked = qty
    if (!second && s.picking === 'short') {
      picked = qty - 2
      b.step({
        at: 'pick',
        title: `Picker finds only ${picked} of ${qty} units`,
        role: 'Warehouse clerk',
        transaction: 'VL02N',
        status: 'info',
        why: 'The system said there was enough, but the shelf says otherwise. The delivery quantity is lowered to what was picked, and the difference stays open on the order. The bin is counted, so that the stock figure is right again.',
        simplified: 'The stock count and its correction posting are not modelled.',
        io: io('Shipping (LE)', [`Outbound delivery: ${no}`, `Picked quantity:   ${picked} units`, 'Action:            Copy picked quantity as delivery quantity'], 'Corrected', { check: [`picked ${picked}, delivery ${qty} → DIFFERENCE`], reply: `Outbound delivery ${no} has been changed.`, facts: [NO_POSTING] }),
      })
    }
    if (!second && s.goodsIssue !== 'posts') {
      b.step({
        at: 'issueError',
        title: 'Goods issue fails: the posting period is closed',
        role: 'System',
        transaction: 'VL02N',
        status: 'blocked',
        why: 'Goods issue posts to accounting, so its date must be in an open period. This delivery is dated in a month that finance has already closed.',
        doc: D.periods,
        io: io('Shipping (LE)', [`Outbound delivery: ${no}`, 'Posting date:      last month', 'Action:            Post goods issue'], 'Not posted', { check: ['the posting period is closed'], reply: 'Posting is only possible in the current period.', facts: [NO_POSTING] }),
      })
      if (s.goodsIssue === 'periodClosed') return false
      b.step({
        at: 'issueError',
        title: 'Posting date moved to the open period',
        role: 'Shipping specialist',
        transaction: 'VL02N',
        status: 'done',
        why: 'The date is changed to one in the open period. Reopening a closed month for one delivery would change figures that have already been reported.',
        doc: D.periods,
        io: io('Shipping (LE)', [`Outbound delivery: ${no}`, 'Posting date:      today'], 'Changed', { check: ['the posting period is open'], reply: 'The date has been changed.', facts: [NO_POSTING] }),
      })
    }
    const cogs = picked * COST
    b.step({
      at: 'issue',
      title: second ? 'Goods issue posted for the second delivery' : 'Goods issue posted: stock leaves the warehouse',
      role: 'Shipping specialist',
      transaction: 'VL02N',
      status: 'done',
      why: `Goods issue debits cost of goods sold and credits inventory, at the material’s value (${COST} a unit here).`,
      doc: D.sdIntegration,
      makes: ['Material document', `490000123${3 + nth}`, `Goods issue, ${picked} units`],
      posts: [second ? 'Second goods issue' : 'Goods issue', ['Cost of goods sold', cogs, 0], ['Inventory', 0, cogs]],
      io: second ? io('Shipping (LE)', [`Outbound delivery: ${no}`, `Picked quantity:   ${picked} units`, 'Action:            Post goods issue'], 'Posted', { check: ['picked quantity equals the delivery quantity', 'the posting period is open'], reply: `Goods issue posted for delivery ${no}.` }) : undefined,
    })
    sent = picked
    facts.deliveredQty += picked
    facts.openQty = ORDERED - facts.deliveredQty
    if (!bill(picked, picked * PRICE)) return false
    facts.billedAmount += picked * PRICE
    return true
  }

  if (!ship(first, 1)) return stop('blocked', facts.deliveredQty ? billStuck() : 'The goods issue cannot post in a closed period, so the goods have not left and nothing can be billed.')
  const left = ORDERED - sent
  if (left > 0 && s.rest === 'later') {
    arrives(left)
    ship(left, 2)
  } else if (left > 0 && s.rest === 'cancelled') {
    rejectRest(left)
    facts.openQty = 0
  }
  return afterBilling()

  function billStuck() {
    if (s.billing === 'block') return service ? 'The service is done, but a billing block keeps the invoice from being created.' : 'The goods are with the customer, but a billing block keeps the invoice from being created.'
    return 'The invoice exists in Sales, but not in Finance: no receivable was posted, so nobody will chase the money.'
  }

  function arrives(qty: number) {
    b.step({
      at: 'wait',
      title: `The missing ${qty} units arrive`,
      role: 'System',
      status: 'done',
      why: 'New stock is posted, and back-order processing gives it to the orders that wait. The rest of this order is confirmed.',
      doc: D.atp,
      io: io('Availability (ATP)', ['Material, plant:   TG11, 1710', `Open quantity:     ${qty} units`], 'Confirmed', { check: [`available now: at least ${qty}`], reply: `Confirmed: ${qty} units.`, facts: [NO_POSTING] }),
    })
  }

  function rejectRest(qty: number) {
    b.step({
      at: 'cancel',
      title: `Customer cancels the ${qty} units still open`,
      role: 'Sales representative',
      transaction: 'VA02',
      status: 'done',
      why: 'The open quantity is rejected with a reason, so it is no longer planned, delivered or billed.',
      doc: D.salesOrder,
      io: io('Sales (SD)', [`Order:             ${SO}`, `Open quantity:     ${qty} units, reason for rejection set`], 'Closed', { reply: `Order ${SO} has been saved. Nothing is open.`, facts: [NO_POSTING] }),
    })
  }

  function afterBilling(): ProcessResult {
    if (s.downPayment === 'paid') {
      const part = Math.min(down, facts.billedAmount)
      b.step({
        at: 'bill',
        title: `Down payment of ${part} taken off the invoice`,
        role: 'Accounts receivable',
        app: 'Clear Customer Down Payment',
        status: 'done',
        why: 'The advance is moved from customer down payments to the receivable, so the customer owes only the rest.',
        doc: D.downPayments,
        posts: ['Down payment cleared', ['Customer down payments', part, 0], ['Receivables (customer)', 0, part]],
        io: io('Finance (FI)', ['Customer:          17100001', `Down payment:      ${part}`, 'Clear against:     invoice 90000456'], 'Cleared', { reply: `Down payment of ${part} cleared.` }),
      })
    }
    if (s.complaint !== 'none') complain()
    return payment()
  }

  function complain() {
    const goods = s.complaint === 'return' || s.complaint === 'scrap' || s.complaint === 'replace'
    if (goods && service) {
      b.step({ at: 'complaint', title: 'Nothing to send back', role: 'Customer', status: 'skipped', why: 'A service cannot be returned. A complaint about it is settled with a credit memo.', io: io('Sales (SD)', ['Item category:     service', 'Return:            not possible'], 'Not needed', { facts: [NO_POSTING] }) })
      return
    }
    const unit = drop ? DROP_COST : COST
    if (goods) {
      const cost = RETURNED * unit
      b.step({
        at: 'complaint',
        title: `Customer returns ${RETURNED} units`,
        role: 'Sales representative',
        transaction: 'VA01',
        status: 'done',
        why: 'A returns order refers to the original invoice, so that quantity and price are known. It asks for the goods back and says what should follow.',
        doc: D.returns,
        makes: ['Returns order', '60000071', `${RETURNED} units, refers to 90000456`],
        io: io('Sales (SD)', ['Order type:        returns', 'Refers to:         invoice 90000456', `Item 10:           TG11, ${RETURNED} units`, 'Reason:            poor quality'], 'Saved', { check: ['not more than was billed'], reply: 'Returns order 60000071 has been saved.', facts: [NO_POSTING] }),
      })
      b.step({
        at: 'inspect',
        title: s.complaint === 'return' ? 'Returned goods arrive and pass the inspection' : 'Returned goods arrive and fail the inspection',
        role: 'Warehouse clerk',
        status: 'done',
        why: s.complaint === 'return' ? 'The goods receipt for the returns delivery takes the units back, and the inspection finds them fit for sale. They go back into stock at their value.' : 'The units are back, but damaged. They are taken into stock first, so that the return is complete, and then written off.',
        doc: D.returns,
        simplified: 'Returned goods first wait in blocked stock. The simulator posts their value in one step.',
        makes: ['Returns delivery', '84000012', `${RETURNED} units received`],
        posts: ['Goods receipt for returns', ['Inventory', cost, 0], ['Cost of goods sold', 0, cost]],
        io: io('Shipping (LE)', ['Returns delivery:  84000012', `Quantity:          ${RETURNED} units`], s.complaint === 'return' ? 'Accepted' : 'Damaged', { check: [s.complaint === 'return' ? 'inspection: fit for sale' : 'inspection: damaged'], reply: 'Goods receipt posted.' }),
      })
      if (s.complaint !== 'return')
        b.step({
          at: 'inspect',
          title: `${RETURNED} damaged units scrapped`,
          role: 'Warehouse clerk',
          transaction: 'MIGO',
          status: 'done',
          why: 'Goods that cannot be sold leave the stock again, and their value becomes a loss.',
          doc: D.returns,
          makes: ['Material document', '4900001290', `Scrapped, ${RETURNED} units`],
          posts: ['Scrapping', ['Scrap loss', cost, 0], ['Inventory', 0, cost]],
          io: io('Inventory (MM-IM)', ['Movement type:     551 (scrapping)', `Quantity:          ${RETURNED} units`], 'Posted', { reply: 'Material document 4900001290 posted.' }),
        })
      if (s.complaint === 'replace') {
        b.step({
          at: 'issue',
          title: `${RETURNED} replacement units sent free of charge`,
          role: 'Shipping specialist',
          transaction: 'VL02N',
          status: 'done',
          why: 'The customer wants the goods, not the money. The replacement is delivered without an invoice, so the first invoice stays right and only the cost is posted again.',
          doc: D.returns,
          makes: ['Material document', '4900001291', `Free replacement, ${RETURNED} units`],
          posts: ['Free replacement', ['Cost of goods sold', RETURNED * COST, 0], ['Inventory', 0, RETURNED * COST]],
          io: io('Shipping (LE)', ['Refers to:         returns order 60000071', `Quantity:          ${RETURNED} units, free of charge`], 'Posted', { reply: 'Goods issue posted.' }),
        })
        return
      }
    }
    const debit = s.complaint === 'underbilled'
    const amount = goods ? RETURNED * PRICE : debit ? 50 : 100
    if (!goods)
      b.step({
        at: 'complaint',
        title: debit ? 'The invoice was too low' : 'Customer complains about the price',
        role: 'Sales representative',
        transaction: 'VA01',
        status: 'done',
        why: debit ? 'A surcharge was forgotten. A debit memo request asks for the difference, with a reference to the invoice.' : 'The customer was promised a discount. The goods stay where they are, so only money is corrected. The request is blocked until somebody approves it.',
        doc: D.returns,
        makes: [debit ? 'Debit memo request' : 'Credit memo request', '60000072', `${amount}, refers to 90000456`],
        io: io('Sales (SD)', ['Refers to:         invoice 90000456', `Amount:            ${amount}`, `Reason:            ${debit ? 'surcharge forgotten' : 'price agreed differently'}`], 'Approved', { check: debit ? undefined : ['billing block: released by the sales manager'], reply: 'Request 60000072 has been saved.', facts: [NO_POSTING] }),
      })
    b.step({
      at: 'memo',
      title: debit ? `Debit memo of ${amount} posted` : `Credit memo of ${amount} posted`,
      role: 'Billing clerk',
      transaction: 'VF01',
      status: 'done',
      why: debit ? 'The debit memo raises what the customer owes and the revenue. The first invoice is not touched.' : 'The credit memo lowers what the customer owes and the revenue. The first invoice is not touched.',
      doc: D.returns,
      makes: [debit ? 'Debit memo' : 'Credit memo', '90000470', String(amount)],
      posts: debit ? ['Debit memo', ['Receivables (customer)', amount, 0], ['Sales revenue', 0, amount]] : ['Credit memo', ['Sales revenue', amount, 0], ['Receivables (customer)', 0, amount]],
      io: io('Billing (SD)', [`Document to bill:  ${goods ? 'returns order 60000071' : 'request 60000072'}`, `Amount:            ${amount}`], 'Posted', { reply: 'Document 90000470 has been saved.' }),
    })
  }

  function payment(): ProcessResult {
    const due = b.balance('Receivables (customer)')
    const open = facts.openQty
    const still = open > 0 ? ` ${open} units are still open for a later delivery.` : ''
    const FI = 'Finance (FI)'
    if (!s.customerPays) {
      b.step({ at: 'dunning', title: 'Waiting for the customer’s payment', role: 'Accounts receivable', status: 'stopped', why: 'The receivable stays open until the customer pays.', doc: D.postings, io: io(FI, ['Customer:          17100001', `Open item:         90000456, ${due}`, 'Payment:           none yet'], 'Open', { facts: [['Next', 'A reminder (dunning) once the due date has passed'], NO_POSTING] }) })
      if (s.overdue === 'waiting') return stop('open', facts.billedAmount === due ? `Billed ${due}; the receivable is still open.` : `Billed ${facts.billedAmount}; ${due} is still open.`)
      b.step({
        at: 'dunning',
        title: 'Dunning run sends a reminder',
        role: 'Accounts receivable',
        transaction: 'F150',
        status: 'info',
        why: 'The dunning program picks items past their due date and grace days, and sets the dunning level from the days in arrears. A disputed item can be left out with a dunning block.',
        doc: D.dunning,
        makes: ['Dunning notice', 'Level 2', `${due} overdue`],
        io: io(FI, ['Run date, ID:      today, DUN01', 'Customer:          17100001'], 'Reminded', { check: ['days in arrears: 21 → level 2', 'dunning block: none'], reply: 'Dunning notice printed.', facts: [NO_POSTING] }),
      })
      if (s.overdue === 'dunned') return stop('open', `The customer has been reminded, and ${due} is still open.`)
      b.step({
        at: 'writeOff',
        title: `Receivable of ${due} written off`,
        role: 'Accounts receivable lead',
        status: 'done',
        why: 'The customer is insolvent and nothing more will come. The receivable leaves the books and becomes an expense, after somebody with the authority has approved it.',
        simplified: 'Value adjustments made earlier, and the tax correction, are left out.',
        makes: ['Journal entry', '1400000390', `Write-off, ${due}`],
        posts: ['Write-off', ['Bad debt expense', due, 0], ['Receivables (customer)', 0, due]],
        io: io(FI, ['Customer:          17100001', `Open item:         ${due}`, 'Reason:            insolvency'], 'Written off', { check: ['approved by an authorised person'], reply: 'Document 1400000390 was posted.' }),
      })
      return stop('stopped', `The customer never paid. ${due} was written off as a bad debt.`)
    }

    const pays = { full: due, discount: due * 0.98, tolerance: due - 5, partial: due * 0.6, residual: due * 0.9, over: due + 100, unmatched: due, unmatchedFixed: due, bounced: due }[s.payment]
    const paid = Math.round(pays * 100) / 100
    const gap = Math.round((due - paid) * 100) / 100
    const no = '1400000321'
    const input = ['Company code:      1710', `Bank account:      amount ${paid}`, 'Customer:          17100001', `Open item:         90000456, ${due}`]
    const base = { at: 'pay', role: 'Accounts receivable', transaction: 'F-28', status: 'done' as const, doc: D.paymentDifferences }
    const receipt: [string, string, string] = ['Journal entry', no, `Incoming payment, ${paid}`]
    const done = (summary: string) => (open > 0 ? stop('open', `Delivered, billed and paid for ${facts.deliveredQty} units.${still}`) : stop('complete', summary))

    switch (s.payment) {
      case 'full': {
        const simple = due === facts.billedAmount && facts.billedAmount === (service ? SERVICE_PRICE : sent * PRICE)
        b.step({ ...base, title: 'Incoming payment clears the receivable', why: 'The payment debits the bank and credits the receivable, so the open item is cleared.', doc: D.postings, makes: receipt, posts: ['Incoming payment', ['Bank', paid, 0], ['Receivables (customer)', 0, paid]], io: simple ? undefined : io(FI, input, 'Cleared', { check: [`payment ${paid} equals the open items`], reply: `Document ${no} was posted in company code 1710.` }) })
        facts.paid = true
        if (due === facts.billedAmount) return done(`Order to cash complete: billed and paid ${due}.`)
        if (s.downPayment !== 'none' && s.complaint === 'none') return done(`Order to cash complete: billed ${facts.billedAmount}, of which ${facts.billedAmount - due} was paid up front and ${due} at the end.`)
        return done(`Order to cash complete: billed ${facts.billedAmount}, and paid ${due} after ${s.complaint === 'underbilled' ? 'a debit memo' : 'a credit memo'}${s.downPayment === 'none' ? '' : ' and a down payment'}.`)
      }
      case 'discount':
        b.step({ ...base, title: `Customer pays early and takes 2% off`, why: `The payment terms allow 2% for quick payment. ${paid} clears the whole receivable, and the ${gap} becomes a cash discount.`, makes: receipt, posts: ['Incoming payment', ['Bank', paid, 0], ['Cash discount granted', gap, 0], ['Receivables (customer)', 0, due]], io: io(FI, input, 'Cleared', { check: ['paid within the discount period', `discount ${gap} is 2% of ${due}`], reply: `Document ${no} was posted in company code 1710.` }) })
        facts.paid = true
        return done(`Order to cash complete: ${paid} received and ${gap} granted as a cash discount.`)
      case 'tolerance':
        b.step({ ...base, title: `Customer pays ${gap} too little, within tolerance`, why: 'The difference is inside the limits of both tolerance groups, the employee’s and the customer’s, so SAP posts it as a payment difference and clears the invoice by itself.', makes: receipt, posts: ['Incoming payment', ['Bank', paid, 0], ['Payment differences', gap, 0], ['Receivables (customer)', 0, due]], io: io(FI, input, 'Cleared', { check: [`difference ${gap}: within the employee’s and the customer’s tolerance`], reply: `Document ${no} was posted in company code 1710.` }) })
        facts.paid = true
        return done(`Order to cash complete: ${gap} was too small to chase and was written off automatically.`)
      case 'partial':
        b.step({ ...base, at: 'difference', status: 'info', title: `Partial payment of ${paid}: the invoice stays open`, why: 'The difference is above tolerance, so a person decides. Entered as a partial payment, the invoice and the payment both stay on the account until the rest arrives.', makes: receipt, posts: ['Partial payment', ['Bank', paid, 0], ['Receivables (customer)', 0, paid]], io: io(FI, input, 'Partly paid', { check: [`difference ${gap}: above tolerance`], reply: `Document ${no} was posted. Two items stay open.` }) })
        return stop('open', `The customer has paid ${paid} of ${due}. The invoice stays open, with ${gap} missing.${still}`)
      case 'residual':
        b.step({ ...base, at: 'difference', status: 'info', title: `Short payment: a residual item of ${gap} replaces the invoice`, why: 'Entered as a residual item, the invoice and the payment are cleared, and one new open item holds the difference, with a reason code that says why the customer deducted it.', makes: receipt, posts: ['Payment with residual item', ['Bank', paid, 0], ['Receivables (customer)', gap, 0], ['Receivables (customer)', 0, due]], io: io(FI, [...input, `Residual item:     ${gap}, reason “freight damage”`], 'Residual item', { check: [`difference ${gap}: above tolerance`], reply: `Document ${no} was posted. One new item is open.` }) })
        return stop('open', `The invoice is cleared, and a new open item of ${gap} is left to settle with the customer.${still}`)
      case 'over':
        b.step({ ...base, at: 'difference', status: 'info', title: `Customer pays ${-gap} too much`, why: 'The invoice is cleared, and the surplus stays on the customer’s account as a credit. It is used for the next invoice or paid back.', makes: receipt, posts: ['Incoming payment', ['Bank', paid, 0], ['Receivables (customer)', 0, paid]], io: io(FI, input, 'Credit left', { check: [`payment is ${-gap} more than the open item`], reply: `Document ${no} was posted. ${-gap} is on account.` }) })
        facts.paid = true
        return stop('open', `The invoice is paid, and ${-gap} too much is on the customer’s account as a credit.${still}`)
      case 'unmatched':
      case 'unmatchedFixed':
        b.step({ at: 'difference', role: 'System', status: 'blocked', title: 'Payment arrives without a reference', why: 'The bank statement shows the money, but not what it is for. No rule finds a matching open item, so it waits as an unassigned receipt.', doc: D.bankStatement, simplified: 'The simulator shows the waiting money in one account of its own.', makes: ['Bank statement item', '0042/7', `${paid}, no reference`], posts: ['Bank statement', ['Bank', paid, 0], ['Unassigned receipts', 0, paid]], io: io(FI, ['Bank statement:    0042, item 7', `Amount:            ${paid}`, 'Note to payee:     “thank you”'], 'Not matched', { check: ['invoice number: not found', 'customer: more than one possible'], reply: 'The item needs to be processed by hand.' }) })
        if (s.payment === 'unmatched') return stop('open', `The money is in the bank, but it is not assigned to the invoice, so the customer may even be reminded.${still}`)
        b.step({ ...base, title: 'Payment assigned by hand', transaction: undefined, app: 'Reprocess Bank Statement Items', why: 'A person asks the customer, finds the invoice and assigns the money to it. The receivable is cleared.', doc: D.bankStatement, makes: receipt, posts: ['Payment assigned', ['Unassigned receipts', paid, 0], ['Receivables (customer)', 0, paid]], io: io(FI, ['Bank statement:    0042, item 7', 'Assign to:         invoice 90000456'], 'Cleared', { check: [`amount ${paid} equals the open item`], reply: `Document ${no} was posted.` }) })
        facts.paid = true
        return done(`Order to cash complete: the payment of ${paid} was matched by hand.`)
      case 'bounced':
        b.step({ ...base, title: 'Direct debit collected', transaction: 'F110', why: 'The amount is collected from the customer’s bank account, and the receivable is cleared.', doc: D.postings, makes: receipt, posts: ['Incoming payment', ['Bank', paid, 0], ['Receivables (customer)', 0, paid]], io: io(FI, input, 'Collected', { reply: `Document ${no} was posted.` }) })
        b.step({ ...base, at: 'difference', status: 'blocked', title: 'The bank returns the payment', transaction: 'FBRA', why: 'The customer’s account had no cover. The clearing is reset and the payment reversed, so the invoice is open again with its old due date.', doc: D.bankStatement, makes: ['Journal entry', '1400000322', `Reversal of ${no}`], posts: ['Returned payment', ['Receivables (customer)', paid, 0], ['Bank', 0, paid]], io: io(FI, [`Clearing document: ${no}`, 'Action:            Reset and reverse'], 'Open again', { check: ['return reason: no cover'], reply: 'Document 1400000322 was posted.' }) })
        return stop('open', `The bank sent the payment back, so ${due} is open again.${still}`)
    }
  }
}

const v = (s: Values) => s as unknown as O2CSettings
const fromStock = (s: Values) => v(s).product === 'material'

export const O2C_DEF: ProcessDef = {
  id: 'o2c',
  name: 'Order to cash',
  summary: 'From a customer’s order to money in the bank.',
  usual: DEFAULT_O2C,
  fields: [
    { key: 'product', group: 'Order', label: 'What is sold', options: [['material', 'A stocked material (cost 60 a unit)'], ['service', 'A service (no shipping)'], ['thirdParty', 'A third-party item, shipped by the supplier']] },
    { key: 'orderData', group: 'Order', label: 'Order data', options: [['complete', 'Complete'], ['missing', 'A required field is missing'], ['completed', 'Missing at first, then filled in']] },
    { key: 'orderChange', group: 'Order', label: 'Customer changes their mind', options: [['none', 'No'], ['cancelled', 'Cancels the order']] },
    { key: 'credit', group: 'Checks and holds', label: 'Credit check', options: [['within', 'Within the credit limit'], ['exceeded', 'Over the credit limit']] },
    { key: 'creditDecision', group: 'Checks and holds', label: 'Credit analyst’s decision', options: [['none', 'Not decided yet'], ['release', 'Release'], ['reject', 'Reject']], when: (s) => v(s).credit === 'exceeded' },
    { key: 'deliveryBlock', group: 'Checks and holds', label: 'Delivery block', options: [['none', 'None'], ['set', 'Set on the order'], ['removed', 'Set, then removed']] },
    { key: 'downPayment', group: 'Checks and holds', label: 'Down payment (30%)', options: [['none', 'None'], ['paid', 'Asked for and paid'], ['unpaid', 'Asked for, not paid']] },
    { key: 'stock', group: 'Stock and shipping', label: 'Stock on the requested date', options: [['enough', 'All 10 units'], ['short', 'Only 6 units'], ['none', 'No stock at all']], when: fromStock },
    { key: 'partial', group: 'Stock and shipping', label: 'Partial delivery', options: [['false', 'Not allowed: deliver complete'], ['true', 'Allowed']], when: (s) => fromStock(s) && v(s).stock === 'short' },
    { key: 'rest', group: 'Stock and shipping', label: 'Units that cannot ship today', options: [['open', 'Stay open'], ['later', 'Arrive later and ship'], ['cancelled', 'The customer cancels them']], when: (s) => fromStock(s) && (v(s).stock !== 'enough' || v(s).picking === 'short') },
    { key: 'picking', group: 'Stock and shipping', label: 'Picking', options: [['full', 'Everything is on the shelf'], ['short', 'Two units are missing on the shelf']], when: fromStock },
    { key: 'goodsIssue', group: 'Stock and shipping', label: 'Goods issue', options: [['posts', 'Posts'], ['periodClosed', 'The posting period is closed'], ['periodFixed', 'Period closed, date corrected']], when: fromStock },
    { key: 'billing', group: 'Billing', label: 'Billing', options: [['posts', 'Posts'], ['block', 'Billing block set'], ['blockRemoved', 'Billing block, then removed'], ['accountError', 'Not posted: no revenue account'], ['accountFixed', 'No revenue account, then fixed'], ['cancelRebill', 'Wrong price: cancel and bill again']] },
    { key: 'complaint', group: 'Billing', label: 'Complaint after the invoice', options: [['none', 'None'], ['return', 'Returns 2 units, still good'], ['scrap', 'Returns 2 units, damaged'], ['replace', 'Wants 2 damaged units replaced'], ['price', 'Was billed too much'], ['underbilled', 'Was billed too little']] },
    { key: 'customerPays', group: 'Payment', label: 'Customer payment', options: [['true', 'Paid'], ['false', 'Not paid yet']] },
    { key: 'payment', group: 'Payment', label: 'How the payment arrives', options: [['full', 'The full amount'], ['discount', '2% cash discount taken'], ['tolerance', '5 too little, within tolerance'], ['partial', '60% as a partial payment'], ['residual', '90%, with a residual item'], ['over', '100 too much'], ['unmatched', 'Without a reference'], ['unmatchedFixed', 'Without a reference, then matched'], ['bounced', 'Direct debit, returned by the bank']], when: (s) => v(s).customerPays },
    { key: 'overdue', group: 'Payment', label: 'After the due date', options: [['waiting', 'Nothing done yet'], ['dunned', 'A reminder is sent'], ['writtenOff', 'Reminded, then written off']], when: (s) => !v(s).customerPays },
  ],
  map: {
    lanes: ['Customer', 'Sales', 'Credit', 'Warehouse', 'Supplier', 'Billing', 'Receivables'],
    nodes: [
      { id: 'order', label: 'Sales order', icon: ShoppingCart, lane: 1, col: 0, main: true },
      { id: 'incomplete', label: 'Incomplete order', icon: AlertTriangle, lane: 1, col: 1 },
      { id: 'credit', label: 'Credit check', icon: ShieldCheck, lane: 2, col: 1, main: true },
      { id: 'case', label: 'Credit case', icon: Gavel, lane: 2, col: 2 },
      { id: 'cancel', label: 'Cancellation', icon: Ban, lane: 0, col: 3 },
      { id: 'dblock', label: 'Delivery block', icon: Hand, lane: 1, col: 2 },
      { id: 'down', label: 'Down payment', icon: HandCoins, lane: 6, col: 2 },
      { id: 'atp', label: 'Availability check', icon: PackageSearch, lane: 1, col: 3, main: true },
      { id: 'wait', label: 'Back order', icon: Hourglass, lane: 1, col: 4 },
      { id: 'delivery', label: 'Outbound delivery', icon: ClipboardList, lane: 3, col: 4, main: true },
      { id: 'drop', label: 'Supplier order', icon: Send, lane: 4, col: 4 },
      { id: 'dropInvoice', label: 'Supplier ships', icon: Truck, lane: 4, col: 5 },
      { id: 'pick', label: 'Picking difference', icon: PackageMinus, lane: 3, col: 5 },
      { id: 'issueError', label: 'Closed period', icon: FileX, lane: 3, col: 6 },
      { id: 'issue', label: 'Goods issue', icon: PackageCheck, lane: 3, col: 7, main: true },
      { id: 'billBlock', label: 'Billing block', icon: Hand, lane: 5, col: 6 },
      { id: 'billError', label: 'Not in accounting', icon: FileX, lane: 5, col: 7 },
      { id: 'bill', label: 'Billing', icon: FileText, lane: 5, col: 8, main: true },
      { id: 'cancelBill', label: 'Cancel the invoice', icon: RefreshCw, lane: 5, col: 9 },
      { id: 'complaint', label: 'Return or complaint', icon: Undo2, lane: 0, col: 8 },
      { id: 'inspect', label: 'Returns inspection', icon: PackageSearch, lane: 3, col: 8 },
      { id: 'memo', label: 'Credit or debit', icon: FileMinus, lane: 5, col: 9 },
      { id: 'pay', label: 'Incoming payment', icon: Banknote, lane: 6, col: 9, main: true },
      { id: 'difference', label: 'Payment difference', icon: BadgePercent, lane: 6, col: 10 },
      { id: 'dunning', label: 'Overdue, reminder', icon: Bell, lane: 6, col: 8 },
      { id: 'writeOff', label: 'Write-off', icon: Trash2, lane: 6, col: 9 },
    ],
  },
  cases: [
    { id: 'incomplete', group: 'Order', title: 'Order with missing data', what: 'The incompletion log stops delivery until the field is filled.', set: { orderData: 'missing' } },
    { id: 'completed', group: 'Order', title: 'Missing data filled in', what: 'The order goes on once the log is empty.', set: { orderData: 'completed' } },
    { id: 'cancelled', group: 'Order', title: 'Customer cancels before delivery', what: 'Items are rejected with a reason; nothing posts.', set: { orderChange: 'cancelled' } },
    { id: 'service', group: 'Order', title: 'Service without shipping', what: 'Billing starts from the order.', set: { product: 'service' } },
    { id: 'thirdParty', group: 'Order', title: 'Supplier ships to your customer', what: 'The sales order creates its own purchase requisition.', set: { product: 'thirdParty' } },
    { id: 'creditWait', group: 'Checks and holds', title: 'Over the credit limit, undecided', what: 'The order waits for a credit analyst.', set: { credit: 'exceeded' } },
    { id: 'creditRelease', group: 'Checks and holds', title: 'Credit block released', what: 'The analyst documents the decision, and the order goes on.', set: { credit: 'exceeded', creditDecision: 'release' } },
    { id: 'creditReject', group: 'Checks and holds', title: 'Credit case rejected', what: 'The order ends before delivery.', set: { credit: 'exceeded', creditDecision: 'reject' } },
    { id: 'dblock', group: 'Checks and holds', title: 'Delivery block', what: 'No delivery can be created while it is set.', set: { deliveryBlock: 'set' } },
    { id: 'dblockOff', group: 'Checks and holds', title: 'Delivery block removed', what: 'The order goes on after the check.', set: { deliveryBlock: 'removed' } },
    { id: 'down', group: 'Checks and holds', title: 'Down payment, then the final invoice', what: '30% in advance, taken off the invoice later.', set: { downPayment: 'paid' } },
    { id: 'downUnpaid', group: 'Checks and holds', title: 'Down payment not paid', what: 'Delivery waits for the money.', set: { downPayment: 'unpaid' } },
    { id: 'short', group: 'Stock and shipping', title: 'Not enough stock, complete delivery only', what: 'Nothing ships today.', set: { stock: 'short' } },
    { id: 'split', group: 'Stock and shipping', title: 'Partial delivery, rest open', what: '6 units ship and are billed, 4 stay open.', set: { stock: 'short', partial: true } },
    { id: 'splitTwice', group: 'Stock and shipping', title: 'Two deliveries, two invoices', what: 'The other 4 units ship and are billed later.', set: { stock: 'short', partial: true, rest: 'later' } },
    { id: 'splitCancel', group: 'Stock and shipping', title: 'Partial delivery, rest cancelled', what: 'The open 4 units are rejected.', set: { stock: 'short', partial: true, rest: 'cancelled' } },
    { id: 'waitFull', group: 'Stock and shipping', title: 'Wait, then deliver complete', what: 'All 10 units ship once the missing ones arrive.', set: { stock: 'short', rest: 'later' } },
    { id: 'noStock', group: 'Stock and shipping', title: 'No stock at all', what: 'The whole order is a back order.', set: { stock: 'none' } },
    { id: 'noStockCancel', group: 'Stock and shipping', title: 'Back order cancelled', what: 'The customer does not want to wait.', set: { stock: 'none', rest: 'cancelled' } },
    { id: 'pick', group: 'Stock and shipping', title: 'Picker finds too few units', what: 'The delivery is lowered to what was picked.', set: { picking: 'short' } },
    { id: 'period', group: 'Stock and shipping', title: 'Goods issue in a closed period', what: 'The posting is refused.', set: { goodsIssue: 'periodClosed' } },
    { id: 'periodFixed', group: 'Stock and shipping', title: 'Goods issue date corrected', what: 'It posts in the open period.', set: { goodsIssue: 'periodFixed' } },
    { id: 'billBlock', group: 'Billing', title: 'Delivered, but billing is blocked', what: 'Goods are gone and nothing is billed.', set: { billing: 'block' } },
    { id: 'billBlockOff', group: 'Billing', title: 'Billing block removed', what: 'The invoice follows after the price is agreed.', set: { billing: 'blockRemoved' } },
    { id: 'account', group: 'Billing', title: 'Invoice missing in accounting', what: 'No revenue account was found, so no receivable exists.', set: { billing: 'accountError' } },
    { id: 'accountFixed', group: 'Billing', title: 'Invoice released to accounting', what: 'Master data is fixed; the same invoice posts.', set: { billing: 'accountFixed' } },
    { id: 'rebill', group: 'Billing', title: 'Wrong invoice, cancelled and billed again', what: 'A posted invoice is reversed, never edited.', set: { billing: 'cancelRebill' } },
    { id: 'return', group: 'Returns and complaints', title: 'Return back into stock', what: 'A credit memo lowers the debt, and stock rises.', set: { complaint: 'return' } },
    { id: 'scrap', group: 'Returns and complaints', title: 'Return of damaged goods', what: 'A credit memo, and the goods are scrapped.', set: { complaint: 'scrap' } },
    { id: 'replace', group: 'Returns and complaints', title: 'Free replacement', what: 'No credit memo; the cost is posted twice.', set: { complaint: 'replace' } },
    { id: 'price', group: 'Returns and complaints', title: 'Credit memo without a return', what: 'Only the price is corrected.', set: { complaint: 'price' } },
    { id: 'under', group: 'Returns and complaints', title: 'Debit memo for a forgotten charge', what: 'The customer owes more than first billed.', set: { complaint: 'underbilled' } },
    { id: 'discount', group: 'Payment', title: 'Cash discount', what: '2% less clears the whole invoice.', set: { payment: 'discount' } },
    { id: 'tolerance', group: 'Payment', title: 'Small difference within tolerance', what: 'SAP writes it off by itself.', set: { payment: 'tolerance' } },
    { id: 'partialPay', group: 'Payment', title: 'Partial payment', what: 'Invoice and payment both stay open.', set: { payment: 'partial' } },
    { id: 'residual', group: 'Payment', title: 'Short payment with a residual item', what: 'One new item replaces the invoice.', set: { payment: 'residual' } },
    { id: 'over', group: 'Payment', title: 'Overpayment', what: 'The surplus stays as a credit on account.', set: { payment: 'over' } },
    { id: 'unmatched', group: 'Payment', title: 'Payment without a reference', what: 'The money is there, the invoice still open.', set: { payment: 'unmatched' } },
    { id: 'matched', group: 'Payment', title: 'Unknown payment matched by hand', what: 'A person assigns the bank statement item.', set: { payment: 'unmatchedFixed' } },
    { id: 'bounced', group: 'Payment', title: 'Payment returned by the bank', what: 'The clearing is reset and the invoice reopens.', set: { payment: 'bounced' } },
    { id: 'unpaid', group: 'Payment', title: 'Not paid yet', what: 'The receivable stays open.', set: { customerPays: false } },
    { id: 'dunned', group: 'Payment', title: 'Overdue and reminded', what: 'The dunning run sets a level from the days in arrears.', set: { customerPays: false, overdue: 'dunned' } },
    { id: 'writeOff', group: 'Payment', title: 'Bad debt written off', what: 'The receivable becomes an expense.', set: { customerPays: false, overdue: 'writtenOff' } },
  ],
}

