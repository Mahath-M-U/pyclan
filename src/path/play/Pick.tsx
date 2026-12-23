import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { CodeLine } from '../../components/CodeLine'
import { CodeText } from '../../components/CodeText'
import { Note } from './Note'
import type { TaskProps } from './TaskProps'

/** One question with one try. A wrong answer brings the question back at the end of the lesson. */
export function Pick({ task, solved, onSolved, onMissed }: TaskProps<'pick'>) {
  const [picked, setPicked] = useState<number | null>(solved ? task.answer : null)
  const right = picked === task.answer
  const choose = (i: number) => {
    setPicked(i)
    if (i === task.answer) onSolved()
    else onMissed()
  }
  return (
    <>
      <ul className={task.code ? 'lp-options is-code' : 'lp-options'}>
        {task.options.map((o, i) => (
          <li key={o}>
            <button type="button" className={picked !== i ? 'lp-option' : right ? 'lp-option is-right' : 'lp-option is-wrong'} aria-pressed={picked === i} disabled={picked !== null && picked !== i} onClick={() => picked === null && choose(i)}>
              {task.code ? <code>{o.split('\n').map((line, n) => <CodeLine key={n} line={line} />)}</code> : <CodeText text={o} />}
              {picked === i && (right ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />)}
            </button>
          </li>
        ))}
      </ul>
      {picked !== null && (right ? <Note tone="right">{task.why || 'That is it.'}</Note> : <Note tone="wrong">{`${task.whyNot?.[picked] ?? ''} You will see this one again before the lesson ends.`.trim()}</Note>)}
    </>
  )
}
