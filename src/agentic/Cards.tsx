import { Check, ExternalLink, Square, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { readDate } from './sources'
import type { Source } from './sources'

/** What a list says: do this, not this, tick this off, or watch out. It sets the colour and the marks. */
type Tone = 'good' | 'bad' | 'todo' | 'warn'
const MARKS: Partial<Record<Tone, LucideIcon>> = { good: Check, bad: X, todo: Square }

/** A card with a heading and a short list. Nothing when the list is empty. */
export function ListCard({ title, icon: Icon, tone, items }: { title: string; icon: LucideIcon; tone: Tone; items?: { key: string; text: ReactNode }[] }) {
  if (!items?.length) return null
  const Mark = MARKS[tone]
  return (
    <section className="ag-card" data-tone={tone} aria-label={title}>
      <h3>
        <Icon aria-hidden="true" /> {title}
      </h3>
      <ul className="ag-list">
        {items.map((x) => (
          <li key={x.key}>
            {Mark ? <Mark aria-hidden="true" /> : <span className="ag-dot" aria-hidden="true" />}
            <span>{x.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export const plain = (items?: string[]) => items?.map((text) => ({ key: text, text }))

/** Where a topic comes from: each page as a card that opens it. */
export function SourceCards({ sources }: { sources: Source[] }) {
  return (
    <ul className="ag-cards">
      {sources.map((s) => (
        <li key={s.url}>
          <a className="ag-card ag-source" href={s.url} target="_blank" rel="noreferrer">
            <span className="ag-source-name">
              {s.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </span>
            <ExternalLink aria-hidden="true" />
            <span className="ag-source-from">
              {new URL(s.url).hostname.replace(/^www\./, '')} · read {readDate(s.checked)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
