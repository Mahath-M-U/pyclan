import { useState } from 'react'
import { KindIcon } from './KindIcon'
import { usePlatform } from './platform'
import type { Kind } from './types'

interface LearnProps {
  onOpenPattern: (id: string) => void
}

export function Learn({ onOpenPattern }: LearnProps) {
  const p = usePlatform()
  const { catalog: CATALOG, categoryOrder: CATEGORY_ORDER, docs: DOCS, patterns: PATTERNS } = p
  const [selected, setSelected] = useState<Kind>('vectorsearch')
  const info = CATALOG[selected]

  return (
    <div className="gcp-learn">
      <section aria-labelledby="gcp-patterns-title">
        <h2 id="gcp-patterns-title" className="gcp-h2">
          Common system designs and best practices
        </h2>
        <p className="gcp-section-lede">
          Designs that combine several services, the way real systems do. Each lists practices that hold beyond the
          example; open one to run it.
        </p>
        <ul className="gcp-patterns">
          {PATTERNS.map((p) => (
            <li key={p.id} className="gcp-pattern">
              <p className="gcp-pattern-tag">{p.agentic ? 'Agentic AI' : 'Core architecture'}</p>
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
              <ul className="gcp-bp">
                {p.bestPractices.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <button type="button" className="button button-outline" onClick={() => onOpenPattern(p.id)}>
                Open in simulator
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="gcp-library-title" className="gcp-library">
        <h2 id="gcp-library-title" className="gcp-h2">
          Component library
        </h2>
        <div className="gcp-library-grid">
          <div className="gcp-catalog">
            {CATEGORY_ORDER.map((cat) => {
              const kinds = (Object.keys(CATALOG) as Kind[]).filter((k) => CATALOG[k].category === cat)
              return (
                <div key={cat} className="gcp-cat">
                  <h3>{cat}</h3>
                  <ul>
                    {kinds.map((k) => (
                      <li key={k}>
                        <button
                          type="button"
                          className="gcp-comp"
                          aria-pressed={selected === k}
                          data-cat={cat}
                          onClick={() => setSelected(k)}
                        >
                          <KindIcon kind={k} size={16} />
                          {CATALOG[k].name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          <article className="gcp-detail" aria-live="polite" aria-labelledby="gcp-detail-title">
            <p className="sim-inspect-cat">{info.category}</p>
            <h3 id="gcp-detail-title">{info.name}</h3>
            <p className="gcp-detail-summary">{info.summary}</p>
            <dl className="gcp-facts">
              <div>
                <dt>Where it runs</dt>
                <dd>{info.scope}</dd>
              </div>
              <div>
                <dt>How it is billed</dt>
                <dd>{info.pricingModel}</dd>
              </div>
            </dl>
            {info.bestFor.length > 0 && (
              <>
                <h4>Good for</h4>
                <ul>
                  {info.bestFor.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            {info.avoidWhen.length > 0 && (
              <>
                <h4>Not the best fit</h4>
                <ul>
                  {info.avoidWhen.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            {info.keyChoices.length > 0 && (
              <>
                <h4>Choices you make</h4>
                <ul>
                  {info.keyChoices.map((x) => (
                    <li key={x.name}>
                      <strong>{x.name}:</strong> {x.detail}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {info.gotchas.length > 0 && (
              <>
                <h4>Watch out for</h4>
                <ul>
                  {info.gotchas.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            <h4>Official documentation</h4>
            <ul className="sim-docs">
              {info.docs.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.label}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section aria-labelledby="gcp-classes-title">
        <h2 id="gcp-classes-title" className="gcp-h2">
          {CATALOG.storage.name} classes at a glance
        </h2>
        <p className="gcp-section-lede">{p.ui.storageLede}</p>
        <div className="gcp-table-wrap">
          <table className="gcp-table">
            <thead>
              <tr>
                <th scope="col">Class</th>
                <th scope="col">Minimum storage duration</th>
                <th scope="col">Retrieval fee</th>
                <th scope="col">Storage cost vs {p.storageClasses[0].label}</th>
                <th scope="col">Before reading</th>
              </tr>
            </thead>
            <tbody>
              {p.storageClasses.map((s) => {
                return (
                  <tr key={s.id}>
                    <th scope="row">{s.label}</th>
                    <td>{s.minDays ? `${s.minDays} days` : 'None'}</td>
                    <td>{s.retrievalFee ? 'Yes' : 'No'}</td>
                    <td>{s.relativeAtRest}</td>
                    <td>{s.restore ? `Restore first (${s.restore.label})` : 'Read at once'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="sim-note">
          {p.ui.storagePriceNote} Check{' '}
          <a href={DOCS.storageClasses.url} target="_blank" rel="noreferrer">
            Storage classes
          </a>{' '}
          and{' '}
          <a href={DOCS.storagePricing.url} target="_blank" rel="noreferrer">
            {DOCS.storagePricing.label}
          </a>
          .
        </p>
      </section>
    </div>
  )
}
