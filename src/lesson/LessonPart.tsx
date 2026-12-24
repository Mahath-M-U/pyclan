import { Suspense, lazy, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, CircleCheck, CircleX, X } from 'lucide-react'
import { hasDemo } from '../agentic/demoTopics'
import { CodeBlock } from '../components/CodeBlock'
import { CodeText } from '../components/CodeText'
import { PythonRunner } from '../components/PythonRunner'
import { QuizQuestion } from '../components/QuizQuestion'
import { RunExample } from '../components/RunExample'
import { TabSkeleton } from '../components/TabSkeleton'
import { Reveal } from '../motion/Motion'
import { Heading } from './Heading'
import { LinkList, TermList } from './Lists'
import type { LessonDoc, LessonExample, LessonStep, SectionId } from './types'
import './lesson.css'

const TopicDiagram = lazy(() => import('./Diagram').then((m) => ({ default: m.TopicDiagram })))
const Demo = lazy(() => import('./Diagram').then((m) => ({ default: m.Demo })))

interface PartProps {
  doc: LessonDoc
  /** Every question was answered right. */
  onCheck?: () => void
  /** The level of headings inside the part. */
  level: number
}

function Idea({ doc }: PartProps) {
  const { text, boxes, chain, flow } = doc.idea
  return (
    <>
      {text.map((t, i) => (
        <p key={t} className={i === 0 ? 'lesson-idea' : 'flow-text'}>
          <CodeText text={t} />
        </p>
      ))}
      {boxes.length > 0 && (
        <ol className={chain ? 'lesson-model' : 'lesson-model is-loose'}>
          {boxes.map((b, i) => (
            <li key={b.label} style={{ animationDelay: `${i * 90}ms` }}>
              <span className="lesson-model-label">{b.label}</span>
              <span className="lesson-model-detail">{b.detail}</span>
            </li>
          ))}
        </ol>
      )}
      {flow && (
        <Suspense fallback={<TabSkeleton layout="diagram" label="Loading diagram" />}>
          <div className="flow-diagram">
            <TopicDiagram id={flow} title={doc.title} />
          </div>
        </Suspense>
      )}
    </>
  )
}

/** Code with its output to predict when somebody has run it, or code to read. */
function StepCode({ step, python }: { step: LessonStep; python: boolean }) {
  if (!step.code) return null
  if (python) return <RunExample code={step.code} output={step.output} />
  return <CodeBlock code={step.code} shell={step.shell} label={step.shell ? 'Terminal' : 'Python'} />
}

function Steps({ steps, level, python = false }: { steps: LessonStep[]; level: number; python?: boolean }) {
  return (
    <ol className="flow-steps">
      {steps.map((s, i) => (
        <li key={s.title}>
          <span className="flow-step-n" aria-hidden="true">
            {i + 1}
          </span>
          <div>
            <Heading level={level}>{s.title}</Heading>
            {s.text && (
              <p>
                <CodeText text={s.text} />
              </p>
            )}
            <StepCode step={s} python={python} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function Guide({ doc, level }: PartProps) {
  if (doc.guide.some((g) => g.text || g.code)) return <Steps steps={doc.guide} level={level} python={doc.id.startsWith('python/')} />
  return (
    <ul className="flow-covers">
      {doc.guide.map((g) => (
        <li key={g.title}>
          <Check size={16} aria-hidden="true" />
          {g.title}
        </li>
      ))}
    </ul>
  )
}

function Example({ example, level }: { example: LessonExample; level: number }) {
  if (example.kind === 'run') {
    return (
      <>
        <p className="flow-text">Say what this prints before you run it. Then change a value and run it again.</p>
        <PythonRunner starter={example.code} task="Example to change and run" />
      </>
    )
  }
  if (example.kind === 'story') {
    return (
      <div className="flow-story">
        <Heading level={level}>{example.title}</Heading>
        <p>{example.text}</p>
      </div>
    )
  }
  return (
    <>
      {example.note && <p className="flow-text">{example.note}</p>}
      <Steps steps={example.steps} level={level} />
    </>
  )
}

function Examples({ doc, level }: PartProps) {
  const topic = doc.idea.flow
  return (
    <>
      {topic && hasDemo(topic) && (
        <Suspense fallback={<TabSkeleton layout="diagram" label="Loading demo" />}>
          <Demo id={topic} />
        </Suspense>
      )}
      {doc.examples.map((e, i) => (
        <Example key={i} example={e} level={level} />
      ))}
    </>
  )
}

function Fit({ doc, level }: PartProps) {
  const { use, avoid } = doc.fit!
  return (
    <div className="flow-fit">
      {use.length > 0 && (
        <div>
          <Heading level={level}>A good fit</Heading>
          <ul>
            {use.map((u) => (
              <li key={u}>
                <CircleCheck size={16} aria-hidden="true" />
                <span>{u}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {avoid.length > 0 && (
        <div className="is-avoid">
          <Heading level={level}>Better served by something else</Heading>
          <ul>
            {avoid.map((u) => (
              <li key={u}>
                <CircleX size={16} aria-hidden="true" />
                <span>{u}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Mistakes({ doc }: PartProps) {
  return (
    <ul className="lesson-mistakes">
      {doc.mistakes.map((m) => (
        <li key={m}>
          <X size={16} aria-hidden="true" />
          <span>
            <CodeText text={m} />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Questions({ doc, onCheck }: PartProps) {
  const [right, setRight] = useState<ReadonlySet<number>>(new Set())
  const code = doc.id.startsWith('python/') || doc.id.startsWith('git/')
  return doc.quiz.map((q, i) => (
    <QuizQuestion
      key={q.question}
      item={q}
      code={code}
      passed={right.has(i)}
      onRight={() => {
        const now = new Set(right).add(i)
        setRight(now)
        if (now.size === doc.quiz.length) onCheck?.()
      }}
    />
  ))
}

function Practice({ doc, level }: PartProps) {
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set())
  return (
    <>
      {doc.exercises.length > 0 && (
        <>
          <p className="flow-text">Try each one here or in your own editor first, then compare with a solution.</p>
          <ol className="flow-steps">
            {doc.exercises.map((e, i) => (
              <li key={e.task}>
                <span className="flow-step-n" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <Heading level={level}>{e.task}</Heading>
                  <p>Hint: {e.hint}</p>
                  <PythonRunner starter={e.starter} task={e.task} />
                  {shown.has(i) ? (
                    <Reveal>
                      <CodeBlock code={e.solution} label="One solution" />
                    </Reveal>
                  ) : (
                    <button type="button" className="button button-outline" onClick={() => setShown(new Set(shown).add(i))}>
                      Show a solution
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {doc.links.length > 0 && <LinkList links={doc.links} />}
    </>
  )
}

const PARTS: Record<SectionId, (p: PartProps) => ReactNode> = {
  idea: Idea,
  guide: Guide,
  terms: ({ doc }) => <TermList terms={doc.terms} />,
  example: Examples,
  fit: Fit,
  mistakes: Mistakes,
  check: Questions,
  practice: Practice,
}

/** What one part of a lesson shows. The page around it gives it a heading. */
export function LessonPart({ part, ...props }: PartProps & { part: SectionId }) {
  const Part = PARTS[part]
  return <Part {...props} />
}
