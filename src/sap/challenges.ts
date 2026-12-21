import type { DocLink } from '../explorer/types'
import { SAP_DOCS } from './docs'
import { DEFAULT_O2C, DEFAULT_P2P } from './engine'
import type { O2CSettings, P2PSettings, ProcessResult } from './engine'

/**
 * Two kinds of SAP challenge: a process case, where the learner changes
 * the decisions they are allowed to change and the run is checked, and a
 * question, answered from what the explorer teaches.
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
  /** Settings the learner may change; the rest are the facts of the case. */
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

export type SapChallenge = CaseChallenge | QuestionChallenge

const O2C = 'Order to cash'
const P2P = 'Procure to pay'
const AI = 'Business AI and agents'

const grirZero = (r: ProcessResult) => Math.abs(r.balances['GR/IR clearing'] ?? 0) < 0.001

export const SAP_CHALLENGES: SapChallenge[] = [
  {
    kind: 'case',
    id: 'o2c-credit',
    group: O2C,
    level: 'Beginner',
    title: 'A good customer over the credit limit',
    brief: 'A long-standing customer’s order takes them over their credit limit, and the order is blocked. Finance has checked and is happy to go ahead this once. Get the goods delivered, billed and paid, without changing the customer’s credit limit.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, credit: 'exceeded' },
    editable: ['creditDecision'],
    checks: [
      { label: 'A credit case was raised and decided', hint: 'The block is decided by the credit analyst, not by sales.', test: (r) => r.facts.creditCase && r.steps.some((s) => s.title.startsWith('Credit analyst releases')) },
      { label: 'All 10 units are delivered and billed', hint: 'Release the case so the order goes on to delivery.', test: (r) => r.facts.deliveredQty === 10 && r.facts.billedAmount === 1000 },
      { label: 'The receivable is cleared', hint: 'The customer pays in this case.', test: (r) => r.facts.paid && (r.balances['Receivables (customer)'] ?? 0) === 0 },
    ],
    learn: [SAP_DOCS.credit],
  },
  {
    kind: 'case',
    id: 'o2c-partial',
    group: O2C,
    level: 'Beginner',
    title: 'Ship what is in stock today',
    brief: 'Only 6 of the 10 units are in stock. The customer agrees to take 6 now and 4 later. Ship and bill the 6 today and leave the rest open for a later delivery.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, stock: 'short' },
    editable: ['partial'],
    checks: [
      { label: '6 units ship today', hint: 'The order must allow partial delivery.', test: (r) => r.facts.deliveredQty === 6 },
      { label: 'Only what shipped is billed', hint: 'Billing follows goods issue.', test: (r) => r.facts.billedAmount === 600 },
      { label: '4 units stay open for later', hint: 'Nothing to change here once partial delivery is allowed.', test: (r) => r.facts.openQty === 4 },
    ],
    learn: [SAP_DOCS.atp],
  },
  {
    kind: 'case',
    id: 'o2c-margin',
    group: O2C,
    level: 'Intermediate',
    title: 'Find the gross margin in the journal',
    brief: 'Run a full order for 10 units and read the journal entries. The check passes when the run shows both sides of the margin: revenue from billing and cost of goods sold from goods issue.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, customerPays: false },
    editable: ['customerPays', 'product'],
    checks: [
      { label: 'Revenue is posted', hint: 'Billing credits sales revenue.', test: (r) => (r.balances['Sales revenue'] ?? 0) === -1000 },
      { label: 'Cost of goods sold is posted', hint: 'A service has no goods issue. Sell the stocked material.', test: (r) => (r.balances['Cost of goods sold'] ?? 0) === 600 },
      { label: 'The order is paid', hint: 'Let the customer pay.', test: (r) => r.facts.paid },
    ],
    learn: [SAP_DOCS.sdIntegration, SAP_DOCS.postings],
  },
  {
    kind: 'case',
    id: 'p2p-price',
    group: P2P,
    level: 'Intermediate',
    title: 'The supplier raised the price',
    brief: 'The supplier invoices 55 a unit against a purchase order price of 50, and the invoice is blocked. The buyer confirms the new price is right. Get the invoice paid, released automatically rather than by someone overriding the block.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, invoicePrice: 'higher', release: 'auto' },
    editable: ['followUp', 'release'],
    checks: [
      { label: 'The price block is removed at its cause', hint: 'Automatic release only deletes reasons that are no longer valid. What makes a price block invalid?', test: (r) => r.steps.some((s) => s.title.startsWith('Purchase order price changed')) },
      { label: 'Released automatically', hint: 'Keep automatic release.', test: (r) => r.steps.some((s) => s.title.startsWith('Automatic release: every')) },
      { label: 'The supplier is paid', hint: 'The payment run pays only unblocked invoices.', test: (r) => r.facts.paid },
    ],
    learn: [SAP_DOCS.variances, SAP_DOCS.release],
  },
  {
    kind: 'case',
    id: 'p2p-short',
    group: P2P,
    level: 'Intermediate',
    title: 'Invoiced for 10, received 8',
    brief: 'The supplier invoiced all 10 units, but only 8 arrived; the other 2 are on the next truck. Get the invoice paid in full and the GR/IR clearing account back to zero, without anyone overriding the block.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, received: 8, release: 'auto' },
    editable: ['followUp', 'release'],
    checks: [
      { label: 'All 10 units are received', hint: 'Post the goods receipt for the rest.', test: (r) => r.facts.deliveredQty === 10 },
      { label: 'Released automatically and paid', hint: 'A later delivery makes the quantity block obsolete.', test: (r) => r.facts.paid && r.steps.some((s) => s.title.startsWith('Automatic release: every')) },
      { label: 'GR/IR is back to zero', hint: 'Goods and invoice must match in quantity and value.', test: grirZero },
    ],
    learn: [SAP_DOCS.variances, SAP_DOCS.release],
  },
  {
    kind: 'case',
    id: 'p2p-never',
    group: P2P,
    level: 'Advanced',
    title: 'Don’t pay for what never came',
    brief: 'The supplier invoiced 10 units, delivered 8 and says the other 2 will never ship. Pay only for the 8, leave nothing open in GR/IR, and let automatic release do the work.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, received: 8, release: 'auto' },
    editable: ['followUp', 'release'],
    checks: [
      { label: 'The supplier is paid 400, not 500', hint: 'Reduce what is owed for the 2 missing units.', test: (r) => r.facts.paid && (r.balances.Bank ?? 0) === -400 },
      { label: 'Released automatically', hint: 'A credit memo also makes a quantity block obsolete.', test: (r) => r.steps.some((s) => s.title.startsWith('Automatic release: every')) },
      { label: 'GR/IR is back to zero', hint: 'The undelivered value has to leave GR/IR.', test: grirZero },
    ],
    learn: [SAP_DOCS.release],
  },
  {
    kind: 'case',
    id: 'p2p-early',
    group: P2P,
    level: 'Intermediate',
    title: 'The invoice arrived before the goods',
    brief: 'The invoice for 10 units at the agreed price arrived before anything was received, so it is blocked. The goods arrive the next day. Get it paid with GR/IR at zero.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, received: 0, release: 'none' },
    editable: ['followUp', 'release'],
    checks: [
      { label: 'The goods are received', hint: 'Post the goods receipt.', test: (r) => r.facts.deliveredQty === 10 },
      { label: 'The invoice is paid', hint: 'Somebody, or something, has to release it.', test: (r) => r.facts.paid },
      { label: 'GR/IR is back to zero', hint: 'The receipt clears what the invoice put in GR/IR.', test: grirZero },
    ],
    learn: [SAP_DOCS.variances],
  },
  {
    kind: 'case',
    id: 'p2p-standard',
    group: P2P,
    level: 'Advanced',
    title: 'Where does the price difference go?',
    brief: 'All 10 units arrived, and the invoice is 5 a unit above the PO price. The controller wants the difference visible on its own account, not hidden in the stock value. Choose the valuation that does that, and get the invoice paid by an authorised manual release.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, invoicePrice: 'higher', release: 'none' },
    editable: ['valuation', 'release'],
    checks: [
      { label: 'The variance posts to price differences', hint: 'With a moving average price it goes to the stock account; with a standard price it goes to a price difference account.', test: (r) => (r.balances['Price differences'] ?? 0) === 50 },
      { label: 'Stock keeps the PO value', hint: 'Only standard price leaves the stock value unchanged.', test: (r) => (r.balances.Inventory ?? 0) === 500 },
      { label: 'The supplier is paid', hint: 'A manual release accepts the variance.', test: (r) => r.facts.paid },
    ],
    learn: [SAP_DOCS.variances],
  },
  {
    kind: 'case',
    id: 'p2p-dispute',
    group: P2P,
    level: 'Advanced',
    title: 'A manual block on top of a variance',
    brief: 'The invoice was 5 a unit too high and the clerk also set a manual payment block while it was disputed. The PO price has since been corrected, yet automatic release does nothing. The dispute is now settled: get the invoice paid.',
    process: 'p2p',
    start: { ...DEFAULT_P2P, invoicePrice: 'higher', followUp: 'poPrice', manualBlock: true, release: 'auto' },
    editable: ['release'],
    checks: [
      { label: 'The invoice is released', hint: 'Invoices with a manual header block are not released automatically.', test: (r) => r.facts.released },
      { label: 'The supplier is paid', hint: 'Release it manually.', test: (r) => r.facts.paid },
    ],
    learn: [SAP_DOCS.release],
  },
  {
    kind: 'question',
    id: 'q-postings',
    group: O2C,
    level: 'Beginner',
    title: 'Which steps post to accounting?',
    question: 'In order to cash for a stocked material, which steps create accounting entries?',
    options: ['Sales order, delivery and billing', 'Goods issue, billing and incoming payment', 'Only billing', 'Every step, from the sales order on'],
    answer: 1,
    explain: 'The sales order and the delivery post nothing. Goods issue posts cost of goods sold against stock, billing posts the receivable against revenue, and the payment posts bank against the receivable.',
    learn: [SAP_DOCS.postings],
  },
  {
    kind: 'question',
    id: 'q-credit-app',
    group: O2C,
    level: 'Beginner',
    title: 'Who releases a credit block?',
    question: 'An order is blocked by the credit check. Who usually decides it, and where?',
    options: ['The sales representative, by changing the order', 'A credit analyst, in Manage Documented Credit Decisions', 'The warehouse, by posting goods issue', 'Nobody: it releases itself overnight'],
    answer: 1,
    explain: 'A blocked order creates a credit case that is assigned to a credit analyst, who releases, rejects or rechecks it in the Manage Documented Credit Decisions app.',
    learn: [SAP_DOCS.credit],
  },
  {
    kind: 'question',
    id: 'q-three-way',
    group: P2P,
    level: 'Beginner',
    title: 'Three-way match',
    question: 'Which three documents are compared before a supplier invoice is approved for payment?',
    options: ['Requisition, purchase order and invoice', 'Purchase order, goods receipt and invoice', 'Goods receipt, invoice and payment', 'Contract, purchase order and invoice'],
    answer: 1,
    explain: 'The purchase order, the goods receipt and the invoice must agree: quantity is checked at goods receipt and price at invoice verification.',
    learn: [SAP_DOCS.p2p],
  },
  {
    kind: 'question',
    id: 'q-tolerance',
    group: P2P,
    level: 'Intermediate',
    title: 'Above the tolerance',
    question: 'An invoice’s price variance is above the upper tolerance limit. What happens?',
    options: ['The invoice cannot be posted', 'It posts, and only the variance item is blocked', 'It posts, and the whole invoice is blocked for payment', 'It posts, and the variance is written off automatically'],
    answer: 2,
    explain: 'Above the upper limit a message is issued, the invoice can still be posted, and it is automatically blocked for payment. The block applies to the whole invoice, not just the item with the variance.',
    learn: [SAP_DOCS.variances],
  },
  {
    kind: 'question',
    id: 'q-ai-sales',
    group: AI,
    level: 'Beginner',
    title: 'AI in an incomplete sales order',
    question: 'Which SAP Business AI feature, named by SAP Learning for S/4HANA Cloud Public Edition sales, helps with incomplete sales orders?',
    options: ['Smart summarization of object pages', 'Streamlined sales order completion with recommendations', 'Guided buying', 'Invoice object recommendations'],
    answer: 1,
    explain: 'It uses historical data and machine learning to suggest values for missing fields in incomplete sales orders. Guided buying and invoice object recommendations are procurement scenarios.',
    learn: [SAP_DOCS.aiSales],
  },
  {
    kind: 'question',
    id: 'q-agent-release',
    group: AI,
    level: 'Advanced',
    title: 'An agent and blocked invoices',
    question: 'You are building an agent that helps accounts payable with blocked invoices. Which design keeps control where it belongs?',
    options: [
      'Give the agent a user that can delete every blocking reason, so it can release invoices itself',
      'Let the agent read the invoice, PO and goods receipt, explain the block and propose an action, and leave the release to an authorised person',
      'Have the agent change PO prices to match invoices, so automatic release does the rest',
      'Turn off tolerance checks so fewer invoices are blocked',
    ],
    answer: 1,
    explain: 'This is pyclan’s suggestion, not an SAP feature. Releasing a block accepts a variance and moves money, so it stays with an authorised person; SAP already controls who may delete blocking reasons with authorization objects. An agent that explains and proposes saves the reading work without taking the decision.',
    learn: [SAP_DOCS.release],
  },
]
