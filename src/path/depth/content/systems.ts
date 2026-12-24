/**
 * What Understand says in depth about whole designs, sign-in and connecting
 * systems. What a design already says on its own page (stages, decisions,
 * controls, cost drivers, guidance) is taken from there by depth/areas/systems.
 * Values in the worked examples are illustrative.
 */
import { GUIDES } from '../../../blueprints/guides'
import type { Depth } from '../types'

/** By the id of the lesson. */
export const DEPTH: Record<string, Partial<Depth>> = {}

interface Design {
  /** Sign, cause and fix. */
  fails: [string, string, string][]
  /** Choice, what it gains and what it costs. */
  trades: [string, string, string][]
  not: string
  traps: [string, string][]
  /** A question beyond the design's own decisions. */
  ask: [string, string]
  /** Guidance to read, where the design page names none. */
  read?: (keyof typeof GUIDES)[]
}

function designs(notes: Record<string, Design>) {
  for (const [id, d] of Object.entries(notes)) {
    DEPTH[`systems/${id}`] = {
      failures: d.fails.map(([sign, cause, fix]) => ({ sign, cause, fix })),
      tradeoffs: d.trades.map(([choice, gain, cost]) => ({ choice, gain, cost })),
      notFor: [d.not],
      traps: d.traps.map(([trap, truth]) => ({ trap, truth })),
      senior: [{ ask: d.ask[0], answer: d.ask[1] }],
      links: (d.read ?? []).map((key) => GUIDES[key]),
    }
  }
}

// ------------------------------------------------------------ invoices, cash and finance

designs({
  'ap-automation': {
    fails: [
      ['The same invoice is posted twice', 'The supplier sent it by mail and by portal, and each file got its own run.', 'Check supplier, invoice number, date and amount before posting, and keep SAP’s own duplicate check switched on.'],
      ['The review queue grows every month end', 'The confidence threshold is one number for every field and every supplier.', 'Set thresholds per field, and measure which suppliers cause the reviews. Fix their layout or ask for structured invoices.'],
    ],
    trades: [
      ['Review every invoice at first', 'You measure real accuracy per field before trusting it.', 'No time is saved until the threshold is raised.'],
      ['Extraction outside SAP, posting through its API', 'The model can be changed without touching the ERP.', 'Two systems to watch, and every failed posting must be matched up again.'],
    ],
    not: 'Invoices that already arrive as structured data through EDI or an e-invoicing network. There is nothing to read from a picture.',
    traps: [
      ['A confidence score of 0.98 means the field is right 98 times in 100', 'It is the model’s own score. Only comparing with corrected values on your invoices shows what it is worth.'],
      ['SAP will refuse anything wrong', 'SAP checks order, receipt and price tolerances. A changed bank account on a correct invoice passes those checks.'],
    ],
    ask: ['A supplier calls: the invoice was sent ten days ago and SAP does not know it. How do you find it?', 'Follow one key from start to end: the file in storage, the queue message, the extraction result, the review item, the API response. Each step must log that key, and any item older than a set age must raise an alert without waiting for the supplier.'],
    read: ['loadLeveling', 'sapP2p'],
  },
  'erp-analytics': {
    fails: [
      ['Revenue in the dashboard is higher than in SAP', 'Deletes and reversals were not applied, or an update was appended as a new row.', 'Apply changes by key in order, keep the delete flag, and reconcile totals with the ledger every day.'],
      ['Reports silently stop changing', 'The replication job failed or fell behind and nobody watches the delay.', 'Measure the age of the newest change, show it on each dashboard and alert above a limit.'],
    ],
    trades: [
      ['Load raw first and model later', 'History can be rebuilt when a mapping was wrong.', 'Raw tables hold every column, so access to them must be tight.'],
      ['Views over copying into new tables', 'A change to a definition takes effect at once.', 'Each query does the joins again and is charged for the data it reads.'],
    ],
    not: 'A screen that must show the value of one document right now. Read that through the ERP’s API.',
    traps: [
      ['Change data capture means real time', 'It means changes are read as they happen. They still wait in the replication tool and in the loading job.'],
      ['The warehouse inherits SAP authorisations', 'It does not. Row and column access has to be set up again in the warehouse.'],
    ],
    ask: ['Finance says the warehouse total differs from the ledger by 0.3 percent. What do you do?', 'Narrow it by company code, period and document type until single documents differ. Typical causes are late postings, reversals, currency rounding and a filter in the view. Then add that comparison as a daily check so the next difference is found by you.'],
    read: ['medallion', 'materializedView'],
  },
  'finance-assistant': {
    fails: [
      ['A user sees a figure of another cost centre', 'The query runs with one service account and the prompt asks the model to filter.', 'Filter in the view or the query using the signed-in user’s identity. Never rely on the prompt.'],
      ['The answer cites a policy that was replaced', 'Old documents stay in the index.', 'Store version and validity date with each passage, filter on them, and remove replaced files from the index.'],
    ],
    trades: [
      ['Read and explain only', 'A wrong answer cannot change the books.', 'The user still has to do the action in the ERP.'],
      ['Warehouse views over live ERP calls', 'Access is curated and the ERP is not loaded.', 'Figures are as old as the last replication, and the answer must say so.'],
    ],
    not: 'Decisions that need a signed, reproducible figure, such as a filing. Use a report with a fixed definition.',
    traps: [
      ['Sources under an answer prove it is correct', 'They show where to check. The model can still misread a passage, so evaluate answers against known questions.'],
      ['Fine-tuning on policies keeps the assistant current', 'A policy that changes monthly belongs in retrieval. Retraining is slow and cannot cite a page.'],
    ],
    ask: ['How do you know the assistant got better after a change to chunking or the model?', 'Keep a fixed set of real questions with the right passage and figure for each. Run it before and after every change and compare retrieval hits and answer correctness separately, so you know which half moved.'],
    read: ['aiRisk', 'materializedView'],
  },
  'order-status-agent': {
    fails: [
      ['A customer sees another customer’s order', 'The tool takes the customer number from the model’s arguments.', 'Take the customer from the verified token inside the tool, and ignore any customer number in the arguments.'],
      ['The agent gives yesterday’s status', 'The cache lives longer than the status stays true.', 'Use a short lifetime, clear the entry when a shipping event arrives, and say when the data was read.'],
    ],
    trades: [
      ['A small cache in front of the ERP', 'Repeated questions do not reach the ERP.', 'An answer can be as old as the cache lifetime.'],
      ['Agent that chooses tools over a fixed menu', 'Customers ask in their own words.', 'Each turn costs model calls and needs tests for wrong tool choices.'],
    ],
    not: 'A shop where customers only need a tracking link. A status page is cheaper and cannot invent anything.',
    traps: [
      ['An instruction in the prompt keeps data private', 'Prompts can be talked around. Access rules belong in the tool and the API.'],
      ['The API gateway rate limit protects the ERP', 'It limits requests to the agent. One request can cause several tool calls, so limit the calls to the ERP as well.'],
    ],
    ask: ['Where can prompt injection enter here, and what limits the damage?', 'Through the customer’s message and through any free text returned by a tool, such as an order note. The damage is limited by read-only tools, identity taken from the token, and narrow responses. Filtering the text alone is not enough.'],
    read: ['aiRisk', 'apiSecurity'],
  },
  'payment-alerts': {
    fails: [
      ['A held payment goes out anyway', 'The hold was set after the payment run had already created the bank file.', 'Score at proposal time and make the run wait, or set the block on the invoice before the proposal.'],
      ['Treasury ignores the alerts', 'Too many false alarms, with no reason shown.', 'Show which signal fired, record each outcome, and tune rules from those outcomes.'],
    ],
    trades: [
      ['Rules beside the model', 'Known fraud patterns are caught for sure and can be explained.', 'Rules need upkeep as behaviour changes.'],
      ['Block first, then ask', 'No money leaves while somebody looks.', 'A wrong block delays a real supplier and costs goodwill or a discount.'],
    ],
    not: 'Very low payment volume where two people already check every item by hand.',
    traps: [
      ['Events are delivered exactly once', 'Most services can deliver again. Use the document number to score and create a task only once.'],
      ['A high accuracy figure proves the model works', 'Fraud is rare, so a model that flags nothing is almost always right. Look at how many real cases it finds and how many alerts are false.'],
    ],
    ask: ['The scoring function is down during the payment run. What must happen?', 'Decide in advance and write it down. For payments, fail closed for high-risk patterns by rule, keep the events in the queue, alert treasury, and never treat “no score” as “safe”.'],
    read: ['publishSubscribe'],
  },
  'group-consolidation': {
    fails: [
      ['Group revenue counts internal sales', 'Intercompany documents are not marked with a partner company.', 'Require the trading partner on both sides, and reconcile the pairs before eliminating them.'],
      ['Last quarter’s report cannot be reproduced', 'The mapping table was edited in place.', 'Version each mapping with valid-from dates and store which version a report used.'],
    ],
    trades: [
      ['Harmonise in the warehouse', 'The ERPs stay as they are and mapping changes are quick.', 'The mapping is a second source of truth that somebody must own.'],
      ['Each ERP publishes with its own tool', 'The vendor’s support covers each side.', 'Two skill sets and two places to watch.'],
    ],
    not: 'Statutory consolidation with ownership shares and currency translation rules. Use a consolidation product and feed it from here.',
    traps: [
      ['The same account number means the same thing in both ERPs', 'Charts of accounts differ. Every account needs an explicit mapping, and unmapped ones must stop the run.'],
      ['An arrived BOD means all data arrived', 'Messages can be late or fail singly. Compare document counts and totals with the source.'],
    ],
    ask: ['A posting is made in Infor LN after you closed the group figures. How does the design cope?', 'Figures are tied to a cut-off time and a mapping version. A later posting appears in the next version with the difference listed, and a published figure is never changed silently.'],
    read: ['medallion'],
  },
  'supplier-portal': {
    fails: [
      ['A supplier sees another supplier’s orders', 'The page filters in the browser, or the vendor number comes from the request.', 'Derive the vendor from the signed-in identity on the server for every call.'],
      ['A confirmation is lost during ERP maintenance', 'The portal calls the ERP directly and shows success before the answer.', 'Queue the write, show “received”, and move to “confirmed” only after the ERP accepted it.'],
    ],
    trades: [
      ['Cached order lists', 'The portal stays fast and the ERP quiet.', 'A change in the ERP appears only after the cache expires.'],
      ['Queued write-back', 'Suppliers are never blocked by ERP downtime.', 'You must handle the case where the ERP later rejects what was accepted.'],
    ],
    not: 'A handful of large suppliers who can exchange EDI or use an existing supplier network.',
    traps: [
      ['Hiding a button stops the action', 'The server must check every write. A request can be sent without the page.'],
      ['Retrying is always safe', 'Only if the write carries a key that the receiver checks, or setting the same value twice is harmless.'],
    ],
    ask: ['The ERP rejects a queued confirmation two hours later. What does the supplier see?', 'The status returns to open with the reason in plain words, the buyer is told, and the message moves to a dead-letter queue. A silent failure is worse than a refused screen.'],
    read: ['loadLeveling', 'apiSecurity'],
  },
  'kyc-onboarding': {
    fails: [
      ['An expired document is accepted', 'Only names and numbers are compared with the form.', 'Check dates and completeness as rules, and show each failed rule to the reviewer.'],
      ['The customer is created twice in SAP', 'The workflow retried the create call after a timeout.', 'Search for the business partner by the case key before creating, and store the returned number on the case.'],
    ],
    trades: [
      ['A person decides every case', 'Accountability is clear and unusual cases are seen.', 'Onboarding time depends on reviewer capacity.'],
      ['One workflow per case', 'The state of each application is visible and resumable.', 'Changes to the process must handle cases already running.'],
    ],
    not: 'Retail sign-up at large scale with regulated identity checks. Use a certified identity verification provider.',
    traps: [
      ['Encryption at rest keeps reviewers honest', 'It protects stolen disks. Who may open a document is a question of access rights and logging.'],
      ['Document AI verifies that a document is genuine', 'It reads text and layout. Forgery and identity checks are separate services or people.'],
    ],
    ask: ['A regulator asks why customer 17100456 was accepted. What can you show?', 'The stored originals, the extracted values, each rule result with the rule version, the reviewer’s name, time and reason, and the SAP record created from the case. All of it must still exist for the retention period.'],
    read: ['saga', 'aiRisk'],
  },
  'cash-application': {
    fails: [
      ['A payment clears the wrong invoice', 'A suggestion by the model was posted because amount and customer looked close.', 'Post automatically only on exact reference and amount. Everything else needs a person.'],
      ['The same statement is applied twice', 'The file was delivered again and processed as new.', 'Record the statement number and file hash, and refuse a repeat.'],
    ],
    trades: [
      ['Narrow automatic matching', 'Postings stay explainable and safe.', 'More lines go to people at the start.'],
      ['A model for free-text remittance notes', 'It finds invoice numbers that rules miss.', 'Each call costs money and can propose a plausible wrong match.'],
    ],
    not: 'Few incoming payments, or customers who always quote the invoice number. The ERP’s own matching rules are enough.',
    traps: [
      ['If the amounts add up, the match is right', 'Several combinations of open items can give the same sum. Show all candidates.'],
      ['A higher automatic rate is always better', 'A wrong clearing costs far more than a manual one. Measure errors, not only the rate.'],
    ],
    ask: ['How would you widen automatic posting without raising the risk?', 'Take past reviewed lines, count for each candidate rule how often people agreed, and release only rules with no errors over a meaningful sample. Keep sampling the automatic ones and switch a rule off when it fails.'],
    read: ['saga'],
  },
  'usage-billing': {
    fails: [
      ['A customer is billed for retries', 'The product sent the same event again and it was counted.', 'Give every event an ID at the source and remove repeats before rating.'],
      ['A whole day of usage is missing', 'A product stopped sending and zero looked normal.', 'Compare counts per product with the usual level every day and hold the billing run on a gap.'],
    ],
    trades: [
      ['Keep every raw event', 'Any invoice can be recalculated and disputed lines explained.', 'Storage grows with every call.'],
      ['Rate once a day', 'Simple and easy to rerun.', 'Customers see usage up to a day late.'],
    ],
    not: 'Fixed subscriptions. A recurring billing order in the ERP does that with no pipeline.',
    traps: [
      ['A queue delivers each event once', 'Plan for repeats. The event ID is what makes the total right.'],
      ['Late events can be added to the closed invoice', 'An issued invoice is corrected by a new document. Bill late usage in the next period or raise an adjustment.'],
    ],
    ask: ['A price was wrong for two weeks. How do you fix it?', 'Fix the price with a valid-from date, recalculate from the raw events, compare with what was billed, and post credit or debit items for the difference. Never edit the old billing items.'],
    read: ['publishSubscribe', 'loadLeveling'],
  },
  'expense-checks': {
    fails: [
      ['One receipt is paid twice', 'Two photos of the same receipt give two different files.', 'Compare date, amount, currency and merchant across claims, not only file hashes.'],
      ['Approved claims never reach SAP', 'The posting fails for a closed period or missing cost centre and nobody sees the queue.', 'Alert on the age of the oldest message and send failures with the SAP message to finance.'],
    ],
    trades: [
      ['Rules decide limits, the model only suggests', 'The same claim always gets the same result.', 'New kinds of expense need a new rule.'],
      ['Automatic approval for small claims', 'Managers look at fewer items.', 'Small abuse is found only by sampling.'],
    ],
    not: 'A company that already uses a travel and expense product with receipt reading.',
    traps: [
      ['The read amount is the paid amount', 'Tips, currency and exchange rate can differ from the printed total. Let the employee confirm it.'],
      ['Receipts may be deleted once posted', 'Tax law sets how long they must be kept, and that differs by country.'],
    ],
    ask: ['How do you stop an employee approving their own claim through a delegate?', 'Check the approver against the claimant on the server at approval time, including delegation chains, and route to the next level when they match. Log delegation changes and review them.'],
    read: ['loadLeveling'],
  },
  'month-end-commentary': {
    fails: [
      ['The text states a number that is not in the data', 'The model rounded, added or recalled a figure.', 'Extract every number from the draft and match it to the query result before showing it.'],
      ['The commentary explains last week’s books', 'Postings after the replication cut were not included.', 'Run after the close step is confirmed and print the data time on the report.'],
    ],
    trades: [
      ['Send only changed rows to the model', 'Low cost and less room to wander.', 'A cause hidden in unchanged rows is not seen.'],
      ['Thresholds for what gets a comment', 'The report stays short.', 'Many small changes in one direction can pass unnoticed.'],
    ],
    not: 'External financial statements. Their text has legal weight and belongs to the finance team’s own process.',
    traps: [
      ['A fluent explanation is a found cause', 'The model sees correlation in the rows given. A cause not in the data has to come from a person.'],
      ['Temperature zero makes the text reproducible', 'It reduces variation but does not guarantee the same words. Store the approved text.'],
    ],
    ask: ['What do you log so that last year’s commentary can be defended?', 'Query versions, the input rows, the model and prompt version, the raw draft, each edit, and who approved. The approved text is stored as published and never regenerated.'],
    read: ['aiRisk'],
  },
  'credit-release': {
    fails: [
      ['An order is released on old exposure', 'The controller saw last night’s copy while new orders had arrived.', 'Read current exposure just before release and show both figures with their times.'],
      ['The order stays blocked after the decision', 'The release call failed because the order was locked or changed.', 'Read the order status back after the call, retry with a limit and alert on failure.'],
    ],
    trades: [
      ['A summary by a model', 'The controller reads three sentences instead of four screens.', 'A summary can leave out the line that mattered, so the figures stay visible.'],
      ['Decision in an app, status in SAP', 'Fast, mobile and with reasons recorded.', 'SAP’s own authorisation and logs must still apply to the release.'],
    ],
    not: 'Small releases that a documented rule in SAP Credit Management can do by itself.',
    traps: [
      ['The app’s database is the record of the release', 'SAP keeps the official status. The app must reflect it, not replace it.'],
      ['The model may recommend because a person still clicks', 'People tend to follow a recommendation. Showing figures without one keeps the judgement with them.'],
    ],
    ask: ['Why must the app’s SAP user be so narrow?', 'It acts for many people. If it can change master data or orders, one bug or stolen token can do the same. Give it the release action only, record the human user in the request, and keep that user’s own limit enforced.'],
  },
  'cash-position': {
    fails: [
      ['The position is lower by one bank and nobody notices', 'A missing file was treated as no transactions.', 'Keep a list of expected statements, and show a bank as missing, never as zero.'],
      ['Balances jump and then correct themselves', 'A statement was loaded twice or out of order.', 'Check statement sequence and that the opening balance equals the last closing balance before loading.'],
    ],
    trades: [
      ['End-of-day statements', 'Simple, cheap and enough for planning.', 'Nothing is known about movements during the day.'],
      ['A connectivity service for many banks', 'One format and one channel to maintain.', 'A fee per bank or message and one more party in the chain.'],
    ],
    not: 'A company with one bank and one account, where online banking shows the position already.',
    traps: [
      ['Cash position and cash forecast are the same', 'The position is what the banks report. The forecast adds open items and is only as good as their due dates.'],
      ['Currencies can be added at today’s rate everywhere', 'Show each currency and the rate and date used for any total.'],
    ],
    ask: ['How do you keep the statement channel from becoming a payment channel?', 'Use separate credentials, directories and permissions for reading statements and sending payments, with no component holding both, and monitor any attempt to write to the payment side from the reporting path.'],
  },
  'regulatory-reporting': {
    fails: [
      ['A figure cannot be explained a year later', 'Queries were edited and the input data overwritten.', 'Version the queries, snapshot the inputs and store both ids with each figure.'],
      ['A gap in the data passes into the report', 'Checks run after the calculation, or their result is only logged.', 'Make completeness and ledger checks a gate that stops the run.'],
    ],
    trades: [
      ['Own data layer with bought submission forms', 'Numbers stay traceable while format changes come from the vendor.', 'The mapping between them needs upkeep at each rule change.'],
      ['Locked storage for submissions', 'What was sent cannot be altered.', 'A wrong retention period may be impossible to shorten.'],
    ],
    not: 'Internal dashboards that change daily. The controls here would only slow them down.',
    traps: [
      ['Lineage means a diagram of systems', 'A reviewer asks for one figure: which records, which rule, which change. Lineage has to answer that.'],
      ['Manual adjustments are fine if the total is right', 'Each one needs a reason, an author, a second approval and a plan to remove it.'],
    ],
    ask: ['The regulator asks to restate last quarter. How does this design help?', 'The submitted data and query version are locked, so you can show exactly what was sent. Run the corrected logic on the same snapshot, explain each difference, and submit it as a new version.'],
  },
  'e-invoicing': {
    fails: [
      ['The same invoice is submitted twice', 'A timeout after sending led to a blind retry.', 'Ask the portal for the status by your invoice number before sending again.'],
      ['Goods leave without a cleared invoice', 'The warehouse does not see the clearance status.', 'Show the status at shipping where the country requires clearance first.'],
    ],
    trades: [
      ['A certified provider per region', 'Format and rule changes are their job.', 'Fees per document and a dependency at month end.'],
      ['One status list for all countries', 'Finance watches one place.', 'Each country’s statuses must be mapped and some detail is lost.'],
    ],
    not: 'One country whose format your ERP already supports fully with the vendor’s own function.',
    traps: [
      ['A PDF is an electronic invoice', 'Where e-invoicing is mandated, the structured file in the required format is the invoice.'],
      ['Sent means delivered and accepted', 'Each is a separate status. Only the authority’s or recipient’s answer closes the case.'],
    ],
    ask: ['The tax portal is down for six hours at month end. What happens?', 'Invoices queue with their order kept, the legal fallback for that country is used if it exists, warehouse staff see which shipments may leave, and everything is sent and reconciled when the portal returns.'],
  },
  'cloud-cost-chargeback': {
    fails: [
      ['Totals differ from the invoice', 'Credits, taxes, support or late adjustments are missing from the mapping.', 'Reconcile each month with the invoice and list the unallocated remainder openly.'],
      ['The same month is posted twice', 'A rerun created new journal entries.', 'Use period and cost centre as the key and check for an existing document before posting.'],
    ],
    trades: [
      ['One common cost format', 'Teams and clouds can be compared.', 'Provider detail that does not fit the format needs extra columns.'],
      ['Show before charging', 'Labels and trust improve first.', 'Teams have less reason to act on the figures.'],
    ],
    not: 'One team with one cloud account. The provider’s own billing console is enough.',
    traps: [
      ['Billing data is final each day', 'Providers revise recent days. Close a month only after the invoice.'],
      ['Labels apply backwards', 'Usage before a label was set usually stays unlabelled in the export.'],
    ],
    ask: ['A team’s cost tripled overnight. What should the system do before month end?', 'Compare each day with the recent baseline per team and service, alert the owner with the resource and label, and let them confirm or stop it. Month-end chargeback is too late to limit spend.'],
  },
  'project-costs': {
    fails: [
      ['The forecast looks fine until the last month', 'Progress is entered as spent cost divided by budget.', 'Ask for progress from finished work and compare it with spend.'],
      ['Committed purchases are missing', 'Only booked actuals were copied.', 'Include open purchase orders and subcontracts as commitments, and check for double counting after receipt.'],
    ],
    trades: [
      ['A fixed formula', 'Every lead can check and accept the number.', 'It does not learn from past projects.'],
      ['Weekly copy', 'Stable figures for review meetings.', 'A large order placed on Monday is seen next week.'],
    ],
    not: 'Short repeat production with standard costs. Variance reports in the ERP serve better.',
    traps: [
      ['Actual plus open budget is a forecast', 'That assumes the rest will cost as planned. An overrun so far usually has to be reflected in the estimate.'],
      ['A model may draft the numbers too', 'The figures come from formulas. The model only words what was reviewed.'],
    ],
    ask: ['How would you test whether a new forecast method is better?', 'Replay finished projects week by week with only the data known then, compare both methods against the final cost, and look at how early each one saw the overrun.'],
  },
  'carbon-report': {
    fails: [
      ['A site’s figure is a thousand times too high', 'Kilograms and tonnes, or kWh and MWh, were mixed.', 'Store the unit with each quantity and factor, convert explicitly and flag large changes.'],
      ['Purchases are counted twice', 'A material is in both scope calculations or in both ERPs as an intercompany buy.', 'Assign each line to one category and remove internal trade.'],
    ],
    trades: [
      ['Spend-based estimates first', 'Complete coverage quickly.', 'A price rise looks like more emissions.'],
      ['Supplier-specific data', 'Real differences between suppliers show.', 'Collection and checking take effort and coverage stays partial.'],
    ],
    not: 'Product footprints for single items. Those need a life cycle assessment with process data.',
    traps: [
      ['Better factors may silently replace old results', 'Keep the factor version per line and restate openly.'],
      ['The model’s category can go straight into the report', 'A person confirms new materials, because one wrong category can move a large share of the total.'],
    ],
    ask: ['The auditor picks one figure. What must you produce?', 'The source lines with their documents, the category and who confirmed it, the factor with source and version, the formula, any override with reason, and the locked published value.'],
  },
})

