import { AlertTriangle, Ban, CalendarClock, CircleCheckBig, ClipboardList, Clock, Factory, Lock, PackageMinus, PackagePlus, PackageX, Play, Printer, RotateCcw, ScanSearch, Undo2 } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { LN_DOCS } from './docs'
import { NOTHING, io, openRun } from './model'
import type { ProcessResult } from './model'

/** Plan to produce in Infor LN: planning proposes, the job shop makes, the warehouse brings and takes. */

export type MakeSettings = {
  origin: 'planned' | 'manual'
  papers: 'printed' | 'forgotten' | 'forgottenFixed'
  material: 'issued' | 'short' | 'shortArrived' | 'backflush'
  operation: 'good' | 'rejected' | 'quarantine' | 'blocked' | 'blockedFixed'
  inspection: 'none' | 'passed' | 'waiting'
  hours: 'booked' | 'missing' | 'missingFixed'
  result: 'estimate' | 'cheaper' | 'slower'
  late: 'none' | 'reset'
}

export const DEFAULT_MAKE: MakeSettings = {
  origin: 'planned',
  papers: 'printed',
  material: 'issued',
  operation: 'good',
  inspection: 'none',
  hours: 'booked',
  result: 'estimate',
  late: 'none',
}

const ORDER = 'PRD000812'
/** What one pump should cost: 258 for material and 58 for hours. */
const ESTIMATE = 316

