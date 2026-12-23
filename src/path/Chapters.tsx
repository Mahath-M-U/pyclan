import { useState } from 'react'
import { ArrowRight, ChevronDown, ExternalLink } from 'lucide-react'
import { ProgressRing } from '../components/ProgressRing'
import { Heading } from '../lesson/Heading'
import { LessonFlow } from '../lesson/LessonFlow'
import { lessonHref, useLesson } from '../lesson/load'
import { goToPart } from '../lesson/parts'
import { lessonShare } from '../lesson/progress'
import type { LessonsDone } from '../lesson/progress'
import type { LessonEntry } from '../lesson/types'
import { Collapse } from '../motion/Motion'
import { topicOf } from './lessons'
import { TopicIcon } from './TopicIcon'

const chapterId = (l: LessonEntry) => `chapter-${l.id.replace('/', '-')}`

const partsDone = (l: LessonEntry, done: LessonsDone) => l.sections.filter((s) => done[l.id]?.includes(s)).length

/** The lesson itself, loaded when its chapter opens. */
function Body({ entry, level, next, onNext }: { entry: LessonEntry; level: number; next?: LessonEntry; onNext: () => void }) {
  const { state, retry } = useLesson(entry.id)
  if (state === 'loading' || state === 'missing') return <p className="flow-wait">{state === 'loading' ? 'Loading the lesson…' : 'This lesson does not exist any more.'}</p>
  if (state === 'failed') {
    return (
      <div className="flow-foot">
        <button type="button" className="button button-outline" onClick={retry}>
          The lesson did not load. Try again
        </button>
      </div>
    )
  }
  return (
    <>
      <p className="path-chapter-page">
        <a href={lessonHref(entry.id)}>
          Open on its own page <ExternalLink size={14} aria-hidden="true" />
        </a>
      </p>
      <LessonFlow
        doc={state.doc}
        level={level}
        compact
        next={
          next && (
            <button type="button" className="button button-accent" onClick={onNext}>
              Next lesson: {next.title} <ArrowRight aria-hidden="true" />
            </button>
          )
        }
      />
    </>
  )
}

/** The lessons of a module, one under the other. One is open at a time, starting with the first that is not finished. */
export function Chapters({ lessons, done, level }: { lessons: LessonEntry[]; done: LessonsDone; level: number }) {
  const [open, setOpen] = useState<string | undefined>(() => lessons.find((l) => lessonShare(done, l.id, l.sections) < 1)?.id)
  return (
    <ol className="path-chapters">
      {lessons.map((l, i) => {
        const isOpen = open === l.id
        const next = lessons[i + 1]
        return (
          <li key={l.id} id={chapterId(l)} className={isOpen ? 'path-chapter is-open' : 'path-chapter'}>
            <Heading level={level}>
              <button type="button" id={`${chapterId(l)}-title`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? undefined : l.id)}>
                <ProgressRing share={lessonShare(done, l.id, l.sections)} size={30} label={String(i + 1)} />
                <span className="path-chapter-name">
                  {l.title}
                  <small>
                    <TopicIcon id={topicOf(l)} size={13} /> {l.summary}
                  </small>
                </span>
                <span className="path-chapter-count">
                  {partsDone(l, done)} of {l.sections.length} parts
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
            </Heading>
            <Collapse open={isOpen}>
              <div className="path-chapter-body">
                <Body
                  entry={l}
                  level={level + 1}
                  next={next}
                  onNext={() => {
                    setOpen(next.id)
                    // The finished lesson folds away first, so the next one is where it will stay.
                    window.setTimeout(() => goToPart(chapterId(next)), 320)
                  }}
                />
              </div>
            </Collapse>
          </li>
        )
      })}
    </ol>
  )
}

/** Lessons that do not count towards the score, each on its own page. */
export function MoreLessons({ lessons, done }: { lessons: LessonEntry[]; done: LessonsDone }) {
  return (
    <ul className="path-more">
      {lessons.map((l) => {
        const share = lessonShare(done, l.id, l.sections)
        return (
          <li key={l.id}>
            <a href={lessonHref(l.id)}>
              <span className="path-more-top">
                <TopicIcon id={topicOf(l)} size={14} /> {l.group.replace(/^\d+\. /, '')}
                <ProgressRing share={share} size={16} />
              </span>
              <strong>{l.title}</strong>
              <span>{share === 0 ? 'Not started' : share === 1 ? 'Done' : `${partsDone(l, done)} of ${l.sections.length} parts`}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
