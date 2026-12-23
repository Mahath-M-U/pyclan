import { useId, useState } from 'react'
import { Note } from './Note'
import type { TaskProps } from './TaskProps'

/** Say for each statement which of two sides it belongs to. */
export function Sort({ task, solved, onSolved }: TaskProps<'sort'>) {
  const id = useId()
  const [sides, setSides] = useState<(0 | 1 | null)[]>(() => task.items.map((x) => (solved ? x.side : null)))
  const [result, setResult] = useState<number | null>(solved ? task.items.length : null)
  const done = result === task.items.length
  const check = () => {
    const right = task.items.filter((x, i) => x.side === sides[i]).length
    setResult(right)
    if (right === task.items.length) onSolved()
  }
  return (
    <div className="lp-sort">
      <ul>
        {task.items.map((x, i) => (
          <li key={x.text}>
            <span id={`${id}${i}`}>{x.text}</span>
            <span className="lp-sides" role="radiogroup" aria-labelledby={`${id}${i}`}>
              {task.sides.map((side, s) => (
                <label key={side} className={sides[i] === s ? 'is-on' : undefined}>
                  <input
                    type="radio"
                    className="visually-hidden"
                    name={`${id}${i}`}
                    checked={sides[i] === s}
                    disabled={done}
                    onChange={() => {
                      setSides((was) => was.map((v, n) => (n === i ? (s as 0 | 1) : v)))
                      setResult(null)
                    }}
                  />
                  {side}
                </label>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {!done && (
        <div className="lp-actions">
          <button type="button" className="button button-accent" disabled={sides.includes(null)} onClick={check}>
            Check
          </button>
        </div>
      )}
      {done && <Note tone="right">{task.why ?? 'All of them are on the right side.'}</Note>}
      {!done && result !== null && <Note tone="wrong">{`${result} of ${task.items.length} are right. Change the ones you doubt and check again.`}</Note>}
    </div>
  )
}
