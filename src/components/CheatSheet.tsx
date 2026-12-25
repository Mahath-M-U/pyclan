import { cheatSections } from '../data/cheatsheet'
import type { CheatSection } from '../data/cheatsheet'
import { MetaBar } from './MetaBar'
import { PageLead } from './PageLead'
import { PageMeta } from './PageMeta'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { cheatSheetMarkdown } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { cheatHeading, cheatSeo } from '../seo/pythonSeo'
import { cheatLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { CHEAT_ICONS } from './topicIcons'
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
  const groups = groupBy(visible, (s) => s.group, (s) => ({
    id: s.id,
    label: s.title,
    icon: s.id === 'getting-started'
      ? <img className="item-topic-logo" src="/brand/platforms/python.svg" width={16} height={16} alt="" />
      : <ItemIcon icon={CHEAT_ICONS[s.id] ?? BookMarked} />,
  }))
  const selectedId = pickSelected(groups, wanted)
  const section = visible.find((s) => s.id === selectedId)
  const open = section?.id === wanted ? section : undefined
  useItemSeo(open && cheatSeo(open))

  return (
    <article className="cheatsheet" aria-labelledby="cheatsheet-title">
      <PageActions markdownName="python-cheat-sheet.md" toMarkdown={cheatSheetMarkdown} />
      <header className="page-head">
        <div>
          <p className="eyebrow">Reference</p>
          <h1 id="cheatsheet-title">
            <img className="page-title-logo" src="/brand/platforms/python.svg" width={28} height={28} alt="" />
            {/* A topic's own address gets its own heading, such as "Python strings cheat sheet". */}
            {open ? (
              cheatHeading(open)
            ) : (
              <>
                Python cheat sheet <CountChip count={cheatSections.length} noun="topics" />
              </>
            )}
          </h1>
        </div>
        <PageLead>
          {open
            ? cheatLead(open)
            : 'Python is a programming language known for code that reads almost like English. This cheat sheet covers its syntax and standard library in short topics, from variables and loops to async code and testing. Every topic has examples to copy, with comments that show what they print, and explains the terms it uses.'}
        </PageLead>
        <div className="page-side">
          <PageMeta report={false} />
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
            {!(open && cheatLead(open).includes(open.intro)) && <p className="cheat-intro">{section.intro}</p>}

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