export function runMake(s: MakeSettings): ProcessResult {
  const b = openRun('plan')
  const { facts, stop } = b
  const D = LN_DOCS
  const EP = 'Enterprise Planning'
  const JSC = 'Job Shop Control'
  const WH = 'Warehousing'

  if (s.origin === 'planned') {
    b.step({ at: 'plan', title: 'Planning run proposes 10 pumps', role: 'LN', session: 'Generate Order Planning (cprrp1210m000)', status: 'done', why: 'Enterprise Planning compares demand with supply for the coming weeks. A customer needs 10 pumps and none are in stock, so it proposes to make 10 pumps and to buy 20 seals.', doc: D.planning, io: io(EP, ['Demand:            10 pumps, week 6', 'Stock and orders:  0'], 'Proposed', { check: ['0 − 10 = −10'], reply: 'Planned production order for 10 pumps.', facts: [NOTHING] }) })
    b.step({ at: 'transfer', title: 'Planned order transferred to the job shop', role: 'Planner', session: 'Transfer Order Planning (cppat1210m000)', status: 'done', why: 'A planned order is only a proposal. The planner checks it and transfers it to the execution level, where it becomes a real production order.', doc: D.transferPlanning, io: io(EP, ['Planned order:     10 pumps', 'Transfer to:       Job Shop Control'], 'Transferred', { check: ['only orders of the actual scenario'], sends: { to: JSC, tag: 'Order', lines: ['Item:      pump', 'Quantity:  10'] }, reply: 'The planned order was transferred.', facts: [NOTHING] }) })
  } else b.step({ at: 'manual', title: 'Order for 10 pumps entered by hand', role: 'Shop floor planner', session: 'Production Order (tisfc0101m100)', status: 'info', why: 'Nobody planned these pumps: a colleague asked for them on the phone. The order works like any other, but planning saw the demand for seals only now.', doc: D.production, io: io(JSC, ['Item:              pump', 'Quantity:          10'], 'Entered', { check: ['the item can be manufactured'], reply: `Production order ${ORDER} was created.`, facts: [NOTHING] }) })

  b.step({ at: 'order', title: 'Production order created', role: 'LN', status: 'done', why: 'LN copies the bill of material and the routing, calculates dates, and estimates the costs. The warehouse sees what will be needed and what will come. Everything can still be changed.', doc: D.newOrder, io: io(JSC, [`Order:             ${ORDER}, 10 pumps`, 'Material:          20 seals, 10 motors, 10 castings', 'Hours:             14'], 'Created', { check: ['bill of material and routing found'], change: ['Order status:      Created', 'Warehousing:       planned issues and receipts'], sends: { to: WH, tag: 'Planned', lines: ['Out:  20 seals, 10 motors, 10 castings', 'In:   10 pumps'] }, facts: [NOTHING, ['Estimate', `${ESTIMATE} for each pump`]] }) })

  const print = () => b.step({ at: 'print', title: 'Order documents printed', role: 'Shop floor planner', session: 'Print Production Order Documents (tisfc0408m000)', status: 'done', why: 'Routing sheets and material sheets go to the shop floor. In this company they are mandatory, so the order cannot be released without them.', doc: D.orderStatus, io: io(JSC, [`Order:             ${ORDER}`, 'Print:             originals'], 'Printed', { change: ['Order status:      Printed'], reply: 'The documents were printed.', facts: [NOTHING] }) })
  if (s.papers !== 'printed') {
    b.step({ at: 'noPapers', title: 'Release refused: documents not printed', role: 'LN', session: 'Release Production Orders (tisfc0204m000)', status: 'blocked', why: 'The parameters say that printing the order documents is mandatory. An order with the status Created cannot be released then.', doc: D.releaseProduction, io: io(JSC, [`Order:             ${ORDER}`], 'Refused', { check: ['Printing Production Order Documents Mandatory: yes', 'order status: Created, not Printed'], reply: 'The order was not released.', facts: [NOTHING] }) })
    if (s.papers === 'forgotten') {
      facts.blockedAt = 'release'
      return stop('blocked', 'The order cannot be released, because its documents have not been printed.')
    }
  }
  print()
  b.step({ at: 'release', title: 'Production order released', role: 'Shop floor planner', session: 'Release Production Orders (tisfc0204m000)', status: 'done', why: 'Work can begin. LN creates warehousing orders: one to bring the material, one to take the finished pumps. The estimate is frozen now, so that reality can be compared with it later.', doc: D.releaseProduction, simplified: 'A parameter decides whether the estimate is frozen when the order is created or when it is released.', io: io(JSC, [`Order:             ${ORDER}`], 'Released', { check: ['order status: Printed'], change: ['Order status:      Released', `Estimate:          ${ESTIMATE} for each pump, frozen`], sends: { to: WH, tag: 'Warehousing orders', lines: ['Issue:    20 seals, 10 motors, 10 castings', 'Receive:  10 pumps'] }, reply: 'The order was released.', facts: [NOTHING] }) })
  facts.approved = true

  // Material.
  const issued = (title: string, why: string, session: string | undefined, role: string, qty = '20 seals, 10 motors, 10 castings') =>
    b.step({ at: 'issue', title, role, session, status: 'done', why, doc: D.materialIssue, finance: { step: 'Issue of material', what: 'Material moves from inventory to work in process.' }, io: io(WH, [`Order:             ${ORDER}`, `Issue:             ${qty}`], 'Issued', { check: ['stock is enough'], change: ['Order status:      Active'], reply: 'The material was issued.' }) })
  if (s.material === 'short' || s.material === 'shortArrived') {
    b.step({ at: 'short', title: 'Only 14 of 20 seals in the warehouse', role: 'Warehouse', status: 'blocked', why: 'The outbound order asks for 20 seals and the warehouse has 14. Production has done its part. Whoever looks for the reason has to look in Warehousing.', doc: D.materialIssue, simplified: 'Release Production Orders can check for shortages first, and then releases only orders with all their material.', io: io(WH, [`Order:             ${ORDER}`, 'Asked for:         20 seals'], 'Short', { check: ['on hand: 14'], reply: '6 seals are missing.', facts: [NOTHING] }) })
    if (s.material === 'short') {
      facts.blockedAt = 'material'
      return stop('blocked', 'The order is released, but 6 seals are missing, so the pumps cannot be assembled.')
    }
    issued('Seals have arrived, material issued', 'The delivery with 6 seals was received this morning. The warehouse picks everything for the order and brings it to the work centre.', 'Initiate Inventory Issue (tisfc0207m000)', 'Warehouse')
  } else if (s.material === 'issued') issued('Material issued to the order', 'The warehouse picks the parts by its outbound procedure and brings them to the work centre. Lot numbers are recorded with the issue.', 'Initiate Inventory Issue (tisfc0207m000)', 'Warehouse')

  // Operations.
  const OPS = 'Report Operations Completed (tisfc0130m000)'
  if (s.operation === 'blocked' || s.operation === 'blockedFixed') {
    b.step({ at: 'blocked', title: 'Testing is blocked', role: 'LN', session: OPS, status: 'blocked', why: 'The test bench has failed, and somebody blocked the operation with a reason. While it is blocked, neither the operation nor the whole order can be reported as completed.', doc: D.reportOperations, io: io(JSC, [`Order, operation:  ${ORDER}, testing`, 'Completed:         10'], 'Refused', { check: ['blocking reason: the equipment has failed'], reply: 'The operation is blocked.', facts: [NOTHING] }) })
    if (s.operation === 'blocked') {
      facts.blockedAt = 'operation'
      return stop('blocked', 'The pumps are assembled, but testing is blocked, so nothing can be reported as completed.')
    }
    b.step({ at: 'blocked', title: 'Test bench repaired, block removed', role: 'Shop floor planner', status: 'done', why: 'The person who solves the reason also takes the block away. The time it lasted can be seen later.', doc: D.reportOperations, io: io(JSC, [`Order, operation:  ${ORDER}, testing`, 'Blocking reason:   (empty)'], 'Free', { reply: 'The operation is not blocked any more.', facts: [NOTHING] }) })
  }
  const bad = s.operation === 'rejected' || s.operation === 'quarantine'
  const good = bad ? 9 : 10
  b.step({ at: 'operations', title: bad ? '9 pumps good, 1 rejected at testing' : 'All 10 pumps assembled and tested', role: 'Shop floor worker', session: OPS, status: 'done', why: `${bad ? 'One pump leaks. The worker reports it as rejected and gives a reason, so that it can be counted later. ' : 'Quantities are reported for each operation, so everybody sees how far the order is. '}When an operation is completed, all operations before it must be completed too.`, doc: D.reportOperations, io: io(JSC, [`Order, operation:  ${ORDER}, testing`, `Completed:         ${good}`, `Rejected:          ${bad ? '1, reason: leaking' : 0}`], 'Completed', { check: ['operation is not blocked', 'assembly: completed'], reply: 'The operation was completed.', facts: [NOTHING] }) })
  if (s.operation === 'quarantine') b.step({ at: 'quarantine', title: 'Rejected pump goes to quarantine', role: 'Warehouse', status: 'info', why: 'Instead of scrapping it, the shop floor sends it to a quarantine location. There somebody decides: repair it with a rework order, use it as it is, or scrap it.', doc: D.quarantine, finance: { step: 'Receipt into quarantine', what: 'The pump is in inventory again, but kept apart.' }, io: io(WH, [`From order:        ${ORDER}`, 'Quantity:          1 pump'], 'In quarantine', { check: ['a quarantine warehouse is set up'], reply: 'The pump was received in quarantine.' }) })
  if (s.material === 'backflush') issued('Material backflushed', 'The material already lies in the shop floor warehouse. LN multiplies the reported quantity by the bill of material and issues it by itself, also for rejected pumps.', undefined, 'LN')

  // Hours.
  if (s.hours !== 'missing' && s.hours !== 'missingFixed') b.step({ at: 'hours', title: '14 hours booked on the order', role: 'Shop floor worker', session: 'Hours and Expenses by Employee Overview (bptmm1100m000)', status: 'done', why: 'Hours are booked on an order and an operation, at the rate of the work. They are part of what the pump costs.', doc: D.financeOfProduction, finance: { step: 'Hours on the order', what: 'The value of the hours is added to work in process.' }, io: io('People', [`Order, operation:  ${ORDER}, assembly and testing`, 'Hours:             14'], 'Booked', { check: ['the order is released'], reply: 'The hours were processed.' }) })

  // Finished goods.
  if (s.inspection !== 'none') {
    const passed = s.inspection === 'passed'
    b.step({ at: 'inspect', title: passed ? 'Inspection order processed' : 'Inspection order is still open', role: passed ? 'Quality inspector' : 'LN', status: passed ? 'done' : 'blocked', why: passed ? 'Quality created an inspection order when the production order was released. The results are in, and the pumps are approved.' : 'Quality has to approve the pumps first. Until its inspection order is processed, the order cannot be reported as completed.', doc: D.reportOrders, io: io('Quality', [`Origin:            ${ORDER}`, 'Test:              pressure, 12 bar'], passed ? 'Approved' : 'Open', { check: [passed ? `${good} of ${good} tight` : 'results: none yet'], reply: passed ? 'The inspection order was processed.' : 'Process the inspection order first.', facts: [NOTHING] }) })
    if (!passed) {
      facts.blockedAt = 'inspection'
      return stop('blocked', 'The pumps are made, but quality has not approved them, so the order cannot be reported as completed.')
    }
  }
  b.step({ at: 'complete', title: `Order reported complete, ${good} pumps to inventory`, role: 'Shop floor planner', session: 'Report Orders Completed (tisfc0520m000)', status: 'done', why: 'Production says that it is finished. The status is Production Completed, until the warehouse has received the pumps.', doc: D.reportOrders, io: io(JSC, [`Order:             ${ORDER}`, `To inventory:      ${good}`], 'Production completed', { check: ['all operations: completed'], change: ['Order status:      Production Completed'], sends: { to: WH, tag: 'Receipt', lines: [`${good} pumps to receive`] }, reply: 'The order was reported complete.', facts: [NOTHING] }) })
  b.step({ at: 'receive', title: `${good} pumps received in the warehouse`, role: 'Warehouse', status: 'done', why: 'The inbound procedure puts the pumps on their shelf. Only now is the order Completed, and only now can Sales deliver them.', doc: D.productionWarehouse, finance: { step: 'Receipt of finished products', what: 'Finished pumps move from work in process to inventory.' }, io: io(WH, [`From order:        ${ORDER}`, `Quantity:          ${good} pumps`], 'Received', { check: ['quantity agrees with production'], change: ['Order status:      Completed'], reply: 'The pumps are in inventory.' }) })
  facts.shipped = true

  // Closing.
  const CLOSE = 'Close Production Orders (ticst0201m000)'
  if (s.hours === 'missing' || s.hours === 'missingFixed') {
    b.step({ at: 'noHours', title: 'No hours on the order yet', role: 'Cost accountant', status: 'blocked', why: 'The time sheets of the week have not been entered. An order may only be closed when all material and all hours are on it. Otherwise the pumps look cheaper than they were.', doc: D.closeProduction, io: io('Costing', [`Order:             ${ORDER}`, 'Hours:             0, estimated 14'], 'Not ready', { check: ['material: all issued', 'hours: missing'], reply: 'The order stays Completed.', facts: [NOTHING] }) })
    if (s.hours === 'missing') {
      facts.blockedAt = 'close'
      return stop('open', `${good} pumps are in the warehouse, but the order cannot be closed: its hours are missing.`)
    }
    b.step({ at: 'hours', title: 'Hours entered afterwards', role: 'Shop floor worker', session: 'Hours and Expenses by Employee Overview (bptmm1100m000)', status: 'done', why: 'A completed order still takes hours and material. After it is closed, that is over.', doc: D.financeOfProduction, finance: { step: 'Hours on the order', what: 'The value of the hours is added to the costs of the order.' }, io: io('People', [`Order:             ${ORDER}`, 'Hours:             14'], 'Booked', { check: ['order status: Completed, not Closed'], reply: 'The hours were processed.' }) })
  }
  const each = s.result === 'cheaper' ? -9 : s.result === 'slower' ? 13 : 0
  const actual = ESTIMATE + each
  b.step({
    at: 'close',
    title: each ? `Order closed, each pump cost ${actual} and not ${ESTIMATE}` : 'Order closed as estimated',
    role: 'Cost accountant',
    session: CLOSE,
    status: 'done',
    why: `LN puts the actual costs beside the estimate and posts the result to Financials. ${s.result === 'cheaper' ? 'The castings were bought for less than estimated: a price variance.' : s.result === 'slower' ? 'Testing took longer than estimated: an efficiency variance.' : 'Prices and hours were as estimated, so there is no variance.'}`,
    doc: D.closeProduction,
    simplified: bad ? 'What the rejected pump cost is left out of this comparison.' : undefined,
    finance: { step: 'Result of the production order', what: each ? `The difference of ${Math.abs(each)} for each pump, as a ${each < 0 ? 'price' : 'efficiency'} variance.` : 'No difference to post.' },
    io: io('Costing', [`Order:             ${ORDER}`, 'Closing date:      today'], 'Closed', { check: ['order status: Completed', 'all material issued, all hours booked', `actual ${actual} − estimate ${ESTIMATE} = ${each}`], change: ['Order status:      Closed'], reply: 'The order was closed.' }),
  })
  facts.history = true
  if (s.late === 'reset') {
    b.step({ at: 'reset', title: 'Two forgotten seals: order opened again', role: 'Cost accountant', session: 'Reset Production Order Status (ticst0203m000)', status: 'info', why: 'Two extra seals were taken and never booked. A closed order accepts no material, so its status is set back to Completed, the seals are issued, and the order is closed once more.', doc: D.closeProduction, finance: { step: 'Late issue of material', what: 'Two seals, and the result of the order once more.' }, io: io('Costing', [`Order:             ${ORDER}`, 'Reset:             Closed to Completed'], 'Closed again', { check: ['order status: Closed'], change: ['Issue:             2 seals', 'Order status:      Completed, then Closed'], reply: 'The order was closed again.' }) })
  }
  return stop('complete', `Plan to produce complete: ${good} pumps are in the warehouse, and the order is closed${each ? ` with a difference of ${each > 0 ? '+' : '−'}${Math.abs(each)} for each pump` : ''}.`)
}

