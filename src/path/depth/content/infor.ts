import type { Basics, Depth, Link } from '../types'
import { basics, entry, link } from './sap'

/*
 * Infor LN, by hand. Session codes and table names are written only where
 * docs.infor.com shows them; each page is linked with its lesson.
 */

const D = 'https://docs.infor.com'
const LN = `${D}/ln`
const help = (release: string, path: string) => `${LN}/${release}/en-us/lnolh/${path}`

const DOCS: Record<string, Link> = {
  sales: link('Infor LN: sales order procedure', help('10.8', 'salessoug/tdom000055.html')),
  holds: link('Infor LN: blocking sales orders', help('10.8', 'salessoug/tdomsls09410.html')),
  purchase: link('Infor LN: purchase order procedure', help('10.8', 'procpoug/tdom000040.html')),
  match: link('Infor LN: invoice matching', help('10.6', 'help/tf/onlinemanual/000106.html')),
  integration: link('Infor LN: financial integration', help('10.7', 'help/tf/integrations/400012.html')),
  invoicing: link('Infor LN: invoicing', help('10.5', 'help/ci/onlinemanual/000031.html')),
  periods: link('Infor LN: closing periods', help('10.8', 'tfgldug/tfom000014c.html')),
  year: link('Infor LN: year end', help('10.8', 'tfgldug/tfom000481.html')),
  payments: link('Infor LN: supplier payments', help('10.8', 'tfcmgug/tfom000573.html')),
  inbound: link('Infor LN: inbound warehousing', help('10.6', 'help/wh/onlinemanual/000443.html')),
  outbound: link('Infor LN: outbound warehousing', help('10.5', 'help/wh/onlinemanual/000453.html')),
}

