import { BLUEPRINTS } from '../../blueprints/data'
import { FlowDiagram } from '../../blueprints/FlowDiagram'
import type { CloudId } from '../tasks/types'
import { Steps } from './Steps'
import { usePlatformOf } from './usePlatformOf'

/** A whole design, stage by stage, with the parts of the reader's cloud. */
export function BlueprintPicture({ id, cloud, whole }: { id: string; cloud: CloudId; whole: boolean }) {
  const p = usePlatformOf(cloud)
  const b = BLUEPRINTS.find((x) => x.id === id)
  if (!p || !b) return null
  const diagram = (stage?: number) => <FlowDiagram b={b} cloud={cloud} platformName={p.name} catalog={p.catalog} stage={stage} />
  return whole ? diagram() : <Steps steps={b.stages}>{diagram}</Steps>
}
