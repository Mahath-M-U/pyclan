import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { courses } from '../data/courses'
import { lessonFor } from '../data/lessons'
import { LessonFlow } from '../lesson/LessonFlow'
import { isArea, lessonHref, lessonsOf, useLesson } from '../lesson/load'
import { PART_ICONS, partId } from '../lesson/parts'
import { lessonShare, useLessonsDone } from '../lesson/progress'
import { labelOf, sectionsOf } from '../lesson/types'
import type { Area, LessonDoc, LessonId } from '../lesson/types'
import { lessonMarkdown } from '../lib/markdown'
import { pathParts, usePath } from '../lib/router'
import { clip, withBrand } from '../seo/pageSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { MetaBar } from './MetaBar'
import { NotchBar } from './NotchBar'
import { PageActions } from './PageActions'
import { PageMeta } from './PageMeta'

/** /learn/loops is a Python course, and /learn/aws/storage is a lesson of that area. */
function lessonId(): LessonId {
  const [, first, second] = pathParts()
  return isArea(first) && second ? `${first}/${second}` : `python/${first ?? ''}`
}

/** The part being read: the last one whose top has passed the upper third of the screen. */
function useCurrentPart(ids: string[]): string | undefined {
  const [current, setCurrent] = useState<string>()
  const key = ids.join(' ')
  useEffect(() => {
    let frame = 0
    const look = () => {
      frame = 0
      const line = window.innerHeight / 3
      setCurrent(key.split(' ').findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(look)
    }
    look()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [key])
  return current
}

/** The parts of the lesson, beside it on wide screens, with a tick on each finished one. */
function Contents({ doc }: { doc: LessonDoc }) {
  const done = useLessonsDone()[doc.id] ?? []
  const parts = sectionsOf(doc)
  const current = useCurrentPart(parts.map((s) => partId(doc, s))) ?? partId(doc, parts[0])
  return (
    <nav className="flow-contents" aria-labelledby="flow-contents-title">
      <p id="flow-contents-title">On this page</p>
      <ol>
        {parts.map((s) => {
          const Icon = PART_ICONS[s]
          const id = partId(doc, s)
          const finished = done.includes(s)
          return (
            <li key={s}>
              <a href={`#${id}`} className={finished ? 'is-done' : undefined} aria-current={current === id ? 'true' : undefined}>
                {finished ? <Check size={15} strokeWidth={2.6} aria-hidden="true" /> : <Icon size={15} aria-hidden="true" />}
                {labelOf(doc, s)}
                {finished && <span className="visually-hidden"> (done)</span>}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function Lesson({ doc }: { doc: LessonDoc }) {
  const done = useLessonsDone()
  const area = doc.id.slice(0, doc.id.indexOf('/')) as Area
  const list = lessonsOf(area)!
  const index = list.indexOf(doc)
  const prev = list[index - 1]
  const next = list[index + 1]
  const parts = sectionsOf(doc)
  const finished = parts.filter((s) => done[doc.id]?.includes(s)).length
  // Python courses also have review dates and a Markdown copy.
  const course = area === 'python' ? courses.find((c) => c.slug === doc.id.slice('python/'.length)) : undefined
  const lesson = course && lessonFor(course.slug)

  useItemSeo(course ? undefined : { title: withBrand(`${doc.title}: step-by-step lesson`), description: clip(doc.summary) })

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      {course && lesson && <PageActions markdownName={`${course.slug}.md`} toMarkdown={() => lessonMarkdown(course, lesson)} />}
      <header className="page-head">
        <div>
          <a className="flow-back" href="/start">
            <ArrowLeft size={16} aria-hidden="true" /> Back to learning home
          </a>
          <p className="eyebrow">
            <a href="/learn">Learn</a> · {doc.kicker}
          </p>
          <h1 id="lesson-title">{doc.title}</h1>
          <p className="page-lede">{doc.summary}</p>
          {lesson && <MetaBar title={`${doc.title} (course)`} path={lessonHref(doc.id)} meta={lesson} />}
        </div>
        <div className="page-side">
          <PageMeta topic={course ? 'This course' : 'This lesson'} report={!course} />
        </div>
      </header>

      <div className="flow-progress">
        <NotchBar key={doc.id} share={lessonShare(done, doc.id, parts)} label="Progress in this lesson" />
        <p>
          <strong>{finished}</strong> of {parts.length} parts done
        </p>
      </div>

      <div className="flow-page">
        <Contents doc={doc} />
        <LessonFlow
          key={doc.id}
          doc={doc}
          level={2}
          next={
            next && (
              <a className="button button-accent" href={lessonHref(next.id)}>
                Next: {next.title} <ArrowRight aria-hidden="true" />
              </a>
            )
          }
        />
      </div>

      <nav className="lesson-pager" aria-label="Other lessons">
        {prev ? <a href={lessonHref(prev.id)}>← {prev.title}</a> : <span />}
        {next && <a href={lessonHref(next.id)}>{next.title} →</a>}
      </nav>
    </article>
  )
}

export function LessonPage() {
  usePath()
  const id = lessonId()
  const { state, retry } = useLesson(id)

  // A new lesson starts at its top, unless the address names one of its parts.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  if (state === 'loading') {
    return (
      <p className="gcp-loading" role="status">
        Loading the lesson…
      </p>
    )
  }
  if (state === 'failed') {
    return (
      <div className="empty-state">
        <h1>The lesson did not load</h1>
        <p>Check your connection, then try again.</p>
        <button type="button" className="button button-outline" onClick={retry}>
          Try again
        </button>
      </div>
    )
  }
  if (state === 'missing') {
    return (
      <div className="empty-state">
        <h1>That lesson doesn’t exist</h1>
        <p>It may have been renamed.</p>
        <a className="button button-outline" href="/learn">
          See all courses
        </a>
      </div>
    )
  }
  return <Lesson doc={state.doc} />
}
