import type { CSSProperties } from 'react'
import { idioms } from '../data/idioms'
import type { Idiom } from '../data/idioms'
import { AiNotice } from './AiNotice'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { idiomsMarkdown } from '../lib/markdown'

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
        <PageActions markdownName="idiomatic-python.md" toMarkdown={idiomsMarkdown} />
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
