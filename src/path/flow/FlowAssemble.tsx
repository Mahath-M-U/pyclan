import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, ReactNode } from 'react'
import { Check, GripVertical, MousePointerClick, Play, Plus, X } from 'lucide-react'
import { useCue, useGuide } from '../guide/guide'
import { mix } from '../tasks/kit'

/** What goes into a place or comes out of it: the names of what is handed over, and what it looks like. */
export interface Port {
  keys: string[]
  lines: string[]
  /** The lines are data as a run sends it, not words about it. */
  code?: boolean
}

export interface Slot {
  /** A name of the place, when the places have names of their own. */
  head?: string
  /** The job that is done here. */
  job: string
  gets: Port
  hands: Port
}

interface FlowAssembleProps {
  /** What belongs in each place, in order. */
  items: string[]
  slots: Slot[]
  /** Places that are filled from the start. */
  given?: boolean[]
  /** The reader works from memory: no job and no contract is shown. */
  recall?: boolean
  /** The task it belongs to is on. */
  on: boolean
  /** Every place shows what belongs in it. */
  complete?: boolean
  /** Names for what is placed, such as "stage". */
  noun: string
  mixKey: string
  start: string
  end: string
  ask: (place: number) => { title: string; hints: string[] }
  /** Why something does not belong in a place. */
  wrong: (item: string, place: number) => string
  onDone: () => void
  /** The place at work while the finished chain runs. */
  lit?: number
  /** Opens a place of the finished chain. */
  onOpen?: (i: number) => void
  /** Stands beside the finished chain. */
  children?: ReactNode
}

