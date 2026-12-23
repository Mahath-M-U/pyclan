import { useMemo, useState } from 'react'
import { ChallengeBrief } from '../../explorer/ChallengeBrief'
import { evaluate } from '../../explorer/evaluate'
import type { CheckResult } from '../../explorer/evaluate'
import { PlatformContext } from '../../explorer/platform'
import { Simulator } from '../../explorer/Simulator'
import { challengeById } from '../tasks/cloudLabs'
import type { TaskProps } from './TaskProps'
import { usePlatformOf } from './usePlatformOf'

/** A design in the cloud simulator that the reader puts right. */
export function CloudTask({ task, onSolved }: TaskProps<'cloud'>) {
  const p = usePlatformOf(task.cloud ?? 'gcp')
  const ch = useMemo(() => p && challengeById(p, task.challenge), [p, task.challenge])
  const [graph, setGraph] = useState(() => undefined as ReturnType<NonNullable<typeof ch>['starter']> | undefined)
  const [result, setResult] = useState<CheckResult>()
  if (!p || !ch) return <p className="lp-wait">Loading the simulator…</p>
  const now = graph ?? ch.starter()
  return (
    <PlatformContext.Provider value={p}>
      <div className="lp-lab">
        <ChallengeBrief
          ch={ch}
          result={result}
          onCheck={() => {
            const res = evaluate(p, ch, now)
            setResult(res)
            if (!res.error && res.passed.every(Boolean)) onSolved()
          }}
          onReset={() => {
            setGraph(ch.starter())
            setResult(undefined)
          }}
        />
        <Simulator
          graph={now}
          onChange={(g) => {
            setGraph(g)
            setResult(undefined)
          }}
          title={`Canvas for ${ch.title}`}
        />
      </div>
    </PlatformContext.Provider>
  )
}
