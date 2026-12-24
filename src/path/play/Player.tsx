import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { ComponentType } from 'react'
import { CodeBlock } from '../../components/CodeBlock'
import { CodeText } from '../../components/CodeText'
import { Reveal } from '../../motion/Motion'
import { hrefOf } from '../course'
import type { PathModule } from '../modules'
import { Placeholder } from '../guide/Placeholder'
import { countOf, following, journeyOf, openLesson, shareOf, solve, useProgress } from '../progress'
import { useTasks } from '../tasks/load'
import type { CloudId, PathEntry, PathLesson, Task, TaskKind, Teach } from '../tasks/types'
import { Bar } from './Bar'
import { Note } from './Note'
import { Pick } from './Pick'
import { PictureView } from './PictureView'
import { Place } from './Place'
import { Sort } from './Sort'
import type { TaskProps } from './TaskProps'
import { Type } from './Type'

// The terminal, the simulators and Python load with the first task that needs them.
const Write = lazy(() => import('./Write').then((m) => ({ default: m.Write })))
const GitTask = lazy(() => import('./GitTask').then((m) => ({ default: m.GitTask })))
const CloudTask = lazy(() => import('./CloudTask').then((m) => ({ default: m.CloudTask })))
const ErpTask = lazy(() => import('./ErpTask').then((m) => ({ default: m.ErpTask })))
const AuthTask = lazy(() => import('./AuthTask').then((m) => ({ default: m.AuthTask })))

const WORK = { pick: Pick, type: Type, place: Place, sort: Sort, write: Write, git: GitTask, cloud: CloudTask, erp: ErpTask, auth: AuthTask } as unknown as Record<Exclude<TaskKind, 'look'>, ComponentType<TaskProps>>
/** Work in a tool, which has its own way to show that it is solved. */
const TOOLS: TaskKind[] = ['git', 'cloud', 'erp', 'auth']