function PortView({ title, port }: { title: string; port: Port }) {
  return (
    <div className="fa-port">
      <h4>{title}</h4>
      {port.keys.length > 0 && (
        <ul className="fa-keys" aria-label="What is handed over">
          {port.keys.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      )}
      {port.lines.map((line) => (
        <p key={line} className={port.code ? 'is-code' : undefined}>
          {line}
        </p>
      ))}
    </div>
  )
}

/**
 * A chain that is wired together: cards on the left, the chain in the middle,
 * and what the marked place takes in and must hand on at the right. A card
 * that does not belong in a place stays where it was, and the panel says why.
 */
export function FlowAssemble({ items, slots, given, recall, on, complete, noun, mixKey, start, end, ask, wrong, onDone, lit, onOpen, children }: FlowAssembleProps) {
  const { before, done } = useGuide()
  const [filled, setFilled] = useState<boolean[]>(() => items.map((_, i) => before || !!given?.[i]))
  const full = complete ? items.map(() => true) : filled
  const [chosen, setChosen] = useState<number>()
  const [verdict, setVerdict] = useState<{ good: boolean; item: string; text: string; n: number }>()
  const [hover, setHover] = useState<number>()
  const [last, setLast] = useState<number>()
  const [pool] = useState(() => mix(items.filter((_, i) => !given?.[i]), mixKey))
  const place = chosen !== undefined && !full[chosen] ? chosen : full.indexOf(false)
  const over = place < 0
  const left = pool.filter((x) => !full[items.indexOf(x)])
  // A card that is placed leaves the palette. Focus that was on it goes on to the next card, not to the top of the page.
  const cards = useRef<HTMLDivElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    cards.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [filled])
  useCue(on && !over ? { ...ask(place), above: true, target: `slot-${place}` } : on && !(done && !before) ? { above: true } : undefined)

  const put = (item: string, to: number) => {
    if (to < 0 || full[to]) return
    if (items[to] !== item) {
      setVerdict((v) => ({ good: false, item, text: wrong(item, to), n: (v?.n ?? 0) + 1 }))
      return
    }
    refocus.current = !!cards.current?.contains(document.activeElement)
    setChosen(undefined)
    setLast(to)
    setVerdict((v) => ({ good: true, item, text: `${item} is in place ${to + 1}. ${recall ? '' : slots[to].job}`.trim(), n: (v?.n ?? 0) + 1 }))
    const next = full.map((x, i) => x || i === to)
    setFilled(next)
    if (next.every(Boolean)) onDone()
  }

  const drop = (i: number) => ({
    onDragOver: (e: DragEvent) => {
      if (full[i]) return
      e.preventDefault()
      setHover(i)
    },
    onDragLeave: () => setHover(undefined),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      setHover(undefined)
      const x = e.dataTransfer.getData('text/plain')
      if (items.includes(x)) put(x, i)
    },
  })

  const placed = full.filter(Boolean).length
  const slot = slots[place]
  const chain = (
    <ol className="fa-chain" aria-label="The chain" data-guide-clear="">
      <li className="fa-end is-full">
        <Play size={13} aria-hidden="true" />
        <span>{start}</span>
      </li>
      {items.map((item, i) => {
        const Body = over && onOpen ? 'button' : 'div'
        return (
          <li
            key={i}
            data-guide={`slot-${i}`}
            className={`fa-slot${full[i] ? ' is-full' : ''}${place === i ? ' is-next' : ''}${hover === i ? ' is-drop' : ''}${lit === i ? ' is-here' : ''}${lit !== undefined && i < lit ? ' is-over' : ''}${full[i] && (i === 0 || full[i - 1]) ? ' is-wired' : ''}`}
            {...drop(i)}
          >
            <Body className={`fa-body${last === i ? ' mo-yes' : ''}`} {...(Body === 'button' ? { type: 'button' as const, onClick: () => onOpen!(i), 'aria-current': lit === i ? ('step' as const) : undefined } : {})}>
              <span className="fa-n" aria-hidden="true">
                {full[i] ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className="fa-text">
                {slots[i].head && <span className="fa-head">{slots[i].head}</span>}
                {full[i] ? (
                  <strong>{item}</strong>
                ) : (
                  <button type="button" className="fa-pickplace mo-press" aria-pressed={place === i} onClick={() => setChosen(i)}>
                    <Plus size={14} aria-hidden="true" />
                    <span className="visually-hidden">{`Place ${i + 1} of ${items.length}, empty. `}</span>
                    {place === i ? 'Your pick goes here' : 'Fill this place'}
                  </button>
                )}
              </span>
            </Body>
          </li>
        )
      })}
      <li className={`fa-end${full.at(-1) ? ' is-wired' : ''}${over ? ' is-full' : ''}`}>
        <Check size={13} aria-hidden="true" />
        <span>{end}</span>
      </li>
    </ol>
  )

  if (over) {
    return (
      <div className="fa is-done">
        {chain}
        <div className="fa-after">{children}</div>
      </div>
    )
  }

  return (
    <div className="fa">
      <div className="fa-palette" data-guide="tray" data-guide-clear="" data-guide-keep="">
        <p className="fa-title">
          <MousePointerClick size={16} strokeWidth={1.75} aria-hidden="true" />
          {noun === 'service' ? 'Services' : 'Stages'}
          <span>
            {placed} of {items.length} placed
          </span>
        </p>
        <div ref={cards} className="fa-cards" role="group" aria-label={`Choose a ${noun} for place ${place + 1}`}>
          {left.map((x) => (
            <button
              key={verdict && !verdict.good && verdict.item === x ? `${x} ${verdict.n}` : x}
              type="button"
              className={`fa-card mo-press${verdict && !verdict.good && verdict.item === x ? ' is-refused mo-no' : ''}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', x)}
              onClick={() => put(x, place)}
            >
              <GripVertical size={16} strokeWidth={1.5} aria-hidden="true" />
              {x}
            </button>
          ))}
        </div>
        <p className="fa-how">Click a card, or drag it onto an empty place.</p>
      </div>

      {chain}

      <section className="fa-contract bn-panel" aria-label={`Place ${place + 1} of ${items.length}`} data-guide-clear="">
        <div className="bn-head">
          <h3>Place {place + 1}</h3>
          <span>{slot.head ?? (recall ? 'From memory' : 'What it must do')}</span>
        </div>
        <div className="fa-contract-body">
          <div aria-live="polite">
            {verdict && (
              <p key={verdict.n} className={`fa-verdict mo-enter ${verdict.good ? 'is-good' : 'is-bad'}`} style={{ '--i': 0 } as CSSProperties}>
                {verdict.good ? <Check size={16} strokeWidth={2.6} aria-hidden="true" /> : <X size={16} strokeWidth={2.6} aria-hidden="true" />}
                <span>{verdict.text}</span>
              </p>
            )}
          </div>
          {recall ? (
            <p className="fa-recall">The jobs are hidden. Think about what has to happen at this point. A hint is in the guide.</p>
          ) : (
            <div key={place} className="fa-ports mo-swap">
              <p className="fa-job">{slot.job}</p>
              <PortView title="Gets" port={slot.gets} />
              <PortView title="Must hand on" port={slot.hands} />
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
