import { AlertTriangle, CalendarClock, CircleCheckBig, ClipboardList, Factory, FilePen, Hourglass, PackageMinus, PackagePlus, PackageX, Play, Scale, ScanSearch, ShoppingBag, Truck, Wrench } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { SAP_DOCS } from './docs'
import { io, NO_POSTING, openBook } from './model'
import type { ProcessResult } from './model'

/** Plan to produce: from a proposal of the planning run to finished laptops in stock and an order without a balance. */

export type MakeSettings = {
  demand: 'stock' | 'order'
  screens: 'stock' | 'bought' | 'late' | 'split'
  capacity: 'free' | 'moved'
  design: 'same' | 'old' | 'reread'
  issue: 'picked' | 'backflush' | 'backflushError' | 'backflushFixed'
  work: 'planned' | 'scrap' | 'rework'
  quality: 'none' | 'passed' | 'failed'
  monthEnd: 'no' | 'between'
  finish: 'settled' | 'forgotten'
}

export const DEFAULT_MAKE: MakeSettings = {
  demand: 'stock',
  screens: 'stock',
  capacity: 'free',
  design: 'same',
  issue: 'picked',
  work: 'planned',
  quality: 'none',
  monthEnd: 'no',
  finish: 'settled',
}

/** What one laptop should cost: 460 for its parts and 60 for work and overhead. */
const PARTS = 460
const WORK = 60
const STANDARD = PARTS + WORK
const PLANNED = '0000051200'
const ORDER = '1000417'

const n = (x: number) => x.toLocaleString('en-US')

