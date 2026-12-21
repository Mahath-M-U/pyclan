import { ISSUES_URL, LAST_UPDATED, legalPages } from '../data/legal'
import type { LegalPageId } from '../data/legal'

const ORDER: LegalPageId[] = ['privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']

export function LegalPage({ id }: { id: LegalPageId }) {
  const page = legalPages[id]

  return (
    <article className="legal" aria-labelledby="legal-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Legal</p>
          <h1 id="legal-title">{page.title}</h1>
          <p className="page-lede">{page.summary}</p>
          <p className="legal-date">Last updated {LAST_UPDATED}</p>
        </div>
      </header>

      <nav className="legal-tabs" aria-label="Legal pages">
        {ORDER.map((pageId) => (
          <a key={pageId} href={`#/${pageId}`} aria-current={pageId === id ? 'page' : undefined}>
            {legalPages[pageId].title}
          </a>
        ))}
      </nav>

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
    </article>
  )
}
