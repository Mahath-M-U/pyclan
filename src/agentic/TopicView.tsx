import { BookMarked, BookOpen, Building2, CircleCheck, CircleX, Code2, Columns3, FlaskConical, LibraryBig, Lightbulb, TriangleAlert, TrendingUp, Waypoints } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CodeBlock } from '../components/CodeBlock'
import { LessonLink } from '../components/LessonLink'
import { ListCard, SourceCards, plain } from './Cards'
import { TopicDemo } from './demos'
import { hasDemo } from './demoTopics'
import { PARTS } from './flowSpec'
import { Flow } from './FlowView'
import { PartTabs } from './PartTabs'
import { PRACTICE } from './practice'
import { flowTitle } from './platforms'
import type { PlatformChoice } from './platforms'
import type { Topic } from './topics'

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

/** One topic: what it is, then a tab for each part, opening on the moving diagram. */
export function TopicView({ t, platform, view }: { t: Topic; platform: PlatformChoice; view: string }) {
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
      <LessonLink href={t.lesson ?? `/learn/agentic/${t.id}`} />

      <PartTabs
        label="Parts of this topic"
        base={`/agentic/learn/${t.id}`}
        view={view}
        parts={[
          { id: 'flow', label: 'How it flows', title: flowTitle(platform), icon: Waypoints, body: <Flow spec={p.flow} title={t.title} platform={platform} topic={t.id} /> },
          t.compare && { id: 'compare', label: 'Side by side', icon: Columns3, body: <CompareTable {...t.compare} /> },
          {
            id: 'words',
            label: 'In plain words',
            icon: BookOpen,
            body: (
              <div className="ag-split">
                <div className="ag-prose">
                  {t.body.map((text) => (
                    <p key={text.slice(0, 40)}>{text}</p>
                  ))}
                </div>
                <div className="ag-aside">
                  <section className="ag-card" aria-label="Example at work">
                    <p className="sim-inspect-cat">Example at work</p>
                    <h3>{p.useCase.title}</h3>
                    <p>{p.useCase.text}</p>
                  </section>
                  {t.terms && (
                    <section className="ag-card" aria-label="Terms explained">
                      <h3>
                        <BookMarked aria-hidden="true" /> Terms explained
                      </h3>
                      <dl className="ag-terms">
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
              </div>
            ),
          },
          hasDemo(t.id) && { id: 'try', label: 'Try it', icon: FlaskConical, body: <TopicDemo id={t.id} /> },
          {
            id: 'optimise',
            label: 'How to optimise it',
            icon: TrendingUp,
            body: (
              <dl className="ag-cards">
                {p.optimise.map(([lever, effect]) => (
                  <div key={lever} className="ag-card">
                    <dt>{lever}</dt>
                    <dd>{effect}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
          {
            id: 'practice',
            label: 'In practice',
            icon: Building2,
            body: (
              <div className="ag-cards">
                <ListCard title="Use it when" icon={CircleCheck} tone="good" items={plain(t.useWhen)} />
                <ListCard title="Avoid it when" icon={CircleX} tone="bad" items={plain(t.avoidWhen)} />
                <ListCard title="Before it goes live in a company" icon={Building2} tone="todo" items={plain(p.enterprise)} />
                <ListCard title="Common mistakes" icon={TriangleAlert} tone="warn" items={plain(t.pitfalls)} />
              </div>
            ),
          },
          t.code && {
            id: 'python',
            label: 'In Python',
            icon: Code2,
            body: (
              <div className={t.code.note ? 'ag-split is-code' : undefined}>
                <CodeBlock code={t.code.lines} label={t.code.label} />
                {t.code.note && (
                  <section className="ag-card" aria-label="Good to know">
                    <h3>
                      <Lightbulb aria-hidden="true" /> Good to know
                    </h3>
                    <p>{t.code.note}</p>
                  </section>
                )}
              </div>
            ),
          },
          {
            id: 'sources',
            label: 'Sources',
            icon: LibraryBig,
            body: <SourceCards sources={t.sources} />,
          },
        ]}
      />
    </article>
  )
}