// ------------------------------------------------------------ sales, service and the warehouse

designs({
  'claim-intake': {
    fails: [
      ['Claims sit with no handler', 'A document could not be read and the case stopped without a status.', 'Every case has a status and an age. Unreadable files go to a person at once.'],
      ['A customer is asked for a file they sent', 'The file was stored under a new case or not linked.', 'Give the case an ID at first contact and attach every upload to it, including later ones.'],
    ],
    trades: [
      ['A person decides every claim', 'Fair and accountable decisions.', 'Peak times after storms build a backlog.'],
      ['A model summary for the handler', 'Faster to take up a case.', 'A missed sentence can matter, so sources stay one click away.'],
    ],
    not: 'Very simple, fixed-amount claims that a rule can settle and that legal has approved for that.',
    traps: [
      ['The system only recommends, so it is not a decision', 'If handlers accept nearly every recommendation, it decides in practice. This design gives no recommendation.'],
      ['Photos prove the date of damage', 'Image metadata can be missing or changed.'],
    ],
    ask: ['A storm brings twenty times the normal claims. What holds and what breaks?', 'Uploads and storage scale. Document processing hits quotas, so work must queue and resume. Handlers are the real limit: sort by rule for urgency and tell customers where they stand.'],
    read: ['loadLeveling', 'gdprAutomated'],
  },
  'web-shop-orders': {
    fails: [
      ['A customer receives two shipments', 'The worker retried after SAP had created the order but the reply was lost.', 'Send the web order number to SAP and look for it before creating.'],
      ['Orders pile up during SAP maintenance and then fail', 'The workers release the whole backlog at once.', 'Limit how fast the queue dispatches, and retry with increasing waits.'],
    ],
    trades: [
      ['Accept first, create in SAP later', 'The shop sells while SAP is down.', 'An accepted order can still be refused by credit or stock.'],
      ['Edge caching of pages', 'Peaks do not reach the application.', 'Price changes need invalidation or short lifetimes.'],
    ],
    not: 'Business buyers who must see a confirmed date and credit result before they can order.',
    traps: [
      ['“Received” means the order is confirmed', 'It means the shop has it. SAP confirms later, and the wording must say which.'],
      ['The queue keeps orders in sequence', 'Do not rely on it. Each order must be correct on its own.'],
    ],
    ask: ['How do you know no order was lost between shop and SAP?', 'A daily comparison of shop orders with SAP orders by web order number, plus an alert for any order older than a few minutes without an SAP number. Queues alone do not prove completeness.'],
    read: ['publishSubscribe', 'loadLeveling'],
  },
  'product-finder': {
    fails: [
      ['A part number search returns similar parts', 'Only meaning search is used.', 'Run exact and text search together with vector search and rank exact hits first.'],
      ['New products do not appear', 'Vectors are built only in a one-off job.', 'Embed on each item change and delete vectors of withdrawn items.'],
    ],
    trades: [
      ['A copy of stock in the shop', 'Fast results that do not load Infor LN.', 'Stock can be briefly wrong, so it is checked again at order time.'],
      ['Meaning search', 'Customers find things without the catalogue’s words.', 'An index that runs all the time and results that are harder to explain.'],
    ],
    not: 'A small catalogue that customers browse by category, or buyers who only type part numbers.',
    traps: [
      ['Changing the embedding model needs no other work', 'Old and new vectors cannot be compared. The whole index has to be rebuilt.'],
      ['The nearest vector is a correct answer', 'There is always a nearest one. Set a cut-off and measure it.'],
    ],
    ask: ['How would you measure that search improved?', 'Keep real queries with the products people then bought, measure whether those appear in the first results, and watch zero-result and reformulated searches after release.'],
    read: ['materializedView'],
  },
  'dealer-ordering': {
    fails: [
      ['One dealer’s script slows everyone', 'Limits are only global.', 'Set a quota and rate per dealer and answer 429 with a retry time.'],
      ['The receipt exists but no order', 'Infor LN rejected the order and the status was never updated.', 'Write every step to the status table, move failures to a dead-letter queue and notify the dealer.'],
    ],
    trades: [
      ['Asynchronous ordering with a receipt', 'Dealers get an immediate answer and Infor LN is protected.', 'Dealers must poll or receive callbacks.'],
      ['A versioned public API', 'Old integrations keep working.', 'Several versions to support for a while.'],
    ],
    not: 'A few dealers who order rarely. A portal page is less to build and support.',
    traps: [
      ['An API key identifies the dealer well enough', 'Keys leak. Use client credentials or mutual TLS and rotate them.'],
      ['Validating in the API replaces ERP checks', 'Credit and approval rules stay in Infor LN.'],
    ],
    ask: ['A dealer sends the same order twice, one second apart. What happens?', 'The dealer order number is stored with a unique constraint before queueing. The second request gets the first receipt back instead of a new one, even if both arrive at the same time.'],
    read: ['loadLeveling', 'apiSecurity'],
  },
  'mail-triage': {
    fails: [
      ['The same mail gets two tickets', 'The notification was delivered again after a slow response.', 'Use the message ID as key and answer the notification before doing the work.'],
      ['A mail changes what the system does', 'Text in the message was treated as an instruction.', 'Pass mail text as data, give the model no tools that write, and let a person send.'],
    ],
    trades: [
      ['A fixed list of topics', 'Routing is predictable and measurable.', 'New kinds of request land in “other” until the list changes.'],
      ['Drafts, never automatic replies', 'No wrong answer leaves unread.', 'Reply time depends on staff.'],
    ],
    not: 'A contact form with structured choices, where the customer already picks the topic.',
    traps: [
      ['High accuracy on last month’s mail will hold', 'Products and wording change. Keep sampling and compare with what employees corrected.'],
      ['A polite draft is a correct draft', 'Check part numbers and promises against the article it cites.'],
    ],
    ask: ['How do you decide that one category may be answered automatically?', 'Pick a low-risk one, compare drafts with sent replies over weeks, require near-zero edits of substance, add a clear marker and a way to reach a person, and be able to switch it off at once.'],
    read: ['loadLeveling', 'aiRisk'],
  },
  'delivery-tracking': {
    fails: [
      ['A delivered parcel shows “in transit” again', 'An old event arrived after a newer one.', 'Keep the event time and never replace a newer status with an older one.'],
      ['Updates from one carrier stop', 'Its signing secret or format changed and calls are rejected.', 'Alert on silence per carrier and on rising rejection rates.'],
    ],
    trades: [
      ['Few common statuses', 'One clear page for customers.', 'Detail from some carriers is dropped.'],
      ['Webhooks over polling', 'Fresh data with little traffic.', 'A public endpoint to secure and missed calls to recover.'],
    ],
    not: 'One carrier whose tracking page already serves your customers.',
    traps: [
      ['A signature check is enough', 'Also check the timestamp or event ID, or a captured call can be replayed.'],
      ['The tracking number is a secret', 'It is printed on the parcel. Show no personal detail to someone who has only the number.'],
    ],
    ask: ['How do you find updates that were never delivered?', 'For shipments with no news past the expected time, ask the carrier’s API, compare, and record the gap per carrier to raise with them.'],
    read: ['publishSubscribe', 'loadLeveling'],
  },
  'machine-maintenance': {
    fails: [
      ['One fault creates dozens of orders', 'Each reading over the limit starts a new proposal.', 'Open one incident per machine and signal, and add to it until it is closed.'],
      ['Nothing is flagged during a network outage', 'Detection runs only in the cloud.', 'Buffer readings at the gateway, alert on missing data, and keep safety limits in the plant.'],
    ],
    trades: [
      ['Fixed limits first', 'Simple, explainable and available on day one.', 'Slow drifts inside the limits are missed.'],
      ['Keeping every reading', 'Better models later.', 'Storage and query costs grow quickly.'],
    ],
    not: 'Cheap parts that are replaced on a schedule or run to failure by choice.',
    traps: [
      ['More data gives predictive maintenance', 'A model learns from recorded failures and causes. Without them it can only find unusual readings.'],
      ['The cloud may stop a machine', 'Safety control stays on site and does not depend on a network.'],
    ],
    ask: ['How do you show the plant manager that this pays off?', 'Count caught failures confirmed by inspection, false alarms with their visit cost, and missed failures, then compare unplanned downtime with the period before.'],
    read: ['loadLeveling', 'isa95'],
  },
  'quality-reports': {
    fails: [
      ['Search finds the wrong revision’s cases', 'Item revision is not stored with the passage.', 'Store item, revision, order and date and let the engineer filter on them.'],
      ['Scans give garbled text', 'Poor images or handwriting are indexed as they are.', 'Keep the confidence, send weak pages for checking and always link the image.'],
    ],
    trades: [
      ['Passages indexed with the report number', 'Precise hits that link to the source.', 'A passage without its context can mislead.'],
      ['Recent years first', 'Lower cost and quick start.', 'An old but relevant case is missing.'],
    ],
    not: 'Counting how often a defect code occurs. That is a database query, not search by meaning.',
    traps: [
      ['The model can state the cause of the new defect', 'It can show what earlier cases found. The cause of this one needs investigation.'],
      ['Reports need no access control', 'Customer-specific reports must be filtered in the search itself.'],
    ],
    ask: ['Engineers say search misses cases they know exist. How do you debug it?', 'Check the steps in order: was the file collected, was its text read, is the passage in the index, does it appear without the model, and is a filter hiding it. Add the case to a test set.'],
    read: ['aiRisk'],
  },
  'service-desk': {
    fails: [
      ['An answer uses a rule for another country', 'Articles carry no site or group, or search ignores it.', 'Filter articles by the user’s site and role before ranking.'],
      ['The same person gets two tickets', 'A retry or a second message opened a new one.', 'Keep the open ticket ID in the conversation and add to it.'],
    ],
    trades: [
      ['Answers only from approved articles', 'No invented policy.', 'Gaps in the articles become “I do not know”.'],
      ['Storing conversation turns', 'Follow-up questions work.', 'Personal data to protect and delete on time.'],
    ],
    not: 'Sensitive personal cases such as health or conflict. Those go straight to a person.',
    traps: [
      ['The whole history should go to the model each time', 'Cost and confusion grow. Keep recent turns and a short summary.'],
      ['A link proves the answer matches', 'Sample answers against their articles regularly.'],
    ],
    ask: ['Which numbers show this assistant helps?', 'Share of questions closed with no ticket and no repeat within some days, hand-over rate by topic, wrong-answer reports, and article gaps found. Deflection alone rewards giving up.'],
    read: ['aiRisk'],
  },
  'joiner-mover-leaver': {
    fails: [
      ['A leaver can still sign in', 'One system is not connected and its step is manual.', 'List every system per role, verify removal by reading it back and alert on anything left.'],
      ['A mover collects rights over years', 'New access is added and old access is never removed.', 'Compute the target set from the new role and remove the difference.'],
    ],
    trades: [
      ['Access from roles', 'Predictable and reviewable.', 'Defining roles takes long discussion.'],
      ['One workflow per person and event', 'Progress is visible and resumable.', 'HR corrections after the start must change a running workflow.'],
    ],
    not: 'A very small company where one person handles each case and can see every account.',
    traps: [
      ['Disabling the directory account ends all access', 'Local ERP users, API keys and sessions can live on.'],
      ['The HR date is the right time', 'Some departures need immediate removal. There must be a manual trigger.'],
    ],
    ask: ['Why is the workflow’s identity the biggest risk here?', 'It can create accounts and grant rights everywhere. Limit it to the roles it may assign, keep it out of administrator groups, require approval for powerful roles and alert on its unusual use.'],
    read: ['saga'],
  },
  'contract-search': {
    fails: [
      ['A renewal date is missed', 'An amendment changed the notice period and only the main contract was read.', 'Link amendments to the contract and take dates from the latest, confirmed by the owner.'],
      ['A user finds a contract they may not open', 'The index has no access list.', 'Store groups with each passage and filter inside the search.'],
    ],
    trades: [
      ['A person confirms dates', 'Reminders can be trusted.', 'Effort for a large back archive.'],
      ['Search and a field table together', 'Both questions of wording and of lists work.', 'Two structures to keep in step.'],
    ],
    not: 'Legal advice or drafting. This finds what was agreed, it does not judge it.',
    traps: [
      ['The model found no such clause, so none exists', 'Search can miss. State what was searched and let the user check the document.'],
      ['Signed PDFs contain text', 'Many are scans and need reading first.'],
    ],
    ask: ['A question spans 400 contracts. Why is search alone not enough?', 'Search returns only the closest few passages. Questions such as “all contracts that end in June” need extracted fields in a table, queried completely.'],
    read: ['aiRisk'],
  },
  'access-review': {
    fails: [
      ['Managers approve everything', 'Lists are long and role names mean nothing to them.', 'Describe rights in plain words, show last use and put risky ones first.'],
      ['A removed right comes back', 'A role or group still grants it.', 'Remove at the source of the grant and compare with a fresh export.'],
    ],
    trades: [
      ['Daily exports', 'Last use and changes are current.', 'A connector per system to maintain.'],
      ['Locked evidence', 'Auditors can rely on it.', 'Personal data is held for the whole period.'],
    ],
    not: 'Blocking a conflicting grant at the moment it is requested. That belongs in the access request process.',
    traps: [
      ['A completed campaign means access is right', 'It is right only when the removals happened and were checked.'],
      ['No conflicts within each system means no conflicts', 'A person can create a supplier in one system and pay in another.'],
    ],
    ask: ['How do you handle a conflict the business cannot avoid?', 'Record it with an owner and an end date, add a compensating control such as a second review of the transactions, and check that control really runs.'],
    read: ['sentinelSap'],
  },
  'customer-view': {
    fails: [
      ['Two different companies are merged', 'A match rule on name and town was too loose.', 'Match on strong keys first, send unclear pairs to a steward and keep a way to split.'],
      ['The page shows a closed ticket as open', 'A change event was lost.', 'Compare the view with each source regularly and repair from the source.'],
    ],
    trades: [
      ['A prepared view', 'The page is fast and source systems are not queried per click.', 'It can be seconds or minutes behind.'],
      ['Read-only combined view', 'No new system of record.', 'Users must change data in the source.'],
    ],
    not: 'Marketing audiences and campaigns. A customer data platform covers those.',
    traps: [
      ['The view is the golden record', 'It owns nothing. Corrections go to the owning system.'],
      ['Staff may see all of a customer', 'Role and purpose limit what each person sees, field by field.'],
    ],
    ask: ['An event arrives for a customer that is not linked yet. What happens?', 'It is stored against the source key and attached when matching links that key. Nothing is dropped, and unmatched records are counted so the steward sees the backlog.'],
  },
  returns: {
    fails: [
      ['A customer is refunded twice', 'The receipt event arrived again and started a second refund.', 'Key the refund on the return order and check for an existing credit memo.'],
      ['Goods arrive and no refund follows', 'The warehouse booked against another document.', 'Put the return number on the label and alert on receipts without a matching refund.'],
    ],
    trades: [
      ['Refund after receipt', 'No money for goods that never arrive.', 'Customers wait longer.'],
      ['Rules decide the usual cases', 'Instant answers that are the same for everyone.', 'Edge cases still need a person.'],
    ],
    not: 'Warranty repairs and replacements, which follow service processes.',
    traps: [
      ['The return window is the same everywhere', 'Consumer law differs by country and product.'],
      ['The label being printed means goods are on the way', 'Only the warehouse receipt confirms it.'],
    ],
    ask: ['How would you spot return abuse without punishing honest customers?', 'Look at rates per account and product with a human review above a level, never refuse on a score alone, and use the reasons to fix faulty products and pages.'],
    read: ['saga', 'compensate'],
  },
  'purchase-approval': {
    fails: [
      ['Requests wait for days', 'The approver is away and nothing escalates.', 'Set deputies and time limits, and show the requester where it waits.'],
      ['Two purchase orders for one request', 'The create call was repeated after a timeout.', 'Pass the request number to SAP and check for it first.'],
    ],
    trades: [
      ['Suggestions from contracts', 'More spend on agreed prices.', 'Catalogue data has to be kept current.'],
      ['Approval outside SAP', 'Easy to do from a phone.', 'Two places must agree on limits and who approved.'],
    ],
    not: 'Companies that already run guided buying in a procurement suite.',
    traps: [
      ['The model may choose the supplier', 'It can suggest items. Supplier status and contract rules decide.'],
      ['A limit per request stops overspending', 'Splitting a purchase passes it. Check totals per supplier and period.'],
    ],
    ask: ['Budget is free when the request is approved but used up when the order is created. What should happen?', 'SAP’s own budget check is the authority. The order call fails, the request returns to the approver with the reason, and nothing is ordered until it passes.'],
    read: ['saga'],
  },
  'warehouse-robots': {
    fails: [
      ['A tote is moved but stock is not', 'The confirmation was lost after the robot finished.', 'Keep confirmations in a queue until EWM accepts, and alert on their age.'],
      ['Two robots get the same task', 'Assignment has no single state.', 'Change task state in one store with a condition on the previous state.'],
    ],
    trades: [
      ['A service between EWM and fleets', 'Several robot vendors can be used.', 'One more part that must be up for work to flow.'],
      ['Running assignment on site', 'Work continues without the internet.', 'Hardware and operations in each warehouse.'],
    ],
    not: 'One robot vendor that SAP’s own warehouse robotics product already supports.',
    traps: [
      ['Software can stop a robot for safety', 'Safety stops are in the robot and site equipment, never in this path.'],
      ['A finished drive equals a confirmed move', 'The stock moves in SAP only when the confirmation is posted.'],
    ],
    ask: ['The network to the cloud fails for an hour. What still works?', 'Depends on where assignment runs. If it is on site, work continues and history catches up later. If it is in the cloud, people must be able to take over from EWM directly, and this has to be practised.'],
  },
  'time-to-payroll': {
    fails: [
      ['Hours are counted twice', 'A terminal resent its stored clock-ins.', 'Key events on terminal, person and time, and ignore repeats.'],
      ['Night shifts land on the wrong day', 'Times were stored without time zone or the shift rule was missing.', 'Store UTC with the site’s zone and assign by shift, not by calendar day.'],
    ],
    trades: [
      ['Early checks each day', 'Gaps are fixed while people remember.', 'Daily work for leads.'],
      ['Pay rules only in payroll', 'One place decides money.', 'This app cannot show the final pay.'],
    ],
    not: 'A workforce management product that already records time and checks shifts.',
    traps: [
      ['Corrections may overwrite the clock-in', 'Keep the original and add the correction with reason and approver.'],
      ['Clock data may be used for anything', 'Using it to judge performance is limited by law and agreements in many places.'],
    ],
    ask: ['The cut-off arrives with 30 open gaps. What is the right behaviour?', 'Send approved hours, list the open ones to HR and leads, and pay corrections in the next run or by an off-cycle run. Never fill gaps with planned times without saying so.'],
  },
  'erp-security-events': {
    fails: [
      ['No alert although logs stopped', 'Rules only react to events, and silence is not one.', 'Alert when a source sends nothing for longer than usual.'],
      ['Analysts close alerts unread', 'Every batch user and maintenance window triggers rules.', 'Add context such as approved emergency sessions and tune from closed cases.'],
    ],
    trades: [
      ['Raw logs locked', 'Evidence that administrators cannot alter.', 'Storage for personal data you cannot delete early.'],
      ['Buying a SIEM solution', 'Ready rules and response tooling.', 'Charged by data volume.'],
    ],
    not: 'Preventing misuse. Roles and segregation of duties do that, and this only detects.',
    traps: [
      ['SAP administrators can be trusted with the log copy', 'The point of the copy is that the watched cannot change it.'],
      ['Infrastructure logs cover SAP', 'Who ran which SAP transaction is only in SAP’s own audit log.'],
    ],
    ask: ['Which SAP events would you detect first, and why?', 'Use of emergency and default users, new powerful roles, mass data export, changes to audit settings and failed sign-ins in bursts. They have high impact, and each has a clear follow-up action.'],
  },
  's4-migration': {
    fails: [
      ['Load fails halfway through an object', 'Dependent objects such as business partners were not loaded first.', 'Follow the dependency order and simulate with full volume.'],
      ['Totals differ after load', 'Filtered or failed records were not reported.', 'Reconcile count and amount per object and explain every difference.'],
    ],
    trades: [
      ['Cleaning before moving', 'Less bad data and a smaller load.', 'Business time for months.'],
      ['Moving only open and current data', 'A shorter cut-over.', 'History must stay readable somewhere else.'],
    ],
    not: 'A technical system conversion, which converts the existing database and is a different method.',
    traps: [
      ['Customers and vendors load as before', 'In S/4HANA they are business partners, and the data model differs.'],
      ['One successful test load is enough', 'Data changes and timing matter. Rehearse the full cut-over repeatedly.'],
    ],
    ask: ['What defines the point of no return?', 'The moment users or interfaces create new business data in the new system. Before it you can fall back to the old one. After it going back means moving data in reverse, so the go decision, its criteria and owner are fixed beforehand.'],
  },
  'clean-core-app': {
    fails: [
      ['The extension misses changes', 'Events were lost or the subscription stopped.', 'Use durable subscriptions, alert on a backlog and reconcile by change date.'],
      ['Writing back overwrites a user’s change', 'The update was sent without checking the version.', 'Read first and send the ETag, and handle the conflict.'],
    ],
    trades: [
      ['Beside the core', 'Upgrades are easier and the team chooses its tools.', 'Events, identity and errors between systems are yours to handle.'],
      ['Extension database', 'No custom tables in SAP.', 'Data must be kept consistent with SAP keys and archiving.'],
    ],
    not: 'Logic that must succeed or fail together with saving the SAP document. That belongs inside, using released extension points.',
    traps: [
      ['Clean core means no custom code', 'It means extensions use stable, released interfaces.'],
      ['A technical user is simplest', 'It hides who did what and bypasses the user’s authorisations.'],
    ],
    ask: ['SAP is upgraded. How do you know the extension still works?', 'It uses only released APIs and events, the pipeline checks that, contract tests run against the upgraded test system, and failures are visible before production.'],
  },
})

