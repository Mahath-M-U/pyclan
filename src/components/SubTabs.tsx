import type { ReactNode } from 'react'
import { ActiveMark } from '../motion/Motion'
import './subtabs.css'

export interface SubTab<T extends string> {
  id: T
  label: string
  href: string
  icon?: ReactNode
  /** A few characters that say what is inside, such as a number of messages. */
  note?: string
  /** The note asks for attention. */
  alert?: boolean
}

/** The parts of one page as a row of links, each with its own address. The row stays in view while its part scrolls. */
export function SubTabs<T extends string>({ label, tabs, on }: { label: string; tabs: SubTab<T>[]; on: T }) {
  return (
    <nav className="sub-tabs" aria-label={label}>
      {tabs.map((t) => (
        <a key={t.id} className="sub-tab" href={t.href} aria-current={on === t.id ? 'page' : undefined}>
          {t.icon}
          {t.label}
          {t.note && <span className={`sub-tab-note${t.alert ? ' is-alert' : ''}`}>{t.note}</span>}
          <ActiveMark on={on === t.id} group={`sub-tabs-${label}`} className="sub-tab-mark" />
        </a>
      ))}
    </nav>
  )
}
