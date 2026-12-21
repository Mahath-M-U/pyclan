import type { CSSProperties } from 'react'
import { idioms } from '../data/idioms'
import type { Idiom } from '../data/idioms'
import { AiNotice } from './AiNotice'
import { CodeBlock } from './CodeBlock'

interface IdiomsPageProps {
  query: string
  onClearQuery: () => void
}

function matches(idiom: Idiom, needle: string) {
  if (!needle) return true
  return [idiom.title, idiom.why, idiom.group, ...idiom.before, ...idiom.after]
    .join('\n')
    .toLowerCase()
    .includes(needle)
}

export function IdiomsPage({ query, onClearQuery }: IdiomsPageProps) {
  const needle = query.trim().toLowerCase()
  const visible = idioms.filter((idiom) => matches(idiom, needle))

  return (
    <article className="cheatsheet" aria-labelledby="idioms-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Reference</p>
          <h1 id="idioms-title">Idiomatic Python</h1>
          <p className="page-lede">
            The cheat sheet shows what Python can do. This page shows how experienced Python
            developers write it: {idioms.length} everyday patterns, each with the common version, the
            Pythonic version and the official page that backs it.
          </p>
        </div>
        <button type="button" className="button button-outline" onClick={() => window.print()}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5.5 7.5V3h9v4.5M5.5 14.5h-2v-7h13v7h-2M5.5 11.5h9V17h-9z" />
          </svg>
          Print or save as PDF
        </button>
      </header>

      <AiNotice topic="This guide" />

      {needle && (
        <p className="result-count" aria-live="polite">
          {visible.length} of {idioms.length} idioms match “{query.trim()}”
        </p>
      )}

      {visible.length > 0 ? (
        <div className="cheat-columns">
          {visible.map((idiom, index) => (
            <section
              key={idiom.id}
              id={`id-${idiom.id}`}
              className="cheat-card idiom-card"
              aria-labelledby={`id-${idiom.id}-title`}
              style={{ '--i': Math.min(index, 10) } as CSSProperties}
            >
              <p className="cheat-group">{idiom.group}</p>
              <h2 id={`id-${idiom.id}-title`}>{idiom.title}</h2>
              <p className="cheat-intro">{idiom.why}</p>
              <div className="idiom-pair">
                <div className="idiom-before">
                  <CodeBlock code={idiom.before} label="Instead of" />
                </div>
                <div className="idiom-after">
                  <CodeBlock code={idiom.after} label="Pythonic" />
                </div>
              </div>
              <p className="idiom-source">
                Source:{' '}
                <a href={idiom.source.url} target="_blank" rel="noreferrer">
                  {idiom.source.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </p>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No idiom matches “{query.trim()}”</h2>
          <p>Try a shorter word, such as “loop”, “dict” or “file”.</p>
          <button type="button" className="button button-outline" onClick={onClearQuery}>
            Clear search
          </button>
        </div>
      )}
    </article>
  )
}
