/**
 * Glossary terms for the business side and for day-to-day delivery work.
 * Plain definitions written for this site from common usage, not copied
 * from a source. Companies often have their own meaning for a term, so the
 * page says to check the company's definition first.
 */
export type BusinessArea = 'Finance and accounting' | 'Business and strategy' | 'Sales and supply chain'
export type DeliveryArea = 'Projects and delivery' | 'Engineering practice' | 'Workplace and people'

export interface PlainTerm<A extends string> {
  term: string
  area: A
  meaning: string
  /** A page on this site that uses the term, if any. */
  href?: string
}

export const BUSINESS_TERMS: PlainTerm<BusinessArea>[] = [
  // Finance and accounting
  { term: 'P&L (profit and loss statement)', area: 'Finance and accounting', meaning: 'A report of revenue, costs and profit over a period, such as a quarter. Also called the income statement.' },
  { term: 'Balance sheet', area: 'Finance and accounting', meaning: 'A snapshot on one date of what a company owns (assets), owes (liabilities) and the owners’ share (equity).' },
  { term: 'Cash flow statement', area: 'Finance and accounting', meaning: 'Shows where cash came from and went in a period: operations, investing and financing. Profit and cash are not the same thing.' },
  { term: 'Revenue', area: 'Finance and accounting', meaning: 'Money earned from selling goods or services before any costs are taken off. Also called the top line.' },
  { term: 'COGS (cost of goods sold)', area: 'Finance and accounting', meaning: 'The direct cost of making what was sold: materials, factory labour and factory overhead.' },
  { term: 'Gross margin', area: 'Finance and accounting', meaning: 'Revenue minus COGS, often shown as a percentage of revenue. It shows how much each sale leaves to pay for everything else.' },
  { term: 'Opex (operating expenditure)', area: 'Finance and accounting', meaning: 'Day-to-day running costs such as salaries, rent and cloud bills. Charged to the P&L in the period they happen.' },
  { term: 'Capex (capital expenditure)', area: 'Finance and accounting', meaning: 'Spending on long-lived assets such as machines or buildings. It goes on the balance sheet and is depreciated over time.' },
  { term: 'Depreciation', area: 'Finance and accounting', meaning: 'Spreading the cost of an asset over the years it is used, so each year carries part of the cost.' },
  { term: 'EBITDA', area: 'Finance and accounting', meaning: 'Earnings before interest, tax, depreciation and amortisation. A rough measure of operating profit that ignores how the company is financed.' },
  { term: 'Accrual', area: 'Finance and accounting', meaning: 'Recording income or a cost in the period it belongs to, even if the cash moves later. Month-end accruals cover bills not yet received.' },
  { term: 'Accounts payable (AP)', area: 'Finance and accounting', meaning: 'Money the company owes suppliers for invoices it has received but not yet paid.', href: '#/sap/learn' },
  { term: 'Accounts receivable (AR)', area: 'Finance and accounting', meaning: 'Money customers owe the company for invoices it has sent but not yet been paid for.', href: '#/sap/learn' },
  { term: 'General ledger (GL)', area: 'Finance and accounting', meaning: 'The master record of every accounting entry, sorted into accounts. Financial statements are built from it.', href: '#/sap/learn' },
  { term: 'Chart of accounts', area: 'Finance and accounting', meaning: 'The list of all general ledger accounts a company uses, each with a number and a name.' },
  { term: 'Journal entry', area: 'Finance and accounting', meaning: 'One accounting record with at least one debit and one credit that add up to the same amount.', href: '#/sap/simulator' },
  { term: 'Debit and credit', area: 'Finance and accounting', meaning: 'The two sides of every entry. Debits increase assets and costs; credits increase liabilities, equity and revenue.' },
  { term: 'Reconciliation', area: 'Finance and accounting', meaning: 'Checking that two records agree, such as the bank statement and the cash account, and explaining every difference.' },
  { term: 'Month-end close', area: 'Finance and accounting', meaning: 'The work finance does after each month to post accruals, reconcile accounts and produce reports. Often called the close.' },
  { term: 'Intercompany', area: 'Finance and accounting', meaning: 'Trade between two companies in the same group. It is removed (eliminated) in group reports so sales are not counted twice.' },
  { term: 'Three-way match', area: 'Finance and accounting', meaning: 'Checking that the purchase order, the goods receipt and the supplier invoice agree before paying.', href: '#/sap/learn' },
  { term: 'GR/IR account', area: 'Finance and accounting', meaning: 'A clearing account that holds goods received but not yet invoiced, or invoiced but not yet received, until both arrive.', href: '#/sap/learn' },
  { term: 'Cost centre', area: 'Finance and accounting', meaning: 'A unit, such as a department, that collects costs so managers can see what it spends.' },
  { term: 'Profit centre', area: 'Finance and accounting', meaning: 'A part of the business that is measured on both its costs and its revenue.' },
  { term: 'Budget and forecast', area: 'Finance and accounting', meaning: 'A budget is the plan set at the start of the year; a forecast is the current best guess of how the year will end.' },
  { term: 'Variance', area: 'Finance and accounting', meaning: 'The difference between plan and actual, or between two values that should match, such as an invoice price and an order price.' },
  { term: 'Audit trail', area: 'Finance and accounting', meaning: 'A record of who did what and when, so an auditor can follow each number back to its source.' },
  { term: 'SOX (Sarbanes-Oxley)', area: 'Finance and accounting', meaning: 'A US law that requires listed companies to keep and test controls over financial reporting. Often shapes who may approve what in systems.' },
  { term: 'Segregation of duties', area: 'Finance and accounting', meaning: 'Splitting a task so one person cannot both start and approve it, such as creating and paying a supplier.' },
  { term: 'IFRS and GAAP', area: 'Finance and accounting', meaning: 'Sets of accounting rules. IFRS is used in most countries; US GAAP in the United States; India uses Ind AS, based on IFRS.' },
  // Business and strategy
  { term: 'KPI (key performance indicator)', area: 'Business and strategy', meaning: 'A number the business tracks to see whether it is meeting a goal, such as on-time delivery rate.' },
  { term: 'OKR (objectives and key results)', area: 'Business and strategy', meaning: 'A goal (objective) with a few measurable results that show it was reached.' },
  { term: 'ROI (return on investment)', area: 'Business and strategy', meaning: 'What an investment earns compared with what it cost, usually as a percentage.' },
  { term: 'TCO (total cost of ownership)', area: 'Business and strategy', meaning: 'Every cost of a system over its life: licences, cloud, people, support and exit, not only the price.' },
  { term: 'Business case', area: 'Business and strategy', meaning: 'A document that argues for spending money on something, with costs, benefits, risks and options.' },
  { term: 'Stakeholder', area: 'Business and strategy', meaning: 'Anyone affected by or able to affect a piece of work, such as users, managers or auditors.' },
  { term: 'Headcount', area: 'Business and strategy', meaning: 'The number of people employed, or a budgeted position for one person.' },
  { term: 'FTE (full-time equivalent)', area: 'Business and strategy', meaning: 'A measure of effort: one FTE is one person working full time. Two people at half time make one FTE.' },
  { term: 'Fiscal year', area: 'Business and strategy', meaning: 'The 12-month period a company uses for its accounts. In India it usually runs April to March.' },
  { term: 'Quarter (Q1 to Q4)', area: 'Business and strategy', meaning: 'A three-month part of the fiscal year. Results and targets are often reported by quarter.' },
  { term: 'Run rate', area: 'Business and strategy', meaning: 'A current figure stretched over a year, such as this month’s cloud bill times twelve.' },
  { term: 'Shared services', area: 'Business and strategy', meaning: 'A central team that does work, such as payables or IT support, for many business units.' },
  { term: 'Spin-off', area: 'Business and strategy', meaning: 'A part of a company set up as a separate company with its own owners and systems.' },
  // Sales and supply chain
  { term: 'Order to cash (O2C)', area: 'Sales and supply chain', meaning: 'The chain from a customer order to the money in the bank: order, delivery, invoice, payment.', href: '#/sap/learn' },
  { term: 'Procure to pay (P2P)', area: 'Sales and supply chain', meaning: 'The chain from a purchase request to paying the supplier: requisition, order, receipt, invoice, payment.', href: '#/sap/learn' },
  { term: 'Record to report (R2R)', area: 'Sales and supply chain', meaning: 'Finance’s process from posting entries to producing financial statements.' },
  { term: 'Incoterms', area: 'Sales and supply chain', meaning: 'Standard trade terms, such as FOB or DDP, that say where the risk and the transport cost pass from seller to buyer.' },
  { term: 'Lead time', area: 'Sales and supply chain', meaning: 'The time from ordering something to having it ready to use.' },
  { term: 'Safety stock', area: 'Sales and supply chain', meaning: 'Extra stock kept to cover late deliveries or demand that is higher than forecast.' },
  { term: 'BOM (bill of materials)', area: 'Sales and supply chain', meaning: 'The list of parts and quantities needed to build one product.' },
  { term: 'MRP (material requirements planning)', area: 'Sales and supply chain', meaning: 'A calculation that works out what to buy or make, and when, from demand, stock and the BOM.' },
  { term: 'S&OP (sales and operations planning)', area: 'Sales and supply chain', meaning: 'A monthly meeting and process where sales, supply and finance agree one plan.' },
  { term: 'DSO (days sales outstanding)', area: 'Sales and supply chain', meaning: 'How many days, on average, customers take to pay. Lower means cash comes in faster.' },
  { term: 'DPO (days payable outstanding)', area: 'Sales and supply chain', meaning: 'How many days, on average, the company takes to pay its suppliers.' },
  { term: 'Working capital', area: 'Sales and supply chain', meaning: 'Short-term assets minus short-term liabilities, mostly stock plus receivables minus payables. Money tied up in running the business.' },
  { term: 'Credit limit', area: 'Sales and supply chain', meaning: 'The most a customer may owe at one time. Orders above it are often blocked until someone approves them.', href: '#/sap/simulator' },
  { term: 'Dunning', area: 'Sales and supply chain', meaning: 'Sending reminders to customers whose invoices are overdue, usually in rising levels.' },
  { term: 'EMS (electronics manufacturing services)', area: 'Sales and supply chain', meaning: 'Companies that design, build and test electronics for other brands.' },
]