function TeachView({ teach }: { teach: Teach }) {
  return (
    <div className="lp-teach">
      {teach.text?.map((t) => (
        <p key={t}>
          <CodeText text={t} />
        </p>
      ))}
      {teach.notes && (
        <dl className="lp-notes">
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
      {teach.picture && <PictureView of={teach.picture} />}
    </div>
  )
}

interface TaskViewProps {
  task: Task
  solved: boolean
  onSolved: () => void
  onMissed: () => void
}

function TaskView({ task, solved, onSolved, onMissed }: TaskViewProps) {
  // How it was when it opened: solving it must not reset what the reader sees.
  const [before] = useState(solved)
  const Work = task.kind === 'look' ? undefined : WORK[task.kind]
  const tool = TOOLS.includes(task.kind)
  return (
    <>
      {task.teach && <TeachView teach={task.teach} />}
      {Work && (
        <Suspense fallback={<Placeholder state="loading" shape="rows" title="Loading the exercise" />}>
          {tool && before && <p className="lp-note">You solved this before. You can do it again.</p>}
          <Work task={task as never} solved={before} onSolved={onSolved} onMissed={onMissed} />
        </Suspense>
      )}
      {tool && solved && !before && <Note tone="right">{task.why ?? 'This one is solved.'}</Note>}
      {solved && task.proof && (
        <Reveal>
          <div className="lp-proof">
            <PictureView of={task.proof} whole />
          </div>
        </Reveal>
      )}
    </>
  )
}

/** Where to begin: the first thing not solved yet, with what introduces it. */
function firstOpen(tasks: Task[], done: string[]): number {
  const open = tasks.findIndex((t) => t.kind !== 'look' && !done.includes(t.id))
  if (open <= 0) return 0
  let at = open
  while (at > 0 && tasks[at - 1].kind === 'look') at--
  return at
}

function Run({ lesson, entry, module }: { lesson: PathLesson; entry: PathEntry; module: PathModule }) {
  const progress = useProgress()
  const done = progress.solved[lesson.id] ?? []
  /** Positions in the lesson, in the order they are shown. A missed task is added again at the end. */
  const [queue, setQueue] = useState(() => lesson.tasks.map((_, i) => i))
  const [at, setAt] = useState(() => firstOpen(lesson.tasks, done))
  const [missed, setMissed] = useState(false)
  const [scoreBefore] = useState(() => journeyOf(progress).share)
  const ask = useRef<HTMLHeadingElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const moved = useRef(false)

  // A new task starts at its top, and screen readers hear what it asks.
  useEffect(() => {
    if (!moved.current) return
    top.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    ask.current?.focus({ preventScroll: true })
  }, [at])

  const go = (to: number) => {
    moved.current = true
    setMissed(false)
    setAt(to)
  }
  const [solvedCount, of] = countOf(entry, progress)
  const task = at < queue.length ? lesson.tasks[queue[at]] : undefined
  const solved = !!task && done.includes(task.id)
  const over = !task || task.kind === 'look' || solved || missed

  return (
    <div ref={top} className="lp-run">
      <div className="lp-run-bar">
        <Bar share={of ? solvedCount / of : 0} />
        <span role="status">
          {solvedCount} of {of} solved
        </span>
      </div>
      {task ? (
        <>
          <section className={`lp-task is-${task.kind}`} aria-labelledby="lp-ask">
            <h2 id="lp-ask" ref={ask} tabIndex={-1}>
              {task.kind !== 'look' && <span className="lp-prompt" aria-hidden="true">&gt;&gt;&gt;</span>}
              <span>
                <CodeText text={task.ask} />
              </span>
            </h2>
            <TaskView
              key={at}
              task={task}
              solved={solved}
              onSolved={() => solve(lesson.id, task.id)}
              onMissed={() => {
                setMissed(true)
                setQueue((q) => (q.includes(queue[at], at + 1) ? q : [...q, queue[at]]))
              }}
            />
          </section>
          <div className="lp-foot">
            <button type="button" className="button button-outline" disabled={at === 0} onClick={() => go(at - 1)}>
              <ArrowLeft aria-hidden="true" />
              Back
            </button>
            <button type="button" className={over ? 'button button-accent' : 'button button-outline'} onClick={() => go(at + 1)}>
              {over ? 'Continue' : 'Skip'}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </>
      ) : (
        <Finish
          lesson={lesson}
          entry={entry}
          module={module}
          before={scoreBefore}
          title={ask}
          onOpen={() => {
            setQueue((q) => {
              const open = lesson.tasks.flatMap((t, i) => (t.kind !== 'look' && !done.includes(t.id) ? [i] : []))
              return [...q, ...open]
            })
            go(queue.length)
          }}
          onAgain={() => go(0)}
        />
      )}
    </div>
  )
}

interface FinishProps {
  lesson: PathLesson
  entry: PathEntry
  module: PathModule
  /** The share of the plan that was solved when the lesson was opened. */
  before: number
  title: React.RefObject<HTMLHeadingElement | null>
  onOpen: () => void
  onAgain: () => void
}

function Finish({ lesson, entry, module, before, title, onOpen, onAgain }: FinishProps) {
  const progress = useProgress()
  const { share, score, lessons } = journeyOf(progress)
  const next = following(entry, lessons, progress)
  const [solvedCount, of] = countOf(entry, progress)
  const left = of - solvedCount
  const gained = Math.round((share - before) * 1000) / 10
  return (
    <section className="lp-finish" aria-labelledby="lp-finish-title">
      <h2 id="lp-finish-title" ref={title} tabIndex={-1}>
        {left ? `${left} still to solve` : 'Lesson finished'}
      </h2>
      <p>{left ? 'You skipped or missed them. They stay open until you solve them.' : lesson.summary}</p>
      <div className="lp-finish-score">
        <span>
          <strong>{score}</strong> of 100 PyXP
        </span>
        <Bar share={share} />
        <span>{lessons.includes(entry) ? (gained > 0 ? `This lesson added ${gained}` : `${Math.round(shareOf([entry], progress) * 100)}% of this lesson counts already`) : 'This lesson is not in your plan, so it does not count'}</span>
      </div>
      <div className="lp-actions">
        {left > 0 && (
          <button type="button" className="button button-accent" onClick={onOpen}>
            Solve what is left
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {next && (
          <a className={left ? 'button button-outline' : 'button button-accent'} href={hrefOf(next)}>
            <span>Next: {next.title}</span>
            <ArrowRight aria-hidden="true" />
          </a>
        )}
        {!left && (
          <button type="button" className="button button-outline" onClick={onAgain}>
            Go through it again
          </button>
        )}
      </div>
      <p className="lp-finish-more">
        <a href={lesson.page}>Read the full page on this</a>
        <a href={`/learning-path/${module.id}`}>All lessons in {module.title}</a>
      </p>
    </section>
  )
}

/** One lesson: a task at a time, with what is needed to solve it. */
export function Player({ entry, module, cloud }: { entry: PathEntry; module: PathModule; cloud: CloudId }) {
  const { lesson, failed, retry } = useTasks(entry.id, cloud, 'sap')
  useEffect(() => openLesson(entry.id), [entry.id])
  return (
    <article className="lp-player" aria-labelledby="lp-title">
      <a className="lp-up" href={`/learning-path/${module.id}`}>
        <ArrowLeft size={16} aria-hidden="true" />
        {module.title}
      </a>
      <h1 id="lp-title">{entry.title}</h1>
      {lesson ? (
        <Run lesson={lesson} entry={entry} module={module} />
      ) : failed ? (
        <div role="alert">
          <p>The lesson did not load. Check your connection and try again.</p>
          <button type="button" className="button button-outline" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <Placeholder state="loading" shape="rows" title="Loading the lesson" />
      )}
    </article>
  )
}
