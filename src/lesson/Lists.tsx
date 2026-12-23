import { ArrowRight, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import './lesson.css'

/** Words and what they mean. */
export function TermList({ terms }: { terms: (readonly [term: string, meaning: string])[] }) {
  return (
    <dl className="flow-terms">
      {terms.map(([term, meaning]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

interface FlowLink {
  label: string
  href: string
  what: string
  icon?: ReactNode
  opened?: boolean
}

/** Pages to go on with, one in each row. */
export function LinkList({ links, onOpen }: { links: FlowLink[]; onOpen?: (href: string) => void }) {
  return (
    <ul className="flow-links">
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} onClick={() => onOpen?.(l.href)} onAuxClick={(e) => e.button === 1 && onOpen?.(l.href)}>
            <span className="flow-link-name">
              {l.icon}
              {l.label}
            </span>
            <span className="flow-link-what">{l.what}</span>
            {l.opened ? <Check className="flow-link-done" size={16} aria-label="Opened" /> : <ArrowRight size={16} aria-hidden="true" />}
          </a>
        </li>
      ))}
    </ul>
  )
}
