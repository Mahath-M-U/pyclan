import { ArrowRight } from 'lucide-react'
import type { RefObject } from 'react'
import { hrefOf } from '../course'
import type { PathModule } from '../modules'
import { countOf, following, journeyOf, shareOf, useProgress } from '../progress'
import { PyxpTip } from '../PyxpTip'
import { Bar } from '../play/Bar'
import type { PathEntry, PathLesson, Task } from '../tasks/types'

interface FinishProps {
  lesson: PathLesson
  entry: PathEntry
  module: PathModule
  /** The share of the plan that was solved when the lesson was opened. */
  before: number
  title: RefObject<HTMLHeadingElement | null>
  /** What is not done yet, practice included. */
  open: Task[]
  onOpen: () => void
  onAgain: () => void
}

/** The end of a lesson: what it added, and where to go next. */
export function Finish({ lesson, entry, module, before, title, open, onOpen, onAgain }: FinishProps) {
  const progress = useProgress()
  const { share, score, lessons } = journeyOf(progress)
  const next = following(entry, lessons, progress)
  const [solvedCount, of] = countOf(entry, progress)
  const left = open.length
  const gained = Math.round((share - before) * 1000) / 10
  return (
    <section className="lp-finish" aria-labelledby="lp-finish-title">
      <h2 id="lp-finish-title" ref={title} tabIndex={-1}>
        {left ? `${left} ${left === 1 ? 'step' : 'steps'} still open` : 'Lesson finished'}
      </h2>
      <p>{left ? `Not solved yet: ${open.slice(0, 3).map((t) => (t.name ?? t.ask).toLowerCase()).join(', ')}${left > 3 ? ` and ${left - 3} more` : ''}.${solvedCount === of ? ' It is practice, so your score already counts this lesson in full.' : ''}` : lesson.summary}</p>
      <div className="lp-finish-score">
        <div className="lp-finish-pyxp">
          <span>
            <strong>{score}</strong> of 100 PyXP
          </span>
          <PyxpTip small />
        </div>
        <Bar share={share} />
        <span>{lessons.includes(entry) ? (gained > 0 ? `This lesson added ${gained}` : `${Math.round(shareOf([entry], progress) * 100)}% of this lesson counts already`) : 'This lesson is not in your plan, so it does not count'}</span>
      </div>
      <div className="lp-actions">
        {left > 0 && (
          <button type="button" className="button button-accent" onClick={onOpen}>
            Do what is left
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

