import type { Basics, Depth, ExampleStep, Link } from '../types'

/**
 * SAP modules in depth. A document, table or transaction is named only where an
 * SAP page confirms it. S/4HANA is meant unless ECC is named.
 */

type Extra = [string, string][] | Pick<ExampleStep, 'pieces' | 'bar'>

/** The beginner layer in rows. A third cell of pairs is what the step shows; pieces or a bar come as an object. */
export function basics(b: {
  plain: string
  picture: string
  maps: [there: string, here: string][]
  stops: string
  title: string
  steps: [title: string, text: string, extra?: Extra][]
  myths: [myth: string, truth: string][]
  remember: string
  first?: string[]
}): Basics {
  return {
    plain: b.plain,
    like: { picture: b.picture, maps: b.maps, stops: b.stops },
    example: {
      title: b.title,
      steps: b.steps.map(([title, text, extra]) => ({ title, text, ...(Array.isArray(extra) ? { shows: extra } : extra) })),
    },
    myths: b.myths.map(([myth, truth]) => ({ myth, truth })),
    remember: b.remember,
    ...(b.first && { first: b.first }),
  }
}

const L = 'https://learning.sap.com/courses'
export const link = (label: string, url: string): Link => ({ label, url })

/** One hand-written entry, in rows so that a module reads as a table. Infor LN uses it too. */
export function entry(d: {
  inside?: [title: string, text: string, shows?: [string, string][]][]
  failures: [sign: string, cause: string, fix: string][]
  tradeoffs?: [choice: string, gain: string, cost: string][]
  notFor?: string[]
  security?: string[]
  cost?: string[]
  traps: [trap: string, truth: string][]
  senior: [ask: string, answer: string][]
  links?: Link[]
}): Partial<Depth> {
  const { inside, failures, tradeoffs, traps, senior, ...rest } = d
  return {
    ...rest,
    ...(inside && { inside: inside.map(([title, text, shows]) => ({ title, text, ...(shows && { shows }) })) }),
    failures: failures.map(([sign, cause, fix]) => ({ sign, cause, fix })),
    ...(tradeoffs && { tradeoffs: tradeoffs.map(([choice, gain, cost]) => ({ choice, gain, cost })) }),
    traps: traps.map(([trap, truth]) => ({ trap, truth })),
    senior: senior.map(([ask, answer]) => ({ ask, answer })),
  }
}

const UJ = link('SAP Learning: the Universal Journal', `${L}/outlining-cost-management-and-profitability-analysis/discussing-the-concept-of-the-universal-journal_f62cf151-5562-44f5-8ff6-df16fb232e94`)
const ARCH = link('SAP Learning: archiving FI documents', `${L}/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/executing-data-archiving-for-specific-fi-objects`)
const SIMP = link('SAP Learning: data model simplifications in sales', `${L}/functions-innovations-in-sap-s-4hana-sales/identifying-data-model-simplifications-in-sap-s-4hana_fd1c3867-7016-40f1-9e98-3d44a5e81f25`)
const BP = link('SAP Learning: working with business partners', `${L}/functions-innovations-in-sap-s-4hana-sales/working-with-business-partners_a6b68cce-1d88-41a5-b2c4-513775c98be6`)
const NSDM = link('SAP Help: the new data model for inventory', 'https://help.sap.com/docs/SUPPORT_CONTENT/erpscm/3362167285.html')
const MMT = link('SAP Help: materials management tables', 'https://help.sap.com/docs/SUPPORT_CONTENT/spmm/3362168098.html')

