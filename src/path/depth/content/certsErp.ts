import type { Depth } from '../types'
import { entry, link } from './sap'

/*
 * What the SAP and Infor LN certification labs add to their own definitions.
 * Exam weights are the ones on SAP's certification page. Every other figure is
 * a worked example and is marked as illustrative.
 */

const FI = link('SAP Learning: financial accounting certification', 'https://learning.sap.com/certifications/sap-certified-associate-sap-s-4hana-for-financial-accounting')

type Figure = [label: string, value: string, note?: string]

const worked = (...rows: Figure[]): Depth['numbers'] => rows.map(([label, value, note]) => ({ label, value, ...(note && { note }), basis: 'illustrative' }))

/** A lab with an exam weight from SAP's page, and one worked figure. */
const weighed = (topic: string, weight: string, ...rows: Figure[]): Depth['numbers'] => [
  { label: `Exam weight: ${topic}`, value: weight, basis: 'documented', link: FI },
  ...worked(...rows),
]

const lab = (numbers: Depth['numbers'], rest: Parameters<typeof entry>[0]): Partial<Depth> => ({ ...entry(rest), numbers })

export const DEPTH: Record<string, Partial<Depth>> = {
  'sap-cert/company-code': lab(weighed('Company Code', '10% or less', ['Periods in the example variant', '12 + 4', 'Twelve months and four special periods for closing.']), {
    failures: [
      ['The first posting in the new company code fails', 'Periods or number ranges were not set for it, although the copy looked complete.', 'Open the periods, create the number ranges for the year and post a test document.'],
      ['Copied data points to the old bank or tax setup', 'A copy brings settings that are wrong for another country.', 'Review currency, tax procedure, house banks and field status after copying.'],
    ],
    tradeoffs: [
      ['Copy an existing company code', 'Fast and consistent settings.', 'Unwanted settings come along and must be cleaned.'],
      ['One shared chart of accounts', 'Comparable group figures.', 'Local needs require an alternative or group mapping.'],
    ],
    notFor: ['Reporting a department or product line. Use cost or profit centres, which need no legal books.'],
    security: ['Creating a company code is configuration: keep it in development and move it by transport.'],
    cost: ['Every company code adds closing tasks each month, so create one only for a legal need.'],
    traps: [
      ['The currency is set on the chart of accounts.', 'The local currency belongs to the company code.'],
      ['Opening a period is done on the fiscal year variant.', 'The variant defines the periods. The posting period variant opens and closes them.'],
    ],
    senior: [
      ['A client wants one company code per branch. What do you say?', 'Ask whether each branch files its own statements. If not, use profit centres or segments and save the closing effort.'],
      ['How do you verify a new company code?', 'Post one document of each main type, run a small cycle including payment and check the statements balance.'],
    ],
  }),
  'sap-cert/doc-types': lab(weighed('Create a new Document Type', '11 to 20%', ['Example range for one year', '100 numbers', 'From 0900000000 to 0900000099 gives exactly one hundred documents.']), {
    failures: [
      ['Posting stops mid year with no free number', 'The range is too small for the volume.', 'Extend the range or add the next interval before it runs out, and watch the current number.'],
      ['The new type accepts customer lines it should not', 'Account types were copied unchanged.', 'Restrict the account types and test a forbidden posting.'],
    ],
    tradeoffs: [
      ['A separate type per source', 'Easy to filter and control.', 'More ranges to maintain each year.'],
      ['External numbering', 'Keeps the legacy number.', 'The sender must guarantee it is unique and in range.'],
    ],
    notFor: ['Deciding who may approve. Use workflow and authorisations.'],
    security: ['Authorisation can be limited by document type, so sensitive types such as payroll can be closed to most users.'],
    cost: ['Each extra type has a yearly upkeep step, so create them only for a real control or reporting need.'],
    traps: [
      ['The document type sets the debit or credit side.', 'The posting key does. The document type governs numbering and what may be posted.'],
      ['Number ranges are shared across company codes.', 'They are defined for each company code.'],
    ],
    senior: [
      ['Auditors find gaps in a number range. How do you answer?', 'Check buffering and failed updates that consume numbers, show the evidence and, where law demands, use unbuffered ranges.'],
      ['How do you prepare ranges for a new year?', 'Copy or create intervals for the new fiscal year in each company code before the first posting, and test one.'],
    ],
  }),
  'sap-cert/gl': lab(weighed('General Ledger', '10% or less', ['Worked posting', '1,000 debit, 1,000 credit', 'Expense against the payables reconciliation account through the supplier line.']), {
    failures: [
      ['A balance sheet account cannot be cleared', 'Open item management was not switched on.', 'Change the account when its balance allows, or analyse by line item and correct the design.'],
      ['Statements show an amount in the wrong line', 'The account sits in the wrong account group or statement version node.', 'Move it in the financial statement version and rerun the report.'],
    ],
    tradeoffs: [
      ['Few general accounts', 'Simple to post and reconcile.', 'Detail must come from cost objects and segments.'],
      ['A parallel ledger', 'Separate accounting principles stay clean.', 'More closing steps and storage of journal lines.'],
    ],
    notFor: ['Tracking balances per customer or supplier. Subledger accounts do that.'],
    security: ['Separate who maintains accounts from who posts to them.'],
    cost: ['A large chart of accounts raises mapping and reconciliation work at every close.'],
    traps: [
      ['An extension ledger is a full copy of the postings.', 'It holds only its adjustments and reads the underlying ledger for the rest.'],
      ['Cost elements are still separate master data.', 'In S/4HANA they are G/L accounts with a G/L account type.'],
    ],
    senior: [
      ['Payables in the subledger and ledger differ. Is that possible?', 'Through the reconciliation account they move together. Look for wrong account assignment history, migration loads or another account used by mistake.'],
      ['When do you add a ledger rather than an account?', 'When a whole accounting principle values things differently. A single special case can use separate accounts.'],
    ],
  }),
  'sap-cert/ap': lab(weighed('Accounts Payable', '21 to 30%', ['Cash discount worked', '2% of 1,000 = 20', 'Pay 980 within the discount days.']), {
    failures: [
      ['A supplier is paid although a down payment was made', 'The down payment was not cleared against the invoice.', 'Check special G/L balances before the payment run and clear them.'],
      ['Invoices are due at once', 'No payment terms in the supplier’s company code data.', 'Maintain the terms and correct open items.'],
    ],
    tradeoffs: [
      ['Post without a purchase order', 'Quick for rent and fees.', 'No check against an agreed price.'],
      ['Block at supplier level', 'Stops everything at once.', 'Also holds invoices that are fine.'],
    ],
    notFor: ['Goods bought on a purchase order. Those go through logistics invoice verification.'],
    security: ['Changes to supplier bank details need a second person and a change log check.'],
    cost: ['Missed cash discount is a real cost, so blocked invoices need daily attention.'],
    traps: [
      ['A down payment request is a posting that moves the balance.', 'It is a noted item and changes no balance.'],
      ['Bank details sit in the company code data.', 'They are in the general data of the business partner.'],
    ],
    senior: [
      ['A supplier disputes their balance. How do you reconcile?', 'Match their statement to open and cleared items, find unrecorded invoices or payments, and note down payments and blocked items.'],
      ['How do you prevent duplicate invoices here?', 'Switch on the duplicate check per supplier, require the supplier’s reference and review similar amounts.'],
    ],
  }),
  'sap-cert/payment-run': lab(weighed('House bank and payment run', '10% or less', ['Example run', '3 invoices, 2,400', 'Two items of one supplier can be paid with one payment.']), {
    failures: [
      ['The proposal is empty', 'Dates, company code, payment method or account limits do not match any item.', 'Read the log with additional detail switched on and correct the parameters.'],
      ['The bank rejects the file', 'The payment medium format or supplier bank data is wrong.', 'Test the format with the bank and validate account numbers at entry.'],
    ],
    tradeoffs: [
      ['Weekly run', 'Predictable cash and less work.', 'Some discounts are missed.'],
      ['Daily run', 'Discounts and urgent items are caught.', 'More approvals and bank files.'],
    ],
    notFor: ['Forecasting cash. It pays what is due under the given dates.'],
    security: ['Protect the payment file between SAP and the bank from being edited.'],
    cost: ['Bank fees are per payment, so grouping items saves money.'],
    traps: [
      ['The proposal run posts documents.', 'Only the actual payment run posts.'],
      ['Payment methods are set once globally.', 'They are set per country and then per company code.'],
    ],
    senior: [
      ['An urgent supplier was left out after approval. What do you do?', 'Do not edit the file. Start a separate run or manual payment with the same approvals and record why.'],
      ['How do you design bank determination?', 'Rank house banks by method and currency, set amounts available and test what happens when the first cannot pay.'],
    ],
  }),
  'sap-cert/ar': lab(weighed('Accounts Receivable', '10% or less', ['Short payment worked', '1,190 billed, 1,140 paid, 50 open', 'Above tolerance, so someone must decide how to treat the 50.']), {
    failures: [
      ['A dunning letter goes to a disputed item', 'No dunning block was set.', 'Block the item or mark the dispute before the run and review the proposal list.'],
      ['Value adjustment is booked twice', 'The key date valuation was not reversed in the next period.', 'Check the reversal posting of the adjustment run.'],
    ],
    tradeoffs: [
      ['Wide write-off tolerance', 'Less manual work.', 'Money given away without review.'],
      ['Individual value adjustment', 'Matches known risk.', 'Needs judgement and evidence for each case.'],
    ],
    notFor: ['Deciding credit limits before an order. Credit management does that.'],
    security: ['The person who receives money should not be the one who writes debts off.'],
    cost: ['Late payments cost interest and staff time; measure days sales outstanding.'],
    traps: [
      ['A value adjustment clears the invoice.', 'The customer item stays open; the risk is shown separately.'],
      ['Dunning posts interest and charges automatically in every case.', 'It depends on the dunning procedure settings.'],
    ],
    senior: [
      ['Days sales outstanding rises. Where do you look?', 'Disputes and unapplied cash first, then terms given, dunning effect and a few large customers.'],
      ['When is a write-off right?', 'When recovery is unlikely and documented, approved by someone independent, with tax treatment checked.'],
    ],
  }),
  'sap-cert/assets': lab(weighed('Asset Accounting', '10% or less', ['Straight line worked', '60,000 over 5 years = 12,000 a year', 'That is 1,000 for each period.']), {
    failures: [
      ['Depreciation posts for some areas only', 'An area is set not to post or its accounts are missing.', 'Check posting settings and account determination per area and ledger.'],
      ['A new asset shows no planned depreciation', 'No useful life or depreciation key, or no capitalisation date.', 'Complete the depreciation data and recalculate.'],
    ],
    tradeoffs: [
      ['Many asset classes', 'Precise defaults and reporting.', 'More account determination to keep.'],
      ['Acquire with the supplier invoice', 'One step, no clearing left over.', 'The asset must exist before the invoice.'],
    ],
    notFor: ['Planning maintenance of the machine. Equipment records do that.'],
    security: ['Restrict retirements and changes of values; they move profit.'],
    cost: ['Migrating old assets with correct values and history is the heavy part.'],
    traps: [
      ['The depreciation run is where planned values are first calculated.', 'Planned values are calculated when the asset data changes. The run posts them.'],
      ['Each depreciation area needs its own asset record.', 'One asset holds all areas.'],
    ],
    senior: [
      ['Tax and book lives differ. How is that handled?', 'Separate depreciation areas with their own life, mapped to ledgers or accounts, with only the right ones posting.'],
      ['An asset was capitalised in the wrong class. What do you do?', 'Transfer it to a new asset in the right class on the proper date; do not overwrite history.'],
    ],
  }),
  'sap-cert/activate': lab(worked(['Phases', '6', 'Discover, Prepare, Explore, Realize, Deploy and Run, as the lesson lists them.'], ['Backlog worked', '40 workshop items, 30 standard', 'Three in four need configuration only; ten need a decision.']), {
    failures: [
      ['The backlog keeps growing in Realize', 'Explore workshops accepted every old habit as a requirement.', 'Test each gap against the standard process and have an owner approve it.'],
      ['Go-live slips at cutover', 'The cutover was never rehearsed with real volumes.', 'Run mock cutovers, time each step and fix the slowest.'],
    ],
    tradeoffs: [
      ['Adopt the standard', 'Faster project and easier upgrades.', 'Users change how they work.'],
      ['Add extensions', 'Fits special needs.', 'Build, test and maintain forever.'],
    ],
    notFor: ['Replacing business decisions. The method orders the work; owners still decide.'],
    security: ['Plan roles and access early; added late they break testing.'],
    cost: ['Data migration, testing and change management are usually underestimated.'],
    traps: [
      ['Fit-to-standard is gathering requirements on a blank page.', 'It starts from the running standard process and records the differences.'],
      ['Testing happens only in Deploy.', 'Sprints and integration tests run during Realize.'],
    ],
    senior: [
      ['A sponsor wants to skip Explore. What is the risk?', 'Gaps appear during build or testing, when they cost most, and users have not agreed to the standard.'],
      ['How do you use quality gates honestly?', 'Define exit evidence in advance and allow a gate to fail.'],
    ],
    links: [link('SAP Support: SAP Cloud ALM', 'https://support.sap.com/en/alm/sap-cloud-alm.html')],
  }),
  'sap-cert/fiori': lab(worked(['Role design worked', '5 jobs, 5 business roles', 'One role per job, not one per person.'], ['Home page', '1 space, 2 pages', 'For example daily work and reporting.']), {
    failures: [
      ['A user sees the tile but no data', 'The restriction values of the business role are empty or too narrow.', 'Maintain the restrictions, such as company code, and test with that user.'],
      ['New apps do not appear after a change', 'The catalog was added but the role or page was not updated or assigned.', 'Check role assignment and the page content, then refresh the launchpad.'],
    ],
    tradeoffs: [
      ['Delivered role templates', 'Fast start.', 'Often wider than the job needs.'],
      ['Own spaces and pages', 'Clear home screen per job.', 'Upkeep when apps change.'],
    ],
    notFor: ['Building new screens. Extension tools and development do that.'],
    security: ['Catalogs give the right to start apps; restrictions limit the data. Check both.'],
    cost: ['Testing roles with real users takes longer than creating them.'],
    traps: [
      ['Spaces and pages grant authorisation.', 'They arrange tiles. Rights come from the catalogs and restrictions in the role.'],
      ['Every app needs the same back-end setup.', 'Requirements differ per app; the reference library lists them.'],
    ],
    senior: [
      ['How do you keep roles clean after go-live?', 'Changes through a request with an owner, periodic review and removal of unused catalogs.'],
      ['A transaction has no app. What now?', 'Look for a successor app, else offer the classic screen in the launchpad and record it.'],
    ],
    links: [link('SAP Learning: introducing SAP Fiori', 'https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/introducing-sap-fiori_c3915ced-ffd1-4127-a822-e217ff45fd72')],
  }),
  'sap-cert/migration': lab(worked(['Load worked', '2,000 partners, 60 errors', 'A 3% error rate on the first simulation; fix the causes and repeat.'], ['Order of objects', 'Master data, then open items', 'Open items refer to accounts and partners.']), {
    failures: [
      ['Balances do not match after loading', 'Some items failed or were loaded twice.', 'Reconcile counts and totals per object against the old system before the next one.'],
      ['Thousands of mapping errors', 'Old codes have no target value.', 'Agree value mappings with the business before the first load.'],
    ],
    tradeoffs: [
      ['Move only open items and balances', 'Smaller, faster, cleaner.', 'History stays in the old system.'],
      ['Clean data before loading', 'Fewer errors and better master data.', 'Business time up front.'],
    ],
    notFor: ['A technical conversion of an existing system, which keeps its data.'],
    security: ['Load files hold personal and bank data; control and delete them.'],
    cost: ['Each rehearsal costs days, but fewer rehearsals move the risk to go-live weekend.'],
    traps: [
      ['A successful simulation posts the data.', 'Simulation checks and posts nothing.'],
      ['Any object can be loaded in any order.', 'Objects depend on others that must exist first.'],
    ],
    senior: [
      ['How do you prove the migration to an auditor?', 'Signed reconciliation per object: source totals, rejected items with reasons, loaded totals and approvals.'],
      ['A load fails on cutover weekend. What is your plan?', 'Timed rehearsal results, a threshold for go or no go, an owner per object and a tested rollback.'],
    ],
    links: [link('SAP Learning: migration cockpit', 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/introducing-the-sap-s-4hana-migration-cockpit_ca4ff972-d855-448b-a69a-42b2501d6ea7')],
  }),
  'sap-cert/testing': lab(worked(['Coverage worked', '45 of 50 cases passed', '90% pass; the five failures decide readiness, not the percentage.'], ['Levels', '4 or more', 'Unit, string, integration and acceptance, with regression after changes.']), {
    failures: [
      ['All unit tests pass and the process still fails', 'Hand-overs between areas were never run together.', 'Test end to end with migrated data and interfaces.'],
      ['Users sign off without testing', 'Scripts are copied from developers and run by the project team.', 'Have process owners write scenarios and use their own roles.'],
    ],
    tradeoffs: [
      ['Automate regression', 'Cheap to repeat after each release.', 'Scripts need upkeep when screens change.'],
      ['Manual testing', 'Finds usability problems.', 'Slow and partial.'],
    ],
    notFor: ['Proving there are no defects. It lowers risk on what was tried.'],
    security: ['Test with real roles, and mask personal data copied from production.'],
    cost: ['Defects found after go-live cost far more than those found in unit test.'],
    traps: [
      ['User acceptance testing is the integration test done again.', 'It is the business confirming the process works for them.'],
      ['A fixed defect needs no retest.', 'Retest it and run the related regression cases.'],
    ],
    senior: [
      ['Go-live is next week with open defects. How do you decide?', 'Sort by business impact, check workarounds, name who accepts each and set the fix date.'],
      ['What goes into the regression set?', 'The money-moving processes, interfaces and custom objects, kept small enough to run every time.'],
    ],
    links: [link('SAP Support: test management', 'https://support.sap.com/en/alm/sap-cloud-alm/implementation/sap-cloud-alm-implementation-expert-portal/testmanagement.html')],
  }),
  'sap-cert/suite': lab(worked(['Capability choice', '3 needs, 3 capabilities', 'A flow, a published API and an event each have their own capability.'], ['Point to point worked', '6 systems, up to 15 links', 'A hub needs at most 6.']), {
    failures: [
      ['A capability is missing from the tenant', 'It was not activated or the plan does not include it.', 'Activate it and check the subscription and role collections.'],
      ['B2B mappings are rebuilt by hand for each partner', 'Advisor and partner management are not used.', 'Reuse guidelines and keep partner settings as data.'],
    ],
    tradeoffs: [
      ['Cloud integration service', 'No middleware to patch.', 'Tenant limits and a release cycle you do not control.'],
      ['Direct connections', 'Nothing in between.', 'Every change touches both ends.'],
    ],
    notFor: ['Storing business data as a system of record.'],
    security: ['Role collections in the subaccount decide who may design, deploy and see payloads.'],
    cost: ['Subscription and message volume; design to avoid needless polling.'],
    traps: [
      ['Integration Suite runs inside S/4HANA.', 'It is a service on BTP, reached from S/4HANA over the network.'],
      ['API Management and Cloud Integration do the same job.', 'One governs access to APIs. The other moves and transforms messages.'],
    ],
    senior: [
      ['When is an iPaaS not needed?', 'When two SAP products have a supported direct integration that meets the need.'],
      ['How do you set naming and ownership?', 'Packages by business area, names with source and target, and an owner per flow.'],
    ],
    links: [link('SAP Help: SAP Integration Suite', 'https://help.sap.com/docs/integration-suite')],
  }),
  'sap-cert/iflow': lab(worked(['Split worked', '500 orders, 500 calls', 'One failing item should not stop the other 499.'], ['Retry worked', '4 tries at 5 minute gaps', 'Covers an outage of about a quarter of an hour.']), {
    failures: [
      ['One bad record fails the whole file', 'The splitter has no per item error handling.', 'Handle errors per part and report the rejected ones.'],
      ['A router sends everything down the default route', 'The condition’s path or namespace is wrong.', 'Trace one message and test the expression against the real body.'],
    ],
    tradeoffs: [
      ['ProcessDirect sub-flows', 'Reusable pieces.', 'A path through several flows is harder to follow.'],
      ['One large flow', 'Easy to read at first.', 'Every change redeploys and retests all of it.'],
    ],
    notFor: ['Long running human approvals. Use a workflow tool.'],
    security: ['Require client certificate or OAuth on inbound endpoints.'],
    cost: ['Request Reply inside a loop multiplies calls; fetch in bulk where the API allows.'],
    traps: [
      ['An exception subprocess makes the message succeed.', 'It depends on how it ends; an error end event keeps the message failed.'],
      ['Headers and exchange properties are the same.', 'Headers can travel to the receiver. Properties stay inside the flow.'],
    ],
    senior: [
      ['How do you keep order of messages?', 'Avoid parallel processing where order matters, use exactly once in order queuing where supported, or let the receiver compare versions.'],
      ['What do you log?', 'Business keys as custom header properties for search, not full payloads.'],
    ],
  }),
  'sap-cert/mapping': lab(worked(['Field count worked', '40 fields, 5 rules', 'Most fields map one to one; the few rules carry the risk.'], ['Value map', '2 codes each way', 'For example PCS to EA and BOX to BX.']), {
    failures: [
      ['A mandatory target field is missing', 'The source node was optional and empty.', 'Set a default or reject early with a clear error.'],
      ['A script works in test and fails on large files', 'It reads the whole body as one string.', 'Stream the input or split before the script.'],
    ],
    tradeoffs: [
      ['Graphical mapping', 'Readable by non programmers.', 'Awkward for complex logic.'],
      ['Groovy script', 'Any logic.', 'Needs testing and a developer to maintain.'],
      ['XSLT', 'Strong for tree restructuring.', 'Few people read it well.'],
    ],
    notFor: ['Hiding business decisions that the source application should own.'],
    security: ['Never write message content with personal data to logs from a script.'],
    cost: ['Each custom script is code to carry through upgrades and handovers.'],
    traps: [
      ['Value mapping and message mapping are the same thing.', 'Value mapping is a lookup of codes used inside a mapping or script.'],
      ['A missing element and an empty element behave alike.', 'Mappings can treat them differently, so test both.'],
    ],
    senior: [
      ['How do you test a mapping?', 'Keep sample inputs with expected outputs, including empty, repeated and odd characters, and rerun after changes.'],
      ['Numbers and dates arrive wrong. Why?', 'Locale, decimal separator or time zone assumptions. Fix the format explicitly.'],
    ],
  }),
  'sap-cert/api': lab(worked(['Quota worked', '1,000 calls a day', 'At one call a minute that is used up after about 17 hours.'], ['Spike limit', '10 a second', 'Smooths a burst even when the daily quota is free.']), {
    failures: [
      ['Consumers get 401 after a change', 'The key or token check moved or the product no longer includes the proxy.', 'Check the policy order and the product assignment.'],
      ['The back end receives headers it should not', 'The proxy passes everything through.', 'Remove keys and internal headers before the target call.'],
    ],
    tradeoffs: [
      ['API key', 'Simple for consumers.', 'Identifies an app only, and leaks easily.'],
      ['OAuth token', 'Scoped and expiring.', 'More steps for the consumer.'],
      ['Caching at the proxy', 'Less back-end load.', 'Stale or wrongly shared answers.'],
    ],
    notFor: ['Heavy transformation or long processing. Use an integration flow.'],
    security: ['Verify credentials before any other policy and hide back-end errors from callers.'],
    cost: ['Traffic and support; set quotas before one consumer takes the capacity.'],
    traps: [
      ['Quota and Spike Arrest are the same policy.', 'Quota counts over a period for a consumer. Spike Arrest smooths the rate.'],
      ['The provider is the public URL.', 'The proxy is public. The provider describes the back end.'],
    ],
    senior: [
      ['How do you version an API?', 'Add without breaking; for breaking changes publish a new version beside the old with a retirement date.'],
      ['A partner hammers the API. What do you do?', 'Identify the app, apply its quota, talk to the owner, and only then block.'],
    ],
  }),
  'sap-cert/cpi-ops': lab(worked(['Certificate lead time', '30 days', 'An example warning period before expiry.'], ['Failure rate worked', '12 of 4,000', '0.3%, but all from one partner points to one cause.']), {
    failures: [
      ['A flow starts failing with no change', 'A certificate, password or partner endpoint changed.', 'Read the first failing log, compare times and check expiry dates.'],
      ['Queues fill up', 'The target is down or one message fails repeatedly.', 'Fix the target, move the bad message aside and set retry limits.'],
    ],
    tradeoffs: [
      ['Trace level logging', 'Shows content at each step.', 'Exposes data and cannot stay on.'],
      ['Automatic retry', 'Short outages heal themselves.', 'Permanent errors retry uselessly.'],
    ],
    notFor: ['Long term archiving of business messages.'],
    security: ['Limit who can read traces and data stores, and rotate security material.'],
    cost: ['Unmonitored flows fail silently and become business clean-up work.'],
    traps: [
      ['Undeploying a flow also removes its queued messages safely.', 'Check queues and stores first; stored data has its own life.'],
      ['Changing a credential means redeploying every flow.', 'Flows refer to security material by name.'],
    ],
    senior: [
      ['What alerts do you set?', 'Failed and retrying messages by business impact, queue depth, certificate expiry and no traffic when traffic is expected.'],
      ['How do you replay lost messages?', 'From a queue, store or the sender, after checking what the target already has.'],
    ],
    links: [link('SAP Help: exactly once and retries', 'https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/f96cf276c37d424f9a5b3e63778cf0ae.html')],
  }),
  'sap-cert/fi-case': lab(worked(['Order of tasks', 'Set-up, type, supplier, invoice, payment', 'Each step needs the one before it.'], ['Time plan worked', '5 tasks in 60 minutes', 'About 10 each and 10 to check.']), {
    failures: [
      ['A task fails late because of an early one', 'The period, number range or account was missed at the start.', 'Test a posting right after set-up, before building on it.'],
      ['The result exists but in the wrong company code', 'A default from an earlier exercise was used.', 'Check the company code on every screen and document.'],
    ],
    tradeoffs: [
      ['Copy existing objects', 'Fast and fewer missing fields.', 'You must check what came with the copy.'],
      ['Create from empty', 'You know every value.', 'Slow and easy to forget one.'],
    ],
    notFor: ['Learning the theory first time. Use it to rehearse what you learned in the other labs.'],
    security: ['Exam systems are personal and monitored; follow the rules of the exam provider.'],
    cost: ['A failed attempt costs an exam fee and weeks, so rehearse timed.'],
    traps: [
      ['Saving the configuration proves it works.', 'Only a test document proves it.'],
      ['The names do not matter.', 'Use exactly the keys and numbers the task asks for.'],
    ],
    senior: [
      ['A task cannot be completed. What do you do?', 'Read the message, do the parts that do not depend on it, and return with the time left.'],
      ['How would you check your own work?', 'Display the documents, check accounts, amounts and clearing, and run the line item report.'],
    ],
    links: [FI],
  }),
  'sap-cert/cpi-case': lab(worked(['Traffic worked', '40 resellers x 200 calls = 8,000 a day', 'Under one call every 10 seconds on average, with peaks far higher.'], ['Order loss target', '0 lost', 'Persist before acknowledging the web shop.']), {
    failures: [
      ['An order is acknowledged and then disappears', 'The flow answered before the order was stored anywhere.', 'Put it in a queue first and answer only after that succeeded.'],
      ['Support cannot find one order', 'Logs carry only message ids.', 'Add the order number as a searchable property.'],
    ],
    tradeoffs: [
      ['Answer synchronously with the sales order number', 'The shop knows at once.', 'Fails when the ERP is down.'],
      ['Accept and process later', 'No order lost in outages.', 'The shop must learn the result afterwards.'],
    ],
    notFor: ['Putting stock logic into the integration flow; the ERP owns stock.'],
    security: ['Each reseller gets its own credentials, limits and only their data.'],
    cost: ['Stock calls dominate volume; cache briefly if the business accepts the delay.'],
    traps: [
      ['One big flow is the safest design.', 'Separate intake, processing and the stock API so one failure stays local.'],
      ['Retries need no duplicate check.', 'The same order can arrive twice; check its reference.'],
    ],
    senior: [
      ['The ERP is down for four hours. What happens to orders?', 'They wait in the queue, retries back off, alerts fire, and after recovery they process with duplicate checks.'],
      ['How do you prove no order was lost?', 'Reconcile shop order numbers with sales order references daily and list the difference.'],
    ],
  }),
  'infor-cert/sessions': lab(worked(['Session code parts', 'tc, ibd, 0501, m000', 'Package, module, number and type in tcibd0501m000.'], ['Companies in the example', '2', 'Test in one, never in the live company.']), {
    failures: [
      ['A user works in the wrong company', 'The company was not checked after sign-in.', 'Set the default company and show it before entering data.'],
      ['A session is missing from the menu', 'The role does not include it.', 'Check the user’s roles and authorisations.'],
    ],
    tradeoffs: [
      ['Start sessions by code', 'Fast for experienced users.', 'Hard for newcomers.'],
      ['Role based menus', 'Guided and limited.', 'Upkeep as jobs change.'],
    ],
    notFor: ['Learning business flow; codes are only addresses.'],
    security: ['Access is granted per session and company, so review both.'],
    cost: ['Training time falls when menus follow real jobs.'],
    traps: [
      ['The same data exists in every company.', 'Companies can have their own data unless tables are shared.'],
      ['A session code changes with the language.', 'Codes stay the same; descriptions are translated.'],
    ],
    senior: [
      ['How do you find which session changes a field?', 'Start from the business object, follow its main session and check parameters that default the field.'],
      ['How do you separate test and live work?', 'Separate companies or environments, different colours or names, and no shared passwords.'],
    ],
    links: [link('Infor LN: authorizations', 'https://docs.infor.com/ln/10.7/en-us/lnolh/help/tt/onlinemanual/000052.html')],
  }),
  'infor-cert/items': lab(worked(['Order advice worked', 'Need 120, stock 30, safety 10: order 100', '120 + 10 - 30, before lot size rules.'], ['Lot size', '100 rounds up to 2 lots of 60 = 120', 'Order rules change the quantity.']), {
    failures: [
      ['Planning ignores an item', 'Its planning data is missing or its order system excludes it.', 'Check item ordering and planning data against a working item.'],
      ['New items behave oddly', 'The item group default was wrong.', 'Fix the default and correct the items already created.'],
    ],
    tradeoffs: [
      ['Defaults per item group', 'Speed and consistency.', 'One error repeats many times.'],
      ['Manual set-up per item', 'Exact values.', 'Slow and inconsistent.'],
    ],
    notFor: ['Describing how to make the item; that is the bill and routing.'],
    security: ['Changes to costing and planning fields should be limited.'],
    cost: ['Wrong lead times and order rules show up as stock and shortages.'],
    traps: [
      ['The item type can be changed freely later.', 'It drives which data and orders exist, so choose it before use.'],
      ['Generic items can be stocked like any other.', 'They are configured into specific items first.'],
    ],
    senior: [
      ['How do you clean an item master?', 'Find unused and duplicate items, block them, correct planning fields by group and set ownership.'],
      ['Manufactured or purchased for a part you sometimes buy?', 'Set the main type and source, and handle the exception with subcontracting or alternate supply rather than a second item.'],
    ],
  }),
  'infor-cert/bom-routing': lab(worked(['Scrap worked', '100 good need 105 at 5% scrap', 'Net quantity raised by the scrap allowance; methods of calculating scrap differ.'], ['Time worked', '30 set-up + 10 x 5 = 80 minutes', 'Set-up once, run time per unit.']), {
    failures: [
      ['Components are planned for the wrong date', 'Effective and expiry dates of a bill line are wrong.', 'Check the lines valid on the order date.'],
      ['Capacity load is far off', 'Run times or set-up times are guesses.', 'Compare estimates with reported hours and update.'],
    ],
    tradeoffs: [
      ['Phantom assemblies', 'Fewer orders and stock points.', 'No stock or separate cost of the sub assembly.'],
      ['Detailed routing', 'Accurate load and cost.', 'More reporting and upkeep.'],
    ],
    notFor: ['Recording what was actually used; production orders do that.'],
    security: ['Changes to released structures need approval and dates.'],
    cost: ['Every error multiplies by the order quantity.'],
    traps: [
      ['A phantom is stocked and issued.', 'It is exploded straight into its components.'],
      ['Set-up time grows with quantity.', 'It is once per order; run time grows with quantity.'],
    ],
    senior: [
      ['How do you handle an engineering change?', 'Expire the old line and add the new with dates, check stock and open orders and tell planning.'],
      ['One product has two ways of being made. How do you model it?', 'Two routings or alternative structures, with a rule for which is default and when to switch.'],
    ],
    links: [link('Infor LN: engineering items', 'https://docs.infor.com/ln/10.6/en-us/lnolh/help/ti/edm/tiedm0110m000.html')],
  }),
  'infor-cert/prod-order': lab(worked(['Variance worked', 'Planned 500, actual 560: 60 over', '12% above estimate, to be split into material and hours.'], ['Partial completion', '8 of 10 reported', 'The order stays open for 2.']), {
    failures: [
      ['An order cannot be released', 'Bill or routing is missing or not valid on the date.', 'Correct the engineering data and recreate or update the order.'],
      ['Finished orders sit in work in progress', 'Not all operations are reported or the order is not closed.', 'Review completed but open orders weekly.'],
    ],
    tradeoffs: [
      ['Report every operation', 'Live progress and true hours.', 'Time on the floor.'],
      ['Report only at the end', 'Little effort.', 'No view of where the order is.'],
    ],
    notFor: ['Steady repetitive output where repetitive schedules fit better.'],
    security: ['Limit who may change materials and quantities on a released order.'],
    cost: ['Open orders hide cost and distort capacity.'],
    traps: [
      ['Completed and Closed mean the same.', 'Completed means the quantity is reported. Closed means costs are settled and posted.'],
      ['The order follows later changes to the bill.', 'It keeps the copy made when it was created.'],
    ],
    senior: [
      ['Work in progress keeps rising. Why?', 'Orders not closed, missing receipts, backflush failures or early release; age the orders to see which.'],
      ['When do you release orders?', 'When material and capacity are available, not as early as possible, to avoid congestion.'],
    ],
    links: [link('Infor LN: shop floor control', 'https://docs.infor.com/ln/10.6/en-us/lnolh/help/ti/onlinemanual/000202.html')],
  }),
  'infor-cert/material-issue': lab(worked(['Backflush worked', 'Report 10, 4 screws each: issue 40', 'What LN books may differ from what was used.'], ['Drift worked', '2% extra on 10,000 = 200 pieces', 'A small loss becomes a count difference.']), {
    failures: [
      ['Backflush fails for some components', 'No stock at the issuing location.', 'Replenish the line location and reprocess the failed issue.'],
      ['Counts at the line never match', 'Scrap and extra use are not reported.', 'Report them and count line stock on a cycle.'],
    ],
    tradeoffs: [
      ['Direct issue', 'Traceable to the order.', 'Picking work for each order.'],
      ['Backflush', 'Almost no transactions.', 'Stock accuracy depends on the bill.'],
    ],
    notFor: ['Serial or lot controlled parts where the actual unit must be recorded at issue.'],
    security: ['Reversing issues changes stock and cost; restrict it.'],
    cost: ['Choose per component: the cost of picking against the cost of being wrong.'],
    traps: [
      ['Backflushing happens when the order is released.', 'It happens when completion is reported.'],
      ['It applies to hours and material only together.', 'They are separate settings.'],
    ],
    senior: [
      ['Which parts would you backflush?', 'Cheap, high volume, line stocked parts with stable usage.'],
      ['Backflushed stock is negative. What happened?', 'Receipts or replenishment transfers lag, or the bill quantity is too high. Check timing before counting.'],
    ],
    links: [link('Infor LN: shop floor control', 'https://docs.infor.com/ln/10.6/en-us/lnolh/help/ti/onlinemanual/000202.html')],
  }),
  'infor-cert/subcontracting': lab(worked(['Cost worked', '100 units x 3 painting = 300', 'Added to the order cost on top of material and own hours.'], ['Lead time', '2 days own + 5 days outside', 'Planning must include the trip.']), {
    failures: [
      ['Goods are at the supplier and nobody knows how many', 'Shipments and receipts were not recorded.', 'Track the material sent and reconcile with the supplier.'],
      ['The order waits although parts are back', 'The receipt was not booked against the linked purchase order.', 'Receive on that order so the operation is reported.'],
    ],
    tradeoffs: [
      ['Subcontract one operation', 'Use outside skill without new machines.', 'Transport time and less control.'],
      ['Subcontract the whole item', 'Free your own capacity.', 'You still plan and reconcile supplied material.'],
    ],
    notFor: ['Plain purchasing of a standard part with the supplier’s own material.'],
    security: ['Your material sits outside your walls; agree ownership and audit rights.'],
    cost: ['Price plus freight, extra stock in transit and the days added.'],
    traps: [
      ['Operation and item subcontracting are set up alike.', 'One is an operation in your routing. The other is the whole item made by the supplier.'],
      ['Material sent to a subcontractor is consumed at once.', 'It stays your stock until used in the work.'],
    ],
    senior: [
      ['Make or subcontract?', 'Compare incremental cost, capacity use, quality risk and lead time, not only unit price.'],
      ['How do you control quality outside?', 'Specifications on the order, inspection on return and reports fed back to the supplier.'],
    ],
  }),
  'infor-cert/planning': lab(worked(['Netting worked', 'Demand 500, stock 120, on order 200: 180', 'What planning still has to propose.'], ['Bucket view', '4 weeks of 125 = 500', 'Master based planning works in periods.']), {
    failures: [
      ['No planned orders appear', 'Wrong scenario, plan item missing or demand outside the horizon.', 'Check the item’s planning data and the run selection.'],
      ['Planned orders pile up in the past', 'Lead times exceed the time available or old demand remains.', 'Clean demand and use the planner’s exception messages.'],
    ],
    tradeoffs: [
      ['Order based', 'Exact orders and dates.', 'Heavy for huge stable volumes.'],
      ['Master based', 'Capacity view over long horizons.', 'Less detail per order.'],
    ],
    notFor: ['Deciding sales strategy; it plans supply for the demand it is given.'],
    security: ['Only planners should confirm and transfer planned orders.'],
    cost: ['Planning quality is data quality: stock accuracy and lead times.'],
    traps: [
      ['An item is planned by both methods at once.', 'Each item has one planning method in its data.'],
      ['Planned orders consume material.', 'Only real, released orders lead to issues.'],
    ],
    senior: [
      ['A planner ignores most messages. What do you do?', 'Filter by value and date, fix recurring causes and set tolerances so small shifts raise none.'],
      ['How do you choose the method per item?', 'Stable high volume with capacity limits: master based. Demand driven or configured: order based.'],
    ],
    links: [link('Infor LN: order planning', 'https://docs.infor.com/ln/10.4/en-us/lnolh/help/cp/rrp/cprrp1200m000.html')],
  }),
  'infor-cert/parameters': lab(worked(['Calendar worked', '5 days x 8 hours = 40 hours a week', 'One holiday leaves 32.'], ['Lead time', '10 working days = 2 weeks', 'Longer if a holiday falls inside.']), {
    failures: [
      ['Orders are due on a closed day', 'The calendar has no holiday or the wrong calendar is linked.', 'Maintain exceptions for the year ahead and replan.'],
      ['A setting change did nothing', 'Its effective date is later, or old orders keep old values.', 'Check the date in force and which records copy the value.'],
    ],
    tradeoffs: [
      ['Calendar per work centre', 'Accurate capacity.', 'Many calendars to maintain.'],
      ['One company calendar', 'Simple.', 'Shifts and exceptions are lost.'],
    ],
    notFor: ['Fixing one order; change the order, not the parameter.'],
    security: ['Parameter sessions affect everyone; restrict them and record changes.'],
    cost: ['A wrong parameter multiplies quietly until a month end finds it.'],
    traps: [
      ['A new parameter value applies to old orders too.', 'Many values are copied when an order is created.'],
      ['All packages use one calendar automatically.', 'Calendars can differ by work centre, warehouse and partner.'],
    ],
    senior: [
      ['How do you change a parameter safely?', 'State the expected effect, test in a copy, date it, tell users and check the first orders after.'],
      ['Planning dates look wrong for one warehouse. Where do you look?', 'Its calendar and availability type, then lead times.'],
    ],
  }),
  'infor-cert/warehouse': lab(worked(['Cycle count worked', '600 locations, 30 a day', 'Every location counted in 20 working days.'], ['Accuracy', '588 of 600 correct = 98%', 'The 12 wrong ones are where to look.']), {
    failures: [
      ['The system says stock is there and it is not', 'Moves made without transactions.', 'Require a record for every move and count the area.'],
      ['Picking goes to empty locations', 'Put away was not confirmed.', 'Confirm at the shelf with a scan.'],
    ],
    tradeoffs: [
      ['Location control', 'Finds stock quickly.', 'Each move needs a location.'],
      ['More inbound steps', 'Inspection and staging are controlled.', 'Slower availability.'],
    ],
    notFor: ['Stock that is expensed on receipt and never counted.'],
    security: ['Separate who counts from who approves differences.'],
    cost: ['Inaccurate stock forces extra safety stock and expediting.'],
    traps: [
      ['All warehouses use the same procedure.', 'Procedures can be set per warehouse.'],
      ['A transfer between warehouses changes total company stock.', 'It moves it; the total stays the same.'],
    ],
    senior: [
      ['How do you raise inventory accuracy?', 'Count often by value, record causes, fix the process that makes each error and keep uncontrolled access out.'],
      ['Production cannot find material that LN shows. What do you do?', 'Check the location, pending moves and blocks, count and then adjust with a reason.'],
    ],
    links: [link('Infor LN: inbound warehousing', 'https://docs.infor.com/ln/10.6/en-us/lnolh/help/wh/onlinemanual/000443.html')],
  }),
  'infor-cert/implement': lab(worked(['Pilot worked', '3 pilot rounds', 'Gaps fall from round to round, for example 40, 12, 3.'], ['Load order', 'Units, items, BOMs, orders', 'Each needs the one before.']), {
    failures: [
      ['The enterprise model is redone late', 'Sites and warehouses were decided without finance and logistics together.', 'Agree the model with both before any data load.'],
      ['Users meet the system at go-live', 'Pilots were run by consultants.', 'Have key users run the scenarios and train their colleagues.'],
    ],
    tradeoffs: [
      ['Big bang', 'One cutover, no temporary interfaces.', 'All risk on one weekend.'],
      ['Site by site', 'Lessons carry forward.', 'Interfaces between old and new for months.'],
    ],
    notFor: ['Automating a process nobody has agreed on.'],
    security: ['Build roles during pilots so they are tested with the processes.'],
    cost: ['Data cleaning and user time are the usual budget surprises.'],
    traps: [
      ['Open orders are loaded first.', 'They depend on items, structures and partners already there.'],
      ['A conference room pilot is a demo.', 'It is users running their scenarios and logging gaps.'],
    ],
    senior: [
      ['Which decisions are hardest to undo?', 'Companies, units, item coding and ledger structure.'],
      ['How do you decide go or no go?', 'Critical scenarios pass, data reconciles, users are trained and support is staffed.'],
    ],
  }),
  'infor-cert/troubleshoot': lab(worked(['Check order', 'Message, order, item, BOM, parameters', 'Cheapest and likeliest first.'], ['Narrowing worked', '1 of 20 orders fails', 'Compare it with a working one to find the difference.']), {
    failures: [
      ['A fix works once and the error returns', 'The order was corrected but not the master data.', 'Fix the source and then the affected orders.'],
      ['Support cannot reproduce it', 'Company, user, data and steps were not recorded.', 'Capture them with the exact message.'],
    ],
    tradeoffs: [
      ['Quick manual correction', 'Work continues.', 'The cause stays.'],
      ['Root cause first', 'It stops recurring.', 'The order waits.'],
    ],
    notFor: ['Guessing by changing parameters in the live company.'],
    security: ['Do not ask users for passwords; reproduce with a test user with the same roles.'],
    cost: ['Repeated errors cost more than one proper investigation.'],
    traps: [
      ['An error message names the root cause.', 'It names where it was noticed.'],
      ['Today’s bill explains an old order.', 'Use the data valid when the order was created.'],
    ],
    senior: [
      ['Planning gives strange results after a change. How do you proceed?', 'List what changed, compare one item before and after and test the change back in a copy.'],
      ['When do you raise a support case?', 'When data and settings are verified and the behaviour repeats in a clean test with steps written down.'],
    ],
  }),
  'infor-cert/ln-case': lab(worked(['Plan worked', 'Demand 50 pumps, stock 8: make 42', 'Before lot size and safety stock.'], ['October closure', '5 working days lost', 'A week of demand must be built earlier or waits.']), {
    failures: [
      ['The answer misses the plant closure', 'The calendar was never mentioned.', 'State how the holiday week is set and how planning moves the work.'],
      ['Subcontracted castings arrive late in the plan', 'Their lead time was left at a default.', 'Set the supplier lead time and check the planned dates.'],
    ],
    tradeoffs: [
      ['Make pumps to stock', 'Short delivery time.', 'Cash in finished goods.'],
      ['Special pumps to order', 'No unsold stock.', 'Long quoted lead time.'],
    ],
    notFor: ['Memorising one configuration; change the case and reason again.'],
    security: ['Say who may release, report and close orders in your design.'],
    cost: ['A design with many manual steps costs effort on every order.'],
    traps: [
      ['One planning method suits every item here.', 'Stock pumps, special pumps and screws need different settings.'],
      ['Screws should be picked per order.', 'Line stocked screws are a usual backflush case.'],
    ],
    senior: [
      ['How would you present this design?', 'Flow by item family, the settings that drive each, the risks and how you tested them.'],
      ['The subcontractor misses a delivery. What changes?', 'Reschedule dependent orders, tell customers early and review safety stock or a second source.'],
    ],
  }),
}
