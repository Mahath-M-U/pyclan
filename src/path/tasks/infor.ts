import { LN_CHALLENGES } from '../../infor/challenges'
import { LN_PROCESSES } from '../../infor/engine'
import { INFOR_MODULES } from '../../infor/modules'
import { processes } from '../../lesson/infor'
import { erpTasks } from './erp'

export const all = () => erpTasks({ area: 'infor', name: 'Infor LN', defs: LN_PROCESSES, processes, modules: INFOR_MODULES, challenges: LN_CHALLENGES })