const MODULES: Record<string, Partial<Depth>> = {
  sales: entry({
    inside: [
      ['Order entry', 'A sales order is entered in tdsls4100m000 with a header in table tdsls400 and lines in tdsls401. The order type decides which activities follow.', [['Header', 'tdsls400'], ['Lines', 'tdsls401']]],
      ['Approval', 'Approval is a mandatory activity (tdsls4211m000). Holds such as credit can stop the order here or later.'],
      ['Release to warehousing', 'Lines for stocked items go to Warehousing (tdsls4246m000), which creates the warehousing order. Direct delivery lines never go there.'],
      ['Release to invoicing', 'Delivered quantities become invoice lines and are released to Invoicing (tdsls4247m000).'],
    ],
    failures: [
      ['An order never reaches the warehouse', 'It is not approved, is blocked, or its order type and line type skip that activity.', 'Read the order’s activity status, then check holds and the order type settings.'],
      ['Shipped goods are not billed', 'The release to Invoicing activity was not run for the delivered line.', 'Run it from the order or in a job and monitor lines delivered but not released.'],
    ],
    tradeoffs: [
      ['Few order types', 'Simple to train and support.', 'Exceptions are handled by hand.'],
      ['Order type per flow', 'Each flow runs its own activities automatically.', 'More settings to keep and test.'],
    ],
    notFor: ['Deciding where each pallet stands. Warehousing does that.'],
    security: ['Limit who may release holds and change prices, using user profiles and session authorisations.'],
    cost: ['The effort is in order types, pricing and master data rather than in entering orders.'],
    traps: [
      ['Every sales line goes to the warehouse.', 'Direct deliveries and non-stock lines follow other paths.'],
      ['Approving an order posts to the ledger.', 'Financial transactions come from warehouse issue and invoicing through integration.'],
    ],
    senior: [
      ['An order is stuck. Where do you look first?', 'The activity list of the order and line, then holds, then the released warehousing order and invoice lines.'],
      ['How do you design order types?', 'One per real difference in flow, such as normal, return and direct delivery, and automate activities that need no decision.'],
    ],
    links: [DOCS.sales, DOCS.holds],
  }),
  procurement: entry({
    inside: [
      ['Order', 'A purchase order is created in tdpur4100m900 by hand, from a requisition, a contract or a planning proposal.'],
      ['Approve and release', 'Approval is mandatory. Releasing (tdpur4246m000) sends the lines on so Warehousing can expect the goods.'],
      ['Receive', 'Receipts update the order’s delivered quantity (tdpur4106m000 shows them).'],
      ['Match or self-bill', 'The supplier invoice is matched to orders or receipts in Financials, or with self-billing LN creates the invoice from the receipt.'],
    ],
    failures: [
      ['Goods arrive and cannot be received', 'The order is not approved or not released to Warehousing.', 'Complete the order activities and agree that dock staff never receive without them.'],
      ['Planning orders the same item twice', 'An old open order line was never received or cancelled.', 'Review open lines past their date and close the dead ones.'],
    ],
    tradeoffs: [
      ['Self-billing', 'No supplier invoices to type and match.', 'Receipts and agreed prices must be exact.'],
      ['Matching supplier invoices', 'Errors are caught before payment.', 'Clerks spend time on differences.'],
    ],
    notFor: ['Choosing suppliers by long sourcing events across many companies; a sourcing tool does that better.'],
    security: ['Separate supplier maintenance, order approval and payment authorisation between people.'],
    cost: ['Unmatched invoices and late approvals cost more effort than order entry.'],
    traps: [
      ['A requisition is the same as a purchase order.', 'A requisition is an internal wish that must be approved and converted.'],
      ['Receiving creates the payable.', 'The receipt records goods and an accrual. The payable comes with the invoice.'],
    ],
    senior: [
      ['How do you cut invoice matching work?', 'Right prices on orders from contracts, receipts on the day, tolerances that match the risk and self-billing with reliable suppliers.'],
      ['What do you check before going live with purchasing?', 'Supplier roles and payment data, order types and approvals, tolerances, integration mapping and a full order to payment test.'],
    ],
    links: [DOCS.purchase, DOCS.match],
  }),
  service: entry({
    inside: [
      ['Call', 'A customer problem is logged as a call (tsclm1100m000) against the installed item.'],
      ['Choose the order', 'Field work becomes a service order (tssoc2100m000). Depot repair becomes a maintenance sales order.'],
      ['Plan and do', 'A technician, material and time are planned; parts come through Warehousing and actuals are reported.'],
      ['Charge', 'Coverage from contract or warranty decides what goes to Invoicing and what stays as cost.'],
    ],
    failures: [
      ['Warranty work is billed to the customer', 'The installed item or its warranty dates are wrong.', 'Keep the installed base current at delivery and replacement, and check coverage before billing.'],
      ['Orders stay open for months', 'Technicians do not report hours and parts.', 'Make reporting part of closing the visit and review aged open orders.'],
    ],
    tradeoffs: [
      ['Detailed installed base', 'Coverage and history are exact.', 'Each replaced part must be recorded.'],
      ['Flat rate service', 'Easy to quote and bill.', 'Hard jobs lose money quietly.'],
    ],
    notFor: ['Running a public help desk with chat and knowledge articles; a CRM service tool does that.'],
    security: ['Technician devices carry customer addresses and equipment data; control access and lost devices.'],
    cost: ['Spare parts stock in vans and depots ties up money; count and return it.'],
    traps: [
      ['A call and a service order are the same.', 'The call records the problem. The order plans and costs the work.'],
      ['Depot repair uses the same order as field service.', 'Returned equipment is handled with maintenance sales orders.'],
    ],
    senior: [
      ['How do you know a contract earns money?', 'Compare contract revenue with actual hours, parts and travel booked to its orders, per customer and product.'],
      ['How do you handle a recall?', 'Find affected serial numbers in the installed base, create planned service orders, track completion and charge the right cost code.'],
    ],
    links: [link('Infor LN: handling service calls', help('10.5.1', 'help/ts/clm/tsclm1100m000.html'))],
  }),
  warehousing: entry({
    inside: [
      ['Warehousing order', 'Sales, purchasing and production send work as warehousing orders (whinh2100m000).'],
      ['Inbound', 'Goods are received (whinh3512m000 or whinh2110m000), inspected if required, given inbound advice and put away.'],
      ['Outbound', 'Outbound advice (whinh4201m000) proposes stock, release (whinh4202m000) starts it, then picking and shipment confirmation.', [['Mandatory', 'Advice and release']]],
      ['Report back', 'Actual quantities go back to the originating order and stock values go to Finance.'],
    ],
    failures: [
      ['Stock exists but advice finds none', 'It is blocked, awaiting inspection or in another location or lot.', 'Check stock by location and blocking, then fix the status instead of forcing a quantity.'],
      ['A receipt is refused', 'It exceeds the ordered quantity tolerance set to block.', 'Confirm with the buyer and change the order, or return the extra.'],
    ],
    tradeoffs: [
      ['Many mandatory activities', 'Tight control and traceability.', 'Slower handling and more clicks.'],
      ['Only the required steps', 'Fast dock.', 'Errors surface later.'],
      ['Lot and serial tracking', 'Recalls can be narrow.', 'Every move must record them.'],
    ],
    notFor: ['Planning truck routes and freight rates. Freight does that.'],
    security: ['Restrict stock adjustments and count approval; they can hide theft.'],
    cost: ['Each extra handling step costs labour on every line, so add only those that pay for themselves.'],
    traps: [
      ['Inbound and outbound always have the same fixed steps.', 'The procedures are configurable; some activities can be skipped or automated.'],
      ['A cycle count difference is fixed by typing the new stock.', 'It is recorded as a count and approved so the adjustment is posted and traceable.'],
    ],
    senior: [
      ['Inventory and ledger disagree. How do you start?', 'Compare stock value with the ledger account for the same date, look for unposted or failed integration transactions, then manual journals on that account.'],
      ['How do you choose what to automate on the dock?', 'Measure lines per hour and error types first; automate the activities that never need a human decision.'],
    ],
    links: [DOCS.inbound, DOCS.outbound],
  }),
  planning: entry({
    inside: [
      ['Gather demand and supply', 'Planning reads orders, forecasts, stock and open supply in a scenario.'],
      ['Generate', 'Order planning (cprrp1210m000) proposes planned purchase, production and transfer orders.'],
      ['Review and confirm', 'Planners change or confirm proposals (cprrp1200m000) so a new run does not replace them.'],
      ['Transfer', 'Only the actual scenario is transferred (cppat1210m000) into real orders.', [['Simulation', 'Never becomes orders'], ['Actual', 'Can be transferred']]],
    ],
    failures: [
      ['Hundreds of urgent proposals every morning', 'Lead times, safety stock or open orders are wrong.', 'Clean old open orders and lead times, then work exceptions by value.'],
      ['A planned order vanishes', 'It was not confirmed and the next run recalculated it.', 'Confirm the ones you have decided on.'],
    ],
    tradeoffs: [
      ['Plan often', 'Reacts quickly to change.', 'Nervous plans and more noise.'],
      ['High safety stock', 'Fewer shortages.', 'More cash in stock.'],
    ],
    notFor: ['Minute by minute machine sequencing; that is shop floor scheduling.'],
    security: ['Control who may transfer planned orders, because that commits money.'],
    cost: ['Run time grows with items and horizon; plan what needs planning.'],
    traps: [
      ['A planned order is a real order.', 'It is a proposal until transferred.'],
      ['Any scenario can create orders.', 'Only the actual scenario is transferred.'],
    ],
    senior: [
      ['Planners override everything. What does that tell you?', 'The inputs are not trusted. Find which data is wrong, fix it at source and measure how many proposals are accepted unchanged.'],
      ['How do you test a planning change?', 'Run it in a simulation scenario, compare orders and stock with the current one, then switch.'],
    ],
    links: [
      link('Infor LN: order planning', help('10.4', 'help/cp/rrp/cprrp1200m000.html')),
      link('Infor LN: transferring planned orders', help('10.4', 'help/cp/pat/cppat1210m000.html')),
    ],
  }),
  freight: entry({
    inside: [
      ['Lines to move', 'Sales and Warehousing lines that need transport arrive as freight order lines.'],
      ['Build loads', 'Generate Plan (fmlbd0280m000) groups them into loads and shipments, aiming at the cheapest, fastest or shortest option.'],
      ['Choose the carrier', 'The carrier and route are set by the plan or changed by a planner.'],
      ['Cost and invoice', 'Freight costs are calculated, billed to customers where agreed, and carrier invoices are checked.'],
    ],
    failures: [
      ['Loads are planned nearly empty', 'Dates are too tight or lines are planned as they arrive.', 'Plan in waves and allow a window of delivery dates.'],
      ['Carrier bills differ from LN’s figure', 'Rates are outdated or surcharges are missing.', 'Keep rate books current and report the differences per carrier.'],
    ],
    tradeoffs: [
      ['Cheapest route', 'Lower spend.', 'Longer transit and tighter cut-offs.'],
      ['Automatic load building', 'Saves planners time.', 'Needs exact weights and volumes on items.'],
    ],
    notFor: ['Tracking a truck’s live position across many carriers; a network service does that.'],
    security: ['Rates agreed with carriers are confidential; limit who sees and edits them.'],
    cost: ['Without item weights and dimensions the plans are guesses, and collecting them is the main work.'],
    traps: [
      ['Freight planning picks the stock.', 'It plans transport. Picking belongs to Warehousing.'],
      ['Freight cost and freight charged to the customer are one figure.', 'They are kept apart and can differ.'],
    ],
    senior: [
      ['How do you prove a saving from load building?', 'Compare cost per kilogram and load fill before and after for the same lanes and service level.'],
      ['When is Freight not worth setting up?', 'With one carrier at a flat rate and few shipments, the maintenance costs more than it saves.'],
    ],
    links: [link('Infor LN: generating a freight plan', help('10.3', 'help/fm/onlinemanual/000019.html'))],
  }),
  quality: entry({
    inside: [
      ['Trigger', 'A receipt, production operation or other event calls for inspection according to settings.'],
      ['Measure', 'Inspection orders collect test results against the plan and sample.'],
      ['Disposition', 'Accepted goods move on. Rejected goods are handled with a non-conforming material report (qmncm1100m000).'],
      ['Decide the fate', 'Dispositions include rework, return to vendor, scrap and use as is.', [['Outcomes', 'Rework, return, scrap, use as is']]],
    ],
    failures: [
      ['Stock waits in inspection for weeks', 'No one owns recording the results.', 'Monitor open inspection orders by age and assign them.'],
      ['Bad lots reach production', 'Inspection is not set for that item and supplier combination.', 'Review inspection settings after every supplier complaint.'],
    ],
    tradeoffs: [
      ['Inspect everything', 'Catches more defects.', 'Cost and delay at receipt.'],
      ['Sample', 'Fast.', 'Accepts some risk.'],
    ],
    notFor: ['Managing laboratory research data.'],
    security: ['The person who produced or bought should not be the only one who accepts a deviation.'],
    cost: ['Rejected goods carry handling, freight and replacement time on top of their price.'],
    traps: [
      ['Use as is means no record.', 'It is a documented disposition with a reason and approval.'],
      ['Inspection happens only at receipt.', 'It can also happen in production and elsewhere.'],
    ],
    senior: [
      ['A supplier’s reject rate rises. What do you do?', 'Confirm the measurements, tighten sampling, raise reports with evidence, agree actions and review before relaxing.'],
      ['How do you trace a defect to customers?', 'Use lot or serial tracking from receipt through production to shipment; without it the recall covers everything.'],
    ],
    links: [link('Infor LN: non-conforming material', help('10.3', 'help/qm/onlinemanual/000104.html'))],
  }),
  nexus: entry({
    inside: [
      ['Connect parties', 'Suppliers, carriers and banks join one network instead of many point to point links.'],
      ['Share documents', 'Orders, confirmations, shipments and invoices pass between the ERP and partners.'],
      ['Watch shipments', 'Status events update expected arrival dates.'],
      ['Feed the ERP', 'Changed dates and documents return so planning and finance act on them.'],
    ],
    failures: [
      ['Partners keep emailing', 'Onboarding stopped after the technical connection.', 'Onboard partner by partner with their process, and measure documents per channel.'],
      ['Arrival dates in the ERP are stale', 'Updates reach the network but are not mapped back.', 'Test the full round trip and alert on messages that fail.'],
    ],
    tradeoffs: [
      ['Network connection', 'One link reaches many partners.', 'Subscription and dependence on the network.'],
      ['Direct interfaces', 'Full control.', 'Every partner is a project.'],
    ],
    notFor: ['Internal integration between your own applications; that is ION’s job.'],
    security: ['Partners must see only their own orders; review access when contracts end.'],
    cost: ['Priced as a service; partner onboarding time is the larger part of the effort.'],
    traps: [
      ['Nexus is another name for ION.', 'ION links applications in your estate. Nexus links your company to outside parties.'],
      ['A predicted arrival is a confirmed one.', 'It is an estimate that changes as events arrive.'],
    ],
    senior: [
      ['Which documents do you onboard first?', 'Those with volume and pain, often order confirmations and shipment notices, because they correct planning early.'],
      ['How do you handle a partner who will not join?', 'Keep a simple portal or file route with the same checks, so the process stays one.'],
    ],
    links: [link('Infor Nexus', 'https://www.infor.com/products/infor-nexus')],
  }),
  manufacturing: entry({
    inside: [
      ['Order', 'A production order takes a copy of the bill of material and routing for the item and quantity.'],
      ['Release and issue', 'After release, material is issued from warehouses (issue items ticst0101m100 show what to issue).'],
      ['Report', 'Operations are reported (tisfc0130m000) and finished quantities with tisfc0520m000. Backflushing (tisfc0220m000) books usage from output.'],
      ['Cost and close', 'Actual material and hours are compared with the estimate, and results post to Finance.'],
    ],
    failures: [
      ['Stock of components goes negative or drifts', 'Backflushing books the planned quantity while the floor used more or scrapped some.', 'Report scrap, count the line stock and issue by hand where usage varies.'],
      ['Orders never close', 'Operations or hours are not reported.', 'Review open orders by age and make reporting part of finishing a job.'],
    ],
    tradeoffs: [
      ['Backflush', 'Little reporting work.', 'Stock and cost are only as true as the bill.'],
      ['Manual issue', 'Records what was really used.', 'Effort on every order.'],
      ['Production orders', 'Cost per batch.', 'Overhead for steady high volume, where repetitive schedules fit.'],
    ],
    notFor: ['Controlling machines in real time.'],
    security: ['Limit changes to released bills and routings; they alter cost and product safety.'],
    cost: ['Wrong bills and routings are paid for in scrap and variances, so their upkeep is the key cost.'],
    traps: [
      ['Changing the item’s bill changes open orders.', 'An order holds its own copy of materials once created, so open orders must be checked.'],
      ['Finished stock appears when the order is released.', 'It appears when completion is reported and received.'],
    ],
    senior: [
      ['Variances are large every month. How do you find why?', 'Split into price, quantity and hours, look at the few orders that drive it, then check bill, routing and reporting discipline.'],
      ['Order based or repetitive?', 'Order based for varied or configured products. Repetitive schedules for stable high volume where order cost tracking adds nothing.'],
    ],
    links: [link('Infor LN: shop floor control', help('10.6', 'help/ti/onlinemanual/000202.html'))],
  }),
  project: entry({
    inside: [
      ['Structure', 'A project (tppdm6100m000) is broken into elements or activities with budgets.'],
      ['Collect cost', 'Purchases, production and hours tied to the project land on it.'],
      ['Process', 'Project transactions are processed (tpppc4802m000) so they reach the books and cost reports.'],
      ['Invoice', 'Billing can follow instalments, progress or cost plus.', [['Methods', 'Instalment, progress, cost plus']]],
    ],
    failures: [
      ['Project margin looks high until the end', 'Committed costs and late hours are missing.', 'Include commitments and chase hours each week.'],
      ['Customer disputes a progress invoice', 'Progress was guessed rather than measured.', 'Agree the measurement method in the contract and record evidence.'],
    ],
    tradeoffs: [
      ['Deep structure', 'Precise cost control.', 'People post to the wrong element.'],
      ['Fixed price instalments', 'Predictable cash.', 'Overruns are yours.'],
    ],
    notFor: ['Repeating standard production; production orders are simpler.'],
    security: ['Budgets and margins should be visible only to the project’s managers and finance.'],
    cost: ['Value depends on timely entry of hours and purchases; late data makes it a history book.'],
    traps: [
      ['A budget blocks all overspending by itself.', 'Control depends on how checks are configured and who watches.'],
      ['Entered hours are already in the ledger.', 'They must be approved and processed first.'],
    ],
    senior: [
      ['How do you forecast the final cost?', 'Actual plus committed plus an honest estimate to complete per element, reviewed with the person doing the work.'],
      ['How do you keep cash positive on a long job?', 'Bill milestones ahead of major purchases and follow invoices to payment.'],
    ],
    links: [link('Infor LN: project management', help('10.3', 'help/tp/onlinemanual/000041.html'))],
  }),
  common: entry({
    inside: [
      ['Item general data', 'tcibd0501m000 holds what every package shares about an item.'],
      ['Item data per package', 'Sales, purchasing, warehousing and production add their own item data, such as sales data in tdisa0501m000.'],
      ['Business partner and roles', 'One partner (tccom4500m000) gets roles such as sold-to, ship-to and pay-by, each with its settings.', [['Sold-to', 'tccom4110s000'], ['Ship-to', 'tccom4111s000'], ['Pay-by', 'tccom4114s000']]],
      ['Shared tables', 'Currencies, units and calendars are defined once and used by all.'],
    ],
    failures: [
      ['An item cannot be put on a sales order', 'It has general data but no sales data, or is not allowed for that site.', 'Create the missing package data, ideally from item defaults.'],
      ['Invoices go to the wrong address', 'Ship-to, invoice-to and pay-by roles were filled with one guess.', 'Set each role deliberately and test with a split customer.'],
    ],
    tradeoffs: [
      ['Rich defaults by item group', 'New items are fast and consistent.', 'A wrong default spreads widely.'],
      ['Central master data team', 'Fewer duplicates.', 'Users wait for new records.'],
    ],
    notFor: ['Storing transactions; it holds what transactions refer to.'],
    security: ['Changes to partner bank and address data need approval and a log.'],
    cost: ['Bad master data is paid for in every package that reads it.'],
    traps: [
      ['A customer and a supplier need separate company records.', 'One business partner can have both kinds of role.'],
      ['Item general data is enough to buy, sell and make it.', 'Each package needs its own item data too.'],
    ],
    senior: [
      ['How do you migrate business partners?', 'Deduplicate first, map old codes, decide roles and financial groups, load in order of dependencies and reconcile open items.'],
      ['What do you check when integration mappings suddenly fail?', 'Whether a new item group or partner group was added without ledger mapping.'],
    ],
    links: [
      link('Infor LN: item data', help('10.4', 'help/tc/onlinemanual/000329.html')),
      link('Infor LN: business partners', help('10.5', 'help/tc/com/tccom4500m000.html')),
    ],
  }),
  people: entry({
    inside: [
      ['Set up', 'Employees and parameters (bpmdm0100m000) define who books and how.'],
      ['Enter', 'Hours and expenses are entered against an order, project or general task.'],
      ['Approve', 'Entries are approved (bptmm1202m000).'],
      ['Process', 'Processing (bptmm1203m000) books them to the receiving package and the ledger.', [['Order', 'Enter, approve, process']]],
    ],
    failures: [
      ['Order cost is missing labour', 'Hours are entered but not approved or processed.', 'Set a weekly deadline and list unprocessed hours before close.'],
      ['Hours land on the wrong order', 'Free typing of order numbers.', 'Let people pick from their assigned work or scan it.'],
    ],
    tradeoffs: [
      ['Detailed time per operation', 'True product cost.', 'Time spent booking.'],
      ['Daily lump entry', 'Easy.', 'Cost by operation is lost.'],
    ],
    notFor: ['Running payroll rules and HR records; an HR system does that.'],
    security: ['Labour rates reveal pay. Restrict who sees them.'],
    cost: ['Approval effort grows with line count, so approve exceptions more closely than routine.'],
    traps: [
      ['Saved hours already affect project cost.', 'They count after approval and processing.'],
      ['The hourly cost rate is the employee’s salary.', 'It is a costing rate set for the business.'],
    ],
    senior: [
      ['Month end and hours are late. What do you do?', 'Chase by manager, accrue the estimate if material, and fix the habit with earlier daily entry.'],
      ['Who should approve hours?', 'The person who knows the work, not only the line manager, with delegation for absences.'],
    ],
    links: [link('Infor LN: hours accounting', help('10.6', 'help/ti/onlinemanual/000144.html'))],
  }),
  odm: entry({
    inside: [
      ['Register', 'Documents and engineering items are recorded (tiedm0110m000 for engineering items).'],
      ['Revise', 'Changes create revisions (tiedm1100m000) rather than overwriting.'],
      ['Control the change', 'With change control active, a revision needs approval in Change Management (dmchm0120m000).'],
      ['Release', 'The approved revision feeds items and bills used by manufacturing.'],
    ],
    failures: [
      ['The floor builds to an old drawing', 'Copies are printed or saved outside the system.', 'Open documents from the order and mark obsolete revisions.'],
      ['A change waits for months', 'Approvers are not defined or not notified.', 'Name approvers and review open changes weekly.'],
    ],
    tradeoffs: [
      ['Formal change control', 'Traceable and safe.', 'Slower small fixes.'],
      ['Light control', 'Quick.', 'Hard to say which version was built.'],
    ],
    notFor: ['Creating CAD geometry; design tools do that.'],
    security: ['Drawings are intellectual property; limit download and external sharing.'],
    cost: ['Migrating and classifying old documents is usually the biggest task.'],
    traps: [
      ['An engineering item and a manufacturing item are always the same record.', 'Engineering keeps its own items and revisions before release to production.'],
      ['Saving a new revision changes open orders.', 'Effectivity and order updates decide which version is built.'],
    ],
    senior: [
      ['How do you choose the switch date for a change?', 'Weigh safety, stock of old parts, open orders and customer agreement, and state the date on the change.'],
      ['How do you prove what a shipped unit contained?', 'As-built records by serial plus the revision history of the documents at that date.'],
    ],
    links: [link('Infor LN: engineering items', help('10.6', 'help/ti/edm/tiedm0110m000.html'))],
  }),
  'factory-track': entry({
    inside: [
      ['Scan', 'A handheld or terminal reads the order, item and location barcodes.'],
      ['Validate', 'The entry is checked against the order before it is accepted.'],
      ['Send to LN', 'The movement, completion or time is posted to the ERP through the integration.'],
      ['Feed back', 'The next task or an error is shown to the worker at once.'],
    ],
    failures: [
      ['Scans succeed but LN is unchanged', 'Messages are queued or rejected between the two systems.', 'Monitor the error queue, show failures to supervisors and reprocess.'],
      ['Workers type instead of scanning', 'Labels are missing or unreadable.', 'Fix labelling first and measure manual entry rate.'],
    ],
    tradeoffs: [
      ['Scan every step', 'Accurate, timely stock.', 'Devices, labels and seconds per move.'],
      ['Report at the end of shift', 'No devices.', 'Stock is wrong all day.'],
    ],
    notFor: ['Holding the official stock. LN remains the record.'],
    security: ['Shared devices need individual sign-in so entries are attributable.'],
    cost: ['Hardware, wireless coverage and labels add to licences.'],
    traps: [
      ['Scanning replaces the warehouse procedures.', 'It performs their steps; the procedures are still set in LN.'],
      ['A time clock entry equals hours on an order.', 'Attendance and order time are different records.'],
    ],
    senior: [
      ['What do you test before rollout?', 'Lost network, double scan, wrong item, partial quantity and recovery of a failed message.'],
      ['How do you justify it?', 'Count picking errors, stock differences and time spent typing now, then compare after a pilot area.'],
    ],
    links: [link('Infor Factory Track', 'https://www.infor.com/products/factory-track')],
  }),
  plm: entry({
    inside: [
      ['Design', 'Engineers work in CAD; the structure and files are checked into PLM.'],
      ['Change', 'A change workflow reviews and approves new revisions.'],
      ['Release', 'Approved items and structures are passed to the ERP.'],
      ['Trace', 'Revision history shows what was valid when.'],
    ],
    failures: [
      ['ERP and design disagree on parts', 'Someone edited the bill in the ERP and it was not fed back.', 'Define which system owns which fields and reconcile.'],
      ['Release creates duplicate items', 'Numbering differs between the systems.', 'Use one numbering source and check for existing parts first.'],
    ],
    tradeoffs: [
      ['Automatic transfer to ERP', 'No retyping.', 'Bad design data travels fast.'],
      ['Manual review at release', 'Planner can adjust for manufacturing.', 'Delay and typing errors.'],
    ],
    notFor: ['Purchasing, stock or costing.'],
    security: ['External design partners need access limited to their projects.'],
    cost: ['CAD integration and data cleanup dominate the project.'],
    traps: [
      ['The design bill equals the manufacturing bill.', 'Production often groups and orders parts differently.'],
      ['PLM and Object Data Management are one product.', 'ODM is inside LN. PLM is a separate product that connects to it.'],
    ],
    senior: [
      ['Who owns the item master?', 'Say it per field: design attributes from PLM, planning and finance attributes from the ERP.'],
      ['How do you handle an urgent design fix?', 'A shortened approval path with the same record, and a check of stock and open orders before release.'],
    ],
    links: [link('Infor PLM', 'https://www.infor.com/products/plm-discrete')],
  }),
  financials: entry({
    inside: [
      ['Log', 'Logistic events are recorded as integration transactions (table tfgld482) with reconciliation data (tfgld495).', [['Transactions', 'tfgld482'], ['Reconciliation', 'tfgld495']]],
      ['Map', 'Mapping (tfgld4281m000) picks ledger accounts and dimensions from the mapping scheme.'],
      ['Post', 'Posting (tfgld4282m000) creates journal entries that still need finalising.'],
      ['Subledgers and cash', 'Payables, receivables and cash keep open items until matched and paid.'],
      ['Close', 'Periods are closed (tfgld1206m000), subledgers before the general ledger.'],
    ],
    failures: [
      ['Logistics is done but the ledger is empty', 'Transactions sit unmapped or unposted.', 'View them (tfgld4582m000), fix errors listed in tfgld4484m000 and post before close.'],
      ['Ledger and stock value differ', 'Manual journals on inventory accounts or unposted transactions.', 'Block manual entry on reconciliation accounts and reconcile each period.'],
    ],
    tradeoffs: [
      ['Detailed mapping rules', 'Rich reporting by dimension.', 'Every new group can cause a mapping error.'],
      ['Frequent posting runs', 'Books are current.', 'More journals and checking.'],
    ],
    notFor: ['Legal consolidation rules of every country by itself; check local add-ons.'],
    security: ['Separate supplier changes, invoice approval, payment authorisation and bank reconciliation.'],
    cost: ['Unresolved integration errors accumulate into a long month end.'],
    traps: [
      ['Logistic postings reach the ledger immediately and directly.', 'They are logged, mapped, posted and then finalised.'],
      ['A closed period can never reopen.', 'Closed can be reopened. Finally closed cannot.'],
    ],
    senior: [
      ['A wrong mapping posted a month of entries. What now?', 'Correct the scheme, then remap (tfgld4282m100), which reverses and posts anew, within open periods.'],
      ['How do you shorten the close?', 'Post and clear integration errors daily, reconcile early and finalise batches before period end.'],
    ],
    links: [DOCS.integration, DOCS.periods],
  }),
  invoicing: entry({
    inside: [
      ['Collect', 'Sales, service and project release their billable lines to Invoicing.'],
      ['Select and compose', 'An invoicing batch (cisli2200m000) selects them and groups lines into invoices.'],
      ['Print', 'Invoices are printed or sent in the required format.'],
      ['Post', 'Posting creates the receivable open entries in Financials.', [['Stages', 'Compose, print, post']]],
    ],
    failures: [
      ['A delivered order is missing from the batch', 'Its line was not released or the batch selection excludes it.', 'Check the line status and the selection ranges.'],
      ['Customers get many small invoices', 'Composing rules group too finely.', 'Set the composing fields per customer agreement.'],
    ],
    tradeoffs: [
      ['One invoice per shipment', 'Easy to match for the customer.', 'More documents and postage.'],
      ['Periodic collective invoice', 'Fewer documents.', 'Cash arrives later.'],
    ],
    notFor: ['Chasing payment; receivables does that.'],
    security: ['Restrict manual invoice lines and credit notes and review them.'],
    cost: ['Each day between shipment and invoice delays cash by a day.'],
    traps: [
      ['Printing an invoice books the receivable.', 'Posting does.'],
      ['A posted invoice can be edited.', 'It is corrected with a credit note.'],
    ],
    senior: [
      ['How do you find unbilled deliveries?', 'List delivered lines not released and released lines not invoiced, and clear both before close.'],
      ['How do you handle a tax error on sent invoices?', 'Fix the tax data, issue credit notes and new invoices, and check what was already reported to the authority.'],
    ],
    links: [DOCS.invoicing],
  }),
  tools: entry({
    inside: [
      ['Users and roles', 'User data (ttaad2500m000) links a user to roles that grant sessions and database access.'],
      ['Runtime dictionary', 'Authorisation and data model changes must be converted to the runtime data dictionary to take effect.'],
      ['Jobs and devices', 'Long work runs as batch jobs on the server with output to devices.'],
      ['Extensions', 'Customisations are built as extensions (package tx, Extension Modeler or LN Studio) apart from standard code.'],
    ],
    failures: [
      ['A permission change has no effect', 'The runtime data was not converted or the user still has an old session.', 'Run the conversion and have the user sign in again.'],
      ['A nightly job silently stopped', 'An error ended it or it was never rescheduled.', 'Monitor job status and alert on missed runs.'],
    ],
    tradeoffs: [
      ['Extensions', 'Upgrades are easier.', 'Limited to what extension points allow.'],
      ['Changing standard code', 'Any behaviour possible.', 'Every upgrade must merge it.'],
    ],
    notFor: ['Business configuration; that is done in each package.'],
    security: ['Keep superuser rights rare, review roles and log parameter changes.'],
    cost: ['Custom code is the main upgrade cost.'],
    traps: [
      ['Authorisation is only about which sessions a user sees.', 'Database authorisation also limits data access.'],
      ['Upgrading LN keeps modified standard code automatically.', 'Changes to standard components must be merged by you.'],
    ],
    senior: [
      ['How do you design roles?', 'By job, from the sessions used in its process, with segregation checks, tested with real users.'],
      ['A customisation request arrives. What do you ask?', 'Is there a setting, can it be an extension, who maintains it, and what breaks on upgrade.'],
    ],
    links: [
      link('Infor LN: authorizations', help('10.7', 'help/tt/onlinemanual/000052.html')),
      link('Infor LN: extensions', `${LN}/2026.x/en-us/lnesolh/lnstudextdg_cl/aqv1511792926361.html`),
    ],
  }),
  agents: entry({
    inside: [
      ['Ask', 'A user asks in the assistant for a task or an answer.'],
      ['Agent selects tools', 'The agent reads data or calls workflows of the platform that it is allowed to use.'],
      ['Propose', 'It prepares the result or the action.'],
      ['Person decides', 'A user confirms changes that matter.'],
    ],
    failures: [
      ['Answers are outdated', 'The agent reads a copy of data that is behind.', 'Show data time and check the source for decisions.'],
      ['It does the wrong thing confidently', 'The instruction was ambiguous.', 'Require confirmation and test with real phrasing.'],
    ],
    tradeoffs: [
      ['Prebuilt agents', 'Quick start for common roles.', 'May not match your process.'],
      ['Autonomy', 'Less manual work.', 'Errors act before anyone looks.'],
    ],
    notFor: ['Unreviewed financial postings or decisions about people.'],
    security: ['An agent must not be able to do more than the user asking.'],
    cost: ['Check how usage is charged before wide rollout.'],
    traps: [
      ['An agent is the same as a fixed workflow.', 'A workflow follows set steps. An agent chooses steps from the request.'],
      ['Agents need no master data quality.', 'They repeat whatever the data says.'],
    ],
    senior: [
      ['Which first use case do you pick?', 'A frequent, read-mostly task with a clear right answer, so quality can be measured.'],
      ['How do you keep control?', 'Narrow tools, confirmation for writes, logs of every action and a way to switch it off.'],
    ],
    links: [link('Infor AI agents', 'https://www.infor.com/platform/enterprise-ai/ai-agent-solutions')],
  }),
  ion: entry({
    inside: [
      ['Publish a BOD', 'An application sends a business object document, a standard XML message with a verb and a noun.', [['Sync', 'Broadcast current state'], ['Process', 'Ask the owner to change']]],
      ['Route', 'ION data flows deliver it from connection point to subscribers.'],
      ['Answer', 'Acknowledge says accepted, modified or rejected. Confirm reports a failure to handle a BOD.'],
      ['Workflow and alerts', 'Events can start tasks and alerts for people.'],
    ],
    failures: [
      ['A change does not arrive', 'The data flow is inactive or the document failed in the receiver.', 'Check the flow status, confirm BODs and the receiver’s error list, then resend.'],
      ['Two systems overwrite each other', 'Both act as owner of the same object.', 'Name one system of record and let others request changes.'],
    ],
    tradeoffs: [
      ['Standard BODs', 'Infor applications understand them already.', 'Fields may need extension or mapping.'],
      ['Direct API calls', 'Immediate answer.', 'Each pair of systems is coupled.'],
    ],
    notFor: ['High volume analytical extraction without planning; use the data lake ingestion.'],
    security: ['Protect connection point credentials and limit who edits flows.'],
    cost: ['Message volume and monitoring effort grow with every flow left running.'],
    traps: [
      ['Sync means a two way synchronisation.', 'It announces the current state of an object.'],
      ['A sent BOD was accepted.', 'Only an acknowledgement or the target record shows that.'],
    ],
    senior: [
      ['How do you handle message order?', 'Carry a change time or version in processing and make receivers ignore older states.'],
      ['How do you onboard a non-Infor system?', 'Choose its connection point, map to the BODs, define the owner per object, then test errors and replay.'],
    ],
    links: [link('Infor OS: BOD verbs in ION', `${D}/inforosltr/2026.06/en-us/useradminlib_onpremises/iondeskopug/lcr1703772023548.html`)],
  }),
  api: entry({
    inside: [
      ['Register a client', 'An authorised app gets a client id and secret. Backend apps also use a service account.'],
      ['Get a token', 'OAuth 2.0 returns an access token, two hours by default.'],
      ['Call the gateway', 'The request goes to one gateway URL, which checks the token and scopes.'],
      ['Forward', 'The gateway calls the target API and returns its answer.', [['Timeout', '1 minute, up to 5'], ['Buffered payload', '10 MB']]],
    ],
    failures: [
      ['Calls fail after two hours', 'The token expired and was not renewed.', 'Request a new token before expiry and handle 401 once.'],
      ['A large request is refused or cut off', 'It passes the payload or time limit.', 'Page results, split the work or use an asynchronous pattern.'],
    ],
    tradeoffs: [
      ['One client per app', 'Revocation and audit are exact.', 'More credentials to rotate.'],
      ['Scopes switched on', 'Least privilege.', 'Extra setup, since they are off by default.'],
    ],
    notFor: ['Event broadcasting or bulk data movement.'],
    security: ['Keep secrets in a vault, never in a browser app, and remove unused clients.'],
    cost: ['Chatty integrations multiply calls; fetch what is needed in fewer requests.'],
    traps: [
      ['Scopes restrict every API out of the box.', 'Scopes are off by default.'],
      ['A service account is an ordinary user password.', 'It is a key pair style credential for backend use and must be protected and rotated.'],
    ],
    senior: [
      ['A partner needs read access. How do you give it?', 'Own authorised app, its own account with minimal rights, scopes where available, limits and logging, and an end date.'],
      ['How do you make writes safe to retry?', 'Send a business key and check for it before creating, because a timeout does not say whether it saved.'],
    ],
    links: [link('Infor OS: API Gateway guide', `${D}/inforos/2025.x/en-us/useradminlib_cloud/apigatewayag_cloud/jyl1611679362721.html`)],
  }),
  datafabric: entry({
    inside: [
      ['Ingest', 'BODs and table data land as objects in the Data Lake.'],
      ['Keep variations', 'A changed record arrives again as a new variation rather than an edit in place.'],
      ['Query', 'Compass SQL reads the lake and returns the highest variation by default.', [['Deleted rows', 'infor.includedeleted() shows them']]],
      ['Consume', 'Analytics tools and applications read through queries and APIs.'],
    ],
    failures: [
      ['Counts are higher than in LN', 'A query includes old or deleted variations.', 'Keep the default variation logic and understand any function that changes it.'],
      ['Yesterday’s data is missing', 'The flow into the lake stopped.', 'Monitor ingestion and compare row counts with the source.'],
    ],
    tradeoffs: [
      ['Query the lake', 'No load on LN.', 'Data is a little behind.'],
      ['Load everything', 'Nothing is missing later.', 'Storage and governance for data nobody uses.'],
    ],
    notFor: ['Changing data. Compass is read-only.'],
    security: ['The lake holds copies of sensitive data; control access there too.'],
    cost: ['Storage and query volume grow; set retention.'],
    traps: [
      ['A SQL update can fix a wrong value in the lake.', 'Compass queries only read. Fix the source and let it flow again.'],
      ['The lake table shows one row per record.', 'It can hold several variations; the query decides which you see.'],
    ],
    senior: [
      ['How do you report history of a changing field?', 'Use the variations or capture snapshots by date, and say which the report uses.'],
      ['How do you prove the lake is complete?', 'Reconcile counts and totals with LN for a period and alert on gaps.'],
    ],
    links: [link('Infor OS: querying the data lake', `${D}/inforos/2024.x/en-us/useradminlib_cloud/datafabrug/gve1631199565990.html`)],
  }),
  birst: entry({
    inside: [
      ['Source', 'It reads data from the lake and other sources.'],
      ['Model', 'A semantic model defines measures and dimensions once.'],
      ['Refresh', 'Processing loads new data on a schedule.'],
      ['Present', 'Dashboards and reports filter by the user’s rights.'],
    ],
    failures: [
      ['A dashboard shows old figures', 'The refresh failed or ran before the source arrived.', 'Order the schedule after ingestion and show the refresh time.'],
      ['Totals differ from the ledger', 'Filters or timing differ from the finance report.', 'Document the definition and reconcile one period before publishing.'],
    ],
    tradeoffs: [
      ['Prebuilt content', 'Quick start.', 'Definitions may not match yours.'],
      ['Self-service reports', 'Fast answers.', 'Many versions of one number.'],
    ],
    notFor: ['Operational screens that need this second’s data.'],
    security: ['Apply row level access by company or site and test it with a restricted user.'],
    cost: ['Licences by user and the work of keeping models.'],
    traps: [
      ['Birst reads the LN database live.', 'It works on loaded data, typically from the Data Lake.'],
      ['Prebuilt dashboards need no validation.', 'Check each measure against LN before trusting it.'],
    ],
    senior: [
      ['Two managers disagree on a KPI. What do you do?', 'Write both definitions, pick an owner, publish one and label the other.'],
      ['How do you plan a reporting rollout?', 'Start with the decisions to support, then measures, data source, access and refresh.'],
    ],
    links: [link('Infor: platform overview', `${D}/lncs/2026.x/en-us/lncsigspov/wde1607420424435.html`)],
  }),
  mongoose: entry({
    inside: [
      ['Forms', 'Screens are designed declaratively.'],
      ['IDOs', 'Intelligent data objects hold the data access and business logic behind forms.'],
      ['Reach LN', 'The app exchanges data with LN through APIs or ION, not by writing its tables.'],
      ['Run', 'Users open it beside LN in the portal.'],
    ],
    failures: [
      ['The extension shows data that LN disagrees with', 'It keeps its own copy.', 'Read from LN when accuracy matters or sync with monitoring.'],
      ['It breaks after an update', 'It depended on an interface that changed.', 'Test integrations in a test tenant before each update.'],
    ],
    tradeoffs: [
      ['Outside the core', 'LN upgrades stay clean.', 'Integration to build and watch.'],
      ['Low code', 'Fast to build.', 'Complex logic becomes hard to follow.'],
    ],
    notFor: ['Replacing core LN processes with a parallel system.'],
    security: ['Check authorisation in the object layer, not only by hiding a button.'],
    cost: ['Each app needs an owner for the rest of its life.'],
    traps: [
      ['An extension may write straight into LN tables.', 'Go through APIs or documents so rules run.'],
      ['Mongoose and LN extensions are one tool.', 'LN has its own extension tools inside; Mongoose builds apps outside.'],
    ],
    senior: [
      ['Extension inside LN or app outside?', 'Inside for a field or rule on a standard flow. Outside for a new user group, device or data model.'],
      ['How do you keep many small apps manageable?', 'A register with owner and interfaces, common components and removal of unused ones.'],
    ],
    links: [link('Infor Mongoose: IDOs', `${D}/mg/latest/en-us/mongooseolh/mgiiea/jpy1498808026716.html`)],
  }),
  idm: entry({
    inside: [
      ['Capture', 'A file is uploaded or produced by output management.'],
      ['Describe', 'Attributes and a document type are recorded.'],
      ['Link', 'It is connected to the business record, such as an order or invoice.'],
      ['Keep', 'Versions are kept and access follows the document type.'],
    ],
    failures: [
      ['A document cannot be found from the order', 'It was stored without the linking attributes.', 'Make the key attributes mandatory and set them automatically.'],
      ['Output stops being archived', 'The output rule or connection changed.', 'Monitor failed output and sample that invoices are stored.'],
    ],
    tradeoffs: [
      ['Many attributes', 'Easy search.', 'Users skip or guess them.'],
      ['Long retention', 'Audit safety.', 'Storage and privacy exposure.'],
    ],
    notFor: ['Structured transaction data; that stays in LN.'],
    security: ['Restrict personal and financial document types and log access.'],
    cost: ['Migration of old paper and file shares is the large part.'],
    traps: [
      ['Attaching a file records it for audit.', 'Retention, version and access rules make it evidence.'],
      ['Object Data Management and Document Management are the same.', 'ODM is in LN for engineering control; document management is a platform service.'],
    ],
    senior: [
      ['How do you set retention?', 'Per document type from legal and tax rules, with deletion that runs and can be shown.'],
      ['How do you handle a subject access or deletion request?', 'Search by attributes, weigh legal retention and record what was done.'],
    ],
    links: [link('Infor: platform overview', `${D}/lncs/2026.x/en-us/lncsigspov/wde1607420424435.html`)],
  }),
  portal: entry({
    inside: [
      ['Sign in', 'The user authenticates once, often through the company identity provider.'],
      ['Portal', 'Ming.le shows the applications and home pages for the user.'],
      ['Open LN', 'LN screens run inside it with the same identity.'],
      ['Application rights', 'LN roles still decide sessions and data.', [['Portal', 'Who you are'], ['LN roles', 'What you may do']]],
    ],
    failures: [
      ['A user signs in but LN says no access', 'The LN user mapping or role is missing.', 'Check the identity mapping and the user data in LN.'],
      ['A leaver can still sign in', 'The account was disabled in one place only.', 'Drive accounts from one source and reconcile monthly.'],
    ],
    tradeoffs: [
      ['Single sign-on', 'One policy and fewer passwords.', 'An identity outage stops everything.'],
      ['Rich home pages', 'Work starts faster.', 'Widgets to maintain per role.'],
    ],
    notFor: ['Defining business authorisations inside LN.'],
    security: ['Require multi-factor for administrators and review powerful security roles.'],
    cost: ['Mostly set-up and upkeep of users and roles.'],
    traps: [
      ['A portal role grants LN sessions.', 'LN authorisation is set in LN.'],
      ['Removing a tile removes access.', 'Only removing the right does.'],
    ],
    senior: [
      ['How do you handle joiners, movers and leavers?', 'One HR driven feed, role by job, removal on move, and a periodic review signed by managers.'],
      ['The identity provider is down. What then?', 'A documented emergency administrator, communication and no quick weakening of sign-in rules.'],
    ],
    links: [link('Infor: platform overview', `${D}/lncs/2026.x/en-us/lncsigspov/wde1607420424435.html`)],
  }),
  questions: entry({
    inside: [
      ['Find the document', 'Name the order or transaction in question and its current activity or status.', [['Sales', 'Order, warehousing order, invoice'], ['Purchasing', 'Order, receipt, match, payment']]],
      ['Follow the hand-over', 'LN passes work between packages, so check what was released to the next one.'],
      ['Check integration', 'For anything financial, ask whether the integration transaction was mapped, posted and finalised.'],
      ['Name the setting', 'Order type, parameters, authorisation or master data usually explains the behaviour.'],
    ],
    failures: [
      ['Answering with screen names only', 'No explanation of what changes.', 'Say what record is created, what status follows and what posts.'],
      ['Assuming the flow is fixed', 'Activities depend on configuration.', 'Say what the order type or procedure would decide.'],
    ],
    tradeoffs: [
      ['Package depth', 'Strong module consultant answers.', 'Weak across finance and logistics.'],
      ['Process breadth', 'Good troubleshooting.', 'Fewer exact settings.'],
    ],
    notFor: ['Memorising codes without practising on a system.'],
    security: ['Expect to explain which duties to separate in buying and paying.'],
    cost: ['Training access to LN is limited; use documentation and any sandbox your employer has.'],
    traps: [
      ['SAP terms and LN terms mean the same thing.', 'Packages, sessions and activities work differently; use LN’s words.'],
      ['The warehouse step posts directly to the ledger.', 'It logs an integration transaction first.'],
    ],
    senior: [
      ['A customer says LN lost a transaction. How do you respond?', 'Trace it from the source order through warehouse and integration records, show where it stopped and why, then fix the cause.'],
      ['How do you run a conference room pilot?', 'Walk real end to end cases with users, log gaps with owners and repeat until the exceptions pass.'],
    ],
    links: [DOCS.sales, DOCS.integration],
  }),
}

