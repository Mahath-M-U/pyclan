import * as m from 'motion/react-m'
import { StaggerItem } from '../motion/Motion'
import { useEffect, useState } from 'react'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { KindIcon } from './KindIcon'
import { lessonFor } from './lessons'
import { usePlatform } from './platform'
import { componentSeo } from '../seo/itemSeo'
import { componentLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import type { Kind } from './types'
import { ComponentTierTable, SimilarComponents } from './LearnParts'
import { CertLabs } from '../components/CertLabs'
import { LessonLink } from '../components/LessonLink'
import { ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import type { ComponentKind } from './tiers'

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
    items: kinds.filter((k) => CATALOG[k].category === cat).map((k) => ({ id: k, label: CATALOG[k].name, icon: <KindIcon kind={k} size={16} /> })),
  })).filter((g) => g.items.length > 0)
  const [sel, setShown] = useState<string>(() => componentFromPath(CATALOG))
  useEffect(() => onNavigate(() => setShown(componentFromPath(CATALOG))), [CATALOG])
  const hrefFor = (id: string) => `/${p.route}/learn${id === ALL ? '' : `/${id}`}`
  const setSel = (id: string) => navigate(hrefFor(id))
  useItemSeo(sel === ALL ? undefined : componentSeo(CATALOG[sel as Kind], p.name))
  const listGroups: LayoutGroup[] = [{ id: 'start', label: 'Start here', lead: true, items: [{ id: ALL, label: 'All components', meta: `${kinds.length}` }] }, ...groups]
  const selected = (sel === ALL ? kinds[0] : sel) as ComponentKind
  const info = CATALOG[selected]
  const detail = DETAILS[selected]
  const lesson = lessonFor(p.route, selected as Kind)
  const docs = [...new Map([...info.docs, ...p.tiers[selected].docs].map((d) => [d.url, d])).values()]
  const useCases = [...info.bestFor, ...(detail?.useCases ?? [])]

  return (
    <div className="gcp-learn">
      <section aria-labelledby="gcp-library-title" className="gcp-library">
        <h2 id="gcp-library-title" className="gcp-h2">
          Component library
        </h2>
        <ItemLayout listLabel="Components" groups={listGroups} selected={sel} onSelect={setSel} hrefFor={hrefFor}>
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
              <CertLabs area={p.route as 'gcp' | 'aws' | 'azure'} />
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
            {!componentLead(info, detail?.overview).includes(info.summary) && <p className="gcp-detail-summary">{info.summary}</p>}
            {detail && <p className="comp-overview">{detail.overview}</p>}
            {lesson && <LessonLink href={lesson} />}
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
            <ComponentTierTable kind={selected} />
            <SimilarComponents kind={selected} />
            {detail && detail.examAngle.length > 0 && (
              <>
                <h4>For design reviews</h4>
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
              {docs.map((d) => (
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
