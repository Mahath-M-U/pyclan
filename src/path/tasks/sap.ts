import { processes } from '../../lesson/sap'
import { SAP_CHALLENGES } from '../../sap/challenges'
import { SAP_PROCESSES } from '../../sap/engine'
import { SAP_MODULES } from '../../sap/modules'
import { erpTasks } from './erp'

export const all = () => erpTasks({ area: 'sap', name: 'SAP', defs: SAP_PROCESSES, processes, modules: SAP_MODULES, challenges: SAP_CHALLENGES })
