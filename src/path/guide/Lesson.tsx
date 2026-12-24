import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType, KeyboardEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Circle, Compass, Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import { CodeBlock } from '../../components/CodeBlock'
import { CodeText } from '../../components/CodeText'
import { FlowSpeed } from '../../components/FlowSpeed'
import { InfoTip } from '../../components/InfoTip'
import { CLOUD_SPEED, COMPOSITE_SPEED, useFlowSpeed } from '../../lib/flowSpeed'
import { useSessionState } from '../../lib/storage/session'
import { trackOf } from '../course'
import type { PathModule } from '../modules'
import { journeyOf, openLesson, solve as save, useProgress } from '../progress'
import { DepthView } from '../depth/DepthView'
import { useDepth } from '../depth/load'
import { useTasks } from '../tasks/load'
import { PHASES } from '../tasks/types'
import type { BenchId, CloudId, ErpId, PathEntry, PathLesson, Task, TaskKind, Teach } from '../tasks/types'
import { Pick } from '../play/Pick'
import { PictureView } from '../play/PictureView'
import { Place } from '../play/Place'
import { Sort } from '../play/Sort'
import type { TaskProps } from '../play/TaskProps'
import { Coach } from './Coach'
import { Finish } from './Finish'
import { Placeholder } from './Placeholder'
import { GuideContext, pageTop, useReducedMotion } from './guide'
import type { Cue, Guide } from './guide'
import './guide.css'
import '../bench/cloud.css'
import '../bench/css/panels.css'
import '../bench/css/python.css'
import '../bench/css/git.css'
import '../bench/css/assemble.css'
import '../bench/css/flow.css'
import '../bench/css/labs.css'
import '../bench/css/erp.css'
import '../bench/css/landscape.css'
import '../bench/css/auth.css'
import '../bench/css/connect.css'
import '../bench/css/styles.css'

export interface BenchProps {
  lesson: PathLesson
  cloud: CloudId
  /** The option the reader chose in the guide; `n` goes up with every choice. */
  choice?: { i: number; n: number }
}

// Every bench brings its own engine, so it loads with the first lesson that is worked on it.
const BENCHES: Record<BenchId, ComponentType<BenchProps>> = {
  python: lazy(() => import('../bench/PythonBench').then((m) => ({ default: m.PythonBench }))),
  git: lazy(() => import('../bench/GitBench').then((m) => ({ default: m.GitBench }))),
  cloud: lazy(() => import('../bench/CloudBench').then((m) => ({ default: m.CloudBench }))),
  flow: lazy(() => import('../bench/FlowBench').then((m) => ({ default: m.FlowBench }))),
  erp: lazy(() => import('../bench/ErpBench').then((m) => ({ default: m.ErpBench }))),
  landscape: lazy(() => import('../bench/LandscapeBench').then((m) => ({ default: m.LandscapeBench }))),
  auth: lazy(() => import('../bench/AuthBench').then((m) => ({ default: m.AuthBench }))),
  connect: lazy(() => import('../bench/ConnectBench').then((m) => ({ default: m.ConnectBench }))),
  style: lazy(() => import('../bench/StyleBench').then((m) => ({ default: m.StyleBench }))),
}

/** Short questions stand above the bench; everything else is done on it. */
const QUESTIONS = { pick: Pick, place: Place, sort: Sort } as unknown as Partial<Record<TaskKind, ComponentType<TaskProps>>>

const PHASE_NAME = { understand: 'Understand', observe: 'Observe', build: 'Build', experiment: 'Experiment', verify: 'Verify' } as const

const NAMES: Partial<Record<TaskKind, string>> = { look: 'Get the idea', place: 'Match them', sort: 'Sort them', pick: 'Check yourself', type: 'Predict the output', write: 'Write it yourself' }
const nameOf = (t: Task) => t.name ?? NAMES[t.kind] ?? t.ask

/** Words, then terms, then code or a picture: always one under the other, so no hole opens beside a short block. */
/** What the reader will be able to do. It stands behind an icon at the title, so the lesson itself gets the room. */
const isGoals = (p: Teach['picture']) => p?.type === 'boxes' && !!p.goals