const v = (s: Values) => s as unknown as MakeSettings
const released = (s: Values) => v(s).papers !== 'forgotten'
const made = (s: Values) => released(s) && v(s).material !== 'short'
const tested = (s: Values) => made(s) && v(s).operation !== 'blocked'
const received = (s: Values) => tested(s) && v(s).inspection !== 'waiting'
const closed = (s: Values) => received(s) && v(s).hours !== 'missing'

export const MAKE_DEF: ProcessDef = {
  id: 'plan',
  name: 'Plan to produce',
  summary: 'From the planning run to pumps in the warehouse and a closed order.',
  usual: { ...DEFAULT_MAKE },
  fields: [
    { key: 'origin', group: 'Order', label: 'Where the order comes from', options: [['planned', 'Enterprise Planning'], ['manual', 'Entered by hand']] },
    { key: 'papers', group: 'Order', label: 'Order documents', options: [['printed', 'Printed'], ['forgotten', 'Not printed'], ['forgottenFixed', 'Not printed, then printed']] },
    { key: 'material', group: 'Shop floor', label: 'Material', options: [['issued', 'Issued by the warehouse'], ['backflush', 'Backflushed'], ['short', '6 seals are missing'], ['shortArrived', 'Missing, then delivered']], when: released },
    { key: 'operation', group: 'Shop floor', label: 'Testing', options: [['good', 'All good'], ['rejected', '1 rejected'], ['quarantine', '1 sent to quarantine'], ['blocked', 'Blocked'], ['blockedFixed', 'Blocked, then free']], when: made },
    { key: 'inspection', group: 'Shop floor', label: 'Inspection by Quality', options: [['none', 'None'], ['passed', 'Approved'], ['waiting', 'Still open']], when: tested },
    { key: 'hours', group: 'Closing the order', label: 'Hours', options: [['booked', 'Booked during the work'], ['missing', 'Missing'], ['missingFixed', 'Missing, then entered']], when: received },
    { key: 'result', group: 'Closing the order', label: 'Actual costs', options: [['estimate', 'As estimated'], ['cheaper', 'Castings were cheaper'], ['slower', 'Testing took longer']], when: closed },
    { key: 'late', group: 'Closing the order', label: 'After closing', options: [['none', 'Nothing'], ['reset', '2 seals were forgotten']], when: closed },
  ],
  map: {
    lanes: ['Planning', 'Job shop', 'Warehouse', 'Quality', 'Costing'],
    nodes: [
      { id: 'plan', label: 'Planning run', icon: CalendarClock, lane: 0, col: 0, main: true },
      { id: 'transfer', label: 'Transfer', icon: Play, lane: 0, col: 1, main: true },
      { id: 'manual', label: 'Entered by hand', icon: ClipboardList, lane: 1, col: 0 },
      { id: 'order', label: 'Production order', icon: ClipboardList, lane: 1, col: 1, main: true },
      { id: 'noPapers', label: 'Not printed', icon: Ban, lane: 1, col: 2 },
      { id: 'print', label: 'Print documents', icon: Printer, lane: 1, col: 2, main: true },
      { id: 'release', label: 'Release', icon: Play, lane: 1, col: 3, main: true },
      { id: 'short', label: 'Missing seals', icon: PackageX, lane: 2, col: 3 },
      { id: 'issue', label: 'Issue material', icon: PackageMinus, lane: 2, col: 4, main: true },
      { id: 'blocked', label: 'Blocked operation', icon: AlertTriangle, lane: 1, col: 4 },
      { id: 'operations', label: 'Report operations', icon: Factory, lane: 1, col: 5, main: true },
      { id: 'quarantine', label: 'Quarantine', icon: Undo2, lane: 2, col: 5 },
      { id: 'hours', label: 'Book hours', icon: Clock, lane: 1, col: 6, main: true },
      { id: 'inspect', label: 'Inspection', icon: ScanSearch, lane: 3, col: 6 },
      { id: 'complete', label: 'Report complete', icon: CircleCheckBig, lane: 1, col: 7, main: true },
      { id: 'receive', label: 'Receive pumps', icon: PackagePlus, lane: 2, col: 8, main: true },
      { id: 'noHours', label: 'Hours missing', icon: Clock, lane: 4, col: 8 },
      { id: 'close', label: 'Close the order', icon: Lock, lane: 4, col: 9, main: true },
      { id: 'reset', label: 'Open again', icon: RotateCcw, lane: 4, col: 10 },
    ],
  },
  cases: [
    { id: 'manual', group: 'Order', title: 'Order entered by hand', what: 'It works, but planning did not see it coming.', set: { origin: 'manual' } },
    { id: 'papers', group: 'Order', title: 'Documents not printed', what: 'LN refuses the release, because printing is mandatory here.', set: { papers: 'forgotten' } },
    { id: 'papersFixed', group: 'Order', title: 'Documents printed late', what: 'The order is released at the second try.', set: { papers: 'forgottenFixed' } },
    { id: 'short', group: 'Shop floor', title: 'Seals are missing', what: 'The order is released, and assembly cannot begin.', set: { material: 'short' } },
    { id: 'arrived', group: 'Shop floor', title: 'Missing seals delivered', what: 'The warehouse issues everything after the delivery.', set: { material: 'shortArrived' } },
    { id: 'backflush', group: 'Shop floor', title: 'Backflushing', what: 'LN issues the material when quantities are reported.', set: { material: 'backflush' } },
    { id: 'rejected', group: 'Shop floor', title: 'One pump rejected', what: 'Nine reach the warehouse, and the reason is recorded.', set: { operation: 'rejected' } },
    { id: 'quarantine', group: 'Shop floor', title: 'Rejected pump kept apart', what: 'It waits in quarantine until somebody decides.', set: { operation: 'quarantine' } },
    { id: 'blocked', group: 'Shop floor', title: 'Operation is blocked', what: 'Neither the operation nor the order can be completed.', set: { operation: 'blocked' } },
    { id: 'unblocked', group: 'Shop floor', title: 'Block removed', what: 'Testing goes on after the repair of the test bench.', set: { operation: 'blockedFixed' } },
    { id: 'approved', group: 'Shop floor', title: 'Approved by Quality', what: 'The inspection order is processed first.', set: { inspection: 'passed' } },
    { id: 'waiting', group: 'Shop floor', title: 'Inspection still open', what: 'The order cannot be reported as completed.', set: { inspection: 'waiting' } },
    { id: 'hours', group: 'Closing the order', title: 'Hours are missing', what: 'The pumps are there, and the order stays open.', set: { hours: 'missing' } },
    { id: 'hoursFixed', group: 'Closing the order', title: 'Hours entered late', what: 'A completed order still takes them.', set: { hours: 'missingFixed' } },
    { id: 'cheaper', group: 'Closing the order', title: 'Cheaper parts', what: 'A price variance of 9 for each pump.', set: { result: 'cheaper' } },
    { id: 'slower', group: 'Closing the order', title: 'More hours than estimated', what: 'An efficiency variance of 13 for each pump.', set: { result: 'slower' } },
    { id: 'reset', group: 'Closing the order', title: 'Material after closing', what: 'The status is set back, and the order is closed twice.', set: { late: 'reset' } },
    { id: 'hard', group: 'Closing the order', title: 'A hard order', what: 'Papers, seals, test bench and hours all cause trouble, and the order is still closed.', set: { papers: 'forgottenFixed', material: 'shortArrived', operation: 'blockedFixed', inspection: 'passed', hours: 'missingFixed', result: 'slower', late: 'reset' } },
  ],
}
