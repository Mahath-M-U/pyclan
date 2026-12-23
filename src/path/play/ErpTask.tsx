import { ProcessChallenge } from '../../process/ProcessChallenge'
import { LN_KIT } from '../../infor/kit'
import { LN_CHALLENGES } from '../../infor/challenges'
import { SAP_KIT } from '../../sap/kit'
import { SAP_CHALLENGES } from '../../sap/challenges'
import type { TaskProps } from './TaskProps'

/** A business case whose decisions the reader takes. */
export function ErpTask({ task, solved, onSolved }: TaskProps<'erp'>) {
  if (task.area === 'sap') {
    const ch = SAP_CHALLENGES.find((c) => c.id === task.challenge)
    return ch?.kind === 'case' ? <ProcessChallenge kit={SAP_KIT} challenge={ch} solved={solved} onSolved={onSolved} /> : null
  }
  const ch = LN_CHALLENGES.find((c) => c.id === task.challenge)
  return ch?.kind === 'case' ? <ProcessChallenge kit={LN_KIT} challenge={ch} solved={solved} onSolved={onSolved} /> : null
}
