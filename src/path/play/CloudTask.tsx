import { useMemo, useState } from 'react'
import { evaluate } from '../../explorer/evaluate'
import type { CheckResult } from '../../explorer/evaluate'
import { PlatformContext } from '../../explorer/platform'
import { Simulator } from '../../explorer/Simulator'
import { Placeholder } from '../guide/Placeholder'
import { challengeById } from '../tasks/cloudLabs'
import type { TaskProps } from './TaskProps'
import { usePlatformOf } from './usePlatformOf'

/** A design in the cloud simulator that the reader puts right. */
export function CloudTask({ task, onSolved }: TaskProps<'cloud'>) {
  const p = usePlatformOf(task.cloud ?? 'gcp')
  const ch = useMemo(() => p && challengeById(p, task.challenge), [p, task.challenge])
  const starter = useMemo(() => ch?.starter(), [ch])
  const [graph, setGraph] = useState(() => undefined as ReturnType<NonNullable<typeof ch>['starter']> | undefined)
  const [result, setResult] = useState<CheckResult>()
  if (!p || !ch || !starter) return <Placeholder state="loading" shape="canvas" title="Loading the simulator" />
  const now = graph ?? starter
  const change = (design: typeof now) => {
    setGraph(design)
    setResult(undefined)
  }
  return (
    <PlatformContext.Provider value={p}>
      <div className="lp-lab">
        <Simulator
          graph={now}
          onChange={change}
          title={`Canvas for ${ch.title}`}
          challenge={{
            ch,
            result,
            onCheck: () => {
              const res = evaluate(p, ch, now)
              setResult(res)
              if (!res.error && res.passed.every(Boolean)) onSolved()
            },
            onReset: () => change(ch.starter()),
          }}
        />
      </div>
    </PlatformContext.Provider>
  )
}
