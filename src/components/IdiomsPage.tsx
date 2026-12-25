import { idioms } from '../data/idioms'
import type { Idiom } from '../data/idioms'
import { MetaBar } from './MetaBar'
import { PageLead } from './PageLead'
import { PageMeta } from './PageMeta'
import { CodeBlock } from './CodeBlock'
import { PageActions } from './PageActions'
import { idiomsMarkdown } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { idiomSeo } from '../seo/pythonSeo'
import { idiomLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { IDIOM_ICONS } from './topicIcons'
import { Lightbulb } from 'lucide-react'
import { groupBy, pickSelected } from '../layout/items'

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
  const [wanted, select] = useSubRoute('idioms')
  const groups = groupBy(visible, (i) => i.group, (i) => ({ id: i.id, label: i.title, icon: <ItemIcon icon={IDIOM_ICONS[i.id] ?? Lightbulb} /> }))
  const selectedId = pickSelected(groups, wanted)
  const idiom = visible.find((i) => i.id === selectedId)
  const open = idiom?.id === wanted ? idiom : undefined
  useItemSeo(open && idiomSeo(open))

  return (
    <article className="cheatsheet" aria-labelledby="idioms-title">
      <PageActions markdownName="idiomatic-python.md" toMarkdown={idiomsMarkdown} />
      <header className="page-head">
        <div>
          <p className="eyebrow">Reference</p>
          <h1 id="idioms-title">
            <img className="page-title-logo" src="/brand/platforms/python.svg" width={28} height={28} alt="" />
            {open ? (
              open.title
            ) : (
              <>
                Idiomatic Python <CountChip count={idioms.length} noun="patterns" />
              </>
            )}
          </h1>
        </div>
        <PageLead>
          {open
            ? idiomLead(open)
            : 'Idiomatic Python, often called Pythonic code, uses the language the way experienced Python developers do, so it is shorter and easier to read. Each pattern here puts the common but clumsy version beside the Pythonic one, explains why the second is better, and links to the source it is based on.'}
        </PageLead>
        <div className="page-side">
          <PageMeta report={false} />
        </div>
      </header>
{needle && (
        <p className="result-count" aria-live="polite">
          {visible.length} of {idioms.length} idioms match “{query.trim()}”
        </p>
      )}

      {idiom ? (
        <ItemLayout listLabel="Patterns" groups={groups} selected={selectedId} onSelect={select} hrefFor={(id) => `/idioms/${id}`}>
          <section
            key={idiom.id}
            id={`id-${idiom.id}`}
            className="cheat-card idiom-card"
            aria-labelledby={`id-${idiom.id}-title`}
          >
            <p className="cheat-group">{idiom.group}</p>
            <h2 id={`id-${idiom.id}-title`}>{idiom.title}</h2>
            <MetaBar title={`${idiom.title} (Idiomatic Python)`} path={`/idioms/${idiom.id}`} meta={idiom} />
            {!open && <p className="cheat-intro">{idiom.why}</p>}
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
        </ItemLayout>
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