const MODULES: Record<string, Partial<Depth>> = {
  // ------------------------------------------------------------ finance
  fi: entry({
    inside: [
      ['An event becomes a journal entry', 'A goods movement, a billing document or a manual posting is turned into a balanced accounting document. The document type and number range are fixed at this point.', [['Check', 'Debit equals credit, posting period open']]],
      ['Accounts are determined', 'Automatic postings take their G/L accounts from account determination. A missing assignment stops the accounting document.'],
      ['Line items land in one table', 'S/4HANA writes the line items to the Universal Journal, table ACDOCA, for every ledger. Header and classic line items are still kept in BKPF and BSEG.', [['Tables', 'BKPF, BSEG, ACDOCA']]],
      ['Subledgers move with it', 'A supplier or customer line also posts to the reconciliation account in the same entry, so subledger and general ledger agree by design.'],
      ['Period end reads the same lines', 'Depreciation, currency valuation and accruals add postings, then the period is closed. Reports read the journal, with no separate totals to rebuild.'],
    ],
    failures: [
      ['Posting is refused with a period error', 'The posting period variant does not have that period open for that account type.', 'Open the period for the company code’s variant, or post in the open period if the date allows.'],
      ['A billing document exists but has no accounting document', 'Account determination or another check failed when releasing it to accounting.', 'Read the error, maintain the missing assignment, then release the billing document again.'],
    ],
    tradeoffs: [
      ['Parallel ledgers for two accounting principles', 'Each principle has its own clean books in one system.', 'More data, more valuation runs, and every close step must be checked per ledger.'],
      ['Automatic postings from logistics', 'No rekeying and a trail from document to account.', 'A wrong account assignment repeats on every transaction until it is found.'],
    ],
    notFor: ['Management views that need no legal effect, such as plan allocations, which belong to Controlling or planning tools.'],
    security: ['Separate who maintains bank and supplier data from who posts and pays. Restrict posting by company code.'],
    cost: ['The cost of FI is mostly design and close effort: each extra ledger, currency and special posting adds testing at every period end.'],
    traps: [
      ['ACDOCA replaced BKPF and BSEG, so those tables are gone.', 'BKPF and BSEG still exist. ACDOCA holds the line items that reporting uses, including Controlling fields.'],
      ['A reconciliation account can be posted to directly when a balance is wrong.', 'It is filled only through the subledger posting. Correct the customer or supplier item instead.'],
    ],
    senior: [
      ['Month end takes six days. Where do you look first?', 'List the close tasks with owner, duration and dependency. Look for manual reconciliations, late logistics postings and reruns of valuation. In S/4HANA the FI to CO reconciliation step is not needed, so remove habits kept from ECC.'],
      ['How do you keep FI clean when interfaces post journal entries?', 'Give each interface its own document type and technical user, use a released API, send a unique external reference so a retry cannot post twice, and monitor failed messages daily with a named owner.'],
    ],
    links: [UJ, ARCH],
  }),
  co: entry({
    inside: [
      ['A cost object is chosen', 'A posting to an expense carries a cost object such as a cost centre, order or WBS element. It says who answers for the money.'],
      ['One line, both views', 'The line is written once to the Universal Journal with the FI and CO fields together, so the two need no reconciliation.', [['Table', 'ACDOCA']]],
      ['Month end moves costs', 'Allocations and settlements shift costs from where they were collected to where they belong, for example from a production order to stock or a variance.'],
      ['Margin is read by characteristic', 'Margin Analysis keeps actual revenue and cost in ACDOCA with fields such as customer and product. Costing-based profitability analysis keeps its own tables.'],
    ],
    failures: [
      ['A posting fails asking for an account assignment', 'The account is a cost element and no cost centre, order or WBS element was given or derived.', 'Fix the default assignment or the source document, not by removing the check.'],
      ['Margin report does not match the profit and loss', 'Costing-based reporting uses its own values and timing, or some postings had no characteristics derived.', 'Use margin analysis for reconciled figures and review the derivation rules.'],
    ],
    tradeoffs: [
      ['Many cost centres', 'Fine detail on who spends what.', 'More assignments to maintain and more wrong postings to correct.'],
      ['Margin Analysis instead of costing-based', 'Figures tie to the ledger at all times.', 'Less freedom to use statistical values that never hit accounts.'],
    ],
    notFor: ['Legal statements. Those come from the ledger in FI, with the rules of the accounting principle.'],
    security: ['Cost and margin data is sensitive. Restrict reports by controlling area, cost centre and profit centre.'],
    cost: ['Each allocation cycle must be run, checked and explained each month. Cycles nobody reads are pure effort.'],
    traps: [
      ['FI and CO still need a reconciliation ledger in S/4HANA.', 'They share the Universal Journal, so there is nothing to reconcile between them.'],
      ['Planning data for margin analysis sits only in ACDOCA.', 'Actuals are in ACDOCA. Plan data has its own tables, such as ACDOCP.'],
    ],
    senior: [
      ['A product manager says the margin is wrong. How do you trace it?', 'Drill from the report to journal lines for that product and period. Check which postings lack the characteristic, whether cost of goods sold uses the expected price, and whether allocations have run. Explain each gap with document numbers.'],
      ['What changes for a controller moving from ECC to S/4HANA?', 'Cost elements become G/L accounts with a type, line items come from one journal, and account-based margin analysis is the recommended approach. Custom reports reading old CO tables need review.'],
    ],
    links: [UJ, link('SAP Learning: profitability analysis data structures', `${L}/profitability-analysis-in-sap-s-4hana/defining-data-structures`)],
  }),
  treasury: entry({
    inside: [
      ['Bank accounts are master data', 'Bank Account Management holds each account, its bank and who may sign. The house bank account in finance links to it.'],
      ['Statements arrive', 'Bank statement files, such as CAMT.053 in the SEPA world, are imported and their lines clear open items or wait for a person.', [['Format', 'CAMT.053 or another bank format']]],
      ['Expected money is added', 'Open items from payables and receivables show what will come and go. Memo records add amounts the system does not know from a document.', [['Transactions', 'FF63, FF65']]],
      ['Position and forecast are read', 'The cash position shows balances today by bank and currency. The liquidity forecast projects them forward for funding decisions.'],
    ],
    failures: [
      ['Cash position differs from the bank', 'A statement was not imported, or lines sit unprocessed on a clearing account.', 'Check the last statement per account and clear the unprocessed items daily.'],
      ['Forecast is far from reality', 'Large flows such as payroll or tax have no document yet and no memo record.', 'Add memo records or planned sources for them and review accuracy each week.'],
    ],
    tradeoffs: [
      ['Automatic clearing rules for statements', 'Most lines are matched without a person.', 'A loose rule can clear the wrong item, which is harder to find than an open one.'],
      ['One central payment and cash team', 'One view of cash and fewer bank connections.', 'More intercompany postings and a single team to depend on.'],
    ],
    notFor: ['Booking sales or purchases. Treasury reads their open items and the bank data.'],
    security: ['Bank master data and payment approval are the main fraud targets. Require two people for changes and keep the change history.'],
    cost: ['Each bank connection needs formats, testing and upkeep. Fewer banks and standard formats lower that.'],
    traps: [
      ['A memo record posts an accounting document.', 'It only feeds cash planning. The books do not change.'],
      ['The house bank alone is enough to show cash by account.', 'You also need statement data and G/L accounts per bank account, linked to the bank account master.'],
    ],
    senior: [
      ['How would you automate bank statement processing for 40 accounts?', 'Agree one standard format per bank, schedule the imports, start with strict matching rules, measure the automatic rate per account, then widen rules where errors are zero. Unmatched lines need an owner and an age limit.'],
      ['A supplier bank account was changed by fraud and paid. What controls were missing?', 'Dual control on master data changes, a check of changed accounts before the payment run, and separation between who edits suppliers, who approves proposals and who releases the file.'],
    ],
    links: [link('SAP Learning: using bank accounts', `${L}/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/using-bank-accounts`)],
  }),
  group: entry({
    inside: [
      ['Data is collected', 'For companies inside S/4HANA, releasing the Universal Journal copies actual lines from ACDOCA into the consolidation table ACDOCU. Outside companies upload their data.', [['Tables', 'ACDOCA to ACDOCU']]],
      ['It is validated', 'Validation rules check the reported data, for example that required breakdowns are filled, before anyone consolidates it.'],
      ['Currencies are translated', 'Local figures are converted to the group currency by rules per type of item, which creates translation differences.'],
      ['Intercompany is eliminated', 'Trade and balances between group companies are removed so that the group does not show sales to itself.'],
      ['Adjustments and statements', 'Group journal entries correct or standardise data. They change only the consolidation data, not the company books.', [['Table', 'ACDOCU']]],
    ],
    failures: [
      ['Intercompany does not eliminate to zero', 'The two companies booked different amounts, periods or rates, or the partner unit is missing on lines.', 'Match before the close and make the partner a required field on intercompany postings.'],
      ['Group figures miss late postings', 'The local books changed after the release to consolidation.', 'Agree a lock date, or release again in the current period and rerun the tasks.'],
    ],
    tradeoffs: [
      ['Integrated release from the journal', 'Drill down to the source line and fewer uploads.', 'Only for companies in that system and with aligned account mapping.'],
      ['Uploads from other ledgers', 'Any company can report without moving system.', 'No drill down, and mapping errors are found late.'],
    ],
    notFor: ['Running the local books of a company. It only reads and adjusts them for the group view.'],
    security: ['Unpublished group results are highly sensitive. Limit who can read them before release.'],
    cost: ['Effort grows with the number of units, ownership changes and manual group entries. Each manual entry must be explained to auditors.'],
    traps: [
      ['A group journal entry changes the local company ledger.', 'It is stored only in consolidation data.'],
      ['Eliminating intercompany items fixes wrong local postings.', 'It only removes matching pairs. A mismatch stays as a difference to explain.'],
    ],
    senior: [
      ['The group close is late every quarter. What do you change?', 'Move intercompany matching before month end, set a data lock date, track submission per unit, and reduce manual group entries by fixing mapping and master data at the source.'],
      ['How do you onboard an acquired company that uses another ERP?', 'Start with uploads mapped to the group chart, validate with rules, record opening balances and ownership, and decide later whether to migrate its ledger.'],
    ],
    links: [link('SAP Learning: acquiring consolidation data', `${L}/explaining-basic-concepts-group-reporting/acquiring-data_f21381de-f52d-4154-9ff0-8a5a289bbf30`)],
  }),
  'central-finance': entry({
    inside: [
      ['A source posts', 'An accounting document is created in one of the source ERP systems, which stays the leading system for its logistics.'],
      ['It is replicated', 'SAP Landscape Transformation replication picks up the change and sends it to the central S/4HANA system in near real time.'],
      ['Codes are mapped', 'Company codes, accounts, customers and other values are translated into the central master data.'],
      ['It posts again, or waits', 'A mapped document is posted to the central journal. One that fails mapping or a check is held as an error for correction and reprocessing.'],
    ],
    failures: [
      ['Documents pile up in error', 'A new account, cost centre or partner in a source has no mapping.', 'Add mapping to the change process of each source and reprocess the held items.'],
      ['Totals differ between source and centre', 'Some documents were not replicated or failed, or an initial load was incomplete.', 'Reconcile by company and period on a schedule and follow each difference to a document.'],
    ],
    tradeoffs: [
      ['Central view without moving logistics', 'Value early, with low disruption to plants and sales.', 'Two places hold the same event and must be kept in step.'],
      ['Rich mapping to a new chart', 'A clean target structure.', 'A large mapping table that somebody must own.'],
    ],
    notFor: ['A company with one ERP system. It would only copy the books to a second place.'],
    security: ['The central system gathers sensitive data from many companies, so its access rules need the strictest review.'],
    cost: ['You run and monitor the replication, the mapping and two sets of systems until the sources are retired.'],
    traps: [
      ['Central Finance moves your sales and purchasing processes to the centre.', 'It replicates finance postings. Logistics stays in the source unless moved on its own.'],
      ['A replicated document is certain to post in the central system.', 'It is posted again there and can fail on mapping or validation, then waits as an error.'],
    ],
    senior: [
      ['When is Central Finance a better first step than converting the old system?', 'When there are many source systems, a group needs one view soon, and logistics cannot change yet. If there is one system, a conversion or new implementation is simpler.'],
      ['Who should own the mapping?', 'A finance master data owner with a written process: no new account or cost object goes live in a source until its central mapping exists and is tested.'],
    ],
    links: [link('SAP Learning: replication load in SAP LT', `${L}/real-time-replication-with-sap-lt-replication-server/executing-replication-load`)],
  }),
  // ------------------------------------------------------------ sales and service
  sd: entry({
    inside: [
      ['The order is captured', 'The order takes defaults from the business partner and material, then prices itself with the condition technique: a pricing procedure and access sequences find condition records.', [['Tables', 'VBAK, VBAP, PRCD_ELEMENTS']]],
      ['It is checked', 'Completeness, availability and credit checks run. A block at header or item stops the next document.'],
      ['Delivery', 'A delivery copies the open lines. Picking and goods issue reduce stock and post cost of goods sold.', [['Tables', 'LIKP, LIPS']]],
      ['Billing', 'The billing document takes quantities and prices and posts revenue and the receivable to finance.', [['Table', 'VBRK']]],
      ['Status on the document', 'S/4HANA keeps overall status in the header and item tables themselves, no longer in the separate ECC status tables.'],
    ],
    failures: [
      ['A price is missing or wrong on an order', 'No valid condition record is found for the date, customer and material, or an earlier step of the access sequence wins.', 'Use the pricing analysis on the item to see each access, then correct the record.'],
      ['A delivered order is never billed', 'A billing block, incomplete data or a billing job that does not select it.', 'Review the billing due list and blocked billing documents daily.'],
    ],
    tradeoffs: [
      ['Strict credit and completeness checks', 'Fewer bad orders reach the warehouse.', 'Good orders wait until a person releases them.'],
      ['Custom pricing routines', 'Fits unusual commercial rules.', 'Harder upgrades and prices nobody can explain without a developer.'],
    ],
    notFor: ['Managing sales leads and pipeline, which is the job of a CRM product such as Sales Cloud.'],
    security: ['Restrict price condition maintenance and manual price changes, and keep the change history.'],
    cost: ['Each new order type, condition type and copy rule adds testing for every release.'],
    traps: [
      ['The sales order posts revenue.', 'It posts nothing. Revenue is posted by billing, or by revenue accounting rules where used.'],
      ['S/4HANA still updates VBUK and VBUP for document status.', 'Status fields moved into the header and item tables. Custom code reading the old tables must change.'],
    ],
    senior: [
      ['Order saving became slow after a go-live. How do you find why?', 'Trace one order, then look for custom user exits, very large pricing procedures, many access steps without a match and synchronous outside calls such as tax or screening. Measure before changing anything.'],
      ['How do you handle a customer interface that creates the same order twice?', 'Require the customer reference, check for it before creating, use an idempotent key in the middleware, and report duplicates instead of silently dropping them.'],
    ],
    links: [SIMP, link('SAP Learning: the condition technique', `${L}/configuring-pricing-in-sap-s-4hana-sales/introducing-the-condition-technique_dce0f313-dee6-470e-8851-3f1773cb5d45`)],
  }),
  service: entry({
    inside: [
      ['A request comes in', 'A customer reports a fault or a planned visit comes due, and a service order records the customer, the equipment and what is agreed.'],
      ['It is planned', 'A technician, a date and parts are assigned. Contract terms decide what is covered and what is charged.'],
      ['Work is confirmed', 'The technician confirms time and material used. Parts leave stock and costs collect on the order.'],
      ['It is billed', 'A billing request is made from the confirmed work or the contract, and billing posts revenue to finance.'],
    ],
    failures: [
      ['Finished jobs are billed weeks late', 'Confirmations are missing or wait for someone to check them.', 'Confirm on site, and report orders completed but not billed every week.'],
      ['Warranty work is charged to the customer', 'The warranty or contract was not determined when the order was created.', 'Keep installed equipment and its coverage up to date and test determination.'],
    ],
    tradeoffs: [
      ['Fixed price contracts', 'Predictable income and simple billing.', 'The provider carries the risk of costly faults.'],
      ['Billing on time and material', 'Every part and hour is recovered.', 'Depends on exact confirmations and invites disputes.'],
    ],
    notFor: ['Maintaining your own plant machines. That is asset management.'],
    security: ['Service data holds customer addresses and sometimes site access details. Limit who sees them.'],
    cost: ['Most effort is keeping the installed base and contracts correct.'],
    traps: [
      ['A service order and a maintenance order are the same thing.', 'A service order serves a customer and can be billed. A maintenance order looks after your own assets and settles costs internally.'],
      ['Spare parts used in service need no stock posting.', 'Parts must be issued from stock, or quantities and costs are both wrong.'],
    ],
    senior: [
      ['A client wants first-time fix rate to improve. What can the system do?', 'Record fault codes and parts on every job, use that history to propose parts when the order is planned, and check availability before the visit is confirmed.'],
      ['How would you integrate a field app that works offline?', 'Sync orders to the device with keys, send confirmations with a unique id so a retry cannot double count, and decide which side wins when both changed an order.'],
    ],
    links: [],
  }),
  'sales-cloud': entry({
    inside: [
      ['A lead is recorded', 'A contact or enquiry is kept with its source and owner, before anything exists in the ERP.'],
      ['It becomes an opportunity', 'Value, stage and expected close date feed the sales forecast.'],
      ['Account data is shared', 'Customers are kept in step with the business partners in S/4HANA, usually through integration.'],
      ['The won deal goes to the ERP', 'A quotation or order is created in S/4HANA, where price, stock and credit are checked by the ERP rules.'],
    ],
    failures: [
      ['The same customer exists twice', 'Both systems create customers and no rule says which one leads.', 'Name the leading system per field and check for matches before creating.'],
      ['Forecast is not trusted', 'Old opportunities keep their close dates and stages are used differently by each team.', 'Define exit criteria per stage and flag opportunities not touched in a set time.'],
    ],
    tradeoffs: [
      ['Real-time integration with the ERP', 'Sellers see current prices and order status.', 'The CRM now fails or slows when the ERP or middleware does.'],
      ['Many required fields', 'Richer data for forecasting.', 'Sellers enter less, or enter nonsense.'],
    ],
    notFor: ['Order fulfilment, billing or accounting. Those stay in S/4HANA.'],
    security: ['Contacts are personal data: record consent, limit exports and remove data when it is no longer needed.'],
    cost: ['You pay per user subscription and for every integration you keep running.'],
    traps: [
      ['An opportunity reserves stock.', 'It is a forecast. Only ERP documents act on stock.'],
      ['Once integrated, master data conflicts cannot happen.', 'They happen whenever both sides can change the same field without a rule.'],
    ],
    senior: [
      ['Design the integration between a CRM and S/4HANA for quotes.', 'Decide ownership of customer, product and price first. Send events for changes, call the ERP for price on demand, give each message a key for retry, and monitor failures with a business owner.'],
      ['When would you not integrate?', 'When volume is tiny and a person can create the order, or when processes are still changing weekly. An interface freezes today’s process.'],
    ],
    links: [],
  }),
  commerce: entry({
    inside: [
      ['The shop shows products', 'The catalogue, texts and images are prepared in the commerce system, fed with product data from the ERP.'],
      ['Price and stock are answered', 'They are either copied into the shop on a schedule or asked from the ERP while the customer looks.'],
      ['The basket is checked out', 'The shop takes payment or credit terms and creates the order.'],
      ['The order reaches sales', 'It is sent to SD in S/4HANA, which fulfils and bills it. Status is sent back to the shop.'],
    ],
    failures: [
      ['Orders are accepted for stock that is gone', 'The shop holds an old copy of availability.', 'Check availability at checkout or copy more often for fast moving items.'],
      ['A paid order never appears in the ERP', 'The message failed and nobody watched the queue.', 'Store orders durably, retry with the same key and alert on any order not confirmed in time.'],
    ],
    tradeoffs: [
      ['Live price and availability calls', 'Always correct for that customer.', 'Every page view can load the ERP.'],
      ['Cached data in the shop', 'Fast and independent of the ERP.', 'Some customers see stale prices or stock.'],
    ],
    notFor: ['Internal buying by your own employees, which a procurement tool handles.'],
    security: ['An internet shop is a public target: keep card data with a payment provider and never expose the ERP directly.'],
    cost: ['Traffic peaks drive sizing. Load test with a sale-day profile, not an average day.'],
    traps: [
      ['The shop is the system of record for revenue.', 'Billing in S/4HANA posts revenue.'],
      ['Prices only need to be maintained in the shop.', 'If the ERP bills with its own conditions, both must give the same price or the invoice will differ.'],
    ],
    senior: [
      ['How do you keep a shop selling while the ERP is down for two hours?', 'Serve cached catalogue and prices, accept orders into a queue, say that confirmation follows, and replay in order with idempotency when the ERP returns.'],
      ['Which data would you replicate and which would you call?', 'Replicate what changes slowly and is read often, such as texts and catalogue. Call for what must be right at that moment, such as credit limit or scarce stock.'],
    ],
    links: [],
  }),
  'service-cloud': entry({
    inside: [
      ['A case is opened', 'A call, mail or chat creates a case linked to the customer and product.'],
      ['It is routed', 'Rules or a model send it to a queue and set a target response time.'],
      ['The agent works it', 'History, orders from the ERP and knowledge articles are shown in one screen.'],
      ['Follow-up documents', 'A return, a field visit or a credit is created in the ERP, and the case closes with the outcome.'],
    ],
    failures: [
      ['Cases bounce between teams', 'Routing rules use a category the customer or agent picks wrongly.', 'Review reassigned cases, simplify categories and correct the rules.'],
      ['The agent cannot see the order', 'The integration to the ERP is failing or the customer ids are not mapped.', 'Monitor the replication and keep one customer key across both systems.'],
    ],
    tradeoffs: [
      ['Automatic replies drafted by AI', 'Faster answers to common questions.', 'A wrong reply reaches a customer unless a person checks it.'],
      ['Strict response targets', 'Clear promises to customers.', 'Agents may close cases early to meet them.'],
    ],
    notFor: ['Planning technicians and parts in depth, which needs service management or a field service tool.'],
    security: ['Cases often contain personal details in free text. Restrict access and set retention.'],
    cost: ['Per user licences plus channel costs such as telephony. Deflected cases lower cost only if customers are truly helped.'],
    traps: [
      ['A closed case means the problem is solved.', 'Check reopen rate and repeat contacts, not only closed counts.'],
      ['The service desk can post credits by itself.', 'Accounting documents are made in the ERP with its approval rules.'],
    ],
    senior: [
      ['How would you measure whether an assistant in the service desk helps?', 'Compare handling time, reopen rate and customer score on cases with and without it, and sample its drafts for errors. Speed alone is not success.'],
      ['A return is requested in a case. Design the hand-over.', 'Create the return request in the ERP from the case with the order reference, store both ids, and send status back so the agent can answer without asking the warehouse.'],
    ],
    links: [],
  }),
  // ------------------------------------------------------------ procurement
  mm: entry({
    inside: [
      ['A need becomes an order', 'A requisition is approved and turned into a purchase order with supplier, price and account assignment. Nothing is posted yet.', [['Tables', 'EKKO header, EKPO items']]],
      ['Goods receipt', 'A material document records the quantity. S/4HANA keeps header and item data together in MATDOC and calculates stock from it.', [['Table', 'MATDOC'], ['Posting', 'Stock to GR/IR clearing']]],
      ['Invoice check', 'The invoice is compared with order and receipt. Differences outside tolerance block payment.', [['Tables', 'RBKP, RSEG']]],
      ['Payment', 'The payment run clears the payable that the invoice created.'],
    ],
    failures: [
      ['Invoices stay blocked for payment', 'Quantity or price differs beyond tolerance, or the goods receipt was not posted.', 'Work the blocked invoice list, post missing receipts and release only with a recorded reason.'],
      ['The GR/IR account grows and never clears', 'Receipts without invoices, invoices without receipts, or open quantity differences.', 'Review aged items monthly and close them with the buyer before writing off.'],
    ],
    tradeoffs: [
      ['Tight tolerances', 'Little money leaks on price and quantity.', 'Many small blocks that cost more to work than they save.'],
      ['Evaluated receipt settlement', 'No supplier invoice to enter or match.', 'Wrong receipts or prices are paid with no second document to catch them.'],
    ],
    notFor: ['Running a sourcing event with many suppliers and auctions. A sourcing product such as Ariba is built for that.'],
    security: ['No person should be able to create a supplier, order, receive and approve payment alone.'],
    cost: ['The hidden cost is exceptions: each blocked invoice takes several people. Fix price and receipt quality at the source.'],
    traps: [
      ['A purchase order creates an accounting entry.', 'It is only a commitment. The first posting is normally the goods receipt.'],
      ['Stock is stored as a total in MARD in S/4HANA.', 'Stock quantities are calculated from MATDOC. The old tables keep master data and are readable through compatibility views.'],
    ],
    senior: [
      ['Auditors ask how you prevent paying twice. Answer.', 'The duplicate invoice check on supplier, reference, amount and date, mandatory reference numbers, one channel per supplier for invoices and a review of payments with the same amount before the run.'],
      ['What must be tested when converting MM to S/4HANA?', 'Business partner conversion of suppliers, custom code reading or writing old stock and material document tables, material number length in interfaces and output forms, and stock values before and after.'],
    ],
    links: [NSDM, MMT],
  }),
  ariba: entry({
    inside: [
      ['A need is raised', 'Employees pick from catalogues or describe what they need, and approval follows company rules.'],
      ['Sourcing picks a supplier', 'Events collect bids, and the result becomes a contract.'],
      ['The order travels', 'The purchase order reaches the supplier over the business network, often as a cXML OrderRequest.', [['Message', 'cXML OrderRequest']]],
      ['Documents come back', 'Confirmations, shipping notices and invoices return and are checked against rules before the ERP gets them.', [['Message', 'cXML InvoiceDetailRequest']]],
      ['The ERP books it', 'S/4HANA holds the purchase order, goods receipt, invoice and payment.'],
    ],
    failures: [
      ['Orders do not reach a supplier', 'The supplier relationship or routing is not set up, or the integration message failed.', 'Check the message status on both sides and test each new supplier with a small order.'],
      ['Invoices arrive but cannot post', 'Units, tax codes, currencies or the invoicing party map differently in the ERP.', 'Fix the mapping tables and reject at the network what the ERP would refuse.'],
    ],
    tradeoffs: [
      ['Guided buying from catalogues', 'Negotiated prices are used and free text shrinks.', 'Catalogues must be maintained or users go around them.'],
      ['Strict invoice rules on the network', 'Bad invoices never enter your system.', 'Small suppliers struggle and may send paper instead.'],
    ],
    notFor: ['Direct production purchasing driven by planning with no need for supplier collaboration. Plain ERP purchasing may be enough.'],
    security: ['Suppliers are outside users: verify onboarding and treat bank detail changes from the portal as high risk.'],
    cost: ['Cost includes subscriptions, supplier fees that affect adoption, integration and catalogue upkeep.'],
    traps: [
      ['Ariba replaces the ERP’s accounting for purchases.', 'The ERP still posts receipts, invoices and payments.'],
      ['Integration is finished once the first order goes through.', 'Changes, cancellations, partial receipts and credit memos each need their own tests.'],
    ],
    senior: [
      ['A buyer says an order was changed but the supplier delivered the old quantity. How do you investigate?', 'Compare the order version in ERP, the change message and what the network shows with timestamps. Check whether the supplier confirmed the change and whether your process waits for that.'],
      ['How do you plan supplier enablement for 2,000 suppliers?', 'Rank by spend and document count, enable the few that carry most volume first, offer a light option for the rest, and measure electronic invoice share monthly.'],
    ],
    links: [link('SAP Help: purchase order collaboration', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/3f06196773d340c092fc352392988bff.html')],
  }),
  fieldglass: entry({
    inside: [
      ['A job or service is requested', 'A manager describes the role or work, with budget and dates.'],
      ['Suppliers respond', 'Staffing firms propose people or a statement of work, and one is chosen.'],
      ['Onboarding', 'The worker gets a record and the access steps that the company requires, with an end date.'],
      ['Time is approved', 'Time sheets or milestones are approved, and cost data goes to finance for payment.'],
    ],
    failures: [
      ['Access stays after a contract ends', 'The end date in the worker system never reaches identity management.', 'Drive account removal from the worker end date and review open accounts monthly.'],
      ['Invoices do not match approved time', 'Rates or time were changed outside the system.', 'Generate charges from approved time sheets and block manual rate changes.'],
    ],
    tradeoffs: [
      ['All contractors through one tool', 'You know who is on site and what they cost.', 'Short jobs feel heavy and managers try to avoid it.'],
      ['Statement of work billing', 'You pay for results.', 'Milestones must be written well enough to be judged.'],
    ],
    notFor: ['Permanent employees, who belong in the HR system.'],
    security: ['External workers are a common access risk. Give the least access and tie it to the contract dates.'],
    cost: ['Value comes from rate control and fewer unknown workers. Without adoption it is only an extra system.'],
    traps: [
      ['Contractor records are the same as employee records in HR.', 'They are managed separately because the contract is with a supplier.'],
      ['Approving time posts payment at once.', 'It starts the billing flow. Finance posts and pays by its own rules.'],
    ],
    senior: [
      ['Which master data must align with the ERP?', 'Suppliers, cost objects, company codes and approvers. If a cost centre closes in the ERP, open assignments must be moved before time is approved against it.'],
      ['How do you prove contractor access is controlled?', 'Match active accounts to active assignments by a shared id, show the automatic removal on end date, and keep the evidence of periodic reviews.'],
    ],
    links: [],
  }),
  'business-network': entry({
    inside: [
      ['Trading partners connect', 'Buyer and supplier set up a relationship and choose how to exchange documents: web screen, cXML or EDI.'],
      ['The buyer sends an order', 'It leaves the ERP through integration and appears for the supplier.', [['Message', 'cXML OrderRequest']]],
      ['The supplier answers', 'Confirmation and shipping notice tell the buyer what will arrive and when.'],
      ['The invoice is checked', 'Network rules validate it before it reaches the buyer’s system.', [['Message', 'cXML InvoiceDetailRequest']]],
    ],
    failures: [
      ['An invoice is rejected again and again', 'It breaks a buyer rule, such as a missing order reference or a wrong tax or amount.', 'Read the rejection reason, fix the data at the supplier and do not loosen rules to force it through.'],
      ['Documents are stuck between network and ERP', 'A mapping or connection error, often after a release or certificate change.', 'Monitor failed messages, alert on age and replay after the fix.'],
    ],
    tradeoffs: [
      ['Direct EDI for large suppliers', 'Fully automatic at high volume.', 'A project for each partner.'],
      ['Web screens for small suppliers', 'They start with no build work.', 'Manual typing and slower answers.'],
    ],
    notFor: ['One-off purchases from a supplier you will not use again.'],
    security: ['Protect network accounts with strong sign-in, since a taken over account can change bank data or send false invoices.'],
    cost: ['Partner fees and integration upkeep against less manual entry and fewer disputes.'],
    traps: [
      ['A shipping notice posts the goods receipt.', 'It announces the delivery. Receipt is posted when goods arrive, by your own rules.'],
      ['Network validation replaces invoice verification in the ERP.', 'It filters obvious errors. The ERP still matches against order and receipt.'],
    ],
    senior: [
      ['How do you handle duplicate documents on a network integration?', 'Use the document id from the sender as the key, make the receiver reject a second copy, and keep the original response so a retry gets the same answer.'],
      ['What do you agree with a supplier before go-live?', 'Required fields, units, tax handling, change and cancel behaviour, error contacts and response times, tested with real examples.'],
    ],
    links: [link('SAP Help: purchase order information', 'https://help.sap.com/docs/business-network-for-trading-partners/receiving-and-fulfilling-orders-rtc/work-order-information')],
  }),
  // ------------------------------------------------------------ supply chain and manufacturing
  pp: entry({
    inside: [
      ['Demand is known', 'Sales orders, forecasts and safety stock say what is needed and when.'],
      ['MRP nets it', 'The run compares demand with stock and supply and proposes what to make or buy. MRP Live, transaction MD01N, creates purchase requisitions directly for bought materials.', [['Transaction', 'MD01N']]],
      ['Proposal becomes an order', 'A planned order is converted to a production order that copies the production version, and its component needs become reservations.', [['Tables', 'AUFK, AFKO, AFPO']]],
      ['Release and confirm', 'Components are issued, operations are confirmed and the finished quantity is received into stock.'],
      ['Order costs are settled', 'At period end work in progress and variances are calculated and the order is settled.'],
    ],
    failures: [
      ['MRP proposes too much or too early', 'Wrong lead times, lot sizes or safety stock, or old open orders that never closed.', 'Clean stale orders first, then review master data for the items with most exceptions.'],
      ['Component stock goes wrong', 'Issues are backflushed from a place or batch that does not match the floor.', 'Count, correct the issue location in master data and issue critical parts manually.'],
    ],
    tradeoffs: [
      ['Frequent MRP runs', 'Plans react quickly to change.', 'Planners face a moving list and suppliers see many changes.'],
      ['Backflushing components', 'Little typing on the floor.', 'Stock is wrong between use and confirmation.'],
    ],
    notFor: ['Finite capacity sequencing by minute, which needs detailed scheduling (PP/DS) or a shop floor system.'],
    security: ['Limit who changes bills of material and routings, since one change alters every new order.'],
    cost: ['Bad master data is the main cost: it shows as excess stock, urgent buying and replanning work.'],
    traps: [
      ['MRP Live creates planned orders for externally procured materials.', 'It creates purchase requisitions for them. Planned orders for them come from the classic run.'],
      ['A planned order can have goods issued to it.', 'It is only a proposal. Goods movements refer to a production order or reservation.'],
    ],
    senior: [
      ['A plant’s MRP run takes too long. What do you do?', 'Move to MRP Live if not already, limit scope with planning groups, run changed materials more often than all, remove custom logic in the run and check for huge exception volumes.'],
      ['How do you decide between make to stock and make to order here?', 'Compare customer lead time with production lead time, demand variability and cost of holding. Many plants stock components and assemble to order.'],
    ],
    links: [link('SAP Learning: converting planned orders', `${L}/s-4hana-peo-advanced-production-operations-and-engineering-changes/converting-planned-orders-to-production-orders`)],
  }),
  qm: entry({
    inside: [
      ['A trigger creates an inspection lot', 'With inspection active for the material, a goods receipt creates a lot and the quantity goes to inspection stock.', [['Stock type', 'Quality inspection']]],
      ['Characteristics are recorded', 'The inspection plan lists what to measure or judge, and results and defects are recorded against it.'],
      ['Usage decision', 'A quality engineer accepts or rejects the lot. The code chosen decides what happens to the stock.'],
      ['Stock moves or waits', 'Accepted stock is posted to unrestricted use, often with movement type 321. Rejected stock is blocked, returned or reworked.', [['Movement type', '321']]],
    ],
    failures: [
      ['Production waits for material that is in the building', 'The lot has no results or no usage decision.', 'Watch open lots by age and use skip rules for suppliers with a good record.'],
      ['Stock stays in inspection after a decision', 'The usage decision code had no automatic posting configured.', 'Post the stock from the decision screen and fix the code set.'],
    ],
    tradeoffs: [
      ['Inspect every receipt', 'Defects are stopped at the door.', 'Slower availability and more inspector time.'],
      ['Sampling and skip lots', 'Less work for reliable sources.', 'A bad lot can pass unchecked.'],
    ],
    notFor: ['Managing documents of a certified quality system. It records inspections and defects on goods and processes.'],
    security: ['Separate who records results from who takes the usage decision where regulators require it.'],
    cost: ['Weigh inspection time against the cost of a defect found later in production or by a customer.'],
    traps: [
      ['Inspection stock can be used by production while it waits.', 'It cannot. Only unrestricted stock is available to normal use.'],
      ['Rejecting a lot returns the goods to the supplier automatically.', 'Rejection records the decision. Return or rework is a further step.'],
    ],
    senior: [
      ['A customer reports a defective batch. What do you trace?', 'From the delivery to the batch, its production order or receipt, the inspection results and every other delivery or order that used the same batch, then block what remains.'],
      ['How would you integrate measuring equipment with QM?', 'Send readings with lot and characteristic ids through a released interface, reject values outside the plan’s units, keep the raw file as evidence and leave the usage decision to a person.'],
    ],
    links: [link('SAP Learning: inspections at goods receipt', `${L}/applying-sap-s-4hana-quality-management/processing-inspections-at-good-receipt_bf84141a-43bd-4744-a9f8-988655750611`), link('SAP Learning: using the inspection lot', `${L}/applying-sap-s-4hana-quality-management/using-the-inspection-lot_e117d3a1-e7ce-4aad-9246-c0f176f8e388`)],
  }),
  eam: entry({
    inside: [
      ['Objects are modelled', 'Functional locations say where, equipment says which machine. History hangs on both.', [['Table', 'EQUI']]],
      ['A notification reports a problem', 'It records the object, the fault and the urgency.', [['Transaction', 'IW21']]],
      ['An order plans the work', 'Operations, parts, people and a settlement rule are added, and the order is released.', [['Transaction', 'IW31']]],
      ['Work is confirmed', 'Time and parts used are recorded against the order.'],
      ['Technical then business completion', 'TECO closes the work and blocks most changes. Costs are settled and the order is closed for accounting.', [['Status', 'TECO']]],
    ],
    failures: [
      ['No useful failure history', 'Work is booked to a general object with free text and no damage or cause codes.', 'Require the equipment and coded findings at completion, and keep code lists short.'],
      ['Orders stay open for months', 'Missing confirmations, parts not received or no settlement receiver.', 'Review open orders by age and complete them with the planner each week.'],
    ],
    tradeoffs: [
      ['Time-based preventive plans', 'Simple to plan and audit.', 'Parts are replaced that still had life.'],
      ['Condition-based maintenance', 'Work follows real wear.', 'Needs sensors, clean data and thresholds someone tunes.'],
    ],
    notFor: ['Servicing equipment that belongs to customers and is billed to them.'],
    security: ['Maintenance data can hold safety permits. Control who may release orders for hazardous work.'],
    cost: ['Compare maintenance cost per asset with the cost of its downtime before adding more planned work.'],
    traps: [
      ['TECO stops all postings on the order.', 'It blocks most changes, but outstanding confirmations, goods movements and invoices can still be entered.'],
      ['A notification carries the planned costs.', 'Costs are planned and collected on the order.'],
    ],
    senior: [
      ['Design the start of a predictive maintenance project.', 'Pick assets with costly, repeated failures, check that past orders name the equipment and fault, add sensor data, and have the model raise a notification for a planner to judge.'],
      ['How do you structure a large plant’s objects?', 'Follow how work is planned and costs reported, keep the hierarchy shallow, use equipment only for items you track individually and agree naming before loading.'],
    ],
    links: [link('SAP Learning: creating maintenance orders', `${L}/exploring-business-processes-in-sap-s-4hana-asset-management/creating-orders_ed9d6206-5dcd-440a-a0d5-9252217d16d9`), link('SAP Learning: completing notifications and orders', `${L}/exploring-business-processes-in-sap-s-4hana-asset-management/completing-notifications-and-orders_c6be4198-202f-4b3d-bba7-e2069b460e70`)],
  }),
  ewm: entry({
    inside: [
      ['A warehouse request arrives', 'An inbound or outbound delivery tells the warehouse what to do. Everything that follows refers to it.'],
      ['Warehouse tasks are created', 'For each movement a task says from which bin to which bin, chosen by putaway or picking rules.'],
      ['Tasks are grouped', 'Rules bundle tasks into warehouse orders, work packages one person can do.'],
      ['Work is confirmed', 'Scanners confirm each task. Differences are recorded at the bin.'],
      ['Goods movement is reported', 'Goods receipt or issue is posted and flows back to inventory and finance. A decentralized EWM exchanges this by queued remote calls.', [['Integration', 'qRFC when decentralized']]],
    ],
    failures: [
      ['ERP and warehouse show different stock', 'A queue between the systems is stuck, or a movement was posted on one side only.', 'Monitor queues, clear them in order and reconcile stock on a schedule.'],
      ['No bin is found for putaway', 'Storage type search or capacity settings leave no valid place.', 'Check the putaway rules for the product and free or add bins.'],
    ],
    tradeoffs: [
      ['Embedded in S/4HANA', 'One system and no delivery replication.', 'Warehouse load and ERP upgrades share one system.'],
      ['Decentralized EWM', 'The warehouse can keep working and scale apart.', 'Interfaces and queues to monitor.'],
    ],
    notFor: ['A small store room with a few bins, where plain inventory management is enough.'],
    security: ['Scanner users should only see their warehouse and tasks. Restrict manual stock corrections.'],
    cost: ['Bin data, barcodes, radio coverage and training cost more than the software setup.'],
    traps: [
      ['A warehouse order and a sales order are related documents.', 'A warehouse order is a bundle of warehouse tasks for a worker.'],
      ['Creating a warehouse task moves the stock.', 'The stock moves when the task is confirmed.'],
    ],
    senior: [
      ['Peak day picking is too slow. What do you examine?', 'Travel distance per pick, slotting of fast movers, wave timing and order bundling rules, and whether confirmations or printing wait on a slow interface.'],
      ['How do you cut over a live warehouse?', 'Freeze movements, finish or cancel open tasks, count, load stock by bin, reconcile with the ERP and rehearse the whole sequence with timings.'],
    ],
    links: [link('SAP Learning: processing goods receipt with EWM', `${L}/processes-in-sap-s-4hana-ewm/processing-goods-receipt`)],
  }),
  tm: entry({
    inside: [
      ['Transport demand arrives', 'Sales or purchase documents need goods moved.'],
      ['Freight units are built', 'Rules cut the demand into units that should travel together.'],
      ['Freight orders are planned', 'Units are put on a freight order with route, carrier and dates, sometimes after tendering to carriers.'],
      ['Charges are calculated', 'Rate agreements price the freight order.'],
      ['Settlement', 'A freight settlement document passes cost to purchasing and finance. With self-billing the carrier is paid without sending an invoice.'],
    ],
    failures: [
      ['Calculated charges are zero or wrong', 'No valid agreement or rate matches the lane, carrier and date.', 'Use the charge analysis, then fix validity and lane determination.'],
      ['Planners bypass the system', 'Planning rules give loads that cannot work on the dock.', 'Model real capacities and time windows, and review manual changes to learn the missing rule.'],
    ],
    tradeoffs: [
      ['Automatic optimisation', 'Fewer and fuller trips.', 'Needs accurate weights, times and costs, and can be hard to explain.'],
      ['Carrier self-billing', 'No invoice matching work.', 'Disputes move to the rates, which must be right.'],
    ],
    notFor: ['A company whose suppliers or customers arrange all transport.'],
    security: ['Freight rates are commercially sensitive, and carrier users should see only their own orders.'],
    cost: ['Savings come from consolidation and rate compliance. Measure both before and after.'],
    traps: [
      ['A freight unit is the truck.', 'It is the block of goods to be moved. The freight order stands for the trip or booking.'],
      ['Transportation management posts stock movements.', 'Goods issue and receipt stay with inventory or warehouse management.'],
    ],
    senior: [
      ['How do you reconcile freight accruals with carrier bills?', 'Accrue from calculated charges at execution, settle from the freight order, and review differences by carrier and lane to fix rates, not single documents.'],
      ['What breaks first at high shipment volume?', 'Planning run duration and message traffic with carriers. Split planning by region and time window, and make carrier interfaces asynchronous.'],
    ],
    links: [link('SAP Learning: settling freight charges', `${L}/business-processes-in-sap-s-4hana-transportation-management/settling-freight-charges_b7224029-6904-4611-a191-6e3d125abda0`)],
  }),
  ibp: entry({
    inside: [
      ['Data is loaded', 'Master data, history, stock and open orders are brought from the ERP and other sources into a planning area.'],
      ['Planning levels give the grain', 'Each key figure is stored at a planning level, such as product by location by week, and is aggregated or split from there.'],
      ['Operators compute', 'Forecasting and supply operators calculate plans from the key figures.'],
      ['People agree', 'Sales, supply and finance adjust and settle one consensus plan in cycles.'],
      ['The plan returns', 'Results go back to the ERP as planning input for execution.'],
    ],
    failures: [
      ['Numbers look wrong when split', 'Disaggregation uses a basis that no longer matches sales.', 'Choose the split key figure deliberately and check it after assortment changes.'],
      ['Planners export to spreadsheets', 'Loads are late or master data is incomplete, so the screen is not trusted.', 'Publish load status, fix data ownership and close the gaps users show you.'],
    ],
    tradeoffs: [
      ['Fine planning level', 'Detail by customer and day.', 'Much more data and slower runs, often with worse accuracy.'],
      ['Statistical forecast first', 'Less bias and less typing.', 'Misses events that only people know unless they adjust.'],
    ],
    notFor: ['Daily order scheduling on a machine, which belongs to MRP or detailed scheduling.'],
    security: ['Plans show future volume and price. Restrict by region and product group.'],
    cost: ['Model size drives runtime and subscription sizing. Keep only key figures someone uses.'],
    traps: [
      ['IBP replaces MRP.', 'IBP plans months ahead. Execution planning in the ERP still creates the orders.'],
      ['A calculated key figure can always be edited.', 'Calculated key figures are usually not stored, so they cannot be edited as if they were.'],
    ],
    senior: [
      ['How do you raise forecast accuracy honestly?', 'Fix the measure and the lag first, compare each human adjustment with the statistical baseline, and remove steps that make it worse.'],
      ['What do you check when a supply run gives no feasible plan?', 'Missing sourcing rules or lanes, zero capacities, lead times longer than the horizon and demand priorities, starting with one product.'],
    ],
    links: [link('SAP Learning: creating a planning level', `${L}/discovering-the-main-configuration-for-sap-ibp/creating-a-planning-level_a5df3204-b421-48a9-ac64-baf454e7aa6d`)],
  }),
  ps: entry({
    inside: [
      ['Structure the work', 'A project definition holds a work breakdown structure. Networks add activities with dates and resources.', [['Table', 'PRPS holds WBS elements']]],
      ['Budget is set', 'Money is released to WBS elements for the year or the project.'],
      ['Availability control watches', 'Each posting is checked against the budget: actuals plus commitments. Tolerances decide between warning and error.'],
      ['Costs collect', 'Purchases, hours and goods issues are assigned to WBS elements or activities.'],
      ['Settlement', 'Settlement rules move costs to assets, accounts or profitability at period end.'],
    ],
    failures: [
      ['A purchase order is refused for budget', 'Assigned funds including commitments exceed the tolerance.', 'Check old open commitments first, then raise a supplement with approval.'],
      ['Settlement fails or leaves balances', 'A WBS element has no settlement rule or a wrong receiver.', 'Create rules at project release and run a test settlement before period end.'],
    ],
    tradeoffs: [
      ['Deep work breakdown', 'Detailed cost control.', 'More postings to the wrong element and more upkeep.'],
      ['Hard budget stop', 'Overspend cannot happen silently.', 'Urgent purchases wait for a budget change.'],
    ],
    notFor: ['Personal task lists or agile team boards. It is for cost, dates and accounting of projects.'],
    security: ['Separate who requests budget from who releases it.'],
    cost: ['Structure templates save setup time and make reports comparable across projects.'],
    traps: [
      ['Availability control looks only at invoices paid.', 'It also counts commitments such as open purchase orders.'],
      ['Closing a project moves its costs by itself.', 'Costs move by settlement, which needs rules and a run.'],
    ],
    senior: [
      ['How do you handle a capital project that becomes a fixed asset?', 'Collect costs on investment WBS elements, settle periodically to an asset under construction, and settle to the final asset when it is put into use.'],
      ['The project report and finance disagree. Why might that be?', 'Commitments are not actuals, settlements move costs away from the WBS, and timing differs. Compare actual line items before and after settlement.'],
    ],
    links: [link('SAP Learning: configuring budgeting functions', `${L}/project-financials-control-in-sap-s-4hana/configuring-budgeting-functions`), link('SAP Help: project system tables', 'https://help.sap.com/docs/SUPPORT_CONTENT/prosys/3363506363.html')],
  }),
  mdg: entry({
    inside: [
      ['A change is requested', 'Someone asks to create or change a customer, supplier, material or finance object.'],
      ['Checks and duplicates', 'Rules validate fields and search for records that may be the same.'],
      ['Approval workflow', 'Data owners add their part and approve. The active data is not changed until then.'],
      ['Activation', 'The approved record is written to the active tables. For business partners that includes the central table BUT000.', [['Table', 'BUT000']]],
      ['Distribution', 'The record is replicated to the other systems that need it.'],
    ],
    failures: [
      ['Requests take weeks and people bypass the process', 'Too many approval steps for minor changes.', 'Define light workflows for low risk fields and measure cycle time per step.'],
      ['Target systems have old data', 'Replication failed or was not set for that object and system.', 'Monitor replication status and give failures an owner.'],
    ],
    tradeoffs: [
      ['Central governance before creation', 'One clean record from the start.', 'Slower than creating directly in the local system.'],
      ['Consolidate and clean afterwards', 'No change to daily work.', 'Duplicates keep being created between runs.'],
    ],
    notFor: ['Transaction data such as orders. It governs master data.'],
    security: ['Bank and tax fields need stricter approval than names and phone numbers.'],
    cost: ['The product is the smaller part. Data owners need time, and rules need upkeep.'],
    traps: [
      ['A change request updates the active record as soon as it is saved.', 'It waits in the request until approval and activation.'],
      ['Buying MDG fixes data quality.', 'Rules and owners fix it. The tool enforces what people decide.'],
    ],
    senior: [
      ['How do you start governance in a messy landscape?', 'Choose one object with clear pain, agree an owner and quality rules, consolidate and de-duplicate first, then switch new records to the governed process.'],
      ['How do you handle supplier records across three ERPs?', 'Keep a global id with a key mapping per system, decide which fields are central and which local, and match on tax number plus address rather than name.'],
    ],
    links: [link('SAP Learning: MDG for business partners', `${L}/sap-master-data-governance-on-sap-s-4hana/explaining-master-data-governance-functions-for-the-business-partner-supplier-and-customer`), BP],
  }),
  dm: entry({
    inside: [
      ['Orders come down', 'Released production orders arrive from S/4HANA with material, quantity and routing.'],
      ['The floor executes', 'Operators see the work instruction for their station and start and complete steps.'],
      ['Machines report', 'Connections read states, counts and measured values.'],
      ['Results go back', 'Quantities, scrap, time and quality results are reported to the ERP, which posts stock and costs.'],
    ],
    failures: [
      ['Order completion is missing in the ERP', 'The return message failed, for example a locked order or closed period.', 'Monitor failed messages and reprocess in order, never by typing a second confirmation.'],
      ['Performance figures are doubted', 'Machine states are mapped wrongly or stops have no reason code.', 'Agree state definitions on the floor and keep the reason list short.'],
    ],
    tradeoffs: [
      ['Cloud execution system', 'No local servers to upgrade and one model across plants.', 'The line depends on the network, so plan for an outage.'],
      ['Deep machine integration', 'Accurate counts with no typing.', 'Each machine type is its own project.'],
    ],
    notFor: ['Planning material requirements, which stays in the ERP.'],
    security: ['Keep the machine network separate, and treat commands to machines as higher risk than reading values.'],
    cost: ['Cost grows with stations, machines connected and data volume. Start with one line.'],
    traps: [
      ['The shop floor system is the book of record for stock.', 'The ERP posts stock and value from what it receives.'],
      ['Connecting machines gives efficiency figures at once.', 'Without agreed states, shifts and reasons the figures mislead.'],
    ],
    senior: [
      ['What happens to production if the connection to the cloud drops?', 'Know which steps can continue locally or on paper, how data is captured, and how it is replayed without duplicates. Rehearse it before go-live.'],
      ['How do you trace a serial number to its components?', 'Record component batch or serial at the step where it is consumed, keep that link with the order, and test the search both ways.'],
    ],
    links: [],
  }),
  ehs: entry({
    inside: [
      ['An event or hazard is reported', 'An incident, near miss or observed risk is recorded quickly, with place and people.'],
      ['It is assessed', 'Severity and causes are analysed, and legal reporting duties are decided.'],
      ['Actions are assigned', 'Each has an owner and a due date.'],
      ['Follow-up and proof', 'Effectiveness is checked and records are kept for audits and authorities.'],
    ],
    failures: [
      ['Near misses are not reported', 'The form is long or reporting leads to blame.', 'Make the first report take a minute and show what was done with reports.'],
      ['Actions stay open past their date', 'No owner with time, or no escalation.', 'Review overdue actions in the normal management meeting.'],
    ],
    tradeoffs: [
      ['Rich investigation forms', 'Better cause analysis and statistics.', 'Fewer reports get finished.'],
      ['One global process', 'Comparable figures.', 'Local legal forms still differ and need their own fields.'],
    ],
    notFor: ['Maintaining machines. It records risk, and maintenance orders do the repair.'],
    security: ['Health data is highly sensitive: separate medical details from the incident record and restrict them tightly.'],
    cost: ['The cost is people’s time to report and investigate. Missed legal reports cost far more.'],
    traps: [
      ['Only injuries need recording.', 'Near misses and unsafe conditions are the chance to act before an injury.'],
      ['Closing the action proves the risk is gone.', 'Effectiveness must be checked separately.'],
    ],
    senior: [
      ['Which integrations matter for EHS?', 'Locations from asset management, employees from HR and substances from logistics, so that reports name real objects and exposure can be traced.'],
      ['How would you report one figure across 30 sites?', 'Agree definitions and working hours basis first, lock the period, and keep site corrections visible instead of overwriting.'],
    ],
    links: [],
  }),
  plm: entry({
    inside: [
      ['Design creates structures', 'Engineers define products, documents and recipes, often from design tools.'],
      ['A change is raised', 'What changes, why and from when is recorded and reviewed.'],
      ['Release', 'Approved versions become valid from a date or a change number.'],
      ['Hand over to the ERP', 'Materials and bills of material reach planning and purchasing, which use the version valid on the order date.'],
    ],
    failures: [
      ['Production builds the old version', 'Effectivity dates are wrong or orders were created before the change and not updated.', 'List open orders and purchases affected by each change before releasing it.'],
      ['Engineering and manufacturing structures drift apart', 'They are maintained by hand on both sides.', 'Define one hand-over process and compare the structures regularly.'],
    ],
    tradeoffs: [
      ['Formal change for everything', 'Full traceability.', 'Small fixes take as long as large ones.'],
      ['Early release of long lead parts', 'Purchasing can start sooner.', 'Risk of buying a part that later changes.'],
    ],
    notFor: ['Trading companies that only buy and sell finished goods.'],
    security: ['Design data is valuable intellectual property. Restrict downloads and supplier access.'],
    cost: ['A late change costs stock, rework and scrap. Measure change lead time and late changes.'],
    traps: [
      ['The engineering bill of material and the manufacturing one are always identical.', 'Manufacturing groups parts by how they are built and adds items design does not list.'],
      ['Releasing a change updates orders already in progress.', 'Open orders keep their copy until someone updates them.'],
    ],
    senior: [
      ['How do you decide use-up or immediate change?', 'Compare safety and quality risk with stock and open orders of the old part. Record the decision and date in the change.'],
      ['What goes wrong integrating CAD with the ERP?', 'Part numbering, units and revision rules that differ. Agree them first and reject records that break them instead of fixing by hand.'],
    ],
    links: [],
  }),
  gts: entry({
    inside: [
      ['A document is checked', 'Orders and deliveries from the feeder system are sent for checks on parties, countries and products.'],
      ['Screening', 'Names and addresses are compared with sanctioned party lists. A possible match blocks the partner or document.'],
      ['A person decides', 'Compliance confirms or releases the block in the blocked documents or partners worklist.', [['Apps', 'Manage Blocked Documents, Manage Blocked Partners']]],
      ['Customs and licences', 'Declarations are filed and licence quantities and values are written off.'],
    ],
    failures: [
      ['Shipments stop on false matches', 'Common names match list entries with a loose threshold.', 'Tune screening, use the positive list with a review date, and staff the worklist during shipping hours.'],
      ['A blocked document keeps coming back', 'A release applies to that document only, and the partner itself was never cleared.', 'Decide the partner case first, then the document.'],
    ],
    tradeoffs: [
      ['Strict match threshold', 'Few risky parties slip through.', 'Many false alarms and delayed shipments.'],
      ['Check at order entry and again at delivery', 'Early warning and a last check with current lists.', 'Two points that can block the flow.'],
    ],
    notFor: ['A business that ships only inside one country with no trade controls.'],
    security: ['Screening decisions are legal records. Restrict release rights and keep who, when and why.'],
    cost: ['False positives are the running cost. A wrong release can cost far more than the software.'],
    traps: [
      ['Releasing one blocked document clears the partner for good.', 'The next document can be blocked again.'],
      ['A partner screened once never needs screening again.', 'Lists change, so screening must repeat.'],
    ],
    senior: [
      ['How do you design screening for a new web channel?', 'Screen before accepting payment or shipping, handle the asynchronous answer, show the customer a neutral status and log every decision.'],
      ['The list provider update failed for a week. What now?', 'Load the current list, rescreen partners and open documents, review anything shipped in the gap with compliance and add an alert on list age.'],
    ],
    links: [link('SAP Help: releasing blocked documents', 'https://help.sap.com/docs/SAP_GLOBAL_TRADE_SERVICES/bdb1d2fb216941a69f6300006343e977/fd95a853823a2442e10000000a174cb4.html')],
  }),
  portfolio: entry({
    inside: [
      ['Ideas enter', 'Proposed projects are recorded with expected value, cost and risk.'],
      ['They are scored', 'Common criteria let unlike projects be compared.'],
      ['Gates decide', 'A board funds, delays or stops them within the budget of each portfolio bucket.'],
      ['Execution is tracked', 'Funded items link to projects, whose actual costs and dates flow back.'],
    ],
    failures: [
      ['Everything is approved', 'Scores do not force a choice and capacity is ignored.', 'Rank against a fixed budget and key people, and record what was refused.'],
      ['Status is green until the end', 'Project leads report their own status without figures.', 'Pull cost and milestone data from the project system and compare.'],
    ],
    tradeoffs: [
      ['Detailed scoring model', 'Comparable decisions.', 'Teams learn to write for the score.'],
      ['Frequent gate reviews', 'Weak projects stop early.', 'Time spent reporting.'],
    ],
    notFor: ['Planning the tasks of one project. The project system or a planning tool does that.'],
    security: ['Unannounced projects, such as plant closures, need restricted visibility.'],
    cost: ['Its value is money not spent on the wrong work. Without real stop decisions it has none.'],
    traps: [
      ['Portfolio management and Project System are the same.', 'Portfolio management chooses and funds. Project System executes and accounts.'],
      ['A budget in the portfolio stops overspending on postings.', 'Posting checks happen on the project or order budget.'],
    ],
    senior: [
      ['How do you handle resources shared by many projects?', 'Plan the scarce roles only, at month level, and make the portfolio board trade off when demand exceeds supply.'],
      ['What would you show an executive?', 'Spend against budget, value expected, the few projects at risk with the decision needed, and what was stopped.'],
    ],
    links: [],
  }),
  sf: entry({
    inside: [
      ['One person, dated records', 'Employee Central keeps job, pay and personal data as records with a start date, so past, current and future states exist side by side.'],
      ['Rules and workflows run', 'A change can trigger rules that fill fields and an approval workflow before it takes effect.'],
      ['Other modules read it', 'Recruiting, onboarding, learning and performance use the same person and organisation data.'],
      ['Data is replicated out', 'Employee data goes to S/4HANA, where it becomes a business partner with an employee role, and to payroll.', [['Into S/4HANA', 'Employee and business partner']]],
    ],
    failures: [
      ['A new hire is missing in finance', 'Replication failed on master data, such as a cost centre that does not exist on the other side.', 'Read the replication monitor, fix the missing value and replicate that employee again.'],
      ['An interface sends yesterday’s value', 'It reads only the current record and misses changes dated in the past or future.', 'Use the effective date and last modified logic of the API, and test backdated changes.'],
      ['A manager sees too much', 'A permission role grants fields for a target population that is too wide.', 'Review role-based permissions: who gets the role, and over which people.'],
    ],
    tradeoffs: [
      ['Standard fields and processes', 'Releases are easier to take.', 'Some local habits must change.'],
      ['Many custom fields and rules', 'Fits current practice.', 'Every release and interface has more to test.'],
      ['Replicate only what the target needs', 'Less personal data spread.', 'A new need means changing the interface.'],
    ],
    notFor: ['Posting accounting entries. Finance stays in S/4HANA or the finance system that receives payroll results.'],
    security: ['Separate who may receive a role from whose data that role can see. Both must be limited for pay and health data.'],
    cost: ['Interfaces to payroll and finance, and testing each scheduled release, are recurring work.'],
    traps: [
      ['Editing a record overwrites history.', 'A change is normally a new record with its own effective date. Correcting a record is a different action.'],
      ['Every employee must be a Fiori or SAP GUI user in S/4HANA.', 'Replicating a person creates master data. A login and roles are a separate step.'],
    ],
    senior: [
      ['How do you handle a promotion backdated to last month?', 'Store it with the past effective date, check which interfaces and payroll periods it touches, and run payroll retroactivity rather than editing results by hand.'],
      ['Where is the system of record for the organisation?', 'Name one owner per object: usually Employee Central for people and positions, finance for cost centres, with replication in one direction for each.'],
    ],
    links: [
      link('SAP Help: Compound Employee API and dates', 'https://help.sap.com/docs/successfactors-employee-central/employee-central-compound-employee-api/sorting-by-start-date'),
      link('SAP Learning: replication to S/4HANA', `${L}/sap-successfactors-employee-central-integration-with-sap-hcm-for-sap-s-4hana/setting-up-sap-successfactors-for-replication`),
    ],
  }),
  concur: entry({
    inside: [
      ['Plan and book', 'Travel is requested and booked under the company policy.'],
      ['Capture the expense', 'Receipts and card transactions become lines of an expense report.'],
      ['Check and approve', 'Policy rules flag breaches and a manager approves.'],
      ['Post to finance', 'Approved amounts go to S/4HANA as accounting postings with cost centre or project, and employees are paid back.', [['Comes from S/4HANA', 'Cost centres, projects'], ['Goes to S/4HANA', 'Expense posting']]],
    ],
    failures: [
      ['A report is approved but not in finance', 'The posting was refused: missing vendor for the employee, wrong tax code or a company code mismatch.', 'Work the posting monitor daily, fix the master data and send the document again.'],
      ['Expenses land on a closed project', 'Concur holds an old copy of the project or cost centre list.', 'Replicate account assignment data on a schedule and lock closed objects in both.'],
    ],
    tradeoffs: [
      ['Strict blocking policy rules', 'Less spend outside policy.', 'More rejected reports and support calls.'],
      ['Warnings only', 'Employees are not stopped.', 'Approvers must read the flags, and often do not.'],
    ],
    notFor: ['Large purchases of goods with a purchase order. Those belong in procurement.'],
    security: ['Receipts and card data are personal data. Limit who can open reports and set how long they are kept.'],
    cost: ['Licences grow with usage. The hidden cost is people fixing postings that failed.'],
    traps: [
      ['Approval in Concur means the cost is in the books.', 'It is booked only when the posting succeeds in the finance system.'],
      ['Concur holds its own chart of accounts and cost centres as master.', 'Account assignment comes from finance and is mapped to expense types.'],
    ],
    senior: [
      ['How do you reconcile Concur with the general ledger?', 'Compare approved and extracted reports with posted documents for the period, explain the gap by open errors, and clear the clearing accounts used for card and employee payables.'],
      ['What has to be agreed before go-live?', 'Expense type to account mapping, tax handling per country, who is paid through which run, and who owns failed postings.'],
    ],
    links: [],
  }),
  hana: entry({
    inside: [
      ['Writes land in delta', 'Inserts and updates go to a write-friendly delta store of a column table.'],
      ['Delta merge', 'A merge moves them into the compressed, read-optimised main store.'],
      ['Reads combine both', 'A query reads main and delta together, scanning only the columns it needs.'],
      ['Data is tiered', 'Hot data stays in memory. Colder data can move to disk or a data lake tier at lower cost.', [['Hot', 'In memory'], ['Colder', 'Disk or data lake']]],
    ],
    failures: [
      ['Queries slow down over weeks', 'The delta store of a busy table keeps growing because merges do not happen.', 'Check merge statistics and fix the merge settings or memory shortage behind it.'],
      ['Out of memory on one report', 'It selects every column or joins large tables before filtering.', 'Select fewer columns, filter early and use the plan analysis to find the large intermediate result.'],
    ],
    tradeoffs: [
      ['Keep everything hot', 'Fast and simple.', 'Memory is the expensive part of the bill.'],
      ['Tier old data', 'Smaller memory need.', 'Old data reads more slowly and the rules need upkeep.'],
    ],
    notFor: ['Storing large raw files that are rarely read. An object store or data lake costs less.'],
    security: ['Use roles and analytic privileges, restrict the system user, and keep encryption and audit settings on.'],
    cost: ['Sized mainly by memory and compute. Deleting unused data and tiering cuts both.'],
    traps: [
      ['Column tables are always slower to write, so avoid them for transactions.', 'S/4HANA runs transactions on column tables. The delta store absorbs writes.'],
      ['In memory means data is lost on restart.', 'Changes are logged and saved to persistent storage.'],
    ],
    senior: [
      ['How do you investigate a slow query?', 'Measure it, read the execution plan, look for large intermediate results and row by row logic, then fix the model or filter before adding hardware.'],
      ['What would you check in a sizing review?', 'Table growth, the largest tables and whether they are read, delta sizes, peak memory per statement and which data could be archived or tiered.'],
    ],
    links: [link('SAP Help: perform a delta merge', 'https://help.sap.com/docs/hana-cloud/sap-hana-cloud-database-administration-with-sap-hana-cockpit/perform-delta-merge')],
  }),
  bdc: entry({
    inside: [
      ['Connect the source', 'A space holds connections to SAP and other sources.'],
      ['Bring or federate', 'A remote table reads the source when queried. A replication flow copies the data and can keep applying changes.', [['Federated', 'No copy'], ['Replicated', 'Copy, can follow changes']]],
      ['Model the meaning', 'Views and analytic models add joins, measures and business names.'],
      ['Serve it', 'Analytics tools and data products consume the models, with access limits on rows.'],
    ],
    failures: [
      ['Dashboards time out', 'A federated view joins large remote tables at query time.', 'Replicate the large tables, or filter and aggregate close to the source.'],
      ['Replication fails from an older source', 'The chosen connection type does not support replication flows, as with the SAP BW connection type.', 'Check which connection types and objects each flow type supports before designing.'],
      ['Two dashboards show different revenue', 'Each team built its own measure.', 'Publish one shared model with a named owner and retire the copies.'],
    ],
    tradeoffs: [
      ['Federation', 'Fresh data and no second copy.', 'Query speed depends on the source, which also carries the load.'],
      ['Replication', 'Fast, stable queries.', 'Storage, run monitoring and a delay between source and copy.'],
    ],
    notFor: ['Running transactions. It reads and models data; postings stay in the source applications.'],
    security: ['Copying data leaves the source’s authorisations behind. Rebuild row access with data access controls and limit who is in each space.'],
    cost: ['Capacity is used by storage, data flows and queries. Unused replications keep costing until stopped.'],
    traps: [
      ['Remote tables and replication flows are the same thing.', 'A remote table can federate without copying. A replication flow moves data into a target.'],
      ['The S/4HANA authorisations follow the replicated data.', 'Access must be defined again where the data now sits.'],
    ],
    senior: [
      ['How do you decide federate or replicate?', 'Ask volume, freshness need, source load and query frequency. Start federated for small or rare reads and replicate what is large or read all day.'],
      ['How do you migrate from BW?', 'Inventory what is actually used, move data products by business area, run both in parallel and compare totals before switching users.'],
    ],
    links: [link('SAP Learning: replication flows in Datasphere', `${L}/exploring-sap-datasphere-1/working-with-replication-flows_f38ca7cf-56b7-43a0-a8ae-62da2e0613b2`)],
  }),
  sac: entry({
    inside: [
      ['Choose the connection', 'A live model points to data that stays in the source. An import model copies it into Analytics Cloud.', [['Live', 'No data held'], ['Import', 'Copy, refreshed']]],
      ['Model it', 'Dimensions, measures and hierarchies define what users can slice.'],
      ['Build a story', 'Charts and tables with filters show the model.'],
      ['Plan', 'Planning models let users enter values and versions, such as budget and forecast, and spread totals down.'],
    ],
    failures: [
      ['Numbers lag behind the source', 'An import schedule failed or runs too rarely.', 'Monitor import jobs and show the last refresh time on the story.'],
      ['A story takes a minute to open', 'Too many widgets query large live data at once.', 'Cut widgets per page, filter on open and aggregate in the source model.'],
    ],
    tradeoffs: [
      ['Live connection', 'Current data and the source keeps control of access.', 'Speed and features depend on the source.'],
      ['Import', 'Predictable speed and planning possible.', 'A second copy with its own security and refresh.'],
    ],
    notFor: ['Heavy data transformation across many sources. Do that in the data platform and report on the result.'],
    security: ['For imported data, model-level data access must be set up again; the source’s rules do not travel with the copy.'],
    cost: ['Licences differ for viewing and planning, so plan users need to be counted early.'],
    traps: [
      ['You can write planning values into a live model.', 'SAP’s course says live models cannot be written to and are analytic models.'],
      ['Live means the data is stored in Analytics Cloud and refreshed often.', 'A live model holds no data. It queries the source.'],
    ],
    senior: [
      ['Finance wants budget entry on S/4HANA actuals. How?', 'Import actuals into a planning model, keep budget as its own version, lock versions by cycle, and decide how approved plan values go back.'],
      ['How do you stop report sprawl?', 'Few governed models, a folder for certified stories, owners per story and removal of what nobody opened.'],
    ],
    links: [link('SAP Learning: live and import data', `${L}/exploring-sap-analytics-cloud/exploring-model-data-sources_bd89bffa-392d-4c6b-bad5-57506258f41b`)],
  }),
  bw: entry({
    inside: [
      ['Extract', 'A data source in the SAP or other system delivers full or delta records.'],
      ['Load the inbound table', 'A data transfer process writes the records into an advanced DataStore object.'],
      ['Activate', 'Activation moves them to the active data and can record the changes in a change log.', [['Before', 'Inbound table'], ['After', 'Active data, change log']]],
      ['Schedule and query', 'Process chains run the steps in order, and queries report on the objects.'],
    ],
    failures: [
      ['Yesterday’s data is missing in reports', 'A process chain stopped, or data was loaded but not activated.', 'Monitor chains, restart from the failed step and alert when a chain ends late.'],
      ['Totals double after a reload', 'Delta and full loads were mixed without removing the earlier requests.', 'Know the delta method of each source and delete or selectively remove before a repair load.'],
    ],
    tradeoffs: [
      ['Keep the change log', 'Later layers can take deltas and loads can be traced.', 'More space and clean-up jobs.'],
      ['Persist in several layers', 'Rebuild without going back to the source.', 'Storage and longer load chains.'],
    ],
    notFor: ['Operational reporting on this minute’s documents. S/4HANA analytics reads them directly.'],
    security: ['Analysis authorisations limit rows by characteristics such as company code. Transaction roles from the source do not apply.'],
    cost: ['A platform to run, upgrade and staff. Unused loads keep consuming time and space.'],
    traps: [
      ['Loaded data is immediately visible as active data.', 'In a standard DataStore object it must be activated first.'],
      ['BW and S/4HANA embedded analytics are the same.', 'BW is a separate warehouse holding history from many sources.'],
    ],
    senior: [
      ['A month of data is wrong in a report. How do you repair it?', 'Find the layer where it went wrong, stop dependent chains, correct at source or reload that selection, reactivate and reconcile to source totals.'],
      ['When do you keep BW and when move?', 'Keep it where history and complex models still serve users. Move by business area when the target can match the figures and the effort pays back.'],
    ],
    links: [link('SAP Learning: administer DataStore objects', `${L}/implementing-a-data-warehouse-using-sap-bw-4hana/administrating-datastore-objects-advanced-_c7b8c197-57da-4554-99c5-8e6b29554b0f`)],
  }),
  btp: entry({
    inside: [
      ['Global account', 'The contract level, where bought services and quotas sit.'],
      ['Subaccounts', 'Each has its own region, users and trust settings. They often map to development, test and production.'],
      ['Entitle and subscribe', 'Quota is assigned to a subaccount, then a service is subscribed or an instance created.', [['First', 'Entitlement'], ['Then', 'Subscription or instance']]],
      ['Connect to systems', 'Destinations hold target addresses and authentication. Cloud Connector reaches on-premise systems without opening inbound ports.'],
    ],
    failures: [
      ['A service cannot be created', 'The subaccount has no entitlement or the region does not offer it.', 'Assign quota to the subaccount and check service availability for the region and plan.'],
      ['Calls to on-premise fail after a change', 'Cloud Connector mapping, certificate or the back-end user mapping is wrong.', 'Check the connector status and access control list, then trace principal propagation step by step.'],
    ],
    tradeoffs: [
      ['Many subaccounts', 'Clear separation of stages and teams.', 'More to configure and keep alike.'],
      ['Principal propagation', 'The back end sees the real user.', 'Certificates and mapping rules to maintain.'],
      ['Technical user', 'Simple to set up.', 'The audit trail shows one user for everyone.'],
    ],
    notFor: ['Changing the S/4HANA core. It runs side-by-side extensions that call released interfaces.'],
    security: ['Decide the identity provider per subaccount, give few people account administration and rotate destination credentials.'],
    cost: ['Consumption contracts bill usage. Watch usage reports and remove instances created for trials.'],
    traps: [
      ['An entitlement means the service is running.', 'It only permits it. A subscription or instance must still be created.'],
      ['A subaccount can spread over several regions.', 'A subaccount sits in one region.'],
    ],
    senior: [
      ['How would you structure accounts for a company?', 'Separate stages at least, add subaccounts where regions or owners differ, automate their setup and define naming and cost ownership first.'],
      ['Side-by-side or in-app extension?', 'In-app when it needs the data and transaction of the core. Side-by-side for its own data model, outside users or a different life cycle.'],
    ],
    links: [link('SAP Learning: BTP account model', `${L}/operating-sap-business-ai-platform/explaining-sap-btp-account-model_fffc62c9-3111-4745-89a0-75add7bffc3d`)],
  }),
  is: entry({
    inside: [
      ['Receive', 'A sender adapter takes the message by HTTP, IDoc, SFTP or another protocol, or polls for it.'],
      ['Process', 'An integration flow converts, maps, enriches and routes it step by step.'],
      ['Send', 'A receiver adapter calls the target with credentials from the security material.'],
      ['Persist and monitor', 'A queue between two flows keeps a message for retry. The monitor shows each message as completed, failed or retrying.', [['Sync', 'Caller waits'], ['Queued', 'Retry later']]],
    ],
    failures: [
      ['Duplicate documents in the target', 'A retry sent a message the target had already processed.', 'Make the receiver idempotent with a stable business key, or check before creating.'],
      ['All calls to one partner fail on one day', 'A certificate or client secret expired.', 'Track expiry dates, renew early and test the new one before the switch.'],
      ['Flows run out of memory', 'A large file is loaded whole and converted in memory.', 'Split into chunks, stream where the step allows and avoid holding copies in properties.'],
    ],
    tradeoffs: [
      ['Synchronous call', 'The caller gets the result at once.', 'Both systems must be up together.'],
      ['Queue between sender and receiver', 'Survives a target outage with retries.', 'Order, duplicates and backlog need design.'],
      ['Prebuilt content', 'Faster start on standard scenarios.', 'Changes must be kept through content updates.'],
    ],
    notFor: ['Bulk analytics loads of very large volumes. Use data replication tools.', 'Holding business rules that belong in the applications.'],
    security: ['Keep passwords, keys and certificates in security material, never in a mapping or script, and mask personal data in traces.'],
    cost: ['Priced on capabilities and usage such as messages. Chatty polling interfaces add volume for nothing.'],
    traps: [
      ['Adding a JMS queue gives exactly once delivery.', 'SAP’s guidance is that the queue and the database are not one transaction, so the receiver must still handle duplicates.'],
      ['A completed message means the business document exists.', 'It means the flow ended. The target can accept a call and reject the content later.'],
    ],
    senior: [
      ['How do you design error handling?', 'Separate errors that pass with time from errors in the data, retry only the first, park the second with the business key and tell a named owner.'],
      ['How do you move flows between stages?', 'Transport packages, keep endpoints and credentials as externalised parameters or deployed security material per stage, and never edit in production.'],
    ],
    links: [link('SAP Help: exactly once and idempotent receivers', 'https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/f96cf276c37d424f9a5b3e63778cf0ae.html')],
  }),
  fiori: entry({
    inside: [
      ['User opens the launchpad', 'It shows the apps that the user’s roles allow, grouped in pages and tiles.'],
      ['Role gives a catalog', 'A role assigns business catalogs with the apps and the services they call.'],
      ['App calls a service', 'The UI5 app reads and writes through an OData service on the back end.'],
      ['Back end checks', 'Business authorisation checks still run for the data and action, whatever the screen shows.', [['Tile', 'From catalog'], ['Data', 'From authorisation']]],
    ],
    failures: [
      ['A tile is missing', 'The role lacks the catalog, or the assignment has not taken effect.', 'Check the user’s roles and catalogs and clear the launchpad cache.'],
      ['The tile opens with a service error', 'The OData service is not active or the user lacks authorisation for it.', 'Activate the service and read the gateway error log and the authorisation trace.'],
      ['An app is slow', 'Large lists load without filters or many calls run one by one.', 'Page and filter on the server and look at the network calls in the browser.'],
    ],
    tradeoffs: [
      ['Standard app', 'Supported and updated by SAP.', 'May show more or less than the job needs.'],
      ['Key user adaptation', 'Fields and variants without code.', 'Limited to what the app allows.'],
      ['Custom app', 'Fits the task exactly.', 'You maintain it through upgrades.'],
    ],
    notFor: ['Deciding who may post what. Authorisations in the back end do that.'],
    security: ['Build roles per job, not per person, and test them. Hiding a tile does not remove the permission behind it.'],
    cost: ['Role and catalog design is the main effort, more than switching apps on.'],
    traps: [
      ['Giving the catalog is enough for the app to show data.', 'The user also needs the back-end authorisations for the business objects.'],
      ['Every SAP GUI transaction has been replaced by a native app.', 'Some tasks still use classic screens, which can be opened from the launchpad.'],
    ],
    senior: [
      ['How do you roll out Fiori to a team that likes SAP GUI?', 'Pick apps that remove real steps, design a page per role, train on their own tasks and keep the old transaction until the app proves itself.'],
      ['A user says access is missing. How do you find it?', 'Reproduce, then run the authorisation trace and check the failed object and value before changing any role.'],
    ],
    links: [],
  }),
  abap: entry({
    inside: [
      ['Model data', 'Core data services views define data and its meaning, with access control rules.'],
      ['Define behaviour', 'A RAP behaviour definition says which create, update, delete and actions exist and how they are validated.'],
      ['Expose a service', 'The model is published as an OData or other service for an app or an integration.'],
      ['Use released APIs only', 'ABAP Cloud lets code call only SAP objects released for it, so SAP can change internals in upgrades.', [['Contract C1', 'Use in your own code']]],
    ],
    failures: [
      ['Old code does not compile in ABAP Cloud', 'It reads SAP tables directly or calls unreleased objects.', 'Replace with a released view or API, or keep a small wrapper in classic ABAP and release it.'],
      ['Saving works in the app but not through the API', 'Validation was written in the screen logic, not in the behaviour.', 'Put validations and determinations in the behaviour so every caller passes them.'],
    ],
    tradeoffs: [
      ['Released APIs only', 'Upgrades break far less.', 'Some things have no released API yet.'],
      ['Managed RAP scenario', 'The framework handles saving.', 'Less control over unusual save logic.'],
      ['Side-by-side on BTP', 'Own release cycle.', 'Data must travel through services.'],
    ],
    notFor: ['Changes that configuration or key user tools already cover.'],
    security: ['Put access control on the data model and authorisation checks in the behaviour. A service without them exposes rows to every caller.'],
    cost: ['Rewriting old custom code is real work. Removing unused code first makes it much smaller.'],
    traps: [
      ['ABAP Cloud means the code must run on BTP.', 'It runs in S/4HANA too. It is a language and API restriction, not only a place.'],
      ['Any SAP table can be read in ABAP Cloud if the user has authorisation.', 'Only released objects can be used, whatever the user’s roles are.'],
    ],
    senior: [
      ['How do you make a custom code estate clean core?', 'Measure usage, delete dead code, classify the rest as configuration, key user change, released API extension or exception, and track the exceptions.'],
      ['Where do you put a rule that must always hold?', 'In the business object behaviour or a released extension point, so screens, APIs and jobs all pass it.'],
    ],
    links: [link('SAP Help: released APIs', 'https://help.sap.com/docs/abap-cloud/abap-cloud/public-released-apis')],
  }),
  build: entry({
    inside: [
      ['A trigger starts it', 'A form, an API call, an event or a schedule creates a process instance.'],
      ['Steps run', 'Approvals wait for people, decision tables apply rules and actions call APIs.'],
      ['Automations for screens', 'Where there is no API, a recorded automation can drive an application through a desktop agent.'],
      ['Watch instances', 'Running and failed instances are monitored, and visibility dashboards show status and delays.'],
    ],
    failures: [
      ['An instance hangs for weeks', 'An approval went to someone who left or never looks.', 'Set deadlines with escalation and resolve approvers from roles or data, not from fixed names.'],
      ['A screen automation breaks', 'The application screen changed.', 'Prefer an API action, and test automations after each application update.'],
      ['A record is created twice', 'A failed action was retried after the target had already saved.', 'Send a stable reference and check for it before creating.'],
    ],
    tradeoffs: [
      ['Low code by business experts', 'Fast delivery near the problem.', 'Needs review, naming and ownership or it sprawls.'],
      ['API action', 'Stable and fast.', 'Needs an API and someone to model it.'],
      ['Screen automation', 'Works without an API.', 'Fragile and tied to a machine and login.'],
    ],
    notFor: ['High volume system to system messaging. An integration flow does that better.', 'Replacing a process the application already supports with its own workflow.'],
    security: ['Automations act with a real account. Give it only what the task needs and keep secrets out of the steps.'],
    cost: ['Priced on users and runs. Count the time to maintain each automation as part of its return.'],
    traps: [
      ['Low code needs no testing or transport.', 'It is software: test it, version it and move it between stages.'],
      ['A decision table is the same as hard coding the rule in a step.', 'A decision is a separate object that can be changed and reused without redrawing the process.'],
    ],
    senior: [
      ['When would you refuse a citizen developer request?', 'When it posts to core finance without review, copies sensitive data out, or duplicates standard function. Offer the standard or a reviewed build instead.'],
      ['How do you govern many small apps?', 'One register with owner, data used and review date, separate environments, and removal of unused ones.'],
    ],
    links: [link('SAP Developers: process automation basics', 'https://developers.sap.com/concepts/process-automation-basics/')],
  }),
  'event-mesh': entry({
    inside: [
      ['Something changes', 'An application publishes a small event, such as an order created, with an identifier.'],
      ['The broker routes it', 'The event goes to a topic. Queues subscribed to that topic each receive a copy.', [['Topic', 'Address'], ['Queue', 'Holds until consumed']]],
      ['A consumer acknowledges', 'It reads from its queue or gets a webhook call, then confirms. Unconfirmed messages come again.'],
      ['It reads the detail', 'The consumer often calls the source API to get the current data for that identifier.'],
    ],
    failures: [
      ['Events are lost', 'No queue was subscribed when they were published, or best effort delivery was used.', 'Create the subscription first and use at least once delivery with acknowledgement.'],
      ['The same change is applied twice', 'At least once delivery sent it again after a timeout.', 'Make consumers idempotent with the event id or business key and version.'],
      ['One bad message blocks or loops', 'The consumer keeps failing on it.', 'Set a maximum redelivery count with a dead message queue and alert on it.'],
    ],
    tradeoffs: [
      ['Small event with an id', 'Little data spread and no stale payload.', 'The consumer must call back.'],
      ['Event with full data', 'No callback needed.', 'Larger, more sensitive and can be out of date.'],
      ['Events instead of polling', 'Faster and less load.', 'Harder to see what was missed, so reconcile.'],
    ],
    notFor: ['Request and answer calls where the caller needs a result now.', 'Moving large files or full data loads.'],
    security: ['Limit which clients may publish or consume each topic namespace and keep personal data out of event payloads.'],
    cost: ['Billed on message volume and queue use. Unused queues fill up and hit limits.'],
    traps: [
      ['QoS 1 delivers exactly once.', 'It is at least once. Duplicates are possible.'],
      ['Two consumers on one queue each get every message.', 'They share the messages. Give each consumer application its own queue to get a copy.'],
    ],
    senior: [
      ['How do you stay correct when events arrive out of order?', 'Treat the event as a hint, read the current state from the source, or compare a version or change time before applying.'],
      ['How do you prove nothing was missed?', 'Run a periodic reconciliation between source and consumer and republish or repair the difference.'],
    ],
    links: [
      link('SAP Help: Event Mesh queues', 'https://help.sap.com/docs/integration-suite/isuite-event-mesh/queues'),
      link('SAP Learning: Event Mesh in Integration Suite', `${L}/sap-integration-suite/understanding-the-event-mesh-capability-in-sap-integration-suite_a436e2ab-c040-412f-b05a-9f2f7b9d5cf2`),
    ],
  }),
  identity: entry({
    inside: [
      ['User opens an SAP cloud app', 'The app redirects to Identity Authentication.'],
      ['Sign in', 'Identity Authentication checks the user itself or passes the request to the company identity provider, using SAML or OpenID Connect.', [['Proxy mode', 'Company directory signs in']]],
      ['App trusts the token', 'The app receives a signed assertion and finds its own user by a matching identifier.'],
      ['Provisioning keeps users', 'Identity Provisioning jobs create, update and remove users and groups in target systems.'],
    ],
    failures: [
      ['Sign-in works but the app says unknown user', 'The identifier sent does not match the user record in the app.', 'Agree one identifier and configure the same attribute on both sides.'],
      ['A leaver keeps access', 'Removal was not provisioned, or a local password still works.', 'Run delta and full provisioning, monitor job errors and close local logins.'],
      ['Everyone is locked out one morning', 'A signing certificate between the providers expired.', 'Track expiry, exchange new metadata early and keep an emergency administrator.'],
    ],
    tradeoffs: [
      ['Proxy to the company provider', 'One sign-in policy and multi-factor in one place.', 'An extra hop that both teams must run.'],
      ['Users held in the SAP service', 'Simple for external users.', 'Another password store and joiner process.'],
    ],
    notFor: ['Deciding what a user may do inside each application. Roles in the application do that.'],
    security: ['Require multi-factor for administrators, limit who can change trust settings and review provisioning filters before a first run.'],
    cost: ['Included with many SAP cloud subscriptions; the effort is in identifier design and keeping feeds clean.'],
    traps: [
      ['Identity Authentication and Identity Provisioning are the same.', 'One signs users in. The other creates and removes their accounts.'],
      ['Provisioning users also creates business partners.', 'It manages user accounts. Business master data comes from the applications and their integrations.'],
    ],
    senior: [
      ['How do you roll out single sign-on across several SAP clouds?', 'One trust to the company provider through Identity Authentication, one identifier rule, then connect apps one by one with a tested fallback.'],
      ['How do you protect a first provisioning run?', 'Test with a filter on a few users, check what would be deleted or changed, then widen.'],
    ],
    links: [link('SAP Help: Cloud Identity Services integration', 'https://help.sap.com/docs/cloud-identity/system-integration-guide/system-integration-guide-for-sap-cloud-identity-services')],
  }),
  grc: entry({
    inside: [
      ['Rules define risk', 'A rule set lists pairs of actions that one person should not hold together, mapped to transactions and permissions.'],
      ['Request access', 'A user asks for a role and the request is analysed for risk before approval.'],
      ['Resolve or mitigate', 'The risk is removed by changing roles, or accepted with a documented control and an owner.'],
      ['Emergency and review', 'Firefighter access is granted for a limited time and logged, and roles are reviewed on a schedule.', [['Normal', 'Role based'], ['Emergency', 'Logged and reviewed']]],
    ],
    failures: [
      ['Thousands of violations and no action', 'Wide roles and a rule set nobody tailored.', 'Fix the highest risks and the most used roles first, then redesign roles by job.'],
      ['Audit finds unreviewed emergency use', 'Logs are produced but nobody signs them off.', 'Name a controller per firefighter ID and track overdue reviews.'],
      ['A mitigating control exists only on paper', 'It was assigned to clear a report.', 'State who checks what and how often, and keep the evidence.'],
    ],
    tradeoffs: [
      ['Strict separation', 'Low fraud risk.', 'Small teams cannot cover absences.'],
      ['Mitigating controls', 'Work continues with a check.', 'Manual effort that must really happen.'],
    ],
    notFor: ['Replacing role design. It reports and controls what roles grant.'],
    security: ['The people who maintain rules and approve access must not approve their own requests.'],
    cost: ['Licence plus the business time of risk owners, which is usually the harder part to get.'],
    traps: [
      ['Mitigating a risk removes it.', 'The access stays. A control is added to detect or prevent misuse.'],
      ['Identity Access Governance has replaced Access Control.', 'SAP offers IAG as a cloud service with similar functions. It does not replace Access Control.'],
    ],
    senior: [
      ['Who owns segregation of duties risk?', 'The business process owner accepts or removes it. IT runs the tool but does not decide the risk.'],
      ['How do you prepare for go-live?', 'Design roles with the rule set from the start, simulate user assignments before go-live and have firefighter access ready with reviewers named.'],
    ],
    links: [link('SAP Learning: SAP Access Control', `${L}/exploring-the-fundamentals-of-sap-system-security/describing-sap-access-control_d8e2aac1-e2ff-4d2e-ae86-d06fcfaa1f85`)],
  }),
  'cloud-alm': entry({
    inside: [
      ['Set up the project', 'Scope, team, phases and tasks are defined against the processes to introduce.'],
      ['Requirements and features', 'Gaps become requirements, grouped into features that carry the changes.'],
      ['Test', 'Test cases are prepared, put into plans and executed, with defects tracked.', [['Test case', 'Prepared, then executed']]],
      ['Deploy and operate', 'Features collect transports for deployment. In operation, jobs, interfaces and integrations are monitored.'],
    ],
    failures: [
      ['A change reaches production untracked', 'A transport was imported outside the feature process.', 'Assign every transport to a feature and check the landscape for strays.'],
      ['Testing looks complete but users find basic errors', 'Test cases cover screens, not end to end processes with real data.', 'Test the process chain across modules and interfaces, and trace tests to requirements.'],
      ['A night job failed unnoticed', 'Monitoring has no alert or no owner for it.', 'Monitor the critical jobs and interfaces with named recipients.'],
    ],
    tradeoffs: [
      ['Follow the delivered process content', 'Fast, structured start.', 'Needs trimming to the real scope.'],
      ['Tight change control', 'Traceable releases.', 'Urgent fixes wait unless an emergency path exists.'],
    ],
    notFor: ['Being the integration or business system. It plans, tracks and watches.'],
    security: ['Monitoring access to many systems is powerful. Limit technical users and project roles.'],
    cost: ['SAP includes it in cloud subscriptions and maintenance agreements; the cost is keeping content current.'],
    traps: [
      ['Cloud ALM and Solution Manager are the same product.', 'They are different tools. Cloud ALM is SAP’s cloud service and does not copy every Solution Manager function.'],
      ['A test case can be executed as soon as it is written.', 'In Cloud ALM its preparation status has to be set to Prepared first.'],
    ],
    senior: [
      ['How do you know a release is ready?', 'Every feature traced to requirements, tests passed on the current build, open defects accepted by owners, and a rehearsed deployment and fallback.'],
      ['What do you monitor on day one?', 'Interfaces, background jobs, business exceptions such as blocked invoices and failed postings, each with an owner.'],
    ],
    links: [link('SAP Support: change and deployment management', 'https://support.sap.com/en/alm/sap-cloud-alm/implementation/sap-cloud-alm-implementation-expert-portal/change-deployment-management.html')],
  }),
  signavio: entry({
    inside: [
      ['Model the intended process', 'BPMN diagrams describe how the work should run, with roles and decisions.'],
      ['Extract events', 'System records become an event log with a case id, an activity name and a time.', [['Case id', 'Which instance'], ['Activity', 'What happened'], ['Time', 'When']]],
      ['Mine it', 'The log is turned into the real paths, with their frequency and duration.'],
      ['Compare and act', 'Differences from the model, rework and waits point to what to change, then measure again.'],
    ],
    failures: [
      ['The mined process looks like spaghetti', 'Too many activities and variants at once.', 'Narrow the scope, group minor activities and study the most frequent variants first.'],
      ['Durations are wrong', 'Timestamps are dates only, or come from a batch job that stamps later.', 'Check how each time is created before drawing conclusions.'],
      ['Counts do not match the business', 'The case id chosen is the wrong object, such as request instead of order.', 'Pick the case id from the question being asked and reconcile to source counts.'],
    ],
    tradeoffs: [
      ['Frequent data refresh', 'Problems are seen sooner.', 'More extraction load and pipeline care.'],
      ['Detailed event types', 'Finer diagnosis.', 'Harder to read and to maintain.'],
    ],
    notFor: ['Executing the process. It analyses and documents it.'],
    security: ['Event logs name users. Pseudonymise where staff performance must not be tracked and agree this with employee representatives.'],
    cost: ['Most effort goes into getting and cleaning the event data.'],
    traps: [
      ['Process mining shows why a delay happens.', 'It shows where and how often. The reason needs the people who do the work.'],
      ['A process model and a mined process are the same thing.', 'One is what was designed, the other is what the logs show.'],
    ],
    senior: [
      ['How do you turn a finding into value?', 'Size it in cases, days or money, name an owner, change one thing and compare the same measure afterwards.'],
      ['What can the log not show?', 'Work outside the system, such as email and phone, and steps that write no timestamp.'],
    ],
    links: [link('SAP Learning: data for process mining', `${L}/analyzing-business-processes-with-sap-signavio-solutions/data-requirements-and-setup_c3cc0080-8486-4157-824f-d37acce55c0e`)],
  }),
  leanix: entry({
    inside: [
      ['Record fact sheets', 'Applications, business capabilities, technical components and interfaces each get a fact sheet.'],
      ['Link them', 'Relations show which application supports which capability and depends on which component.'],
      ['Assess', 'Fit, lifecycle and ownership data show what is duplicated, unsupported or unowned.'],
      ['Plan the change', 'A target picture and roadmap say what to keep, replace or retire.'],
    ],
    failures: [
      ['The inventory is stale in a year', 'Data was typed once with no owner.', 'Assign an owner per fact sheet, survey on a cycle and feed from discovery sources where possible.'],
      ['Nobody uses the reports', 'Data was collected without a decision it should support.', 'Start from a question, such as which systems block the S/4HANA move, and collect only that.'],
    ],
    tradeoffs: [
      ['Fine grained model', 'Precise impact analysis.', 'Far more upkeep.'],
      ['Few mandatory fields', 'Teams fill them in.', 'Some questions cannot be answered.'],
    ],
    notFor: ['Process execution or monitoring of running systems.'],
    security: ['A full map of applications and their weak points is sensitive. Restrict export and editing.'],
    cost: ['Licence grows with the landscape recorded; keeping data true is the larger cost.'],
    traps: [
      ['LeanIX and Signavio do the same job.', 'Signavio looks at processes. LeanIX looks at the applications behind them.'],
      ['A technical scan alone gives an architecture inventory.', 'It finds software, not the business capability it serves or who decides about it.'],
    ],
    senior: [
      ['How do you use it in an S/4HANA programme?', 'List the interfaces and applications touching the old system, decide keep, replace or retire for each, and order work by dependencies.'],
      ['How do you find candidates to retire?', 'Capabilities served by several applications, low fit, end of support dates and low use, then check with the owners.'],
    ],
    links: [link('SAP LeanIX docs: fact sheets', 'https://docs-eam.leanix.net/docs/factsheets')],
  }),
  walkme: entry({
    inside: [
      ['A layer on the screen', 'A browser extension or snippet lets guidance appear over the application without changing it.'],
      ['Author the guidance', 'Steps are attached to screen elements, with conditions for who sees what and when.'],
      ['Guide the user', 'Walk-throughs, hints and checks appear while the person works.'],
      ['Measure', 'Usage data shows where users stop or repeat, which guides the next change.'],
    ],
    failures: [
      ['A step points at nothing', 'The application screen changed and the element is no longer found.', 'Test guidance against each release in a test system before users see it.'],
      ['Users close every pop-up', 'Too much guidance shown to everyone.', 'Target by role and first use, and retire what usage shows nobody needs.'],
    ],
    tradeoffs: [
      ['Guidance on screen', 'Help at the moment of need without code changes.', 'Content that must be maintained for each release.'],
      ['Fixing the screen instead', 'Removes the problem.', 'Needs development, or is not possible in a cloud app.'],
    ],
    notFor: ['Enforcing controls. Users can ignore guidance, so validations belong in the application.'],
    security: ['It can see what is on screen. Exclude personal and secret fields from collected data and review who can publish content.'],
    cost: ['Licence plus authors. Count upkeep per release, not only the first build.'],
    traps: [
      ['WalkMe changes the underlying application.', 'It works on top of the screen. The application and its data rules stay the same.'],
      ['High completion of a walk-through proves adoption.', 'Check the business measure, such as fewer errors or less rework.'],
    ],
    senior: [
      ['When is guidance the wrong answer?', 'When the process itself is confusing or a mandatory rule must hold. Change the process or add a system check.'],
      ['How do you justify it?', 'Pick one process with known errors or tickets, measure before, guide, and measure the same after.'],
    ],
    links: [],
  }),
  joule: entry({
    inside: [
      ['User asks', 'The question is typed or spoken inside an SAP application.'],
      ['Intent is matched', 'Joule picks a skill, agent or document search that fits the request.'],
      ['It calls as the user', 'Data and actions are requested with the signed-in user’s identity, so application authorisations apply.'],
      ['It answers or acts', 'The result is shown, with links into the app. Changes should be confirmed before they are made.'],
    ],
    failures: [
      ['A colleague gets data, this user does not', 'Roles differ or a role change has not reached the assistant yet.', 'Check the role in the application first, then provisioning and sync.'],
      ['The answer is confident and wrong', 'The model misread the question or used an old document.', 'Verify figures in the source screen, curate the documents and report the case.'],
      ['It cannot do a task', 'No skill exists for it.', 'Build a custom skill over a released API, or send the user to the app.'],
    ],
    tradeoffs: [
      ['Question answering only', 'Low risk.', 'The user still does the work.'],
      ['Letting it act', 'Fewer clicks.', 'Needs confirmation steps, audit and testing.'],
    ],
    notFor: ['Unreviewed postings or decisions about people.', 'Exact, repeatable reporting. Use the report.'],
    security: ['Over-wide roles become easier to exploit by asking. Clean up authorisations before rollout.'],
    cost: ['Some capabilities are included and others use paid AI units. Check which before promising use cases.'],
    traps: [
      ['Joule has its own access to all company data.', 'It works within the signed-in user’s permissions.'],
      ['If Joule says an action is done, no check is needed.', 'Check the business document it created or changed.'],
    ],
    senior: [
      ['How do you roll out an assistant safely?', 'Pick read-only cases first, test with real questions and expected answers, review roles, then add actions with confirmation and logs.'],
      ['How do you measure it?', 'Task completion, time saved and wrong answer rate on a fixed test set, not the number of chats.'],
    ],
    links: [link('SAP Architecture Center: Joule', 'https://architecture.learning.sap.com/docs/ref-arch/06ff6062dc/2')],
  }),
  aicore: entry({
    inside: [
      ['Deploy', 'A model or an orchestration service is deployed in a resource group and gets an endpoint.'],
      ['Prepare the call', 'A template builds the prompt. Grounding adds passages from your documents.'],
      ['Protect', 'Data masking can anonymise or pseudonymise personal data, and content filters check input and output.', [['Order', 'Template, ground, mask, filter, model']]],
      ['Operate', 'AI Launchpad manages deployments, and runs are monitored for use and errors.'],
    ],
    failures: [
      ['Answers ignore company facts', 'Grounding retrieved the wrong passages or none.', 'Inspect retrieved chunks, fix the source documents and indexing, and test retrieval on its own.'],
      ['The bill grows with no users', 'Training or custom deployments were left running.', 'Stop unused deployments and set quotas per resource group.'],
      ['A new model version changes answers', 'The model was upgraded without tests.', 'Pin versions where possible and run an evaluation set before switching.'],
    ],
    tradeoffs: [
      ['Hosted models through the hub', 'Choice of models with one set of controls.', 'Token cost and model retirement dates.'],
      ['Own model on AI Core', 'Full control.', 'You train, serve and monitor it.'],
      ['Masking', 'Less personal data sent.', 'Some answers lose needed detail.'],
    ],
    notFor: ['Rules that must be exact and auditable. Use code or a decision table.'],
    security: ['Keep service keys secret, separate resource groups per use case and treat retrieved documents as untrusted input.'],
    cost: ['Model tokens, compute for deployments and storage for grounding all add up separately.'],
    traps: [
      ['AI Core and AI Launchpad are the same.', 'AI Core runs the workloads. AI Launchpad is the place to manage them.'],
      ['Content filtering makes answers correct.', 'Filters screen harmful content. Accuracy needs grounding and evaluation.'],
    ],
    senior: [
      ['How do you move a prototype to production?', 'Fix an evaluation set, version prompts and models, add filtering and masking, log with care, set limits and name an owner.'],
      ['Retrieval or fine tuning?', 'Retrieval for facts that change and need sources. Fine tuning for a stable style or task, only after prompting and retrieval fall short.'],
    ],
    links: [link('SAP Learning: orchestration service', `${L}/discovering-sap-s-generative-ai-hub/discovering-the-orchestration-service`)],
  }),
  questions: entry({
    inside: [
      ['Start from the document', 'Ask which document exists, what it posted and what the next step needs. Most scenario questions fall out of the document flow.', [['Sales', 'Order, delivery, goods issue, billing, payment'], ['Purchasing', 'Requisition, order, receipt, invoice, payment']]],
      ['Ask where money moves', 'Separate steps that only record from steps that post to the ledger.'],
      ['Ask who owns the setting', 'Decide whether the cause is master data, configuration, authorisation or the transaction itself.'],
      ['Say the release', 'Name S/4HANA or ECC and cloud or private where the answer differs, such as tables, business partner or credit management.'],
    ],
    failures: [
      ['You name a transaction but not the check', 'The answer was memorised as codes.', 'Explain what the system validates and what document results, then give the app or code.'],
      ['You answer the wrong module', 'The symptom appears in one module and starts in another.', 'Trace back the document flow to the first step that differs from expectation.'],
      ['You guess a table name', 'Trying to sound exact.', 'Give the business object and how you would look it up.'],
    ],
    tradeoffs: [
      ['Broad view across modules', 'Fits integration and architect questions.', 'Less depth on one module’s settings.'],
      ['Deep in one module', 'Fits module certification.', 'Integration questions expose gaps.'],
    ],
    notFor: ['Replacing practice in a real system. Reading does not teach error messages.'],
    security: ['Expect questions on segregation of duties: say which two actions should not sit with one person and why.'],
    cost: ['Practice systems and exam attempts cost money. Check SAP’s current offers before planning.'],
    traps: [
      ['The longest or most technical option is right.', 'Exam answers turn on one word such as before, automatically or only. Read for it.'],
      ['ECC answers are fine for an S/4HANA exam.', 'Several areas changed, for example the universal journal and business partner.'],
    ],
    senior: [
      ['A posting is missing. How do you investigate?', 'Check the source document status, then the accounting document, the error log or blocked list, the account determination and the period.'],
      ['A client wants a custom change. What do you ask?', 'What business outcome, whether standard configuration covers it, the volume, who maintains it and what happens at upgrade.'],
    ],
    links: [link('SAP Learning: certifications', 'https://learning.sap.com/certifications')],
  }),
}

/** What a scenario lesson adds to the run it already shows: how it breaks, what the exam turns on, what a senior asks. */
const SAP_RUNS: Record<string, Partial<Depth>> = {
  'sap/o2c': entry({
    failures: [
      ['Revenue looks high but cash is late', 'Orders flow to billing while disputes and blocked items are not worked.', 'Follow each open receivable back through its document flow and give the block or dispute an owner.'],
      ['Delivered goods are never invoiced', 'A billing block or an incomplete item holds the delivery.', 'Review the billing due list and blocked documents before each close.'],
    ],
    traps: [['The sales order posts to the ledger.', 'The order records a promise. In the standard goods flow the first postings come at goods issue and billing.']],
    senior: [['Which two postings does a normal stock sale create before payment, and why two?', 'Goods issue moves cost out of inventory. Billing books the receivable and revenue. They can fall on different days, so matching them by period matters.']],
  }),
  'sap/o2c-order': entry({
    failures: [['A supplier ships goods the customer no longer wants', 'A supplier-to-customer order was changed and the purchase document was not.', 'Check the linked requisition or order whenever such a sales order changes or is rejected.']],
    traps: [['Deleting the item and rejecting it are equal.', 'Rejection keeps the item and records the reason, which reporting and audit need.']],
    senior: [['How do you decide which fields belong in the incompletion log?', 'Only those without which delivery, billing or reporting goes wrong. Too many fields teach users to enter dummy values.']],
  }),
  'sap/o2c-checks-and-holds': entry({
    failures: [['Credit cases pile up and shipments stall', 'No analyst is assigned or limits are far below real trade.', 'Assign cases by customer group, set reaction times and review limits with sales and finance.']],
    traps: [['Releasing the credit block also removes a delivery block.', 'They are separate blocks with separate owners. Each has to be cleared.']],
    senior: [['A large customer is over the limit on the last day of the quarter. What do you do?', 'Check exposure and overdue items, let the authorised analyst decide with a written reason, and never raise the limit just to get one order through.']],
  }),
  'sap/o2c-stock-and-shipping': entry({
    failures: [['The order shows confirmed stock that the picker cannot find', 'Book stock differs from the shelf, or another demand took it.', 'Correct the delivery quantity, post the inventory difference and check the availability check scope.']],
    traps: [['Saving the delivery reduces stock.', 'Stock and cost move when goods issue is posted.']],
    senior: [['Sales wants partial shipments for everyone. What is the trade-off?', 'Customers get goods sooner, but freight, handling and invoice count rise. Set it per customer or item, not globally.']],
  }),
  'sap/o2c-billing': entry({
    failures: [['A billing document exists but finance shows nothing', 'Release to accounting failed on account determination, a closed period or master data.', 'Read the log, fix the cause and release that same document to accounting.']],
    traps: [['A wrong posted invoice can be edited.', 'It is cancelled, which creates a reversing document, and then billed again.']],
    senior: [['How do you find revenue that is missing at month end?', 'Compare goods issues without billing, billing blocks and billing documents not released to accounting, then decide on accruals for what cannot be billed in time.']],
  }),
  'sap/o2c-returns-and-complaints': entry({
    failures: [['A credit was given but the goods never came back', 'The credit memo was released without waiting for the return receipt.', 'Hold the credit with a billing block until the goods are received and checked.']],
    traps: [['A free replacement needs no accounting at all.', 'No invoice is made, but goods issue still posts the cost.']],
    senior: [['How do you control credit memo abuse?', 'Require a reference and reason, block above a limit for approval, separate who requests from who approves and report by user and customer.']],
  }),
  'sap/o2c-payment': entry({
    failures: [['A customer is dunned for an invoice they paid', 'The money arrived but was not applied to the item.', 'Match unapplied cash daily and check open credits before the dunning run.']],
    traps: [['A partial payment and a residual item are the same.', 'Partial keeps the original invoice open with the payment beside it. Residual clears it and opens a new item for the rest.']],
    senior: [['Which do you prefer, partial or residual?', 'Partial keeps the original due date and ageing. Residual is cleaner to read but restarts the item, which can hide how old the debt is.']],
  }),
  'sap/p2p': entry({
    failures: [['Suppliers call about unpaid invoices', 'Invoices are blocked for quantity or price and nobody owns them.', 'Work the blocked invoice list weekly with a named owner per blocking reason.']],
    traps: [['A purchase order creates a liability in the ledger.', 'The liability appears with the goods receipt on GR/IR and becomes a payable at invoice receipt.']],
    senior: [['What makes three-way match work in practice?', 'Orders raised before delivery, receipts posted on the day, sensible tolerances and someone who clears differences. Most failures are process discipline.']],
  }),
  'sap/p2p-request-and-order': entry({
    failures: [['Goods arrive before there is an order', 'People phone the supplier and raise the order after.', 'Make ordering quick with catalogs and contracts, and refuse receipts without an order.']],
    traps: [['A requisition can be sent to the supplier.', 'It is internal. The purchase order is the commitment sent out.']],
    senior: [['How do you design approval limits?', 'By value and category, with few levels, substitutes for absences and no self-approval. Measure approval time and remove levels that never reject.']],
  }),
  'sap/p2p-receipt': entry({
    failures: [['GR/IR grows every month', 'Receipts and invoices do not match and leftovers are never reviewed.', 'Age the GR/IR items, chase missing invoices or returns and clear true leftovers with approval.']],
    traps: [['A goods receipt always raises stock.', 'For items assigned to a cost centre or project it books the expense instead.']],
    senior: [['How should over-delivery tolerance be set?', 'Per material group and supplier risk. A wide tolerance avoids dock delays but accepts goods nobody ordered.']],
  }),
  'sap/p2p-invoice': entry({
    failures: [['The same invoice is paid twice', 'It was entered with a different reference or date, so the check missed it.', 'Set the duplicate check fields, keep supplier records unique and review similar amounts before the payment run.']],
    traps: [['A price variance always changes stock value.', 'With a standard price it goes to price differences. With a moving average price it can adjust stock.']],
    senior: [['When is evaluated receipt settlement a good idea?', 'With trusted suppliers, stable agreed prices and exact goods receipts, because the receipt effectively becomes the invoice.']],
  }),
  'sap/p2p-differences': entry({
    failures: [['An invoice stays blocked although the cause is fixed', 'The release was not run again, or the block was set by hand.', 'Run the release for blocked invoices and remove manual blocks deliberately.']],
    traps: [['Releasing a blocked invoice corrects the difference.', 'It only allows payment. The variance stays where it was posted.']],
    senior: [['A block is older than 60 days. What do you check?', 'The reason per line, whether a delivery or credit memo is still expected, the buyer’s decision and the risk of losing the supplier relationship.']],
  }),
  'sap/p2p-payment': entry({
    failures: [['A due invoice is left out of the payment run', 'Missing bank details, payment block, wrong payment method or due date after the run window.', 'Read the proposal log and exception list before releasing the run.']],
    traps: [['The payment run proposal already pays.', 'The proposal is only a list to check. Posting and the bank file come when the run is carried out.']],
    senior: [['How do you protect payments from fraud?', 'Separate bank detail changes from payment release, verify changes by a second channel, keep dual approval on the bank file and alert on new accounts.']],
  }),
  'sap/s2p': entry({
    failures: [['Negotiated savings never appear', 'Buyers order outside the contract or at old prices.', 'Make the contract the default source and compare paid prices with contract prices.']],
    traps: [['Sourcing ends when the supplier is chosen.', 'The value comes only when orders, invoices and supplier performance follow the agreement.']],
    senior: [['How would you measure source to pay?', 'Spend under contract, price compliance, time from need to order, blocked invoice rate and on time delivery by supplier.']],
  }),
  'sap/s2p-sourcing': entry({
    failures: [['The cheapest supplier cannot deliver', 'Price was compared before capability and qualification.', 'Qualify first, state must-have criteria in the request and score against them.']],
    traps: [['Every purchase needs a new request for quotation.', 'If a valid contract or source exists, order against it.']],
    senior: [['Only one supplier can provide the item. How do you keep control?', 'Document the single source reason, check price against cost or market data, agree terms for supply security and plan a second source where feasible.']],
  }),
  'sap/s2p-award-and-contract': entry({
    failures: [['A contract exists but orders ignore it', 'It was not released, not linked as a source, or its validity or plant is wrong.', 'Release it and check validity, organisational levels and source settings with a test order.']],
    traps: [['A quantity contract and a value contract work alike.', 'One is used up by quantity, the other by money ordered.']],
    senior: [['When do you split an award?', 'When supply risk costs more than the volume discount lost. State the shares and check they can be followed in ordering.']],
  }),
  'sap/s2p-ordering': entry({
    failures: [['Orders are refused at a busy moment', 'The contract target or validity ran out unnoticed.', 'Watch consumption and end dates and start renewal before the limit is reached.']],
    traps: [['A contract is itself an order to deliver.', 'It fixes terms. Release orders call goods off against it.']],
    senior: [['Contract or scheduling agreement?', 'A contract for irregular call-offs with separate orders. A scheduling agreement for regular deliveries planned by dates.']],
  }),
  'sap/s2p-invoice-and-payment': entry({
    failures: [['A supplier keeps billing the old price', 'Their system was not updated after the new agreement.', 'Block or dispute, request the credit memo and confirm the price master data on both sides.']],
    traps: [['The invoice price overrides the order price.', 'The order price taken from the contract is the reference. A difference beyond tolerance blocks payment.']],
    senior: [['How do you handle price increases mid contract?', 'Check the clause, record a new validity period for the price, and do not accept it through invoice release.']],
  }),
  'sap/s2p-supplier-performance': entry({
    failures: [['Scores exist but nothing changes', 'Ratings are not shared with the supplier or used in awards.', 'Review scores in regular meetings, agree actions and weigh them in the next sourcing.']],
    traps: [['A good price makes a good supplier.', 'Late or poor deliveries cost money that the price does not show.']],
    senior: [['Which figures would you trust for a supplier rating?', 'Those from transactions: delivery date against confirmed date, quantity, inspection results and invoice accuracy. Keep opinion scores separate.']],
  }),
  'sap/r2r': entry({
    failures: [['The close takes days longer than planned', 'Tasks wait on each other and errors surface late.', 'List tasks with owners and dependencies, run checks before period end and track the critical path.']],
    traps: [['Closing the period produces the financial statements.', 'Accruals, valuations, reconciliations and checks come first. Statements report what was posted.']],
    senior: [['How would you shorten a ten day close?', 'Move work before period end, automate recurring entries and matching, remove reconciliations made unnecessary by one journal and set materiality.']],
  }),
  'sap/r2r-journal-entry': entry({
    failures: [['A journal posts to the wrong cost object', 'The template or upload carried an old assignment.', 'Reverse with a reason, post again and fix the template, then check master data validity.']],
    traps: [['A parked document already affects balances.', 'It waits for completion or approval and does not update account balances.']],
    senior: [['Which controls do you want on manual journals?', 'Approval above a threshold, no self-approval, attached evidence, restricted accounts and a review of entries near period end.']],
  }),
  'sap/r2r-closing-work': entry({
    failures: [['Intercompany balances never agree', 'The two companies post on different dates, rates or references.', 'Agree a cut-off, one rate source and a shared reference, then reconcile during the month.']],
    traps: [['Unrealised currency differences are final gains or losses.', 'They value open items on a date. The realised result is fixed when the item is paid.']],
    senior: [['Depreciation failed for some assets at close. What now?', 'Read the run log, fix the asset or cost object master data, run again for the period and confirm the ledger and asset accounting agree.']],
  }),
  'sap/r2r-year-and-group': entry({
    failures: [['Group figures contain sales to ourselves', 'Partner company is missing on postings, so elimination cannot find them.', 'Make trading partner mandatory where it applies and fix the source postings.']],
    traps: [['Balance carryforward closes the old year to postings.', 'It moves balances to the new year. Closing posting periods is a separate step.']],
    senior: [['An audit adjustment arrives after year end. How is it booked?', 'In a special period if still open, with approval and evidence, then carryforward and group data are updated and reports reissued if needed.']],
  }),
}

/** The beginner layer: one small bicycle maker, followed through each module with figures that add up. */
const SAP_BASICS: Record<string, Basics> = {
  'sap/fi': basics({
    plain: 'Financial accounting is the company’s official money record. Every event that changes what the company owns, owes, earns or spends is written as a posting: an entry with equal debit and credit sides. Banks, tax offices and owners read the result.',
    picture: 'A household notebook where every payment is written twice: where the money came from and where it went.',
    maps: [['The notebook', 'The ledger'], ['A heading such as rent or food', 'A general ledger account'], ['A note of who you still owe', 'An open item']],
    stops: 'A notebook can be corrected with an eraser. A posted accounting document is never erased; it is reversed by a new one.',
    title: 'A bicycle is sold for 500 plus tax and paid',
    steps: [
      ['Invoice the shop', 'The customer now owes 595: 500 for the bicycle and 95 tax at an illustrative 19%.', [['Debit receivable', '595'], ['Credit revenue', '500'], ['Credit output tax', '95']]],
      ['The item stays open', 'The 595 is listed against the customer until money arrives. That list is how late payers are found.'],
      ['The money arrives', 'The bank balance rises and the open item is cleared, which means marked as settled.', [['Debit bank', '595'], ['Credit receivable', '595']]],
      ['Read the result', 'Revenue shows 500, the bank shows 595 and 95 is still owed to the tax office.'],
    ],
    myths: [
      ['Debit means money out and credit means money in.', 'They are just the left and right side. What they do depends on the kind of account.'],
      ['Profit is the money in the bank.', 'Profit counts revenue and cost when they happen. Cash moves when someone pays.'],
    ],
    remember: 'Every business event becomes a balanced posting, and open items say who still owes whom.',
  }),
  'sap/co': basics({
    plain: 'Controlling is accounting for the managers inside the company. It takes the same costs as the books and asks who caused them: which department, order or product. Those buckets are called cost objects. It supports decisions, not tax returns.',
    picture: 'A family splitting the electricity bill by room to see which room uses the most.',
    maps: [['A room', 'A cost centre'], ['The whole bill', 'A cost in the ledger'], ['The rule for sharing it', 'An allocation']],
    stops: 'The family splits once after the fact. A company assigns most costs at the moment they are posted and shares only the rest later.',
    title: 'What did one batch of 10 bicycles cost?',
    steps: [
      ['Open an order', 'A production order for 10 bicycles collects the cost of this batch.'],
      ['Charge material', 'Frames and wheels worth 1,800 are issued to the order.', [['Material on order', '1,800']]],
      ['Charge work', 'Assembly takes 20 hours at an illustrative 40 per hour, which is 800.', [['Material', '1,800'], ['Assembly 20 x 40', '800'], ['Order total', '2,600']]],
      ['Compare with the plan', 'The plan said 250 per bicycle, so 2,500. Actual is 260 per bicycle. The difference of 100 is a variance to explain.', [['Plan', '2,500'], ['Actual', '2,600'], ['Variance', '100']]],
    ],
    myths: [
      ['Controlling is just a second set of books.', 'In S/4HANA both read the same journal line, so they should not need reconciling.'],
      ['A cost centre and a profit centre are the same.', 'A cost centre collects cost for a responsible area. A profit centre reports revenue and cost as if it were a small business.'],
    ],
    remember: 'Controlling asks of every cost: who caused it and was it planned?',
    first: ['sap/fi'],
  }),
  'sap/treasury': basics({
    plain: 'Treasury looks after cash. It answers: how much money do we have today, what comes in and goes out soon, and will we be able to pay? A company can be profitable and still fail because the money arrives after the bills fall due.',
    picture: 'Checking your bank balance and the bills on the fridge before agreeing to a holiday.',
    maps: [['The balance today', 'The cash position'], ['The bills on the fridge', 'Expected payments'], ['Borrowing from a relative', 'A credit line']],
    stops: 'A company holds accounts in several banks and currencies, and exchange rates change what those balances are worth.',
    title: 'Will the workshop get through next week?',
    steps: [
      ['Count today', 'The bank statements show 4,000.', [['Cash today', '4,000']]],
      ['Add what is due in', 'A shop is due to pay 595 for a bicycle.'],
      ['Take off what is due out', 'Wages of 5,000 and a supplier invoice of 800 are due.', [['Start', '4,000'], ['In', '+595'], ['Wages', '-5,000'], ['Supplier', '-800'], ['End of week', '-1,205']]],
      ['Act early', 'The forecast is 1,205 short, so treasury arranges credit or moves a payment date with the supplier’s agreement before the day comes.'],
    ],
    myths: [
      ['If sales are good, cash takes care of itself.', 'Fast growth often uses cash, because materials and wages are paid before customers pay.'],
      ['A forecast has to be exact to be useful.', 'It has to show shortfalls early. It is updated as real payments replace expectations.'],
    ],
    remember: 'Profit is an opinion about a period; cash is whether you can pay on Friday.',
    first: ['sap/fi'],
  }),
  'sap/group': basics({
    plain: 'A group is several companies with one owner. Group reporting adds their books together as if they were one company. Sales between them must be removed, because a company cannot earn money from itself. This removal is called elimination.',
    picture: 'Two housemates combining their spending: the 20 one lent the other is not extra money for the household.',
    maps: [['Each housemate', 'A subsidiary company'], ['The household', 'The group'], ['The 20 lent', 'An intercompany balance']],
    stops: 'Companies in a group can use different currencies and rules, so figures are converted and aligned before adding.',
    title: 'The bicycle maker owns a shop',
    steps: [
      ['Maker sells to its own shop', 'One bicycle goes from maker to shop for 300. The maker records revenue 300.'],
      ['Shop sells to a rider', 'The shop sells it for 500 and records revenue 500.'],
      ['Add the two', 'A plain sum shows revenue of 800.', [['Maker', '300'], ['Shop', '500'], ['Simple sum', '800']]],
      ['Eliminate the inside sale', 'The 300 between them is removed. The group really sold one bicycle for 500.', [['Simple sum', '800'], ['Elimination', '-300'], ['Group revenue', '500']]],
    ],
    myths: [
      ['Consolidation is adding up the spreadsheets.', 'Inside sales, inside debts and unsold inside profit must be taken out first.'],
      ['Every owned company counts only by the share owned.', 'With control, a subsidiary is usually included in full and the outside owners’ share is shown separately.'],
    ],
    remember: 'A group reports only what it did with the outside world.',
    first: ['sap/fi'],
  }),
  'sap/central-finance': basics({
    plain: 'Central Finance is a way to move finance onto S/4HANA without replacing every old system first. The old systems keep running sales and purchasing. Copies of their financial documents are sent to one central S/4HANA system that reports for all.',
    picture: 'Branch shops that keep their own tills but send every receipt to head office the same day.',
    maps: [['A branch till', 'A source system'], ['The head office books', 'The central S/4HANA'], ['Translating branch codes', 'Mapping']],
    stops: 'Head office does not just file the receipt: it posts it again under its own rules, so it can reject one.',
    title: 'An invoice travels to the centre',
    steps: [
      ['Posted in the old system', 'The sales company invoices a shop for 595 in its old system.', [['Source account', 'Old sales account'], ['Amount', '595']]],
      ['Replicated', 'The document is sent to the central system within moments.'],
      ['Mapped', 'The old account and customer number are translated into the central ones.', [['Old customer 77', 'Central partner 100012'], ['Amount', '595 unchanged']]],
      ['Posted or held', 'If every value maps, it posts centrally. If one is missing, it waits as an error for someone to fix.'],
    ],
    myths: [
      ['It replaces the old systems at once.', 'Source systems stay in use. Processes can move to the centre later, step by step.'],
      ['The central figures are automatically right.', 'They are right only if mapping is complete and totals are reconciled with the sources.'],
    ],
    remember: 'Old systems do the work, one central system keeps the common books.',
    first: ['sap/fi'],
  }),
  'sap/sd': basics({
    plain: 'Sales and Distribution records selling: what a customer ordered, at what price, when it left and what was billed. Each stage is its own document that points to the one before, so anyone can follow an order from promise to invoice.',
    picture: 'A restaurant: the waiter’s order slip, the plate leaving the kitchen, then the bill.',
    maps: [['The order slip', 'The sales order'], ['The plate leaving', 'Delivery and goods issue'], ['The bill', 'The billing document']],
    stops: 'A shop may refuse to deliver if the customer owes too much, and may ship one order in several parts.',
    title: 'A shop orders 10 bicycles',
    steps: [
      ['Order', 'The order says 10 bicycles at 500 each, so 5,000 before tax. Nothing is posted to accounts yet.', [['Quantity', '10'], ['Price each', '500'], ['Net value', '5,000']]],
      ['Deliver', 'A delivery lists what to pick from the warehouse.'],
      ['Goods issue', 'The bicycles leave. They cost 300 each to make, so 3,000 moves from stock to cost.', [['Debit cost of goods sold', '3,000'], ['Credit inventory', '3,000']]],
      ['Bill', 'The invoice adds illustrative tax of 19%, which is 950.', [['Debit receivable', '5,950'], ['Credit revenue', '5,000'], ['Credit output tax', '950']]],
      ['Look back', 'The sale earned 5,000 and cost 3,000, a gross margin of 2,000.'],
    ],
    myths: [
      ['Saving the order means the sale is in the books.', 'An order is a promise. Accounts move at goods issue and billing.'],
      ['The delivery and the invoice are one step.', 'They are separate documents and can happen on different days.'],
    ],
    remember: 'Order promises, goods issue moves stock, billing creates the debt.',
  }),
  'sap/service': basics({
    plain: 'Service management handles work done for a customer after or instead of a sale: repairs, maintenance and visits. A service order records what was asked, the time and parts used, and what to charge. Contracts say what is already paid for.',
    picture: 'Taking a car to a garage: a job card lists the fault, the hours and the parts, and becomes the bill.',
    maps: [['The job card', 'The service order'], ['The warranty', 'Entitlement or contract'], ['Hours and parts written down', 'Confirmations']],
    stops: 'A company may also owe a response time, so the clock matters as much as the cost.',
    title: 'A shop’s e-bike motor fails',
    steps: [
      ['Request', 'The shop reports the fault and the product’s serial number.'],
      ['Check entitlement', 'The motor is under warranty for parts but not for labour.', [['Parts', 'Covered'], ['Labour', 'Billed']]],
      ['Do the work', 'A technician confirms 2 hours and one motor part costing 90.'],
      ['Bill what is not covered', 'Labour at an illustrative 60 per hour is charged: 120. The part costs the maker 90 and is not billed.', [['Labour billed', '2 x 60 = 120'], ['Warranty cost', '90']]],
    ],
    myths: [
      ['A service call is just a sales order.', 'It needs entitlement checks, technicians, confirmations and often returned parts.'],
      ['Warranty work costs nothing to record.', 'The cost is real and shows whether a product is failing too often.'],
    ],
    remember: 'A service order answers three things: what is wrong, what did it take, who pays.',
    first: ['sap/sd'],
  }),
  'sap/sales-cloud': basics({
    plain: 'Sales Cloud is a tool for salespeople before there is an order. It keeps contacts, visits and open chances to sell, called opportunities, with their likely value. This is customer relationship management, often shortened to CRM.',
    picture: 'A salesperson’s diary with who to call, what they said and how likely they are to buy.',
    maps: [['A name and phone note', 'A lead or contact'], ['“Might buy 50 in spring”', 'An opportunity'], ['The written offer', 'A quote']],
    stops: 'A diary is private. A CRM shares the history so that another person can take over.',
    title: 'A rental firm may want 50 bicycles',
    steps: [
      ['Lead', 'Someone from the firm asks about bulk prices at a trade fair.'],
      ['Qualify', 'They have a budget and a date, so it becomes an opportunity of 50 x 450.', [['Value', '22,500'], ['Chance', '40% (illustrative)'], ['Weighted', '9,000']]],
      ['Quote', 'A written offer states price and validity.'],
      ['Won', 'The firm accepts and the order is created in the system that will deliver and bill.'],
    ],
    myths: [
      ['Pipeline value is money the company will get.', 'It is a list of chances. Weighting by probability is only an estimate.'],
      ['The CRM holds the accounting.', 'Orders, deliveries and invoices are booked in the ERP.'],
    ],
    remember: 'CRM tracks the people and chances that may become orders.',
  }),
  'sap/commerce': basics({
    plain: 'Commerce Cloud runs the web shop: product pages, search, basket and checkout. It shows prices and stock that usually come from the ERP, takes the order and passes it on so the company can deliver and bill it.',
    picture: 'A shop window with a till, while the stockroom and the accounts are somewhere else in the building.',
    maps: [['The window display', 'The product catalogue'], ['The basket', 'The cart'], ['The slip sent to the back', 'The order passed to the ERP']],
    stops: 'A web shop serves thousands at once and cannot ask the stockroom about every glance, so it keeps copies that may lag.',
    title: 'A rider buys online',
    steps: [
      ['Browse', 'The rider searches and sees one bicycle at 595 including tax.'],
      ['Basket', 'They add a helmet for 50.', [['Bicycle', '595'], ['Helmet', '50'], ['Basket total', '645']]],
      ['Checkout', 'Address and payment are collected. A payment provider authorises the card.'],
      ['Hand over', 'The order goes to the ERP, which ships and posts the accounting.'],
    ],
    myths: [
      ['The web shop is where stock truly lives.', 'It usually shows a copy. The ERP or warehouse holds the official quantity.'],
      ['An authorised card means the money has arrived.', 'Authorisation reserves it. Settlement to the bank account comes later.'],
    ],
    remember: 'The shop takes the order; the back office fulfils and accounts for it.',
    first: ['sap/sd'],
  }),
  'sap/service-cloud': basics({
    plain: 'Service Cloud is the help desk. Every question or complaint becomes a case with an owner, a priority and a history, wherever it came from: phone, email or chat. Time targets make sure nothing is quietly forgotten.',
    picture: 'A numbered ticket at a counter: your number is called, and staff can see what was already tried.',
    maps: [['The ticket number', 'The case'], ['The queue', 'A team inbox'], ['A promised waiting time', 'A service level']],
    stops: 'A counter serves in order. A help desk serves by urgency and agreement.',
    title: 'A chain keeps slipping',
    steps: [
      ['Case opened', 'The rider emails. A case is created and linked to the customer and bicycle.', [['Priority', 'Medium'], ['Reply target', '8 hours (illustrative)']]],
      ['Diagnose', 'An agent asks for a photo and finds a known setting fault.'],
      ['Resolve or dispatch', 'The agent sends instructions. If a visit were needed, a service order would follow.'],
      ['Close and learn', 'The cause is recorded, and repeated causes are sent to the product team.'],
    ],
    myths: [
      ['Closing cases quickly means good service.', 'A case that reopens was not solved. Track first time resolution too.'],
      ['The help desk repairs things.', 'It owns the conversation. Field work and parts run through service orders.'],
    ],
    remember: 'One case, one owner, one history, with a clock on it.',
  }),
  'sap/mm': basics({
    plain: 'Materials Management handles buying and stock. It records what was asked for, ordered, received and invoiced, and how much of each material sits where. A material is anything bought, made or kept, from a bolt to a finished bicycle.',
    picture: 'A kitchen: a shopping list, the delivery at the door, the shelf, and the receipt to pay.',
    maps: [['The shopping list', 'A purchase requisition'], ['The order to the grocer', 'A purchase order'], ['Unpacking the bags', 'Goods receipt'], ['The receipt', 'Supplier invoice']],
    stops: 'A business checks that order, delivery and invoice agree before paying, which few households do.',
    title: 'Buying 100 wheels at 30 each',
    steps: [
      ['Order', 'The buyer orders 100 wheels for 3,000. Nothing is posted yet.'],
      ['Receive', 'The wheels arrive. Stock rises, and a holding account called GR/IR records that an invoice is expected.', [['Debit inventory', '3,000'], ['Credit GR/IR', '3,000']]],
      ['Invoice', 'The supplier bills 3,000 plus illustrative 19% tax. GR/IR is cleared.', [['Debit GR/IR', '3,000'], ['Debit input tax', '570'], ['Credit payable', '3,570']]],
      ['Pay', 'The debt is settled from the bank.', [['Debit payable', '3,570'], ['Credit bank', '3,570']]],
    ],
    myths: [
      ['The order creates a debt.', 'It is a commitment. The debt is recorded when goods arrive and the invoice is entered.'],
      ['Stock is only a count.', 'It is also money on the balance sheet, so every movement has a value.'],
    ],
    remember: 'Order, receipt and invoice must agree before money leaves.',
  }),
  'sap/ariba': basics({
    plain: 'Ariba is SAP’s cloud tool for finding suppliers, agreeing terms and ordering. Sourcing means asking several suppliers for offers and choosing. Buying then lets employees order from agreed lists. The ERP still books stock and money.',
    picture: 'Getting three quotes for a new roof, signing one, and keeping the agreed price list.',
    maps: [['Asking for quotes', 'A sourcing event'], ['The signed deal', 'A contract'], ['The price list in the drawer', 'A catalogue']],
    stops: 'A company must show that the choice was fair, so criteria and scores are recorded before offers are opened.',
    title: 'Choosing a tyre supplier',
    steps: [
      ['Ask', 'Three suppliers are invited to quote for 1,000 tyres.'],
      ['Compare', 'Price per tyre and delivery time are scored.', [['Supplier A', '8.00, 4 weeks'], ['Supplier B', '8.40, 1 week'], ['Supplier C', '7.90, 8 weeks']]],
      ['Award', 'B is chosen: 8,400 costs 500 more than C’s 7,900 but arrives 7 weeks sooner.'],
      ['Order from it', 'The agreed price becomes a contract, and orders take it from there.'],
    ],
    myths: [
      ['The lowest price wins.', 'Delivery, quality and risk are part of the total cost.'],
      ['Ariba replaces purchasing in the ERP.', 'It works with it. Receipts, invoices and postings are still booked in the ERP.'],
    ],
    remember: 'Source once with care, then buy many times at the agreed terms.',
    first: ['sap/mm'],
  }),
  'sap/fieldglass': basics({
    plain: 'Fieldglass manages people who work for the company but are not employees: agency staff and service firms. It records the agreement, the hours or milestones delivered, approval of them and the invoice, so that nobody is paid for unconfirmed work.',
    picture: 'Hiring a painter by the hour and signing their timesheet before paying.',
    maps: [['Asking an agency for a person', 'A requisition'], ['The signed timesheet', 'Approved time'], ['The painter’s bill', 'The invoice']],
    stops: 'A company also tracks site access, safety training and legal rules about how long a temporary worker may stay.',
    title: 'A temporary welder for two weeks',
    steps: [
      ['Request', 'The frame shop asks for a welder, 80 hours at an illustrative 35 per hour.', [['Budget', '80 x 35 = 2,800']]],
      ['Engage', 'An agency candidate is chosen and a work order set with dates and rate.'],
      ['Record time', 'The welder enters 76 hours and the supervisor approves them.', [['Approved hours', '76'], ['Amount', '76 x 35 = 2,660']]],
      ['Invoice', 'The bill is built from approved hours and sent to finance for payment.'],
    ],
    myths: [
      ['Contractors can be handled like any purchase.', 'Time approval, access and worker rules need their own steps.'],
      ['The agency’s invoice is enough proof.', 'It should match hours the manager approved.'],
    ],
    remember: 'Pay external labour from approved work, not from a bill alone.',
    first: ['sap/mm'],
  }),
  'sap/business-network': basics({
    plain: 'SAP Business Network connects buyers and suppliers so that orders, confirmations, shipping notices and invoices travel as data instead of email and PDF. Each side keeps its own system; the network passes the documents and checks them on the way.',
    picture: 'A postal service that reads each form and returns it if a box is empty.',
    maps: [['The letters', 'Business documents'], ['The sorting office', 'The network'], ['Returned for a missing box', 'Validation rules']],
    stops: 'Post only carries. The network can also show both sides the current state of the order.',
    title: 'An order without retyping',
    steps: [
      ['Send', 'The maker’s system releases an order for 1,000 tyres at 8.40.', [['Order value', '8,400']]],
      ['Confirm', 'The supplier confirms quantity and a date in the same channel.'],
      ['Ship notice', 'Before the truck arrives, a notice says what is on it.'],
      ['Invoice', 'The supplier turns the order into an invoice. A price of 8.60 would be flagged against 8.40.', [['Expected', '8,400'], ['At 8.60', '8,600'], ['Difference', '200']]],
    ],
    myths: [
      ['Electronic invoices are PDFs by email.', 'Here the invoice arrives as fields a system can check and post.'],
      ['Joining removes the need for matching.', 'The buyer’s system still matches invoice, order and receipt.'],
    ],
    remember: 'Same documents, no retyping, errors caught before they reach the books.',
    first: ['sap/mm'],
  }),
  'sap/pp': basics({
    plain: 'Production Planning decides what to make, how much and when, and follows it on the shop floor. It needs a bill of materials, the list of parts in a product, and a routing, the list of work steps.',
    picture: 'Cooking for guests: the recipe, the shopping you still need, and the order of tasks.',
    maps: [['The ingredient list', 'Bill of materials'], ['The method', 'Routing'], ['Checking the cupboard', 'Material requirements planning'], ['Tonight’s dish', 'A production order']],
    stops: 'A factory has limited machines and cooks many dishes at once, so capacity must be planned too.',
    title: 'Make 10 bicycles',
    steps: [
      ['Demand', 'Orders call for 10 bicycles.'],
      ['Explode the list', 'Each needs 2 wheels and 1 frame.', [['Wheels needed', '20'], ['Frames needed', '10']]],
      ['Net against stock', 'There are 8 wheels and 10 frames on the shelf, so 12 wheels must be bought.', [['Need', '20'], ['On hand', '8'], ['To buy', '12']]],
      ['Order and confirm', 'A production order reserves the parts. Workers report 10 finished, and stock of bicycles rises.'],
    ],
    myths: [
      ['The planning run makes things.', 'It proposes orders. People or rules turn proposals into real orders.'],
      ['More stock is always safer.', 'It ties up cash and can hide planning errors.'],
    ],
    remember: 'Demand, minus what you have, becomes what to make and buy.',
    first: ['sap/mm'],
  }),
  'sap/qm': basics({
    plain: 'Quality Management checks that materials and products are good enough before they are used or sold. A check is planned, results are recorded, and a decision accepts or rejects the batch. Until then the stock can be held back.',
    picture: 'Tasting the milk before pouring it into the whole cake.',
    maps: [['What you check', 'An inspection plan'], ['The taste test', 'Recording results'], ['Use it or throw it out', 'Usage decision']],
    stops: 'A factory usually tests a sample, not everything, and must keep evidence of what it found.',
    title: '100 frames arrive',
    steps: [
      ['Hold', 'Receiving creates an inspection lot, a record for this delivery. The frames cannot be used yet.', [['Unrestricted stock', '0'], ['In quality inspection', '100']]],
      ['Sample', 'The plan says measure 10 frames. One weld is cracked.'],
      ['Decide', 'The inspector rejects the lot for sorting. All 100 are checked and 4 are bad.'],
      ['Split', '96 go to usable stock and 4 go back to the supplier.', [['Usable', '96'], ['Returned', '4']]],
    ],
    myths: [
      ['Quality is a department’s job after production.', 'Checks sit at receipt, during production and before delivery.'],
      ['A passed sample means every piece is good.', 'Sampling accepts a stated risk. The plan decides how large.'],
    ],
    remember: 'Inspect, record, decide, and keep the stock locked until you have.',
    first: ['sap/mm'],
  }),
  'sap/eam': basics({
    plain: 'Asset management looks after the company’s own machines and buildings. It keeps a record per piece of equipment, plans regular care and handles breakdowns with work orders that collect time and parts. The aim is that machines run when needed.',
    picture: 'A car: service every so often, and a repair when the warning light comes on.',
    maps: [['The car’s service book', 'Equipment history'], ['Yearly service', 'A maintenance plan'], ['The warning light', 'A notification'], ['The garage job', 'A maintenance order']],
    stops: 'A stopped factory machine stops people and orders too, so the cost is far more than the repair.',
    title: 'The welding robot stops',
    steps: [
      ['Report', 'An operator records a notification: robot stopped, error on arm.'],
      ['Order', 'A planner creates a maintenance order with a technician and a part.'],
      ['Repair', '3 hours at an illustrative 50 per hour plus a 200 part.', [['Labour', '150'], ['Part', '200'], ['Order cost', '350']]],
      ['Learn', 'The history shows the third such failure, so a regular check is added to the plan.'],
    ],
    myths: [
      ['Maintenance is only repairs.', 'Planned care is meant to make repairs rarer.'],
      ['An asset here is the same as in asset accounting.', 'One is the physical thing to maintain. The other is its value in the books. They can be linked.'],
    ],
    remember: 'Record each machine, plan its care, learn from each failure.',
  }),
  'sap/ewm': basics({
    plain: 'Extended Warehouse Management runs the inside of a warehouse: which shelf each item is in, and who moves what next. It turns “ship 10 bicycles” into walking tasks, scanned and confirmed, so stock is found and not guessed.',
    picture: 'A library: every book has a shelf address, and returns are not “somewhere in the building”.',
    maps: [['The shelf address', 'A storage bin'], ['A slip saying fetch this', 'A warehouse task'], ['One walk round with several slips', 'A warehouse order']],
    stops: 'A warehouse also has to choose which of several identical items to take first, such as the oldest.',
    title: 'Pick 10 bicycles for a truck',
    steps: [
      ['Request arrives', 'The delivery tells the warehouse: 10 bicycles, leaving at 16:00.'],
      ['Create tasks', 'Stock is in two bins.', [['Bin A-01', 'take 6'], ['Bin B-07', 'take 4'], ['Total', '10']]],
      ['Pick and confirm', 'A worker scans each bin and quantity. A shortfall is recorded at once.'],
      ['Stage and load', 'The pallets go to the door, and goods issue removes them from stock.'],
    ],
    myths: [
      ['Inventory in the ERP already tells where things are.', 'Without warehouse management it often knows only the plant and storage location, not the shelf.'],
      ['Confirming a task is paperwork.', 'Until it is confirmed the system does not know the stock moved.'],
    ],
    remember: 'Every item has an address and every move is a confirmed task.',
    first: ['sap/mm', 'sap/sd'],
  }),
  'sap/tm': basics({
    plain: 'Transportation Management plans how goods travel: which shipments share a truck, which carrier takes it, what it should cost, and what was finally charged. A carrier is the company that does the driving, shipping or flying.',
    picture: 'Planning a shared taxi: who rides together, which firm, what fare was agreed.',
    maps: [['Each passenger', 'A freight unit'], ['The ride', 'A freight order'], ['The agreed fare', 'A freight agreement']],
    stops: 'Goods have weight, size, temperature and customs rules that limit what may travel together.',
    title: 'Two shops, one truck',
    steps: [
      ['Demand', 'Shop A needs 10 bicycles and shop B needs 6, both in the north.'],
      ['Combine', 'One truck holds 20, so both ride together.', [['Capacity', '20'], ['Loaded', '10 + 6 = 16']]],
      ['Choose a carrier', 'The agreed rate is 400 for the tour, against 250 each if sent apart.', [['Apart', '500'], ['Together', '400'], ['Saved', '100']]],
      ['Settle', 'After delivery the carrier’s charge is checked against the agreement and posted.'],
    ],
    myths: [
      ['Transport cost is whatever the carrier bills.', 'It is calculated from agreed rates first, then the bill is checked.'],
      ['Fuller trucks are always better.', 'Waiting to fill them can break the delivery promise.'],
    ],
    remember: 'Plan the load, agree the price, check the bill.',
    first: ['sap/sd'],
  }),
  'sap/ibp': basics({
    plain: 'Integrated Business Planning looks months ahead. It estimates demand, checks whether factories and suppliers can meet it, and helps sales, operations and finance agree on one plan. It plans totals over time, not single orders.',
    picture: 'Planning a school year’s lunches: expected pupils, kitchen capacity and budget, agreed before term.',
    maps: [['Expected pupils', 'The demand forecast'], ['The kitchen’s limit', 'Capacity'], ['The agreed menu plan', 'The consensus plan']],
    stops: 'A forecast is revised every cycle, because the world changes faster than a school calendar.',
    title: 'Spring demand for bicycles',
    steps: [
      ['Forecast', 'Past sales suggest 1,000 bicycles in April.', [['Forecast', '1,000']]],
      ['Adjust', 'Sales adds 200 for a rental contract.', [['Consensus demand', '1,200']]],
      ['Check supply', 'The factory can build 1,100 a month.', [['Demand', '1,200'], ['Capacity', '1,100'], ['Gap', '100']]],
      ['Decide', 'The team builds 100 early in March, which needs stock space and cash.'],
    ],
    myths: [
      ['A forecast is a promise of sales.', 'It is the best estimate and is measured against actual sales to improve.'],
      ['It replaces material requirements planning.', 'It sets the longer plan. Detailed orders are still planned in execution.'],
    ],
    remember: 'One agreed plan beats three departments with three numbers.',
    first: ['sap/pp'],
  }),
  'sap/ps': basics({
    plain: 'Project System handles one-off work with a start and an end, such as building a new paint line. The work is broken into parts, each with dates, budget and cost, so you can see whether the project is late or overspending while it still runs.',
    picture: 'Renovating a house: rooms, tasks in order, a budget per room and receipts.',
    maps: [['Rooms', 'Work breakdown elements'], ['Plaster before paint', 'Network activities'], ['Money set aside', 'Budget']],
    stops: 'Company projects may also bill a customer and become an asset in the books when finished.',
    title: 'A new paint line with 50,000 budget',
    steps: [
      ['Break it down', 'Design 5,000, equipment 35,000, installation 10,000.', [['Total', '50,000']]],
      ['Commit', 'The equipment order for 36,000 reserves budget before any bill.', [['Equipment budget', '35,000'], ['Committed', '36,000']]],
      ['Check', 'The order exceeds that part by 1,000, so the system warns or blocks, as configured.'],
      ['Finish', 'Costs are settled to the new asset, which is then depreciated.'],
    ],
    myths: [
      ['Spending only counts when the invoice arrives.', 'Orders already commit budget.'],
      ['It is a general planning tool like a task list.', 'Its point is that costs and commitments from the whole ERP land on the project.'],
    ],
    remember: 'Structure the work, set the budget, watch commitments and actuals.',
    first: ['sap/co'],
  }),
  'sap/mdg': basics({
    plain: 'Master data is the slowly changing information every transaction reuses: customers, suppliers, materials, accounts. Master Data Governance controls who may create or change it, with checks and approval, so there is one trusted record.',
    picture: 'A phone’s contact list that only accepts a new contact after checking it is not already there.',
    maps: [['A contact', 'A master record'], ['“This looks like a duplicate”', 'Duplicate check'], ['Asking a parent before adding', 'Approval']],
    stops: 'A wrong contact annoys one person. A wrong supplier bank account can send money to the wrong place.',
    title: 'A buyer asks for a new supplier',
    steps: [
      ['Request', 'The buyer submits name, address and tax number.'],
      ['Check', 'The same tax number is found on an existing record.', [['Requested', 'Wheelworks Ltd'], ['Existing', 'Wheel Works Limited'], ['Result', 'Use the existing one']]],
      ['Change instead', 'Only the new delivery address is added, after approval.'],
      ['Distribute', 'The approved record is sent to the systems that need it.'],
    ],
    myths: [
      ['Cleaning data once is enough.', 'Without rules at entry, duplicates return.'],
      ['Master data is IT’s job.', 'Business owners know what is correct and approve it.'],
    ],
    remember: 'Fix data where it is born, not in every report afterwards.',
  }),
  'sap/dm': basics({
    plain: 'Digital Manufacturing is software on the shop floor. It tells each workstation what to build and how, records which parts went into which unit and collects machine signals. The record of one unit’s history is called traceability.',
    picture: 'A parcel tracked at every depot, so you know where it was and when.',
    maps: [['The tracking number', 'A serial number'], ['Depot scans', 'Operation records'], ['The route', 'The routing']],
    stops: 'It does not only watch: it can refuse to let a unit move on if a step or a check is missing.',
    title: 'One e-bike through assembly',
    steps: [
      ['Start', 'Serial 001 is released to the line.'],
      ['Assemble', 'The motor’s serial is scanned in.', [['Bicycle', '001'], ['Motor', 'M-5531']]],
      ['Tighten', 'The tool reports 40 Nm against a limit of 38 to 42.', [['Torque', '40 Nm'], ['Limit', '38 to 42'], ['Result', 'Pass']]],
      ['Finish', 'The order is updated, and later a faulty motor batch can be traced to exact bicycles.'],
    ],
    myths: [
      ['The ERP already tracks production in enough detail.', 'It plans and books orders. Step and unit detail belong to the shop floor system.'],
      ['Traceability is only for regulated industries.', 'Any recall is smaller when you know which units had the part.'],
    ],
    remember: 'Plan in the ERP, record each unit where it is built.',
    first: ['sap/pp'],
  }),
  'sap/ehs': basics({
    plain: 'Environment, health and safety records what can hurt people or nature and what the company does about it: hazardous substances, risks at workplaces, incidents and permits. Much of it is required by law and must be provable.',
    picture: 'A first aid book plus the warning labels under the sink.',
    maps: [['The warning label', 'Substance data'], ['The first aid book', 'Incident records'], ['“Wear gloves” note', 'A control measure']],
    stops: 'A company also has to report to authorities within deadlines and show that actions were completed.',
    title: 'A paint fume incident',
    steps: [
      ['Report', 'A worker feels dizzy at the paint booth. It is recorded the same day.'],
      ['Investigate', 'The extraction fan was off.', [['Cause', 'Fan off'], ['Substance', 'Solvent in paint']]],
      ['Act', 'An interlock is added so spraying cannot start without the fan, with an owner and date.'],
      ['Verify', 'A later check confirms it works, and the risk assessment is updated.'],
    ],
    myths: [
      ['Recording near misses is pointless.', 'They show a risk before someone is hurt.'],
      ['A procedure on paper is a control.', 'It counts only if it is followed and checked.'],
    ],
    remember: 'Know the hazard, record the event, prove the action.',
  }),
  'sap/plm': basics({
    plain: 'Product lifecycle management keeps the design of a product from idea to retirement: drawings, parts lists, specifications and every approved change. Purchasing and production rely on it to know which version is current.',
    picture: 'A recipe book where each change is dated and signed, so old batches can still be explained.',
    maps: [['The recipe', 'Specification and drawings'], ['The dated change', 'An engineering change'], ['Today’s page', 'The released revision']],
    stops: 'A change can affect stock already bought and orders already running, so the switch date has to be planned.',
    title: 'A stronger bicycle fork',
    steps: [
      ['Request', 'Returns show forks bending. A change request is raised.'],
      ['Design', 'A new fork revision is drawn and tested.', [['Old', 'Fork rev A'], ['New', 'Fork rev B']]],
      ['Decide the switch', '40 old forks remain. They are unsafe, so they are scrapped, not used up.', [['Old stock', '40'], ['Cost each', '25'], ['Scrap cost', '1,000']]],
      ['Release', 'The parts list now names rev B from a stated date.'],
    ],
    myths: [
      ['The drawing file is the product data.', 'The parts list, specifications and their versions matter as much.'],
      ['A change takes effect when the designer saves it.', 'It applies when released and from its effective date.'],
    ],
    remember: 'One released version at a time, and every change leaves a trail.',
    first: ['sap/pp'],
  }),
  'sap/gts': basics({
    plain: 'Global Trade Services checks cross-border business against the law. It screens partners against official block lists, classifies goods with a tariff code, checks export licences and prepares customs declarations. A block stops the document.',
    picture: 'Airport security and passport control, but for orders and shipments.',
    maps: [['The watch list', 'Sanctioned party list'], ['What is in the suitcase', 'Product classification'], ['The visa', 'An export licence']],
    stops: 'Laws and lists change often, so a shipment that was fine last month may need a new check.',
    title: 'Bicycles to a customer abroad',
    steps: [
      ['Screen', 'The new customer’s name is compared with block lists. A close match holds the order for review.'],
      ['Clear', 'An officer sees a different company at another address and releases it, recording why.'],
      ['Classify', 'The product gets its tariff code, which decides duty.', [['Goods value', '10,000'], ['Duty rate', '5% (illustrative)'], ['Duty', '500']]],
      ['Declare', 'The customs declaration is sent before the goods cross.'],
    ],
    myths: [
      ['A block list hit means the customer is banned.', 'It is a possible match that a person must check.'],
      ['Only weapons need export checks.', 'Ordinary goods and software can be restricted by destination or use.'],
    ],
    remember: 'Check who, what and where before it leaves the country.',
    first: ['sap/sd'],
  }),
  'sap/portfolio': basics({
    plain: 'Portfolio and project management helps choose which projects to fund. A portfolio is the set of all proposed and running projects. Each is scored on value, cost and risk, and the budget goes to the best mix.',
    picture: 'A family with more wishes than savings deciding between a new roof, a holiday and a car.',
    maps: [['The wish list', 'Project proposals'], ['The savings', 'The budget'], ['The family talk', 'A gate review']],
    stops: 'Projects share scarce people too, not only money.',
    title: '100,000 to spend',
    steps: [
      ['Propose', 'Three ideas are recorded.', [['Paint line', '50,000'], ['Web shop', '40,000'], ['New office', '60,000']]],
      ['Score', 'Value and risk are rated with the same questions.'],
      ['Choose', 'Paint line and web shop fit: 90,000. The office waits.', [['Chosen', '90,000'], ['Left', '10,000']]],
      ['Review', 'At each gate a project continues, changes or stops.'],
    ],
    myths: [
      ['Every good idea should start.', 'Starting too many makes all of them late.'],
      ['Money spent is a reason to continue.', 'Decide on what is still to be spent and gained.'],
    ],
    remember: 'Choosing what not to do is the point.',
    first: ['sap/ps'],
  }),
  'sap/sf': basics({
    plain: 'SuccessFactors is SAP’s cloud system for people matters: who works here, in what job, with what pay, and hiring, training and reviews. Its core record is Employee Central. Records carry dates, so history and future changes are kept.',
    picture: 'A school’s file on each pupil that shows which class they were in last year and will be next.',
    maps: [['The pupil file', 'The employee record'], ['Class and year', 'Job and effective date'], ['Head teacher’s signature', 'Approval workflow']],
    stops: 'Pay and legal rules differ by country, which a school file never faces.',
    title: 'A welder is hired and later promoted',
    steps: [
      ['Hire', 'A record starts on 1 March with job Welder.', [['From 1 March', 'Welder, 2,800 a month']]],
      ['Promote', 'On 20 May a promotion is entered to start 1 July.', [['From 1 March', 'Welder, 2,800'], ['From 1 July', 'Lead welder, 3,100']]],
      ['Ask on a date', 'The system answers Welder for 15 June and Lead welder for 2 July.'],
      ['Share', 'Finance receives the cost centre and, after payroll, the amounts to post.'],
    ],
    myths: [
      ['A change overwrites the old value.', 'It adds a new dated record, so the past stays readable.'],
      ['HR data is only for HR.', 'Logins, cost centres and approvals across the company depend on it.'],
    ],
    remember: 'Every fact about a person has a date from which it is true.',
  }),
  'sap/concur': basics({
    plain: 'Concur handles business travel and expenses. An employee books a trip, photographs receipts and submits a report. Rules check it, a manager approves, and the cost is sent to accounting while the employee is paid back.',
    picture: 'Asking your flatmates to repay shopping: you show receipts and they agree before paying.',
    maps: [['The receipts', 'Expense lines'], ['House rules', 'Travel policy'], ['The shared notebook', 'The accounting system']],
    stops: 'A company also has tax rules that decide which part of a receipt can be reclaimed.',
    title: 'A visit to a supplier',
    steps: [
      ['Spend', 'Train 60, hotel 90, dinner 45.', [['Total', '195']]],
      ['Check', 'The dinner limit is an illustrative 30, so 15 is flagged.'],
      ['Approve', 'The manager approves 180 as policy allows.', [['Claimed', '195'], ['Over limit', '-15'], ['Paid back', '180']]],
      ['Post', 'Finance books the travel cost to the buyer’s cost centre and a debt to the employee.', [['Debit travel expense', '180'], ['Credit payable to employee', '180']]],
    ],
    myths: [
      ['A submitted report is already paid.', 'It needs approval, posting and a payment run.'],
      ['The receipt photo is the accounting record.', 'It is evidence. The posting is the record.'],
    ],
    remember: 'Capture, check, approve, then post and pay back.',
    first: ['sap/fi'],
  }),
  'sap/hana': basics({
    plain: 'HANA is SAP’s database, the program that stores and finds data. It keeps working data in memory rather than reading it from disk each time, and can store tables by column, which makes adding up millions of values fast.',
    picture: 'A register book read across by line, versus a sheet where all amounts are written in one column ready to add.',
    maps: [['A line in the book', 'A row'], ['The amount column', 'A column stored together'], ['Keeping the sheet on the desk', 'Data in memory']],
    stops: 'A database also keeps data safe on disk and serves many users at once without them seeing half-finished changes.',
    title: 'Adding up three sales',
    steps: [
      ['The table', 'Each sale has a shop, a product and an amount.', [['Sale 1', 'A, bicycle, 500'], ['Sale 2', 'B, helmet, 50'], ['Sale 3', 'A, bicycle, 500']]],
      ['Stored by column', 'The amounts sit side by side.', { pieces: ['500', '50', '500'] }],
      ['Sum', 'Only that column is read: 1,050. Shop and product are not touched.'],
      ['Compress', 'Repeated values such as “bicycle” are stored once in a dictionary and referred to by a short number.'],
    ],
    myths: [
      ['In memory means nothing is saved.', 'Changes are also written to disk so they survive a restart.'],
      ['A faster database fixes any slow report.', 'A query that reads and joins far too much is still slow.'],
    ],
    remember: 'Read only the columns you need, and keep them close to the processor.',
  }),
  'sap/bdc': basics({
    plain: 'Companies want one place to analyse data from many systems. Datasphere connects to them and gives the data business names. Business Data Cloud is SAP’s package around it, with ready-made data sets and analytics.',
    picture: 'A library catalogue that lists books in other branches, fetching a copy only when it is read often.',
    maps: [['Books in another branch', 'A remote table'], ['A copy kept here', 'Replicated data'], ['The subject labels', 'The business model']],
    stops: 'Data changes all day, so a copy can be out of date while a book is not.',
    title: 'Revenue by shop from two systems',
    steps: [
      ['Connect', 'Web orders sit in one system, store sales in another.'],
      ['Choose', 'The small web data is read where it is. The large store data is copied.', [['Web orders', 'Remote'], ['Store sales', 'Replicated']]],
      ['Model', 'Both amounts are named Net revenue and joined by shop.', [['Web', '12,000'], ['Stores', '48,000'], ['Net revenue', '60,000']]],
      ['Use', 'A dashboard reads the model, and each manager sees only their shops.'],
    ],
    myths: [
      ['Analytics must always copy the data first.', 'It can also read it in place, with speed limits set by the source.'],
      ['Joining tables is enough.', 'Without agreed definitions two reports can both be right and disagree.'],
    ],
    remember: 'Define the meaning once, then decide whether to copy.',
    first: ['sap/hana'],
  }),
  'sap/sac': basics({
    plain: 'Analytics Cloud turns business data into charts and dashboards and lets people enter plans such as budgets. A model says which numbers can be shown and by what, such as revenue by month and shop.',
    picture: 'A car dashboard for the company, plus a notepad where you write where you want to be next month.',
    maps: [['The speed dial', 'A measure on a chart'], ['Choosing a view', 'A filter'], ['The notepad', 'A planning version']],
    stops: 'A dashboard is only as true as the data and definitions behind it.',
    title: 'Plan against actual',
    steps: [
      ['Load actuals', 'April revenue was 55,000.', [['Actual April', '55,000']]],
      ['Enter a plan', 'The manager typed a budget of 60,000 before the month.', [['Plan April', '60,000']]],
      ['Compare', 'The story shows a gap of 5,000, or 8.3% below plan.', [['Gap', '-5,000'], ['Percent', '-8.3%']]],
      ['Drill down', 'By shop, one store explains 4,000 of it.'],
    ],
    myths: [
      ['A chart explains why a number moved.', 'It shows where to look. Reasons come from the business.'],
      ['Entering a plan changes the accounting.', 'Plan values are kept apart from actual postings.'],
    ],
    remember: 'Model the numbers, compare plan with actual, then ask why.',
  }),
  'sap/bw': basics({
    plain: 'BW is a data warehouse: a separate database built for reporting. It copies data from business systems on a schedule, cleans and keeps it for years, so heavy reports do not slow daily work and history survives.',
    picture: 'An archive room that receives copies each night and files them for easy comparison over years.',
    maps: [['The nightly courier', 'A data load'], ['The filing cabinet', 'A DataStore object'], ['The run sheet', 'A process chain']],
    stops: 'Unlike paper, loaded data can be corrected and rebuilt, which is a task of its own.',
    title: 'Last night’s sales load',
    steps: [
      ['Extract', 'Yesterday’s 3 sales are picked up as new records, called a delta.', [['New rows', '3']]],
      ['Load', 'They land in an inbound table.'],
      ['Activate', 'Activation makes them part of the reportable data.', [['Before', '1,000 rows'], ['Added', '3'], ['After', '1,003 rows']]],
      ['Report', 'A query compares this month with the same month last year.'],
    ],
    myths: [
      ['BW shows what happened this second.', 'It shows what had been loaded at the last successful run.'],
      ['A warehouse fixes bad data.', 'It can flag and clean some, but the source should be corrected.'],
    ],
    remember: 'Copy, keep, and report away from the busy system.',
  }),
  'sap/btp': basics({
    plain: 'Business Technology Platform is SAP’s cloud toolbox for building things around its applications: extra apps, connections between systems, data and AI services. It keeps custom work outside the core system, which makes upgrades easier.',
    picture: 'A workshop next to the house where you build things, so you do not knock holes in the house itself.',
    maps: [['The house', 'The core ERP'], ['The workshop', 'The platform'], ['The serving hatch between', 'Released interfaces']],
    stops: 'The workshop is rented: services are switched on per account and billed.',
    title: 'A small dealer portal',
    steps: [
      ['Account', 'A subaccount is created for testing in one region.'],
      ['Add services', 'A runtime and a connectivity service are entitled and created.'],
      ['Build', 'The portal asks the ERP for open orders through an API.', [['Request', 'Open orders for shop A'], ['Reply', '2 orders, 5,950 and 595']]],
      ['Run', 'Dealers use the portal. The ERP itself was not modified.'],
    ],
    myths: [
      ['The platform is another ERP.', 'It holds no standard business processes of its own; it extends and connects.'],
      ['Moving code here removes the work of upgrades.', 'It reduces it, as long as only released interfaces are used.'],
    ],
    remember: 'Extend beside the core, not inside it.',
  }),
  'sap/is': basics({
    plain: 'Systems rarely speak the same format. Integration Suite sits between them, receives a message, translates it and passes it on. It keeps a log of each one, so a lost order can be found and sent again.',
    picture: 'An interpreter who also keeps notes of every conversation.',
    maps: [['The interpreter', 'An integration flow'], ['Translating words', 'Mapping'], ['The notes', 'Message monitoring']],
    stops: 'The interpreter cannot know whether what was said is true; bad data passes through unless a rule checks it.',
    title: 'A web order reaches the ERP',
    steps: [
      ['Receive', 'The web shop sends the order as JSON, a text format of names and values.', [['orderNo', 'W-1001'], ['qty', '1'], ['price', '595']]],
      ['Map', 'The flow renames fields to what the ERP expects.', [['qty', 'Order quantity'], ['orderNo', 'Customer reference']]],
      ['Send', 'The ERP creates a sales order and returns its number.'],
      ['Monitor', 'The log marks W-1001 completed. Had the ERP been down, it could wait in a queue.'],
    ],
    myths: [
      ['An interface is finished when it works once.', 'Errors, duplicates, volume and changes make up most of the work.'],
      ['Integration only moves data.', 'It also transforms, routes, secures and records it.'],
    ],
    remember: 'Receive, translate, deliver, and keep proof.',
  }),
  'sap/fiori': basics({
    plain: 'Fiori is the look and feel of SAP’s web screens. Each app does one job, works on phone and desktop, and is opened from a start page called the launchpad. Which apps you see depends on your role.',
    picture: 'A phone home screen where your employer chose the apps for your job.',
    maps: [['Home screen', 'Launchpad'], ['An icon with a badge', 'A tile with a count'], ['Which apps are installed', 'Catalogs in your role']],
    stops: 'Removing an icon does not remove permission; the system checks rights again behind the screen.',
    title: 'A buyer approves an order',
    steps: [
      ['Open', 'The launchpad shows a tile with a count of 2.', [['Tile', 'Approve purchase orders'], ['Waiting', '2']]],
      ['Read', 'The app lists both, with amounts 3,000 and 8,400.'],
      ['Act', 'The buyer approves the 3,000 order with one button.', [['Waiting', '1']]],
      ['Behind it', 'The screen called a web service, and the ERP checked the buyer may approve that amount.'],
    ],
    myths: [
      ['Fiori is a different system from S/4HANA.', 'It is the screen layer over the same data and rules.'],
      ['Seeing a tile means having full rights.', 'Each action is still checked by authorisation.'],
    ],
    remember: 'One role, its own start page, one job per app.',
  }),
  'sap/abap': basics({
    plain: 'ABAP is SAP’s programming language. ABAP Cloud is the stricter modern way to use it: custom code may call only interfaces that SAP has released as stable. SAP can then change its insides without breaking your program.',
    picture: 'Plugging into wall sockets instead of soldering onto the wires in the wall.',
    maps: [['The socket', 'A released API or view'], ['The wires', 'Internal tables and code'], ['Rewiring the house', 'An upgrade']],
    stops: 'If there is no socket where you need one, you must ask for it or choose another design.',
    title: 'Show open orders over 5,000',
    steps: [
      ['Old way', 'A report reads an internal sales table directly. An upgrade may change it.'],
      ['New way', 'The code reads a released view of sales orders.'],
      ['Filter', 'Three open orders exist.', [['Order 1', '5,950'], ['Order 2', '595'], ['Order 3', '8,400'], ['Over 5,000', '1 and 3']]],
      ['Expose', 'A service serves the result to an app, and access control limits which sales areas a user sees.'],
    ],
    myths: [
      ['ABAP is obsolete.', 'It is still how S/4HANA itself is extended on the server.'],
      ['Clean core means no custom code.', 'It means custom code that uses stable, released points.'],
    ],
    remember: 'Build on what SAP promises to keep.',
  }),
  'sap/build': basics({
    plain: 'SAP Build is a set of tools for making simple apps, approval processes and small work sites by dragging blocks instead of writing much code. It suits repetitive jobs that now live in email and spreadsheets.',
    picture: 'A flowchart on a whiteboard that actually runs.',
    maps: [['A box on the chart', 'A process step'], ['A diamond with a rule', 'A decision'], ['Handing paper to someone', 'An approval task']],
    stops: 'A whiteboard forgives vague lines. A running process needs a rule for every case, including errors.',
    title: 'Approving a discount',
    steps: [
      ['Trigger', 'A salesperson submits a form asking 12% off an order of 5,000.', [['Discount', '12% = 600']]],
      ['Decide', 'The rule says up to 5% passes, more needs a manager.', [['12%', 'Manager approval']]],
      ['Approve', 'The manager allows 10%, which is 500.', [['New order value', '4,500']]],
      ['Record', 'An action updates the order through its API and everyone is told.'],
    ],
    myths: [
      ['No code means no design.', 'Exceptions, ownership and testing still need thought.'],
      ['It is for replacing the ERP’s processes.', 'It fills gaps around them.'],
    ],
    remember: 'Automate the steps around the system, with a rule for every path.',
    first: ['sap/btp'],
  }),
  'sap/event-mesh': basics({
    plain: 'Event Mesh lets systems announce that something happened. The sender publishes one short message and does not care who listens. Interested systems subscribe and receive it, even if they were busy at that moment.',
    picture: 'A group chat for systems: one post, everyone who joined sees it when they look.',
    maps: [['The group', 'A topic'], ['Your unread list', 'A queue'], ['Marking as read', 'Acknowledgement']],
    stops: 'People tolerate a repeated post. A system must be built so that a repeat does no harm.',
    title: 'An order is created',
    steps: [
      ['Publish', 'The ERP publishes an event.', [['Topic', 'sales order created'], ['Order', '1001']]],
      ['Copy to queues', 'Warehouse and dealer portal each have a queue.', { pieces: ['Warehouse queue: 1001', 'Portal queue: 1001'] }],
      ['Consume', 'The portal reads at once. The warehouse was down and reads an hour later.'],
      ['Acknowledge', 'Each confirms, and its copy is removed.'],
    ],
    myths: [
      ['The publisher knows the receivers.', 'It only knows the topic. That is why new receivers need no change in the sender.'],
      ['An event is delivered exactly once.', 'With reliable delivery it can arrive again, so receivers check the id.'],
    ],
    remember: 'Say what happened once, let whoever cares react.',
    first: ['sap/is'],
  }),
  'sap/identity': basics({
    plain: 'Cloud Identity Services handles signing in to SAP cloud products. One service checks who you are, often by asking your company’s own login. Another creates, updates and removes your accounts in the applications.',
    picture: 'A building reception that checks your badge once, and a personnel desk that prints or cancels badges.',
    maps: [['Reception', 'Identity Authentication'], ['The personnel desk', 'Identity Provisioning'], ['The badge', 'A sign-in token']],
    stops: 'Getting through reception does not decide which rooms you may enter; each application’s roles do.',
    title: 'A new buyer’s first day',
    steps: [
      ['Join', 'HR adds the person to the company directory.'],
      ['Provision', 'A job creates the account in the cloud application.', [['User', 'a.buyer'], ['Group', 'Purchasing']]],
      ['Sign in', 'The app sends them to Identity Authentication, which forwards to the company login.'],
      ['Leave', 'When they leave, the next provisioning run disables the account.'],
    ],
    myths: [
      ['Single sign-on manages accounts too.', 'Sign-in and account creation are two services.'],
      ['Deleting the company login removes all access.', 'Local passwords or accounts may remain unless removed.'],
    ],
    remember: 'One checks who you are, the other keeps your accounts in step.',
    first: ['sap/btp'],
  }),
  'sap/grc': basics({
    plain: 'Access control makes sure nobody holds rights that would let them cheat alone, such as creating a supplier and paying it. This idea is called segregation of duties. The tool finds such pairs, routes access requests and logs emergency access.',
    picture: 'Two keys on a safe held by two different people.',
    maps: [['The two keys', 'Two separated rights'], ['The key request', 'An access request'], ['Breaking the glass', 'Emergency access']],
    stops: 'A small team may not have two people, so a second person checks afterwards instead.',
    title: 'A request that creates a risk',
    steps: [
      ['Has', 'An accountant can run payments.'],
      ['Asks', 'They request the role that changes supplier bank details.'],
      ['Analyse', 'The rule set finds the pair.', [['Right 1', 'Change bank details'], ['Right 2', 'Pay'], ['Risk', 'Could pay themselves']]],
      ['Decide', 'It is refused, or granted with a named person reviewing changes and payments each week.'],
    ],
    myths: [
      ['It is only about hackers.', 'Most of it guards against error and fraud by people with valid logins.'],
      ['A clean report means a safe company.', 'It covers only the risks written in the rules and the systems connected.'],
    ],
    remember: 'No one person should be able to start, approve and hide the same action.',
    first: ['sap/identity'],
  }),
  'sap/cloud-alm': basics({
    plain: 'Running SAP is itself a job: planning the project, testing, moving changes into the live system and watching that jobs and interfaces work. Cloud ALM, application lifecycle management, gives that job one place.',
    picture: 'A building site office with the task board, the inspection list and the alarm panel.',
    maps: [['The task board', 'Project tasks'], ['Inspection list', 'Test plans'], ['The alarm panel', 'Monitoring']],
    stops: 'The office does not build anything itself; the changes are made in the SAP systems.',
    title: 'Adding a credit check',
    steps: [
      ['Require', 'Finance asks that large orders be checked.'],
      ['Plan and build', 'The requirement becomes a feature with its configuration changes.'],
      ['Test', 'Three cases are run.', [['Order under limit', 'Passes'], ['Order over limit', 'Blocked'], ['Released order', 'Continues']]],
      ['Deploy and watch', 'The change moves to production and the block list is monitored.'],
    ],
    myths: [
      ['Testing is the developer’s task.', 'Business users must test their own process with realistic data.'],
      ['Go-live ends the work.', 'Monitoring and releases continue for the life of the system.'],
    ],
    remember: 'Trace each change from request to test to production.',
  }),
  'sap/signavio': basics({
    plain: 'Signavio shows how work flows. You can draw how a process should go, and process mining rebuilds how it really went from timestamps the systems recorded. The difference shows where time and money are lost.',
    picture: 'Comparing the route on your map with the GPS track of where you actually drove.',
    maps: [['The planned route', 'The process model'], ['The GPS track', 'The mined process'], ['One journey', 'One case']],
    stops: 'The track shows only what was recorded; a phone call leaves no point on it.',
    title: 'Three purchase orders',
    steps: [
      ['Collect events', 'Each row is case, activity and day.', [['PO1', 'Ordered 1, received 5'], ['PO2', 'Ordered 2, received 6'], ['PO3', 'Ordered 3, changed 4, received 15']]],
      ['Measure', 'Order to receipt takes 4, 4 and 12 days.', [['Average', '(4 + 4 + 12) / 3 = 6.7 days']]],
      ['Spot the variant', 'Only the slow order was changed after ordering.'],
      ['Investigate', 'Buyers explain the changes, and the fix is to confirm quantities before ordering.'],
    ],
    myths: [
      ['The average tells the story.', 'One slow variant can hide inside it.'],
      ['Mining gives the solution.', 'It points; people find the cause and change the work.'],
    ],
    remember: 'Draw what should happen, mine what did, work on the gap.',
  }),
  'sap/leanix': basics({
    plain: 'A company may run hundreds of applications and not know who owns them or what depends on what. LeanIX keeps that map, called enterprise architecture, so changes can be planned without surprises.',
    picture: 'A wiring diagram of a house, so you know what goes dark before you switch off a fuse.',
    maps: [['A room', 'A business capability'], ['An appliance', 'An application'], ['A wire', 'An interface']],
    stops: 'A house rarely changes. An application landscape changes weekly, so the map needs owners.',
    title: 'Can we switch off the old order tool?',
    steps: [
      ['Look it up', 'The tool supports the capability “take orders”.'],
      ['Follow links', 'Two other systems receive data from it.', { pieces: ['Old order tool', 'sends to Billing', 'sends to Warehouse'] }],
      ['Plan', 'Both interfaces must be rebuilt to the new web shop first.'],
      ['Retire', 'With a date and owner for each, the old tool can be removed.'],
    ],
    myths: [
      ['A spreadsheet of systems is an architecture.', 'Without relations and owners it cannot answer what breaks.'],
      ['The map stays right by itself.', 'Someone has to own and update each entry.'],
    ],
    remember: 'Know what depends on what before you change anything.',
  }),
  'sap/walkme': basics({
    plain: 'WalkMe puts help on top of a program while you use it: arrows, hints and step lists. The program underneath is not changed. It also records where people hesitate or give up, which shows what to improve.',
    picture: 'A sat-nav voice over the same old roads.',
    maps: [['“Turn left now”', 'A step bubble on a button'], ['The road', 'The application’s screen'], ['Common wrong turns', 'Usage analytics']],
    stops: 'When the road is rebuilt the directions are wrong until updated.',
    title: 'First purchase order',
    steps: [
      ['Start', 'A new buyer opens the order screen and a guide offers help.'],
      ['Steps', 'Bubbles point to each field in turn.', { pieces: ['Supplier', 'Material', 'Quantity', 'Delivery date', 'Save'] }],
      ['Check', 'A hint warns that the date is in the past before saving.'],
      ['Learn', 'Data shows 30 of 100 users stop at Delivery date, so that field gets a better default.', [['Started', '100'], ['Stopped at date', '30']]],
    ],
    myths: [
      ['Training documents do the same.', 'Help at the field, at the moment, is what people actually use.'],
      ['Guidance enforces rules.', 'It advises. The application must enforce.'],
    ],
    remember: 'Help people where they are stuck, then fix why they were stuck.',
  }),
  'sap/joule': basics({
    plain: 'Joule is an assistant inside SAP applications. You ask in ordinary words and it finds information or carries out a step, using your own permissions. It is built on language models, which can be wrong, so results should be checked.',
    picture: 'A helpful colleague who fetches files you are allowed to see and fills in forms for you to sign.',
    maps: [['Asking out loud', 'A prompt'], ['The colleague’s know-how', 'Skills'], ['Your signature', 'Your confirmation']],
    stops: 'A colleague knows when they are unsure. A model can sound certain and be wrong.',
    title: 'Which orders are late?',
    steps: [
      ['Ask', 'You type: which of my purchase orders are late?'],
      ['Match', 'The request is matched to a skill that reads open orders.'],
      ['Answer', 'It lists what you may see.', [['PO 1002', '3 days late'], ['PO 1007', '9 days late']]],
      ['Act', 'You ask to remind the supplier; it drafts, and you confirm before it is sent.'],
    ],
    myths: [
      ['It can see everything in the system.', 'It is limited to what your account may access.'],
      ['It learns your company by itself.', 'It needs skills, connected data and documents set up.'],
    ],
    remember: 'Ask in words, check the answer, confirm the action.',
  }),
  'sap/aicore': basics({
    plain: 'AI Core is where AI models run on SAP’s platform, and AI Launchpad is the screen to manage them. Through the generative AI hub an app can call large language models with added steps that protect data and check content.',
    picture: 'A kitchen with appliances (the models), a control panel and a hygiene check before food leaves.',
    maps: [['An appliance', 'A model deployment'], ['The control panel', 'AI Launchpad'], ['The hygiene check', 'Content filter and masking']],
    stops: 'A check can catch harmful words; it cannot tell whether an answer is correct.',
    title: 'Summarise a supplier complaint',
    steps: [
      ['Template', 'The app puts the email into a prompt asking for a two line summary.'],
      ['Mask', 'Personal data is replaced first.', [['Before', 'Call Maria on 555-0101'], ['After', 'Call PERSON on PHONE']]],
      ['Call', 'The masked text goes to the chosen model.'],
      ['Check and use', 'The reply is filtered and shown to the buyer, who decides what to do.'],
    ],
    myths: [
      ['The model remembers earlier calls.', 'Each call contains only what the app sends.'],
      ['SAP hosting makes answers reliable.', 'It adds controls. Accuracy still needs grounding and testing.'],
    ],
    remember: 'A model call is prompt in, answer out, with your safeguards around it.',
    first: ['sap/btp'],
  }),
  'sap/questions': basics({
    plain: 'A scenario question describes a situation in a company and asks what happens or what you would do. To answer you follow the documents: what was recorded, what it changed in stock and money, and which rule or setting decides the next step.',
    picture: 'A detective who reads the receipts in order to find where the story changed.',
    maps: [['The receipts', 'Documents'], ['Their order', 'Document flow'], ['The house rules', 'Configuration']],
    stops: 'A detective may guess. In an exam and on a project you name the check that would prove it.',
    title: 'Why was no invoice created?',
    steps: [
      ['Read the question', 'A shop got its 10 bicycles but no bill.'],
      ['Follow the chain', 'Find the last document that exists.', { pieces: ['Order: yes', 'Delivery: yes', 'Goods issue: yes', 'Billing: no'] }],
      ['Name the causes', 'A billing block, incomplete data or the billing run not yet including it.'],
      ['Say the check', 'Open the order and delivery status and the billing due list, then give the fix.'],
    ],
    myths: [
      ['Knowing transaction codes is enough.', 'Questions test what happens and why.'],
      ['There is always a configuration answer.', 'Missing data, authorisation and timing are just as common.'],
    ],
    remember: 'Find the last good document, then ask what stops the next one.',
    first: ['sap/sd', 'sap/mm', 'sap/fi'],
  }),
  'sap/o2c': basics({
    plain: 'Order to cash is everything between a customer saying “I want it” and the money reaching the bank. It crosses sales, warehouse and accounting, and each hand-over leaves a document that the next one starts from.',
    picture: 'Ordering a pizza: order taken, pizza leaves, you owe, you pay.',
    maps: [['The order call', 'Sales order'], ['The rider leaving', 'Goods issue'], ['The bill', 'Invoice'], ['Paying', 'Incoming payment']],
    stops: 'Businesses usually pay weeks after delivery, so tracking who still owes is a job of its own.',
    title: 'One bicycle, from order to money',
    steps: [
      ['Order', 'A shop orders one bicycle at 500. No accounting yet.'],
      ['Ship', 'It leaves stock at its cost of 300.', [['Debit cost of goods sold', '300'], ['Credit inventory', '300']]],
      ['Invoice', 'With illustrative tax of 95 the shop owes 595.', [['Debit receivable', '595'], ['Credit revenue', '500'], ['Credit output tax', '95']]],
      ['Get paid', 'The bank receives 595 and the invoice is cleared.', [['Debit bank', '595'], ['Credit receivable', '595']]],
    ],
    myths: [
      ['The sale is finished when the goods leave.', 'Until the money arrives it is only a claim.'],
      ['Stock cost and sales price post together.', 'Cost posts at goods issue, price at billing.'],
    ],
    remember: 'Promise, ship, bill, collect: four steps, and only the last brings cash.',
  }),
  'sap/p2p': basics({
    plain: 'Purchase to pay is the path from needing something to paying the supplier for it. Its guard is a comparison of three things: what was ordered, what arrived and what was billed. Payment waits until they agree.',
    picture: 'Checking the delivery against your online order before letting the charge stand.',
    maps: [['Your basket', 'Purchase order'], ['Opening the parcel', 'Goods receipt'], ['The charge', 'Supplier invoice']],
    stops: 'A company adds approvals before ordering and a scheduled run for paying.',
    title: 'Twenty wheels at 30',
    steps: [
      ['Ask and order', 'The workshop requests 20 wheels and a buyer orders them for 600.'],
      ['Receive', '20 arrive.', [['Debit inventory', '600'], ['Credit GR/IR', '600']]],
      ['Match the invoice', 'The bill is 600 plus illustrative tax 114. Quantity and price agree.', [['Debit GR/IR', '600'], ['Debit input tax', '114'], ['Credit payable', '714']]],
      ['Pay', 'The next payment run pays it.', [['Debit payable', '714'], ['Credit bank', '714']]],
    ],
    myths: [
      ['The supplier’s invoice decides what is paid.', 'The order and receipt decide what is owed; differences are blocked.'],
      ['The GR/IR account is a mistake if it has a balance.', 'It holds items received but not yet billed, or the reverse, until they match.'],
    ],
    remember: 'Order, receive, match, pay.',
  }),
  'sap/s2p': basics({
    plain: 'Source to pay begins before an order exists: choosing whom to buy from and on what terms. It then continues into ordering, receiving and paying, and ends by judging how the supplier performed, which feeds the next choice.',
    picture: 'Comparing phone plans, signing one, using it, and deciding at renewal whether to stay.',
    maps: [['Comparing plans', 'Sourcing'], ['The signed plan', 'Contract'], ['Monthly bills', 'Orders and invoices'], ['Renewal thought', 'Supplier evaluation']],
    stops: 'A company buys thousands of things, so it sources by category and not one by one.',
    title: 'A year of tyres',
    steps: [
      ['Ask for offers', 'Two suppliers quote for 1,000 tyres.', [['A', '8.00 each'], ['B', '8.40 each, faster']]],
      ['Contract', 'B is chosen for speed and a contract fixes 8.40.'],
      ['Order against it', 'An order for 200 takes the price from the contract.', [['200 x 8.40', '1,680']]],
      ['Review', 'At year end delivery was on time 9 times out of 10, and that score enters the next round.'],
    ],
    myths: [
      ['It is the same as purchase to pay.', 'It adds choosing the supplier, the contract and the review.'],
      ['A contract guarantees the saving.', 'Only orders that use it do.'],
    ],
    remember: 'Choose well, agree terms, buy by them, then judge the result.',
    first: ['sap/p2p'],
  }),
  'sap/r2r': basics({
    plain: 'Record to report turns all the postings of a month into statements people can trust. Some entries are added by hand, balances are checked, the period is closed to new postings and the results are reported.',
    picture: 'Balancing the club’s cash box at month end before telling members how it went.',
    maps: [['Writing down receipts', 'Journal entries'], ['Counting the box', 'Reconciliation'], ['Drawing a line under the page', 'Period close']],
    stops: 'A company must also count costs not yet billed and revalue amounts in foreign money.',
    title: 'Closing April',
    steps: [
      ['Record', 'April has revenue of 5,000 and material cost of 3,000.', [['Revenue', '5,000'], ['Cost of goods sold', '3,000']]],
      ['Add what is missing', 'Electricity used in April is not billed yet, so 200 is accrued, meaning booked in advance of the bill.', [['Debit electricity expense', '200'], ['Credit accrued liability', '200']]],
      ['Check', 'The bank account in the books is compared with the bank statement.'],
      ['Close and report', 'April is locked and shows a result of 1,800.', [['5,000 - 3,000 - 200', '1,800']]],
    ],
    myths: [
      ['Closing calculates the profit.', 'The profit follows from postings. Closing makes sure they are complete and right.'],
      ['A closed month can never be touched.', 'A period can be reopened under control, and corrections are usually booked in a later one.'],
    ],
    remember: 'Complete it, check it, lock it, report it.',
    first: ['sap/fi'],
  }),
}

export const DEPTH: Record<string, Partial<Depth>> = {
  ...Object.fromEntries(Object.entries(MODULES).map(([id, d]) => [`sap/${id}`, d])),
  ...SAP_RUNS,
}
for (const [id, b] of Object.entries(SAP_BASICS)) DEPTH[id] = { ...DEPTH[id], basics: b }