export const DELIVERY_TERMS: PlainTerm<DeliveryArea>[] = [
  // Projects and delivery
  { term: 'Go-live', area: 'Projects and delivery', meaning: 'The day a new system or change starts being used for real work.' },
  { term: 'Cutover', area: 'Projects and delivery', meaning: 'The planned steps that move a business from the old system to the new one, often over a weekend.' },
  { term: 'Hypercare', area: 'Projects and delivery', meaning: 'A short period after go-live when the project team gives extra, fast support before normal support takes over.' },
  { term: 'Rollout', area: 'Projects and delivery', meaning: 'Bringing a change to users in stages, such as one country or one plant at a time.' },
  { term: 'Rollback', area: 'Projects and delivery', meaning: 'Undoing a release and going back to the last working version.' },
  { term: 'Redeployment', area: 'Projects and delivery', meaning: 'In software, deploying an application again, for example after a fix or a failed deploy. In HR, moving a person to a different role or team.' },
  { term: 'Release', area: 'Projects and delivery', meaning: 'A version of software that is made available, with a number and release notes.' },
  { term: 'Deployment window', area: 'Projects and delivery', meaning: 'An agreed time when changes may go to production, often outside business hours.' },
  { term: 'Change freeze', area: 'Projects and delivery', meaning: 'A period when no changes may go to production, such as during year-end close.' },
  { term: 'CAB (change advisory board)', area: 'Projects and delivery', meaning: 'A group that reviews and approves changes to production systems.' },
  { term: 'UAT (user acceptance testing)', area: 'Projects and delivery', meaning: 'Testing by real users to confirm a change does what the business needs before go-live.' },
  { term: 'Sign-off', area: 'Projects and delivery', meaning: 'A formal approval that a piece of work is accepted.' },
  { term: 'Scope creep', area: 'Projects and delivery', meaning: 'Work growing beyond what was agreed, a little at a time, without more time or money.' },
  { term: 'RACI', area: 'Projects and delivery', meaning: 'A table of who is Responsible, Accountable, Consulted and Informed for each task.' },
  { term: 'Milestone', area: 'Projects and delivery', meaning: 'A point in a plan where something must be done, such as design approved.' },
  { term: 'Critical path', area: 'Projects and delivery', meaning: 'The chain of tasks that sets the end date; a delay on any of them delays the project.' },
  { term: 'Dependency', area: 'Projects and delivery', meaning: 'Something a task needs from another task or team before it can start or finish.' },
  { term: 'Blocker', area: 'Projects and delivery', meaning: 'An issue that stops work until someone removes it.' },
  { term: 'RAID log', area: 'Projects and delivery', meaning: 'A project list of Risks, Assumptions, Issues and Dependencies.' },
  { term: 'Escalation', area: 'Projects and delivery', meaning: 'Raising a problem to someone with more authority because it cannot be solved at the current level.' },
  { term: 'Backlog', area: 'Projects and delivery', meaning: 'The ordered list of work not yet done.' },
  { term: 'Sprint', area: 'Projects and delivery', meaning: 'A fixed period, often two weeks, in which a team finishes a set of backlog items.' },
  { term: 'Definition of done', area: 'Projects and delivery', meaning: 'The checks every item must pass before the team calls it done, such as tested and reviewed.' },
  { term: 'MVP (minimum viable product)', area: 'Projects and delivery', meaning: 'The smallest version of a product that real users can use and learn from.' },
  { term: 'POC (proof of concept)', area: 'Projects and delivery', meaning: 'A small, throwaway build to check that an idea works before investing more.' },
  { term: 'Pilot', area: 'Projects and delivery', meaning: 'Running a change with a small group of real users before rolling it out to everyone.' },
  { term: 'BAU (business as usual)', area: 'Projects and delivery', meaning: 'Normal day-to-day work, as opposed to project work.' },
  // Engineering practice
  { term: 'Production (prod)', area: 'Engineering practice', meaning: 'The live environment that real users and business processes use.' },
  { term: 'Staging and QA environments', area: 'Engineering practice', meaning: 'Copies of production used to test changes before they go live.' },
  { term: 'Incident', area: 'Engineering practice', meaning: 'An unplanned interruption or loss of quality in a service.' },
  { term: 'P1 / Sev 1', area: 'Engineering practice', meaning: 'The highest incident priority: a critical service is down or badly broken, so people work on it at once.' },
  { term: 'Root cause analysis (RCA)', area: 'Engineering practice', meaning: 'Finding the underlying reason an incident happened, not only its symptom.' },
  { term: 'Postmortem', area: 'Engineering practice', meaning: 'A written review after an incident: what happened, why, and what will change. Good ones blame no person.' },
  { term: 'Runbook', area: 'Engineering practice', meaning: 'Step-by-step instructions for a routine task or for handling a known problem.' },
  { term: 'On-call', area: 'Engineering practice', meaning: 'Being available outside working hours to respond to alerts for a service.' },
  { term: 'SLA, SLO and SLI', area: 'Engineering practice', meaning: 'An SLI is a measured value such as uptime; an SLO is the target for it; an SLA is the promise to a customer, with penalties.' },
  { term: 'Technical debt', area: 'Engineering practice', meaning: 'Shortcuts in code or design that save time now and cost more time later.' },
  { term: 'Refactor', area: 'Engineering practice', meaning: 'Changing code’s structure without changing what it does, to make it easier to work with.' },
  { term: 'Code review', area: 'Engineering practice', meaning: 'Another engineer reading a change before it is merged, to catch problems and share knowledge.', href: '#/git' },
  { term: 'CI/CD', area: 'Engineering practice', meaning: 'Continuous integration builds and tests every change; continuous delivery or deployment ships passing changes automatically.' },
  { term: 'Feature flag', area: 'Engineering practice', meaning: 'A switch that turns a feature on or off without a new deployment.' },
  { term: 'Hotfix', area: 'Engineering practice', meaning: 'An urgent fix shipped to production outside the normal release cycle.' },
  { term: 'Clean core', area: 'Engineering practice', meaning: 'SAP’s term for keeping the ERP’s standard code unchanged and putting custom logic in extensions.', href: '#/sap/learn' },
  { term: 'Shift left', area: 'Engineering practice', meaning: 'Doing testing and security checks earlier in the work, where problems are cheaper to fix.' },
  // Workplace and people
  { term: 'Stand-up', area: 'Workplace and people', meaning: 'A short daily team meeting to share progress, plans and blockers.' },
  { term: 'Retro (retrospective)', area: 'Workplace and people', meaning: 'A team meeting at the end of a sprint or project about what to keep and what to change.' },
  { term: 'Async', area: 'Workplace and people', meaning: 'Working without needing everyone at the same time, through documents, tickets and messages.' },
  { term: 'Bandwidth', area: 'Workplace and people', meaning: 'In office talk, a person’s free time or capacity to take on work.' },
  { term: 'Action item', area: 'Workplace and people', meaning: 'A task agreed in a meeting, with an owner and a due date.' },
  { term: 'EOD and COB', area: 'Workplace and people', meaning: 'End of day and close of business: the end of the working day, in the speaker’s time zone unless said otherwise.' },
  { term: 'Circle back', area: 'Workplace and people', meaning: 'Come back to a topic later.' },
  { term: 'Deep dive', area: 'Workplace and people', meaning: 'A detailed look at one topic.' },
  { term: 'Alignment', area: 'Workplace and people', meaning: 'Agreement between people or teams on a goal or plan.' },
  { term: 'Skip-level', area: 'Workplace and people', meaning: 'A meeting with your manager’s manager.' },
  { term: 'IC (individual contributor)', area: 'Workplace and people', meaning: 'Someone who does the work directly rather than managing people.' },
  { term: 'Appraisal cycle', area: 'Workplace and people', meaning: 'The yearly or half-yearly review of performance, often tied to raises and promotions.' },
  { term: 'Notice period', area: 'Workplace and people', meaning: 'The time an employee must keep working after resigning, set in the contract.' },
  { term: 'Bench', area: 'Workplace and people', meaning: 'In IT services, staff who are between projects and waiting to be assigned.' },
  { term: 'Knowledge transfer (KT)', area: 'Workplace and people', meaning: 'Handing over what someone knows about a system to the people who will take it over.' },
]

export const BUSINESS_AREAS: BusinessArea[] = ['Finance and accounting', 'Business and strategy', 'Sales and supply chain']
export const DELIVERY_AREAS: DeliveryArea[] = ['Projects and delivery', 'Engineering practice', 'Workplace and people']