export function runMake(s: MakeSettings): ProcessResult {
  const b = openBook('plan')
  const D = SAP_DOCS
  const PP = 'Production planning (PP)'
  const MM = 'Inventory management (MM-IM)'
  const CO = 'Controlling (CO)'
  const facts = { deliveredQty: 0, billedAmount: 0, paid: false, blockReasons: [] as string[], released: false, openQty: 0 }
  const own = s.demand === 'order'

  b.step({ at: 'plan', title: 'MRP finds that 100 laptops are missing', role: 'System', transaction: 'MD01N', app: 'Schedule MRP Runs', status: 'done', why: `The planning run compares what is needed with what is there${own ? '. Here a customer’s order asks for the laptops, so the supply is kept for that customer' : '. The forecast for March needs 100 laptops more than the stock holds'}. It writes a planned order: a proposal that the next run may still change.`, doc: D.planned, makes: ['Planned order', PLANNED, '100 laptops'], io: io(PP, [`Needed:            100, ${own ? 'sales order 0000001204' : 'forecast for March'}`, 'In stock:          0', 'On order:          0'], 'Proposed', { check: ['0 + 0 − 100 = −100'], reply: `Planned order ${PLANNED} for 100 laptops.`, facts: [NO_POSTING] }) })
  if (s.screens === 'bought')
    b.step({ at: 'buy', title: 'Screens are bought in time', role: 'Purchaser', status: 'done', why: 'MRP also goes through the parts of the laptop, finds no screens, and proposes to buy 100. The proposal becomes a requisition and then an order, and the screens arrive before the start.', doc: D.planned, simplified: 'The purchase has postings of its own. They are shown in procure to pay.', makes: ['Purchase requisition', '0010000733', '100 screens'], io: io('Purchasing (MM)', ['Material:          screen', 'Missing:           100', 'Needed on:         the day before the start'], 'Bought', { check: ['delivery time of the supplier fits'], reply: 'Purchase requisition 0010000733 was created.', facts: [['Accounting', 'Posted in procure to pay, not here']] }) })

  b.step({ at: 'order', title: 'Planned order becomes a production order', role: 'Production planner', transaction: 'CO40', app: 'Convert Planned Orders', status: 'done', why: 'The order gets its own copy of the bill of materials and of the routing, with dates, times and planned costs. From here on the planning run leaves it alone.', doc: D.planned, makes: ['Production order', ORDER, `100 laptops, planned ${n(100 * STANDARD)}`], io: io(PP, [`Planned order:     ${PLANNED}`, 'Order type:        PP01', 'Quantity:          100'], 'Created', { check: ['a valid production version exists', 'dates are calculated from the routing'], change: [`Planned order ${PLANNED}: used up`], reply: `Production order ${ORDER} was created.`, facts: [['Planned cost', `100 × ${STANDARD} = ${n(100 * STANDARD)}`]] }) })
  if (s.design !== 'same') {
    const reread = s.design === 'reread'
    b.step({ at: 'change', title: reread ? 'Order reads the new bill of materials' : 'The new bill of materials does not reach the order', role: reread ? 'Production planner' : 'System', transaction: reread ? 'CO02' : undefined, status: reread ? 'done' : 'info', why: reread ? 'Engineering has replaced the board. The planner lets the order read its master data again. That works only while no part has been issued and no work confirmed.' : 'Engineering has replaced the board, but the order keeps the copy from the day it was created. It will be built with the old board, which costs 10 more.', doc: D.masterData, io: io(PP, [`Order:             ${ORDER}`, 'Changed:           board, one day after the order'], reread ? 'Read again' : 'Old copy', { check: reread ? ['no goods movement yet', 'no confirmation yet'] : ['copied: before the change'], reply: reread ? 'The components were replaced.' : undefined, facts: [NO_POSTING] }) })
  }
  if (s.capacity === 'moved') b.step({ at: 'capacity', title: 'Assembly line is full, order moved by a day', role: 'Production planner', status: 'info', why: 'The planning run counts on endless capacity. The planner sees that the line has 10 hours of work for an 8-hour day, and moves this order to the next day.', doc: D.capacity, simplified: 'With detailed scheduling (PP/DS) the system can look for a free place by itself.', io: io(PP, ['Work centre:       assembly', 'Load on the day:   125%'], 'Moved', { check: ['next day: 60%'], change: ['Start:             one day later'], reply: 'The order was rescheduled.', facts: [NO_POSTING] }) })

  const missing = s.screens === 'late' || s.screens === 'split'
  if (missing) {
    b.step({ at: 'missing', title: 'Only 60 of 100 screens are there', role: 'System', transaction: 'CO02', status: 'blocked', why: 'The availability check at release compares each part with the stock. 40 screens are still at the supplier. The order gets the status “material shortage” and its missing parts go on a list.', doc: D.missingParts, simplified: 'Whether a shortage stops the release is a setting. Here it does.', io: io(PP, [`Order:             ${ORDER}`, 'Release:           yes'], 'Not released', { check: ['board, case, battery: 100 of 100', 'screen: 60 of 100 → MSPT, missing part'], reply: 'Material shortage: the order was not released.', facts: [NO_POSTING] }) })
    facts.blockReasons = ['missing parts']
    facts.openQty = 100
    if (s.screens === 'late') return b.close('blocked', 'The order waits: 40 screens are missing, so it was not released and nothing has been made.', facts)
    b.step({ at: 'missing', title: 'Order reduced to 60, a second one for 40', role: 'Production planner', transaction: 'CO02', status: 'done', why: 'Sixty laptops today help more than a hundred next week. The planner lowers the quantity, and the next planning run proposes the other 40 again.', doc: D.missingParts, makes: ['Planned order', '0000051233', '40 laptops, next week'], io: io(PP, [`Order:             ${ORDER}`, 'Quantity:          60 instead of 100'], 'Changed', { check: ['screen: 60 of 60'], reply: `Production order ${ORDER} was changed.`, facts: [NO_POSTING] }) })
    facts.blockReasons = []
  }
  const qty = s.screens === 'split' ? 60 : 100

  b.step({ at: 'release', title: 'Production order released', role: 'Production planner', transaction: 'CO02', app: 'Manage Production Orders', status: 'done', why: 'Before the release nobody may take parts or report work for the order. Now both are allowed, and the papers can be printed.', doc: D.releaseOrder, io: io(PP, [`Order:             ${ORDER}`, `Quantity:          ${qty}`], 'Released', { check: [`all parts available for ${qty}`], change: ['Status:            CRTD → REL'], reply: `Production order ${ORDER} was released.`, facts: [NO_POSTING] }) })
  facts.released = true

  // Parts and work.
  const each = PARTS + (s.design === 'old' ? 10 : 0)
  const material = each * qty
  const lost = s.issue === 'backflushError' || s.issue === 'backflushFixed' ? 5 * 50 : 0
  const extra = s.work === 'scrap' ? 900 : s.work === 'rework' ? 150 : 0
  const hours = WORK * qty + extra
  const good = qty - (s.work === 'scrap' ? 2 : 0)
  const auto = s.issue !== 'picked'
  const consume = (amount: number): ['Goods issue', ['Material consumption', number, number], ['Raw materials', number, number]] => ['Goods issue', ['Material consumption', amount, 0], ['Raw materials', 0, amount]]

  if (!auto)
    b.step({ at: 'issue', title: `Parts for ${qty} laptops leave the stock`, role: 'Warehouse clerk', transaction: 'MIGO', app: 'Post Goods Movement', status: 'done', why: 'The reservation of the order lists every part. The goods issue takes them off the stock and charges them to the order.', doc: D.issueParts, makes: ['Material document', '4900001101', `Movement 261, parts for ${qty}`], posts: consume(material), io: io(MM, [`Order:             ${ORDER}`, 'Movement type:     261', `Parts:             ${qty} sets at ${each}`], 'Posted', { check: ['the order is released', 'stock is enough'], reply: 'Material document 4900001101 was posted.', facts: [['Charged to', `Order ${ORDER}: ${n(material)}`]] }) })
  b.step({
    at: 'confirm',
    title: s.work === 'scrap' ? `${good} good laptops confirmed, 2 scrapped` : s.work === 'rework' ? `${qty} confirmed, 3 of them after a repair` : `${qty} laptops confirmed`,
    role: 'Shop floor worker',
    transaction: 'CO11N',
    app: 'Confirm Production Operation',
    status: 'done',
    why: s.work === 'scrap' ? 'Two cases broke, and the work took longer than planned. Both are reported with a reason. What is not reported here makes the stock and the costs wrong.' : s.work === 'rework' ? 'Three laptops did not start. They are reported as rework, repaired at an extra operation, and then go back into the normal flow.' : 'People report quantity and time for each operation. The hours are charged to the order at the rate of the work centre.',
    doc: D.confirm,
    makes: ['Confirmation', '0000088120', `${good} good${s.work === 'scrap' ? ', 2 scrap' : ''}`],
    posts: ['Hours', ['Hours charged to the order', hours, 0], ['Hours of the work centre', 0, hours]],
    io: io(PP, [`Order, operation:  ${ORDER}, 0020`, `Good quantity:     ${good}`, `Scrap, rework:     ${s.work === 'scrap' ? '2, 0' : s.work === 'rework' ? '0, 3' : '0, 0'}`], 'Confirmed', { check: ['the operation is released'], reply: 'Confirmation 0000088120 was saved.', facts: [['Charged to', `Order ${ORDER}: ${n(hours)}, planned ${n(WORK * qty)}`]] }),
  })
  if (auto) {
    b.step({ at: 'issue', title: lost ? 'Parts posted by themselves, 5 batteries fail' : 'Parts are taken off the stock by themselves', role: 'System', status: lost ? 'info' : 'done', why: `The parts already lie at the line, so nobody posts them one by one. The confirmation multiplies the reported quantity by the bill of materials and posts the goods issue. This is called backflushing.${lost ? ' For 5 batteries the system shows no stock, so their posting fails.' : ''}`, doc: D.issueParts, makes: ['Material document', '4900001101', `Movement 261, parts for ${qty}`], posts: consume(material - lost), io: io(MM, ['Started by:        confirmation 0000088120', 'Movement type:     261', `Parts:             ${qty} sets at ${each}`], lost ? 'Posted in part' : 'Posted', { check: [lost ? `battery: ${qty - 5} of ${qty} in stock` : 'stock is enough'], reply: 'Material document 4900001101 was posted.' }) })
    if (lost) {
      const fixed = s.issue === 'backflushFixed'
      b.step({ at: 'cogi', title: fixed ? 'Stock corrected, failed posting repeated' : '5 batteries wait in the error list', role: fixed ? 'Warehouse clerk' : 'System', transaction: 'COGI', status: fixed ? 'done' : 'blocked', why: fixed ? 'A delivery of batteries had not been posted yet. Once it is, the stock is right and the failed posting goes through.' : `The laptops have batteries, but the books say otherwise: the stock is too high, and the order looks ${lost} cheaper than it was. Nobody looks at the list.`, doc: D.issueParts, ...(fixed && { makes: ['Material document', '4900001104', 'Movement 261, 5 batteries'] as [string, string, string], posts: consume(lost) }), io: io(MM, [`Order:             ${ORDER}`, 'Material:          battery, 5 pieces'], fixed ? 'Posted' : 'Error', { check: [fixed ? 'stock: 5 of 5' : 'stock: 0 of 5'], reply: fixed ? 'Material document 4900001104 was posted.' : '1 goods movement with errors.', ...(!fixed && { facts: [NO_POSTING] }) }) })
      if (!fixed) facts.blockReasons = ['failed goods movement']
    }
  }
  const spent = material - (s.issue === 'backflushError' ? lost : 0) + hours

  // The month ends in between.
  if (s.monthEnd === 'between')
    b.step({ at: 'wip', title: `Month ends: ${n(spent)} is work in process`, role: 'Cost accountant', transaction: 'KKAX, KO88', status: 'done', why: 'The parts are used and no laptop is in stock yet. Without this step the month would show a cost and nothing for it. The calculation takes the costs on the order as an asset, and settlement posts it.', doc: D.wip, simplified: 'With event-based posting, SAP does this with each goods issue and confirmation, and not at month-end.', makes: ['Journal entry', '0100000430', `Work in process, ${n(spent)}`], posts: ['Work in process', ['Work in process', spent, 0], ['Change in work in process', 0, spent]], io: io(CO, [`Order:             ${ORDER}`, 'Period:            this month'], 'Posted', { check: ['status REL: not delivered yet'], reply: 'Work in process was calculated and settled.' }) })

  // Into stock.
  const value = good * STANDARD
  const inspected = s.quality !== 'none'
  b.step({ at: 'receipt', title: `${good} laptops received ${inspected ? 'into quality inspection' : 'into stock'}`, role: 'Warehouse clerk', transaction: 'MIGO', app: 'Post Goods Movement', status: 'done', why: `Each laptop goes into stock at its standard cost of ${STANDARD}, whatever it really cost. The order gets a credit for the same amount.${inspected ? ' The laptops have a value now, but they cannot be sold before the inspection.' : ''}`, doc: D.receiveGoods, makes: ['Material document', '5000000871', `Movement 101, ${good} laptops`], posts: ['Goods receipt', ['Finished goods', value, 0], ['Factory output', 0, value]], io: io(MM, [`Order:             ${ORDER}`, 'Movement type:     101', `Quantity:          ${good}`, `Stock type:        ${inspected ? 'quality inspection' : 'unrestricted'}`], 'Posted', { check: [`${good} of ${qty} ordered`], ...(good === qty && { change: ['Status:            DLV, delivered'] }), reply: 'Material document 5000000871 was posted.', facts: [['Credit on the order', `${good} × ${STANDARD} = ${n(value)}`]] }) })
  facts.deliveredQty = good
  if (inspected) {
    const failed = s.quality === 'failed'
    b.step({ at: 'inspect', title: failed ? `Inspection: ${good - 5} accepted, 5 rejected` : 'Inspection passed', role: 'Quality inspector', transaction: 'QA11', status: failed ? 'info' : 'done', why: failed ? 'Five laptops get too hot. The usage decision frees the others for sale and scraps these. They were already in stock at full value, so the loss is posted now, and not as a variance of the order.' : 'The results are within the limits. The usage decision moves the laptops to free stock.', doc: D.receiveGoods, makes: ['Usage decision', '010000002290', failed ? `${good - 5} accepted, 5 scrapped` : `${good} accepted`], ...(failed && { posts: ['Scrap from inspection', ['Scrap loss', 5 * STANDARD, 0], ['Finished goods', 0, 5 * STANDARD]] as ['Scrap from inspection', ['Scrap loss', number, number], ['Finished goods', number, number]] }), io: io('Quality management (QM)', ['Inspection lot:    010000002290', `To free stock:     ${failed ? good - 5 : good}`, `To scrap:          ${failed ? 5 : 0}`], failed ? 'Partly accepted' : 'Accepted', { check: ['temperature under load, 10 samples'], reply: 'The usage decision was made.', ...(!failed && { facts: [NO_POSTING] }) }) })
    if (failed) facts.deliveredQty = good - 5
  }
  facts.openQty = 100 - facts.deliveredQty

  // Completing and settling the order.
  const variance = spent - value
  const forgotten = s.finish === 'forgotten'
  const short = good < qty
  const rest = forgotten && short ? variance : 0
  if (s.monthEnd === 'between' && spent !== rest)
    b.step({ at: 'wip', title: rest ? 'Work in process reduced to the rest' : 'Work in process cancelled', role: 'Cost accountant', transaction: 'KKAX, KO88', status: 'done', why: rest ? 'Most of the value is in stock now. For the system the order is still not finished, so what is left on it still counts as work in process.' : 'The laptops are in stock and carry the value now. The entry of last month is taken back.', doc: D.wip, makes: ['Journal entry', '0100000502', `Work in process, −${n(spent - rest)}`], posts: ['Work in process taken back', ['Change in work in process', spent - rest, 0], ['Work in process', 0, spent - rest]], io: io(CO, [`Order:             ${ORDER}`, 'Period:            next month'], 'Posted', { check: [rest ? 'status REL: 2 laptops still expected' : 'status DLV or TECO'], reply: 'Work in process was calculated and settled.' }) })
  if (forgotten) {
    b.step({ at: 'complete', title: 'Nobody completes and settles the order', role: 'Production planner', status: 'blocked', why: short ? `Two laptops will never come, but the system does not know that. Planning counts on them, their parts stay reserved, and ${n(variance)} stays on the order.` : `Everything was delivered, but no settlement ran. ${variance ? `${n(Math.abs(variance))} stays on the order, and nobody asks why.` : 'There is no balance this time, but the order stays in every list of open orders.'}`, doc: D.lifecycle, io: io(PP, [`Order:             ${ORDER}`, `Delivered:         ${good} of ${qty}`], 'Open', { facts: [NO_POSTING, ['Balance of the order', n(variance)]] }) })
    return b.close('open', `${good} laptops were made, but the order was never completed and settled${variance ? `, and ${n(Math.abs(variance))} is left on it` : ''}.`, facts)
  }
  b.step({ at: 'complete', title: 'Order completed technically', role: 'Production planner', transaction: 'CO02', status: 'done', why: `For the shop floor the order is over. ${short ? 'The two missing laptops are not expected any more, and planning can propose new ones.' : 'Reservations that are still open are deleted, and planning does not count on the order any more.'} Costs can still arrive.`, doc: D.lifecycle, io: io(PP, [`Order:             ${ORDER}`, 'Function:          complete technically'], 'Completed', { check: [`delivered: ${good} of ${qty}`], change: ['Status:            TECO', 'Open reservations: deleted'], reply: `Production order ${ORDER} was technically completed.`, facts: [NO_POSTING] }) })

  const reasons = [
    s.design === 'old' && `the old board, ${n(10 * qty)}`,
    s.work === 'scrap' && `2 scrapped laptops, ${n(2 * STANDARD)}, and more hours, 900`,
    s.work === 'rework' && 'the hours of the repair, 150',
    s.issue === 'backflushError' && 'batteries that were never posted, −250',
  ].filter(Boolean)
  b.step({
    at: 'settle',
    title: variance ? `Variance of ${n(variance)} settled` : 'Order settled, nothing is left',
    role: 'Cost accountant',
    transaction: 'KO88',
    status: s.issue === 'backflushError' ? 'info' : 'done',
    why: variance ? `The order cost ${n(spent)} and got a credit of ${n(value)}. The difference has a reason: ${reasons.join('; ')}. Settlement moves it to a variance account, so that the order is empty.` : `The order cost ${n(spent)} and got a credit of the same amount. It is empty without a posting.`,
    doc: D.settleOrder,
    ...(variance && { makes: ['Settlement', '0100000440', `Variance, ${n(variance)}`] as [string, string, string], posts: ['Settlement', ['Production variance', Math.max(variance, 0), Math.max(-variance, 0)], ['Factory output', Math.max(-variance, 0), Math.max(variance, 0)]] as ['Settlement', ['Production variance', number, number], ['Factory output', number, number]] }),
    io: io(CO, [`Order:             ${ORDER}`, 'Processing type:   automatic'], variance ? 'Settled' : 'Balance zero', { check: [`parts and hours ${n(spent)} − receipt ${n(value)} = ${n(variance)}`], reply: 'Settlement was carried out.', ...(!variance && { facts: [NO_POSTING] }) }),
  })
  if (own) b.step({ at: 'deliver', title: 'Customer’s order can be delivered', role: 'Shipping specialist', status: 'info', why: 'The laptops lie in a stock that belongs to one sales order. Nobody can sell them to somebody else, and the delivery begins.', doc: D.lifecycle, io: io('Shipping (LE)', ['Sales order:       0000001204', `Ready:             ${facts.deliveredQty} of 100`], 'Ready', { facts: [NO_POSTING, ['Next', 'Outbound delivery, as in order to cash']] }) })

  if (s.issue === 'backflushError') return b.close('open', `${good} laptops are finished, but 5 batteries were never taken off the stock, so stock and costs are wrong by ${lost}.`, facts)
  if (s.screens === 'split') return b.close('open', `${facts.deliveredQty} laptops are in stock. The other 40 wait for screens in a planned order.`, facts)
  return b.close('complete', `Plan to produce complete: ${facts.deliveredQty} laptops ${own ? 'are ready for the customer' : 'are in stock'}${variance ? `, with a variance of ${n(variance)}` : ', at exactly the planned cost'}.`, facts)
}

