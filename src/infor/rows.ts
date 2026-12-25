/** The process steps shown on the Learn page and in the lessons. Columns: step, who, LN session, note. */
export const SALES_ROWS = [
  ['Create the order', 'Sales', 'tdsls4100m900', 'Also from contracts, quotations or EDI'],
  ['Approve', 'Sales', 'tdsls4211m000', 'Mandatory'],
  ['Print acknowledgement', 'Sales', 'tdsls4401m000', 'Optional'],
  ['Release to Warehousing', 'Sales', 'tdsls4246m000', 'Creates a warehousing order; never for direct deliveries'],
  ['Ship', 'Warehouse', '', 'Confirmed shipments are reported back to Sales'],
  ['Release to Invoicing', 'Sales', 'tdsls4247m000', 'Lines become Confirmed in Invoicing'],
  ['Compose, print and post invoices', 'Invoicing', 'cisli2200m000', 'Lines become Invoiced in Sales'],
  ['Process delivered orders', 'Sales', 'tdsls4223m000', 'Moves orders to history'],
]

export const PURCHASE_ROWS = [
  ['Create the order', 'Buyer', 'tdpur4100m900', 'Manual, copied or automatic'],
  ['Approve', 'Buyer', '', 'Mandatory'],
  ['Print', 'Buyer', 'tdpur4401m000', 'Mandatory only if sent by mail or EDI'],
  ['Release to Warehousing', 'Buyer', 'tdpur4246m000', 'The warehouse knows what to expect'],
  ['Receive', 'Warehouse', 'tdpur4106m000', 'Inbound and inspection in Warehousing'],
  ['Register the invoice', 'Accounts payable', 'tfacp2600m000', ''],
  ['Match and approve', 'Accounts payable', 'tfacp2280m000, tfacp2107m000', 'Approved invoices create General Ledger entries'],
  ['Authorize for payment', 'Authorized user', 'tfacp1142m000', 'Only if ACP Parameters require it'],
  ['Select for payment', 'Cash management', 'tfcmg1220m000', ''],
  ['Process delivered orders', 'Buyer', 'tdpur4223m000', 'Required for every purchase order'],
]

export const SOURCING_ROWS = [
  ['Submit a requisition', 'Requester', 'tdpur2203m000', 'Approval progress in tdpur2506m000'],
  ['Request for quotation', 'Buyer', 'tdpur1600m000', 'Bidders, items and a return date'],
  ['Enter the responses', 'Buyer', 'tdpur1506m000', 'No Bid, Accepted and Rejected are set by hand'],
  ['Negotiate', 'Buyer', 'tdpur1606m000', 'Optional'],
  ['Convert the accepted response', 'Buyer', 'tdpur1202m000', 'To a purchase order, a contract or a price book'],
  ['Letter to the others', 'Buyer', 'tdpur1410m000', 'Optional'],
  ['Activate the contract', 'Buyer', 'tdpur3100m000', 'Needs an active price revision and a line that is not expired'],
  ['Order, receive, match, pay', 'As in procure to pay', '', 'Above the maximum: a warning within tolerance, an error outside it'],
  ['Evaluate the contract', 'Buyer', 'tdpur3420m000', 'Agreed quantity against orders'],
]

export const MAKE_ROWS = [
  ['Generate order planning', 'LN', 'cprrp1210m000', 'Proposes production and purchase orders'],
  ['Transfer the planned order', 'Planner', 'cppat1210m000', 'It becomes a real order in Job Shop Control'],
  ['Print the documents', 'Shop floor planner', 'tisfc0408m000', 'Mandatory only if the parameters say so'],
  ['Release the order', 'Shop floor planner', 'tisfc0204m000', 'Creates the warehousing orders and inspection orders'],
  ['Issue the material', 'Warehouse', 'tisfc0207m000', 'Not needed for backflushed material and floor stock'],
  ['Report the operations', 'Shop floor worker', 'tisfc0130m000', 'Completed and rejected quantities, with a reason'],
  ['Book the hours', 'Shop floor worker', 'bptmm1100m000', 'On an order and an operation'],
  ['Report the order complete', 'Shop floor planner', 'tisfc0520m000', 'Not while an operation is blocked or an inspection is open'],
  ['Receive the products', 'Warehouse', '', 'The status becomes Completed after the inbound procedure'],
  ['Close the order', 'Cost accountant', 'ticst0201m000', 'Calculates the variances and posts them to Financials'],
]

export const LEDGER_ROWS = [
  ['Enter journals', 'Accountant', 'tfgld1140m000', 'In batches, which are finalized later'],
  ['Reverse an entry', 'Accountant', 'tfgld1295m000', 'Only finalized entries, and only once'],
  ['Check integration transactions', 'Controller', 'tfgld4582m000', 'Mapping errors and posting errors'],
  ['Bank statement', 'Cash management', 'tfcmg5202m000, tfcmg5210m000', 'Convert, match, then post'],
  ['Depreciation', 'Asset accountant', 'tffam8230m000', 'For a range of assets, in each asset book'],
  ['Currency differences', 'Accountant', 'tfgld5201m000', 'On items that are still open'],
  ['Goods received, not invoiced', 'Accountant', 'tfgld4495m200', 'After the integration period is closed'],
  ['Close periods', 'Controller', 'tfgld1206m000', 'Payables, receivables and cash before the ledger'],
  ['Provisional year end', 'Controller', 'tfgld6201m000', 'Can be repeated; Finally Closed cannot be undone'],
]
