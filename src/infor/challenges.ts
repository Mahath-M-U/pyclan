import type { DocLink } from '../explorer/types'
import { LN_DOCS } from './docs'
import { DEFAULT_O2C, DEFAULT_P2P } from './engine'
import type { O2CSettings, P2PSettings, ProcessResult } from './engine'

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
  process: 'o2c' | 'p2p'
  start: O2CSettings | P2PSettings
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
    brief: 'The supplier raised the price by more than the tolerance. The buyer confirms the new price was agreed by phone, and the purchasing manager is authorized to accept it. Get the invoice approved.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, invoicePrice: 'over', priceApproved: false },
    editable: ['priceApproved'],
    checks: [
      { label: 'The price difference is approved by an authorized employee', hint: 'Above tolerance, someone authorized must approve the difference first.', test: (r) => r.steps.some((s) => s.title === 'Approve the price difference' && s.status === 'done') },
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