// ------------------------------------------------------------ agents, planning and the shop floor

designs({
  'master-data-sync': {
    fails: [
      ['A change bounces between the two ERPs', 'Applying it in one raises a new change event back to the other.', 'Mark the origin of each change and ignore your own echo.'],
      ['An older address overwrites a newer one', 'Events were processed out of order.', 'Order by record key and compare change times or versions before applying.'],
    ],
    trades: [
      ['One owner per data type', 'No merge conflicts.', 'Users of the other ERP cannot edit those fields there.'],
      ['Events through a topic', 'Each side can be down without losing changes.', 'Both sides are briefly different.'],
    ],
    not: 'A master data governance programme with workflows for creating records. Use a master data product for that.',
    traps: [
      ['Fields with the same name mean the same', 'Code lists for country, payment terms and units differ and need mapping.'],
      ['Sync alone keeps data clean', 'It copies mistakes just as fast. Checks belong before the apply step.'],
    ],
    ask: ['How do you find drift that no error reported?', 'Compare key fields of both systems on a schedule, list differences by field and cause, and fix the mapping or process rather than only the records.'],
    read: ['publishSubscribe', 'outbox'],
  },
  'demand-forecast': {
    fails: [
      ['The forecast dips after every stock-out', 'Shipments are used as demand, and nothing shipped when there was no stock.', 'Use orders with requested dates, or flag and adjust stock-out periods.'],
      ['Planned demand is doubled', 'A rerun added to the previous upload.', 'Replace by item, site and period, with a version number.'],
    ],
    trades: [
      ['A simple baseline first', 'A clear yardstick at low cost.', 'Promotions and seasons may be poorly caught.'],
      ['Planner overrides', 'Knowledge the data lacks is added.', 'Overrides can add bias, so measure them.'],
    ],
    not: 'Make-to-order items with no repeating demand.',
    traps: [
      ['A lower average error is always better', 'Check bias as well. A forecast that is always low empties the shelf.'],
      ['One number is the forecast', 'Stock decisions need the range.'],
    ],
    ask: ['How do you prove planners’ changes add value?', 'Store the system forecast and the final one, compare both with actuals per planner and item group, and keep overrides only where they reduce error.'],
    read: ['materializedView', 'aiRisk'],
  },
  'one-sign-in': {
    fails: [
      ['Nobody can sign in anywhere', 'The identity provider or its federation certificate failed.', 'Keep monitored break-glass accounts and renew certificates well before expiry.'],
      ['A user signs in but has no role', 'Group names or claims do not match the mapping.', 'Log the claims received and test each mapping.'],
    ],
    trades: [
      ['One directory', 'Leavers are removed once.', 'It is a single point of failure and a prime target.'],
      ['Short-lived workload tokens', 'Nothing long-lived to steal or rotate.', 'Trust rules to set up per cloud.'],
    ],
    not: 'Customer sign-in. That needs a separate customer identity service with its own terms.',
    traps: [
      ['Single sign-on grants the permissions', 'It proves who the person is. Each system still decides what they may do.'],
      ['Sessions end when the account is disabled', 'Existing sessions and tokens can live until they expire or are revoked.'],
    ],
    ask: ['What must a trust rule for workload federation check?', 'The issuer, the audience and the exact subject, such as one service account or repository and branch. A rule on the issuer alone lets any workload of that issuer in.'],
    read: ['apiSecurity', 'multicloud'],
  },
  'quote-to-order': {
    fails: [
      ['The order differs from the quote', 'Someone edited the quote after acceptance or the order was typed again.', 'Create the order from the frozen accepted version by ID.'],
      ['Margin is wrong on large quotes', 'Cost data from LN was cached for weeks.', 'Show the cost date and refresh costs before approval.'],
    ],
    trades: [
      ['Rules that block impossible options', 'Engineering gets buildable orders.', 'Rule upkeep with each product change.'],
      ['Drafting text with a model', 'Quotes leave sooner.', 'Every draft needs reading, and figures must come from data.'],
    ],
    not: 'Catalogue products with fixed prices, which the ERP can quote by itself.',
    traps: [
      ['The configurator can copy LN’s rules once', 'Two rule sets drift apart. Read them from one source.'],
      ['Approval on discount covers risk', 'Payment terms, delivery dates and warranty can cost as much.'],
    ],
    ask: ['The LN order call times out. What now?', 'Look up the order by the quote reference before retrying, keep the quote in “sending” until confirmed, and alert after a few attempts.'],
    read: ['saga'],
  },
  'edi-schedules': {
    fails: [
      ['Demand doubles after a resend', 'The same message was added instead of replacing.', 'Use the sender’s message and schedule numbers and replace by release.'],
      ['A customer stops sending and nobody notices', 'No message looks like no change.', 'Keep a calendar of expected messages and alert when one is late.'],
    ],
    trades: [
      ['Hold unusual changes', 'Errors are caught before purchasing reacts.', 'Real urgent increases wait for a planner.'],
      ['An EDI provider', 'Partner connections and formats are handled.', 'Fees and an extra hop to watch.'],
    ],
    not: 'Customers who place single orders by portal or mail.',
    traps: [
      ['A delivery schedule is a firm order', 'Usually only the near periods are firm. Forecast periods are treated differently.'],
      ['Receiving the file means it was accepted', 'Send the functional acknowledgement and report content errors separately.'],
    ],
    ask: ['How do you test a new customer’s format safely?', 'Run real samples through mapping into a test company, compare quantities and dates with the customer’s own view, run in parallel with the old method and switch after several clean cycles.'],
    read: ['antiCorruption', 'claimCheck'],
  },
  'field-service': {
    fails: [
      ['Offline edits overwrite newer data', 'The app sends its whole old copy on reconnect.', 'Send changes with the version they were based on and resolve conflicts.'],
      ['Parts are missing on site', 'The reservation was made after stock had gone.', 'Reserve in Infor LN at planning time and confirm to the technician.'],
    ],
    trades: [
      ['Offline-first mobile app', 'Work continues without signal.', 'Sync and conflicts are harder to build.'],
      ['Suggested parts from past repairs', 'More first-visit fixes.', 'Suggestions are only as good as past notes.'],
    ],
    not: 'Large field forces that need route optimisation. Buy a field service product.',
    traps: [
      ['A saved job on the phone is sent', 'Show clearly what is still waiting to upload.'],
      ['The model may give repair steps', 'Safety steps come from approved manuals.'],
    ],
    ask: ['Why queue the closing update rather than call LN directly?', 'The technician must be free to leave even when LN is down or slow. The queue retries with a key per service order so hours and parts post once.'],
    read: ['loadLeveling'],
  },
  'shop-floor': {
    fails: [
      ['Quantities are posted twice', 'A terminal resent after losing the answer.', 'Key each report on order, operation and sequence and post once.'],
      ['Postings are rejected in bulk', 'The order was closed or changed in LN while reports waited.', 'Return rejects to the line with the reason, and watch the dead-letter queue.'],
    ],
    trades: [
      ['Buffering reports', 'The plant keeps working through outages.', 'LN is behind until the buffer drains.'],
      ['Machine counters plus operator entry', 'Less typing and a cross-check.', 'Two numbers that can disagree.'],
    ],
    not: 'Detailed scheduling, machine programs or full part genealogy. Those need a manufacturing execution system.',
    traps: [
      ['A machine count equals good parts', 'Counters see cycles. Scrap and rework need a person or a sensor that judges.'],
      ['The cloud can be required to run the line', 'A shift must be possible without it.'],
    ],
    ask: ['Reports from a 3 hour outage arrive together. What must be true?', 'They are accepted with their original times, processed in order per order and operation, rate limited towards LN, and a repeat changes nothing.'],
  },
  'shortage-warning': {
    fails: [
      ['Warnings for orders already solved', 'The data is from before the buyer acted.', 'Show data time and suppress risks that have a recorded action.'],
      ['A real shortage is missed', 'Lead times or safety stock in planning data are wrong.', 'Review master data when a shortage was not predicted.'],
    ],
    trades: [
      ['Nightly copy', 'Simple and matches the planning run.', 'Daytime changes show tomorrow.'],
      ['A model writes the explanation', 'Readable at a glance.', 'The numbers must still be checked against the rows.'],
    ],
    not: 'Replacing MRP. It reads planning results and does not plan.',
    traps: [
      ['The purchase order date is when material comes', 'Confirmations and carrier news are newer.'],
      ['More warnings mean more safety', 'Too many and buyers stop reading.'],
    ],
    ask: ['How is one shortage traced to a customer order?', 'Follow pegging from the short component through production orders up the product structure to the sales order. If pegging is missing, say which orders could be affected, not which are.'],
    read: ['materializedView'],
  },
  'engineering-changes': {
    fails: [
      ['The plant builds the old revision', 'Open production orders were not updated with the bill of material.', 'List open orders in the impact step and decide for each.'],
      ['A change is half applied', 'One of many item updates failed.', 'Apply as tracked steps, retry safely and report the change incomplete until all succeed.'],
    ],
    trades: [
      ['Effectivity by date', 'Stock can be used up.', 'Two revisions in the plant for a time.'],
      ['Design owns engineering data, LN owns production data', 'Each team works in its own tool.', 'The mapping between them must be maintained.'],
    ],
    not: 'Prototype changes before release, which should never reach the ERP.',
    traps: [
      ['A new drawing is a new revision in the ERP', 'The ERP changes only when the data is applied with an effective date.'],
      ['The design structure is the production structure', 'Manufacturing often adds, splits or phantoms items.'],
    ],
    ask: ['A safety change must apply today. What differs?', 'A faster approval path with the same record keeping: block old stock, stop affected orders, notify purchasing and suppliers, and apply with today’s date.'],
    read: ['saga'],
  },
  'ln-lakehouse': {
    fails: [
      ['A field is suddenly empty in reports', 'The source schema changed in an update.', 'Check the schema against the Data Catalog on each load and fail loudly.'],
      ['Objects are skipped', 'The job remembers its position by time and late objects arrive behind it.', 'Read by the ingestion order the Data Lake offers, overlap the window and remove repeats by ID.'],
    ],
    trades: [
      ['Raw files kept unchanged', 'Any layer can be rebuilt.', 'Duplicate storage.'],
      ['Shared measure definitions', 'One number for one question.', 'Agreeing them takes business time.'],
    ],
    not: 'Operational screens that must show the current state. Use LN or its APIs.',
    traps: [
      ['The Data Lake holds one row per record', 'It holds every published version. Take the latest and honour deletes.'],
      ['Copying all tables is safest', 'Unowned tables cost money and leak data.'],
    ],
    ask: ['How do you handle a deleted record?', 'Deletion arrives as a variation flagged as deleted. The clean layer must apply it, and counts are compared with LN to show it did.'],
  },
  'sanctions-screening': {
    fails: [
      ['A listed partner trades for a day', 'New lists were applied only to new partners.', 'Screen all partners again after each list update.'],
      ['Hundreds of false matches', 'Matching uses the name alone.', 'Add country, address, date of birth or registration number and record earlier clearances.'],
    ],
    trades: [
      ['Block until screened', 'Nothing moves before the check.', 'Business waits if screening is down.'],
      ['Fuzzy matching', 'Spelling variants are caught.', 'People review more false matches.'],
    ],
    not: 'Screening payments inside a bank, which has stricter real-time rules and specialist systems.',
    traps: [
      ['An exact-name check is enough', 'Names are transliterated and misspelled in many ways.'],
      ['Only the listed name matters', 'Ownership rules can cover companies that are not listed themselves.'],
    ],
    ask: ['How do you defend the chosen match threshold?', 'With tests: known listed names and variants that must be found, the false-match rate on your partners, the decision signed by compliance, and a repeat after each change.'],
  },
  'lot-recall': {
    fails: [
      ['The trace stops in the middle', 'A batch was consumed without its number being recorded.', 'Make the lot number required at consumption and report gaps daily.'],
      ['Far too many lots are recalled', 'Lots are mixed in a silo or bin and tracked together.', 'Record splits and merges, and separate lots physically where it matters.'],
    ],
    trades: [
      ['Lot tracking', 'Modest scanning effort.', 'A recall covers the whole lot.'],
      ['Confirm before blocking', 'No plant stops because of a typing error.', 'Minutes pass while stock can still move.'],
    ],
    not: 'Goods with no traceability requirement where replacing all stock is cheaper.',
    traps: [
      ['The ERP’s batch field gives traceability', 'Only if every movement records it, in both ERPs and across the transfer between them.'],
      ['Forward tracing is enough', 'You also need backward tracing to find the cause and other products using it.'],
    ],
    ask: ['How do you prove the recall list is complete?', 'Balance quantities: received equals consumed plus stock plus scrap for each lot, and produced equals shipped plus stock. An imbalance shows where the chain is broken.'],
    read: ['publishSubscribe', 'epcis'],
  },
  'privacy-requests': {
    fails: [
      ['The legal deadline is missed', 'One system owner never answered.', 'Track each sub-task with a due date and escalate early.'],
      ['Deleted data returns', 'A restore or an interface copied it back.', 'Keep a suppression list and apply it after restores and in feeds.'],
    ],
    trades: [
      ['A person reviews the result', 'Other people’s data is not disclosed.', 'Time per request.'],
      ['Blocking where law requires keeping', 'Both duties are met.', 'Blocked records need their own access rules and later deletion.'],
    ],
    not: 'Deciding what the law requires. This runs the process your privacy team decides.',
    traps: [
      ['Erasure means delete everything', 'Some records must be kept, and are restricted instead.'],
      ['The ERP holds all personal data', 'Mail, files, logs and copies in analytics hold it too.'],
    ],
    ask: ['How do you verify identity without collecting more data?', 'Use an existing signed-in session or a check against data you already hold, ask for the minimum extra proof for riskier requests, and delete that proof when done.'],
    read: ['saga'],
  },
  'intercompany-orders': {
    fails: [
      ['The invoice cannot be matched', 'The order number was replaced on the way.', 'Carry the buyer’s order and item numbers on every document.'],
      ['A change is applied on one side only', 'Changes after confirmation follow no path.', 'Define change and cancel messages and block silent edits.'],
    ],
    trades: [
      ['Mapping in one platform', 'One place to fix codes.', 'The platform becomes critical.'],
      ['Stop on unknown codes', 'No wrong part is made.', 'Orders wait for someone to map them.'],
    ],
    not: 'Two companies on the same ERP instance, which can use its own intercompany process.',
    traps: [
      ['A delivered message means an accepted order', 'Wait for the business confirmation.'],
      ['Both ledgers agree automatically', 'Timing, currency rates and price errors cause differences that must be reconciled.'],
    ],
    ask: ['The factory can only deliver 300 of 500. What flows back?', 'A confirmation with the confirmed quantity and dates per schedule line. SAP updates the purchase order so planning sees the shortfall, and someone decides on the rest.'],
    read: ['antiCorruption', 'saga'],
  },
  'group-stock': {
    fails: [
      ['The stock shown is gone on arrival', 'Reservations made since the last event are not reflected.', 'Show free stock with its time and let the transfer be confirmed by the owning plant.'],
      ['Quantities are off by a factor', 'Units differ, such as pieces and boxes of ten.', 'Convert with a maintained unit table and reject unknown units.'],
    ],
    trades: [
      ['A cache of latest stock', 'Fast searches.', 'Can be behind, so it must be rebuilt from a full comparison.'],
      ['Event updates', 'Near current figures.', 'A lost event leaves a wrong number until reconciliation.'],
    ],
    not: 'Promising delivery to customers. Use the ERP’s availability check for that.',
    traps: [
      ['Events carry the new total', 'Some carry a change only. Adding one twice corrupts the figure.'],
      ['Item matching is a one-off task', 'New items appear all the time and need an owner.'],
    ],
    ask: ['Snapshot or delta events, which would you choose here?', 'Snapshots with a version per item and plant. A repeat or late message then does no harm. Deltas are smaller but need strict order and exactly-once handling.'],
    read: ['publishSubscribe', 'materializedView'],
  },
  'erp-api-layer': {
    fails: [
      ['One slow ERP makes every call slow', 'The layer waits without limits on both.', 'Set timeouts and circuit breakers per ERP and return partial answers marked as such.'],
      ['A field means different things in the two answers', 'The common model was designed from one ERP.', 'Define each field with examples from both and test the adapters against them.'],
    ],
    trades: [
      ['A common model', 'Apps are independent of the ERP.', 'It only covers what both can express.'],
      ['An adapter per ERP', 'Changes stay local.', 'More services to run.'],
    ],
    not: 'One app talking to one ERP. Call the vendor’s API directly.',
    traps: [
      ['The gateway authorises the data', 'It checks the caller and limits. Record-level rights stay with the ERP.'],
      ['Caching is free speed', 'Cached data can be shown to the wrong user if the key leaves out who asked.'],
    ],
    ask: ['How do you pass the user’s identity to the ERP?', 'Exchange the app’s token for one the ERP trusts for that user, such as SAP principal propagation or an equivalent ION API user context, instead of a shared technical account.'],
    read: ['aggregation', 'antiCorruption'],
  },
  'cross-erp-agent': {
    fails: [
      ['Prices are compared in different units or currencies', 'The tools return raw figures.', 'Return unit, quantity basis, currency and date, and convert in code.'],
      ['A supplier’s contract tells the agent to do something', 'Retrieved text is read as instructions.', 'Treat documents as data, keep tools read-only and require a person to send anything.'],
    ],
    trades: [
      ['A short tool list', 'Fewer wrong choices and easier tests.', 'Some questions cannot be answered.'],
      ['Acting with the buyer’s rights', 'No new access is created.', 'Identity has to be passed through both ERPs.'],
    ],
    not: 'A fixed monthly price report, which a query produces reliably and cheaply.',
    traps: [
      ['The model can average the prices itself', 'Do arithmetic in code and let the model explain it.'],
      ['Tool results need no checking', 'Validate shape and ranges, and say when one ERP did not answer.'],
    ],
    ask: ['How do you test this agent before release?', 'A set of questions with expected tool calls and figures on frozen test data, including missing data, one ERP down, injected text and a user without rights. Run it on every change.'],
    read: ['agentPatterns'],
  },
  'erp-archive': {
    fails: [
      ['Numbers cannot be interpreted', 'Codes were exported without their code tables and descriptions.', 'Export the metadata and lookup tables with the data.'],
      ['Characters are broken', 'Encoding was converted wrongly.', 'Check text fields in samples from each language before switching off.'],
    ],
    trades: [
      ['Query-in-place archive', 'No servers to run.', 'Screens of the old system are gone and users need new searches.'],
      ['A retention lock', 'Nobody can delete early.', 'A mistake in period or content is stuck for years.'],
    ],
    not: 'Systems still used for daily lookups with their own logic. Keep them read-only instead.',
    traps: [
      ['A database backup is an archive', 'It needs the old software to be read.'],
      ['Checksums prove completeness', 'They show a file did not change. Counts and totals show nothing was left out.'],
    ],
    ask: ['What must pass before the old system is switched off?', 'Reconciliation per table and document type, sample lookups by finance and tax, an auditor’s acceptance, tested access rules and lock, and a final backup kept for an agreed time.'],
  },
  'loan-application': {
    fails: [
      ['Two bureau requests for one applicant', 'The workflow step was retried.', 'Store the bureau response per application and reuse it, with its date.'],
      ['Old rules decide a new application', 'Rule versions are not pinned or dated.', 'Version rules and record which one ran.'],
    ],
    trades: [
      ['A credit officer decides', 'Accountability and room for circumstances.', 'Slower than automatic decisions.'],
      ['An explainable score', 'Reasons can be given.', 'It may predict slightly worse than a complex model.'],
    ],
    not: 'Instant small credit fully decided by machine. That needs its own legal assessment.',
    traps: [
      ['Removing gender from the data removes bias', 'Other fields can stand in for it. Test outcomes by group.'],
      ['A language model can score the applicant', 'It helps read documents. The score must be tested and explainable.'],
    ],
    ask: ['An applicant asks why they were refused. What do you give them?', 'The main reasons in plain words from the recorded rule results and score factors, the data used so it can be corrected, and how to ask a person to review.'],
    read: ['gdprAutomated', 'saga'],
  },
  'call-notes': {
    fails: [
      ['Card numbers appear in notes', 'Redaction ran after the model or missed spoken digits.', 'Redact before the text is stored or sent on, and test with spoken formats.'],
      ['Notes name the wrong customer', 'The recording was joined to the wrong case.', 'Carry the call ID from the phone system through every step.'],
    ],
    trades: [
      ['A fixed form', 'Comparable notes and countable reasons.', 'Nuance is lost.'],
      ['Agent confirms each note', 'Errors are caught while memory is fresh.', 'Some seconds after every call.'],
    ],
    not: 'Real-time coaching during the call, which needs streaming recognition.',
    traps: [
      ['The transcript is exact', 'Names, numbers and accents are misheard. Check the promises.'],
      ['Informing the caller is optional', 'Recording laws differ and many require notice or consent.'],
    ],
    ask: ['How do you judge the quality of the notes at scale?', 'Track how much agents change each field, sample notes against recordings, and check whether the promised next step happened.'],
    read: ['claimCheck', 'aiRisk'],
  },
  'cross-cloud-analytics': {
    fails: [
      ['The transfer bill jumps', 'A query pulled a large table across clouds.', 'Limit query size, push filters to the data and copy what is joined often.'],
      ['A report mixes old and new', 'One copy is a day older than the live side.', 'Show the data time of each source and align cut-offs.'],
    ],
    trades: [
      ['Query in place', 'No copy to keep current.', 'Slower, and dependent on both clouds being up.'],
      ['Scheduled copy', 'Fast joins.', 'Storage twice and data as old as the last copy.'],
    ],
    not: 'Moving everything to one cloud is possible and allowed. Then this is extra work for nothing.',
    traps: [
      ['Data residency is kept because the data stayed', 'Query results that cross a border are data too.'],
      ['Private network links remove transfer charges', 'They change the path and rate, they do not make it free.'],
    ],
    ask: ['How do you decide query in place versus copy for one table?', 'Estimate bytes moved per month for each: table size times reads for in place, change volume for copying. Add freshness needs and legal limits, then check with a real month.'],
    read: ['multicloud'],
  },
  'cloud-event-bridge': {
    fails: [
      ['The same order is handled twice', 'The bridge redelivered after a timeout.', 'Record handled event IDs and make the handler safe to repeat.'],
      ['A new field breaks consumers', 'The producer changed the shape without a version.', 'Add fields only, version breaking changes and test consumers against them.'],
    ],
    trades: [
      ['An outbox', 'Data and event cannot disagree.', 'A relay process and a table to clean up.'],
      ['Managed import', 'Less code to run.', 'Only the supported pairs and formats.'],
    ],
    not: 'A caller that needs the answer now. Use an API call.',
    traps: [
      ['Order is preserved across the bridge', 'Only within what both sides promise, such as one key.'],
      ['A dead-letter queue fixes failures', 'It only holds them. Someone must be alerted and replay them.'],
    ],
    ask: ['How do you replay one day of events without side effects?', 'Keep the events with IDs, mark the replay, rely on consumers being idempotent, suppress actions such as mails for already handled IDs and rehearse it.'],
  },
  'cloud-file-exchange': {
    fails: [
      ['A file is processed while still arriving', 'The trigger fires on a partial or multi-step upload.', 'Act on a completion marker or manifest, and check size and checksum.'],
      ['A corrected file is ignored', 'Same name as before and treated as already done.', 'Identify files by name plus checksum and keep versions.'],
    ],
    trades: [
      ['A quarantine area', 'Bad files never reach systems.', 'Delivery takes longer.'],
      ['A managed transfer service', 'Retries and logs included.', 'Charges and fixed schedules.'],
    ],
    not: 'Records that must arrive within seconds.',
    traps: [
      ['A successful copy means a good file', 'The content can still be wrong or truncated at the source.'],
      ['A virus scan makes content safe', 'Data can still be malicious, such as formulas in a CSV.'],
    ],
    ask: ['A partner sends Monday’s file on Wednesday after Tuesday’s. What happens?', 'The calendar shows Monday late. On arrival the receiver applies it by business date, not arrival order, or holds it for a person if later data would be overwritten.'],
    read: ['claimCheck', 'valetKey'],
  },
  'legacy-replacement': {
    fails: [
      ['Data differs between old and new', 'Both sides accept writes for the same record.', 'Name one owner per data set at each step and sync one way.'],
      ['The old system is never switched off', 'The last functions are hard and funding stops.', 'Plan retirement per function with a date and track remaining traffic.'],
    ],
    trades: [
      ['Step by step behind a router', 'Small reversible releases.', 'Two systems and the bridge run for a long time.'],
      ['An anti-corruption layer', 'The new model stays clean.', 'Extra code that must be removed later.'],
    ],
    not: 'A small application that can be rewritten and switched in one release with little risk.',
    traps: [
      ['Moving the database first is the safe start', 'Shared data is the hardest part. Start with a function that owns little.'],
      ['Matching results on samples prove equality', 'Compare real traffic over full cycles such as month end.'],
    ],
    ask: ['How do you roll back after the new service has taken writes?', 'Either keep copying its writes back to the old system during the trial, or make the step reversible by replaying them. Decide before the first write, not during the incident.'],
    read: ['stranglerAws', 'stranglerAzure', 'antiCorruption'],
  },
  'second-region': {
    fails: [
      ['Failover works but users cannot sign in', 'Identity, secrets or a network name exist only in the first region.', 'Include every dependency in the drill.'],
      ['The first region comes back and accepts writes', 'No fencing after the switch.', 'Block writes in the old primary and plan the way back as its own step.'],
    ],
    trades: [
      ['Warm standby', 'Recovery in minutes.', 'Paying for capacity that waits.'],
      ['Asynchronous replication', 'No added latency on writes.', 'The last seconds can be lost.'],
    ],
    not: 'Workloads that may be down for a day. Backups and a tested restore are enough.',
    traps: [
      ['Replication is a backup', 'It copies deletions and corruption at once.'],
      ['Two zones are two regions', 'Zones protect against a building failure, not against a regional one.'],
    ],
    ask: ['What do recovery time and recovery point mean for this design?', 'Recovery point is how much data may be lost, set by replication lag and backup frequency. Recovery time is how long until service returns, set by what already runs and by the decision to switch. Measure both in drills.'],
  },
  'referral-letters': {
    fails: [
      ['A letter is attached to the wrong patient', 'Matching used name and birth year only.', 'Match on a national or hospital identifier and have a person confirm.'],
      ['An urgent letter waits', 'It could not be read and sat in an error queue.', 'Unreadable letters go to the top of the clinical list at once.'],
    ],
    trades: [
      ['Sorting may only raise urgency', 'The system cannot push a sick patient back.', 'More letters are marked than needed.'],
      ['Standard FHIR messages', 'Works across hospital systems that support them.', 'Each system supports its own subset.'],
    ],
    not: 'Emergencies. Those are phoned through, never sent as letters.',
    traps: [
      ['A keyword list is safe because it is simple', 'It misses phrasing and negation. Staff read every letter.'],
      ['Health data rules equal ordinary privacy rules', 'Health data has stricter legal conditions.'],
    ],
    ask: ['How would you show the sorting step is safe?', 'Test on past letters with clinicians’ decisions, count urgent ones not raised, review them with clinical safety staff, keep monitoring after release, and be able to switch sorting off.'],
    read: ['fhir', 'gdprAutomated'],
  },
  'permit-applications': {
    fails: [
      ['Deadlines pass while departments are silent', 'Nothing reacts when no answer comes.', 'Set timers that remind, escalate and apply the legal rule for silence.'],
      ['The applicant’s draft is lost', 'Sessions expire and drafts are kept in the browser only.', 'Save drafts on the server and give a way to return.'],
    ],
    trades: [
      ['A long-running workflow', 'State and deadlines are visible for weeks.', 'Running cases meet changed rules.'],
      ['Parallel department opinions', 'Shorter total time.', 'Conflicting opinions need a rule.'],
    ],
    not: 'A simple one-step registration with no other department involved.',
    traps: [
      ['Online means accessible', 'It must meet accessibility rules and work with assistive technology, and a paper path remains.'],
      ['The latest rules apply to old applications', 'Keep the rules that applied when the case was filed.'],
    ],
    ask: ['A case waits 30 days for one department. How does the workflow survive a redeploy?', 'Its state is stored durably and versioned. Running cases continue on the version they started with, or are migrated by an explicit, tested step.'],
    read: ['saga', 'wcag'],
  },
})

