import { useState } from 'react'
import { Check } from 'lucide-react'
import { mix } from '../tasks/kit'
import { Note } from './Note'
import type { TaskProps } from './TaskProps'

/** Put items in their places: in order, or beside what they mean. Click or drag; both work with the same slots. */
export function Place({ task, solved, onSolved }: TaskProps<'place'>) {
  const { items, slots } = task
  // The slots of a matching task are mixed as well, so the first item is not always beside the first meaning.
  const [order] = useState(() => (slots ? mix(items.map((_, i) => i), `${task.id}${items[0]}slots`) : items.map((_, i) => i)))
  const [pool] = useState(() => mix(items, task.id + items.join('')))
  const [placed, setPlaced] = useState<(string | null)[]>(() => (solved ? order.map((i) => items[i]) : order.map(() => null)))
  const [locked, setLocked] = useState<boolean[]>(() => order.map(() => solved))
  const [at, setAt] = useState<number | null>(null)
  const [result, setResult] = useState<number | null>(null)
  const done = locked.every(Boolean)
  const left = pool.filter((x) => !placed.includes(x))
  const goal = at !== null && placed[at] === null ? at : placed.indexOf(null)

  const put = (item: string, slot: number) => {
    if (slot < 0 || locked[slot]) return
    setPlaced((was) => was.map((x, i) => (i === slot ? item : x === item ? null : x)))
    setAt(null)
    setResult(null)
  }
  const take = (slot: number) => {
    if (locked[slot]) return
    if (placed[slot] === null) return setAt(slot === at ? null : slot)
    setPlaced((was) => was.map((x, i) => (i === slot ? null : x)))
    setAt(slot)
    setResult(null)
  }
  const check = () => {
    const ok = placed.map((x, i) => x === items[order[i]])
    setLocked(ok)
    setPlaced((was) => was.map((x, i) => (ok[i] ? x : null)))
    setResult(ok.filter(Boolean).length)
    if (ok.every(Boolean)) onSolved()
  }

  return (
    <div className="lp-place">
      <ol className={slots ? 'lp-slots is-match' : 'lp-slots'}>
        {order.map((item, i) => {
          const name = slots ? slots[item] : `Place ${i + 1}`
          return (
            <li key={item} onDragOver={(e) => !locked[i] && e.preventDefault()} onDrop={(e) => { e.preventDefault(); const x = e.dataTransfer.getData('text/plain'); if (items.includes(x)) put(x, i) }}>
              {!slots && <span className="lp-slot-n" aria-hidden="true">{i + 1}</span>}
              <button type="button" className={`lp-slot${placed[i] ? ' is-full' : ''}${locked[i] ? ' is-right' : ''}${!done && goal === i ? ' is-next' : ''}`} disabled={locked[i]} aria-label={`${name}: ${placed[i] ?? 'empty'}${locked[i] ? ', right' : ''}`} onClick={() => take(i)}>
                <span>{placed[i] ?? ''}</span>
                {locked[i] && <Check size={16} aria-hidden="true" />}
              </button>
              {slots && <span className="lp-slot-what">{slots[item]}</span>}
            </li>
          )
        })}
      </ol>
      {!done && (
        <div className="lp-pool" role="group" aria-label="Choose one to place">
          {left.map((x) => (
            <button key={x} type="button" className="lp-chip" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', x)} onClick={() => put(x, goal)}>
              {x}
            </button>
          ))}
          {!left.length && (
            <button type="button" className="button button-accent" onClick={check}>
              Check
            </button>
          )}
        </div>
      )}
      {done && <Note tone="right">{task.why ?? 'Everything is in its place.'}</Note>}
      {!done && result !== null && <Note tone="wrong">{`${result} of ${items.length} ${result === 1 ? 'is' : 'are'} right. The others are back in the list.`}</Note>}
    </div>
  )
}
