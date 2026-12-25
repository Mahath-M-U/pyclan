import { useEffect } from 'react'
import { CalendarCheck, Scale } from 'lucide-react'
import { navigate } from '../lib/router'
import { ISSUES_URL } from '../config/site'
import { LAST_UPDATED, legalPages } from '../data/legal'
import type { LegalPageId } from '../data/legal'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { LEGAL_ICONS } from './topicIcons'
import { ReportLink } from './ReportLink'

const ORDER: LegalPageId[] = ['privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']

export function LegalPage({ id }: { id: LegalPageId }) {
  const page = legalPages[id]
  // A link such as "/terms#how-content-is-checked" from another page. A new page starts at its top first (lib/router.ts).
  useEffect(() => {
    const section = window.location.hash.slice(1)
    if (section) requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView())
  }, [id])

  return (
    <article className="legal" aria-labelledby="legal-item-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">About PyClan</p>
          <p className="page-title">
            Legal and accessibility <CountChip count={ORDER.length} noun="pages" />
          </p>
        </div>
      </header>

      <ItemLayout
        listLabel="Legal pages"
        groups={[{ id: 'legal', label: 'Legal', items: ORDER.map((pid) => ({ id: pid, label: legalPages[pid].title, icon: <ItemIcon icon={LEGAL_ICONS[pid] ?? Scale} /> })) }]}
        selected={id}
        onSelect={(pid) => navigate(`/${pid}`)}
        hrefFor={(pid) => `/${pid}`}
      >
        <section key={id} className="cheat-card" aria-labelledby="legal-item-title">
          <p className="cheat-group">Legal</p>
          <h1 id="legal-item-title">{page.title}</h1>
          <ul className="meta-bar" aria-label="About this page">
            <li>
              <CalendarCheck aria-hidden="true" />
              Updated {LAST_UPDATED}
            </li>
            <li>
              <ReportLink title={page.title} path={`/${id}`} />
            </li>
          </ul>
          <p className="cheat-intro">{page.summary}</p>

          <div className="legal-sections">
            {page.sections.map((section) => (
              <section key={section.heading} id={section.id} className="cheat-panel legal-section">
                <h2>{section.heading}</h2>
                <div className="legal-text">
                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.list && (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <footer className="legal-foot">
            <p>
              Questions about this page? <a href={ISSUES_URL}>Open an issue on GitHub</a>.
            </p>
            <p>This page describes how the site works. It is a plain-language notice, not legal advice.</p>
          </footer>
        </section>
      </ItemLayout>
    </article>
  )
}
