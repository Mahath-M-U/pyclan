import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Circle, Compass, Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import { CodeBlock } from '../../components/CodeBlock'
import { CodeText } from '../../components/CodeText'
import { FlowSpeed } from '../../components/FlowSpeed'
import { InfoTip } from '../../components/InfoTip'
import { LeadText } from '../../components/PageLead'
import { LessonWorkSkeleton } from '../../components/PathSkeletons'
import { CLOUD_SPEED, COMPOSITE_SPEED, useFlowSpeed } from '../../lib/flowSpeed'
import { useSessionState } from '../../lib/storage/session'
import { lessonLead } from '../../seo/leads'
import { trackOf } from '../course'
import type { PathModule } from '../modules'
import { journeyOf, openLesson, solve as save, useProgress } from '../progress'
import { preloadLesson } from '../preload'
import { PyxpTip } from '../PyxpTip'
import { BENCH } from '../bench/load'
import { DepthView } from '../depth/DepthView'
import type { DepthShown } from '../depth/DepthView'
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
import { GuideContext, pageTop, pressed, useReducedMotion } from './guide'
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

const BENCHES: Record<BenchId, ComponentType<BenchProps>> = {
  python: lazy(BENCH.python),
  git: lazy(BENCH.git),
  cloud: lazy(BENCH.cloud),
  flow: lazy(BENCH.flow),
  erp: lazy(BENCH.erp),
  landscape: lazy(BENCH.landscape),
  auth: lazy(BENCH.auth),
  connect: lazy(BENCH.connect),
  style: lazy(BENCH.style),
}

/** Short questions stand above the bench; everything else is done on it. */
const QUESTIONS = { pick: Pick, place: Place, sort: Sort } as unknown as Partial<Record<TaskKind, ComponentType<TaskProps>>>

const PHASE_NAME = { understand: 'Understand', observe: 'Observe', build: 'Build', experiment: 'Experiment', verify: 'Verify' } as const

const NAMES: Partial<Record<TaskKind, string>> = { look: 'Get the idea', place: 'Match them', sort: 'Sort them', pick: 'Check yourself', type: 'Predict the output', write: 'Write it yourself' }
const nameOf = (t: Task) => t.name ?? NAMES[t.kind] ?? t.ask

/** Words, then terms, then code or a picture: always one under the other, so no hole opens beside a short block. */
/** The short answer and what the reader will be able to do. They stand behind an icon at the title, so the lesson itself gets the room. */
const isGoals = (p: Teach['picture']) => p?.type === 'boxes' && !!p.goals