function Goals({ lesson }: { lesson: PathLesson }) {
  const goals = lesson.tasks.flatMap((t) => (t.teach?.picture?.type === 'boxes' && t.teach.picture.goals ? t.teach.picture.boxes : []))
  if (!goals.length) return null
  return (
    <InfoTip label="What you will be able to do">
      <strong>By the end you can</strong>
      <ul>
        {goals.map((g) => (
          <li key={g.label}>{g.detail}</li>
        ))}
      </ul>
    </InfoTip>
  )
}

function TeachView({ teach }: { teach: Teach }) {
  return (
    <div className="gd-brief" data-guide-clear="3">
      {teach.text && (
        <div className="gd-text">
          {teach.text.map((t) => (
            <p key={t}>
              <CodeText text={t} />
            </p>
          ))}
        </div>
      )}
      {teach.notes && (
        <dl className="gd-notes">
          {teach.notes.map(([name, what]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <CodeText text={what} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {teach.code && <CodeBlock code={teach.code} shell={teach.shell} />}
      {teach.picture && !isGoals(teach.picture) && <PictureView of={teach.picture} />}
    </div>
  )
}

/** Where to begin: the first task that is not done. */
const firstOpen = (tasks: Task[], done: string[]) => {
  const at = tasks.findIndex((t) => !done.includes(t.id))
  return at < 0 ? 0 : at
}

/** Time to read what was found out, before the guide goes on. */
const readingTime = (text: string) => Math.min(12, Math.max(3, 1.6 + text.length * 0.05))

function Phases({ lesson, now, done, onOpen }: { lesson: PathLesson; now?: Task; done: string[]; onOpen: (i: number) => void }) {
  const phases = PHASES.filter((p) => lesson.tasks.some((t) => t.phase === p))
  // A phase opens once everything before it is done.
  const reached = firstOpen(lesson.tasks, done)
  const all = lesson.tasks.every((t) => done.includes(t.id))
  return (
    <ol className="gd-phases" aria-label="Phases of the lesson">
      {phases.map((p) => {
        const tasks = lesson.tasks.filter((t) => t.phase === p)
        const first = lesson.tasks.indexOf(tasks[0])
        const over = tasks.every((t) => done.includes(t.id))
        const here = now?.phase === p
        return (
          <li key={p} className={`${here ? 'is-here' : ''}${over ? ' is-over' : ''}`}>
            <button type="button" aria-current={here ? 'step' : undefined} disabled={!here && !over && !all && first > reached} onClick={() => onOpen(over ? first : lesson.tasks.findIndex((t) => t.phase === p && !done.includes(t.id)))}>
              {over && <Check size={14} strokeWidth={2.6} aria-hidden="true" />}
              {PHASE_NAME[p]}
              {over && <span className="visually-hidden">, done</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

interface RunProps {
  lesson: PathLesson
  entry: PathEntry
  module: PathModule
  cloud: CloudId
  erp: ErpId
}

function Run({ lesson, entry, module, cloud, erp }: RunProps) {
  const progress = useProgress()
  const done = useMemo(() => progress.solved[lesson.id] ?? [], [progress, lesson.id])
  /** Positions in the lesson, in the order they are shown. A missed task is added again at the end. */
  const [queue, setQueue] = useState(() => lesson.tasks.map((_, i) => i))
  // A reload goes back to the step that was open, if the reader had got that far. Never past the first step left to do.
  const [keptStep, keepStep] = useSessionState(`step:${lesson.id}`, '')
  const [start] = useState(() => {
    const open = firstOpen(lesson.tasks, done)
    const kept = lesson.tasks.findIndex((t) => t.id === keptStep)
    return kept >= 0 && (done.includes(lesson.tasks[open].id) || kept <= open) ? kept : open
  })
  const [at, setAt] = useState(start)
  const [before, setBefore] = useState(() => done.includes(lesson.tasks[start].id))
  const [visit, setVisit] = useState(0)
  const [scoreBefore] = useState(() => journeyOf(progress).share)
  const [why, setWhy] = useState<string>()
  const [missed, setMissed] = useState(false)
  const [feedback, setFeedback] = useState<string>()
  const [cue, setCue] = useState<Cue>()
  /** Where the guide of this step stands, also when the bench has nothing more to point at. */
  const [stands, setStands] = useState(false)
  const [busy, setBusy] = useState(false)
  const [held, setHeld] = useState(false)
  const [paused, setPaused] = useState(false)
  const [open, setOpen] = useState(true)
  const [replay, setReplay] = useState(0)
  const [reset, setReset] = useState(0)
  const [tries, setTries] = useState<number[]>([])
  const usual = lesson.bench === 'cloud' ? CLOUD_SPEED : ['flow', 'connect', 'landscape', 'erp'].includes(lesson.bench) ? COMPOSITE_SPEED : 1
  const [speed, setSpeed] = useFlowSpeed(usual)
  const { depth, loading } = useDepth(lesson, cloud, erp)
  const reduced = useReducedMotion()
  const frame = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  const task = at < queue.length ? lesson.tasks[queue[at]] : undefined
  const isDone = !!task && done.includes(task.id)
  const Question = task && QUESTIONS[task.kind]
  const Bench = BENCHES[lesson.bench]
  /** Done now, and not only on an earlier visit. */
  const fresh = isDone && !before
  const over = !!task && (fresh || missed || (isDone && !!Question))

  const go = useCallback((to: number, from: number[] = queue, focus = true) => {
    const next = lesson.tasks[from[to]]
    moved.current = focus
    setAt(to)
    // Written only when the reader moves, so clearing the view state is not undone at once.
    keepStep(next?.id ?? '')
    setVisit((v) => v + 1)
    setBefore(!!next && done.includes(next.id))
    setWhy(undefined)
    setMissed(false)
    setFeedback(undefined)
    setCue(undefined)
    setStands(false)
    setTries([])
    setHeld(false)
  }, [queue, lesson.tasks, done, keepStep])

  // Focus moves to what the step asks, but only when the reader moved on by hand: it must not leave a terminal they are typing in.
  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true })
    moved.current = false
    // The guide brings its own part into view. A question, and the end of the lesson, start at their first line.
    const top = visit > 0 && title.current?.closest('.gd-question, .lp-finish') ? title.current.getBoundingClientRect().top - pageTop() - 40 : 0
    if (top < 0 || top > window.innerHeight / 2) window.scrollBy({ top, behavior: reduced ? 'instant' : 'smooth' })
  }, [visit, reduced])

  const id = task?.id
  const solve = useCallback((text?: string) => {
    if (!id) return
    save(lesson.id, id)
    setBefore(false)
    setFeedback(undefined)
    setWhy(text ?? '')
  }, [lesson.id, id])
  const miss = useCallback(() => {
    setMissed(true)
    setQueue((q) => (q.includes(q[at], at + 1) ? q : [...q, q[at]]))
  }, [at])

  const point = useCallback((next: Cue | undefined) => {
    setCue(next)
    if (next) setStands(!!next.above)
  }, [])

  const guide = useMemo<Guide | undefined>(
    () => task && { task, visit, before, done: isDone && !before, paused, replay, solve, say: setFeedback, cue: point, busy: setBusy, miss, usual },
    [task, visit, before, isDone, paused, replay, solve, point, miss, usual],
  )

  const said = (missed && !fresh ? feedback : why || task?.why) || 'Done.'
  // After a run it goes on by itself, unless the reader paused it, is reading in the guide, or has to come back to it.
  const goesOn = !!task && !Question && fresh && !busy && !paused && !held && open
  // Reading takes as long on every bench, so only a speed the reader chose counts here.
  const wait = (readingTime(said) / speed) * usual
  useEffect(() => {
    if (!goesOn) return
    const timer = window.setTimeout(() => go(at + 1, queue, false), wait * 1000)
    return () => window.clearTimeout(timer)
  }, [goesOn, wait, go, at, queue])

  const onKeyDown = (e: KeyboardEvent) => {
    // A key the simulator has used already, such as G for its grid, is not for the guide.
    if (e.defaultPrevented || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (key === 'h') frame.current?.querySelector<HTMLButtonElement>('[data-guide-hint]')?.click()
    else if (key === 'n' && over) go(at + 1)
    else if (key === 'p') setPaused((v) => !v)
    else if (key === 'g') setOpen((v) => !v)
    else return
    e.preventDefault()
  }

  if (!task || !guide) {
    return (
      <Finish
        lesson={lesson}
        entry={entry}
        module={module}
        before={scoreBefore}
        title={title}
        open={lesson.tasks.filter((t) => t.kind !== 'look' && !done.includes(t.id))}
        onOpen={() => {
          const left = lesson.tasks.flatMap((t, i) => (t.kind === 'look' || done.includes(t.id) ? [] : [i]))
          const next = [...queue, ...left]
          setQueue(next)
          go(queue.length, next)
        }}
        onAgain={() => go(0)}
      />
    )
  }

  const inPhase = lesson.tasks.filter((t) => t.phase === task.phase)
  const options = cue?.options?.map((o, i) => ({ ...o, state: tries.includes(i) ? (fresh && tries.at(-1) === i ? ('right' as const) : ('wrong' as const)) : undefined }))
  const step = `${PHASE_NAME[task.phase ?? 'verify']} · ${inPhase.indexOf(task) + 1} of ${inPhase.length}`

  // The depth of the subject is read once, with the first step of Understand.
  const reading = task.phase === 'understand' && lesson.tasks.find((t) => t.phase === 'understand') === task
  const deep = reading && (!!depth || loading)
  /** There is only something to read, so the depth takes the place of the bench, with the bench's diagram as one of its tabs. */
  const inPlace = deep && task.kind === 'look'
  const under = deep && !inPlace
  /** On a wide screen, what is read stands on the left and what it is about on the right. */
  // Two columns only when the bench fills the left one. A short brief beside a tall explanation leaves a hole under it.
  const split = task.phase === 'understand' && under

  const bench = (
    <Suspense fallback={<Placeholder state="loading" shape="canvas" title="Setting up the workspace" />}>
      <Bench key={reset} lesson={lesson} cloud={cloud} choice={tries.length ? { i: tries.at(-1)!, n: tries.length } : undefined} />
    </Suspense>
  )

  let question: ReactNode
  if (Question) {
    question = (
      <section className="gd-question" aria-labelledby="gd-ask">
        <p className="gd-step">{step}</p>
        <h2 id="gd-ask" ref={title} tabIndex={-1}>
          <CodeText text={task.ask} />
        </h2>
        {task.teach && <TeachView teach={task.teach} />}
        <Question key={visit} task={task as never} solved={before} onSolved={() => solve()} onMissed={miss} />
        {isDone && task.proof && (
          <div className="lp-proof">
            <PictureView of={task.proof} whole />
          </div>
        )}
      </section>
    )
  }

  return (
    <GuideContext value={guide}>
      <div ref={frame} className={`gd-frame${Question ? ' has-question' : ''}${deep ? ' is-reading' : ''}${task.kind === 'look' ? ' is-look' : ''}`} onKeyDown={onKeyDown}>
        <div className="gd-top" data-guide-clear>
          <Phases
            lesson={lesson}
            now={task}
            done={done}
            onOpen={(i) => {
              const from = queue.indexOf(i)
              go(from)
            }}
          />
          <div className="gd-tools" role="group" aria-label="Guide controls">
            <button type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            {!Question && (
              <>
                <button type="button" onClick={() => setReplay((n) => n + 1)}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReset((n) => n + 1)
                    setBusy(false)
                    go(at)
                  }}
                >
                  <Undo2 size={15} aria-hidden="true" />
                  Reset
                </button>
              </>
            )}
            <FlowSpeed className="gd-speed" value={speed} onChange={setSpeed} />
            {!open && !Question && (
              <button type="button" className="is-on" onClick={() => setOpen(true)}>
                <Compass size={15} aria-hidden="true" />
                Show the guide
              </button>
            )}
          </div>
        </div>

        {!Question && open && (
          <Coach
            key={visit}
            frame={frame}
            target={cue?.target ?? task.target}
            above={cue?.above ?? (inPlace || stands || (task.kind === 'look' && !cue?.target && !task.target))}
            step={step}
            title={!fresh && !missed ? (cue?.title ?? task.ask) : fresh ? 'That is it' : 'Not quite'}
            text={fresh || missed ? undefined : (cue?.text ?? (task.kind === 'look' ? task.why : undefined))}
            hints={fresh || missed ? [] : (cue?.hints ?? task.hints ?? [])}
            feedback={fresh || missed ? undefined : feedback}
            options={fresh || missed ? undefined : options}
            onOption={(i) => {
              setFeedback(undefined)
              setTries((t) => [...t, i])
            }}
            quiet={busy}
            done={fresh || missed ? said : undefined}
            wrong={missed && !fresh}
            auto={goesOn ? wait : undefined}
            onNext={() => go(at + 1)}
            onRead={
              task.kind === 'look'
                ? () => {
                    solve()
                    go(at + 1)
                  }
                : undefined
            }
            onHold={setHeld}
            onHide={() => setOpen(false)}
            titleRef={title}
          />
        )}
        {/* The same boxes in every phase, so the bench is not set up again when the phase changes. */}
        <div className={`gd-body${split ? ' is-split' : ''}`}>
          <div className={`gd-work${inPlace ? ' is-in-place' : ''}`}>
            <div className="gd-lead">
              {question}
              {!Question && task.teach && <TeachView teach={task.teach} />}
            </div>

            <div className="gd-stage">
              {inPlace ? (
                <div className="gd-deep" data-guide-clear="">
                  <DepthView depth={depth} loading={loading} picture={<div className="gd-picture">{bench}</div>} />
                </div>
              ) : (
                bench
              )}
            </div>

            {under && (
              <div className="gd-deep" data-guide-clear="">
                <DepthView depth={depth} loading={loading} />
              </div>
            )}
          </div>
        </div>

        <footer className="gd-foot" data-guide-clear>
          <ol className="gd-checklist" aria-label={`Steps of this phase: ${PHASE_NAME[task.phase ?? 'verify']}`}>
            {inPhase.map((t) => {
              const ok = done.includes(t.id)
              const Mark = ok ? Check : Circle
              return (
                <li key={t.id} className={`${t === task ? 'is-here' : ''}${ok ? ' is-over' : ''}`} aria-current={t === task ? 'step' : undefined}>
                  <span className="gd-mark" aria-hidden="true">
                    <Mark size={ok ? 13 : 9} strokeWidth={3} />
                  </span>
                  <span>
                    {nameOf(t)}
                    <span className="visually-hidden">{ok ? ', done' : ''}</span>
                  </span>
                </li>
              )
            })}
          </ol>
          <div className="gd-nav">
            <span role="status">
              {lesson.tasks.filter((t) => done.includes(t.id)).length} of {lesson.tasks.length} done
            </span>
            <button type="button" className="button button-outline" disabled={at === 0} onClick={() => go(at - 1)}>
              <ArrowLeft aria-hidden="true" />
              Back
            </button>
            <button type="button" className={over || isDone ? 'button button-accent' : 'button button-outline'} onClick={() => go(at + 1)}>
              {over || isDone ? 'Continue' : 'Skip for now'}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </footer>
      </div>
    </GuideContext>
  )
}

/** One lesson: a bench that stays open, and a guide that leads through it. */
export function Lesson({ entry, module, cloud, erp, score }: { entry: PathEntry; module: PathModule; cloud: CloudId; erp: ErpId; score: number }) {
  const { lesson, failed, retry } = useTasks(entry.id, cloud, erp)
  useEffect(() => openLesson(entry.id), [entry.id])
  // Steps are only ever added, so fewer means the progress was cleared: the lesson starts again.
  const solved = useProgress().solved[entry.id]?.length ?? 0
  const [seen, setSeen] = useState({ solved, round: 0 })
  if (solved !== seen.solved) setSeen({ solved, round: solved < seen.solved ? seen.round + 1 : seen.round })
  return (
    <article className="lp-player" aria-labelledby="lp-title">
      <div className="gd-lesson-bar">
        <nav className="gd-crumbs" aria-label="Where this lesson is">
          <a href="/learning-path">{trackOf(module).label}</a>
          <span aria-hidden="true">/</span>
          <a href={`/learning-path/${module.id}`}>{module.title}</a>
        </nav>
        <p className="gd-score" role="status">
          <span>PyXP</span> <strong>{score}</strong>
        </p>
      </div>
      <div className="gd-title">
        <h1 id="lp-title">{entry.title}</h1>
        {lesson && <Goals lesson={lesson} />}
      </div>
      {lesson ? (
        <Run key={seen.round} lesson={lesson} entry={entry} module={module} cloud={cloud} erp={erp} />
      ) : failed ? (
        <div role="alert">
          <p>The lesson did not load. Check your connection and try again.</p>
          <button type="button" className="button button-outline" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <Placeholder state="loading" shape="canvas" title="Loading the lesson" />
      )}
    </article>
  )
}
