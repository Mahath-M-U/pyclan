import { ActiveMark, Reveal, TabPanel } from '../motion/Motion'
import { onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { courses } from '../data/courses'
import { lessonFor } from '../data/lessons'
import { lessonMarkdown } from '../lib/markdown'
import { MetaBar } from './MetaBar'
import { PageMeta } from './PageMeta'
import { PythonRunner } from './PythonRunner'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { TabIcon } from '../layout/TabIcon'

type Tab = 'model' | 'walkthrough' | 'mistakes' | 'practice' | 'check'
const TABS: { id: Tab; label: string }[] = [
  { id: 'model', label: 'Mental model' },
  { id: 'walkthrough', label: 'Walkthrough' },
  { id: 'mistakes', label: 'Common mistakes' },
  { id: 'practice', label: 'Practice' },
  { id: 'check', label: 'Check yourself' },
]

function slugFromPath(): string {
  return pathParts()[1] ?? ''
}

export function LessonPage() {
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
        <a className="button button-outline" href="/courses">
          See all courses
        </a>
      </div>
    )
  }

  const prev = courses[index - 1]
  const next = courses[index + 1]
  const score = lesson.quiz.filter((q, i) => answers[i] === q.answer).length

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <a href="/courses">Courses</a> · {course.level}
          </p>
          <h1 id="lesson-title">{course.title}</h1>
          <p className="page-lede">{course.summary}</p>
          <MetaBar title={`${course.title} (course)`} path={`/learn/${course.slug}`} meta={lesson} />
        </div>
        <div className="page-side">
          <PageActions markdownName={`${course.slug}.md`} toMarkdown={() => lessonMarkdown(course, lesson)} />
          <PageMeta topic="This course" report={false} />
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

      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'model' && (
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
            <button type="button" className="button button-accent" onClick={() => setTab('walkthrough')}>
              Walk through it
            </button>
          </section>
        )}

        {tab === 'walkthrough' && (
          <section className="lesson-panel" aria-label="Walkthrough">
            {lesson.sections.map((s, i) => (
              <div key={s.title} className="lesson-step">
                <h2>
                  <span className="lesson-step-n">{i + 1}</span> {s.title}
                </h2>
                <p>{s.text}</p>
                <CodeBlock code={s.code} />
                {s.output && <CodeBlock code={s.output} label="Output" shell />}
              </div>
            ))}
            <p className="sim-note">
              Read more:{' '}
              <a href={lesson.doc.url} target="_blank" rel="noreferrer">
                {lesson.doc.label}
              </a>
            </p>
          </section>
        )}

        {tab === 'mistakes' && (
          <section className="lesson-panel" aria-label="Common mistakes">
            <ul className="lesson-mistakes">
              {lesson.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        )}

        {tab === 'practice' && (
          <section className="lesson-panel" aria-label="Practice">
            <p className="sim-note">Try each one here or in your own editor first, then compare. Code you run here stays on your device. The first run downloads Python (up to 14 MB), so it takes longer.</p>
            {lesson.exercises.map((e, i) => (
              <div key={e.task} className="lesson-step">
                <h2>
                  <span className="lesson-step-n">{i + 1}</span> {e.task}
                </h2>
                <p className="lesson-hint">Hint: {e.hint}</p>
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
            ))}
          </section>
        )}

        {tab === 'check' && (
          <section className="lesson-panel" aria-label="Check yourself">
            {lesson.quiz.map((q, i) => {
              const picked = answers[i]
              return (
                <fieldset key={q.question} className="lesson-quiz">
                  <legend>{q.question}</legend>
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
        )}
      </TabPanel>

      <nav className="lesson-pager" aria-label="Other courses">
        {prev ? <a href={`/learn/${prev.slug}`}>← {prev.title}</a> : <span />}
        {next && <a href={`/learn/${next.slug}`}>{next.title} →</a>}
      </nav>
    </article>
  )
}
