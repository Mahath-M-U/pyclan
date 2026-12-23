import { INFOR_MODULES } from '../infor/modules'
import { LEDGER_ROWS, PURCHASE_ROWS, SALES_ROWS, SOURCING_ROWS } from '../infor/rows'
import { erpLessons } from './erp'
import type { ErpProcess } from './erp'

const step: ErpProcess['step'] = ([title, who, session, note]) => ({ title, text: `Who: ${who}. ${session ? `LN session: ${session}. ` : ''}${note ? `Note: ${note}.` : ''}`.trim() })

export const all = () =>
  erpLessons({
    area: 'infor',
    name: 'Infor LN',
    modules: INFOR_MODULES,
    processes: [
      { id: 'o2c', title: 'Order to cash', body: 'The sales order procedure, from order entry to invoice and history, and the customer’s payment in Financials.', rows: SALES_ROWS, step },
      { id: 'p2p', title: 'Procure to pay', body: 'The purchase order procedure, from the request to payment and processing.', rows: PURCHASE_ROWS, step },
      { id: 's2p', title: 'Source to pay', body: 'Procure to pay with the work before it: asking suppliers for quotations, comparing the answers and agreeing a contract.', rows: SOURCING_ROWS, step },
      { id: 'r2r', title: 'Record to report', body: 'Most entries in the ledger come from logistics, so closing a period is largely a check that everything has arrived.', rows: LEDGER_ROWS, step },
    ],
  })
