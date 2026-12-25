/** The process steps shown on the Learn page and in the lessons. Columns: step, who, classic transaction, what it creates, what it posts to accounting. */
export const O2C_ROWS = [
  ['Sales order', 'Sales representative', 'VA01', 'Sales order', 'Nothing'],
  ['Credit and availability checks', 'System, credit analyst', '', 'Credit case if blocked', 'Nothing'],
  ['Outbound delivery', 'Shipping specialist', 'VL01N', 'Delivery', 'Nothing'],
  ['Goods issue', 'Shipping specialist', 'VL02N', 'Material document', 'Cost of goods sold to inventory'],
  ['Billing', 'Billing clerk', 'VF01', 'Billing document', 'Receivables to sales revenue'],
  ['Incoming payment', 'Accounts receivable', 'F-28', 'Journal entry', 'Bank to receivables'],
]

export const P2P_ROWS = [
  ['Purchase requisition', 'Requester', 'ME51N', 'Requisition', 'Nothing'],
  ['Purchase order', 'Purchaser', 'ME21N', 'Purchase order', 'Nothing'],
  ['Goods receipt', 'Warehouse clerk', 'MIGO', 'Material document', 'Inventory to GR/IR clearing'],
  ['Supplier invoice', 'Accounts payable clerk', 'MIRO', 'Supplier invoice', 'GR/IR clearing to payables'],
  ['Release blocked invoice', 'Accounts payable', 'MRBR', 'Removes the payment block', 'Nothing'],
  ['Payment run', 'Accounts payable', 'F110', 'Payment document', 'Payables to bank'],
]

export const S2P_ROWS = [
  ['Look for a source', 'System', '', 'Assigns a contract, if there is one', 'Nothing'],
  ['Request for quotation', 'Purchaser', 'Manage RFQs (app)', 'Request for quotation', 'Nothing'],
  ['Compare and award', 'Purchaser, manager', 'Compare Supplier Quotations (app)', 'Awarded quotation', 'Nothing'],
  ['Contract', 'Purchaser', 'ME31K', 'Purchase contract', 'Nothing'],
  ['Source list', 'Purchaser', 'ME01', 'Source list entry', 'Nothing'],
  ['Release order', 'Purchaser', 'ME21N', 'Purchase order that refers to the contract', 'Nothing'],
  ['Receipt, invoice, payment', 'As in procure to pay', 'MIGO, MIRO, F110', 'The same documents', 'The same postings'],
  ['Supplier evaluation', 'Category manager', 'ME61', 'Scores', 'Nothing'],
]

export const MAKE_ROWS = [
  ['Planning run', 'System', 'MD01N', 'Planned orders, purchase requisitions', 'Nothing'],
  ['Convert the planned order', 'Production planner', 'CO40', 'Production order', 'Nothing'],
  ['Check the parts, release', 'Production planner', 'CO02', 'Released order, list of missing parts', 'Nothing'],
  ['Goods issue', 'Warehouse clerk', 'MIGO', 'Material document, movement 261', 'Material consumption to raw materials'],
  ['Confirmation', 'Shop floor worker', 'CO11N', 'Confirmation of quantity and time', 'Hours, from the work centre to the order'],
  ['Work in process', 'Cost accountant', 'KKAX', 'Only if a month ends before the goods receipt', 'Work in process to its change account'],
  ['Goods receipt', 'Warehouse clerk', 'MIGO', 'Material document, movement 101', 'Finished goods to factory output, at standard cost'],
  ['Complete technically', 'Production planner', 'CO02', 'Status TECO', 'Nothing'],
  ['Settlement', 'Cost accountant', 'KO88', 'An order without a balance', 'The variance to factory output'],
]

export const R2R_ROWS = [
  ['Journal entry', 'Accountant', 'FB50', 'Journal entry', 'Any accounts, debit equals credit'],
  ['Reversal', 'Accountant', 'FB08', 'Journal entry with the opposite lines', 'The original, turned round'],
  ['Bank statement', 'System, cash accountant', 'FF_5', 'Journal entry', 'Bank clearing to bank'],
  ['Depreciation', 'Asset accountant', 'AFAB', 'Journal entry', 'Depreciation expense to accumulated depreciation'],
  ['Accrual', 'Accountant', 'FBS1', 'Journal entry with a reversal date', 'Expense to accrued liabilities'],
  ['GR/IR regrouping', 'Accountant', 'F.19', 'Journal entry', 'GR/IR clearing to goods not yet invoiced'],
  ['Currency valuation', 'Accountant', 'FAGL_FCV', 'Journal entry', 'Unrealised result to a valuation account'],
  ['Close the period', 'Close manager', 'OB52', 'Closed posting period', 'Nothing'],
  ['Financial statements', 'Financial accountant', 'F.01', 'Balance sheet, income statement', 'Nothing'],
  ['Balance carryforward', 'Close manager', 'FAGLGVTR', 'Opening balances', 'No journal entry'],
]