// ------------------------------------------------------------ signing in

const RFC = {
  oauth: { label: 'RFC 6749: OAuth 2.0', url: 'https://datatracker.ietf.org/doc/html/rfc6749' },
  pkce: { label: 'RFC 7636: Proof Key for Code Exchange', url: 'https://datatracker.ietf.org/doc/html/rfc7636' },
  oidc: { label: 'OpenID Connect Core 1.0', url: 'https://openid.net/specs/openid-connect-core-1_0.html' },
  sessions: { label: 'OWASP Session Management Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html' },
  webauthn: { label: 'W3C Web Authentication Level 3', url: 'https://www.w3.org/TR/webauthn-3/' },
}

/** By the id of the method. */
function methods(notes: Record<string, Partial<Depth>>) {
  for (const [id, depth] of Object.entries(notes)) DEPTH[`auth/${id}`] = depth
}

methods({
  choose: {
    basics: {
      plain: 'Signing in answers one question: who is asking? Authorisation answers a second one: what may they do? Different askers need different methods. A person with a browser, a program on a server and an app that acts for a person cannot all prove themselves the same way.',
      like: {
        picture: 'A large office building lets people in by different means. Staff have a badge with a photo, a courier signs at the desk, and a cleaner gets a key that opens only some rooms.',
        maps: [['The photo badge', 'A passkey or a company sign-in for a person'], ['The courier’s signature at the desk', 'An API key that names the calling program'], ['A key for some rooms only', 'An OAuth access token with scopes']],
        stops: 'A guard sees a face. A server sees only bytes, so anything that can be copied can be replayed by someone else unless it is tied to a device or a connection.',
      },
      example: {
        title: 'Choosing for one small shop',
        steps: [
          { title: 'List who asks', text: 'A shop has three callers: customers in a browser, its own nightly stock job, and a partner’s app that reads a customer’s orders.', pieces: ['customer', 'stock job', 'partner app'] },
          { title: 'The customer', text: 'A person in a browser signs in with a passkey or with an existing account, and then keeps a session cookie.', shows: [['method', 'passkey or OpenID Connect'], ['then', 'session cookie']] },
          { title: 'The nightly job', text: 'No person is there. The job proves it is that job, ideally with the identity its cloud gives it, and receives a token that soon expires.', shows: [['method', 'workload identity, or mutual TLS'], ['avoid', 'a password in a file']] },
          { title: 'The partner app', text: 'It acts for a customer. The customer approves a limited scope, and the partner never sees the password.', shows: [['method', 'OAuth 2.0 authorisation code with PKCE'], ['scope', 'orders:read']] },
        ],
      },
      myths: [
        { myth: 'OAuth is a way to log people in.', truth: 'OAuth grants access to an API. Logging in with it needs OpenID Connect on top, which adds an ID token.' },
        { myth: 'One strong method should be used everywhere.', truth: 'The right method follows from who is asking. Mutual TLS suits partners’ servers and is awkward for the public.' },
      ],
      remember: 'First ask who is asking, a person, a program or a program for a person, and the method follows.',
      first: ['auth/basic', 'auth/oauth'],
    },
    inside: [
      { title: 'Identify', text: 'The caller presents something: a password, a key, a signature or a token. The server checks it and learns who is calling, or refuses with 401.', shows: [['failure', '401 Unauthorized']] },
      { title: 'Authorise', text: 'The server decides whether that identity may do this action on this record. Refusal here is 403, and trying again with the same identity will not help.', shows: [['failure', '403 Forbidden']] },
      { title: 'Remember or repeat', text: 'Either the server keeps a session and hands out an ID, or each request carries a signed token that is checked every time.', shows: [['session', 'state on the server'], ['token', 'state in the request']] },
    ],
    failures: [
      { sign: 'A job breaks when an employee leaves', cause: 'It signs in with that person’s account.', fix: 'Give every program an identity of its own.' },
      { sign: 'Users are asked to sign in again and again', cause: 'Token lifetime is short and no refresh or session is in place.', fix: 'Keep access tokens short and renew them with a refresh token or a server session.' },
    ],
    tradeoffs: [
      { choice: 'Sessions on the server', gain: 'Access can be ended at once.', cost: 'Every request needs a lookup in shared storage.' },
      { choice: 'Signed tokens', gain: 'An API can check them by itself.', cost: 'They stay valid until they expire, unless you add a revocation check.' },
    ],
    notFor: ['Inventing your own scheme. Use a standard and a maintained library or identity service.'],
    security: ['Use TLS for every method, without exception.', 'Give each caller the least it needs, and let credentials expire.', 'Log who signed in, what was refused and every change of access.'],
    cost: ['An identity service is often priced by active users or tokens issued, so check which you have.', 'Recovery of lost accounts is usually the largest support cost of sign-in.'],
    traps: [
      { trap: '401 and 403 mean the same', truth: '401 says the caller is not proven. 403 says the caller is known and may not do it.' },
      { trap: 'Encoding a credential protects it', truth: 'Base64 can be reversed by anyone. Only encryption, such as TLS, hides it.' },
    ],
    senior: [
      { ask: 'A team wants one long-lived API key for all internal services. What do you say?', answer: 'You cannot tell callers apart, cannot revoke one without breaking all, and it will leak. Give each workload its own identity with short-lived tokens, start with the riskiest path and measure the keys that remain.' },
      { ask: 'How do you choose between buying an identity service and building sign-in?', answer: 'Buy for anything with people: recovery, multi-factor, breach handling and standards support are a permanent job. Keep authorisation rules about your own records in your application.' },
    ],
    links: [RFC.oauth, RFC.oidc],
  },

  basic: {
    basics: {
      plain: 'HTTP Basic is the simplest way to send a name and password. The browser or program joins them with a colon, turns the result into Base64 and puts it in a header. Base64 is only a way of writing bytes as letters. It hides nothing, so the connection must be encrypted.',
      like: {
        picture: 'A club where you say your name and password at the door every single time you walk in, written on a card in mirror writing.',
        maps: [['Saying it every time', 'The header goes with every request'], ['Mirror writing', 'Base64, which anyone can turn back'], ['A private corridor to the door', 'TLS, which hides the whole exchange']],
        stops: 'A doorman may remember your face. A server using Basic remembers nothing and checks the password again on each request.',
      },
      example: {
        title: 'One request from a script',
        steps: [
          { title: 'Join name and password', text: 'The script has a user name asha and the password s3cret, joined with one colon.', shows: [['joined', 'asha:s3cret']] },
          { title: 'Encode', text: 'The text is turned into Base64. It looks scrambled but carries no secret of its own.', shows: [['Base64', 'YXNoYTpzM2NyZXQ=']] },
          { title: 'Send', text: 'The result goes in the Authorization header after the word Basic.', shows: [['header', 'Authorization: Basic YXNoYTpzM2NyZXQ=']] },
          { title: 'Check', text: 'The server decodes it, looks up asha and compares a hash of s3cret with the stored hash. It answers 200, or 401 with a challenge.', shows: [['wrong password', '401, WWW-Authenticate: Basic realm="shop"']] },
        ],
      },
      myths: [
        { myth: 'The password is encrypted in the header.', truth: 'It is only encoded. Anyone who sees the header can read it.' },
        { myth: 'Closing the tab logs you out.', truth: 'Basic has no logout. Browsers may keep sending the password until they are closed.' },
      ],
      remember: 'Basic sends the password itself with every request, so use it only over TLS and only where that is acceptable.',
    },
    inside: [
      { title: 'Challenge', text: 'A request with no credentials gets 401 and a WWW-Authenticate header that names the scheme and a realm, the name of the protected area.', shows: [['header', 'WWW-Authenticate: Basic realm="shop"']] },
      { title: 'Repeat with credentials', text: 'The client sends the same request again with the Authorization header. Most tools skip the first step and send it at once.' },
      { title: 'Verify against a slow hash', text: 'The server should store only a salted, deliberately slow password hash, and compare in constant time. That slowness is paid on every request.' },
    ],
    failures: [
      { sign: 'Passwords show up in logs', cause: 'A proxy or debug log records request headers.', fix: 'Mask the Authorization header in every log and tool.' },
      { sign: 'Accounts are guessed one by one', cause: 'No limit on failed attempts.', fix: 'Rate limit by account and address, and alert on bursts of 401.' },
    ],
    tradeoffs: [
      { choice: 'Basic over TLS', gain: 'Works with every client with no setup.', cost: 'The long-lived password travels on each request.' },
      { choice: 'A dedicated account per caller', gain: 'One can be disabled alone.', cost: 'More passwords to store and rotate.' },
    ],
    notFor: ['Customer logins or mobile apps, where the app would have to keep the password.'],
    security: ['Require HTTPS and refuse plain HTTP rather than redirecting with credentials.', 'Use long random passwords for programs, kept in a secret store.'],
    cost: ['A slow password hash on every request costs server time, which matters for busy APIs.'],
    traps: [
      { trap: 'Basic is safe behind a firewall', truth: 'Anyone inside the network who can see traffic can read it without TLS.' },
      { trap: 'The realm protects something', truth: 'It is only a label that tells the client which area asked.' },
    ],
    senior: [
      { ask: 'An old system only supports Basic. How do you contain it?', answer: 'Put it behind a gateway that terminates a stronger method from callers and adds Basic on a private leg, keep the password in a secret store, give it one narrow account and plan its replacement.' },
      { ask: 'How do you rotate the password without an outage?', answer: 'Allow two valid passwords for a time, or two accounts, move callers to the new one, watch the old one’s last use, then disable it.' },
    ],
  },

  apikey: {
    basics: {
      plain: 'An API key is a long random text that a service gives to a program. The program sends it with each request so the service knows which app is calling, can count its calls and can block it. It does not say which person is using the app.',
      like: {
        picture: 'A library card for a school. The library knows which school borrowed the book and how many it has out, not which pupil took it.',
        maps: [['The card number', 'The key'], ['The school', 'The calling application'], ['Cancelling the card', 'Revoking the key']],
        stops: 'A card must be carried. A key is text, so it can be copied into code, logs and messages without anyone noticing.',
      },
      example: {
        title: 'A shop’s price API',
        steps: [
          { title: 'Create a key', text: 'The service makes a random value, shows it once and stores only a hash of it with the app’s name.', shows: [['app', 'partner-web'], ['key', 'sk_live_9Qd… (shown once)']] },
          { title: 'Send it in a header', text: 'The app puts the key in a header, never in the address, because addresses end up in logs.', shows: [['header', 'X-API-Key: sk_live_9Qd…']] },
          { title: 'Count', text: 'The gateway finds the app from the hash and counts the call against its limit.', bar: { total: 100, unit: 'calls this minute', parts: [{ label: 'used', value: 73 }, { label: 'this call', value: 1 }] } },
          { title: 'Refuse', text: 'Over the limit the answer is 429 with the time to wait. A revoked key gets 401.', shows: [['over limit', '429 Too Many Requests, Retry-After: 30']] },
        ],
      },
      myths: [
        { myth: 'A key in a mobile app is secret.', truth: 'Anything shipped to users can be extracted from the app.' },
        { myth: 'A valid key means the user is allowed to see the data.', truth: 'The key names the app. User permissions need a user sign-in.' },
      ],
      remember: 'A key tells you which app is calling and lets you limit or block it, and nothing more.',
    },
    inside: [
      { title: 'Issue', text: 'Keys are generated from a secure random source. Good services add a recognisable prefix, so leaked keys can be found by scanners.', shows: [['stored', 'hash, owner, scopes, created']] },
      { title: 'Look up', text: 'On each call the gateway hashes the presented key and finds its record. A fast hash is fine because the key is long and random.' },
      { title: 'Apply limits', text: 'The record decides rate, quota and which operations are allowed. Over the limit gives 429, an unknown or revoked key 401.' },
    ],
    failures: [
      { sign: 'A key appears in a public repository', cause: 'It was written into code or a config file.', fix: 'Revoke it at once, issue a new one and move keys into a secret store with scanning on commit.' },
      { sign: 'Rotating breaks the customer’s integration', cause: 'Only one key can exist per app.', fix: 'Allow two active keys so the change needs no downtime.' },
    ],
    tradeoffs: [
      { choice: 'API keys', gain: 'Easy for any developer to start with.', cost: 'Long-lived, copyable and tied to no person.' },
      { choice: 'Per-key limits', gain: 'One caller cannot starve the others.', cost: 'Counters that every gateway instance must share.' },
    ],
    notFor: ['Deciding what a particular user may see.'],
    security: ['Send keys only over TLS and only in headers.', 'Scope each key, show last use and expire unused ones.'],
    cost: ['Unlimited keys let one mistake run up model or database charges, so set quotas from day one.'],
    traps: [
      { trap: 'Restricting by referrer or IP makes a key safe', truth: 'It helps, and both can be faked or shared. It is one layer.' },
      { trap: 'Keys should be stored encrypted so support can read them', truth: 'Store a hash. A key that can be read back can be stolen from your database.' },
    ],
    senior: [
      { ask: 'A key has leaked. Walk through the response.', answer: 'Revoke or replace it, check logs for use from unexpected places since the leak, work out what it could read or spend, tell affected parties, then close the path that leaked it and add scanning.' },
      { ask: 'When would you move partners from keys to OAuth client credentials?', answer: 'When calls change data or reach personal data. Short-lived tokens, scopes and a client secret or certificate that is never sent to the API reduce what a leak is worth.' },
    ],
  },

  session: {
    basics: {
      plain: 'After you sign in, the server writes down that you did, and gives your browser a random ID in a cookie. A cookie is a small value the browser stores and sends back by itself. The server looks the ID up and knows it is you, without asking for the password again.',
      like: {
        picture: 'A cloakroom gives you a numbered ticket. The ticket says nothing about your coat. The attendant looks up the number.',
        maps: [['The numbered ticket', 'The session ID in the cookie'], ['The attendant’s shelf', 'The server’s session store'], ['Handing the ticket back', 'Signing out, which deletes the session']],
        stops: 'You hand over a ticket on purpose. A browser sends the cookie automatically, even when another site caused the request.',
      },
      example: {
        title: 'Signing in to a shop',
        steps: [
          { title: 'Send the password once', text: 'The form posts the name and password over HTTPS.', shows: [['request', 'POST /login']] },
          { title: 'The server creates a session', text: 'It checks the password, makes a new random ID and stores who it belongs to.', shows: [['store', 'sid_7f3c → asha, expires 18:00']] },
          { title: 'The cookie is set', text: 'The browser receives the ID with rules about how it may be used.', pieces: ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/'] },
          { title: 'Every later request', text: 'The browser adds the cookie by itself. The server looks it up.', shows: [['request', 'Cookie: __Host-sid=7f3c…']] },
          { title: 'Sign out', text: 'The server deletes the record, so the old ID no longer works anywhere.' },
        ],
      },
      myths: [
        { myth: 'HttpOnly stops cross-site scripting.', truth: 'It stops scripts reading the cookie. An injected script can still send requests as you.' },
        { myth: 'Deleting the cookie in the browser ends the session.', truth: 'A copied ID stays valid until the server removes it.' },
      ],
      remember: 'The cookie is only a ticket number. The server holds the truth and can tear it up at any time.',
    },
    inside: [
      { title: 'Rotate at sign-in', text: 'A new ID is issued when the user signs in or gains rights, so an ID planted before is worthless.', shows: [['attack stopped', 'session fixation']] },
      { title: 'Set cookie attributes', text: 'Secure keeps it off plain HTTP, HttpOnly hides it from scripts, SameSite limits sending from other sites, and the __Host- prefix ties it to one host.' },
      { title: 'Check origin of changes', text: 'Requests that change data need a second proof, such as an anti-CSRF token that another site cannot read.' },
      { title: 'Expire', text: 'Both an idle limit and a total limit end sessions on the server, whatever the cookie says.' },
    ],
    numbers: [{ label: 'Entropy of a session ID', value: 'at least 64 bits', basis: 'documented', link: RFC.sessions }],
    failures: [
      { sign: 'Users are signed out at random after scaling out', cause: 'Each instance keeps sessions in its own memory.', fix: 'Use a shared session store, or a signed cookie with care.' },
      { sign: 'A forged form changes a user’s data', cause: 'The cookie was accepted without any check of where the request came from.', fix: 'Set SameSite and verify an anti-CSRF token on every change.' },
    ],
    tradeoffs: [
      { choice: 'A server-side session store', gain: 'Instant revocation and small cookies.', cost: 'A lookup on every request and a store to keep available.' },
      { choice: 'Long sessions', gain: 'People sign in rarely.', cost: 'A stolen cookie is useful for longer.' },
    ],
    notFor: ['Calls between services or third-party apps, which do not have a browser cookie jar.'],
    security: ['Never put the session ID in an address.', 'Ask for sign-in again before high-risk actions.'],
    cost: ['The session store grows with active users and must be replicated to survive a failure.'],
    traps: [
      { trap: 'SameSite makes CSRF tokens pointless', truth: 'It is a strong layer, but same-site subdomains and some flows still reach you. Keep both for sensitive actions.' },
      { trap: 'A session is the same as a JWT in a cookie', truth: 'A session ID can be revoked by deleting it. A signed token stays valid until it expires.' },
    ],
    senior: [
      { ask: 'How do you sign a user out everywhere?', answer: 'Keep sessions indexed by user and delete them all, or store a per-user version that every session must match. Then check that other tokens, such as refresh tokens, are revoked too.' },
      { ask: 'Where would you keep tokens for a single-page app?', answer: 'Prefer a small backend for the front end that holds the tokens and gives the browser an HttpOnly session cookie, so injected script cannot take a token away.' },
    ],
  },

  jwt: {
    basics: {
      plain: 'A JWT is a small package of facts, such as who the user is and when it expires, signed by whoever issued it. The signature lets an API check that nobody changed the facts, without asking the issuer. The content is readable by anyone who holds the token: it is signed, not hidden.',
      like: {
        picture: 'A concert wristband printed with your entry level and date, with a hologram only the organiser can make. Each door reads it without phoning the box office.',
        maps: [['The printed level and date', 'The claims inside the token'], ['The hologram', 'The signature'], ['The door reading it alone', 'An API verifying with the issuer’s public key']],
        stops: 'A wristband is on one wrist. A token is text, and whoever copies it can use it until it expires.',
      },
      example: {
        title: 'An API checks a token',
        steps: [
          { title: 'Three parts', text: 'The token is three Base64url pieces joined by dots: header, claims and signature.', pieces: ['header', 'claims', 'signature'] },
          { title: 'Read the claims', text: 'Anyone can decode the middle part.', shows: [['iss', 'https://id.shop.example'], ['sub', 'user-42'], ['aud', 'orders-api'], ['exp', '10:15 today']] },
          { title: 'Check the signature', text: 'The API takes the issuer’s public key that matches the key ID in the header and verifies, using only the algorithm it expects.', shows: [['alg allowed', 'RS256 only'], ['kid', '2026-12']] },
          { title: 'Check the claims', text: 'Issuer as expected, audience is this API, not expired. Only then look at scopes or roles.', shows: [['aud is billing-api', 'refuse: 401']] },
        ],
      },
      myths: [
        { myth: 'A JWT is encrypted.', truth: 'A signed JWT is only encoded. Do not put secrets in it.' },
        { myth: 'A valid signature means the token is for me.', truth: 'It may be issued for another API. Check the audience.' },
      ],
      remember: 'Verify the signature with a fixed algorithm, then issuer, audience and expiry, every time.',
      first: ['auth/oauth'],
    },
    inside: [
      { title: 'Pick the key', text: 'The header names a key ID. The API gets the issuer’s published keys and caches them, refetching when an unknown ID appears, with a limit.', shows: [['keys', 'JSON Web Key Set']] },
      { title: 'Verify', text: 'The API decides which algorithms it accepts. It never takes that choice from the token, which is how the none and key-confusion attacks work.' },
      { title: 'Validate claims', text: 'iss, aud, exp and, if present, nbf are checked with only a small allowance for clock difference.' },
      { title: 'Authorise', text: 'Scopes or roles say what kind of action is allowed. Whether this user may touch this record is still your code’s job.' },
    ],
    failures: [
      { sign: 'Every request fails after a key rotation', cause: 'The API cached one key for ever.', fix: 'Look keys up by ID, refresh on unknown IDs and publish new keys before signing with them.' },
      { sign: 'A removed employee still calls the API', cause: 'The token has not expired yet.', fix: 'Shorten lifetimes, and check a revocation list for high-risk actions.' },
    ],
    tradeoffs: [
      { choice: 'Verify locally', gain: 'No call to the issuer on each request.', cost: 'Changes in rights arrive only with the next token.' },
      { choice: 'Put roles in the token', gain: 'APIs decide quickly.', cost: 'Large tokens and stale rights.' },
    ],
    notFor: ['Server-side web sessions that must end at once, where a plain session ID is simpler.'],
    security: ['Accept only expected algorithms and keys from your own list of issuers.', 'Never log whole tokens.'],
    cost: ['Large tokens add to every request’s headers and can exceed proxy limits.'],
    traps: [
      { trap: 'Decoding the token is verifying it', truth: 'Decoding reads it. Only verification shows who made it.' },
      { trap: 'Logging out deletes the token', truth: 'The client forgets it. A copy still works until exp.' },
    ],
    senior: [
      { ask: 'How do you design revocation without losing local verification?', answer: 'Short access tokens with revocable refresh tokens. For urgent cases keep a small deny list of token or user IDs that APIs poll, and use introspection only on sensitive operations.' },
      { ask: 'Service A passes a user’s token to service B. Is that right?', answer: 'Only if B is in its audience. Otherwise exchange it for a token meant for B with no more rights than needed, so a compromised B cannot call other APIs with it.' },
    ],
  },

  oauth: {
    basics: {
      plain: 'OAuth lets an app use an API for you without getting your password. You sign in at a trusted server, approve what the app may do, and the app receives an access token: a temporary pass limited to that. The list of allowed things is called the scopes.',
      like: {
        picture: 'A hotel guest asks reception to give a delivery driver a key card that opens only the parcel room, for one afternoon.',
        maps: [['Reception', 'The authorisation server'], ['The guest saying yes', 'Your consent'], ['The limited key card', 'The access token with scopes'], ['The parcel room door', 'The API']],
        stops: 'A driver receives the card by hand. An app receives a code through the browser, which others might intercept, so PKCE is needed to tie the code to the app.',
      },
      example: {
        title: 'A budgeting app reads your orders',
        steps: [
          { title: 'The app prepares a secret', text: 'It makes a random code verifier and sends only its hash, the code challenge, with the request.', shows: [['code_challenge', 'SHA-256 of the verifier'], ['scope', 'orders:read']] },
          { title: 'You approve', text: 'The browser goes to the shop’s authorisation server. You sign in there and accept the scope.' },
          { title: 'A code comes back', text: 'The server redirects to the app’s registered address with a short-lived, one-time code.', shows: [['redirect', 'https://budget.example/callback?code=…&state=…']] },
          { title: 'Code becomes token', text: 'The app sends the code with the original verifier. Someone who stole the code does not have it.', shows: [['access token', 'short-lived'], ['refresh token', 'to get the next one']] },
          { title: 'Call the API', text: 'The token goes in the header. Reading works, writing is refused.', shows: [['GET /orders', '200'], ['POST /orders', '403 insufficient_scope']] },
        ],
      },
      myths: [
        { myth: 'The access token says who the user is.', truth: 'It is meant for the API. The app should not read identity from it. OpenID Connect adds the ID token for that.' },
        { myth: 'PKCE is only for mobile apps.', truth: 'Current best practice asks for it with the authorisation code flow generally.' },
      ],
      remember: 'The app never sees your password: it gets a short, limited token after you say yes.',
      first: ['auth/session'],
    },
    inside: [
      { title: 'Authorisation request', text: 'The app redirects with client_id, redirect_uri, scope, state and the PKCE challenge. The server compares the redirect address exactly with what was registered.' },
      { title: 'Consent and code', text: 'After sign-in and consent the server returns a code that works once and only briefly, plus the state the app must compare.' },
      { title: 'Token request', text: 'The app posts the code and verifier over a direct call. A server app also proves itself with its client secret or key.' },
      { title: 'Use and refresh', text: 'The API checks the token and scope. When it expires, the refresh token gets a new one, and rotated refresh tokens reveal theft on reuse.' },
    ],
    numbers: [
      { label: 'Longest recommended life of an authorisation code', value: '10 minutes', basis: 'documented', link: RFC.oauth },
      { label: 'Length of a PKCE code verifier', value: '43 to 128 characters', basis: 'documented', link: RFC.pkce },
    ],
    failures: [
      { sign: 'redirect_uri_mismatch at sign-in', cause: 'The address differs from the registered one, even by a slash.', fix: 'Register each exact address per environment.' },
      { sign: 'invalid_grant on refresh', cause: 'The refresh token was revoked, expired or already used.', fix: 'Send the user through sign-in again and check for two instances sharing one token.' },
    ],
    tradeoffs: [
      { choice: 'Narrow scopes', gain: 'A stolen token does little.', cost: 'More scopes to design and more consent screens.' },
      { choice: 'Short access tokens with refresh', gain: 'Theft has a short window.', cost: 'Refresh logic and storage in every client.' },
    ],
    notFor: ['Proving who a user is to your app by itself. Use OpenID Connect.'],
    security: ['Use the authorisation code flow with PKCE and compare state.', 'Do not use the implicit or password grants.', 'Keep tokens out of addresses and logs.'],
    cost: ['Consent screens and scope reviews take product work, and some providers charge per token issued for machine clients.'],
    traps: [
      { trap: 'state and PKCE are the same protection', truth: 'state ties the reply to the request against forgery. PKCE ties the code to the client that asked for it.' },
      { trap: 'A scope grants access to particular records', truth: 'It limits the kind of action. Which records stays with the API’s own checks.' },
    ],
    senior: [
      { ask: 'Which grant do you use for a nightly job with no user?', answer: 'Client credentials, preferably with a signed assertion, mutual TLS or workload identity instead of a shared secret, and scopes limited to what the job does.' },
      { ask: 'How do you detect a stolen refresh token?', answer: 'Rotate on every use. If an old one is presented again, revoke the whole chain and ask the user to sign in, and log both addresses.' },
    ],
  },

  oidc: {
    basics: {
      plain: 'OpenID Connect is how “Sign in with …” works. You sign in with a provider you already use, and the provider gives the app a signed note saying who you are. That note is the ID token. The app then starts its own session for you.',
      like: {
        picture: 'A sealed letter of introduction from your employer, addressed to one particular company, with today’s date and a reference number that company chose.',
        maps: [['The seal', 'The provider’s signature'], ['The addressee', 'The aud claim, your app’s client ID'], ['The reference number', 'The nonce your app sent']],
        stops: 'A letter is read once by a person. An app must check every field by code, and a missed check accepts a letter written for someone else.',
      },
      example: {
        title: 'Signing in to a reading app',
        steps: [
          { title: 'Ask for openid', text: 'The app redirects to the provider with the openid scope, a state and a nonce.', shows: [['scope', 'openid email'], ['nonce', 'n-4471']] },
          { title: 'Sign in at the provider', text: 'The password or passkey is given only to the provider.' },
          { title: 'Get the ID token', text: 'The app exchanges the returned code for tokens.', shows: [['iss', 'https://accounts.example'], ['sub', '248289761001'], ['aud', 'reading-app'], ['nonce', 'n-4471']] },
          { title: 'Check and remember', text: 'The app verifies signature, issuer, audience, expiry and nonce, then finds the account by issuer and sub and sets its own session cookie.', shows: [['account key', 'iss + sub']] },
        ],
      },
      myths: [
        { myth: 'The email address identifies the account.', truth: 'Addresses change and can be reassigned. The stable key is the issuer together with sub.' },
        { myth: 'The ID token is for calling APIs.', truth: 'It tells the app who signed in. APIs receive the access token.' },
      ],
      remember: 'Trust an ID token only after checking who issued it, who it is for and which sign-in it answers.',
      first: ['auth/oauth', 'auth/jwt'],
    },
    inside: [
      { title: 'Discover', text: 'The app reads the provider’s configuration document, which lists the endpoints and where the signing keys are.', shows: [['path', '/.well-known/openid-configuration']] },
      { title: 'Authenticate', text: 'This is the OAuth code flow with the openid scope. How the provider proves the user, such as with a second factor, is its own business.' },
      { title: 'Validate the ID token', text: 'Signature, iss exactly, aud containing the client ID, exp, and the nonce that this browser session sent.' },
      { title: 'Link the account', text: 'The pair of issuer and subject is matched to a local account, and the app’s own session starts.' },
    ],
    numbers: [{ label: 'Longest sub claim', value: '255 ASCII characters', basis: 'documented', link: RFC.oidc }],
    failures: [
      { sign: 'A user gets a new empty account', cause: 'Accounts are keyed on email, which changed, or a second provider was used.', fix: 'Key on issuer and sub, and link providers only after proving both.' },
      { sign: 'Sign-in fails for some users only', cause: 'A claim the app requires, such as email, is not sent for them.', fix: 'Treat optional claims as optional and request the right scopes.' },
    ],
    tradeoffs: [
      { choice: 'An outside provider', gain: 'No passwords to store.', cost: 'Sign-in fails when the provider does.' },
      { choice: 'Own session after sign-in', gain: 'You control lifetime and sign-out.', cost: 'Signing out at the provider does not end your session by itself.' },
    ],
    notFor: ['Calls between services with no person, which use client credentials or workload identity.'],
    security: ['Never accept an ID token without verifying it on the server.', 'Do not link accounts just because the email matches, unless the provider says it is verified and you trust that.'],
    cost: ['Consumer providers are usually free to use, while company identity services charge per user.'],
    traps: [
      { trap: 'OpenID Connect replaces OAuth', truth: 'It is a layer on OAuth that adds identity.' },
      { trap: 'nonce and state are interchangeable', truth: 'state protects the redirect. nonce binds the ID token to one sign-in and stops replay.' },
    ],
    senior: [
      { ask: 'How do you support many customers, each with their own identity provider?', answer: 'Map each tenant to its issuer and client settings, choose by the user’s domain or invitation, validate against that tenant’s issuer only, and never let a token from one issuer reach another tenant’s accounts.' },
      { ask: 'What happens at sign-out?', answer: 'End your own session first. Then use the provider’s logout where offered, and accept that other apps may keep their sessions unless back-channel logout is set up.' },
    ],
  },

  mtls: {
    basics: {
      plain: 'In normal TLS only the server shows a certificate, a signed proof of who it is. In mutual TLS the client shows one too, and proves it holds the matching private key. A token can also be tied to that certificate, so a stolen token is useless without the key.',
      like: {
        picture: 'Two companies meet and both show identity cards before talking, and each checks that the other’s card was issued by an authority it trusts.',
        maps: [['The identity card', 'A certificate'], ['The issuing authority', 'The certificate authority in the trust store'], ['Showing your face matches the card', 'Proving you hold the private key']],
        stops: 'A card shows one face. A private key is a file that can be copied if it is not protected by hardware or a key service.',
      },
      example: {
        title: 'A partner posts a payment file',
        steps: [
          { title: 'Handshake', text: 'The server asks for a client certificate during the TLS handshake.', shows: [['server', 'CertificateRequest']] },
          { title: 'Client proves itself', text: 'The partner sends its certificate and signs part of the handshake with its private key.', shows: [['subject', 'CN=partner-acme'], ['issuer', 'your partner CA'], ['valid to', '2027-03-01']] },
          { title: 'Token is bound', text: 'When the partner gets an access token, the server writes the certificate’s hash into it.', shows: [['cnf', 'x5t#S256: hash of the certificate']] },
          { title: 'API compares', text: 'The API checks that the certificate on this connection matches the hash in the token.', shows: [['stolen token, other certificate', '401']] },
        ],
      },
      myths: [
        { myth: 'A valid certificate means the caller may do anything.', truth: 'It proves identity. Permissions are still a separate check.' },
        { myth: 'mTLS is end to end.', truth: 'It protects one connection. A proxy that ends TLS must pass the identity on safely.' },
      ],
      remember: 'Both sides prove who they are with keys that never travel, and bound tokens die without those keys.',
    },
    inside: [
      { title: 'Build the chain', text: 'The server checks that the client certificate leads to an authority in its trust store and is inside its validity dates.' },
      { title: 'Prove possession', text: 'The client signs handshake data, which only the private key can do, so sending a copied certificate is not enough.' },
      { title: 'Map to an identity', text: 'The subject or alternative name is mapped to a known client, and revoked certificates are refused.' },
    ],
    failures: [
      { sign: 'All partner calls fail on one morning', cause: 'A certificate or the issuing authority expired.', fix: 'Track every expiry, alert weeks ahead and allow old and new in parallel.' },
      { sign: 'The app no longer sees who called', cause: 'A load balancer ends TLS and drops the client identity.', fix: 'Verify at that point and forward the identity in a header the outside cannot set.' },
    ],
    tradeoffs: [
      { choice: 'Mutual TLS', gain: 'No shared secret crosses the network.', cost: 'A certificate authority and renewal to run.' },
      { choice: 'Certificate-bound tokens', gain: 'A leaked token cannot be used elsewhere.', cost: 'Every API must see the client certificate and compare it.' },
    ],
    notFor: ['Sign-in for the general public in browsers, where certificate handling is too hard for users.'],
    security: ['Keep private keys in a key store or hardware, and never send them by mail.', 'Trust a private authority made for this purpose, not every public one.'],
    cost: ['The main cost is people: issuing, renewing and helping partners with certificates.'],
    traps: [
      { trap: 'Revocation is automatic', truth: 'The server must check it, and many setups do not. Short lifetimes help.' },
      { trap: 'The server certificate is enough for both sides', truth: 'It only proves the server to the client.' },
    ],
    senior: [
      { ask: 'How do you renew a partner’s certificate without downtime?', answer: 'Trust the issuing authority rather than one certificate, or register old and new side by side, have the partner switch, watch which one is used and remove the old one later.' },
      { ask: 'mTLS or signed requests for a partner API?', answer: 'mTLS secures the connection and is simple where you control where TLS ends. Signed requests survive proxies and prove what was sent, at the price of more client code and key handling.' },
    ],
  },

  passkey: {
    basics: {
      plain: 'A passkey replaces a password with a pair of keys. The private key stays on your device or in your password manager. The website keeps the public key. To sign in, the site sends a random challenge and your device signs it after you unlock it with a fingerprint, face or PIN.',
      like: {
        picture: 'A signet ring and a printed example of its seal. The shop keeps the example. You prove yourself by sealing a note with a number they just made up, and the ring never leaves your hand.',
        maps: [['The ring', 'The private key'], ['The example seal', 'The public key stored by the site'], ['The new number', 'The challenge']],
        stops: 'A forger could copy a seal by looking. The signature cannot be copied, and the browser will not use the key on a different site at all.',
      },
      example: {
        title: 'Signing in to shop.example',
        steps: [
          { title: 'Registration, once', text: 'The device makes a key pair for this site and sends only the public key.', shows: [['rpId', 'shop.example'], ['stored by site', 'public key, credential ID']] },
          { title: 'Challenge', text: 'At sign-in the site sends a fresh random value.', shows: [['challenge', 'at least 16 bytes']] },
          { title: 'Unlock and sign', text: 'You touch the sensor. The device signs the challenge together with the site’s address. Your fingerprint never leaves the device.', pieces: ['challenge', 'origin', 'signature'] },
          { title: 'Verify', text: 'The site checks the signature with the stored public key and that the origin is its own.', shows: [['on a look-alike site', 'no key is offered, nothing to steal']] },
        ],
      },
      myths: [
        { myth: 'The website gets my fingerprint.', truth: 'The biometric only unlocks the device. The site receives a signature.' },
        { myth: 'Losing the phone means losing the account.', truth: 'Many passkeys sync between devices, and a site should offer more than one passkey and a recovery path.' },
      ],
      remember: 'Nothing secret is stored on the site or typed by you, and the key only works on the real address.',
    },
    inside: [
      { title: 'Options from the server', text: 'The server sends the challenge, the relying party ID and whether user verification is required.' },
      { title: 'Browser enforces origin', text: 'The browser only offers credentials whose site ID matches the page’s own domain, which is why phishing pages get nothing.' },
      { title: 'Authenticator signs', text: 'After a user gesture it signs authenticator data and a hash of the client data.' },
      { title: 'Server checks', text: 'Challenge is the one issued and unused, origin and site ID are right, flags show the user was present, and the signature verifies.' },
    ],
    numbers: [{ label: 'Challenge length', value: 'at least 16 bytes', basis: 'documented', link: RFC.webauthn }],
    failures: [
      { sign: 'Passkeys stop working after a domain change', cause: 'They are bound to the old site ID.', fix: 'Choose the site ID carefully at the start and keep another sign-in path during a move.' },
      { sign: 'Users locked out after a new phone', cause: 'One passkey on one device and no recovery.', fix: 'Invite a second passkey and design recovery as strong as sign-in.' },
    ],
    tradeoffs: [
      { choice: 'Synced passkeys', gain: 'Easy recovery across devices.', cost: 'Trust moves to the sync provider’s account security.' },
      { choice: 'Hardware security keys', gain: 'The key cannot be copied off the device.', cost: 'Purchase, distribution and replacements.' },
    ],
    notFor: ['Programs signing in to APIs, where no person is there to unlock anything.'],
    security: ['Verify challenge, origin and signature on the server with a maintained library.', 'Guard the recovery path, because attackers go there once phishing fails.'],
    cost: ['Fewer password resets and text messages, offset by support for new devices and recovery.'],
    traps: [
      { trap: 'A passkey is a second factor only', truth: 'With user verification it covers possession and a biometric or PIN in one step.' },
      { trap: 'The public key database is as sensitive as passwords', truth: 'Public keys cannot be used to sign in. Protect it against changes, which matter more than reading.' },
    ],
    senior: [
      { ask: 'Why can a phishing proxy steal a one-time code but not a passkey?', answer: 'The code is just text that works wherever it is typed. The passkey signature includes the origin and the key is only offered to the matching site, so a relayed answer does not verify.' },
      { ask: 'How do you roll passkeys out to existing password users?', answer: 'Offer them after a successful sign-in, keep the password at first, measure sign-in success and recovery requests, then make passkeys the default and remove weak fallbacks for high-risk accounts.' },
    ],
  },
})

// ------------------------------------------------------------ connecting systems

DEPTH['integration/styles'] = {
  basics: {
    plain: 'Two systems can share information in a few basic ways. One can ask the other and wait. It can announce that something happened. It can copy data as it changes, or send a file on a schedule. The choice decides how old the data is and what happens when one side is down.',
    like: {
      picture: 'Ways to tell a colleague something: you phone and wait for an answer, you pin a note on a board, or you send the weekly report in the post.',
      maps: [['The phone call', 'A synchronous API call'], ['The note on the board', 'An event on a queue or topic'], ['The weekly report', 'A batch file']],
      stops: 'A colleague notices when a call drops and asks again sensibly. A program repeats exactly what it was told to, which can create a second order.',
    },
    example: {
      title: 'A shop sends one order to the ERP three ways',
      steps: [
        { title: 'By call', text: 'The shop posts the order and waits. If the ERP is up, the customer gets an order number at once. If not, the customer sees an error.', shows: [['answer', '201 Created, order 14082'], ['ERP down', '503, the order is not saved']] },
        { title: 'By event', text: 'The shop puts the order on a queue and answers “received”. The ERP takes it when it can.', pieces: ['order', 'queue', 'ERP worker'] },
        { title: 'By file', text: 'The shop writes all of today’s orders to a file at midnight.', shows: [['freshness', 'up to a day old'], ['file', 'orders_2026-12-03.csv']] },
        { title: 'The catch', text: 'A queue can deliver the same order twice, so the ERP side uses the order number to spot repeats.', shows: [['idempotent', 'the second delivery changes nothing']] },
      ],
    },
    myths: [
      { myth: 'Real time is always better.', truth: 'It ties two systems together, so one outage stops both. Many jobs are fine with data a few minutes old.' },
      { myth: 'A queue guarantees each message once.', truth: 'Most promise at least once. The receiver has to handle repeats.' },
    ],
    remember: 'Pick by two questions: how old may the data be, and what should happen when the other side is down.',
  },
  inside: [
    { title: 'Who waits', text: 'In a call the sender blocks until the answer comes. With events, copies and files the sender finishes its part and the rest happens later.' },
    { title: 'Where work waits during an outage', text: 'With calls it waits nowhere unless the caller keeps it. A queue, a change log or a file holds it until the receiver returns.' },
    { title: 'How repeats are made safe', text: 'A retry is normal in all styles. A business key or idempotency key lets the receiver recognise work it has already done.', shows: [['key', 'order number or idempotency key']] },
  ],
  numbers: [
    { label: 'Amazon API Gateway REST API, longest wait for the backend', value: '29 seconds, can be raised for Regional APIs', basis: 'documented', link: { label: 'API Gateway quotas', url: 'https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html' } },
    { label: 'Pub/Sub, how long unread messages are kept', value: '7 days by default, up to 31', basis: 'documented', link: { label: 'Pub/Sub subscription properties', url: 'https://docs.cloud.google.com/pubsub/docs/subscription-properties' } },
  ],
  failures: [
    { sign: 'Two orders where there should be one', cause: 'A call timed out after the work was done and was repeated.', fix: 'Send an idempotency key and check it before creating.' },
    { sign: 'The copy quietly falls behind', cause: 'A consumer or job stopped and no alert watches the delay.', fix: 'Alert on the age of the oldest unprocessed item.' },
  ],
  tradeoffs: [
    { choice: 'Call', gain: 'An immediate answer and simple to follow.', cost: 'Both sides must be up.' },
    { choice: 'Event', gain: 'Sides fail and scale separately.', cost: 'Delay, repeats and harder tracing.' },
  ],
  notFor: ['Connecting two systems that one product already integrates. Use what the vendor supplies.'],
  security: ['Give each connection its own identity with only the rights it needs.'],
  cost: ['Count messages, rows and bytes moved between clouds, since each style is priced differently.'],
  traps: [
    { trap: '202 Accepted means the work is done', truth: 'It means the request was taken. The result comes later.' },
    { trap: 'Change data capture tells you why something changed', truth: 'It shows rows. A business event says what happened.' },
  ],
  senior: [{ ask: 'A call chain of five services must create one order. What do you change?', answer: 'Every synchronous hop multiplies the chance of failure and adds latency. Keep the calls needed to answer the user, put the rest behind a queue, and give each step an idempotency key and a way to compensate.' }],
  links: [GUIDES.publishSubscribe, GUIDES.outbox, GUIDES.saga],
}

DEPTH['integration/choose'] = {
  basics: {
    plain: 'Choosing an integration style means answering a few plain questions about the job: does someone wait for the answer, may the data be old, what if the other side is down, and how much data is there. The answers point to a call, an event, a copy, a file or a platform in the middle.',
    like: {
      picture: 'Choosing how to send something: hand it over in person, post it, or use a removal lorry. Urgency and size decide.',
      maps: [['In person', 'A call: urgent and small'], ['By post', 'An event or queue: can arrive later'], ['A removal lorry', 'A batch or replication: a great deal at once']],
      stops: 'You can see a lorry is too big for one letter. A badly chosen integration often works in testing and fails only under load or during an outage.',
    },
    example: {
      title: 'Three jobs, three answers',
      steps: [
        { title: 'Check stock while a customer watches', text: 'Someone is waiting and the answer must be current, so make a call, with a timeout and a fallback.', shows: [['style', 'synchronous API']] },
        { title: 'Tell the warehouse about a new order', text: 'Nobody waits and it must not be lost, so publish an event to a queue.', shows: [['style', 'event']] },
        { title: 'Load five years of sales into a warehouse', text: 'Millions of rows and no hurry: copy them in bulk, then keep up with changes.', shows: [['style', 'batch, then change data capture']] },
      ],
    },
    myths: [
      { myth: 'One style should be the company standard for everything.', truth: 'Standardise how each style is run and secured, then pick per job.' },
      { myth: 'An integration platform removes the choice.', truth: 'It runs calls, events and files. You still choose which, flow by flow.' },
    ],
    remember: 'Ask who waits, how old the data may be, what happens during an outage and how much there is.',
    first: ['integration/styles'],
  },
  inside: [
    { title: 'Freshness', text: 'State it as a number, such as two seconds or one day. The business often accepts more delay than first claimed.' },
    { title: 'Failure', text: 'Decide whether work may be refused, must wait or may be redone. This removes options faster than any other question.' },
    { title: 'Volume and shape', text: 'Single records favour calls and events. Large sets favour copies and files, where one request per row would be far too slow.' },
    { title: 'Ownership', text: 'Who changes the interface and who is called at night decides whether a shared platform or a direct link is better.' },
  ],
  failures: [{ sign: 'A nightly job no longer finishes before morning', cause: 'Volume grew and the design loads everything each time.', fix: 'Load only changes, or move to change data capture.' }],
  tradeoffs: [{ choice: 'A platform in the middle', gain: 'One place for mapping and monitoring.', cost: 'Licence, a team and one more thing that can fail.' }],
  traps: [{ trap: 'Fresher data justifies synchronous calls', truth: 'An event usually arrives within seconds and does not tie the two systems’ uptime together.' }],
  senior: [{ ask: 'How do you record why a style was chosen?', answer: 'In a short decision record: the freshness, volume and failure figures, the options rejected with reasons, and the sign that would make you revisit it.' }],
  links: [GUIDES.publishSubscribe, GUIDES.loadLeveling],
}

// ------------------------------------------------------------ agents and an ERP

const MCP = { label: 'Model Context Protocol: specification', url: 'https://modelcontextprotocol.io/specification' }
const A2A = { label: 'Agent2Agent (A2A) protocol', url: 'https://a2a-protocol.org/latest/' }
const OWASP_LLM = { label: 'OWASP Top 10 for LLM applications', url: 'https://genai.owasp.org/llm-top-10/' }

interface Pattern {
  fails: [string, string, string][]
  trade: [string, string, string]
  trap: [string, string]
  ask: [string, string]
  links: Depth['links']
}

function patterns(notes: Record<string, Pattern>) {
  for (const [id, p] of Object.entries(notes)) {
    DEPTH[`integration/${id}`] = {
      failures: p.fails.map(([sign, cause, fix]) => ({ sign, cause, fix })),
      tradeoffs: [{ choice: p.trade[0], gain: p.trade[1], cost: p.trade[2] }],
      traps: [{ trap: p.trap[0], truth: p.trap[1] }],
      senior: [{ ask: p.ask[0], answer: p.ask[1] }],
      links: p.links,
    }
  }
}

patterns({
  'read-through-mcp': {
    fails: [
      ['A salesperson reads another region’s orders', 'The MCP server calls the ERP with one technical account.', 'Pass the user’s identity to the ERP, so its own authorisations decide.'],
      ['The model picks the wrong tool or invents an order number', 'Tool descriptions are vague and arguments are not checked.', 'Describe each tool narrowly, validate every argument and answer with a clear error the model can act on.'],
    ],
    trade: ['Narrow tools, one per question', 'Predictable calls and small results.', 'A new kind of question needs a new tool.'],
    trap: ['MCP itself secures the data', 'It is a protocol for offering tools. Who may see what is decided by your server and the ERP.'],
    ask: ['The ERP is slow at month end and the assistant times out. What do you change?', 'Set timeouts shorter than the model’s patience, cache answers that may be a minute old, limit calls per user, say clearly when data could not be read, and never let the model fill the gap.'],
    links: [MCP, OWASP_LLM],
  },
  'write-with-approval': {
    fails: [
      ['The approver clicks through everything', 'The screen shows the proposal without its evidence.', 'Show source document, matched records and what differs, and sample approved items.'],
      ['The posting differs from what was approved', 'The agent regenerated the payload after approval.', 'Freeze the approved payload and post exactly that, with its hash in the log.'],
    ],
    trade: ['A person approves every posting', 'Clear accountability.', 'Throughput is limited by people.'],
    trap: ['A prompt rule can enforce the approval limit', 'Limits belong in the workflow and the integration layer, which the model cannot change.'],
    ask: ['How would you let small postings go through automatically later?', 'Define the rule in code, such as amount, supplier and exact match, prove it on past approvals with no corrections, keep sampling, and keep a switch that turns it off.'],
    links: [GUIDES.saga, OWASP_LLM],
  },
  'event-triggered': {
    fails: [
      ['A mass update starts thousands of agent runs', 'Every change event reaches the agent.', 'Filter by type and condition before the agent, and cap runs and tokens per day.'],
      ['One broken event blocks the rest', 'It fails every time and is redelivered first.', 'Limit attempts and move it to a dead-letter topic with the reason.'],
    ],
    trade: ['Small events with only a key', 'Little data on the bus and the agent reads current values.', 'An extra call to the ERP per event.'],
    trap: ['Events arrive in order and once', 'Plan for repeats and reordering. Read the current record and make the result safe to repeat.'],
    ask: ['Workers were down for four hours. What happens on restart?', 'The topic holds the events, workers drain at a limited rate, stale ones are checked against the current record and dropped if no longer true, and the ERP is not flooded.'],
    links: [GUIDES.publishSubscribe, GUIDES.loadLeveling],
  },
  'analytics-copy': {
    fails: [
      ['Totals are confidently wrong', 'The agent joined or filtered on a misunderstood column.', 'Offer documented views, show the SQL with each answer and test against known figures.'],
      ['A query runs for minutes and costs much', 'No limit on scanned data or rows.', 'Set timeouts, row and byte limits on the agent’s connection.'],
    ],
    trade: ['A copy in a warehouse', 'The ERP is safe from heavy queries.', 'Data is minutes old and permissions must be rebuilt.'],
    trap: ['A read-only user makes the agent safe', 'It cannot change data, but it can still reveal everything it can read.'],
    ask: ['How do you restrict rows by the person asking?', 'Run queries as that user or set row-level security from their identity in the warehouse. Filtering in the prompt is not a control.'],
    links: [GUIDES.materializedView, OWASP_LLM],
  },
  'rag-over-documents': {
    fails: [
      ['A user gets text from a document they may not open', 'Access groups are missing or stale in the index.', 'Copy permissions with each passage, filter inside the search and refresh on change.'],
      ['A superseded contract is quoted', 'Old versions stay in the index.', 'Delete on removal, store version and validity, and prefer the current one.'],
    ],
    trade: ['Filtering before ranking', 'Nothing forbidden can reach the model.', 'Group data must be kept in step with the source.'],
    trap: ['Telling the model not to reveal restricted text is enough', 'Anything in the context can come out. Restricted text must never be retrieved.'],
    ask: ['A user says the answer is wrong. How do you find the cause?', 'Look at the trace: was the right passage in the index, was it retrieved after filtering, was it in the prompt, and did the answer follow it. Each step points to a different fix.'],
    links: [{ label: 'Lewis et al.: Retrieval-Augmented Generation', url: 'https://arxiv.org/abs/2005.11401' }, OWASP_LLM],
  },
  'agent-to-agent': {
    fails: [
      ['The other agent’s reply contains instructions your agent follows', 'Its text goes into your prompt as trusted input.', 'Treat replies as data, parse fields against a schema and reject anything else.'],
      ['A long task is lost', 'The caller waited on one open connection.', 'Use the task’s ID to check its state later, and set a deadline.'],
    ],
    trade: ['An open protocol between agents', 'Partners connect without custom integrations.', 'Trust, data limits and contracts are still yours to agree.'],
    trap: ['An Agent Card proves the agent can be trusted', 'It only describes it. Verify identity and agree terms separately.'],
    ask: ['When is a plain API better than A2A here?', 'When the request and reply are fixed, such as dates for order lines. A2A earns its place for tasks that take time, need several turns or differ between partners.'],
    links: [A2A, OWASP_LLM],
  },
})

// ------------------------------------------------------------ connection cases

/** The question a senior engineer is asked about each case. The case itself gives the rest. */
function cases(notes: Record<string, [ask: string, answer: string]>) {
  for (const [id, [ask, answer]] of Object.entries(notes)) DEPTH[`connect/${id}`] = { senior: [{ ask, answer }] }
}

cases({
  'build-adk-s3': ['How do you stop another Google Cloud workload from assuming this AWS role?', 'Condition the trust on the unique ID of this one service account and on the audience, give that account to no other workload, and alert on role assumptions from any other subject.'],
  'build-run-openai': ['Which failure would you expect a month later, and how would you see it?', 'A redeploy that changes the service account, so the subject no longer matches. An alert on failed token exchanges and a deployment check of the runtime identity find it before users do.'],
  'build-joule-s3': ['The MCP server is now a way into S3. How do you keep it small?', 'Offer one read operation on one prefix, validate the certificate ID against a pattern, accept only tokens for its own audience, and log caller, file and result.'],
  'build-private-sap': ['How would you test each layer before the agent runs?', 'From a test revision in the same subnet: resolve the name, open the port, call the metadata address unsigned and expect 401, then signed and expect 200, and finally try a write and expect 403.'],
  'build-pubsub-lambda': ['What happens when the function fails for an hour?', 'Pub/Sub keeps redelivering with backoff until retention ends or the message goes to a dead-letter topic. The age of the oldest message raises the alert, and replays are safe because saving is keyed on the order number.'],
  'build-infor-secret': ['How do you rotate the Infor credential with no downtime?', 'Create a second set in the Infor OS API Gateway, store it as a new secret version, let the function reload it, confirm the old one is no longer used and revoke it.'],
  'fault-subject': ['How would you catch this before users do?', 'Make the runtime service account part of the deployment definition in code, fail the pipeline when it is missing, and run a smoke call after each deploy.'],
  'fault-dns': ['Why can this pass testing and fail in production?', 'Public access was still on during testing, so the public address worked. Test with public access off and check the resolved address from inside the caller’s network.'],
  'fault-role': ['How do you choose the role without granting too much?', 'Start from the data action named in the error, pick the narrowest built-in role that contains it, assign it on the resource rather than the subscription, and wait for it to apply before widening.'],
  'fault-cloud-connector': ['Who should own the list of exposed paths?', 'The SAP team, as code or a reviewed change, because each entry opens part of the system. Integration teams request paths with a reason and an owner.'],
  'fault-timeout': ['How do you make this fail faster and clearer?', 'Set a short connect timeout, well under the function limit, log the target address and the step reached, and alert on timeouts separately from errors.'],
  'fault-expired': ['How do you stop the next expiry from surprising you?', 'Keep an inventory of every secret and certificate with its owner and expiry, alert weeks before, allow two valid secrets during rotation and replace secrets with federation where possible.'],
  'fault-s3-endpoint': ['How do you weigh the interface endpoint against other options?', 'It costs per hour and per gigabyte, and keeps traffic on the private path from on site. A gateway endpoint stays for traffic from inside the VPC, and DNS decides which one each caller uses.'],
  'fault-old-key': ['How do you move to keyless sign-in safely?', 'Remove the key from one instance first, confirm in the provider’s logs that the federation rule is used, roll out, watch the key’s last use stay still for a period and only then delete it.'],
})
