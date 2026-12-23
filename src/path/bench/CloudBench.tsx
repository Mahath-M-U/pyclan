import { useMemo, useState } from 'react'
import { Check, Circle } from 'lucide-react'
import type { RunResult } from '../../explorer/engine'
import { evaluate } from '../../explorer/evaluate'
import { PlatformContext } from '../../explorer/platform'
import type { Challenge, Platform } from '../../explorer/platform'
import { Simulator } from '../../explorer/Simulator'
import { taskGraph } from '../../explorer/scenarios'
import type { Graph, Kind, RoleId } from '../../explorer/types'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide } from '../guide/guide'
import type { Cue } from '../guide/guide'
import { usePlatformOf } from '../play/usePlatformOf'
import { challengeById, mentions, partsFor, sceneFor } from '../tasks/cloudLabs'
import type { Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'cloud' | 'cloudrun' | 'cloudguess' | 'grant' }>
const isWork = (t: Task): t is Work => t.kind === 'cloud' || t.kind === 'cloudrun' || t.kind === 'cloudguess' || t.kind === 'grant'

/** The step that stopped a request, in one line. */
const stopped = (r: RunResult) => {
  const s = r.steps.find((x) => x.status === 'denied' || x.status === 'failed')
  return s ? `${s.title}. ${s.why}` : r.summary
}

/**
 * A lesson's design with more room between its components than the explorer
 * gives, so each arrow and each label reads at 100%.
 */
function spaced(graph: Graph): Graph {
  if (!graph.nodes.length) return graph
  const left = Math.min(...graph.nodes.map((n) => n.x))
  const top = Math.min(...graph.nodes.map((n) => n.y))
  return { ...graph, nodes: graph.nodes.map((n) => ({ ...n, x: Math.round(left + (n.x - left) * 1.1), y: Math.round(top + (n.y - top) * 1.1) })) }
}

/** One request, watched or predicted. The design stands still. */
function Watch({ p, work, choice }: { p: Platform; work: Exclude<Work, { kind: 'cloud' }>; choice: BenchProps['choice'] }) {
  const { task, before, done, paused, replay, solve, say, miss, busy } = useGuide()
  const on = task === work
  const title = (roles: RoleId[]) => roles.map((r) => p.roles.find((x) => x.id === r)?.title ?? r).join(' and ')

  const [scene] = useState((): { title: string; graph: Graph; who?: 'user:ben'; zone?: string } => {
    const s = sceneOf()
    return { ...s, graph: spaced(s.graph) }
  })
  function sceneOf(): { title: string; graph: Graph; who?: 'user:ben'; zone?: string } {
    if (work.kind === 'cloudrun') {
      const pt = work.pattern && p.patterns.find((x) => x.id === work.pattern)
      return pt ? { title: pt.title, graph: pt.graph } : sceneFor(p, work.component as Kind)
    }
    if (work.kind === 'cloudguess' && work.scene.type === 'outage') {
      const { pattern, zone } = work.scene
      const pt = p.patterns.find((x) => x.id === pattern)!
      return { title: pt.title, graph: pt.graph, zone: zone ?? undefined }
    }
    const action = p.actions[work.kind === 'grant' ? work.action : (work.scene as { action: string }).action]
    const graph = taskGraph(p, action, false)
    if (work.kind === 'cloudguess' && work.scene.type === 'request') {
      const { roles } = work.scene
      graph.nodes.find((n) => n.kind === 'iam')!.config.bindings!.push(...roles.map((role) => ({ principal: 'user:ben' as const, role })))
      return { title: action.title, graph, who: 'user:ben' }
    }
    return { title: action.title, graph }
  }

  // Granting changes what stands on the access part, and nothing else.
  const picked = work.kind === 'grant' ? (choice && on ? choice.i : before ? work.answer : undefined) : undefined
  const graph = useMemo((): Graph => {
    if (work.kind !== 'grant' || picked === undefined) return scene.graph
    const extra = work.options[picked].map((role) => ({ principal: 'user:asha' as const, role }))
    return { ...scene.graph, nodes: scene.graph.nodes.map((n) => (n.kind === 'iam' ? { ...n, config: { ...n.config, bindings: [...(n.config.bindings ?? []), ...extra] } } : n)) }
  }, [scene, work, picked])

  const ended = (r: RunResult) => {
    busy(false)
    if (!on || before || done) return
    if (work.kind === 'cloudrun') return solve(`${r.summary} ${p.catalog[work.component as Kind].summary}`)
    if (!choice) return
    if (work.kind === 'cloudguess') {
      if (choice.i === work.answer) return solve()
      say(`${work.options[work.answer]}. ${work.why ?? ''}`)
      return miss()
    }
    if (choice.i === work.answer) return solve(`She gets through, with nothing to spare. ${work.why ?? ''}`)
    say(r.facts.actionOk ? `It works, but ${title(work.options[choice.i])} allows more than this job needs. If her account is stolen, so is all of that. Look for something narrower.` : `Refused. ${stopped(r)}`)
  }

  const options = work.kind === 'cloudguess' ? (choice ? undefined : work.options) : work.kind === 'grant' ? work.options.map(title) : undefined
  useCue(on && !before && options ? { target: work.target, options: options.map((label) => ({ label })) } : undefined)

  return (
    <Simulator
      graph={graph}
      onChange={() => {}}
      title={scene.title}
      guide={{ kinds: [], runAs: scene.who, outage: scene.zone, fixed: true, paused, replay, go: on ? (choice?.n ?? 0) : 0, onRun: () => busy(true), onEnd: ended }}
    />
  )
}

