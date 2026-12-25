import { ERP_PEOPLE } from './erpPeople'
import { ERP_PRODUCE } from './erpProduce'
import { ERP_TRADE } from './erpTrade'

export const ERP = [...ERP_PRODUCE, ...ERP_TRADE, ...ERP_PEOPLE]
