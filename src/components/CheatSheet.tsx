import { cheatSections } from '../data/cheatsheet'
import type { CheatSection } from '../data/cheatsheet'
import { MetaBar } from './MetaBar'
import { PageMeta } from './PageMeta'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { cheatSheetMarkdown } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { SITE_INTRO } from '../config/site'
import { cheatHeading } from '../seo/pageSeo'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { groupBy, pickSelected } from '../layout/items'
import { BookMarked, Briefcase, Lightbulb, TriangleAlert } from 'lucide-react'

interface CheatSheetProps {
  query: string
  onClearQuery: () => void
}

function matches(section: CheatSection, needle: string) {
  if (!needle) return true
  const haystack = [
    section.title,
    section.intro,
    section.tip ?? '',
    section.inPractice ?? '',
    ...(section.mistakes ?? []),
    ...(section.terms ?? []).flat(),
    ...section.blocks.flatMap((block) => [block.label ?? '', ...block.code]),
    ...(section.table ?? []).flat(),
  ]
    .join('\n')
    .toLowerCase()
  return haystack.includes(needle)
}

export function CheatSheet({ query, onClearQuery }: CheatSheetProps) {
  const needle = query.trim().toLowerCase()
  const visible = cheatSections.filter((section) => matches(section, needle))
  const [wanted, select] = useSubRoute('cheatsheet')
  const groups = groupBy(visible, (s) => s.group, (s) => ({ id: s.id, label: s.title }))
  const selectedId = pickSelected(groups, wanted)
  const section = visible.find((s) => s.id === selectedId)

  return (
    <article className="cheatsheet" aria-labelledby="cheatsheet-title">
      <PageActions markdownName="python-cheat-sheet.md" toMarkdown={cheatSheetMarkdown} />
      <header className="page-head">
        <div>
          <p className="eyebrow">Reference</p>
          <h1 id="cheatsheet-title">
            {/* A topic's own address gets its own heading, such as "Python strings cheat sheet". */}
            {section && section.id === wanted ? (
              cheatHeading(section.id)
            ) : (
              <>
                Python cheat sheet <CountChip count={cheatSections.length} noun="topics" />
              </>
            )}
          </h1>
          {/* This is the home page, so it also says what PyClan is. */}
          <p className="page-lede">{SITE_INTRO}</p>
        </div>
        <div className="page-side">
          <PageMeta topic="This cheat sheet" report={false} />
        </div>
      </header>
{needle && (
        <p className="result-count" aria-live="polite">
          {visible.length} of {cheatSections.length} topics match “{query.trim()}”
        </p>
      )}

      {section ? (
        <ItemLayout listLabel="Topics" groups={groups} selected={selectedId} onSelect={select} hrefFor={(id) => `/cheatsheet/${id}`}>
          <section
            key={section.id}
            id={`cs-${section.id}`}
            className="cheat-card"
            aria-labelledby={`cs-${section.id}-title`}
          >
            <p className="cheat-group">{section.group}</p>
            <h2 id={`cs-${section.id}-title`}>{section.title}</h2>
            <MetaBar title={`${section.title} (Python cheat sheet)`} path={`/cheatsheet/${section.id}`} meta={section} />
            <p className="cheat-intro">{section.intro}</p>

            {section.blocks.map((block, blockIndex) => (
              <CodeBlock key={blockIndex} code={block.code} label={block.label} shell={block.shell} plain={block.lang !== undefined} />
            ))}

            {section.table && (
              <table className="cheat-table">
                <tbody>
                  {section.table.map(([syntax, meaning]) => (
                    <tr key={syntax}>
                      <th scope="row">
                        <code>{syntax}</code>
                      </th>
                      <td>{meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {section.tip && (
              <p className="cheat-tip">
                <Lightbulb aria-hidden="true" />
                <span>
                  <strong>Tip</strong> {section.tip}
                </span>
              </p>
            )}

            {(section.terms || section.mistakes || section.inPractice) && (
              <div className="cheat-extra">
                {section.terms && (
                  <section className="cheat-panel" aria-label="Terms explained">
                    <h3>
                      <BookMarked aria-hidden="true" /> Terms explained
                    </h3>
                    <dl className="cheat-terms">
                      {section.terms.map(([term, meaning]) => (
                        <div key={term}>
                          <dt>{term}</dt>
                          <dd>{meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
                {section.mistakes && (
                  <section className="cheat-panel" aria-label="Common mistakes">
                    <h3>
                      <TriangleAlert aria-hidden="true" /> Common mistakes
                    </h3>
                    <ul>
                      {section.mistakes.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {section.inPractice && (
                  <section className="cheat-panel" aria-label="In real projects">
                    <h3>
                      <Briefcase aria-hidden="true" /> In real projects
                    </h3>
                    <p>{section.inPractice}</p>
                  </section>
                )}
              </div>
            )}

            {section.docs && (
              <p className="cheat-docs">
                Read next:{' '}
                <a href={section.docs.url} target="_blank" rel="noreferrer">
                  {section.docs.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </p>
            )}
          </section>
        </ItemLayout>
      ) : (
        <div className="empty-state">
          <h2>Nothing on the cheat sheet matches “{query.trim()}”</h2>
          <p>Try a shorter word, such as “list”, “loop” or “file”.</p>
          <button type="button" className="button button-outline" onClick={onClearQuery}>
            Clear search
          </button>
        </div>
      )}
    </article>
  )
}
