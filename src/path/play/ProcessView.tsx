import { LN_KIT } from '../../infor/kit'
import { ProcessRun } from '../../process/ProcessRun'
import type { AnyRun, ProcessKit } from '../../process/ProcessRun'
import { settingsOf } from '../../process/types'
import { SAP_KIT } from '../../sap/kit'
import type { ErpId } from '../tasks/types'

function Run<R extends AnyRun>({ kit, process, edge }: { kit: ProcessKit<R>; process: string; edge?: string }) {
  const p = kit.processes.find((x) => x.id === process)
  if (!p) return null
  const c = p.cases.find((x) => x.id === edge)
  return <ProcessRun kit={kit} p={p} values={c ? settingsOf(p, c) : p.usual} />
}

/** An ERP process drawn as it runs, as usual or with one edge case. */
export const ProcessView = ({ area, ...rest }: { area: ErpId; process: string; edge?: string }) => (area === 'sap' ? <Run kit={SAP_KIT} {...rest} /> : <Run kit={LN_KIT} {...rest} />)
