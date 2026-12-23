import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { LIMITS, cleanText } from '../../lib/input'
import { Note } from './Note'
import type { TaskProps } from './TaskProps'

/** Type what the program prints. Asking to run it shows the output, and the task comes back later. */
export function Type({ task, solved, onSolved, onMissed }: TaskProps<'type'>) {
  const id = useId()
  const [value, setValue] = useState(solved ? task.expect.join('\n') : '')
  const [state, setState] = useState<'open' | 'right' | 'wrong' | 'shown'>(solved ? 'right' : 'open')
  const over = state === 'right' || state === 'shown'
  const lines = value.replace(/\s+$/, '').split('\n').map((l) => l.trimEnd())
  const off = task.expect.findIndex((l, i) => l !== lines[i])

  const check = (e?: FormEvent) => {
    e?.preventDefault()
    if (over || !value.trim()) return
    const ok = lines.length === task.expect.length && off < 0
    setState(ok ? 'right' : 'wrong')
    if (ok) onSolved()
  }

  return (
    <form className="lp-type" onSubmit={check}>
      <label htmlFor={id}>{task.expect.length === 1 ? 'It prints one line' : `It prints ${task.expect.length} lines`}</label>
      <textarea
        id={id}
        className="lp-code-input"
        value={state === 'shown' ? task.expect.join('\n') : value}
        readOnly={over}
        rows={task.expect.length}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        maxLength={LIMITS.stdin}
        onChange={(e) => {
          setValue(cleanText(e.target.value, LIMITS.stdin))
          setState('open')
        }}
        onKeyDown={(e) => {
          // One line needs no new line, so Enter checks it. With more, Ctrl or Cmd is needed.
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && (task.expect.length === 1 || e.ctrlKey || e.metaKey)) check(e)
        }}
      />
      {!over && (
        <div className="lp-actions">
          <button type="submit" className="button button-accent" disabled={!value.trim()}>
            Check
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setState('shown')
              onMissed()
            }}
          >
            Run it instead
          </button>
        </div>
      )}
      {state === 'right' && <Note tone="right">Exactly what Python prints.</Note>}
      {state === 'wrong' && <Note tone="wrong">{lines.length !== task.expect.length ? `You typed ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}.` : `Look at line ${off + 1} again. Capitals, quotes and spaces count.`}</Note>}
      {state === 'shown' && <p className="lp-note" role="status">This is what it prints. You will be asked again before the lesson ends.</p>}
    </form>
  )
}
