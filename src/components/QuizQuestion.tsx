import { useState } from 'react'
import type { QuizItem } from '../data/lessons'
import { CodeText } from './CodeText'

interface QuizQuestionProps {
  item: QuizItem
  /** It was answered right, now or on an earlier visit. */
  passed: boolean
  onRight: () => void
  /** The answers are code, not sentences. */
  code?: boolean
}

/** One question. A wrong answer says so without giving the right one away, so the reader can try again. */
export function QuizQuestion({ item, passed, onRight, code = false }: QuizQuestionProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const wrong = !passed && picked !== null
  return (
    <fieldset className="lesson-quiz">
      <legend>
        <CodeText text={item.question} />
      </legend>
      {item.options.map((o, j) => {
        const state = passed && j === item.answer ? ' is-right' : wrong && picked === j ? ' is-wrong' : ''
        return (
          <button
            key={o}
            type="button"
            className={`lesson-option${state}`}
            aria-pressed={passed ? j === item.answer : picked === j}
            onClick={() => {
              if (passed) return
              setPicked(j)
              if (j === item.answer) onRight()
            }}
          >
            {code ? <code>{o}</code> : <CodeText text={o} />}
          </button>
        )
      })}
      {passed && (
        <p className="lesson-why is-right" role="status">
          Right. <CodeText text={item.why} />
        </p>
      )}
      {wrong && (
        <p key={picked} className="lesson-why is-wrong" role="status">
          Not quite. Look at the parts above, then try another answer.
        </p>
      )}
    </fieldset>
  )
}
