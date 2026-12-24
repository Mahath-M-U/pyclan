import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/** What the line into a card says: walked already, the way to the next thing, or still ahead. */
export type Link = 'done' | 'next' | 'ahead'

interface Wire {
  line: string
  head: string
}

/** Where a line meets a card: x for lines from above and below, y for lines from the side. The middle when left out. */
interface Anchor {
  x?: number
  y?: number
}

/** A line between two cards: straight across the gap in a row, or down, back and down again to start the next row. */
function route(a: HTMLElement, b: HTMLElement, at: Anchor): Wire {
  if (Math.abs(a.offsetTop - b.offsetTop) < 2) {
    const y = a.offsetTop + (at.y ?? a.offsetHeight / 2)
    const to = b.offsetLeft
    return { line: `M${a.offsetLeft + a.offsetWidth} ${y}H${to - 1}`, head: `M${to - 6} ${y - 4}L${to - 1} ${y}L${to - 6} ${y + 4}` }
  }
  const from = a.offsetLeft + (at.x ?? a.offsetWidth / 2)
  const to = b.offsetLeft + (at.x ?? b.offsetWidth / 2)
  const top = a.offsetTop + a.offsetHeight
  const end = b.offsetTop
  const head = `M${to - 4} ${end - 6}L${to} ${end - 1}L${to + 4} ${end - 6}`
  if (Math.abs(from - to) < 2) return { line: `M${from} ${top}V${end - 1}`, head }
  const mid = (top + end) / 2
  const r = Math.min(8, (end - top) / 2, Math.abs(from - to) / 2)
  const way = to > from ? r : -r
  return { line: `M${from} ${top}V${mid - r}Q${from} ${mid} ${from + way} ${mid}H${to - way}Q${to} ${mid} ${to} ${mid + r}V${end - 1}`, head }
}

/**
 * Cards in the order to take them, joined by a line with arrows. The number of
 * columns follows the width, so the lines are measured, not styled. They are
 * only decoration: the list itself gives the order. A prerendered page has the
 * cards without them.
 */
export function PathMap({ className, links, at, children }: { className: string; links: Link[]; at?: Anchor; children: ReactNode }) {
  const list = useRef<HTMLOListElement>(null)
  const [wires, setWires] = useState('[]')
  const x = at?.x
  const y = at?.y

  useLayoutEffect(() => {
    const ol = list.current
    if (!ol) return
    const draw = () => {
      const items = [...ol.children] as HTMLElement[]
      // Kept as text, so measuring the same places again changes nothing.
      setWires(JSON.stringify(items.slice(1).map((item, i) => route(items[i], item, { x, y }))))
    }
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(ol)
    for (const item of ol.children) watch.observe(item)
    return () => watch.disconnect()
  }, [children, x, y])

  return (
    <div className="lp-map">
      <svg className="lp-wires" aria-hidden="true">
        {(JSON.parse(wires) as Wire[]).map((wire, i) => (
          <g key={i} className={`is-${links[i] ?? 'ahead'}`}>
            <path d={wire.line} className={`diagram-connector${links[i] === 'next' ? ' is-flowing' : ''}`} />
            <path d={wire.head} />
          </g>
        ))}
      </svg>
      <ol ref={list} className={className}>
        {children}
      </ol>
    </div>
  )
}
