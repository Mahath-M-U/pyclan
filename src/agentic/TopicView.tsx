import { BookMarked, Building2, CircleCheck, CircleX, TriangleAlert, TrendingUp } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { CodeBlock } from '../components/CodeBlock'
import { TopicDemo } from './demos'
import { PARTS } from './flowSpec'
import { Flow } from './FlowView'
import { PRACTICE } from './practice'
import { SourceLink } from './SourceLink'
import type { PlatformChoice } from './platforms'
import type { Topic } from './topics'

export function Panel({ title, icon: Icon, items }: { title: string; icon: LucideIcon; items?: string[] }) {
  if (!items?.length) return null
  return (
    <section className="cheat-panel" aria-label={title}>
      <h3>
        <Icon aria-hidden="true" /> {title}
      </h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </section>
  )
}

/** One colour for each column, so a column can be followed down the table. */
const COLUMN_COLORS = ['var(--cat-data)', 'var(--cat-functions)', 'var(--cat-oop)', 'var(--cat-projects)']

/** Similar things side by side. On phones each row becomes a block with the names repeated. */
function CompareTable({ caption, columns, rows }: NonNullable<Topic['compare']>) {
  const looks = columns.map(([kind, name, topic], i) => {
    const Icon = PARTS[kind][0]
    return { name, topic, style: { '--cat': COLUMN_COLORS[i] } as CSSProperties, icon: (size: number) => <Icon size={size} strokeWidth={1.8} aria-hidden="true" /> }
  })
  return (
    <div className="ag-compare">
      <table className="cmp-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Aspect</span>
            </th>
            {looks.map((c) => (
              <th key={c.name} scope="col">
                <span className="ag-compare-name" style={c.style}>
                  <span className="kind-icon">{c.icon(18)}</span>
                  {c.topic ? <a href={`/agentic/learn/${c.topic}`}>{c.name}</a> : c.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([aspect, ...cells]) => (
            <tr key={aspect}>
              <th scope="row">{aspect}</th>
              {cells.map((text, i) => (
                <td key={looks[i].name}>
                  <span className="cmp-cell-label" style={looks[i].style} aria-hidden="true">
                    {looks[i].icon(14)}
                    {looks[i].name}
                  </span>
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** One topic: what it is, a moving diagram, something to try, an example at work, and how to improve and run it. */
export function TopicView({ t, platform }: { t: Topic; platform: PlatformChoice }) {
  const p = PRACTICE[t.id]
  return (
    <article key={t.id} className="gcp-detail comp-detail bp-detail ag-topic">
      <div className="item-head">
        <div>
          <p className="sim-inspect-cat">{t.group}</p>
          <h2 className="skill-title">{t.title}</h2>
        </div>
      </div>
      <p className="ag-summary">{t.summary}</p>

      {t.compare && (
        <>
          <h3 className="gcp-h2">Side by side</h3>
          <CompareTable {...t.compare} />
        </>
      )}

      <Flow spec={p.flow} title={t.title} platform={platform} topic={t.id} />

      <TopicDemo id={t.id} />

      <h3 className="gcp-h2">In plain words</h3>
      {t.body.map((text) => (
        <p key={text.slice(0, 40)} className="ag-body">
          {text}
        </p>
      ))}

      <section className="ag-case" aria-label="Example at work">
        <p className="sim-inspect-cat">Example at work</p>
        <h3>{p.useCase.title}</h3>
        <p>{p.useCase.text}</p>
      </section>

      <h3 className="gcp-h2">
        <TrendingUp aria-hidden="true" /> How to optimise it
      </h3>
      <dl className="bp-decisions">
        {p.optimise.map(([lever, effect]) => (
          <div key={lever}>
            <dt>{lever}</dt>
            <dd>{effect}</dd>
          </div>
        ))}
      </dl>

      <div className="cheat-extra">
        <Panel title="Before it goes live in a company" icon={Building2} items={p.enterprise} />
        <Panel title="Common mistakes" icon={TriangleAlert} items={t.pitfalls} />
        <Panel title="Use it when" icon={CircleCheck} items={t.useWhen} />
        <Panel title="Avoid it when" icon={CircleX} items={t.avoidWhen} />
        {t.terms && (
          <section className="cheat-panel" aria-label="Terms explained">
            <h3>
              <BookMarked aria-hidden="true" /> Terms explained
            </h3>
            <dl className="cheat-terms">
              {t.terms.map(([term, meaning]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      {t.code && (
        <>
          <h3 className="gcp-h2">In Python</h3>
          <CodeBlock code={t.code.lines} label={t.code.label} />
          {t.code.note && <p className="ag-note">{t.code.note}</p>}
        </>
      )}
      <h3 className="gcp-h2">Sources</h3>
      <ul className="ag-sources">
        {t.sources.map((s) => (
          <SourceLink key={s.url} s={s} />
        ))}
      </ul>
    </article>
  )
}
