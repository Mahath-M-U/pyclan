import { useMemo } from 'react'
import { RunTabs } from '../../components/StepTrace'
import { runTrace } from '../../explorer/stepTrace'
import { useTracePlayer } from '../../lib/useTracePlayer'
import type { Platform } from '../../explorer/platform'
import { outageRun, requestRun } from '../tasks/cloudLabs'
import type { Picture } from '../tasks/types'
import { usePlatformOf } from './usePlatformOf'

type RunProof = Extract<Picture, { type: 'request' | 'outage' }>

function Run({ p, of }: { p: Platform; of: RunProof }) {
  const { result, trace } = useMemo(() => {
    const ran = of.type === 'request' ? requestRun(p, p.actions[of.action], of.who, of.roles) : outageRun(p, of.pattern, of.zone)
    const start = ran.graph.nodes.find((n) => n.kind === 'client')!
    const sent = { question: 'How long do I have to return an item?', action: start.config.action ?? 'ask', startId: start.id, runAs: of.type === 'request' && of.who === 'ben' ? 'user:ben' : 'user:asha', continent: 'Americas' as const, outage: (of.type === 'outage' && of.zone) || '' }
    return { result: ran.result, trace: runTrace(p, ran.graph, ran.result, sent) }
  }, [p, of])
  const player = useTracePlayer(JSON.stringify(of), trace.steps.length)
  return (
    <section className="sim-results" aria-label="What happened when it ran">
      <div className={`sim-summary${result.outcome === 'success' ? '' : ' is-failed'}`}>
        <p className="sim-summary-title">{result.summary}</p>
      </div>
      <RunTabs trace={trace} player={player} label="Play the run" />
    </section>
  )
}

/** The run that proves an answer about access or an outage, message by message. */
export function RunPicture({ of }: { of: RunProof }) {
  const p = usePlatformOf(of.cloud)
  return p ? <Run p={p} of={of} /> : null
}
