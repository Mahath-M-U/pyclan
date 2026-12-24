import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Play, Plus, Scissors } from 'lucide-react'
import { Placeholder } from '../guide/Placeholder'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { FlowAssemble } from '../flow/FlowAssemble'
import type { Port, Slot } from '../flow/FlowAssemble'
import { driveOf, runFlow } from '../flow/run'
import { useScript } from '../flow/scripts/load'
import { TraceView } from '../flow/TraceView'
import type { FlowRun, RunScript, Span, Status } from '../flow/types'
import { flowGroups, isPlain, stageDrive } from '../inspect/flow'
import { Inspector } from '../inspect/Inspector'
import { lower } from '../tasks/kit'
import type { FlowDef, Task } from '../tasks/types'
import { FlowStory } from './FlowStory'
import { LabView } from './LabView'

const Diagram = lazy(() => import('./FlowPicture').then((m) => ({ default: m.FlowPicture })))

type Work = Extract<Task, { kind: 'look' | 'flowrun' | 'flowbuild' | 'flowparts' | 'flowbreak' | 'lab' }>
const KINDS: Task['kind'][] = ['look', 'flowrun', 'flowbuild', 'flowparts', 'flowbreak', 'lab']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

interface Chain {
  flow: FlowDef
  script: RunScript
}

/** How long one span stays lit. A long run is not made to wait for each. */
const beat = (spans: number) => Math.round(Math.max(650, Math.min(1400, 8000 / spans)))

/** The player's step, with the first one on show as soon as it starts, so nothing flashes empty. */
const shownAt = (player: { at: number; playing: boolean }) => (player.playing ? Math.max(0, player.at) : player.at)

/** The class of a bench. A plain run has no tokens and no real times, so the trace's totals are left out. */
const benchOf = ({ flow, script }: Chain) => (isPlain(script, flow) ? 'fb is-plain' : 'fb')

/** The last span of a stage, which is where the run stands once the stage is done. */
const endOf = (run: FlowRun, stage: number) => run.spans.findLastIndex((s) => s.stage === stage)

function RunButton({ player, ran }: { player: { playing: boolean; play: () => void }; ran: boolean }) {
  return (
    <button type="button" className="console-run is-main" data-guide="run" onClick={() => player.play()} disabled={player.playing}>
      <Play size={15} aria-hidden="true" />
      {player.playing ? 'Running…' : ran ? 'Run again' : 'Run'}
    </button>
  )
}