function Goals({ lesson, lead }: { lesson: PathLesson; lead?: string }) {
  const goals = lesson.tasks.flatMap((t) => (t.teach?.picture?.type === 'boxes' && t.teach.picture.goals ? t.teach.picture.boxes : []))
  if (!goals.length && !lead) return null
  return (
    <InfoTip keep={!!lead} label={lead ? 'About this lesson' : 'What you will be able to do'}>
      {lead && <LeadText>{lead}</LeadText>}
      {goals.length > 0 && (
        <>
          <strong>By the end you can</strong>
          <ul>
            {goals.map((g) => (
              <li key={g.label}>{g.detail}</li>
            ))}
          </ul>
        </>
      )}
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

/** What starts, stops or steps through an animation. Pressing it is not looking elsewhere. */
const PLAYS = '[data-guide="run"], [data-guide="send"], [data-plays]'
/** The guide itself, and what leads to another step. */
const SHELL = '.gd-top, .gd-card, .gd-foot, .gd-paused'

/** The phases as tabs. Only a click moves on; `next` is the one the guide leads to, once this step is done. */
function Phases({ lesson, now, next, lit, done, onOpen }: { lesson: PathLesson; now?: Task; next?: Task['phase']; /** The guide points at the next one. */ lit: boolean; done: string[]; onOpen: (i: number) => void }) {
  const phases = PHASES.filter((p) => lesson.tasks.some((t) => t.phase === p))
  // A phase opens once everything before it is done.
  const reached = firstOpen(lesson.tasks, done)
  const all = lesson.tasks.every((t) => done.includes(t.id))
  return (
    <ol className="gd-phases" aria-label="Phases of the lesson">
      {phases.map((p, n) => {
        const tasks = lesson.tasks.filter((t) => t.phase === p)
        const first = lesson.tasks.indexOf(tasks[0])
        const over = tasks.every((t) => done.includes(t.id))
        const here = now?.phase === p
        const isNext = next === p
        const locked = !here && !over && !all && !isNext && first > reached
        /** The reader went past it and left something open. */
        const left = !here && !over && !isNext && !!now && first < lesson.tasks.indexOf(now)
        return (
          <li key={p} className={`${here ? 'is-here' : ''}${over ? ' is-over' : ''}${isNext && lit ? ' is-next' : ''}${left ? ' is-left' : ''}`}>
            <button type="button" aria-current={here ? 'step' : undefined} disabled={locked} title={locked ? 'Opens when the phases before it are done' : left ? 'Not finished yet' : undefined} onClick={() => onOpen(over ? first : lesson.tasks.findIndex((t) => t.phase === p && !done.includes(t.id)))}>
              <span className="gd-phase-mark" aria-hidden="true">
                {over ? <Check size={14} strokeWidth={2.8} /> : n + 1}
              </span>
              <span className="gd-phase-name">{PHASE_NAME[p]}</span>
              {over && <span className="visually-hidden">, done</span>}
              {isNext && <span className="visually-hidden">, next</span>}
              {left && <span className="visually-hidden">, not finished</span>}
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
  /** `asked` with the Pause button, or `aside` because the reader pressed something else while an animation ran. */
  const [paused, setPaused] = useState<false | 'asked' | 'aside'>(false)
  const [open, setOpen] = useState(true)
  /** The reader went from the idea to the bench. */
  const [trying, setTrying] = useState(false)
  /** What the reader has open of the depth. */
  const [view, setView] = useState<DepthShown>({ more: true, plays: false })
  /** A bench that was opened stays set up behind the idea, so nothing done on it is lost. */
  const [opened, setOpened] = useState(false)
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

  // The depth of the subject is read once, with the first step of Understand.
  const reading = task?.phase === 'understand' && lesson.tasks.find((t) => t.phase === 'understand') === task
  const deep = reading && (!!depth || loading)
  /** There is only something to read, so the depth takes the place of the bench, with the bench's diagram as one of its tabs. */
  const inPlace = deep && task.kind === 'look'
  /** The idea comes first and has the page to itself. The bench opens after it, to try the same thing. */
  const ideaFirst = deep && !inPlace && !Question && (loading || !!depth?.basics)
  const onIdea = ideaFirst && !trying
  const under = deep && !inPlace && !ideaFirst
  if (!opened && task && !onIdea && !Question) setOpened(true)

  const turn = (toBench: boolean) => {
    moved.current = true
    setTrying(toBench)
    const top = frame.current?.getBoundingClientRect().top ?? 0
    if (top < 0) window.scrollBy({ top: top - pageTop(), behavior: 'instant' })
  }

  const go = useCallback((to: number, from: number[] = queue) => {
    const next = lesson.tasks[from[to]]
    moved.current = true
    setAt(to)
    // Reset opens the same step again, and leaves the reader where they are in it.
    if (to !== at) {
      setTrying(false)
      setView({ more: true, plays: false })
    }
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
    setPaused((was) => (was === 'aside' ? false : was))
  }, [at, queue, lesson.tasks, done, keepStep])

  // Focus moves to what the step asks, but not when the lesson opens.
  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true })
    moved.current = false
    // The guide brings its own part into view. A question, and the end of the lesson, start at their first line.
    const top = visit > 0 && title.current?.closest('.gd-question, .lp-finish') ? title.current.getBoundingClientRect().top - pageTop() - 40 : 0
    if (top < 0 || top > window.innerHeight / 2) window.scrollBy({ top, behavior: reduced ? 'instant' : 'smooth' })
  }, [visit, trying, reduced])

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

  const resume = useCallback(() => setPaused(false), [])
  /** An animation that starts anew, or is over, has nothing left to wait for. */
  const goOn = useCallback(() => setPaused((was) => (was === 'aside' ? false : was)), [])
  const show = useCallback((on: boolean) => {
    setBusy(on)
    goOn()
  }, [goOn])

  const guide = useMemo<Guide | undefined>(
    () => task && { task, visit, before, done: isDone && !before, paused: !!paused, resume, replay, solve, say: setFeedback, cue: point, busy: show, miss, usual },
    [task, visit, before, isDone, paused, resume, replay, solve, point, show, miss, usual],
  )

  const said = (missed && !fresh ? feedback : why || task?.why) || 'Done.'
  // Nothing goes on by itself: the guide names the next step and lights up its tab, and the reader clicks.
  const following = lesson.tasks[queue[at + 1]]
  const ahead = !!task && !!following && PHASES.indexOf(following.phase ?? 'verify') > PHASES.indexOf(task.phase ?? 'verify')
  const nextLabel = !following ? 'Finish' : ahead ? `Go to ${PHASE_NAME[following.phase ?? 'verify']}` : 'Continue'
  const read = () => {
    solve()
    go(at + 1)
  }

  /** Pressing a button or a tab other than the one the guide points at holds the animation, so nothing is missed. */
  const onClickCapture = (e: MouseEvent) => {
    const hit = pressed(e.nativeEvent)
    if (!hit || hit.closest(SHELL)) return
    const target = cue?.target ?? task?.target
    if (hit.closest(PLAYS) || (target && hit.closest(`[data-guide~="${CSS.escape(target)}"]`))) return goOn()
    // A lab shows its run without telling the guide.
    if (!busy && !frame.current?.querySelector('.lb-result[aria-busy="true"]')) return
    setPaused((was) => was || 'aside')
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // A key the simulator has used already, such as G for its grid, is not for the guide.
    if (e.defaultPrevented || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (key === 'h') frame.current?.querySelector<HTMLButtonElement>('[data-guide-hint]')?.click()
    else if (key === 'n' && over) go(at + 1)
    else if (key === 'p') setPaused((v) => (v ? false : 'asked'))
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
  const phaseName = PHASE_NAME[task.phase ?? 'verify']
  const step = inPhase.length > 1 ? `${phaseName} · ${inPhase.indexOf(task) + 1} of ${inPhase.length}` : phaseName

  /** The page is there to be read, and not to work on. */
  const toRead = inPlace || onIdea
  /** While there is more of the idea to read, its own Next button leads, and not the way out of it. */
  const early = toRead && (loading || (!!depth?.basics && view.more)) && !isDone
  /** Nothing is left to do here, so the way on is the main button. */
  const ready = !early && (over || isDone || onIdea || task.kind === 'look')
  /** One filled button on the page at a time: when the guide has it, the foot of the lesson stands back. */
  const guideLeads = !Question && open && !toRead && !busy && (fresh || missed || task.kind === 'look')
  /** The way on at the foot of the lesson. What is only read counts as done once the reader goes on. */
  const onward = onIdea
    ? { label: early ? 'Go to the exercise' : 'Try it yourself', go: () => turn(true) }
    : { label: ready ? nextLabel : early && ahead ? `Go to ${PHASE_NAME[following.phase ?? 'verify']}` : 'Go to next step', go: task.kind === 'look' ? read : () => go(at + 1) }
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
      <div ref={frame} className={`gd-frame${Question ? ' has-question' : ''}${deep && !(ideaFirst && trying) ? ' is-reading' : ''}${task.kind === 'look' ? ' is-look' : ''}`} onKeyDown={onKeyDown} onClickCapture={onClickCapture}>
        <div className="gd-top" data-guide-clear>
          <Phases
            lesson={lesson}
            now={task}
            next={ahead && (over || isDone || task.kind === 'look') ? following.phase : undefined}
            lit={!early}
            done={done}
            onOpen={(i) => {
              // A step that is only read is done once the reader goes on from it, by the button or by the tab.
              if (task.kind === 'look' && ahead && lesson.tasks[i].phase === following.phase) solve()
              go(queue.indexOf(i))
            }}
          />
          {/* They act on what plays, so they are away while there is only text. Their place stays, so nothing moves. */}
          <div className={`gd-tools${toRead ? ' is-aside' : ''}${toRead && !view.plays ? ' is-idle' : ''}`} role="group" aria-label="Guide controls">
            <button type="button" aria-pressed={!!paused} onClick={() => setPaused(paused ? false : 'asked')}>
              {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            {!Question && !onIdea && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    goOn()
                    setReplay((n) => n + 1)
                  }}
                >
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
            key={`${visit}${onIdea ? ' idea' : ''}`}
            frame={frame}
            target={onIdea ? undefined : (cue?.target ?? task.target)}
            above={onIdea || (cue?.above ?? (inPlace || stands || (task.kind === 'look' && !cue?.target && !task.target)))}
            step={inPlace ? 'Goal' : step}
            title={onIdea ? 'Get the idea first' : !fresh && !missed ? (cue?.title ?? task.ask) : fresh ? 'That is it' : 'Not quite'}
            text={onIdea ? 'Three short screens. Then you try it yourself.' : fresh || missed ? undefined : (cue?.text ?? (task.kind === 'look' ? task.why : undefined))}
            hints={onIdea || fresh || missed ? [] : (cue?.hints ?? task.hints ?? [])}
            feedback={onIdea || fresh || missed ? undefined : feedback}
            options={onIdea || fresh || missed ? undefined : options}
            onOption={(i) => {
              setFeedback(undefined)
              setTries((t) => [...t, i])
            }}
            quiet={busy && !onIdea}
            done={!onIdea && (fresh || missed) ? said : undefined}
            wrong={missed && !fresh}
            nextLabel={nextLabel}
            plain={toRead}
            onNext={() => go(at + 1)}
            onRead={task.kind === 'look' ? read : undefined}
            onHide={() => setOpen(false)}
            titleRef={title}
          />
        )}
        {/* The same boxes in every phase, so the bench is not set up again when the phase changes. */}
        <div className={`gd-body${split ? ' is-split' : ''}`}>
          <div className={`gd-work${inPlace ? ' is-in-place' : ''}`}>
            <div className="gd-lead">
              {question}
              {ideaFirst && trying && (
                <button type="button" className="gd-back" onClick={() => turn(false)}>
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to the idea
                </button>
              )}
              {!Question && !onIdea && task.teach && <TeachView teach={task.teach} />}
            </div>

            {onIdea && (
              <div className="gd-deep" data-guide-clear="">
                <DepthView depth={depth} loading={loading} leads={early} onView={setView} />
              </div>
            )}

            <div className="gd-stage" hidden={onIdea}>
              {inPlace ? (
                <div className="gd-deep" data-guide-clear="">
                  <DepthView depth={depth} loading={loading} picture={<div className="gd-picture">{bench}</div>} leads={early} onView={setView} />
                </div>
              ) : (
                (!onIdea || opened) && bench
              )}
            </div>

            {under && (
              <div className="gd-deep" data-guide-clear="">
                <DepthView depth={depth} loading={loading} />
              </div>
            )}
          </div>
        </div>

        {paused === 'aside' && !onIdea && (
          <div className="gd-paused mo-enter" role="status">
            <Pause size={15} aria-hidden="true" />
            <span>Paused while you look around</span>
            <button type="button" className="button button-accent" onClick={resume}>
              <Play aria-hidden="true" />
              Resume
            </button>
          </div>
        )}

        <footer className="gd-foot" data-guide-clear>
          {/* A phase of one step has its name at the top already. */}
          {inPhase.length > 1 && (
            <ol className="gd-checklist" aria-label={`Steps of this phase: ${phaseName}`}>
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
          )}
          <div className={`gd-nav${inPhase.length > 1 ? '' : ' is-alone'}`}>
            <span role="status">
              {lesson.tasks.filter((t) => done.includes(t.id)).length} of {lesson.tasks.length} steps done
            </span>
            {at > 0 && (
              <button type="button" className="button button-outline" onClick={() => go(at - 1)}>
                <ArrowLeft aria-hidden="true" />
                Back
              </button>
            )}
            <button type="button" className={`button ${ready && !guideLeads ? 'button-accent' : 'button-outline'}`} onClick={onward.go}>
              {onward.label}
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
  // The depth and the bench load beside the tasks, not after them.
  useEffect(() => void preloadLesson(entry.id, cloud, erp).catch(() => {}), [entry.id, cloud, erp])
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
        <div className="gd-score-row">
          <p className="gd-score" role="status">
            <span>PyXP</span> <strong>{score}</strong>
          </p>
          <PyxpTip small />
        </div>
      </div>
      <div className="gd-title">
        <h1 id="lp-title">{entry.title}</h1>
        {lesson && <Goals lesson={lesson} lead={entry.own ? lessonLead(lesson) : undefined} />}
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
        <div role="status" aria-label="Loading the lesson" aria-busy="true">
          <LessonWorkSkeleton />
        </div>
      )}
      {entry.own && entry.page.startsWith('http') && (
        <p className="sim-note">
          <a href="/terms#how-content-is-checked">Generated by AI</a>, so it may contain mistakes. Check it against the{' '}
          <a href={entry.page} target="_blank" rel="noreferrer">
            official documentation
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          .
        </p>
      )}
    </article>
  )
}
