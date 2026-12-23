import { Flow } from '../../agentic/FlowView'
import { PRACTICE } from '../../agentic/practice'
import { TOPICS } from '../../agentic/topics'
import { Steps } from './Steps'

/** How an AI topic works, stage by stage. As a proof it shows the whole diagram at once. */
export function AgenticPicture({ id, whole }: { id: string; whole: boolean }) {
  const t = TOPICS.find((x) => x.id === id)
  const flow = PRACTICE[id]?.flow
  if (!t || !flow) return null
  const diagram = (stage?: number) => <Flow spec={flow} title={t.title} platform="general" diagramOnly stage={stage} />
  return whole ? diagram() : <Steps steps={flow.stages}>{diagram}</Steps>
}
