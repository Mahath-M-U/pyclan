import { useState } from 'react'
import { AiNotice } from '../components/AiNotice'
import { CountChip } from '../layout/ItemLayout'
import { AREAS, GLOSSARY, letterOf } from './data'
import type { GlossaryArea } from './data'

/**
 * Every term the site explains, A to Z, with a filter by area and a link to
 * the page that explains it in context. Nothing is stored.
 */
export function GlossaryPage({ query }: { query: string }) {
  const [area, setArea] = useState<GlossaryArea | 'all'>('all')
  const q = query.trim().toLowerCase()
  const shown = GLOSSARY.filter((e) => (area === 'all' || e.area === area) && (!q || `${e.term} ${e.meaning}`.toLowerCase().includes(q)))
  const letters = [...new Set(shown.map((e) => letterOf(e.term)))]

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
          <p className="eyebrow">Glossary</p>
          <h1 id="gl-title">
            Terms explained <CountChip count={GLOSSARY.length} noun="terms" />
          </h1>
        </div>
      </header>
      <AiNotice topic="This page" />
      <p className="gcp-disclaimer">Every term the site explains, in plain words, with a link to the page that uses it. Use the search box above to find a term, or pick an area.</p>

      <div className="gl-areas" role="group" aria-label="Filter by area">
        {(['all', ...AREAS] as const).map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={area === a} onClick={() => setArea(a)}>
            {a === 'all' ? 'All areas' : a} <span className="sim-count">{a === 'all' ? GLOSSARY.length : GLOSSARY.filter((e) => e.area === a).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="empty-state">No terms match{query ? ` “${query}”` : ''}.</p>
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
              <dl className="gl-list">
                {shown
                  .filter((e) => letterOf(e.term) === l)
                  .map((e) => (
                    <div key={e.term} className="gl-entry">
                      <dt>
                        {e.term} <span className="gl-area">{e.area}</span>
                      </dt>
                      <dd>
                        {e.meaning} <a href={e.from.href}>{e.from.label}</a>
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}
        </>
      )}
    </article>
  )
}
