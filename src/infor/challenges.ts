import type { DocLink } from '../explorer/types'
import { LN_DOCS } from './docs'
import { DEFAULT_MAKE, DEFAULT_O2C, DEFAULT_P2P, DEFAULT_R2R, DEFAULT_S2P } from './engine'
import type { MakeSettings, O2CSettings, P2PSettings, ProcessId, ProcessResult, R2RSettings, S2PSettings } from './engine'

/**
 * Infor LN challenges: a case, where the learner changes the decisions they
 * are allowed to change and the run is checked, or a question answered from
 * what the explorer teaches.
 */

interface Check {
  label: string
  hint: string
  test: (r: ProcessResult) => boolean
}

export interface CaseChallenge {
  kind: 'case'
  id: string
  group: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  process: ProcessId
  start: O2CSettings | P2PSettings | S2PSettings | R2RSettings | MakeSettings
  editable: string[]
  checks: Check[]
  learn: DocLink[]
}

export interface QuestionChallenge {
  kind: 'question'
  id: string
  group: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  question: string
  options: string[]
  answer: number
  explain: string
  learn: DocLink[]
}

export type LnChallenge = CaseChallenge | QuestionChallenge

const SALES = 'Sales orders'
const PURCHASE = 'Purchase orders'
const SOURCING = 'Quotations and contracts'
const CLOSING = 'Closing a period'
const MAKE = 'Production orders'
const BASICS = 'LN basics'
const D = LN_DOCS

