import { SAP_MODULES } from '../sap/modules'
import { O2C_ROWS, P2P_ROWS, R2R_ROWS, S2P_ROWS } from '../sap/rows'
import { erpLessons } from './erp'
import type { ErpProcess } from './erp'

const step: ErpProcess['step'] = ([title, who, code, creates, posts]) => ({
  title,
  text: `Who: ${who}. ${code ? `Classic transaction: ${code}. ` : ''}Creates: ${creates}. Posts to accounting: ${posts}.`,
})
const posts = (r: string[]) => r[4]

export const all = () =>
  erpLessons({
    area: 'sap',
    name: 'SAP',
    modules: SAP_MODULES,
    processes: [
      { id: 'o2c', title: 'Order to cash', body: 'From a customer’s order to the money in the bank.', rows: O2C_ROWS, step, posts },
      { id: 'p2p', title: 'Procure to pay', body: 'From a department’s request to paying the supplier. The payment program pays an invoice only if nothing blocks it.', rows: P2P_ROWS, step, posts },
      { id: 's2p', title: 'Source to pay', body: 'Procure to pay with the work before and after it: finding suppliers, comparing quotations, agreeing a contract, and judging how the supplier did.', rows: S2P_ROWS, step, posts },
      { id: 'r2r', title: 'Record to report', body: 'From a single journal entry to a closed month and the financial statements.', rows: R2R_ROWS, step, posts },
    ],
  })
