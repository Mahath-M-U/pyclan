import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Play, Plus, Scissors } from 'lucide-react'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { lower } from '../tasks/kit'
import type { FlowDef, Task } from '../tasks/types'
import { Assemble } from './Assemble'
import { FlowStory } from './FlowStory'
import { LabView } from './LabView'

const Diagram = lazy(() => import('./FlowPicture').then((m) => ({ default: m.FlowPicture })))

type Work = Extract<Task, { kind: 'look' | 'flowrun' | 'flowbuild' | 'flowparts' | 'flowbreak' | 'lab' }>
const KINDS: Task['kind'][] = ['look', 'flowrun', 'flowbuild', 'flowparts', 'flowbreak', 'lab']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

/** The stages as a row, with the one at work picked out. */
function Board({ flow, at, out, onOpen }: { flow: FlowDef; at: number; out?: number; onOpen: (i: number) => void }) {
  return (
    <ol className="as-chain">
      <li className={`as-end${at >= 0 ? ' is-over' : ''}`}>{flow.start}</li>
      {flow.stages.map((s, i) => (
        <li key={s.name} data-guide={`stage-${i}`} className={`as-slot is-full${at === i ? ' is-here' : ''}${at > i ? ' is-over' : ''}${out === i ? ' is-out' : ''}`}>
          <span className="as-n" aria-hidden="true">
            {i + 1}
          </span>
          <button type="button" className="as-open" aria-pressed={at === i} onClick={() => onOpen(i)}>
            <strong>{s.name}</strong>
            {out === i && <span className="visually-hidden"> (taken out)</span>}
          </button>
          <span className="as-about as-what">{s.what}</span>
          {s.parts && <span className="as-about as-uses">Uses: {s.parts}</span>}
        </li>
      ))}
      <li className={`as-end${at >= flow.stages.length - 1 ? ' is-over' : ''}`}>{flow.end}</li>
    </ol>
  )
}

