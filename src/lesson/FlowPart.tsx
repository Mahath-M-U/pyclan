import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Heading } from './Heading'
import './lesson.css'

interface FlowPartProps {
  id: string
  title: string
  icon: LucideIcon
  done: boolean
  /** A short count beside the title: "2 of 5 done". */
  note?: string
  /** The heading level that fits the page around it. */
  level: number
  children: ReactNode
}

/** One part of a lesson or module on a line that runs down the page, with a mark that becomes a tick. */
export function FlowPart({ id, title, icon: Icon, done, note, level, children }: FlowPartProps) {
  return (
    <section className={done ? 'flow-part is-done' : 'flow-part'} id={id} aria-labelledby={`${id}-title`}>
      <span className="flow-mark" aria-hidden="true">
        {done ? <Check size={17} strokeWidth={2.6} /> : <Icon size={17} />}
      </span>
      <div className="flow-head">
        <Heading level={level} id={`${id}-title`} tabIndex={-1}>
          {title}
          {done && <span className="visually-hidden"> (done)</span>}
        </Heading>
        {note && <span className="flow-note">{note}</span>}
      </div>
      <div className="flow-body">{children}</div>
    </section>
  )
}