/** What to point at for the first check that fails. */
function checkCue(p: Platform, ch: Challenge, graph: Graph, passed: boolean[], needs: Kind[], untouched: boolean): Cue {
  const i = passed.indexOf(false)
  if (i < 0) return { target: 'send', title: 'Now send the request', text: 'Every check passes. See it work from end to end.' }
  const { label, hint } = ch.checks[i]
  const text = `${label} ${hint}`
  const has = (k: Kind) => graph.nodes.find((n) => n.kind === k)
  const missing = needs.find((k) => !has(k) && mentions(p, text, k))
  const alone = needs.map(has).find((n) => n && !graph.edges.some((e) => e.from === n.id || e.to === n.id))
  const about = (Object.keys(p.catalog) as Kind[]).find((k) => k !== 'client' && k !== 'iam' && has(k) && mentions(p, text, k))
  const target = missing ? `add-${missing}` : alone ? `node-${alone.kind}` : /\b(IAM|[Gg]rant|[Rr]evoke|access|[Rr]ole)\b/.test(text) && has('iam') ? 'node-iam' : about ? `node-${about}` : 'send'
  // The brief stands above the canvas, so the guide does not say it again.
  return { target, title: untouched ? ch.title : label, text: untouched ? `Start with this: ${label}.` : `Check ${i + 1} of ${ch.checks.length} is still open.`, hints: [hint, ...(alone ? [`${p.catalog[alone.kind].name} is not connected to anything yet. Drag from the ● of the component that calls it.`] : []), 'Send the request at any time. The step that stops it says why.'] }
}

/** A design to put right. The checks are always up to date, and the last step is to see it run. */
function Build({ p, ch, work }: { p: Platform; ch: Challenge; work: Extract<Work, { kind: 'cloud' }> }) {
  const { task, before, done, paused, replay, solve, say, busy } = useGuide()
  const on = task === work
  const [start] = useState(() => spaced(ch.starter()))
  const [graph, setGraph] = useState(start)
  const parts = useMemo(() => partsFor(p, ch), [p, ch])
  const { passed, error } = useMemo(() => evaluate(p, ch, graph), [p, ch, graph])
  const all = !error && passed.every(Boolean)
  const run = ch.runs.find((r) => r.zoneOutage) ?? ch.runs[0]
  useCue(on && !(before && !done) ? checkCue(p, ch, graph, passed, parts.needs, graph === start) : undefined)
  return (
    <div className="cb">
      <div className="cb-task" data-guide-clear="3">
        <p>{ch.brief}</p>
        <ul className="cb-checks" aria-label="Checks">
          {ch.checks.map((c, i) => {
            const Mark = passed[i] ? Check : Circle
            return (
              <li key={c.label} className={passed[i] ? 'is-over' : undefined}>
                <span className="gd-mark" aria-hidden="true">
                  <Mark size={passed[i] ? 13 : 9} strokeWidth={3} />
                </span>
                {c.label}
                <span className="visually-hidden">{passed[i] ? ', passes' : ', still open'}</span>
              </li>
            )
          })}
        </ul>
        {error && <p className="cb-error">{error}</p>}
      </div>
      <Simulator
        graph={graph}
        onChange={(g) => {
          setGraph(g)
          say(undefined)
        }}
        title={ch.title}
        guide={{
          kinds: parts.offer, runAs: run?.runAs, outage: run?.zoneOutage ?? undefined, paused, replay, go: 0,
          onRun: () => busy(true),
          onEnd: (r) => {
            busy(false)
            if (!on) return
            if (all) solve()
            else say(r.outcome === 'success' ? `The request gets through, but one check is still open: ${ch.checks[passed.indexOf(false)]?.label}.` : stopped(r))
          },
        }}
      />
    </div>
  )
}

/** The bench of the Cloud track: a design on a canvas, and requests that go through it. */
export function CloudBench({ lesson, cloud, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  const p = usePlatformOf(work.cloud ?? cloud)
  const ch = useMemo(() => (p && work.kind === 'cloud' ? challengeById(p, work.challenge) : undefined), [p, work])
  if (!p) return <p className="lp-wait">Loading the simulator…</p>
  return (
    <PlatformContext.Provider value={p}>
      {work.kind === 'cloud' ? ch && <Build key={on.visit} p={p} ch={ch} work={work} /> : <Watch key={on.visit} p={p} work={work} choice={isWork(task) ? choice : undefined} />}
    </PlatformContext.Provider>
  )
}
