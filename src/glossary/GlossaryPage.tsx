import { ActiveMark, SidebarMark } from '../motion/Motion'
import { useState } from 'react'
import { BookA, Bot, Briefcase, Building2, Cloud, Code2, Database, GitBranch, KeyRound, Landmark, LayoutGrid, SquareCheck, SquareTerminal, Target, Truck, Users, Workflow, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ItemIcon } from '../layout/ItemIcon'
import { PageLead } from '../components/PageLead'
import { PageTitle } from '../components/PageTitle'
import { PageMeta } from '../components/PageMeta'
import { CountChip } from '../layout/ItemLayout'
import GLOSSARY from 'virtual:glossary'
import { AREAS, letterOf } from './areas'
import { BUSINESS_AREAS, BUSINESS_TERMS, DELIVERY_AREAS, DELIVERY_TERMS } from './workplace'

/**
 * Every term the site explains, A to Z, in three tabs: technology, business
 * and finance, and workplace and delivery. A sidebar filters by area and a
 * letter bar jumps through the list. Nothing is stored.
 */

interface Entry {
  term: string
  meaning: string
  area: string
  href?: string
  linkLabel?: string
}

type TabId = 'tech' | 'business' | 'delivery'

const TABS: { id: TabId; label: string; icon: typeof BookA; areas: string[]; entries: Entry[];  }[] = [
  {
    id: 'tech',
    label: 'Technology',
    icon: Code2,
    areas: AREAS,
    entries: GLOSSARY.map((e) => ({ term: e.term, meaning: e.meaning, area: e.area, href: e.from.href, linkLabel: e.from.label })),
  },
  {
    id: 'business',
    label: 'Business and finance',
    icon: Briefcase,
    areas: BUSINESS_AREAS,
    entries: BUSINESS_TERMS.map((e) => ({ ...e, linkLabel: e.href ? 'See it on the site' : undefined })),
  },
  {
    id: 'delivery',
    label: 'Workplace and delivery',
    icon: BookA,
    areas: DELIVERY_AREAS,
    entries: DELIVERY_TERMS.map((e) => ({ ...e, linkLabel: e.href ? 'See it on the site' : undefined })),
  },
]

const AREA_ICONS: Record<string, LucideIcon> = {
  Python: SquareTerminal,
  'AI and agents': Bot,
  Cloud,
  Integration: Workflow,
  ERP: Building2,
  Data: Database,
  'Security and auth': KeyRound,
  Git: GitBranch,
  'Finance and accounting': Landmark,
  'Business and strategy': Target,
  'Sales and supply chain': Truck,
  'Projects and delivery': SquareCheck,
  'Engineering practice': Wrench,
  'Workplace and people': Users,
}

const sortTerms = (a: Entry, b: Entry) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' })
const ALL_COUNT = TABS.reduce((n, t) => n + t.entries.length, 0)

export function GlossaryPage({ query }: { query: string }) {
  const [tabId, setTabId] = useState<TabId>('tech')
  const [area, setArea] = useState<string>('all')
  const tab = TABS.find((t) => t.id === tabId)!
  const q = query.trim().toLowerCase()
  const inTab = [...tab.entries].sort(sortTerms)
  const matches = (e: Entry) => !q || `${e.term} ${e.meaning}`.toLowerCase().includes(q)
  const shown = inTab.filter((e) => (area === 'all' || e.area === area) && matches(e))
  const letters = [...new Set(shown.map((e) => letterOf(e.term)))]

  const pickTab = (id: TabId) => {
    setTabId(id)
    setArea('all')
  }

  // Scroll to a letter without touching the address, which holds the route.
  const jump = (l: string) => {
    const el = document.getElementById(`gl-${l === '#' ? 'other' : l}`)
    if (!el) return
    const header = document.querySelector('.masthead')?.getBoundingClientRect().height ?? 0
    const bar = document.querySelector('.gl-letters')?.getBoundingClientRect().height ?? 0
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - header - bar - 8 })
  }

  return (
    <article className="glossary" aria-labelledby="gl-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Look it up</p>
          <PageTitle id="gl-title" count={<CountChip count={ALL_COUNT} noun="terms" />}>
            Glossary of technology and business terms
          </PageTitle>
        </div>
        <PageLead>
          This glossary defines the words used in Python, cloud, data, AI, ERP and security work, and the business and delivery terms you meet at work. Each definition is short and in plain words, for people who are new to the subject. Technology terms link to the page that explains them in full.
        </PageLead>
        <PageMeta>
          Terms in plain words, in three tabs. Technology terms link to the page that explains them. Use the search box above to find a term in the open tab, or pick an area on the left.
        </PageMeta>
      </header>

      <nav className="gcp-tabs" aria-label="Glossary sections">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.id} type="button" className="gcp-tab cmp-tab gl-tab" aria-pressed={tabId === t.id} onClick={() => pickTab(t.id)}>
              <Icon size={16} aria-hidden="true" /> {t.label} <span className="sim-count">{t.entries.length}</span>
              <ActiveMark on={tabId === t.id} group="glossary-tabs" className="tab-mark" />
            </button>
          )
        })}
      </nav>

      <div className="gl-layout">
        <aside className="gl-side" aria-label="Filter by area">
          <p className="gl-side-title">Areas</p>
          <ul>
            {['all', ...tab.areas].map((a) => {
              const n = a === 'all' ? inTab.filter(matches).length : inTab.filter((e) => e.area === a && matches(e)).length
              return (
                <li key={a}>
                  <button type="button" className="gl-side-item" aria-pressed={area === a} onClick={() => setArea(a)}>
                    <span className="il-item-icon">
                      <ItemIcon icon={AREA_ICONS[a] ?? LayoutGrid} />
                    </span>
                    <span>{a === 'all' ? 'All areas' : a}</span>
                    <span className="sim-count">{n}</span>
                    <SidebarMark on={area === a} group="glossary-areas" />
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        <div className="gl-main">
          {shown.length === 0 ? (
            <p className="empty-state">No terms match{query ? ` “${query}”` : ''} here. Try another tab or area.</p>
          ) : (
            <>
              <nav className="gl-letters" aria-label="Jump to a letter">
                {letters.map((l) => (
                  <button key={l} type="button" onClick={() => jump(l)} aria-label={l === '#' ? 'Symbols' : `Letter ${l}`}>
                    {l}
                  </button>
                ))}
              </nav>
              {letters.map((l) => (
                <section key={l} id={`gl-${l === '#' ? 'other' : l}`} className="gl-letter" aria-label={l === '#' ? 'Symbols' : `Letter ${l}`}>
                  <h2 className="gl-heading">{l}</h2>
                  <dl className="gl-cards">
                    {shown
                      .filter((e) => letterOf(e.term) === l)
                      .map((e) => (
                        <div key={e.term} className="gl-card">
                          <dt>{e.term}</dt>
                          <dd>
                            <p>{e.meaning}</p>
                            <p className="gl-card-foot">
                              <span className="gl-area">{e.area}</span>
                              {e.href && (
                                <a href={e.href} title={e.linkLabel}>
                                  Read in context
                                </a>
                              )}
                            </p>
                          </dd>
                        </div>
                      ))}
                  </dl>
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </article>
  )
}