/** What each stage did, line by line, as the work goes through. */
function Trace({ flow, at, out }: { flow: FlowDef; at: number; out?: number }) {
  return (
    <section className="bn-panel fb-trace" data-guide="trace" data-guide-clear="" aria-label="Trace">
      <div className="bn-head">
        <h3>Trace</h3>
        <span>{at < 0 ? 'The plan. Press Run to follow it' : `${Math.min(at + 1, flow.stages.length)} of ${flow.stages.length}`}</span>
      </div>
      <ol>
        {flow.stages.map((s, i) => {
          const run = i <= at
          return (
            <li key={s.name} className={`${run ? 'is-over' : ''}${i === at ? ' is-here' : ''}${run && out === i ? ' is-bad' : ''}`}>
              <span className="fb-n">{i + 1}</span>
              <strong>{s.name}</strong>
              <span>{run && out === i ? `Did not happen: ${lower(s.what)}` : s.what}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** The whole workflow, run once from start to end. */
function Run({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'look' | 'flowrun' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work && work.kind === 'flowrun'
  const player = usePlayer(flow.stages.length, 1900, () => {
    if (on && !done && !before) solve(`${flow.stages.length} stages, and each one hands its result to the next. It ends with: ${lower(flow.end)}.`)
  })
  useReplay(() => player.play())
  useCue(on && !(done && !before) ? { target: 'run', hints: ['Press Run and follow the marked stage.', 'Click a stage at any time to go back to it.'] } : undefined)
  // Where the diagram and the trace scroll in their panels, the stage at work is brought into view.
  const bench = useRef<HTMLDivElement>(null)
  useEffect(() => {
    for (const [panel, part] of [['.flow-canvas', '.flow-lane.is-on'], ['.fb-trace ol', '.is-here']]) {
      const pane = bench.current?.querySelector(panel)
      const now = pane?.querySelector(part)
      if (!pane || !now) continue
      const [p, r] = [pane.getBoundingClientRect(), now.getBoundingClientRect()]
      if (r.top < p.top || r.bottom > p.bottom) pane.scrollTop += r.top - p.top - 16
    }
  }, [player.at])
  return (
    <div className="fb" ref={bench}>
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        <button type="button" className="console-run is-main" data-guide="run" onClick={() => player.play()} disabled={player.playing}>
          <Play size={15} aria-hidden="true" />
          {player.playing ? 'Running…' : player.at < 0 ? 'Run' : 'Run again'}
        </button>
      </div>
      {flow.picture ? (
        <div className="fb-picture" data-guide-clear="">
          <Suspense fallback={<p className="lp-wait">Loading the diagram…</p>}>
            <Diagram of={flow.picture} stage={player.at < 0 ? undefined : player.at} />
          </Suspense>
        </div>
      ) : (
        <FlowStory flow={flow} at={player.at} onOpen={player.open} />
      )}
      {flow.picture && <Trace flow={flow} at={player.at} />}
    </div>
  )
}

/** Put every stage where its job is, then see the finished chain run. */
function Build({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'flowbuild' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work
  const names = flow.stages.map((s) => s.name)
  const [from, to] = work.range ?? [0, names.length - 1]
  const [built, setBuilt] = useState(before)
  const player = usePlayer(names.length, 700, () => {
    if (on && !done && !before) solve(work.recall ? `From memory: ${names.join(', then ')}.` : 'It runs from end to end. You put every stage where its work is needed.')
  })
  useReplay(() => built && player.play())
  // On a question after this step, the finished chain stands, not a half-built one.
  if (built || !on) {
    return (
      <div className="fb">
        <FlowStory flow={flow} at={player.playing || player.at >= 0 ? player.at : names.length - 1} onOpen={player.open} />
      </div>
    )
  }
  return (
    <Assemble
      items={names}
      given={names.map((_, i) => i < from || i > to)}
      about={work.recall ? undefined : flow.stages.map((s) => s.what)}
      on={on}
      noun="stage"
      mixKey={flow.title + work.id}
      start={flow.start}
      end={flow.end}
      ask={(i) => ({
        title: work.recall ? (i === from ? work.ask : `What comes after ${names[i - 1]}?`) : i === from ? work.ask : 'And here?',
        hints: work.recall ? [`Here it has to do this: ${lower(flow.stages[i].what)}`] : [`Look for the name that says this in a word or two.`, `It starts with “${names[i][0]}”.`],
      })}
      wrong={(item, i) => {
        const s = flow.stages[names.indexOf(item)]
        return work.recall ? `${item} comes ${names.indexOf(item) > i ? 'later' : 'earlier'}. Its job: ${lower(s.what)}` : `${item} does something else: ${lower(s.what)}`
      }}
      onDone={() => {
        setBuilt(true)
        player.play()
      }}
    />
  )
}

/** Give every job the service that does it. */
function Parts({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'flowparts' }> }) {
  const { task, solve } = useGuide()
  const parts = work.pairs.map((p) => p[0])
  const stage = (job: string) => flow.stages.find((s) => s.what === job)?.name ?? ''
  return (
    <Assemble
      items={parts}
      heads={work.pairs.map((p) => stage(p[1]))}
      about={work.pairs.map((p) => p[1])}
      on={task === work}
      noun="service"
      mixKey={flow.title + work.id}
      ask={(i) => ({ title: i ? `And for ${stage(work.pairs[i][1])}?` : work.ask, hints: ['What does this stage need most: to store, to compute, to decide, or to pass on?', `It is one of these two: ${[parts[i], parts[(i + 1) % parts.length]].sort().join(' or ')}.`] })}
      wrong={(item) => `${item} is needed for ${stage(work.pairs[parts.indexOf(item)][1])}: ${lower(work.pairs[parts.indexOf(item)][1])}`}
      onDone={() => solve('Every stage has the service that does its main job. The full design adds a few more around them.')}
    />
  )
}

/** Take one stage away, see what is missing, and put it back. */
function Break({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'flowbreak' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work
  const [out, setOut] = useState<number>()
  const [seen, setSeen] = useState<number>()
  const player = usePlayer(flow.stages.length, 900, () => {
    if (out !== undefined) setSeen(out)
    else if (on && seen !== undefined && !done && !before) solve(`With ${flow.stages[seen].name} back in place, this happens again: ${lower(flow.stages[seen].what)}`)
  })
  useReplay(() => player.play())
  const missing = out !== undefined ? flow.stages[out] : undefined
  const next = out !== undefined ? flow.stages[out + 1] : undefined
  useCue(
    !on || (done && !before)
      ? undefined
      : missing && seen !== out
        ? { target: 'run', title: `Run it without ${missing.name}`, text: 'What do you expect to be missing at the end?' }
        : missing
          ? { target: 'mend', title: `This is what ${missing.name} was for`, text: `Nobody does this now: ${lower(missing.what)} ${next ? `${next.name} works with what it gets, and does not know that something is missing.` : 'What comes out looks finished, and is not.'} Put it back.` }
          : seen !== undefined
            ? { target: 'run', title: 'Run it again', text: 'The chain is whole.' }
            : { target: 'cut', title: work.ask, text: 'Choose any stage. You can put it back.', hints: ['Take out the one whose use you are least sure of.'] },
  )
  return (
    <div className="fb">
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        <button type="button" className="console-run is-main" data-guide="run" onClick={() => player.play()} disabled={player.playing}>
          <Play size={15} aria-hidden="true" />
          {player.playing ? 'Running…' : 'Run'}
        </button>
      </div>
      <Board flow={flow} at={player.at} out={out} onOpen={player.open} />
      <div className="fb-cut" data-guide={missing ? 'mend' : 'cut'} role="group" aria-label={missing ? 'Repair the chain' : 'Take out a stage'}>
        {missing ? (
          <button
            type="button"
            className="as-card"
            disabled={player.playing}
            onClick={() => {
              setOut(undefined)
              player.open(-1)
            }}
          >
            <Plus size={15} aria-hidden="true" />
            Put {missing.name} back
          </button>
        ) : (
          flow.stages.map((s, i) => (
            <button
              key={s.name}
              type="button"
              className="as-card"
              disabled={player.playing}
              onClick={() => {
                setOut(i)
                setSeen(undefined)
                player.open(-1)
              }}
            >
              <Scissors size={15} aria-hidden="true" />
              Take out {s.name}
            </button>
          ))
        )}
      </div>
      <Trace flow={flow} at={player.at} out={out} />
    </div>
  )
}

/** The bench of the AI track and of whole systems: a chain of stages to run, build, break and try out. */
export function FlowBench({ lesson }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  const flow = lesson.flow!
  switch (work.kind) {
    case 'look':
    case 'flowrun':
      return <Run key={on.visit} flow={flow} work={work} />
    case 'flowbuild':
      return <Build key={on.visit} flow={flow} work={work} />
    case 'flowparts':
      return <Parts key={on.visit} flow={flow} work={work} />
    case 'flowbreak':
      return <Break key={on.visit} flow={flow} work={work} />
    case 'lab':
      return <LabView key={on.visit} id={work.lab} goal={work.goal} on={task === work} />
  }
}