/** The whole workflow, run once from start to end: the picture, what is held, and the trace of it. */
function Run({ flow, script, work }: Chain & { work: Extract<Work, { kind: 'look' | 'flowrun' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work && work.kind === 'flowrun'
  // In Understand only the picture is wanted: the state and the trace belong to Observe.
  const reading = task.phase === 'understand'
  const run = useMemo(() => runFlow(script), [script])
  const player = usePlayer(run.spans.length, beat(run.spans.length), () => {
    if (on && !done && !before) solve(`${flow.stages.length} stages, and each one hands its result to the next. It ends with: ${lower(flow.end)}.`)
  })
  useReplay(() => player.play())
  useCue(!on ? undefined : done && !before ? { above: true } : { above: true, target: 'run', hints: ['Press Run and follow the marked stage.', 'Click a row of the trace at any time to go back to it.'] })
  const at = shownAt(player)
  const drive = useMemo(() => stageDrive(driveOf(run, at), run, at), [run, at])
  const groups = useMemo(() => flowGroups(flow, script, run, at), [flow, script, run, at])
  // What the step added stands at the foot of a long list, so the list goes to it. A panel with a token bar stays at the bar.
  const side = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const panel = side.current?.querySelector('.in-panel')
    const row = panel && [...panel.querySelectorAll('.is-new, .is-changed')].at(-1)
    if (!panel || !row || panel.querySelector('.in-bar')) return
    const [p, r] = [panel.getBoundingClientRect(), row.getBoundingClientRect()]
    if (r.bottom > p.bottom) panel.scrollTop += Math.min(r.bottom - p.bottom + 8, r.top - p.top - 8)
    else if (r.top < p.top) panel.scrollTop -= p.top - r.top + 8
  }, [groups])
  const stage = at < 0 ? undefined : run.spans[at].stage
  const picture = flow.picture ? (
    <div className="fb-picture" data-guide-clear="">
      <Suspense fallback={<Placeholder state="loading" shape="canvas" title="Loading the diagram" />}>
        <Diagram of={flow.picture} stage={stage} drive={drive} />
      </Suspense>
    </div>
  ) : (
    <FlowStory flow={flow} at={stage ?? -1} onOpen={(i) => player.open(endOf(run, i))} />
  )
  return (
    <div className={`${benchOf({ flow, script })}${reading ? ' is-fill' : ''}`}>
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        <RunButton player={player} ran={at >= 0} />
      </div>
      {reading ? (
        picture
      ) : (
        <>
          <p className="fb-request">
            <span>{isPlain(script, flow) ? 'Starts with' : 'The request'}</span>
            {script.request}
          </p>
          <div className="fb-split">
            <div className="fb-main">{picture}</div>
            <div className="fb-side" ref={side} data-guide-clear="">
              <Inspector title="Inside the run" groups={groups} idle={at < 0 ? 'Press Run. What is sent, what is held and what changes show here, step by step.' : undefined} />
            </div>
          </div>
          <TraceView run={run} at={at} onOpen={player.open} />
        </>
      )}
    </div>
  )
}

/** A few lines, without the ones that say the same twice. */
const few = (lines: (string | undefined)[], most = 2) => [...new Set(lines.filter((l): l is string => !!l))].slice(0, most)

/** What each stage takes in and must hand on, as far as the run of it says. */
function contractsOf(flow: FlowDef, script: RunScript): Omit<Slot, 'head'>[] {
  const plain = isPlain(script, flow)
  const n = flow.stages.length
  return flow.stages.map((s, i) => {
    // Without a script of its own there is only what the flow says, and its example where it has one.
    if (plain) {
      const before = i ? flow.stages[i - 1].example : flow.sample
      const gets = before ?? (i ? `What place ${i} hands on.` : flow.start)
      const hands = s.example ?? (i === n - 1 ? flow.end : `What place ${i + 2} needs, to do this: ${lower(flow.stages[i + 1].what)}`)
      return { job: s.what, gets: { keys: [], lines: [gets], code: !!before }, hands: { keys: [], lines: [hands], code: !!s.example } }
    }
    const own = script.spans.filter((x) => x.stage === i)
    const made = new Set(own.flatMap((x) => x.gives ?? []))
    const wanted = [...new Set(own.flatMap((x) => x.needs ?? []))].filter((k) => !made.has(k))
    const used = [...made].filter((k) => script.spans.some((x) => x.stage !== i && x.needs?.includes(k)))
    const given = used.length ? used : [...made]
    const source = (key: string) => script.spans.find((x) => x.stage !== i && x.gives?.includes(key))
    const gets: Port = { code: true, keys: wanted.slice(0, 4), lines: wanted.length ? few(wanted.map((k) => source(k)?.output[0])) : few(i ? (script.spans.findLast((x) => x.stage === i - 1)?.output ?? []) : [script.request]) }
    const givers = own.filter((x) => x.gives?.some((k) => given.includes(k)))
    const hands: Port = { code: true, keys: given.slice(0, 4), lines: few((givers.length ? givers : own.slice(-1)).flatMap((x) => x.output.slice(0, 1))) }
    return { job: s.what, gets, hands }
  })
}

