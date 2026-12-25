import type { DocLink } from '../explorer/types'

const LN = 'https://docs.infor.com/ln'

/** Infor's own documentation pages that this explorer follows, plus one outside source for history. */
export const LN_DOCS = {
  salesProcedure: { label: 'Infor LN: Sales order procedure', url: `${LN}/10.8/en-us/lnolh/salessoug/tdom000055.html` },
  blocking: { label: 'Infor LN: Blocking sales orders', url: `${LN}/10.8/en-us/lnolh/salessoug/tdomsls09410.html` },
  purchaseProcedure: { label: 'Infor LN: Purchase order procedure', url: `${LN}/10.8/en-us/lnolh/procpoug/tdom000040.html` },
  matchApprove: { label: 'Infor LN: Match and approve purchase invoices', url: `${LN}/10.6/en-us/lnolh/help/tf/onlinemanual/000106.html` },
  finIntegration: { label: 'Infor LN: Financial integrations overview', url: `${LN}/10.8/en-us/lnolh/tfgldug/tfint400000.html` },

  // Sales exceptions and receivables
  salesBackorders: { label: 'Infor LN: Sales backorders', url: `${LN}/10.4/en-us/lnolh/help/td/onlinemanual/000121.html` },
  directDelivery: { label: 'Infor LN: Direct delivery', url: `${LN}/10.3/en-us/lnolh/help/td/onlinemanual/000417.html` },
  salesReturns: { label: 'Infor LN: Return sales orders', url: `${LN}/2024.x/en-us/lnloca/lpbrasaiug/gvu1594969200087.html` },
  creditControl: { label: 'Infor LN: Credit control and reminders', url: `${LN}/2026.x/en-us/lnolh/tfacrug/tfom000025.html` },
  badDebts: { label: 'Infor LN: Writing off debts that cannot be collected', url: `${LN}/10.6/en-us/lnolh/help/tf/onlinemanual/000607.html` },

  // Purchase exceptions and payables
  requisitions: { label: 'Infor LN: Converting purchase requisitions', url: `${LN}/10.7/en-us/lnolh/help/td/onlinemanual/000023.html` },
  receiptTolerance: { label: 'Infor LN: Quantity tolerances on warehousing orders', url: `${LN}/10.6/en-us/lnolh/help/wh/inh/whinh2100m100.html` },
  inspections: { label: 'Infor LN: Warehouse inspections', url: `${LN}/10.5/en-us/lnolh/help/wh/onlinemanual/000455.html` },
  purchaseReturns: { label: 'Infor LN: Purchase returns', url: `${LN}/2025.x/en-us/lnolh/procpoug/tdom000008.html` },
  duplicates: { label: 'Infor LN: Duplicate Invoices (tfacp2504m000)', url: `${LN}/10.6/en-us/lnolh/help/tf/acp/tfacp2504m000.html` },
  payments: { label: 'Infor LN: Payment procedure', url: `${LN}/10.8/en-us/lnolh/tfcmgug/tfom000573.html` },
  bankStatements: { label: 'Infor LN: Electronic bank statements', url: `${LN}/2023.x/en-us/lnolh/tfcmgug/tfom000196.html` },

  // Sourcing
  rfq: { label: 'Infor LN: Request for quotation procedure', url: `${LN}/10.7.in/en-us/lnolh/help/td/onlinemanual/000092.html` },
  contracts: { label: 'Infor LN: Purchase contracts', url: `${LN}/10.4/en-us/lnolh/help/td/onlinemanual/000067.html` },

  // Production
  planning: { label: 'Infor LN: Generate Order Planning (cprrp1210m000)', url: `${LN}/10.6/en-us/lnolh/help/cp/rrp/cprrp1210m000.html` },
  transferPlanning: { label: 'Infor LN: Transfer Order Planning (cppat1210m000)', url: `${LN}/2026.x/en-us/lnolh/cpolh/help/cp/pat/cppat1210m000.html` },
  production: { label: 'Infor LN: Production orders', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000001.html` },
  newOrder: { label: 'Infor LN: Processing production orders', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000004.html` },
  orderStatus: { label: 'Infor LN: Production order status', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000002.html` },
  releaseProduction: { label: 'Infor LN: Releasing production orders', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000096.html` },
  materialIssue: { label: 'Infor LN: Overview of material issue', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000044.html` },
  reportOperations: { label: 'Infor LN: Reporting operations as completed', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000059.html` },
  reportOrders: { label: 'Infor LN: Reporting production orders as completed', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000060.html` },
  quarantine: { label: 'Infor LN: Put away to quarantine in Manufacturing', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000920.html` },
  productionWarehouse: { label: 'Infor LN: Job shop and warehousing', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000051.html` },
  financeOfProduction: { label: 'Infor LN: Job shop and finance', url: `${LN}/2026.x/en-us/lnolh/timanufactug/tiom000049.html` },
  closeProduction: { label: 'Infor LN: Closing production orders', url: `${LN}/10.6/en-us/lnolh/help/ti/onlinemanual/000647.html` },

  // Ownership, rebates and tax
  consignment: { label: 'Infor LN: Consignment (not owned) inventory', url: `${LN}/2025.x/en-us/lnolh/crossvmiug/whom000330.html` },
  rebates: { label: 'Infor LN: Calculating commissions and rebates', url: `${LN}/2024.x/en-us/lnolh/salescmsug/tdom000409.html` },
  taxDeclaration: { label: 'Infor LN: Setting up a tax declaration', url: `${LN}/2026.x/en-us/lnolh/comtaxug/tcom000137a.html` },

  // Ledger and period close
  integrationTransactions: { label: 'Infor LN: Integration transactions and their errors', url: `${LN}/10.7/en-us/lnolh/help/tf/integrations/400012.html` },
  reversals: { label: 'Infor LN: Reversing journal entries', url: `${LN}/10.6/en-us/lnolh/help/tf/onlinemanual/000480.html` },
  grni: { label: 'Infor LN: Goods received, not invoiced', url: `${LN}/10.3/en-us/lnolh/help/tf/integrations/400036.html` },
  depreciation: { label: 'Infor LN: Depreciation of fixed assets', url: `${LN}/2026.x/en-us/lnolh/tffamug/tfom000100.html` },
  closePeriods: { label: 'Infor LN: Closing periods', url: `${LN}/10.8/en-us/lnolh/tfgldug/tfom000014c.html` },
  yearEnd: { label: 'Infor LN: Closing the year', url: `${LN}/10.8/en-us/lnolh/tfgldug/tfom000481.html` },
  companies: { label: 'Infor LN: Financial and group companies', url: `${LN}/2026.x/en-us/lnolh/multisitecsug/tcom000380b.html` },

  product: { label: 'Infor: LN product page and history', url: 'https://www.infor.com/products/ln' },
  baanWiki: { label: 'Wikipedia: Baan Corporation (not an Infor source)', url: 'https://en.wikipedia.org/wiki/Baan_ERP' },
} satisfies Record<string, DocLink>
