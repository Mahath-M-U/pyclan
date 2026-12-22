import { navigate } from '../lib/router'
import { ISSUES_URL, LAST_UPDATED, legalPages } from '../data/legal'
import type { LegalPageId } from '../data/legal'
import { ItemLayout } from '../layout/ItemLayout'

const ORDER: LegalPageId[] = ['privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']

export function LegalPage({ id }: { id: LegalPageId }) {
  const page = legalPages[id]

  return (
    <article className="legal" aria-labelledby="legal-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Legal</p>
          <h1 id="legal-title">
            {page.title} <span className="count-chip">Updated {LAST_UPDATED}</span>
          </h1>
        </div>
      </header>

      <ItemLayout
        listLabel="Legal pages"
        groups={[{ id: 'legal', label: 'Legal', items: ORDER.map((pid) => ({ id: pid, label: legalPages[pid].title })) }]}
        selected={id}
        onSelect={(pid) => navigate(`/${pid}`)}
      >
      <div className="legal-body">
        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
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
          </section>
        ))}

        <p className="legal-contact">
          Questions about this page? <a href={ISSUES_URL}>Open an issue on GitHub</a>.
        </p>
        <p className="legal-note">
          This page describes how the site works. It is a plain-language notice, not legal advice.
        </p>
      </div>
      </ItemLayout>
    </article>
  )
}