export const LN_CHALLENGES: LnChallenge[] = [
  {
    kind: 'case',
    id: 'o2c-who-releases',
    group: SALES,
    level: 'Beginner',
    title: 'You cannot release the credit hold',
    brief: 'A customer is over the credit limit, and the credit controller has agreed to a firm release. You tried to release it yourself and failed. Get the order shipped and invoiced.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, credit: 'over', release: 'firm', releasedBy: 'you' },
    editable: ['releasedBy'],
    checks: [
      { label: 'The order is shipped', hint: 'Who has the authority to release credit-held orders?', test: (r) => r.facts.shipped },
      { label: 'The invoice is posted', hint: 'After shipping, the order must be released to Invoicing.', test: (r) => r.facts.invoicePosted },
    ],
    learn: [D.blocking],
  },
  {
    kind: 'case',
    id: 'o2c-soft-firm',
    group: SALES,
    level: 'Intermediate',
    title: 'The release that did not last',
    brief: 'The customer is over the credit limit and has not paid their overdue invoices yet. Sales management accepts the risk for this one order. Get it through release to Warehousing without paying it yourself.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, credit: 'over', release: 'soft', releasedBy: 'controller', customerPaid: false },
    editable: ['release'],
    checks: [
      { label: 'The order reaches the warehouse', hint: 'A soft release blocks again at the next phase if the credit criteria still apply.', test: (r) => r.facts.shipped },
      { label: 'The customer was not changed', hint: 'The customer’s payment is a fact of the case.', test: (r) => r.facts.blockedAt !== 'release to Warehousing' },
    ],
    learn: [D.blocking],
  },
  {
    kind: 'case',
    id: 'o2c-confirmation',
    group: SALES,
    level: 'Beginner',
    title: 'The order will not approve',
    brief: 'This customer’s terms use confirmation. The order sits unapproved. The customer has now confirmed by email. Get the order approved and invoiced.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, confirmation: 'waiting' },
    editable: ['confirmation'],
    checks: [
      { label: 'The order is approved', hint: 'With Use Confirmation set, the customer must confirm first.', test: (r) => r.facts.approved },
      { label: 'The invoice is posted', hint: 'Keep going to the end of the procedure.', test: (r) => r.facts.invoicePosted },
    ],
    learn: [D.salesProcedure],
  },
  {
    kind: 'case',
    id: 'o2c-invoice-missing',
    group: SALES,
    level: 'Beginner',
    title: 'Shipped but never invoiced',
    brief: 'The warehouse shipped weeks ago, but Finance sees no invoice. Find the missing step and finish the order, including moving it to history.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, invoicing: 'notReleased', processDelivered: false },
    editable: ['invoicing', 'processDelivered'],
    checks: [
      { label: 'The invoice is posted', hint: 'The invoicing batch only processes lines that are Confirmed in Invoicing.', test: (r) => r.facts.invoicePosted },
      { label: 'The order is in history', hint: 'Process Delivered Sales Orders moves it.', test: (r) => r.facts.history },
    ],
    learn: [D.salesProcedure],
  },
  {
    kind: 'case',
    id: 'p2p-partial',
    group: PURCHASE,
    level: 'Beginner',
    title: 'The invoice arrived before the goods',
    brief: 'The supplier invoiced all 10 units, but only 8 have been received. The last 2 arrive today. Get the invoice approved and selected for payment.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, receipt: 'partial' },
    editable: ['receipt'],
    checks: [
      { label: 'The invoice is approved', hint: 'An invoice is approved once its unassigned amount is zero or within tolerance.', test: (r) => r.facts.invoiceApproved },
      { label: 'It is selected for payment', hint: 'Cash management selects approved invoices.', test: (r) => r.facts.selectedForPayment },
    ],
    learn: [D.matchApprove],
  },
  {
    kind: 'case',
    id: 'p2p-price',
    group: PURCHASE,
    level: 'Intermediate',
    title: 'The supplier charged more',
    brief: 'The supplier raised the price by more than the tolerance. The buyer confirms the new price was agreed by phone, and the purchasing manager is authorised to accept it. Get the invoice approved.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, invoicePrice: 'over', priceApproved: false },
    editable: ['priceApproved'],
    checks: [
      { label: 'The price difference is approved by an authorised employee', hint: 'Above tolerance, someone authorised must approve the difference first.', test: (r) => r.steps.some((s) => s.title === 'Approve the price difference' && s.status === 'done') },
      { label: 'The invoice is approved', hint: 'Then the invoice itself can be approved.', test: (r) => r.facts.invoiceApproved },
    ],
    learn: [D.matchApprove],
  },
  {
    kind: 'case',
    id: 'p2p-payment-approval',
    group: PURCHASE,
    level: 'Intermediate',
    title: 'Approved but never paid',
    brief: 'The invoice is approved, yet it never shows up when Cash Management selects invoices for payment. This company requires payment approval. Get it selected.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, paymentApproval: 'required', authorized: false, selected: true },
    editable: ['authorized'],
    checks: [{ label: 'It is selected for payment', hint: 'Only payment-approved invoices appear in Select Invoices for Payment.', test: (r) => r.facts.selectedForPayment }],
    learn: [D.matchApprove],
  },
  {
    kind: 'case',
    id: 'p2p-backorder',
    group: PURCHASE,
    level: 'Advanced',
    title: 'The rest will never come',
    brief: 'The supplier billed 10 units, delivered 8 and has stopped making the item. Pay only for what you received, and get the order out of the list of open orders.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, receipt: 'partial', processDelivered: false },
    editable: ['rest', 'processDelivered'],
    checks: [
      { label: 'The backorder is cancelled', hint: 'The 2 units will not arrive, so do not wait for them.', test: (r) => r.steps.some((s) => s.title.startsWith('The backorder of 2 units is cancelled')) },
      { label: 'The invoice is matched with a credit note', hint: 'It follows from the cancelled backorder.', test: (r) => r.steps.some((s) => s.title.includes('credit note for 2 units')) },
      { label: 'The supplier is paid and the order is processed', hint: 'Finished orders have to be processed.', test: (r) => r.facts.paid && r.facts.history },
    ],
    learn: [D.purchaseProcedure, D.matchApprove],
  },
  {
    kind: 'case',
    id: 's2p-activate',
    group: SOURCING,
    level: 'Beginner',
    title: 'The contract nobody can use',
    brief: 'A buyer accepted a bid and created a contract, but orders do not pick it up. Get the contract working and the first order paid.',
    process: 's2p',
    start: { ...DEFAULT_S2P, activation: 'noPrice' },
    editable: ['activation'],
    checks: [
      { label: 'The missing price revision was activated', hint: 'Do not pretend that it worked the first time.', test: (r) => r.steps.some((s) => s.title === 'Price revision activated') },
      { label: 'The contract is active', hint: 'It needs an active price and a line that is not expired.', test: (r) => r.steps.some((s) => s.at === 'active') },
      { label: 'The first order is paid', hint: 'It follows once the contract is active.', test: (r) => r.facts.paid },
    ],
    learn: [D.contracts],
  },
  {
    kind: 'case',
    id: 's2p-maximum',
    group: SOURCING,
    level: 'Intermediate',
    title: 'Above the maximum, and too expensive',
    brief: 'An order line was skipped because the contract is used up. The supplier has also billed the old price. Get the goods at the agreed price, without approving the difference.',
    process: 's2p',
    start: { ...DEFAULT_S2P, need: 'contract', callOff: 'over', invoice: 'over' },
    editable: ['callOff', 'invoice'],
    checks: [
      { label: 'The agreed quantity was raised', hint: 'The order is outside the tolerance, so the contract line has to change.', test: (r) => r.steps.some((s) => s.title === 'Agreed quantity raised') },
      { label: 'The supplier credited the difference', hint: 'The wrong invoice is a fact of the case.', test: (r) => r.steps.some((s) => s.at === 'credit') },
      { label: 'The supplier is paid', hint: 'Both problems have to be solved.', test: (r) => r.facts.paid },
    ],
    learn: [D.contracts, D.matchApprove],
  },
  {
    kind: 'question',
    id: 'q-tolerance-contract',
    group: SOURCING,
    level: 'Intermediate',
    title: 'More than the contract allows',
    question: 'An order takes a contract above its maximum quantity, but stays within the tolerance. What does LN do?',
    options: ['It skips the order line with an error', 'It gives a warning and lets the order through', 'It closes the contract'],
    answer: 1,
    explain: 'Within the tolerance LN warns. Outside it, the order line is skipped with an error, and the agreed quantity has to be raised first.',
    learn: [D.contracts],
  },
  {
    kind: 'case',
    id: 'r2r-errors',
    group: CLOSING,
    level: 'Beginner',
    title: 'Two errors before the close',
    brief: 'The period cannot be closed: transactions from logistics are missing in the ledger, and the bank statement has a line nobody recognises. Solve both.',
    process: 'r2r',
    start: { ...DEFAULT_R2R, integration: 'mapping', bank: 'unmatched' },
    editable: ['integration', 'bank'],
    checks: [
      { label: 'The mapping scheme was corrected', hint: 'The error is a mapping error, so the account was never found.', test: (r) => r.steps.some((s) => s.at === 'integration' && s.why.includes('new version of the scheme')) },
      { label: 'The bank line was matched by hand', hint: 'No rule recognises its text.', test: (r) => r.steps.some((s) => s.title === 'Line matched by hand and posted') },
      { label: 'The period is closed', hint: 'It closes when nothing is open.', test: (r) => r.steps.some((s) => s.at === 'close') },
    ],
    learn: [D.integrationTransactions, D.bankStatements],
  },
  {
    kind: 'case',
    id: 'r2r-year',
    group: CLOSING,
    level: 'Advanced',
    title: 'The auditor may still find something',
    brief: 'The year has to be closed so that the new one has opening balances. The audit starts next week and may lead to corrections. A sister company also needs its share of the rent.',
    process: 'r2r',
    start: { ...DEFAULT_R2R, intercompany: 'missing' },
    editable: ['intercompany', 'yearEnd'],
    checks: [
      { label: 'The entry is posted in both companies', hint: 'LN needs a relation between the two companies.', test: (r) => r.steps.some((s) => s.at === 'interco' && s.status === 'done') },
      { label: 'The new year has opening balances', hint: 'Close the year.', test: (r) => r.steps.some((s) => s.at === 'year') },
      { label: 'Corrections are still possible', hint: 'One of the two ways to close a year cannot be undone.', test: (r) => r.steps.some((s) => s.at === 'close') && !r.steps.some((s) => s.at === 'final') },
    ],
    learn: [D.yearEnd, D.companies],
  },
  {
    kind: 'question',
    id: 'q-close-order',
    group: CLOSING,
    level: 'Beginner',
    title: 'What is closed last?',
    question: 'In which order are the modules of a period closed?',
    options: ['General Ledger first, then the others', 'Accounts Payable, Accounts Receivable and Cash Management first, then the General Ledger', 'The order does not matter'],
    answer: 1,
    explain: 'The other modules still post to the ledger while they are open. LN therefore closes the General Ledger last.',
    learn: [D.closePeriods],
  },
  {
    kind: 'case',
    id: 'plan-start',
    group: MAKE,
    level: 'Beginner',
    title: 'Ten pumps that nobody can start',
    brief: 'The production order for 10 pumps cannot be released, and the warehouse says that seals are missing. A supplier can deliver them today. Get the pumps made, without going round any step.',
    process: 'plan',
    start: { ...DEFAULT_MAKE, papers: 'forgotten', material: 'short' },
    editable: ['papers', 'material'],
    checks: [
      { label: 'The documents were printed, and then the order was released', hint: 'In this company an order must have the status Printed first.', test: (r) => r.steps.some((s) => s.at === 'noPapers') && r.steps.some((s) => s.at === 'release') },
      { label: 'The missing seals were delivered', hint: 'The shortage is in Warehousing, not in production.', test: (r) => r.steps.some((s) => s.at === 'short') && r.steps.some((s) => s.at === 'issue') },
      { label: 'All pumps are in the warehouse', hint: 'After that everything goes its usual way.', test: (r) => r.steps.some((s) => s.at === 'receive' && s.title.startsWith('10')) },
    ],
    learn: [D.orderStatus, D.materialIssue],
  },
  {
    kind: 'case',
    id: 'plan-close',
    group: MAKE,
    level: 'Intermediate',
    title: 'An order that cannot be closed',
    brief: 'Testing is blocked because the test bench failed, and the time sheets of the week are missing. The bench has been repaired. Get the order closed, with its real costs.',
    process: 'plan',
    start: { ...DEFAULT_MAKE, operation: 'blocked', hours: 'missing' },
    editable: ['operation', 'hours'],
    checks: [
      { label: 'The block was removed after the repair', hint: 'A blocked operation cannot be reported as completed.', test: (r) => r.steps.some((s) => s.at === 'blocked' && s.status === 'done') },
      { label: 'The hours were entered before closing', hint: 'A completed order still takes hours. A closed one does not.', test: (r) => r.steps.some((s) => s.at === 'noHours') && r.steps.some((s) => s.at === 'hours') },
      { label: 'The order is closed', hint: 'Closing compares the actual costs with the estimate.', test: (r) => r.steps.some((s) => s.at === 'close') },
    ],
    learn: [D.reportOperations, D.closeProduction],
  },
  {
    kind: 'question',
    id: 'plan-where',
    group: MAKE,
    level: 'Beginner',
    title: 'Released, and no material',
    question: 'A production order is released, and its material has not reached the work centre. Where do you look first?',
    options: ['At the routing of the item', 'At the warehousing order that the release created', 'At the sales order of the customer'],
    answer: 1,
    explain: 'The release creates warehousing orders, and the warehouse issues the material by its own procedure. Whether it was picked can be seen there.',
    learn: [D.releaseProduction, D.materialIssue],
  },
  {
    kind: 'question',
    id: 'q-approval',
    group: BASICS,
    level: 'Beginner',
    title: 'Can you skip approval?',
    question: 'Your team wants to skip approving sales orders to save time. What does Infor’s documentation say?',
    options: ['Approval is optional if the order is printed', 'Approval is a mandatory step in the sales order procedure', 'Approval only applies to orders over the credit limit', 'Approval is done in Warehousing'],
    answer: 1,
    explain: 'Infor’s sales order procedure calls approval a mandatory step. Purchase order approval is mandatory too.',
    learn: [D.salesProcedure, D.purchaseProcedure],
  },
  {
    kind: 'question',
    id: 'q-direct-delivery',
    group: BASICS,
    level: 'Beginner',
    title: 'Direct deliveries',
    question: 'A supplier ships straight to your customer (a direct delivery). Is the sales order released to Warehousing?',
    options: ['Yes, always', 'Only if the item is an inventory item', 'No, direct deliveries are never released to Warehousing', 'Only after invoicing'],
    answer: 2,
    explain: 'Infor’s documentation states that direct deliveries are never released to Warehousing.',
    learn: [D.salesProcedure],
  },
  {
    kind: 'question',
    id: 'q-mapping',
    group: BASICS,
    level: 'Intermediate',
    title: 'Which account does it post to?',
    question: 'A warehouse issue needs a posting in Financials. What decides the ledger account and dimensions it posts to?',
    options: ['The warehouse clerk picks it', 'The integration mapping scheme', 'The customer’s credit rating', 'It always posts to one fixed account'],
    answer: 1,
    explain: 'LN creates an integration transaction for the warehouse issue, and the integration mapping scheme decides the ledger accounts and dimensions. A single transaction can also be mapped differently.',
    learn: [D.finIntegration],
  },
  {
    kind: 'question',
    id: 'q-soft-firm',
    group: BASICS,
    level: 'Intermediate',
    title: 'Soft or firm release',
    question: 'What is the difference between a soft and a firm credit release?',
    options: ['A soft release needs no authority', 'A firm release blocks the order again at the next phase', 'A soft release blocks again at the next phase if the credit criteria still apply; a firm release does not block again for the same credit reason', 'There is no difference'],
    answer: 2,
    explain: 'Infor’s documentation: a soft release re-blocks at the next phase if the credit criteria still apply; a firm release does not re-block for the same credit reason. The difference applies only to credit checks.',
    learn: [D.blocking],
  },
  {
    kind: 'question',
    id: 'q-history',
    group: BASICS,
    level: 'Beginner',
    title: 'Where LN comes from',
    question: 'According to Infor, who first developed LN?',
    options: ['SAP SE', 'Baan Corporation, a Dutch company; Infor acquired it in 2006', 'Oracle', 'Microsoft'],
    answer: 1,
    explain: 'Infor’s LN page says LN was first developed by the Dutch firm Baan Corporation and acquired by Infor in 2006. Older releases are still known as Baan IV and Baan 5.',
    learn: [D.product],
  },
]
