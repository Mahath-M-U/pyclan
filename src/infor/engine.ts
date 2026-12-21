import type { DocLink } from '../explorer/types'
import { LN_DOCS } from './docs'

/**
 * A small model of two Infor LN order procedures, sales and purchase. It
 * follows Infor's LN documentation: which steps are mandatory, which
 * sessions run them, what blocks an order, how purchase invoices are
 * matched and approved, and where Financials gets involved. Configuration
 * that varies by company is simplified, and each simplification is labelled.
 */

export type ProcessId = 'o2c' | 'p2p'

export interface O2CSettings {
  item: 'inventory' | 'noninventory'
  confirmation: 'notUsed' | 'confirmed' | 'waiting'
  credit: 'within' | 'over'
  release: 'none' | 'soft' | 'firm'
  releasedBy: 'you' | 'controller'
  customerPaid: boolean
  invoicing: 'released' | 'notReleased'
  processDelivered: boolean
}

export interface P2PSettings {
  receipt: 'full' | 'partial' | 'none'
  invoicePrice: 'same' | 'within' | 'over'
  priceApproved: boolean
  paymentApproval: 'notRequired' | 'required'
  authorized: boolean
  selected: boolean
  processDelivered: boolean
}

export type StepStatus = 'done' | 'blocked' | 'stopped' | 'skipped' | 'info'

export interface ProcessStep {
  title: string
  role: string
  /** The LN session, as named in Infor's documentation. */
  session?: string
  status: StepStatus
  why: string
  doc?: DocLink
  simplified?: string
}

export interface Integration {
  step: string
  what: string
}

export interface ProcessResult {
  process: ProcessId
  steps: ProcessStep[]
  /** What reaches Financials, and from which step. */
  integrations: Integration[]
  outcome: 'complete' | 'open' | 'blocked' | 'stopped'
  summary: string
  facts: {
    approved: boolean
    shipped: boolean
    invoicePosted: boolean
    invoiceApproved: boolean
    selectedForPayment: boolean
    history: boolean
    blockedAt: string | null
  }
}

export const DEFAULT_O2C: O2CSettings = {
  item: 'inventory',
  confirmation: 'notUsed',
  credit: 'within',
  release: 'none',
  releasedBy: 'controller',
  customerPaid: false,
  invoicing: 'released',
  processDelivered: true,
}

export const DEFAULT_P2P: P2PSettings = {
  receipt: 'full',
  invoicePrice: 'same',
  priceApproved: false,
  paymentApproval: 'notRequired',
  authorized: false,
  selected: true,
  processDelivered: true,
}

const MAPPING = 'Which ledger accounts and dimensions it posts to is decided by your company’s integration mapping scheme, so this page does not show accounts.'