/** What a scenario lesson adds to the run it already shows. */
const RUNS: Record<string, Partial<Depth>> = {
  o2c: entry({
    failures: [['Goods left and no invoice or ledger entry followed', 'A hand-over between packages was not run or failed.', 'Check release to Invoicing, then unposted integration transactions.']],
    traps: [['One order status shows the whole truth.', 'Sales, warehouse, invoicing and finance each keep their own status.']],
    senior: [['How would you monitor order to cash in LN?', 'Aged orders by next activity, holds by reason, delivered not invoiced, integration errors and overdue receivables.']],
    links: [DOCS.sales],
  }),
  'o2c-order': entry({
    failures: [['Approval waits for a customer confirmation nobody requested', 'Use Confirmation is set on the order terms and the step is manual.', 'List orders awaiting confirmation and set the term only where it is needed.']],
    traps: [['A direct delivery also creates a warehousing order.', 'It is never released to warehousing; a purchase order covers it.']],
    senior: [['When do you use direct delivery?', 'For bulky or rare items the supplier can send well, accepting less control over timing and packaging.']],
    links: [DOCS.sales],
  }),
  'o2c-holds': entry({
    failures: [['Released orders are held again the next day', 'A soft release was used and the credit check runs again.', 'Fix the credit cause, or use a firm release where policy allows.']],
    traps: [['Releasing one hold reason frees the order.', 'Every hold reason on the order must be released.']],
    senior: [['Who should be able to release holds?', 'Named roles by hold reason through user profiles, with limits and a log, never the person who took the order.']],
    links: [DOCS.holds],
  }),
  'o2c-delivery': entry({
    failures: [['A shipped order shows no cost of sales', 'The integration transaction has a mapping error.', 'Add the missing mapping, activate it and repost.']],
    traps: [['A backorder is a new sales order.', 'The open quantity stays with the original order line as a further delivery.']],
    senior: [['How do you set short shipment policy?', 'Per customer: ship what there is, wait, or cancel. Weigh freight cost against the promise made.']],
    links: [DOCS.outbound, DOCS.integration],
  }),
  'o2c-invoicing': entry({
    failures: [['A returned item is still charged to the customer', 'The return order was not released to Invoicing.', 'Release it and check returns received without credit notes each week.']],
    traps: [['A return is a change to the old order.', 'It is its own order with a return order type and negative quantities.']],
    senior: [['How do you keep returns honest?', 'Link each return to the original order, require receipt before credit unless approved, and report by reason.']],
    links: [DOCS.invoicing],
  }),
  'o2c-payment': entry({
    failures: [['Unallocated receipts grow', 'Customers pay without references.', 'Ask for references, use bank statement matching rules and clear the list daily.']],
    traps: [['A paid order leaves the active database by itself.', 'It has to be processed to history.']],
    senior: [['How do you treat small payment differences?', 'Set a tolerance for automatic write-off, post it to its own account and review who benefits.']],
  }),
  p2p: entry({
    failures: [['Invoices wait unapproved past due date', 'Matching differences have no owner.', 'Route differences to the buyer with a deadline.']],
    traps: [['Approving the order authorises payment.', 'The invoice is matched, approved and in many setups authorised separately.']],
    senior: [['Which reports run purchase to pay?', 'Open orders past date, received not invoiced, blocked invoices by reason and invoices due this week.']],
    links: [DOCS.purchase, DOCS.match],
  }),
  'p2p-order': entry({
    failures: [['Cost invoices bypass purchasing', 'Invoices without orders are easy to approve.', 'Limit them to defined cost types and report their share.']],
    traps: [['Every supplier invoice must be matched to an order.', 'A cost invoice without an order is approved and booked to accounts.']],
    senior: [['How do you reduce spend without orders?', 'Catalogs and contracts that make ordering easy, approval rules that bite and visible reporting.']],
    links: [DOCS.purchase],
  }),
  'p2p-receipt': entry({
    failures: [['The dock books the ordered quantity without counting', 'Speed matters more than accuracy there.', 'Count first, scan, and set a warning or block for over receipt.']],
    traps: [['An over delivery is always refused.', 'The setting decides: no message, warning or block.']],
    senior: [['Which over delivery setting do you choose?', 'Block for costly or regulated items, warn for ordinary ones, and tune tolerance by supplier record.']],
    links: [DOCS.inbound],
  }),
  'p2p-invoice': entry({
    failures: [['A clerk approves every difference to clear the list', 'Tolerances are too tight or nobody questions approvals.', 'Set realistic tolerances and authorisation limits and review approved differences by buyer.']],
    traps: [['Two matching procedures can be mixed on one invoice.', 'An invoice is matched either to orders or to receipts.']],
    senior: [['How do you prevent duplicate payment?', 'Unique supplier invoice numbers, one partner record per supplier and a check of equal amounts and dates before payment.']],
    links: [DOCS.match],
  }),
  'p2p-payment': entry({
    failures: [['A payment batch ends with errors', 'A supplier has no usable bank account.', 'Verify bank details before selection, and confirm changes through a second channel.']],
    traps: [['An approved invoice is always selected for payment.', 'It may still need authorisation and must fall in the selection.']],
    senior: [['Describe a safe payment run.', 'Select, create the advice, review exceptions, process with a second approver, then reconcile with the bank.']],
    links: [DOCS.payments],
  }),
  s2p: entry({
    failures: [['Agreed prices are not used', 'The contract is inactive or has no active price.', 'Activate after supplier confirmation and test that an order picks it up.']],
    traps: [['An accepted quotation is already a contract.', 'It can become an order, a price book entry or a contract, each with its own rules.']],
    senior: [['Order, price book or contract?', 'Order for a one time need, price book for a price without commitment, contract when quantity and period are agreed.']],
  }),
  's2p-request-for-quotation': entry({
    failures: [['Bids arrive too late to compare', 'The response date is short and nobody follows up.', 'Set realistic dates, remind before expiry and record declines as No Bid.']],
    traps: [['Only one response can be accepted.', 'The quantity can be shared between responses.']],
    senior: [['What keeps a quotation round fair?', 'Same information to all, fixed criteria, recorded negotiation and approval by someone other than the buyer.']],
  }),
  's2p-contract': entry({
    failures: [['Order lines are skipped with an error', 'They exceed the agreed maximum by more than allowed.', 'Raise the agreed quantity through a revision, not by ordering around the contract.']],
    traps: [['A contract is active once entered.', 'It needs an active price and, where required, supplier confirmation.']],
    senior: [['How do you manage price revisions?', 'A new revision with validity dates, approval and a check of open orders still at the old price.']],
  }),
  's2p-payment-and-review': entry({
    failures: [['A contract expires with most of it unused', 'Nobody watches consumption against time.', 'Review usage monthly and renegotiate or push demand to it early.']],
    traps: [['Approving a price difference corrects the contract.', 'It pays it once. The contract price stays.']],
    senior: [['How do you score a supplier from LN data?', 'Delivery dates and quantities, inspection results and invoice differences over a period, discussed with the supplier.']],
    links: [DOCS.match],
  }),
  r2r: entry({
    failures: [['The close is found broken on the last day', 'Errors in integration and banking were not worked daily.', 'Run the checks through the month.']],
    traps: [['The general ledger can be closed first.', 'The subledger periods have to be closed before it.']],
    senior: [['What is your month end order?', 'Finish logistics, post integration, clear errors, run depreciation and revaluation, reconcile, close subledgers, then the ledger.']],
    links: [DOCS.periods],
  }),
  'r2r-transactions': entry({
    failures: [['Entries are booked but missing from reports', 'Their batch is not finalised.', 'Finalise batches daily and list open ones before close.']],
    traps: [['A finalised entry can be changed.', 'It is reversed and entered again.']],
    senior: [['Posting fails on a blocked account. What do you check?', 'Why it was blocked, whether the mapping should use another account, and who may unblock it.']],
    links: [DOCS.integration],
  }),
  'r2r-closing-work': entry({
    failures: [['Goods received not invoiced does not agree', 'Someone posted to that account by hand.', 'Reverse the manual entry and block manual posting there.']],
    traps: [['An intercompany entry needs no setup in the other company.', 'The companies must be set up for it or the entry is refused.']],
    senior: [['How do you explain a currency difference to a manager?', 'The open invoice is owed in foreign money, so its value in home currency moves until paid.']],
  }),
  'r2r-closing': entry({
    failures: [['Late transactions keep arriving for a closed period', 'Logistics books after the cut-off.', 'Set and announce a cut-off and configure how late transactions are handled.']],
    traps: [['Provisional and final year end have the same effect.', 'Provisional can be repeated. The final close cannot be undone.']],
    senior: [['When would you reopen a period?', 'For a material error before reporting, with approval, a list of what changes and reports run again.']],
    links: [DOCS.year],
  }),
}

