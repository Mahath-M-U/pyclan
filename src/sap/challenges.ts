import type { DocLink } from '../explorer/types'
import { SAP_DOCS } from './docs'
import { DEFAULT_MAKE, DEFAULT_O2C, DEFAULT_P2P, DEFAULT_R2R, DEFAULT_S2P } from './engine'
import type { MakeSettings, O2CSettings, P2PSettings, ProcessId, ProcessResult, R2RSettings, S2PSettings } from './engine'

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
  process: ProcessId
  start: O2CSettings | P2PSettings | S2PSettings | R2RSettings | MakeSettings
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
const S2P = 'Source to pay'
const R2R = 'Record to report'
const MAKE = 'Plan to produce'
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
    kind: 'case',
    id: 'o2c-short',
    group: O2C,
    level: 'Intermediate',
    title: 'The money is there, but the invoice is open',
    brief: 'A customer insists that they have paid, and still gets reminders. The bank account shows the money. Find out what happened to the payment and settle the invoice.',
    process: 'o2c',
    start: { ...DEFAULT_O2C, payment: 'unmatched' },
    editable: ['payment'],
    checks: [
      { label: 'All 1,000 have reached the bank', hint: 'Do not change what the customer paid.', test: (r) => (r.balances['Bank'] ?? 0) === 1000 },
      { label: 'Nothing is left in unassigned receipts', hint: 'Look for the choice in which somebody matches the payment.', test: (r) => r.steps.some((s) => s.at === 'difference') && Math.abs(r.balances['Unassigned receipts'] ?? 0) < 0.001 },
      { label: 'The receivable is cleared', hint: 'It clears when the payment is assigned to the invoice.', test: (r) => r.facts.paid && Math.abs(r.balances['Receivables (customer)'] ?? 0) < 0.001 },
    ],
    learn: [SAP_DOCS.paymentDifferences],
  },
  {
    kind: 'case',
    id: 's2p-contract',
    group: S2P,
    level: 'Beginner',
    title: 'Stop paying the list price',
    brief: 'A plant buys the same material every month at 55 a unit, although purchasing has agreed 48 with a supplier. Buy the next 10 units the way purchasing intended.',
    process: 's2p',
    start: { ...DEFAULT_S2P, start: 'offContract' },
    editable: ['start'],
    checks: [
      { label: 'The order refers to the contract', hint: 'The contract already exists. No new tender is needed.', test: (r) => !r.steps.some((s) => s.at === 'maverick' || s.at === 'rfq') && r.steps.some((s) => s.at === 'order') },
      { label: 'The supplier is paid 480', hint: '10 units at the contract price of 48.', test: (r) => r.facts.paid && r.balances['Bank'] === -480 },
    ],
    learn: [SAP_DOCS.contracts, SAP_DOCS.sourceList],
  },
  {
    kind: 'case',
    id: 's2p-used-up',
    group: S2P,
    level: 'Intermediate',
    title: 'The contract is used up, and the price is wrong',
    brief: 'An order was refused because the contract has only 5 units left. The supplier also still bills the old price. Get 10 units delivered at the contract price, and pay no more than was agreed.',
    process: 's2p',
    start: { ...DEFAULT_S2P, start: 'contract', callOff: 'over', invoice: 'oldPrice' },
    editable: ['callOff', 'invoice'],
    checks: [
      { label: 'The target was raised with the supplier', hint: 'The order needs 5 units more than the contract has left.', test: (r) => r.steps.some((s) => s.title.startsWith('Target raised')) },
      { label: 'The supplier billed too much and credited it', hint: 'The wrong invoice is a fact. Settle it with a credit memo.', test: (r) => r.steps.some((s) => s.at === 'dispute') },
      { label: '480 is paid and GR/IR is zero', hint: 'Both problems have to be solved.', test: (r) => r.facts.paid && r.balances['Bank'] === -480 && grirZero(r) },
    ],
    learn: [SAP_DOCS.contracts, SAP_DOCS.variances],
  },
  {
    kind: 'question',
    id: 's2p-match',
    group: S2P,
    level: 'Intermediate',
    title: 'What the match cannot see',
    question: 'Someone orders outside the contract at 55 instead of 48, and the supplier bills 55. What does the three-way match do?',
    options: ['It blocks the invoice, because the contract price is lower', 'It passes: order, receipt and invoice agree with each other', 'It changes the order to the contract price'],
    answer: 1,
    explain: 'The match compares the invoice with the purchase order and the receipt. If the order itself carries the wrong price, all three agree. Buying outside a contract has to be prevented when the order is created, for example with a source list.',
    learn: [SAP_DOCS.sourceList],
  },
  {
    kind: 'case',
    id: 'r2r-close',
    group: R2R,
    level: 'Beginner',
    title: 'Close the month',
    brief: 'It is the last evening of the close, and the checks still fail. Solve what is open so that the period can be closed.',
    process: 'r2r',
    start: { ...DEFAULT_R2R, bank: 'unmatched', depreciation: 'error' },
    editable: ['bank', 'depreciation'],
    checks: [
      { label: 'Bank clearing is zero', hint: 'The bank’s text was unclear, so somebody has to assign the item.', test: (r) => r.steps.some((s) => s.title === 'Item assigned by hand') && Math.abs(r.balances['Bank clearing'] ?? 0) < 0.001 },
      { label: 'Depreciation is posted after the error', hint: 'Correct the cost centre and repeat the run.', test: (r) => r.steps.some((s) => s.at === 'assetError') && r.balances['Depreciation expense'] === 250 },
      { label: 'The period is closed', hint: 'It closes when no check is open.', test: (r) => r.steps.some((s) => s.title === 'Period closed') },
    ],
    learn: [SAP_DOCS.bankStatement, SAP_DOCS.depreciation],
  },
  {
    kind: 'case',
    id: 'r2r-twice',
    group: R2R,
    level: 'Intermediate',
    title: 'Electricity costs twice as much',
    brief: 'A manager asks why electricity has doubled. Last month 300 was accrued, and the bill of 310 has now arrived. Correct the process so that the cost is right.',
    process: 'r2r',
    start: { ...DEFAULT_R2R, accrual: 'forgotten' },
    editable: ['accrual'],
    checks: [
      { label: 'The estimate was in the books at month end', hint: 'Without an accrual the month would show too little cost.', test: (r) => r.steps.some((s) => s.at === 'accrual') },
      { label: 'No accrued liability is left', hint: 'The accrual has to be reversed on the first day.', test: (r) => Math.abs(r.balances['Accrued liabilities'] ?? 0) < 0.001 },
      { label: 'Rent and electricity cost 1,510 together', hint: '1,200 rent and 310 electricity.', test: (r) => r.balances['Operating expenses'] === 1510 },
    ],
    learn: [SAP_DOCS.accruals],
  },
  {
    kind: 'case',
    id: 'r2r-group',
    group: R2R,
    level: 'Advanced',
    title: 'A group that sells to itself',
    brief: 'Two companies of the group traded goods for 500, but the partner shows only 450. Get the two sides to agree and release group statements that show no sale inside the group.',
    process: 'r2r',
    start: { ...DEFAULT_R2R, intercompany: 'difference' },
    editable: ['intercompany', 'group'],
    checks: [
      { label: 'The partner corrected its side', hint: 'Your own figure is right, so do not change it.', test: (r) => r.steps.some((s) => s.title === 'Sister company posts the missing line') },
      { label: 'The sale is eliminated in the group', hint: 'Switch on the consolidation.', test: (r) => r.balances['Group: revenue eliminated'] === 500 },
      { label: 'The books of your company still show the sale', hint: 'Eliminations are posted at group level only.', test: (r) => r.balances['Intercompany revenue'] === -500 },
    ],
    learn: [SAP_DOCS.intercompany, SAP_DOCS.consolidation],
  },
  {
    kind: 'question',
    id: 'r2r-reverse',
    group: R2R,
    level: 'Beginner',
    title: 'A wrong entry that has been posted',
    question: 'An accountant posted rent to an asset account and notices it an hour later. What is the right way to correct it?',
    options: ['Change the account in the posted entry', 'Delete the entry and post it again', 'Reverse the entry, then post a correct one'],
    answer: 2,
    explain: 'A posted entry stays as it is. A reversal posts the opposite lines and names a reason, and the correct entry gets its own number. An auditor can follow all three.',
    learn: [SAP_DOCS.r2r],
  },
  {
    kind: 'case',
    id: 'plan-missing',
    group: MAKE,
    level: 'Beginner',
    title: 'Forty screens are missing',
    brief: '100 laptops should be made today, but only 60 screens are there. The other 40 come next week. Sales would be glad about any laptop this week. Get as many as possible into stock.',
    process: 'plan',
    start: { ...DEFAULT_MAKE, screens: 'late' },
    editable: ['screens'],
    checks: [
      { label: 'The shortage was found before the release', hint: 'The delivery does not come sooner because you wish it. Work with the 60 that are there.', test: (r) => r.steps.some((s) => s.at === 'missing' && s.status === 'blocked') },
      { label: '60 laptops are in stock', hint: 'An order for 60 has all its parts.', test: (r) => r.facts.deliveredQty === 60 },
      { label: 'The other 40 are not forgotten', hint: 'They need an order of their own.', test: (r) => r.documents.some((d) => d.type === 'Planned order' && d.note.startsWith('40')) },
    ],
    learn: [SAP_DOCS.missingParts],
  },
  {
    kind: 'case',
    id: 'plan-cheap',
    group: MAKE,
    level: 'Advanced',
    title: 'An order that was too cheap',
    brief: 'A controller is surprised: the order for 100 laptops cost 250 less than planned, although nobody saved anything. At the same time the stock shows five batteries that nobody can find. Correct the cause, so that stock and costs are right.',
    process: 'plan',
    start: { ...DEFAULT_MAKE, issue: 'backflushError' },
    editable: ['issue', 'finish'],
    checks: [
      { label: 'The failed posting was repeated', hint: 'Automatic goods issues that fail wait in a list. Look there first.', test: (r) => r.steps.some((s) => s.at === 'cogi' && s.status === 'done') },
      { label: 'All parts are charged to the order', hint: '100 sets at 460.', test: (r) => r.balances['Material consumption'] === 46000 },
      { label: 'The order is settled without a variance', hint: 'Complete and settle it after the correction.', test: (r) => r.outcome === 'complete' && !r.balances['Production variance'] },
    ],
    learn: [SAP_DOCS.issueParts, SAP_DOCS.settleOrder],
  },
  {
    kind: 'question',
    id: 'plan-bom',
    group: MAKE,
    level: 'Intermediate',
    title: 'A new board, and an order from yesterday',
    question: 'Engineering replaced a part in the bill of materials. A production order created yesterday has not been started. What does the order do?',
    options: ['It takes the new part by itself', 'It keeps the old part, until somebody lets it read the master data again', 'It is deleted, and planning creates a new one'],
    answer: 1,
    explain: 'The order works with its own copy of the bill of materials. Reading the master data again is possible as long as nothing was issued and nothing confirmed.',
    learn: [SAP_DOCS.masterData],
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