export function runO2C(s: O2CSettings): ProcessResult {
  const steps: ProcessStep[] = []
  const integrations: Integration[] = []
  const facts: ProcessResult['facts'] = { approved: false, shipped: false, invoicePosted: false, invoiceApproved: false, selectedForPayment: false, history: false, blockedAt: null }
  const D = LN_DOCS
  const stop = (outcome: ProcessResult['outcome'], summary: string): ProcessResult => ({ process: 'o2c', steps, integrations, outcome, summary, facts })

  steps.push({ title: 'Create the sales order', role: 'Sales', session: 'Sales Order (tdsls4100m900)', status: 'done', why: 'Orders can also come from contracts, quotations or EDI, or be copied from another order.', doc: D.salesProcedure })

  const creditOver = s.credit === 'over'
  if (creditOver) {
    facts.blockedAt = 'creation'
    steps.push({
      title: 'Order is blocked: credit',
      role: 'LN',
      status: 'blocked',
      why: 'The open order balance exceeds the customer’s credit limit, so LN puts the order on hold with a credit hold reason.',
      doc: D.blocking,
      simplified: 'Where the block applies is set per order type (“Block As of Activity”). Here it applies when the order is created and again at release to Warehousing.',
    })
    if (s.release === 'none') return stop('blocked', 'The order is on credit hold and nobody has released it.')
    if (s.releasedBy === 'you') {
      steps.push({ title: 'Try to release the credit hold', role: 'You', session: 'Blocked Sales Order (Lines) (tdsls4520m000)', status: 'blocked', why: 'Your Sales User Profile (tdsls0139m000) does not have “Can Release Credit Held Orders”, so you cannot release it.', doc: D.blocking, simplified: 'Whether a user may release is a setting in each company; here you lack it.' })
      return stop('blocked', 'You are not allowed to release credit-held orders. Someone with that authority must do it.')
    }
    steps.push({
      title: `${s.release === 'soft' ? 'Soft' : 'Firm'} release of the credit hold`,
      role: 'Credit controller',
      session: 'Blocked Sales Order (Lines) (tdsls4520m000)',
      status: 'done',
      why: s.release === 'soft' ? 'A soft release lets the order continue, but LN blocks it again at the next phase if the credit criteria still apply.' : 'A firm release does not block the order again for the same credit reason.',
      doc: D.blocking,
    })
  }

  if (s.confirmation === 'waiting') {
    steps.push({ title: 'Wait for the customer to confirm', role: 'Customer', status: 'stopped', why: 'Use Confirmation is set in the order terms, so the customer must confirm the goods before the order can be approved.', doc: D.salesProcedure })
    return stop('stopped', 'The order waits for the customer’s confirmation before it can be approved.')
  }
  if (s.confirmation === 'confirmed') steps.push({ title: 'Customer confirms the goods', role: 'Customer', status: 'done', why: 'Use Confirmation is set, and the customer has confirmed.', doc: D.salesProcedure })

  steps.push({ title: 'Approve the sales order', role: 'Sales', session: 'Approve Sales Orders (tdsls4211m000)', status: 'done', why: 'Approval is a mandatory step in the sales order procedure.', doc: D.salesProcedure })
  facts.approved = true
  steps.push({ title: 'Print the acknowledgement (optional)', role: 'Sales', session: 'Print Sales Order Acknowledgements/RMAs (tdsls4401m000)', status: 'info', why: 'Optional. After printing, the order can still be changed.', doc: D.salesProcedure })

  if (s.item === 'inventory') {
    if (creditOver && s.release === 'soft' && !s.customerPaid) {
      facts.blockedAt = 'release to Warehousing'
      steps.push({ title: 'Release to Warehousing: blocked again', role: 'LN', session: 'Release Sales Orders to Warehousing (tdsls4246m000)', status: 'blocked', why: 'It was a soft release and the customer is still over the credit limit, so LN blocks the order again at this phase.', doc: D.blocking })
      return stop('blocked', 'The soft release did not last: the order is blocked again at release to Warehousing.')
    }
    steps.push({ title: 'Release to Warehousing', role: 'Sales', session: 'Release Sales Orders to Warehousing (tdsls4246m000)', status: 'done', why: 'Tells the warehouse what to ship and creates a warehousing order (whinh2100m000). The order type must be linked to a warehousing order type.', doc: D.salesProcedure })
    steps.push({ title: 'Ship and confirm the shipment', role: 'Warehouse', status: 'done', why: 'Confirmed shipments are reported back to Sales (Sales Order Actual Delivery Lines, tdsls4106m000).', doc: D.salesProcedure })
    integrations.push({ step: 'Shipment from the warehouse (a warehouse issue)', what: `An integration transaction for Financials. ${MAPPING}` })
  } else {
    steps.push({ title: 'Release to Warehousing', role: 'Sales', status: 'skipped', why: 'A noninventory item is not released to Warehousing. Direct deliveries are never released to Warehousing either.', doc: D.salesProcedure })
    steps.push({ title: 'Record the delivery in Sales', role: 'Sales', session: 'Sales Deliveries (tdsls4101m200)', status: 'done', why: 'Deliveries of items not released to Warehousing are recorded in Sales.', doc: D.salesProcedure })
  }
  facts.shipped = true

  if (s.invoicing === 'notReleased') {
    steps.push({ title: 'Release to Invoicing', role: 'Sales', session: 'Release Sales Orders/Schedules to Invoicing (tdsls4247m000)', status: 'stopped', why: 'Not done yet, so the invoicing batch has nothing to process: it takes only lines that are Confirmed in Invoicing.', doc: D.salesProcedure })
    return stop('open', 'Delivered, but not released to Invoicing, so no invoice exists yet.')
  }
  steps.push({ title: 'Release to Invoicing', role: 'Sales', session: 'Release Sales Orders/Schedules to Invoicing (tdsls4247m000)', status: 'done', why: 'The invoicing data becomes “Confirmed in Invoicing” and the invoice line “Released in Sales”.', doc: D.salesProcedure })
  steps.push({ title: 'Create an invoicing batch, then compose, print and post', role: 'Invoicing', session: 'Compose/Print/Post Invoices (cisli2200m000)', status: 'done', why: 'The invoicing data becomes “Posted in Invoicing” and the sales line “Invoiced in Sales”.', doc: D.salesProcedure })
  facts.invoicePosted = true
  integrations.push({ step: 'Posting the sales invoice', what: `The invoice is posted from Invoicing towards Financials. ${MAPPING}` })

  if (s.processDelivered) {
    steps.push({ title: 'Process delivered orders', role: 'Sales', session: 'Process Delivered Sales Orders (tdsls4223m000)', status: 'done', why: 'Moves finished orders from the regular database to the history database.', doc: D.salesProcedure })
    facts.history = true
    return stop('complete', 'Sales order complete: approved, delivered, invoiced and moved to history.')
  }
  return stop('open', 'Invoiced, but the order has not been processed to history yet.')
}