/** The beginner layer: one small pump maker, followed through each package with figures that add up. */
const BASICS: Record<string, Basics> = {
  sales: basics({
    plain: 'The Sales package of Infor LN records what a customer wants, at what price and by when. The sales order then tells the warehouse what to ship and tells Invoicing what to bill, so nobody types it twice.',
    picture: 'A workshop job board: each card says who asked, for what and by when, and moves on as work happens.',
    maps: [['The card', 'A sales order'], ['A line on the card', 'An order line'], ['Moving the card along', 'Order activities']],
    stops: 'A card moves when someone picks it up. Some LN activities run by themselves, depending on the order type.',
    title: 'A farm orders 4 water pumps',
    steps: [
      ['Enter', 'One line: 4 pumps at 250 each.', [['Quantity', '4'], ['Price', '250'], ['Amount', '1,000']]],
      ['Approve', 'The order is checked and approved. Had the farm been over its credit limit, it would be held here.'],
      ['Ship', 'The line is released to the warehouse, which picks and ships all 4.'],
      ['Bill', 'The delivered line is released to Invoicing: 1,000 plus illustrative tax of 210.', [['Net', '1,000'], ['Tax 21%', '210'], ['Invoice', '1,210']]],
    ],
    myths: [
      ['Entering the order reserves the money.', 'No money moves until invoice and payment.'],
      ['Sales ships the goods.', 'Sales asks. The Warehousing package does the physical work.'],
    ],
    remember: 'The sales order is the instruction that warehouse and invoicing both follow.',
  }),
  procurement: basics({
    plain: 'Procurement is how the company buys. Someone asks for material, a buyer orders it from a supplier, the warehouse receives it and Finance checks the supplier’s invoice against what was ordered and received.',
    picture: 'Ordering spare parts by phone and ticking the delivery note against your notes.',
    maps: [['Your notes of the call', 'A purchase order'], ['The delivery note', 'A receipt'], ['The bill', 'A supplier invoice']],
    stops: 'A company needs approval before the call, and can let the system create the bill itself from the receipt.',
    title: 'Buying 4 motors at 90',
    steps: [
      ['Order', 'The buyer orders 4 motors.', [['4 x 90', '360']]],
      ['Release', 'After approval the order is released, so the warehouse expects the delivery.'],
      ['Receive', '3 arrive today and 1 is a backorder.', [['Ordered', '4'], ['Received', '3'], ['Open', '1']]],
      ['Match', 'The supplier invoices 360. Only 270 matches what was received, so 90 waits.', [['Invoiced', '360'], ['Matched 3 x 90', '270'], ['Unmatched', '90']]],
    ],
    myths: [
      ['The invoice proves the goods came.', 'The receipt proves that. The invoice is compared with it.'],
      ['A purchase requisition obliges the supplier.', 'It never leaves the company.'],
    ],
    remember: 'Pay for what you ordered and actually received.',
  }),
  service: basics({
    plain: 'The Service package looks after products once they are with the customer: it knows what is installed where, takes problem calls, sends technicians or receives goods back for repair, and decides what the customer pays.',
    picture: 'A boiler firm that knows your model, books a visit and checks your guarantee first.',
    maps: [['Your model and address', 'Installed base'], ['Your phone call', 'A service call'], ['The visit slip', 'A service order']],
    stops: 'Some repairs happen back at the factory, which runs on another kind of order.',
    title: 'A pump on a farm stops',
    steps: [
      ['Call', 'The farm reports pump serial P-204 not running.'],
      ['Check', 'It is 8 months old under a 12 month parts guarantee.', [['Age', '8 months'], ['Guarantee', '12 months on parts']]],
      ['Visit', 'A technician spends 1.5 hours and fits a seal costing 20.'],
      ['Charge', 'Labour at an illustrative 60 per hour is billed. The seal is covered.', [['Labour 1.5 x 60', '90 billed'], ['Seal', '20, our cost']]],
    ],
    myths: [
      ['A guarantee means everything is free.', 'Cover is for what the terms say, such as parts only.'],
      ['The call is the work order.', 'It records the problem; an order plans the work.'],
    ],
    remember: 'Know what is installed, then you know what you owe the customer.',
    first: ['infor/sales'],
  }),
  warehousing: basics({
    plain: 'Warehousing is the package that knows where stock is and moves it. Sales, purchasing and production do not move goods themselves; they send a warehousing order that says what must come in or go out.',
    picture: 'A cloakroom: every coat has a peg number, and nothing leaves without a ticket.',
    maps: [['The peg', 'A location'], ['The ticket', 'A warehousing order'], ['Handing over the coat', 'Shipment']],
    stops: 'Warehouse goods can be identical, split across places, held for inspection or tracked by lot.',
    title: 'Receive motors, ship pumps',
    steps: [
      ['Expect', 'A purchase order announces 4 motors.'],
      ['Receive and put away', '4 arrive and go to shelf M1.', [['Motors before', '1'], ['Received', '4'], ['Motors after', '5']]],
      ['Advise and pick', 'A sales order needs 4 pumps from shelf F2. The system advises where to take them.'],
      ['Confirm shipment', 'The truck leaves and stock falls.', [['Pumps before', '6'], ['Shipped', '4'], ['Pumps after', '2']]],
    ],
    myths: [
      ['A receipt means the stock can be used at once.', 'It may still wait for inspection or put away.'],
      ['Sales changes the stock.', 'Stock changes when the warehouse confirms.'],
    ],
    remember: 'Goods move only on a warehousing order, and stock changes when it is confirmed.',
  }),
  planning: basics({
    plain: 'Enterprise Planning looks at what will be needed and what is already there, and proposes what to make, buy or move, with dates. The proposals are planned orders, which a planner can check before they become real.',
    picture: 'Looking at next week’s calendar and fridge to draft a shopping list you can still edit.',
    maps: [['The calendar', 'Demand'], ['The fridge', 'Stock'], ['The draft list', 'Planned orders']],
    stops: 'Deliveries take weeks, so the list has to be dated backwards from the day of need.',
    title: 'Motors for 20 pumps',
    steps: [
      ['Demand', '20 pumps are due in week 8, one motor each.'],
      ['Net', 'There are 5 motors and 4 on order.', [['Need', '20'], ['Stock', '5'], ['On order', '4'], ['Short', '11']]],
      ['Date it', 'Motors take 3 weeks, so the order must go out in week 5.', [['Needed', 'Week 8'], ['Lead time', '3 weeks'], ['Order by', 'Week 5']]],
      ['Transfer', 'The planner accepts 11 and it becomes a purchase order.'],
    ],
    myths: [
      ['The system buys on its own as soon as it plans.', 'A proposal becomes an order only when transferred.'],
      ['Planning fixes late suppliers.', 'It uses the lead times it is given.'],
    ],
    remember: 'Need minus supply, placed early enough.',
    first: ['infor/manufacturing'],
  }),
  freight: basics({
    plain: 'The Freight package plans how goods get to the customer: which order lines ride together, which carrier drives and what it costs. A load is one trip’s worth of goods.',
    picture: 'Packing several friends’ parcels into one car trip.',
    maps: [['The parcels', 'Freight order lines'], ['The car trip', 'A load'], ['Petrol money', 'Freight cost']],
    stops: 'Carriers charge by weight, distance and contract, and have their own limits and cut-off times.',
    title: 'Two orders going north',
    steps: [
      ['Collect', 'One order weighs 300 kg, another 500 kg.'],
      ['Build a load', 'A truck takes 1,000 kg.', [['300 + 500', '800 kg'], ['Capacity', '1,000 kg'], ['Fill', '80%']]],
      ['Choose', 'One trip costs 240 against two of 160.', [['Separate', '320'], ['Together', '240'], ['Saved', '80']]],
      ['Invoice', 'The carrier bills 240, checked against the planned figure.'],
    ],
    myths: [
      ['Freight is only the carrier’s price list.', 'It also decides grouping, dates and routes.'],
      ['Cheapest is the default goal.', 'The plan can aim for fastest or shortest instead.'],
    ],
    remember: 'Group what goes the same way, then compare cost.',
    first: ['infor/warehousing'],
  }),
  quality: basics({
    plain: 'Quality checks goods before they are trusted. It can hold a receipt or a production step until someone measures, records and decides. Goods that fail get a report saying what will happen to them.',
    picture: 'A baker breaking one roll from the tray to see that it is cooked.',
    maps: [['The one roll', 'A sample'], ['Looking inside', 'Test results'], ['Binning a bad tray', 'A disposition']],
    stops: 'A factory must keep the evidence and can return the goods to whoever made them.',
    title: '50 seals arrive',
    steps: [
      ['Hold', 'The receipt creates an inspection order; the seals are not yet usable.'],
      ['Test', 'The plan measures 8. One is too thin.', [['Sample', '8'], ['Failed', '1']]],
      ['Report', 'A non-conforming material report is opened for the lot.'],
      ['Decide', 'All 50 are checked: 45 are accepted and 5 go back.', [['Accepted', '45'], ['Return to vendor', '5']]],
    ],
    myths: [
      ['Rejecting means throwing away.', 'Rework, return or use with approval are also choices.'],
      ['Testing everything is normal.', 'Sampling is usual, with the size set by the plan.'],
    ],
    remember: 'No decision, no use.',
    first: ['infor/warehousing'],
  }),
  nexus: basics({
    plain: 'Infor Nexus is a shared online network where a company, its suppliers, its freight firms and banks see the same orders and shipments. It is for partners outside your own walls.',
    picture: 'A shared parcel tracking page that the sender, driver and receiver all read.',
    maps: [['The tracking page', 'The network'], ['Delivery estimate', 'Predicted arrival'], ['The people reading', 'Trading partners']],
    stops: 'The network carries documents both ways, not only a status.',
    title: 'Motors crossing the sea',
    steps: [
      ['Order shared', 'The order for 100 motors appears to the supplier.'],
      ['Confirm', 'The supplier confirms 100 for 1 June.', [['Ordered', '100'], ['Confirmed', '100']]],
      ['Track', 'A port delay moves the arrival.', [['Planned', '1 June'], ['Predicted', '9 June'], ['Late by', '8 days']]],
      ['React', 'Planning moves the production order or air freights 20 motors.'],
    ],
    myths: [
      ['It replaces the ERP.', 'Orders and stock still live in the ERP.'],
      ['Seeing a delay solves it.', 'It buys time to act.'],
    ],
    remember: 'One shared view with outside partners, so surprises arrive early.',
    first: ['infor/procurement'],
  }),
  manufacturing: basics({
    plain: 'Manufacturing turns parts into products. The bill of material lists the parts, the routing lists the steps, and a production order says how many to make. Reporting work tells the system what was used and finished.',
    picture: 'A baking day: recipe, steps and a note of what you actually used.',
    maps: [['The recipe list', 'Bill of material'], ['The steps', 'Routing'], ['Today’s batch', 'A production order']],
    stops: 'A factory counts cost per batch and runs many batches across shared machines.',
    title: 'Make 10 pumps',
    steps: [
      ['Order', 'A production order for 10 pumps lists 10 motors and 10 housings.'],
      ['Issue', 'The warehouse hands over the parts.', [['Motors 10 x 90', '900'], ['Housings 10 x 40', '400'], ['Material', '1,300']]],
      ['Work', 'Assembly takes 5 hours at an illustrative 40.', [['Labour', '200'], ['Total cost', '1,500']]],
      ['Report', '10 good pumps go to stock at 150 each.', [['1,500 / 10', '150 per pump']]],
    ],
    myths: [
      ['Releasing the order produces stock.', 'Stock appears when finished quantities are reported.'],
      ['The bill is exactly what gets used.', 'Scrap and substitutions happen and must be reported.'],
    ],
    remember: 'Recipe, order, issue, report: then you know what a product cost.',
    first: ['infor/common'],
  }),
  project: basics({
    plain: 'The Project package manages one-off jobs that have a budget and an end, such as designing and installing a pumping station. It gathers every cost of the job in one place and bills the customer as agreed.',
    picture: 'A folder for one house extension with the quote, every receipt and the stage payments.',
    maps: [['The folder', 'The project'], ['Sections in it', 'Elements and activities'], ['Stage payments', 'Instalments']],
    stops: 'Company projects pull costs in automatically from purchasing, production and hours.',
    title: 'A pumping station sold for 20,000',
    steps: [
      ['Budget', 'Cost is estimated at 16,000.', [['Price', '20,000'], ['Budget', '16,000'], ['Planned margin', '4,000']]],
      ['Collect', 'Purchases 9,000 and hours 5,000 are booked so far.', [['Actual', '14,000']]],
      ['Forecast', '3,000 of work remains, so the job will cost 17,000.', [['14,000 + 3,000', '17,000'], ['New margin', '3,000']]],
      ['Bill', 'An instalment of 8,000 is invoiced at delivery of the pumps.'],
    ],
    myths: [
      ['Under budget so far means under budget.', 'What matters is actual plus what is still to come.'],
      ['Invoices follow cost automatically.', 'They follow the agreed billing method.'],
    ],
    remember: 'Watch the estimate at completion, not only the spend.',
  }),
  common: basics({
    plain: 'Common data is the address book and parts catalogue of LN. Items and business partners are described once, and every package reads them. A business partner is any company you sell to or buy from.',
    picture: 'One family contact list instead of a list on each phone.',
    maps: [['A contact', 'A business partner'], ['Labels such as doctor or plumber', 'Partner roles'], ['A product entry', 'An item']],
    stops: 'Each package keeps extra fields of its own on top of the shared record.',
    title: 'Set up a new customer and a pump',
    steps: [
      ['Partner', 'Greenfield Farms is created once.'],
      ['Roles', 'It gets buying, delivery and paying roles.', [['Sold-to', 'Farm office'], ['Ship-to', 'North field'], ['Pay-by', 'Parent cooperative']]],
      ['Item', 'Pump P10 gets general data, then sales and warehouse data.', { pieces: ['General: unit, group', 'Sales: price', 'Warehouse: handling'] }],
      ['Use', 'An order picks all this up without retyping.'],
    ],
    myths: [
      ['One company needs one address.', 'Orders, deliveries and payments can go to different places.'],
      ['Creating the item is enough to sell it.', 'Sales data is needed too.'],
    ],
    remember: 'Describe things once, carefully, and every package benefits.',
  }),
  people: basics({
    plain: 'The People package records who worked how long on what. Those hours become cost on orders, service jobs and projects, so the company knows what a job really took.',
    picture: 'A timesheet where each line says which job the hours were for.',
    maps: [['The timesheet', 'Hours entry'], ['Job number', 'Order or project'], ['Boss’s initials', 'Approval']],
    stops: 'The system also turns hours into money using set rates and posts it to the books.',
    title: 'A week of one assembler',
    steps: [
      ['Enter', '30 hours on production, 6 on a service visit, 4 on general tasks.', { bar: { total: 40, unit: 'hours', parts: [{ label: 'Production', value: 30 }, { label: 'Service', value: 6 }, { label: 'General', value: 4 }] } }],
      ['Approve', 'The supervisor checks and approves.'],
      ['Process', 'At an illustrative 40 per hour, cost lands on each job.', [['Production', '1,200'], ['Service', '240'], ['General', '160']]],
      ['Read', 'The service job now shows its 240 of labour.'],
    ],
    myths: [
      ['It is for paying wages.', 'Here it is about costing work. Payroll is another matter.'],
      ['Entered means counted.', 'Approval and processing come first.'],
    ],
    remember: 'Time booked to the right job is what makes job costs true.',
  }),
  odm: basics({
    plain: 'Object Data Management keeps drawings, specifications and engineering changes in order. Each document has revisions, numbered versions, so everyone can tell which one is valid.',
    picture: 'Keeping every signed version of a house plan and marking which the builder must use.',
    maps: [['A version of the plan', 'A revision'], ['The signature', 'Approval'], ['The builder’s copy', 'The released revision']],
    stops: 'Here, orders and parts lists are linked to the revision, so a change touches production too.',
    title: 'Change a pump shaft',
    steps: [
      ['Problem', 'Shafts wear early.'],
      ['Request', 'A change is raised against the shaft drawing.', [['Now', 'Revision A'], ['Proposed', 'Revision B']]],
      ['Approve', 'Engineering and quality agree a harder steel.'],
      ['Release', 'From 1 May orders use B; 12 old shafts are used up first.', [['Old stock', '12'], ['Switch', '1 May']]],
    ],
    myths: [
      ['The newest file is the one to use.', 'The released revision is, which may be older than a draft.'],
      ['Changing a drawing changes the parts in stock.', 'Stock stays as made; the plan for it must be decided.'],
    ],
    remember: 'One valid revision, and a record of why it changed.',
  }),
  'factory-track': basics({
    plain: 'Factory Track puts barcode scanners and time clocks on the floor. A scan records a movement or finished work at the moment it happens and sends it to LN, instead of someone typing it later.',
    picture: 'The checkout scanner in a supermarket: beep, and the count changes.',
    maps: [['The beep', 'A scan'], ['The barcode', 'Item, location or order label'], ['The till total', 'LN stock and orders']],
    stops: 'A shop sells; a factory also receives, moves, builds and times work.',
    title: 'Issue motors to a job',
    steps: [
      ['Scan the order', 'The worker scans production order 501.'],
      ['Scan the shelf and item', 'Shelf M1, motor.', { pieces: ['Order 501', 'Location M1', 'Item MOTOR', 'Qty 10'] }],
      ['Check', 'The system accepts 10 because the order asks for 10. An 11th would be questioned.', [['Asked', '10'], ['Scanned', '10']]],
      ['Update', 'LN stock falls at once.', [['Before', '14'], ['After', '4']]],
    ],
    myths: [
      ['Scanning makes data correct.', 'It stops typing errors, not wrong labels or wrong actions.'],
      ['It is a separate stock system.', 'LN stays the record.'],
    ],
    remember: 'Record the work where and when it happens.',
    first: ['infor/warehousing'],
  }),
  plm: basics({
    plain: 'PLM stands for product lifecycle management. Infor’s PLM holds the engineers’ design files and product structures, manages changes to them and hands the approved result to the ERP for buying and building.',
    picture: 'An architect’s studio that sends builders only the approved set of plans.',
    maps: [['The studio’s drawings', 'CAD files'], ['The materials list', 'Product structure'], ['Sending the set', 'Release to ERP']],
    stops: 'Designs keep changing while the factory is already building from them.',
    title: 'A new pump model',
    steps: [
      ['Draw', 'Engineers model the pump in CAD.'],
      ['Structure', 'The parts appear as a tree.', { pieces: ['Pump', '1 motor', '1 housing', '4 bolts', '2 seals'] }],
      ['Approve', 'A review passes the design.'],
      ['Hand over', 'LN receives the item and its parts and can cost and order them.', [['Part lines', '4'], ['Pieces per pump', '8']]],
    ],
    myths: [
      ['It is just a file server.', 'It knows relations, versions and approvals.'],
      ['The ERP designs products.', 'It plans and accounts for what engineering released.'],
    ],
    remember: 'Design and approve on one side, build from it on the other.',
    first: ['infor/odm'],
  }),
  financials: basics({
    plain: 'Financials keeps the money records in LN: the ledger of all accounts, what customers owe, what is owed to suppliers, cash and machines. Events from the warehouse arrive here through a translation step.',
    picture: 'A bookkeeper who receives slips from every department and decides which page each goes on.',
    maps: [['The slips', 'Integration transactions'], ['Choosing the page', 'Mapping'], ['Writing it in', 'Posting']],
    stops: 'LN does this by rules, and a slip no rule covers waits until someone fixes the rule.',
    title: 'A pump leaves the warehouse',
    steps: [
      ['Event', 'One pump costing 150 is issued for a sale.'],
      ['Log', 'LN records an integration transaction, not yet in the ledger.', [['Event', 'Sales issue'], ['Value', '150']]],
      ['Map and post', 'The rules pick the accounts.', [['Debit cost of goods sold', '150'], ['Credit inventory', '150']]],
      ['Finalise', 'The journal is finalised and now shows in reports.'],
    ],
    myths: [
      ['Warehouse staff post to the ledger.', 'They move goods. Rules create the entries.'],
      ['Finance sees it the same second.', 'Only after posting and finalising.'],
    ],
    remember: 'Logistics logs the event, mapping chooses accounts, posting books it.',
  }),
  invoicing: basics({
    plain: 'Invoicing is the one place that writes bills to customers, whether they come from a sale, a repair or a project. It groups what is due, prints the invoice and records that the customer now owes money.',
    picture: 'A café putting all drinks of a table on one bill.',
    maps: [['The orders on the tab', 'Released lines'], ['Adding up', 'Composing'], ['Writing it in the debt book', 'Posting']],
    stops: 'A company may bill weekly or monthly and must follow tax rules on the invoice.',
    title: 'Two deliveries, one invoice',
    steps: [
      ['Collect', 'Monday’s delivery is 1,000 and Thursday’s 250.'],
      ['Compose', 'The farm agreed a weekly invoice.', [['1,000 + 250', '1,250'], ['Tax 21% (illustrative)', '262.50'], ['Total', '1,512.50']]],
      ['Print and send', 'One document lists both deliveries.'],
      ['Post', 'The farm now owes it.', [['Debit receivable', '1,512.50'], ['Credit revenue', '1,250'], ['Credit tax', '262.50']]],
    ],
    myths: [
      ['The sales department writes invoices.', 'Sales releases lines. Invoicing makes the invoice.'],
      ['Sending it records it.', 'Posting records the debt.'],
    ],
    remember: 'Release, compose, print, post.',
    first: ['infor/sales'],
  }),
  tools: basics({
    plain: 'LN Tools is the machinery underneath: it sets up the companies, decides which user may open which screen, runs long jobs at night and provides the means to add your own changes safely.',
    picture: 'The building services of an office: keys, night cleaners and permission to put up shelves.',
    maps: [['The keys', 'Roles and authorisations'], ['Night shift', 'Batch jobs'], ['Added shelves', 'Extensions']],
    stops: 'Office shelves do not break at a software upgrade; badly made changes can.',
    title: 'A new warehouse clerk',
    steps: [
      ['User', 'An account is created for the clerk.'],
      ['Role', 'The role Warehouse clerk grants the screens of the job.', { pieces: ['Receive goods', 'Pick', 'Count stock'] }],
      ['Activate', 'The change is converted so the running system knows it.'],
      ['Test', 'The clerk can receive but cannot change prices.', [['Receive', 'Allowed'], ['Change price', 'Refused']]],
    ],
    myths: [
      ['It is only for programmers.', 'Administrators use it daily for users and jobs.'],
      ['Changing standard code is the normal way to customise.', 'Extensions are preferred so upgrades stay manageable.'],
    ],
    remember: 'Right people, right screens, changes kept separate.',
  }),
  agents: basics({
    plain: 'An AI agent is a program that takes a request in plain words and chooses the steps to fulfil it, using tools it has been given. Infor offers ready agents for certain roles and industries, inside its assistant.',
    picture: 'An assistant who can look things up and draft, but brings the letter to you for signature.',
    maps: [['Asking the assistant', 'A prompt'], ['Their access card', 'Permissions'], ['Your signature', 'Confirmation']],
    stops: 'An assistant asks when unsure. A model may guess and sound sure.',
    title: 'Chase late motor orders',
    steps: [
      ['Ask', 'The buyer asks: what is late from motor suppliers?'],
      ['Look up', 'The agent reads open purchase orders.', [['PO 71', '5 days late, 10 motors'], ['PO 74', '1 day late, 4 motors']]],
      ['Draft', 'It writes a reminder for the first.'],
      ['Confirm', 'The buyer edits one line and sends it.'],
    ],
    myths: [
      ['The agent understands the business like a person.', 'It works from data and instructions it is given.'],
      ['More autonomy is always better.', 'Writes without review can spread mistakes fast.'],
    ],
    remember: 'Let it gather and draft; keep a person on decisions.',
  }),
  ion: basics({
    plain: 'ION is the post office between Infor applications and others. One system sends a standard message about something, such as a shipment, and ION delivers it to whoever subscribed.',
    picture: 'Mail sorting: letters in a standard envelope go to every subscriber of the newsletter.',
    maps: [['The envelope format', 'A BOD'], ['The sorting route', 'A data flow'], ['A mailbox', 'A connection point']],
    stops: 'ION can also start approvals and alerts, which a post office does not.',
    title: 'A shipment is announced',
    steps: [
      ['Send', 'LN publishes a message about shipment 88.', [['Verb', 'Sync'], ['Noun', 'Shipment'], ['Id', '88']]],
      ['Route', 'The data flow has two subscribers.', { pieces: ['Carrier portal', 'Data Lake'] }],
      ['Receive', 'Each takes the fields it needs.'],
      ['Check', 'The monitor shows delivered to both, or an error to resend.'],
    ],
    myths: [
      ['ION is a database.', 'It moves messages; data lives in the applications and the lake.'],
      ['Connecting once is enough.', 'Flows need owners and monitoring.'],
    ],
    remember: 'Publish a standard message once, deliver it where it is needed.',
  }),
  api: basics({
    plain: 'An API is a door through which another program asks for data or an action. The ION API Gateway is one guarded door for Infor’s APIs: it checks who is knocking, then passes the request on.',
    picture: 'A reception desk that checks a visitor pass before calling the right office.',
    maps: [['The visitor pass', 'An access token'], ['Reception', 'The gateway'], ['The office', 'The LN service behind it']],
    stops: 'A pass expires after a set time and must be renewed by the program itself.',
    title: 'A web portal asks for an order',
    steps: [
      ['Get a pass', 'The portal presents its id and secret and receives a token.', [['Token life', '2 hours by default']]],
      ['Ask', 'It requests sales order 1001 with the token.'],
      ['Check', 'The gateway accepts the token and forwards the call.'],
      ['Answer', 'LN returns the order: 4 pumps, 1,000. With no valid token it would get 401, meaning not allowed.', [['Valid token', '200 and data'], ['Expired token', '401']]],
    ],
    myths: [
      ['An API call is like opening the database.', 'It can do only what the service and the account allow.'],
      ['The secret can sit in web page code.', 'Anyone could read it there.'],
    ],
    remember: 'Identify, get a token, call, and protect the secret.',
    first: ['infor/ion'],
  }),
  datafabric: basics({
    plain: 'The Data Lake is a large store that keeps copies of business records for analysis, so reports do not burden LN. Changes are added as new versions rather than written over old ones.',
    picture: 'A box of dated photographs: a new photo is added, the old ones stay.',
    maps: [['A photo', 'A variation of a record'], ['Looking at the latest', 'The default query'], ['The box', 'The lake']],
    stops: 'A query can show only the latest, so old versions are invisible unless asked for.',
    title: 'An order changes twice',
    steps: [
      ['Created', 'Order 1001 arrives with quantity 4.', [['Variation 1', 'qty 4']]],
      ['Changed', 'The customer raises it to 6, then 5.', { pieces: ['v1: 4', 'v2: 6', 'v3: 5'] }],
      ['Query', 'A normal query returns one row with quantity 5.', [['Rows stored', '3'], ['Rows returned', '1']]],
      ['History', 'With other options the earlier values can be studied.'],
    ],
    myths: [
      ['The lake is the live database.', 'It is a copy that follows the applications.'],
      ['Three versions means three orders.', 'They are one record at three moments.'],
    ],
    remember: 'Copies with history; the query picks which version you see.',
    first: ['infor/ion'],
  }),
  birst: basics({
    plain: 'Birst turns stored data into dashboards. Someone defines what each number means once, and users then look at it by month, site or customer without writing queries.',
    picture: 'A sports scoreboard built from the referee’s notes.',
    maps: [['The notes', 'Loaded data'], ['The scoring rules', 'The data model'], ['The board', 'A dashboard']],
    stops: 'A scoreboard is live; a dashboard is as fresh as its last load.',
    title: 'On time delivery',
    steps: [
      ['Data', '20 lines shipped last week.'],
      ['Define', 'On time means shipped on or before the promised date.'],
      ['Count', '17 met it.', [['On time', '17'], ['Total', '20'], ['Rate', '85%']]],
      ['Explore', 'Filtering by item shows 3 late lines were all motors.'],
    ],
    myths: [
      ['A KPI has one obvious meaning.', 'Requested date and promised date give different rates.'],
      ['Dashboards improve performance.', 'Actions taken from them do.'],
    ],
    remember: 'Define the measure before drawing it.',
    first: ['infor/datafabric'],
  }),
  mongoose: basics({
    plain: 'Mongoose is a tool for building small apps with forms and little code. They sit outside LN and talk to it through its interfaces, so LN itself stays unchanged.',
    picture: 'Adding a shed beside the house instead of rebuilding a room.',
    maps: [['The shed', 'A custom app'], ['The path to the house', 'An API or message'], ['The house', 'LN']],
    stops: 'The shed needs its own care, and the path can break when the house changes.',
    title: 'A delivery check app',
    steps: [
      ['Need', 'Drivers must record dents at unloading.'],
      ['Build', 'A form with shipment number, photo and note.', { pieces: ['Shipment', 'Photo', 'Damaged qty', 'Note'] }],
      ['Read', 'It gets shipment 88 from LN through an interface.', [['Shipped', '4'], ['Damaged', '1']]],
      ['Return', 'The damage is sent back so a claim can start.'],
    ],
    myths: [
      ['Low code apps maintain themselves.', 'They need owners, tests and updates.'],
      ['It edits LN tables directly.', 'It should go through interfaces that apply LN’s rules.'],
    ],
    remember: 'Extend beside, connect through the front door.',
    first: ['infor/api'],
  }),
  idm: basics({
    plain: 'Document Management keeps files such as invoices and certificates with a few describing fields and a link to the business record, so they can be found from the order and not from someone’s folder.',
    picture: 'A filing cabinet where every paper has a label and a note of which job it belongs to.',
    maps: [['The label', 'Attributes'], ['The job note', 'A link to a record'], ['Old versions in the back', 'Version history']],
    stops: 'It also controls who may see each kind of paper and for how long it is kept.',
    title: 'A pressure certificate',
    steps: [
      ['Add', 'The supplier’s certificate is uploaded.'],
      ['Describe', 'Type and keys are recorded.', [['Type', 'Certificate'], ['Item', 'Pump P10'], ['Lot', 'L-42']]],
      ['Link', 'It hangs on the purchase receipt.'],
      ['Find', 'A customer asks about lot L-42 a year later and it is found in seconds.'],
    ],
    myths: [
      ['A shared drive does the same.', 'It lacks enforced attributes, links and retention.'],
      ['Stored means findable.', 'Without the right fields it is lost.'],
    ],
    remember: 'Label at entry, link to the record.',
  }),
  portal: basics({
    plain: 'Infor OS Portal, known as Ming.le, is the front door: you sign in once and reach LN and other applications from one page. Security there decides who gets in; LN roles decide what they can do inside.',
    picture: 'One key for the building, different keys for the rooms.',
    maps: [['The building key', 'Single sign-on'], ['The lobby', 'The portal home page'], ['Room keys', 'LN roles']],
    stops: 'Accounts must be removed when people leave, which keys do not do for themselves.',
    title: 'A planner signs in',
    steps: [
      ['Sign in', 'The company account is used; no second password.'],
      ['Land', 'The home page shows the planner’s widgets.', { pieces: ['Late orders', 'Planned orders', 'Inbox'] }],
      ['Open LN', 'A planning screen opens with the same identity.'],
      ['Limits', 'Payment screens are not available.', [['Planning', 'Allowed'], ['Payments', 'No role']]],
    ],
    myths: [
      ['Being able to sign in means being able to work.', 'The application role is needed as well.'],
      ['Single sign-on is less safe by nature.', 'It is safer when backed by strong sign-in and prompt removal.'],
    ],
    remember: 'The portal knows who you are, LN knows what you may do.',
  }),
  questions: basics({
    plain: 'These questions put you in a company using Infor LN and ask what happens next or why something failed. Good answers name the order, the activity or status it is in, and the package that has to act.',
    picture: 'Tracing a lost parcel depot by depot.',
    maps: [['The depots', 'Packages'], ['Scans', 'Statuses and records'], ['The missing scan', 'The failed hand-over']],
    stops: 'A parcel has one route. An LN order type can change the route itself.',
    title: 'Why is there no invoice?',
    steps: [
      ['Symptom', 'A farm received 4 pumps but no bill.'],
      ['Walk the chain', 'Check each package in turn.', { pieces: ['Order approved', 'Warehouse shipped', 'Release to Invoicing: missing', 'Invoice: none'] }],
      ['Cause', 'The delivered line was never released to Invoicing.'],
      ['Fix and prevent', 'Release it, then run the release as a job and review delivered but unreleased lines.'],
    ],
    myths: [
      ['The answer is always a session code.', 'The reasoning about flow and status is what counts.'],
      ['One package holds the whole story.', 'Sales, warehouse, invoicing and finance each hold part.'],
    ],
    remember: 'Follow the order from package to package until it stops.',
    first: ['infor/sales', 'infor/warehousing', 'infor/financials'],
  }),
  o2c: basics({
    plain: 'Order to cash in LN runs from the customer’s order to the money in the bank, through four packages: Sales, Warehousing, Invoicing and Financials. Each finishes its part and releases the work to the next.',
    picture: 'A relay race where the baton is the order.',
    maps: [['The baton', 'Order data'], ['Each runner', 'A package'], ['A dropped baton', 'A release or posting not done']],
    stops: 'Several runners can carry at once, as when part of an order ships while the rest waits.',
    title: 'Four pumps to a farm',
    steps: [
      ['Sales', 'Order for 4 x 250 is approved.', [['Order value', '1,000']]],
      ['Warehousing', 'They ship. Their cost leaves stock.', [['Debit cost of goods sold', '600'], ['Credit inventory', '600']]],
      ['Invoicing', 'With illustrative tax of 210 the farm owes 1,210.', [['Debit receivable', '1,210'], ['Credit revenue', '1,000'], ['Credit tax', '210']]],
      ['Financials', 'The payment arrives and closes the open item.', [['Debit bank', '1,210'], ['Credit receivable', '1,210']]],
    ],
    myths: [
      ['It is one transaction from start to end.', 'It is a chain of records, each with its own status.'],
      ['Delivery and revenue always post on one day.', 'Revenue comes with invoicing, which can be later.'],
    ],
    remember: 'Order, ship, invoice, collect, with a release between each.',
  }),
  p2p: basics({
    plain: 'Purchase to pay in LN starts with a purchase order and ends when the supplier is paid. The key check is matching: the invoice is compared with the order or with what the warehouse actually received.',
    picture: 'Paying a builder only for the windows that were fitted.',
    maps: [['The agreed quote', 'Purchase order'], ['Fitted windows', 'Receipts'], ['His bill', 'Supplier invoice']],
    stops: 'Payment also needs approval and goes out in batches, not one by one.',
    title: 'Five housings at 40',
    steps: [
      ['Order', 'The buyer orders and releases 5 housings.', [['5 x 40', '200']]],
      ['Receive', 'All 5 arrive and are put away.'],
      ['Match', 'Invoice 200 plus illustrative tax 42 matches the receipt and is approved.', [['Goods', '200'], ['Tax', '42'], ['Payable', '242']]],
      ['Pay', 'The next batch pays 242.', [['Debit payable', '242'], ['Credit bank', '242']]],
    ],
    myths: [
      ['Approved means paid.', 'It still waits for selection, and sometimes authorisation.'],
      ['A price difference is paid automatically.', 'Beyond tolerance somebody must approve it.'],
    ],
    remember: 'Order, receive, match, approve, pay.',
  }),
  s2p: basics({
    plain: 'Source to pay adds the choosing of a supplier in front of buying. LN asks suppliers for quotations, turns the chosen answer into a contract or order, then buys against it and reviews how it went.',
    picture: 'Getting quotes for window cleaning, agreeing a yearly price, then booking visits.',
    maps: [['Asking around', 'Request for quotation'], ['Yearly price', 'Contract'], ['Each visit', 'Purchase order']],
    stops: 'A company compares many criteria and must record why it chose.',
    title: 'A year of seals',
    steps: [
      ['Request', 'Two suppliers quote for 1,000 seals.', [['North Ltd', '2.10'], ['South Ltd', '1.90']]],
      ['Accept', 'South wins and the answer becomes a contract.'],
      ['Order', '200 seals are ordered at the contract price.', [['200 x 1.90', '380']]],
      ['Review', 'After a year 900 of 1,000 were ordered.', [['Used', '90%']]],
    ],
    myths: [
      ['The lowest quotation is always accepted.', 'The buyer can weigh more and can split the quantity.'],
      ['A contract orders goods.', 'Orders do. The contract supplies the terms.'],
    ],
    remember: 'Ask, choose, contract, order, review.',
    first: ['infor/p2p'],
  }),
  r2r: basics({
    plain: 'Record to report is the month end of LN. Logistic events are posted to the ledger, extra entries are made, balances are compared, periods are closed and the figures are reported.',
    picture: 'Tidying and counting the workshop before writing the monthly report.',
    maps: [['Putting tools back', 'Clearing errors'], ['Counting', 'Reconciliation'], ['Locking the door', 'Closing periods']],
    stops: 'The door can be reopened once or twice; a final year end cannot.',
    title: 'Month end at the pump maker',
    steps: [
      ['Post', 'Sales of 1,000 and cost of 600 are in the ledger.', [['Revenue', '1,000'], ['Cost', '600']]],
      ['Add', 'Depreciation of a lathe, 50, is run.', [['Debit depreciation', '50'], ['Credit accumulated depreciation', '50']]],
      ['Reconcile', 'Stock value in Warehousing and in the ledger agree.'],
      ['Close', 'Subledgers close, then the ledger. Profit for the month is 350.', [['1,000 - 600 - 50', '350']]],
    ],
    myths: [
      ['Running the close creates the numbers.', 'It locks numbers that postings created.'],
      ['Depreciation happens by itself.', 'A run has to be made for the period.'],
    ],
    remember: 'Post, adjust, reconcile, close, report.',
    first: ['infor/financials'],
  }),
}

export const DEPTH: Record<string, Partial<Depth>> = Object.fromEntries(
  [...Object.entries(MODULES), ...Object.entries(RUNS)].map(([id, d]) => [`infor/${id}`, d]),
)
for (const [id, b] of Object.entries(BASICS)) DEPTH[`infor/${id}`] = { ...DEPTH[`infor/${id}`], basics: b }
