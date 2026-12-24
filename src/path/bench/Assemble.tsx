import { useState } from 'react'
import type { ReactNode } from 'react'
import { Check, GripVertical, MousePointerClick, Plus, X } from 'lucide-react'
import { useCue, useGuide } from '../guide/guide'
import { mix } from '../tasks/kit'
import { lineOf } from './chainLine'

export interface AssembleProps {
  /** What belongs in each place, in order. */
  items: string[]
  /** Places that are filled from the start. */
  given?: boolean[]
  /** A heading for each place, when the places have names of their own. */
  heads?: string[]
  /** What the place is for. Left out when the reader works from memory. */
  about?: string[]
  /** The task it belongs to is on. */
  on: boolean
  /** Names for what is placed, such as "stage". */
  noun: string
  mixKey: string
  start?: string
  end?: string
  /** What the guide says about an empty place. */
  ask: (place: number) => { title: string; text?: string; hints: string[] }
  /** Why something does not belong in a place. */
  wrong: (item: string, place: number) => string
  onDone: () => void
  /** Stands below the places once they are full. */
  children?: ReactNode
}

/**
 * A chain that is built one place after the other. Click a card to put it in
 * the marked place, or drag it to any place. A card that does not belong there
 * goes back, and the guide says why.
 */
export function Assemble({ items, given, heads, about, on, noun, mixKey, start, end, ask, wrong, onDone, children }: AssembleProps) {
  const { before, done, say } = useGuide()
  const [filled, setFull] = useState<boolean[]>(() => items.map((_, i) => before || !!given?.[i]))
  // Once the reader has moved on to a question, the places show what belongs in them.
  const full = on ? filled : items.map(() => true)
  const [chosen, setChosen] = useState<number>()
  const [refused, setRefused] = useState<{ item: string; n: number }>()
  const [hover, setHover] = useState<number>()
  const [last, setLast] = useState<number>()
  /** How the last try went, said where the cards are. */
  const [mark, setMark] = useState<{ right: boolean; text: string; n: number }>()
  const [pool] = useState(() => mix(items.filter((_, i) => !given?.[i]), mixKey))
  const place = chosen !== undefined && !full[chosen] ? chosen : full.indexOf(false)
  const left = pool.filter((x) => !full[items.indexOf(x)])
  const over = place < 0
  const cue = !over ? ask(place) : undefined
  // The guide stands above the chain, so it never lies on the place it talks about.
  useCue(on && cue && !(done && !before) ? { ...cue, above: true, target: `slot-${place}` } : undefined)

  const put = (item: string, to: number) => {
    if (to < 0 || full[to]) return
    setChosen(undefined)
    if (items[to] !== item) {
      setRefused((r) => ({ item, n: (r?.n ?? 0) + 1 }))
      setMark((m) => ({ right: false, text: `“${item}” does not go in place ${to + 1}.`, n: (m?.n ?? 0) + 1 }))
      say(wrong(item, to))
      return
    }
    setRefused(undefined)
    setMark((m) => ({ right: true, text: `Right. “${item}” is place ${to + 1}.`, n: (m?.n ?? 0) + 1 }))
    setLast(to)
    say(undefined)
    const next = full.map((x, i) => x || i === to)
    setFull(next)
    if (next.every(Boolean)) onDone()
  }

  const placed = full.filter(Boolean).length
  const open = full.filter((x, i) => !x && !given?.[i]).length
  const line = lineOf(items.length + (start ? 1 : 0) + (end ? 1 : 0))
  /** Where the first place stands in the line, behind the start when there is one. */
  const first = start ? 1 : 0
  return (
    <div className={over ? 'as is-build' : 'as is-build is-open'}>
      {!over && (
        <div className="as-pick" data-guide="tray" data-guide-clear="" data-guide-keep="">
          <div className="as-pick-head">
            <p className="as-pick-title">
              <MousePointerClick size={16} strokeWidth={1.75} aria-hidden="true" />
              Choose the {noun} for place {place + 1}
            </p>
            <p className="as-pick-how">Click a card to put it in the marked place, or drag it onto any empty place.</p>
            <span className="as-pick-count">
              {placed} of {items.length} placed
            </span>
          </div>
          <div className="as-tray" role="group" aria-label={`Choose a ${noun} for place ${place + 1}`}>
            {left.map((x) => (
              <button key={x === refused?.item ? `${x}${refused.n}` : x} type="button" className={`as-card mo-press${x === refused?.item ? ' is-refused mo-no' : ''}`} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', x)} onClick={() => put(x, place)}>
                <GripVertical size={16} strokeWidth={1.5} aria-hidden="true" />
                {x}
              </button>
            ))}
          </div>
          {mark && (
            <p key={mark.n} className={`as-mark ${mark.right ? 'is-right mo-yes' : 'is-wrong mo-enter'}`}>
              {mark.right ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <X size={14} strokeWidth={3} aria-hidden="true" />}
              {mark.text}
            </p>
          )}
        </div>
      )}
      <ol className={`as-chain as-line${line.split}`} style={line.style} data-guide-clear="">
        {start && <li className="as-end">{start}</li>}
        {items.map((item, i) => (
          <li
            key={item}
            data-guide={`slot-${i}`}
            className={`as-slot${full[i] ? ' is-full' : ''}${place === i ? ' is-next' : ''}${hover === i ? ' is-drop' : ''}${last === i ? ' is-new mo-yes' : ''}${line.top(i + first)}`}
            onDragOver={(e) => {
              if (full[i]) return
              e.preventDefault()
              setHover(i)
            }}
            onDragLeave={() => setHover(undefined)}
            onDrop={(e) => {
              e.preventDefault()
              setHover(undefined)
              const x = e.dataTransfer.getData('text/plain')
              if (items.includes(x)) put(x, i)
            }}
          >
            <span className="as-n" aria-hidden="true">
              {full[i] ? <Check size={14} strokeWidth={3} /> : i + 1}
            </span>
            <span className="as-text">
              {heads && <span className="as-head">{heads[i]}</span>}
              {full[i] ? <strong>{item}</strong> : <span className="as-need">{place === i ? `Which ${noun} goes here?` : `${noun[0].toUpperCase()}${noun.slice(1)} ${i + 1}`}</span>}
              {about && <span className="as-about">{about[i]}</span>}
            </span>
            {!full[i] && (
              <button type="button" className="as-drop" aria-pressed={place === i} onClick={() => setChosen(i)}>
                <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                <span className="visually-hidden">{`Place ${i + 1} of ${items.length}, empty. `}</span>
                {place === i ? 'Your pick goes here' : `Fill this place`}
              </button>
            )}
          </li>
        ))}
        {end && <li className={`as-end${line.top(items.length + first)}`}>{end}</li>}
      </ol>
      {!over && open > 0 && <p className="visually-hidden" aria-live="polite">{`${placed} of ${items.length} placed`}</p>}
      {over && children}
    </div>
  )
}
