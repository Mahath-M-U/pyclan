import type { CSSProperties } from 'react'
import { cheatSections } from '../data/cheatsheet'
import type { CheatSection } from '../data/cheatsheet'
import { AiNotice } from './AiNotice'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { cheatSheetMarkdown } from '../lib/markdown'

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

  return (
    <article className="cheatsheet" aria-labelledby="cheatsheet-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Reference</p>
          <h1 id="cheatsheet-title">Python cheat sheet</h1>
          <p className="page-lede">
            The everyday Python a beginner reaches for, on one page: {cheatSections.length} topics with
            short examples you can copy and run.
          </p>
        </div>
        <PageActions markdownName="python-cheat-sheet.md" toMarkdown={cheatSheetMarkdown} />
      </header>

      <AiNotice topic="This cheat sheet" />

      {needle && (
        <p className="result-count" aria-live="polite">
          {visible.length} of {cheatSections.length} topics match “{query.trim()}”
        </p>
      )}

      {visible.length > 0 ? (
        <div className="cheat-columns">
          {visible.map((section, index) => (
            <section
              key={section.id}
              id={`cs-${section.id}`}
              className="cheat-card"
              aria-labelledby={`cs-${section.id}-title`}
              style={{ '--i': Math.min(index, 10) } as CSSProperties}
            >
              <p className="cheat-group">{section.group}</p>
              <h2 id={`cs-${section.id}-title`}>{section.title}</h2>
              <p className="cheat-intro">{section.intro}</p>

              {section.blocks.map((block, blockIndex) => (
                <CodeBlock key={blockIndex} code={block.code} label={block.label} shell={block.shell} />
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
                  <strong>Tip</strong> {section.tip}
                </p>
              )}
            </section>
          ))}
        </div>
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
