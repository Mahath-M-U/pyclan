import { INFOR_AGENTS, INFOR_RELEASE, SAP_Q3 } from './platforms'

/**
 * Agents that SAP and Infor already sell, in our words from their own pages.
 * Both release them in steps, so what a customer can switch on depends on
 * the product, region and contract.
 */
export interface ReadyAgent {
  platform: 'sap' | 'infor'
  name: string
  does: string
  status: string
  url: string
  checked: string
}

const PHASED = 'General availability in phases'
const EARLY = 'SAP Early Adopter Care programme'
const LIMITED = 'Limited availability'
const OCTOBER = 'October 2026 release'

const sap = (name: string, does: string, status = PHASED): ReadyAgent => ({ platform: 'sap', name, does, status, url: SAP_Q3, checked: '2026-12-23' })
const infor = (name: string, does: string, status = OCTOBER): ReadyAgent => ({ platform: 'infor', name, does, status, url: status === LIMITED ? INFOR_AGENTS : INFOR_RELEASE, checked: '2026-12-23' })

export const READY = {
  sapRequisition: sap('Requisition Assistant', 'Turns free text or documents into purchase carts, compares catalogue offers and checks policies.'),
  sapSourcing: sap('Sourcing Assistant', 'Helps sourcing teams with supplier engagement. Novartis is running a pilot.', 'Customer pilot'),
  sapSupplier: sap('Supplier Management Assistant', 'Joins supplier data, finds suitable suppliers and watches financial, compliance and ESG risk.'),
  sapPurchasing: sap('Purchasing Assistant', 'Its Purchase Order Lifecycle Management Agent flags delivery risks on open orders and suggests next steps.'),
  sapInvoicing: sap('Invoicing Assistant', 'Reads invoices and runs the process from receipt to payment scheduling.'),
  sapPayable: sap('Accounts Payable Assistant', 'Answers payment inquiries and proposes how to clear open items.'),
  sapContract: sap('Procurement Contract Assistant', 'Reads contracts, watches their terms and advises on renewals.'),
  sapReceivable: sap('Accounts Receivable Assistant', 'Prepares collection calls, writes reminder emails and helps to solve disputes.'),
  sapSales: sap('Sales Operations Assistant', 'Creates orders from unstructured data and helps to solve billing, credit, delivery and supply blocks.'),
  sapClosing: sap('Financial Closing Assistant', 'Agents for journal entries, accruals, clearing, asset checks and KPI summaries.'),
  sapTreasury: sap('Cash and Treasury Assistant', 'Checks balances, forecasts cash flows and proposes transfers.'),
  sapTrade: sap('International Trade Assistant', 'Collects product data and classifies goods for shipping.', EARLY),
  sapManufacturing: sap('Manufacturing Assistant', 'Agents for order release, order progress, master data and workplace safety.'),
  sapDesign: sap('Product Design Assistant', 'Finds similar change records, drafts new ones and keeps product data and bills of material in order.'),
  sapAssets: sap('Asset Operations Assistant', 'Agents that create maintenance requests, plan the work and re-plan when conditions change.'),
  sapAccess: sap('AI-assisted access review', 'Recommends in SAP Cloud Identity Access Governance whether a user should keep an access right.', 'Generally available'),
  inforProcurement: infor('Procurement Agent (LN)', 'Evaluates suppliers and purchasing activity, flags risk and follows up with suppliers.'),
  inforPayable: infor('Accounts Payable Agent', 'Finds supplier invoices, open balances and payment batches.', LIMITED),
  inforMatch: infor('Invoice Match Agent', 'Links invoices to purchase orders and shows match exceptions. Part of Infor Financials and Supply Management.'),
  inforContract: infor('Contract Agent', 'Links contracts and their lines to projects, customers and terms.', LIMITED),
  inforSalesOrder: infor('Sales Order Agent (LN)', 'Watches orders, finds fulfilment risks and starts corrections.'),
  inforFinancials: infor('Financials Agent (LN)', 'Compiles analysis of financial performance and speeds up reporting.'),
  inforBank: infor('Bank Reconciliation Agent', 'Matches bank transactions and learns match rules. Part of Infor Financials and Supply Management.'),
  inforClose: infor('Period Close Agent', 'Releases and posts journals and closes periods for entities that are ready. Part of Infor Financials and Supply Management.'),
  inforSupply: infor('Supply Chain Agent (LN)', 'Adjusts planning decisions to demand, supply and stock.'),
  inforManufacturing: infor('Manufacturing Agent (LN)', 'Finds what holds back output, quality and delivery, and starts corrective action.'),
  inforQuality: infor('Quality Inspection Agent (LN)', 'Finds quality problems early and starts containment.'),
  inforNonConformance: infor('Non-Conformance Agent', 'Tracks non-conformance reports and traces the orders, claims and corrective actions behind them.', LIMITED),
  inforEngineering: infor('Engineering Agent (LN)', 'Turns engineering changes and product data into next steps.'),
  inforMasterData: infor('Master Data Agent', 'Checks master data and corrects inconsistencies before they spread.'),
} satisfies Record<string, ReadyAgent>
export type ReadyId = keyof typeof READY
