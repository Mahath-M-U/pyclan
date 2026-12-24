import type { ComponentProps } from 'react'
import { Flow } from '../../agentic/FlowView'
import { PRACTICE } from '../../agentic/practice'
import { TOPICS } from '../../agentic/topics'
import { BLUEPRINTS } from '../../blueprints/data'
import { FlowDiagram } from '../../blueprints/FlowDiagram'
import { usePlatformOf } from '../play/usePlatformOf'
import type { CloudId, FlowDef } from '../tasks/types'

type Drive = ComponentProps<typeof Flow>['drive']

function Design({ id, cloud, stage, drive }: { id: string; cloud: CloudId; stage?: number; drive?: Drive }) {
  const p = usePlatformOf(cloud)
  const b = BLUEPRINTS.find((x) => x.id === id)
  return p && b ? <FlowDiagram b={b} cloud={cloud} platformName={p.name} catalog={p.catalog} stage={stage} drive={drive} /> : null
}

/** The moving diagram of a workflow, with one stage picked out. With `drive` it moves only when the lesson does. */
export function FlowPicture({ of, stage, drive }: { of: NonNullable<FlowDef['picture']>; stage?: number; drive?: Drive }) {
  if (of.type === 'blueprint') return <Design id={of.id} cloud={of.cloud} stage={stage} drive={drive} />
  return <Flow spec={PRACTICE[of.id].flow} title={TOPICS.find((x) => x.id === of.id)!.title} platform="general" diagramOnly stage={stage} drive={drive} />
}