const v = (s: Values) => s as unknown as MakeSettings
const runs = (s: Values) => v(s).screens !== 'late'

export const MAKE_DEF: ProcessDef = {
  id: 'plan',
  name: 'Plan to produce',
  summary: 'From the planning run to finished goods and the cost of the order.',
  usual: DEFAULT_MAKE,
  fields: [
    { key: 'demand', group: 'Planning', label: 'Who needs the laptops', options: [['stock', 'The forecast'], ['order', 'One customer’s order']] },
    { key: 'screens', group: 'Planning', label: 'Screens', options: [['stock', 'In stock'], ['bought', 'Bought in time'], ['late', '40 are missing'], ['split', '40 are missing, 60 made now']] },
    { key: 'design', group: 'Planning', label: 'Bill of materials', options: [['same', 'Unchanged'], ['old', 'Changed after the order'], ['reread', 'Changed, then read again']] },
    { key: 'capacity', group: 'Planning', label: 'Assembly line', options: [['free', 'Free'], ['moved', 'Full, order moved']] },
    { key: 'issue', group: 'Shop floor', label: 'Goods issue of the parts', options: [['picked', 'Picked for the order'], ['backflush', 'With the confirmation'], ['backflushError', 'With the confirmation, 5 fail'], ['backflushFixed', '5 fail, then corrected']], when: runs },
    { key: 'work', group: 'Shop floor', label: 'Work', options: [['planned', 'As planned'], ['scrap', '2 scrapped, more hours'], ['rework', '3 repaired']], when: runs },
    { key: 'quality', group: 'Shop floor', label: 'Inspection before stock', options: [['none', 'None'], ['passed', 'Passed'], ['failed', '5 rejected']], when: runs },
    { key: 'monthEnd', group: 'Costs', label: 'Month-end during production', options: [['no', 'No'], ['between', 'Yes']], when: runs },
    { key: 'finish', group: 'Costs', label: 'End of the order', options: [['settled', 'Completed and settled'], ['forgotten', 'Forgotten']], when: runs },
  ],
  map: {
    lanes: ['Planning', 'Purchasing', 'Shop floor', 'Warehouse', 'Quality', 'Cost accounting'],
    nodes: [
      { id: 'plan', label: 'Planning run', icon: CalendarClock, lane: 0, col: 0, main: true },
      { id: 'buy', label: 'Buy screens', icon: ShoppingBag, lane: 1, col: 1 },
      { id: 'order', label: 'Production order', icon: ClipboardList, lane: 0, col: 1, main: true },
      { id: 'change', label: 'Changed parts list', icon: FilePen, lane: 0, col: 2 },
      { id: 'capacity', label: 'Full line', icon: Hourglass, lane: 0, col: 3 },
      { id: 'missing', label: 'Missing parts', icon: PackageX, lane: 0, col: 4 },
      { id: 'release', label: 'Release', icon: Play, lane: 0, col: 5, main: true },
      { id: 'issue', label: 'Goods issue', icon: PackageMinus, lane: 3, col: 6, main: true },
      { id: 'confirm', label: 'Confirmation', icon: Factory, lane: 2, col: 6, main: true },
      { id: 'cogi', label: 'Failed postings', icon: AlertTriangle, lane: 3, col: 7 },
      { id: 'wip', label: 'Work in process', icon: Wrench, lane: 5, col: 7 },
      { id: 'receipt', label: 'Goods receipt', icon: PackagePlus, lane: 3, col: 8, main: true },
      { id: 'inspect', label: 'Inspection', icon: ScanSearch, lane: 4, col: 8 },
      { id: 'complete', label: 'Complete the order', icon: CircleCheckBig, lane: 0, col: 9, main: true },
      { id: 'settle', label: 'Settlement', icon: Scale, lane: 5, col: 9, main: true },
      { id: 'deliver', label: 'Ready to ship', icon: Truck, lane: 3, col: 10 },
    ],
  },
  cases: [
    { id: 'toOrder', group: 'Planning', title: 'Made for one customer', what: 'The laptops are kept for one sales order.', set: { demand: 'order' } },
    { id: 'bought', group: 'Planning', title: 'Part bought in time', what: 'The planning run proposes the purchase too.', set: { screens: 'bought' } },
    { id: 'missing', group: 'Planning', title: 'Screens are missing', what: 'The order is not released.', set: { screens: 'late' } },
    { id: 'split', group: 'Planning', title: 'Smaller order now, the rest later', what: '60 are made, and 40 wait in a planned order.', set: { screens: 'split' } },
    { id: 'oldBoard', group: 'Planning', title: 'Parts list changed after the order', what: 'The order is built from its old copy.', set: { design: 'old' } },
    { id: 'reread', group: 'Planning', title: 'Parts list read again', what: 'Possible while nothing was issued or confirmed.', set: { design: 'reread' } },
    { id: 'capacity', group: 'Planning', title: 'Assembly line is full', what: 'The planner moves the order by a day.', set: { capacity: 'moved' } },
    { id: 'backflush', group: 'Shop floor', title: 'Backflushing', what: 'The confirmation posts the parts by itself.', set: { issue: 'backflush' } },
    { id: 'cogi', group: 'Shop floor', title: 'Automatic posting fails', what: 'Stock and costs stay wrong until somebody corrects it.', set: { issue: 'backflushError' } },
    { id: 'cogiFixed', group: 'Shop floor', title: 'Failed posting repeated', what: 'The stock is corrected first, then the posting goes through.', set: { issue: 'backflushFixed' } },
    { id: 'scrap', group: 'Shop floor', title: 'Scrap and more hours', what: '98 laptops reach the stock, and 1,940 is left as a variance.', set: { work: 'scrap' } },
    { id: 'rework', group: 'Shop floor', title: 'Three laptops repaired', what: 'All 100 reach the stock, and the repair is a small variance.', set: { work: 'rework' } },
    { id: 'inspected', group: 'Shop floor', title: 'Inspection before stock', what: 'The laptops have a value, but cannot be sold yet.', set: { quality: 'passed' } },
    { id: 'rejected', group: 'Shop floor', title: 'Five rejected by quality', what: 'Their value becomes a scrap loss, not a variance of the order.', set: { quality: 'failed' } },
    { id: 'wip', group: 'Costs', title: 'Month ends during production', what: 'The costs wait in the balance sheet as work in process.', set: { monthEnd: 'between' } },
    { id: 'forgotten', group: 'Costs', title: 'Order never settled', what: 'It stays in every list of open orders.', set: { finish: 'forgotten' } },
    { id: 'phantom', group: 'Costs', title: 'Scrapped, and never completed', what: 'Planning counts on two laptops that will never come.', set: { work: 'scrap', finish: 'forgotten' } },
    { id: 'hard', group: 'Costs', title: 'A hard month', what: 'Everything goes wrong once, and the order still ends without a balance.', set: { demand: 'order', screens: 'bought', design: 'old', capacity: 'moved', issue: 'backflushFixed', work: 'scrap', quality: 'failed', monthEnd: 'between' } },
  ],
}
