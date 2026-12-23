import { useState } from 'react'
import { CodeBlock } from '../../components/CodeBlock'
import { PythonRunner } from '../../components/PythonRunner'
import { Note } from './Note'
import type { TaskProps } from './TaskProps'

const clean = (text: string) => text.trimEnd().split('\n').map((l) => l.trimEnd()).join('\n')

/** Write a program that prints what is asked. It is run on the reader's device and compared. */
export function Write({ task, solved, onSolved }: TaskProps<'write'>) {
  const [last, setLast] = useState<'right' | 'different' | 'error' | null>(solved ? 'right' : null)
  const [hint, setHint] = useState(false)
  return (
    <div className="lp-write">
      <div className="lp-write-goal">
        <div>
          <h3>It should print</h3>
          <pre className="lp-output">{task.expect.join('\n')}</pre>
          {task.input && <p>The values after the prompts are typed for you.</p>}
        </div>
        {task.tail && (
          <div>
            <h3>These lines run after yours</h3>
            <CodeBlock code={task.tail} />
          </div>
        )}
      </div>
      <PythonRunner
        task={task.ask}
        starter={task.starter}
        tail={task.tail}
        typed={task.input}
        onDone={(output, result) => {
          if (result !== 'ok' && result !== 'error') return
          const right = result === 'ok' && clean(output) === task.expect.join('\n')
          setLast(right ? 'right' : result === 'error' ? 'error' : 'different')
          if (right) onSolved()
        }}
      />
      {last === 'right' && <Note tone="right">Your program prints exactly that.</Note>}
      {last === 'different' && <Note tone="wrong">It runs, but it prints something else. Compare the terminal with the lines above.</Note>}
      {last === 'error' && <Note tone="wrong">Python stopped. The last line in the terminal says why.</Note>}
      {last !== 'right' && (hint ? <p className="lp-hint">{task.hint}</p> : <button type="button" className="text-button" onClick={() => setHint(true)}>Show a hint</button>)}
    </div>
  )
}
