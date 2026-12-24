import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { SubTabs } from '../components/SubTabs'
import { usePanelFade } from '../motion/Motion'

export interface TopicPart {
  id: string
  /** The tab's name. */
  label: string
  /** The heading for screen readers and print, when it says more than the tab. */
  title?: string
  icon: LucideIcon
  body: ReactNode
}

interface PartTabsProps {
  /** What the tabs belong to, for screen readers: "Parts of this topic". */
  label: string
  /** The item's own address. The first part lives there; the others add their id. */
  base: string
  /** The part in the address. An unknown one opens the first. */
  view: string
  parts: (TopicPart | false | undefined)[]
}

/**
 * The parts of a topic or use case, one tab each. Closed parts stay in the
 * page, so search engines read them, print shows them all and anything typed
 * in a demo is kept.
 */
export function PartTabs({ label, base, view, parts }: PartTabsProps) {
  const shown = parts.filter((p): p is TopicPart => !!p)
  const on = (shown.find((p) => p.id === view) ?? shown[0]).id
  const panel = usePanelFade<HTMLElement>(on)

  // Another part starts at its top, wherever the last one was scrolled to.
  const top = useRef<HTMLDivElement>(null)
  const [first] = useState(on)
  const moved = useRef(false)
  useLayoutEffect(() => {
    if (on !== first) moved.current = true
    const el = top.current
    if (!moved.current || !el) return
    const clear = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    if (el.getBoundingClientRect().top < clear) el.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [on, first])

  return (
    <div className="ag-parts" ref={top}>
      <SubTabs
        label={label}
        on={on}
        tabs={shown.map(({ id, label: name, icon: Icon }, i) => ({ id, label: name, icon: <Icon size={16} aria-hidden="true" />, href: i === 0 ? base : `${base}/${id}` }))}
      />
      {shown.map((p) => (
        <section
          key={p.id}
          className="ag-panel"
          ref={p.id === on ? panel : undefined}
          aria-label={p.title ?? p.label}
          hidden={p.id !== on}
        >
          <h3 className="gcp-h2 ag-panel-title">{p.title ?? p.label}</h3>
          {p.body}
        </section>
      ))}
    </div>
  )
}
