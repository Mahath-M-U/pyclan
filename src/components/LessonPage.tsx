import { ActiveMark, Reveal, TabPanel } from '../motion/Motion'
import { onNavigate, pathParts, usePath } from '../lib/router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { courseHref, courses } from '../data/courses'
import { lessonFor } from '../data/lessons'
import { lessonMarkdown } from '../lib/markdown'
import { CodeText } from './CodeText'
import { MetaBar } from './MetaBar'
import { PageMeta } from './PageMeta'
import { PythonRunner } from './PythonRunner'
import { CodeBlock } from './CodeBlock'
import { RunExample } from './RunExample'
import { PageActions } from './PageActions'
import { TabIcon } from '../layout/TabIcon'
import { LessonPart } from '../lesson/LessonPart'
import { isArea } from '../lesson/areas'
import { lessonHref, lessonsOf, useLesson } from '../lesson/load'
import { PageSkeleton } from './PageSkeleton'
import { sectionsOf } from '../lesson/types'
import type { Area, LessonDoc, LessonId, SectionId } from '../lesson/types'
import { clip, withBrand } from '../seo/text'
import { courseLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { PageLead } from './PageLead'
import './lesson-page.css'

type Tab = 'model' | 'walkthrough' | 'mistakes' | 'practice' | 'check'
const TABS: { id: Tab; label: string }[] = [
  { id: 'model', label: 'Mental model' },
  { id: 'walkthrough', label: 'Walkthrough' },
  { id: 'mistakes', label: 'Common mistakes' },
  { id: 'practice', label: 'Practice' },
  { id: 'check', label: 'Check yourself' },
]

/** The way on to the next part, the same under every one. */
function NextPart({ label, onOpen }: { label: string; onOpen: () => void }) {
  return (
    <div className="lesson-next">
      <button type="button" className="button button-accent" onClick={onOpen}>
        Next: {label}
        <ArrowRight aria-hidden="true" />
      </button>
    </div>
  )
}

function Pager({ prev, next }: { prev?: { href: string; title: string }; next?: { href: string; title: string } }) {
  return (
    <nav className="lesson-pager" aria-label="Other courses">
      {prev ? (
        <a href={prev.href}>
          <ArrowLeft size={16} aria-hidden="true" />
          {prev.title}
        </a>
      ) : (
        <span />
      )}
      {next && (
        <a href={next.href}>
          {next.title}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
    </nav>
  )
}

function slugFromPath(): string {
  return pathParts()[1] ?? ''
}

function PythonCourse() {
  const [slug, setSlug] = useState(slugFromPath)
  const [tab, setTab] = useState<Tab>('model')
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [shownSolutions, setShownSolutions] = useState<Set<number>>(new Set())

  useEffect(() => {
    const onPath = () => setSlug(slugFromPath())
    return onNavigate(onPath)
  }, [])

  // Moving to another course starts it fresh, at the top.
  const [lastSlug, setLastSlug] = useState(slug)
  if (slug !== lastSlug) {
    setLastSlug(slug)
    setTab('model')
    setAnswers({})
    setShownSolutions(new Set())
  }
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [slug])

  const index = courses.findIndex((c) => c.slug === slug)
  const course = courses[index]
  const lesson = lessonFor(slug)

  if (!course || !lesson) {
    return (
      <div className="empty-state">
        <h1>That course doesn’t exist</h1>
        <p>It may have been renamed.</p>
        <a className="button button-outline" href="/learn">
          See all courses
        </a>
      </div>
    )
  }

  const prev = courses[index - 1]
  const next = courses[index + 1]
  const after = TABS[TABS.findIndex((t) => t.id === tab) + 1]
  const score = lesson.quiz.filter((q, i) => answers[i] === q.answer).length

  const panels: Record<Tab, ReactNode> = {
    model: (
      <section className="lesson-panel" aria-label="Mental model">
        <p className="lesson-idea">{lesson.model.idea}</p>
        <ol className="lesson-model">
          {lesson.model.boxes.map((b, i) => (
            <li key={b.label} style={{ animationDelay: `${i * 120}ms` }}>
              <span className="lesson-model-label">{b.label}</span>
              <span className="lesson-model-detail">{b.detail}</span>
            </li>
          ))}
        </ol>
      </section>
    ),
    walkthrough: (
      <section className="lesson-panel" aria-label="Walkthrough">
        {lesson.sections.map((s, i) => (
          <div key={s.title} className="lesson-step">
            <div className="lesson-step-say">
              <h2>
                <span className="lesson-step-n">{i + 1}</span> {s.title}
              </h2>
              <p>{s.text}</p>
            </div>
            <RunExample code={s.code} output={/\binput\s*\(/.test(s.code.join('\n')) ? undefined : (s.output ?? [])} />
          </div>
        ))}
        <p className="sim-note">
          Read more:{' '}
          <a href={lesson.doc.url} target="_blank" rel="noreferrer">
            {lesson.doc.label}
          </a>
        </p>
      </section>
    ),
    mistakes: (
      <section className="lesson-panel" aria-label="Common mistakes">
        <ul className="lesson-mistakes">
          {lesson.mistakes.map((m) => (
            <li key={m}>
              <X size={16} aria-hidden="true" />
              <span>
                <CodeText text={m} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    ),
    practice: (
      <section className="lesson-panel" aria-label="Practice">
        <p className="sim-note">Try each one here or in your own editor first, then compare with a solution.</p>
        {lesson.exercises.map((e, i) => (
          <div key={e.task} className="lesson-step">
            <div className="lesson-step-say">
              <h2>
                <span className="lesson-step-n">{i + 1}</span> {e.task}
              </h2>
              <p className="lesson-hint">Hint: {e.hint}</p>
            </div>
            <div className="lesson-step-try">
              <PythonRunner key={`${slug}-${i}`} starter={e.starter} task={e.task} />
              {shownSolutions.has(i) ? (
                <Reveal>
                  <CodeBlock code={e.solution} label="One solution" />
                </Reveal>
              ) : (
                <button type="button" className="button button-outline" onClick={() => setShownSolutions((s) => new Set(s).add(i))}>
                  Show a solution
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    ),
    check: (
      <section className="lesson-panel" aria-label="Check yourself">
        {lesson.quiz.map((q, i) => {
          const picked = answers[i]
          return (
            <fieldset key={q.question} className="lesson-quiz">
              <legend>
                <CodeText text={q.question} />
              </legend>
              {q.options.map((o, j) => {
                const state = picked === undefined ? '' : j === q.answer ? ' is-right' : picked === j ? ' is-wrong' : ''
                return (
                  <button
                    key={o}
                    type="button"
                    className={`lesson-option${state}`}
                    aria-pressed={picked === j}
                    onClick={() => setAnswers((a) => ({ ...a, [i]: j }))}
                  >
                    <code>{o}</code>
                  </button>
                )
              })}
              {picked !== undefined && (
                <p className={`lesson-why${picked === q.answer ? ' is-right' : ' is-wrong'}`} role="status">
                  {picked === q.answer ? 'Right. ' : 'Not quite. '}
                  {q.why}
                </p>
              )}
            </fieldset>
          )
        })}
        {Object.keys(answers).length === lesson.quiz.length && (
          <p className="lesson-score" role="status">
            {score} of {lesson.quiz.length} right.
          </p>
        )}
      </section>
    ),
  }

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      <PageActions markdownName={`${course.slug}.md`} toMarkdown={() => lessonMarkdown(course, lesson)} />
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <a href="/learn">Learn</a> · {course.level}
          </p>
          <h1 id="lesson-title">{course.title}</h1>
          <PageLead className="page-lede">{courseLead(course, lesson)}</PageLead>
          <MetaBar title={`${course.title} (course)`} path={courseHref(course.slug)} meta={lesson} />
        </div>
        <div className="page-side">
          <PageMeta report={false} />
        </div>
      </header>
      <nav className="lesson-tabs" aria-label="Course parts">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="lesson-tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="lesson-tabs" className="tab-mark" />
          </button>
        ))}
      </nav>

      <TabPanel id={tab}>
        {panels[tab]}
        {after && <NextPart label={after.label} onOpen={() => setTab(after.id)} />}
      </TabPanel>
      {/* The other parts stay in the page, hidden, so search engines read the whole tutorial. */}
      {TABS.filter((t) => t.id !== tab).map((t) => (
        <div key={t.id} hidden>
          {panels[t.id]}
        </div>
      ))}

      <Pager prev={prev && { href: courseHref(prev.slug), title: prev.title }} next={next && { href: courseHref(next.slug), title: next.title }} />
    </article>
  )
}

/** The same tabs for every cloud component, Git story, AI topic, and ERP module or process. A lesson leaves out the ones it has nothing for. */
const PARTS: { id: SectionId; label: string; icon: string }[] = [
  { id: 'idea', label: 'Mental model', icon: 'model' },
  { id: 'guide', label: 'Walkthrough', icon: 'walkthrough' },
  { id: 'terms', label: 'Key terms', icon: 'learn' },
  { id: 'example', label: 'Example', icon: 'sdk' },
  { id: 'fit', label: 'When to use it', icon: 'chooser' },
  { id: 'mistakes', label: 'Common mistakes', icon: 'mistakes' },
  { id: 'practice', label: 'Practice', icon: 'practice' },
  { id: 'check', label: 'Check yourself', icon: 'check' },
]

function ComponentCourse({ doc }: { doc: LessonDoc }) {
  const [tab, setTab] = useState<SectionId>('idea')
  const has = sectionsOf(doc)
  const tabs = PARTS.filter((p) => has.includes(p.id))
  const list = lessonsOf(doc.id.slice(0, doc.id.indexOf('/')) as Area)!
  const index = list.indexOf(doc)
  const prev = list[index - 1]
  const next = list[index + 1]
  const after = tabs[tabs.findIndex((t) => t.id === tab) + 1]
  useItemSeo({ title: withBrand(`${doc.title}: step by step`), description: clip(doc.summary) })

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <a href="/learn">Learn</a> · {doc.kicker}
          </p>
          <h1 id="lesson-title">{doc.title}</h1>
          <p className="page-lede">{doc.summary}</p>
        </div>
        <div className="page-side">
          <PageMeta />
        </div>
      </header>
      <nav className="lesson-tabs" aria-label="Course parts">
        {tabs.map((t) => (
          <button key={t.id} type="button" className="lesson-tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
            <TabIcon id={t.icon} />
            {t.label}
            <ActiveMark on={tab === t.id} group="lesson-tabs" className="tab-mark" />
          </button>
        ))}
      </nav>
      <TabPanel id={tab}>
        <section className="lesson-panel" aria-label={tabs.find((t) => t.id === tab)?.label}>
          <LessonPart part={tab} doc={doc} level={2} />
          {tab === 'guide' && doc.docs.length > 0 && (
            <p className="sim-note">
              Read more:{' '}
              {doc.docs.map((d, i) => (
                <span key={d.url}>
                  {i > 0 && ', '}
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.label}
                  </a>
                </span>
              ))}
            </p>
          )}
        </section>
        {after && <NextPart label={after.label} onOpen={() => setTab(after.id)} />}
      </TabPanel>
      <Pager prev={prev && { href: lessonHref(prev.id), title: prev.title }} next={next && { href: lessonHref(next.id), title: next.title }} />
    </article>
  )
}

/** Loads the content of an area the first time one of its pages opens. */
function AreaCourse({ id }: { id: LessonId }) {
  const { state, retry } = useLesson(id)
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (state === 'loading') return <PageSkeleton route="lesson" />
  if (typeof state === 'object') return <ComponentCourse key={id} doc={state.doc} />
  return (
    <div className="empty-state">
      <h1>{state === 'failed' ? 'The course did not load' : 'That course doesn’t exist'}</h1>
      <p>{state === 'failed' ? 'Check your connection, then try again.' : 'It may have been renamed.'}</p>
      {state === 'failed' ? (
        <button type="button" className="button button-outline" onClick={retry}>
          Try again
        </button>
      ) : (
        <a className="button button-outline" href="/learn">
          See all courses
        </a>
      )}
    </div>
  )
}

/** /learn/loops is a Python course, and /learn/aws/storage is one about that component. */
export function LessonPage() {
  usePath()
  const [, area, item] = pathParts()
  return isArea(area) && item ? <AreaCourse id={`${area}/${item}`} /> : <PythonCourse />
}
