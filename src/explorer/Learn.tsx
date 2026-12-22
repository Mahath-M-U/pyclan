import * as m from 'motion/react-m'
import { StaggerItem } from '../motion/Motion'
import { useEffect, useState } from 'react'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { Bot, Boxes, Check, FlaskConical } from 'lucide-react'
import { KindIcon } from './KindIcon'
import { usePlatform } from './platform'
import type { Kind } from './types'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'

const ALL = 'all'

/** The component in an address such as "/aws/learn/storage", or all of them. */
function componentFromPath(catalog: object): string {
  const [, , part] = pathParts()
  return part && part !== 'client' && Object.hasOwn(catalog, part) ? part : ALL
}

/** The first sentence of a summary, for a tile in the component library. */
export function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : text).trim()
}

/** The component library: every component in a list, with one component's details beside it. */
export function Learn() {
  const p = usePlatform()
  const { catalog: CATALOG, categoryOrder: CATEGORY_ORDER, details: DETAILS } = p
  const kinds = (Object.keys(CATALOG) as Kind[]).filter((k) => k !== 'client')
  const groups: LayoutGroup[] = CATEGORY_ORDER.map((cat) => ({
    id: cat,
    label: cat,
    items: kinds.filter((k) => CATALOG[k].category === cat).map((k) => ({ id: k, label: CATALOG[k].name })),
  })).filter((g) => g.items.length > 0)
  const [sel, setShown] = useState<string>(() => componentFromPath(CATALOG))
  useEffect(() => onNavigate(() => setShown(componentFromPath(CATALOG))), [CATALOG])
  const setSel = (id: string) => navigate(`/${p.route}/learn${id === ALL ? '' : `/${id}`}`)
  const listGroups: LayoutGroup[] = [{ id: 'start', label: 'Start here', items: [{ id: ALL, label: 'All components' }] }, ...groups]
  const selected = (sel === ALL ? kinds[0] : sel) as Kind
  const info = CATALOG[selected]
  const detail = DETAILS[selected]
  const useCases = [...info.bestFor, ...(detail?.useCases ?? [])]

  return (
    <div className="gcp-learn">
      <section aria-labelledby="gcp-library-title" className="gcp-library">
        <h2 id="gcp-library-title" className="gcp-h2">
          Component library <CountChip count={kinds.length} noun="components" />
        </h2>
        <ItemLayout listLabel="Components" groups={listGroups} selected={sel} onSelect={setSel}>
          {sel === ALL ? (
            <div className="lib-grid-wrap">
              {groups.map((g) => (
                <section key={g.id} className="lib-group" aria-label={g.label}>
                  <h3 className="lib-group-title">
                    {g.label} <span className="sim-count">{g.items.length}</span>
                  </h3>
                  <ul className="lib-grid">
                    {g.items.map((it, i) => {
                      const k = it.id as Kind
                      return (
                        <StaggerItem key={k} index={i}>
                          <button type="button" className="lib-tile" data-cat={CATALOG[k].category} onClick={() => setSel(k)}>
                            <m.span layoutId={`tile-${k}`} className="lib-tile-icon" aria-hidden="true">
                              <KindIcon kind={k} size={20} />
                            </m.span>
                            <span className="lib-tile-text">
                              <span className="lib-tile-name">{CATALOG[k].name}</span>
                              <span className="lib-tile-sum">{firstSentence(CATALOG[k].summary)}</span>
                            </span>
                          </button>
                        </StaggerItem>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
          <article className="gcp-detail comp-detail" aria-labelledby="gcp-detail-title">
            <div className="comp-head">
              <m.span key={selected} layoutId={`tile-${selected}`} className="comp-icon" aria-hidden="true">
                <KindIcon kind={selected} size={20} />
              </m.span>
              <div>
                <p className="sim-inspect-cat">{info.category}</p>
                <h3 id="gcp-detail-title">{info.name}</h3>
              </div>
            </div>
            <p className="gcp-detail-summary">{info.summary}</p>
            {detail && <p className="comp-overview">{detail.overview}</p>}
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
            <div className="comp-cols">
              {useCases.length > 0 && (
                <div>
                  <h4>Use cases</h4>
                  <ul>
                    {useCases.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              {info.avoidWhen.length > 0 && (
                <div>
                  <h4>Choose something else when</h4>
                  <ul>
                    {info.avoidWhen.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {info.keyChoices.length > 0 && (
              <>
                <h4>Decisions you make</h4>
                <ul>
                  {info.keyChoices.map((x) => (
                    <li key={x.name}>
                      <strong>{x.name}:</strong> {x.detail}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {detail && detail.examAngle.length > 0 && (
              <>
                <h4>For design reviews and certification exams</h4>
                <ul>
                  {detail.examAngle.map((x) => (
                    <li key={x}>{x}</li>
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
          )}
        </ItemLayout>
      </section>

    </div>
  )
}

/** Starter designs: ready-made architectures, each one opens in the simulator. */
export function StarterDesigns({ onOpenPattern }: { onOpenPattern: (id: string) => void }) {
  const { patterns: PATTERNS, catalog: CATALOG } = usePlatform()
  return (
    <div className="gcp-learn">
      <section aria-labelledby="gcp-patterns-title">
        <h2 id="gcp-patterns-title" className="gcp-h2">
          Starter designs <CountChip count={PATTERNS.length} noun="designs" />
        </h2>
        <ul className="sd-grid">
          {PATTERNS.map((p, i) => {
            const kinds = [...new Set(p.graph.nodes.map((n) => n.kind))].filter((k) => k !== 'client')
            const Icon = p.agentic ? Bot : Boxes
            return (
              <StaggerItem key={p.id} index={i} className="sd-card" data-sd={p.agentic ? 'agentic' : 'core'}>
                <div className="sd-head">
                  <span className="sd-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="sd-tag">{p.agentic ? 'Agentic AI' : 'Core architecture'}</p>
                    <h3>{p.title}</h3>
                  </div>
                </div>
                <p className="sd-summary">{p.summary}</p>
                {kinds.length > 0 && (
                  <>
                    <h4 className="sd-label">Components</h4>
                    <ul className="sd-parts">
                      {kinds.map((k) => (
                        <li key={k} data-cat={CATALOG[k].category}>
                          <KindIcon kind={k} size={14} />
                          {CATALOG[k].name}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <h4 className="sd-label">Good practice</h4>
                <ul className="sd-points">
                  {p.bestPractices.map((b) => (
                    <li key={b}>
                      <Check size={14} aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="sd-foot">
                  <button type="button" className="button button-outline" onClick={() => onOpenPattern(p.id)}>
                    <FlaskConical size={16} aria-hidden="true" />
                    Open in simulator
                  </button>
                </div>
              </StaggerItem>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/** Reference tables to look things up quickly, such as storage classes side by side. */
export function Reference() {
  const p = usePlatform()
  const { catalog: CATALOG, docs: DOCS } = p
  return (
    <div className="gcp-learn">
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
