import { useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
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
import { Placeholder } from '../guide/Placeholder'
import { cloudState } from '../inspect/cloud'
import { Inspector } from '../inspect/Inspector'
import { usePlatformOf } from '../play/usePlatformOf'
import { Changed } from '../../motion/Changed'
import type { SimGuide } from '../../explorer/Simulator'
import { challengeById, mentions, partsFor, sceneFor } from '../tasks/cloudLabs'
import type { Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'cloud' | 'cloudrun' | 'cloudguess' | 'grant' }>
const isWork = (t: Task): t is Work => t.kind === 'cloud' || t.kind === 'cloudrun' || t.kind === 'cloudguess' || t.kind === 'grant'

/** The step that stopped a request, in one line. */
const stopped = (r: RunResult) => {
  const s = r.steps.find((x) => x.status === 'denied' || x.status === 'failed')
  return s ? `${s.title}. ${s.why}` : r.summary
}

/** A component in a lesson: wide enough for its name and settings to read in full. */
const NODE = { w: 208, h: 68 }
/** From the top of one row to the next: the gap stays over 40px also at the smallest scale. */
const ROW = NODE.h + 56
/** How far a small design is scaled up on a large canvas. */
const LARGEST = 1.35

const canvasPx = (tall: number) => Math.min(540, Math.max(320, Math.round(tall * LARGEST + 90)))
const tallOf = (ys: number[]) => (ys.length ? Math.max(...ys) - Math.min(...ys) + NODE.h : 0)

/** A canvas as tall as its design asks: one row of components does not stand in a large empty field. */
const canvasHeight = (graph: Graph) => ({ '--cb-canvas': `${canvasPx(tallOf(graph.nodes.map((n) => n.y)))}px` }) as CSSProperties

/**
 * A lesson's design laid out for its larger components, on a canvas `room`
 * pixels wide: rows that never crowd, and columns with even gaps that reach
 * across the canvas, without an arrow growing longer than it can be followed.
 * Order across and down stays as drawn, so a request takes the same way through it.
 */
function arrange(graph: Graph, room: number): Graph {
  if (!graph.nodes.length) return graph
  // Places drawn a few pixels apart are one column.
  const xs = [...new Set(graph.nodes.map((n) => n.x))].sort((a, b) => a - b)
  const column = new Map<number, number>()
  let last = 0
  xs.forEach((x, i) => {
    const from = xs[i - 1]
    if (i && x - from >= 60) last += Math.max(1, Math.round((x - from) / 210))
    column.set(x, last)
  })
  const top = Math.min(...graph.nodes.map((n) => n.y))
  const apart = graph.nodes.flatMap((a) => graph.nodes.filter((b) => column.get(a.x) === column.get(b.x) && b.y > a.y).map((b) => b.y - a.y))
  const scale = apart.length ? Math.min(1.6, Math.max(0.6, ROW / Math.min(...apart))) : 1
  const rows = graph.nodes.map((n) => Math.round((n.y - top) * scale))
  // The scale the height allows says how much of the width there is to use.
  const tall = tallOf(rows)
  const zoom = Math.min(LARGEST, Math.max(0.75, (canvasPx(tall) - 66) / (tall + 16)))
  const across = last ? ((room - 64) / zoom - NODE.w) / last - NODE.w : 0
  // A phone shows only part of a long design, so there the gaps are as small as they may be: 42px at the smallest scale.
  const least = room < 600 || last > 3 ? 56 : 80
  const gap = Math.round(Math.min(last === 1 ? 420 : 260, Math.max(least, across)))
  // Close to the corner: the canvas centres a design, and cannot pull one back that starts far in.
  return { ...graph, nodes: graph.nodes.map((n, i) => ({ ...n, x: 20 + column.get(n.x)! * (NODE.w + gap), y: 20 + rows[i] })) }
}

/** The width there is for a design, measured once for each step, before it is laid out. */
function Room({ children }: { children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState<number>()
  return (
    <div
      ref={(el) => {
        // A part that is not on show has no width: lay the design out for a computer.
        if (el && width === undefined) setWidth(el.clientWidth || 960)
      }}
    >
      {width === undefined ? <Placeholder state="loading" shape="canvas" title="Laying out the design" /> : children(width)}
    </div>
  )
}

/** What every lesson asks of the simulator: room for labels, the state of the request beside it, and its own empty states. */
function lessonView(p: Platform, graph: Graph, fixed: boolean): Pick<SimGuide, 'node' | 'maxZoom' | 'beside' | 'empty'> {
  return {
    node: NODE,
    maxZoom: LARGEST,
    beside: ({ result, trace, at }) => (
      <div className="cb-state" data-guide-clear="">
        <Inspector title="What happens at each hop" groups={result ? cloudState(p, graph, { result, trace, at }) : []} idle={result ? undefined : 'Send the request. You see who is asking, what IAM decides, what each service holds, and the time and cost of every hop.'} />
      </div>
    ),
    empty: (what) =>
      what === 'selection' ? (
        <Placeholder state="idle" shape="rows" title="Nothing selected" text={fixed ? 'Select a component on the canvas to read about it. Times are illustrative and play back on a stepped scale.' : 'Select a component on the canvas to change its settings, grant access on IAM, or switch on a failure.'} />
      ) : (
        <Placeholder state="idle" shape="table" title="No request yet" text="Send the request. Its steps, logs, trace and cost appear here." />
      ),
  }
}

/** One request, watched or predicted. The design stands still. */
function Watch({ p, work, choice, width }: { p: Platform; work: Exclude<Work, { kind: 'cloud' }>; choice: BenchProps['choice']; width: number }) {
  const { task, before, done, paused, replay, solve, say, miss, busy } = useGuide()
  const on = task === work
  const title = (roles: RoleId[]) => roles.map((r) => p.roles.find((x) => x.id === r)?.title ?? r).join(' and ')

  const [scene] = useState((): { title: string; graph: Graph; who?: 'user:ben'; zone?: string } => {
    const s = sceneOf()
    return { ...s, graph: arrange(s.graph, width) }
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
  // The guide stands above the bench, so it never lies on the component or the answer it asks about.
  useCue(on && !before && (options || work.kind === 'cloudrun') ? { target: work.target, above: true, options: options?.map((label) => ({ label })) } : undefined)

  return (
    <div className="cb is-watch" style={canvasHeight(scene.graph)}>
      <Simulator
        graph={graph}
        onChange={() => {}}
        title={scene.title}
        guide={{ ...lessonView(p, graph, true), kinds: [], runAs: scene.who, outage: scene.zone, fixed: true, paused, replay, go: on ? (choice?.n ?? 0) : 0, onRun: () => busy(true), onEnd: ended }}
      />
    </div>
  )
}

/** What to point at for the first check that fails. */
function checkCue(p: Platform, ch: Challenge, graph: Graph, passed: boolean[], needs: Kind[], untouched: boolean): Cue {
  const i = passed.indexOf(false)
  if (i < 0) return { target: 'send', above: true, title: 'Now send the request', text: 'Every check passes. See it work from end to end.' }
  const { label, hint } = ch.checks[i]
  const text = `${label} ${hint}`
  const has = (k: Kind) => graph.nodes.find((n) => n.kind === k)
  const missing = needs.find((k) => !has(k) && mentions(p, text, k))
  const alone = needs.map(has).find((n) => n && !graph.edges.some((e) => e.from === n.id || e.to === n.id))
  const about = (Object.keys(p.catalog) as Kind[]).find((k) => k !== 'client' && k !== 'iam' && has(k) && mentions(p, text, k))
  const target = missing ? `add-${missing}` : alone ? `node-${alone.kind}` : /\b(IAM|[Gg]rant|[Rr]evoke|access|[Rr]ole)\b/.test(text) && has('iam') ? 'node-iam' : about ? `node-${about}` : 'send'
  // The brief stands above the canvas, so the guide does not say it again.
  return { target, above: true, title: untouched ? ch.title : label, text: untouched ? `Start with this: ${label}.` : `Check ${i + 1} of ${ch.checks.length} is still open.`, hints: [hint, ...(alone ? [`${p.catalog[alone.kind].name} is not connected to anything yet. Drag from the ● of the component that calls it.`] : []), 'Send the request at any time. The step that stops it says why.'] }
}

/** A design to put right. The checks are always up to date, and the last step is to see it run. */
function Build({ p, ch, work, width }: { p: Platform; ch: Challenge; work: Extract<Work, { kind: 'cloud' }>; width: number }) {
  const { task, before, done, paused, replay, solve, say, busy } = useGuide()
  const on = task === work
  const [start] = useState(() => arrange(ch.starter(), width))
  const [graph, setGraph] = useState(start)
  const parts = useMemo(() => partsFor(p, ch), [p, ch])
  const { passed, error } = useMemo(() => evaluate(p, ch, graph), [p, ch, graph])
  const all = !error && passed.every(Boolean)
  const count = passed.filter(Boolean).length
  /** How the last request ended. `n` goes up with every run, so the line comes in again. */
  const [last, setLast] = useState<{ ok: boolean; text: string; n: number }>()
  const run = ch.runs.find((r) => r.zoneOutage) ?? ch.runs[0]
  useCue(on && !(before && !done) ? checkCue(p, ch, graph, passed, parts.needs, graph === start) : undefined)
  return (
    <div className="cb" style={canvasHeight(start)}>
      <div className="cb-task" data-guide-clear="3">
        <p>{ch.brief}</p>
        <div className="cb-side">
          <p className="cb-count">
            <Changed value={`${count} of ${ch.checks.length} checks pass`} />
          </p>
          <span className="cb-meter" aria-hidden="true">
            <i style={{ transform: `scaleX(${ch.checks.length ? count / ch.checks.length : 0})` }} />
          </span>
          <ul className="cb-checks" aria-label="Checks">
            {ch.checks.map((c, i) => {
              const Mark = passed[i] ? Check : Circle
              return (
                <li key={c.label} className={passed[i] ? 'is-over' : undefined}>
                  <span className={passed[i] ? 'gd-mark mo-yes' : 'gd-mark'} aria-hidden="true">
                    <Mark size={passed[i] ? 13 : 9} strokeWidth={3} />
                  </span>
                  {c.label}
                  <span className="visually-hidden">{passed[i] ? ', passes' : ', still open'}</span>
                </li>
              )
            })}
          </ul>
        </div>
        {last && (
          <p key={last.n} className={last.ok ? 'cb-last is-ok mo-yes' : 'cb-last is-bad mo-no'}>
            {last.text}
          </p>
        )}
        {error && <p className="cb-error">{error}</p>}
      </div>
      <Simulator
        graph={graph}
        onChange={(g) => {
          setGraph(g)
          setLast(undefined)
          say(undefined)
        }}
        title={ch.title}
        guide={{
          ...lessonView(p, graph, false),
          kinds: parts.offer, runAs: run?.runAs, outage: run?.zoneOutage ?? undefined, paused, replay, go: 0,
          onRun: () => {
            setLast(undefined)
            busy(true)
          },
          onEnd: (r) => {
            busy(false)
            const through = r.outcome === 'success'
            const stop = r.steps.find((x) => x.status === 'denied' || x.status === 'failed')
            setLast((was) => ({ ok: through && all, n: (was?.n ?? 0) + 1, text: through ? (all ? 'Last request: it got through, and every check passes.' : `Last request: it got through. ${ch.checks.length - count} still to do.`) : `Last request: stopped. ${stop?.title ?? r.summary}.` }))
            if (!on) return
            if (all) solve()
            else say(through ? `The request gets through, but one check is still open: ${ch.checks[passed.indexOf(false)]?.label}.` : stopped(r))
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
  if (!p) return <Placeholder state="loading" shape="canvas" title="Loading the simulator" />
  return (
    <PlatformContext.Provider value={p}>
      <Room key={on.visit}>
        {(width) => (work.kind === 'cloud' ? ch && <Build p={p} ch={ch} work={work} width={width} /> : <Watch p={p} work={work} choice={isWork(task) ? choice : undefined} width={width} />)}
      </Room>
    </PlatformContext.Provider>
  )
}