export function runP2P(s: P2PSettings): ProcessResult {
  const steps: ProcessStep[] = []
  const integrations: Integration[] = []
  const facts: ProcessResult['facts'] = { approved: false, shipped: false, invoicePosted: false, invoiceApproved: false, selectedForPayment: false, history: false, blockedAt: null }
  const D = LN_DOCS
  const stop = (outcome: ProcessResult['outcome'], summary: string): ProcessResult => ({ process: 'p2p', steps, integrations, outcome, summary, facts })

  steps.push({ title: 'Create the purchase order', role: 'Buyer', session: 'Purchase Order (tdpur4100m900)', status: 'done', why: 'Created manually, by copying, or automatically, for example from planning.', doc: D.purchaseProcedure })
  steps.push({ title: 'Approve the purchase order', role: 'Buyer', status: 'done', why: 'Approval is a mandatory step in the purchase order procedure.', doc: D.purchaseProcedure })
  facts.approved = true
  steps.push({ title: 'Print the purchase order', role: 'Buyer', session: 'Print Purchase Orders (tdpur4401m000)', status: 'info', why: 'Mandatory only if you send the order to the supplier by mail or EDI.', doc: D.purchaseProcedure })
  steps.push({ title: 'Release to Warehousing', role: 'Buyer', session: 'Release Purchase Orders to Warehousing (tdpur4246m000)', status: 'done', why: 'The warehouse now knows which goods to expect.', doc: D.purchaseProcedure })

  if (s.receipt === 'none') {
    steps.push({ title: 'Receive the goods', role: 'Warehouse', session: 'Purchase Receipts (tdpur4106m000)', status: 'stopped', why: 'Nothing has arrived yet.', doc: D.purchaseProcedure })
  } else {
    steps.push({ title: s.receipt === 'full' ? 'Receive all 10 units' : 'Receive 8 of 10 units', role: 'Warehouse', session: 'Purchase Receipts (tdpur4106m000)', status: 'done', why: 'Goods released to Warehousing go through its inbound and inspection procedures.', doc: D.purchaseProcedure })
    facts.shipped = true
    integrations.push({ step: 'Receipt into the warehouse', what: `Assumed to create an integration transaction for Financials: Infor’s overview gives a warehouse issue as its example, and this page assumes receipts work the same way. ${MAPPING}` })
  }

  steps.push({ title: 'Register the supplier invoice', role: 'Accounts payable', session: 'Purchase Invoice Entry (tfacp2600m000)', status: 'done', why: 'The invoice is for all 10 units.', doc: D.matchApprove })

  if (s.receipt !== 'full') {
    steps.push({
      title: 'Match the invoice to receipts',
      role: 'Accounts payable',
      status: 'blocked',
      why: s.receipt === 'none' ? 'There is no receipt to match the invoice lines to.' : 'Only 8 units were received, so part of the invoice amount stays unassigned. An invoice is approved once its unassigned amount is zero or within tolerance.',
      doc: D.matchApprove,
      simplified: 'This company matches invoices to receipts (Automatic Match Procedure in ACP Parameters, tfacp0100m000). Matching to orders works differently.',
    })
    return stop('blocked', 'The invoice cannot be fully matched, so it cannot be approved yet.')
  }

  if (s.invoicePrice === 'over') {
    steps.push({ title: 'Match the invoice to receipts', role: 'Accounts payable', session: 'Match/Approve Purchase Invoices by Range (tfacp2280m000)', status: 'done', why: 'Quantities match the receipt, but the price is higher than the order price by more than the tolerance.', doc: D.matchApprove, simplified: 'Tolerances are set in Automatic Matching Settings by Invoice-from BP (tfacp0107m000) or ACP Parameters (tfacp0100m000).' })
    if (!s.priceApproved) {
      steps.push({ title: 'Approve the price difference', role: 'Authorized employee', status: 'blocked', why: 'Because the difference exceeds tolerance, an authorized employee must approve the price difference before the invoice can be approved.', doc: D.matchApprove })
      return stop('blocked', 'The invoice waits for an authorized employee to approve the price difference.')
    }
    steps.push({ title: 'Approve the price difference', role: 'Authorized employee', status: 'done', why: 'The difference is approved, so the invoice can now be approved.', doc: D.matchApprove })
  } else {
    steps.push({ title: 'Match the invoice to receipts', role: 'Accounts payable', session: 'Match/Approve Purchase Invoices by Range (tfacp2280m000)', status: 'done', why: s.invoicePrice === 'same' ? 'Quantity, unit price and amount agree with the receipt.' : 'There is a price difference, but within tolerance, so the lines still match.', doc: D.matchApprove })
  }

  steps.push({ title: 'Approve the invoice', role: 'Accounts payable', session: 'Process Purchase Invoices (tfacp2107m000)', status: 'done', why: 'The invoice gets the status Approved, and General Ledger entries are created.', doc: D.matchApprove })
  facts.invoiceApproved = true
  facts.invoicePosted = true
  integrations.push({ step: 'Approving the purchase invoice', what: 'General Ledger entries are created on approval, using the ledger accounts your setup defines.' })

  if (s.paymentApproval === 'required') {
    if (!s.authorized) {
      steps.push({ title: 'Authorize for payment', role: 'Authorized user', session: 'Authorize Purchase Invoices (tfacp1142m000)', status: 'blocked', why: 'This company requires payment approval (a setting in ACP Parameters), and nobody has authorized the invoice. Only payment-approved invoices can be selected for payment.', doc: D.matchApprove })
      return stop('blocked', 'Approved, but not authorized for payment, so it cannot be paid.')
    }
    steps.push({ title: 'Authorize for payment', role: 'Authorized user', session: 'Authorize Purchase Invoices (tfacp1142m000)', status: 'done', why: 'The invoice is approved for payment.', doc: D.matchApprove })
  }

  if (!s.selected) {
    steps.push({ title: 'Select the invoice for payment', role: 'Cash management', session: 'Select Invoices for Payment (tfcmg1220m000)', status: 'stopped', why: 'Not selected yet.', doc: D.matchApprove })
    return stop('open', 'Approved and ready, but not yet selected for payment.')
  }
  steps.push({ title: 'Select the invoice for payment', role: 'Cash management', session: 'Select Invoices for Payment (tfcmg1220m000)', status: 'done', why: 'The invoice goes into the next payment.', doc: D.matchApprove, simplified: 'The payment run itself, after selection, is not modelled.' })
  facts.selectedForPayment = true

  if (s.processDelivered) {
    steps.push({ title: 'Process delivered purchase orders', role: 'Buyer', session: 'Process Delivered Purchase Orders (tdpur4223m000)', status: 'done', why: 'All purchase orders must be processed in this session when they are finished.', doc: D.purchaseProcedure })
    facts.history = true
    return stop('complete', 'Purchase order complete: received, invoice matched and approved, selected for payment, and processed.')
  }
  return stop('open', 'Paid for, but the purchase order has not been processed yet.')
}

export function run(p: ProcessId, s: O2CSettings | P2PSettings): ProcessResult {
  return p === 'o2c' ? runO2C(s as O2CSettings) : runP2P(s as P2PSettings)
}