/** Put every stage where its job is, then see the finished chain run. */
function Build({ flow, script, work }: Chain & { work: Extract<Work, { kind: 'flowbuild' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work
  const names = flow.stages.map((s) => s.name)
  const [from, to] = work.range ?? [0, names.length - 1]
  const [built, setBuilt] = useState(before)
  const slots = useMemo(() => contractsOf(flow, script), [flow, script])
  const run = useMemo(() => runFlow(script), [script])
  const player = usePlayer(run.spans.length, Math.round(beat(run.spans.length) * 0.7), () => {
    if (on && !done && !before) solve(work.recall ? `From memory: ${names.join(', then ')}.` : 'It runs from end to end. You put every stage where its work is needed.')
  })
  useReplay(() => built && player.play())
  // On a question after this step, the finished chain stands, not a half-built one.
  const over = built || !on
  const at = !over ? -1 : player.playing || player.at >= 0 ? shownAt(player) : run.spans.length - 1
  return (
    <div className={`${benchOf({ flow, script })} is-fill`}>
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        {over && <RunButton player={player} ran />}
      </div>
      <FlowAssemble
        items={names}
        slots={slots}
        given={names.map((_, i) => i < from || i > to)}
        recall={work.recall}
        on={on}
        complete={over}
        noun="stage"
        mixKey={flow.title + work.id}
        start={flow.start}
        end={flow.end}
        lit={over && at >= 0 ? run.spans[at].stage : undefined}
        onOpen={(i) => player.open(endOf(run, i))}
        ask={(i) => ({
          title: work.recall ? (i === from ? work.ask : `What comes after ${names[i - 1]}?`) : i === from ? work.ask : 'And here?',
          hints: work.recall ? [`Here it has to do this: ${lower(flow.stages[i].what)}`] : ['Look for the name that says this in a word or two.', `It starts with “${names[i][0]}”.`],
        })}
        wrong={(item, i) => {
          const s = flow.stages[names.indexOf(item)]
          return work.recall ? `${item} comes ${names.indexOf(item) > i ? 'later' : 'earlier'}. Its job: ${lower(s.what)}` : `${item} does something else: ${lower(s.what)}`
        }}
        onDone={() => {
          setBuilt(true)
          player.play()
        }}
      >
        <TraceView run={run} at={at} onOpen={player.open} />
      </FlowAssemble>
    </div>
  )
}

/** Give every job the service that does it. */
function Parts({ flow, script, work }: Chain & { work: Extract<Work, { kind: 'flowparts' }> }) {
  const { task, before, solve } = useGuide()
  const on = task === work
  const parts = work.pairs.map((p) => p[0])
  const places = work.pairs.map((p) => flow.stages.findIndex((s) => s.what === p[1]))
  const stage = (job: string) => flow.stages.find((s) => s.what === job)?.name ?? ''
  const [built, setBuilt] = useState(before)
  const all = useMemo(() => contractsOf(flow, script), [flow, script])
  const run = useMemo(() => runFlow(script), [script])
  const player = usePlayer(run.spans.length, Math.round(beat(run.spans.length) * 0.7))
  useReplay(() => built && player.play())
  const over = built || !on
  const at = !over ? -1 : player.playing || player.at >= 0 ? shownAt(player) : run.spans.length - 1
  const lit = over && at >= 0 ? places.indexOf(run.spans[at].stage) : -1
  return (
    <div className={`${benchOf({ flow, script })} is-fill`}>
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        {over && <RunButton player={player} ran />}
      </div>
      <FlowAssemble
        items={parts}
        slots={work.pairs.map((p, i) => ({ ...(all[places[i]] ?? { gets: { keys: [], lines: [] }, hands: { keys: [], lines: [] } }), head: stage(p[1]), job: p[1] }))}
        on={on}
        complete={over}
        noun="service"
        mixKey={flow.title + work.id}
        start={flow.start}
        end={flow.end}
        lit={lit < 0 ? undefined : lit}
        onOpen={(i) => player.open(endOf(run, places[i]))}
        ask={(i) => ({ title: i ? `And for ${stage(work.pairs[i][1])}?` : work.ask, hints: ['What does this stage need most: to store, to compute, to decide, or to pass on?', `It is one of these two: ${[parts[i], parts[(i + 1) % parts.length]].sort().join(' or ')}.`] })}
        wrong={(item) => `${item} is needed for ${stage(work.pairs[parts.indexOf(item)][1])}: ${lower(work.pairs[parts.indexOf(item)][1])}`}
        onDone={() => {
          setBuilt(true)
          solve('Every stage has the service that does its main job. The full design adds a few more around them.')
          player.play()
        }}
      >
        <TraceView run={run} at={at} onOpen={player.open} />
      </FlowAssemble>
    </div>
  )
}

const TAG: Record<Status, string> = { ok: 'OK', degraded: 'Degraded', error: 'Error', skipped: 'Skipped', removed: 'Taken out' }
const WORST: Status[] = ['removed', 'error', 'skipped', 'degraded', 'ok']

const changed = (now: Span, was: Span | undefined) => !was || now.status !== was.status || now.output.join('\n') !== was.output.join('\n')
const time = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s`)

/** The run with a stage and without it, side by side: how it ends, what it costs, and which steps came out differently. */
function Compare({ name, full, run, plain }: { name: string; full: FlowRun; run: FlowRun; plain: boolean }) {
  const was = new Map(full.spans.map((s) => [s.id, s]))
  const moved = run.spans.filter((s) => changed(s, was.get(s.id)))
  const facts = (r: FlowRun): [string, string][] => {
    const tokens = r.tokens.in + r.tokens.out
    // A plain run has made up times for its steps, so it is told by its steps alone.
    return plain
      ? [['Steps as usual', `${r.spans.filter((s) => s.status === 'ok').length} of ${r.spans.length}`]]
      : [['Time', time(r.total)], ...(full.tokens.in + full.tokens.out ? [['Tokens', tokens.toLocaleString('en-US')] as [string, string]] : []), ...(full.llmCalls ? [['Model calls', String(r.llmCalls)] as [string, string]] : [])]
  }
  return (
    <div className="fk-compare mo-enter" data-guide-clear="">
      {(
        [
          [`With ${name}`, full, true],
          [`Without ${name}`, run, false],
        ] as const
      ).map(([title, r, whole]) => (
        <section key={title} className={`fk-side ${whole ? 'is-with' : 'is-without'}`} aria-label={title}>
          <h4>{title}</h4>
          <p className="fk-result">
            <span>Result</span>
            {r.result}
          </p>
          <dl>
            {facts(r).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {!whole && moved.length > 0 && (
            <>
              <h5>Steps that changed</h5>
              <ul>
                {moved.map((s) => (
                  <li key={s.id}>
                    <code>{s.name}</code>
                    <span className={`tr-tag is-${s.status === 'ok' ? 'changed' : s.status}`}>{s.status === 'ok' ? 'Changed' : TAG[s.status]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      ))}
      {!plain && <p className="fk-note">Times and tokens are illustrative.</p>}
    </div>
  )
}

/** Take one stage away, see what is missing, and put it back. */
function Break({ flow, script, work }: Chain & { work: Extract<Work, { kind: 'flowbreak' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work
  const [out, setOut] = useState<number>()
  const [seen, setSeen] = useState<number>()
  const full = useMemo(() => runFlow(script), [script])
  const run = useMemo(() => (out === undefined ? full : runFlow(script, out)), [script, full, out])
  const player = usePlayer(run.spans.length, Math.round(beat(run.spans.length) * 0.7), () => {
    if (out !== undefined) setSeen(out)
    else if (on && seen !== undefined && !done && !before) solve(`With ${flow.stages[seen].name} back in place, this happens again: ${lower(flow.stages[seen].what)}`)
  })
  useReplay(() => player.play())
  // Before anything is pressed, the whole run stands finished, so there is something to take from.
  const at = player.playing || player.at >= 0 ? shownAt(player) : run.spans.length - 1
  const missing = out !== undefined ? flow.stages[out] : undefined
  const next = out !== undefined ? flow.stages[out + 1] : undefined
  useCue(
    !on
      ? undefined
      : done && !before
        ? { above: true }
        : missing && seen !== out
          ? { above: true, target: 'run', title: `Run it without ${missing.name}`, text: 'What do you expect to be missing at the end?' }
          : missing
            ? { above: true, target: 'mend', title: `This is what ${missing.name} was for`, text: `Nobody does this now: ${lower(missing.what)} ${next ? `${next.name} works with what it gets, and does not know that something is missing.` : 'What comes out looks finished, and is not.'} Put it back.` }
            : seen !== undefined
              ? { above: true, target: 'run', title: 'Run it again', text: 'The chain is whole.' }
              : { above: true, target: 'cut', title: work.ask, text: 'Choose any stage. You can put it back.', hints: ['Take out the one whose use you are least sure of.'] },
  )
  const toggle = (i: number) => {
    if (out === i) setOut(undefined)
    else {
      setOut(i)
      setSeen(undefined)
    }
    // It plays at once, so one click shows what the change does.
    player.play()
  }
  return (
    <div className={benchOf({ flow, script })}>
      <div className="fb-bar">
        <h3>{flow.title}</h3>
        <RunButton player={player} ran />
      </div>
      <ol className="fk-chain" data-guide={missing ? undefined : 'cut'} data-guide-clear="" aria-label={`The chain. ${flow.start}, then each stage, then ${flow.end}`}>
        {flow.stages.map((s, i) => {
          const reached = run.spans.filter((x, k) => x.stage === i && k <= at)
          const status = out === i ? 'removed' : reached.length ? WORST.find((w) => reached.some((x) => x.status === w))! : undefined
          const here = at >= 0 && run.spans[at].stage === i && player.playing
          return (
            <li key={s.name} data-guide={`stage-${i}`} className={`fk-card${status ? ` is-${status}` : ''}${here ? ' is-here' : ''}`}>
              <button type="button" className="fk-open" onClick={() => player.open(endOf(run, i))} aria-label={`Show ${s.name} in the trace`}>
                <span className="fk-n" aria-hidden="true">
                  {i + 1}
                </span>
                <strong>{s.name}</strong>
              </button>
              <p>{s.what}</p>
              {s.parts && <p className="fk-uses">Uses: {s.parts}</p>}
              <div className="fk-foot">
                {status && status !== 'ok' && <span className={`tr-tag is-${status}`}>{TAG[status]}</span>}
                <button type="button" className="fk-cut mo-press" data-guide={out === i ? 'mend' : undefined} disabled={out !== undefined && out !== i} aria-disabled={player.playing || undefined} onClick={() => !player.playing && toggle(i)}>
                  {out === i ? <Plus size={14} aria-hidden="true" /> : <Scissors size={14} aria-hidden="true" />}
                  {out === i ? 'Put back' : 'Take out'}
                  <span className="visually-hidden"> {s.name}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      {missing && seen === out && !player.playing && <Compare name={missing.name} full={full} run={run} plain={isPlain(script, flow)} />}
      <TraceView run={run} at={at} onOpen={player.open} compare={out === undefined ? undefined : full} />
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
  const script = useScript(lesson)
  if (work.kind === 'lab') return <LabView key={on.visit} id={work.lab} goal={work.goal} on={task === work} />
  if (!script) return <Placeholder state="loading" shape="canvas" title="Loading the run" />
  const chain = { flow, script }
  switch (work.kind) {
    case 'look':
    case 'flowrun':
      return <Run key={on.visit} {...chain} work={work} />
    case 'flowbuild':
      return <Build key={on.visit} {...chain} work={work} />
    case 'flowparts':
      return <Parts key={on.visit} {...chain} work={work} />
    case 'flowbreak':
      return <Break key={on.visit} {...chain} work={work} />
  }
}
