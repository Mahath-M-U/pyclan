import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { COST_NOTES, GUIDE, JOB, JOB_KINDS, NOT_YET, isJob } from '../compare/guide'
import type { JobKind } from '../compare/guide'
import { USER_REPORTS } from '../data/userReports'
import { KindIcon } from '../explorer/KindIcon'
import type { ComponentInfo } from '../explorer/platform'
import { ASSUMPTIONS, CALCULATORS, TRAFFIC_LEVELS, formatUsd, monthlyCost } from '../explorer/pricing'
import type { MonthlyCost, PlatformKey, Traffic } from '../explorer/pricing'
import type { Kind } from '../explorer/types'
import { ItemLayout } from '../layout/ItemLayout'
import { TabIcon } from '../layout/TabIcon'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { ActiveMark, StaggerItem, TabPanel } from '../motion/Motion'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP, CATEGORY_ORDER } from '../platforms/gcp/catalog'
import { Choice } from './Choice'
import { PageMeta } from './PageMeta'

/**
 * Compare cloud services: the same job across Google Cloud, AWS and Azure,
 * or several services of one platform side by side. Facts come from the
 * explorers' catalogues, which link to each provider's documents, and the
 * advice on choosing restates them. What users report is kept in its own
 * section, each with a source and date. The address holds what is open, so
 * a link, a reload and the Back button all return to the same comparison.
 */

interface PlatformInfo {
  id: PlatformKey
  name: string
  catalog: Record<Kind, ComponentInfo>
}

const PLATFORMS: PlatformInfo[] = [
  { id: 'gcp', name: 'Google Cloud', catalog: GCP },
  { id: 'aws', name: 'AWS', catalog: AWS },
  { id: 'azure', name: 'Azure', catalog: AZURE },
]

const byCategory = CATEGORY_ORDER.map((cat) => ({ cat, kinds: JOB_KINDS.filter((k) => GCP[k].category === cat) })).filter((g) => g.kinds.length)

type Tab = 'jobs' | 'cost' | 'within' | 'all'
const TABS: { id: Tab; label: string }[] = [
  { id: 'jobs', label: 'By job' },
  { id: 'cost', label: 'Cost' },
  { id: 'within', label: 'Within one platform' },
  { id: 'all', label: 'All services' },
]

const MAX_PICKS = 3

interface View {
  tab: Tab
  kind: JobKind
  platform: PlatformKey
  picked: JobKind[]
}

const START: View = { tab: 'jobs', kind: 'run', platform: 'gcp', picked: ['run', 'functions', 'gke'] }

/** What the address asks for. Parts it leaves out keep their last value, so moving between tabs keeps the job. */
function readPath(last: View): View {
  const [, tab, item, list] = pathParts()
  if (tab === 'jobs' || tab === 'cost') return { ...last, tab, kind: item && isJob(item) ? item : last.kind }
  if (tab === 'all') return { ...last, tab }
  if (tab === 'within') {
    const platform = PLATFORMS.find((p) => p.id === item)?.id
    if (!platform) return { ...last, tab }
    return { ...last, tab, platform, picked: [...new Set((list ?? '').split(',').filter(isJob))].slice(0, MAX_PICKS) }
  }
  return START
}

const pathTo = (v: View): string => {
  if (v.tab === 'all') return '/compare/all'
  if (v.tab === 'within') return `/compare/within/${v.platform}${v.picked.length ? `/${v.picked.join(',')}` : ''}`
  return `/compare/${v.tab}/${v.kind}`
}

const explorerPath = (p: PlatformKey, k: Kind) => `/${p}/learn/${k}`
const isFree = (k: JobKind) => PLATFORMS.every((p) => p.catalog[k].pricingModel === 'No charge')
const hasPrice = (k: JobKind) => PLATFORMS.some((p) => monthlyCost(p.id, k, TRAFFIC_LEVELS[0]).status !== 'none')

function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

function List({ items }: { items: ReactNode[] }) {
  if (items.length === 0) return <span className="sim-note">None listed</span>
  return (
    <ul className="cmp-list">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  )
}

/** Which clouds to show. The last one left stays on. */
function PlatformToggles({ shown, onToggle }: { shown: PlatformKey[]; onToggle: (p: PlatformKey) => void }) {
  return (
    <div className="cmp-toggles" role="group" aria-label="Clouds to show">
      {PLATFORMS.map((p) => {
        const on = shown.includes(p.id)
        const last = on && shown.length === 1
        return (
          <button key={p.id} type="button" className="chip" aria-pressed={on} disabled={last} title={last ? 'At least one cloud stays on' : undefined} onClick={() => onToggle(p.id)}>
            {p.name}
          </button>
        )
      })}
    </div>
  )
}

/** The main difference, and when each service fits. */
function Guidance({ kind, platforms }: { kind: JobKind; platforms: PlatformInfo[] }) {
  const g = GUIDE[kind]
  return (
    <section className="cmp-guide" aria-label="How to choose">
      <p className="cmp-difference">
        <strong>Key difference</strong>
        {g.difference}
      </p>
      <ul className="cmp-cards">
        {platforms.map((p) => (
          <li key={p.id} className="cmp-card">
            <p className="cmp-eyebrow">{p.name}</p>
            <h3>
              <a href={explorerPath(p.id, kind)}>{p.catalog[kind].name}</a>
            </h3>
            <p>
              <span className="cmp-when">Choose this when</span>
              {g.choose[p.id]}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

const ASPECTS: { label: string; cell: (i: ComponentInfo) => ReactNode }[] = [
  { label: 'What it is', cell: (i) => i.summary },
  { label: 'Use it for', cell: (i) => <List items={i.bestFor} /> },
  { label: 'Avoid it for', cell: (i) => <List items={i.avoidWhen} /> },
  { label: 'Where it runs', cell: (i) => i.scope },
  { label: 'How it is billed', cell: (i) => i.pricingModel },
  {
    label: 'Choices to make',
    cell: (i) => (
      <List
        items={i.keyChoices.map((c) => (
          <span key={c.name}>
            <strong>{c.name}:</strong> {c.detail}
          </span>
        ))}
      />
    ),
  },
  { label: 'Watch out for', cell: (i) => <List items={i.gotchas} /> },
  {
    label: 'Documentation',
    cell: (i) => (
      <List
        items={i.docs.map((d) => (
          <OutLink key={d.url} href={d.url}>
            {d.label}
          </OutLink>
        ))}
      />
    ),
  },
]

/** One row per aspect and one column per service. On phones each row becomes a block with the names repeated. */
function AspectTable({ caption, columns }: { caption: string; columns: { key: string; heading: string; sub?: string; href: string; info: ComponentInfo }[] }) {
  return (
    <table className="cmp-table" style={{ '--cmp-cols': columns.length } as CSSProperties}>
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">Aspect</span>
          </th>
          {columns.map((c) => (
            <th key={c.key} scope="col">
              {c.sub && <span className="cmp-eyebrow">{c.sub}</span>}
              <a href={c.href}>{c.heading}</a>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ASPECTS.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            {columns.map((c) => (
              <td key={c.key}>
                <span className="cmp-cell-label" aria-hidden="true">
                  {c.sub && c.sub !== c.heading ? `${c.sub}: ${c.heading}` : c.heading}
                </span>
                {r.cell(c.info)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** A partial total is only a minimum, so it says so wherever it appears. */
const totalText = (c: MonthlyCost) => (c.status === 'none' ? 'No price yet' : c.status === 'partial' ? `At least ${formatUsd(c.total)}` : formatUsd(c.total))

const round = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 2 : 0 })

/** What one service costs in a month at the chosen traffic, on each cloud, with the prices behind it. */
function CostView({ kind, platforms, traffic }: { kind: JobKind; platforms: PlatformInfo[]; traffic: Traffic }) {
  if (isFree(kind)) return <p className="cmp-empty">There is no charge for this on any of the three clouds.</p>

  const costs = platforms.map((p) => ({ p, cost: monthlyCost(p.id, kind, traffic) }))
  // Only complete totals are drawn: a bar for a partial one would look cheaper than it is.
  const top = Math.max(0, ...costs.filter((c) => c.cost.status === 'complete').map((c) => c.cost.total))
  const priced = costs.filter((c) => c.cost.status !== 'none')
  const fixed = priced.length > 0 && priced.every(({ p, cost }) => monthlyCost(p.id, kind, { requests: traffic.requests * 10 }).total === cost.total && monthlyCost(p.id, kind, { requests: 1 }).total === cost.total)

  return (
    <>
      {priced.length === 0 ? (
        <p className="cmp-empty">
          Not priced yet. How each service is billed is below, and each provider’s calculator can price your own design.
        </p>
      ) : (
        <section className="cmp-bars" aria-label="Estimated cost per month">
          <h3>Estimated cost per month</h3>
          <dl aria-live="polite">
            {costs.map(({ p, cost }) => (
              <div key={p.id} className="cmp-bar-row">
                <dt>
                  {p.name}
                  <span>{p.catalog[kind].name}</span>
                </dt>
                <dd>
                  <span className="cmp-bar-track" aria-hidden="true">
                    {cost.status === 'complete' && top > 0 && <span className="cmp-bar" style={{ '--cmp-share': cost.total / top } as CSSProperties} />}
                  </span>
                  <strong className={cost.status === 'none' ? 'cmp-none' : undefined}>{totalText(cost)}</strong>
                </dd>
              </div>
            ))}
          </dl>
          {fixed && <p className="sim-note">This is one fixed size running all month, so the traffic level does not change it.</p>}
          {COST_NOTES[kind] && <p className="sim-note">{COST_NOTES[kind]}</p>}
        </section>
      )}

      <ul className="cmp-cards cmp-cost-cards">
        {costs.map(({ p, cost }) => (
          <li key={p.id} className="cmp-card">
            <p className="cmp-eyebrow">{p.name}</p>
            <h3>
              <a href={explorerPath(p.id, kind)}>{p.catalog[kind].name}</a>
            </h3>
            <p>
              <span className="cmp-when">How it is billed</span>
              {p.catalog[kind].pricingModel}
            </p>
            <div>
              {cost.status !== 'none' && (
                <ul className="cmp-lines">
                  {cost.lines.map(({ driver: d, quantity, usd }) => (
                    <li key={d.id}>
                      <span>{d.label}</span>
                      <span className="cmp-num">{usd === null ? 'No price' : formatUsd(usd)}</span>
                      {d.price && (
                        <small>
                          {round(quantity)} {d.unit} at ${d.price.usd} per {d.price.per === 1 ? '' : `${d.price.per.toLocaleString('en-US')} `}
                          {d.price.unit}. {d.price.region}. <OutLink href={d.price.source.url}>{d.price.source.label}</OutLink>, read {d.price.checked}.{d.price.note && ` ${d.price.note}`}
                        </small>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {cost.status !== 'complete' && (
                <p className="sim-note">
                  {cost.status === 'partial' ? 'Some charges have no recorded price, so the real figure is higher. ' : 'No price recorded here yet. '}
                  Use the <OutLink href={CALCULATORS[p.id].url}>{CALCULATORS[p.id].label}</OutLink>.
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {priced.length > 0 && (
        <details className="cmp-fold">
          <summary>How the monthly figures are worked out</summary>
          <ul className="cmp-list">
            {ASSUMPTIONS.map((a) => (
              <li key={a}>{a}</li>
            ))}
            <li>Data sent out to the internet is left out. Your own bill will differ, so use these figures to compare, not to budget.</li>
          </ul>
        </details>
      )}
    </>
  )
}

/** What users report, after the documented facts and folded away until someone wants it. */
function Reports({ keys }: { keys: string[] }) {
  const reports = USER_REPORTS.filter((r) => r.about.some((a) => keys.includes(a)))
  if (reports.length === 0) return null
  return (
    <details className="cmp-fold cmp-reports">
      <summary>
        What users report <span className="count-chip">{reports.length === 1 ? '1 report' : `${reports.length} reports`}</span>
      </summary>
      <p className="sim-note">Surveys and published experience, kept apart from the documented facts.</p>
      <ul className="cmp-report-list">
        {reports.map((r) => (
          <li key={r.id} className="cmp-card">
            <h3>{r.title}</h3>
            {r.figures && (
              <table className="cmp-figures">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="visually-hidden">Measure</span>
                    </th>
                    {PLATFORMS.map((p) => (
                      <th key={p.id} scope="col" className="cmp-num">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.figures.map((f) => (
                    <tr key={f.label}>
                      <th scope="row">{f.label}</th>
                      {PLATFORMS.map((p) => (
                        <td key={p.id} className="cmp-num">
                          {f[p.id] ?? '–'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p>{r.summary}</p>
            <p className="sim-note">
              <OutLink href={r.url}>{r.source}</OutLink>, {r.date}
            </p>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** Several services of one platform side by side. */
function Within({ view, go }: { view: View; go: (v: Partial<View>) => void }) {
  const { platform, picked } = view
  const current = PLATFORMS.find((p) => p.id === platform)!
  const full = picked.length >= MAX_PICKS
  const toggle = (k: JobKind) => go({ picked: picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k] })
  return (
    <>
      <div className="cmp-within">
        <Choice<PlatformKey> label="Platform" value={platform} options={PLATFORMS.map((p) => [p.id, p.name])} onChange={(v) => go({ platform: v })} />
        <fieldset className="cmp-picks">
          <legend>Pick up to three services</legend>
          <p className="sim-note" role="status">
            {full ? 'Three picked. Remove one to choose another.' : `${picked.length} of ${MAX_PICKS} picked.`}
          </p>
          {byCategory.map((g) => (
            <div key={g.cat} className="cmp-pick-group">
              <p className="cmp-eyebrow">{g.cat}</p>
              <div className="cmp-pick-options">
                {g.kinds.map((k) => {
                  const on = picked.includes(k)
                  return (
                    <label key={k} className="cmp-pick">
                      <input type="checkbox" checked={on} disabled={full && !on} onChange={() => toggle(k)} />
                      {current.catalog[k].name}
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </fieldset>
      </div>
      {picked.length === 0 ? (
        <p className="cmp-empty">Pick at least one service to see it here.</p>
      ) : (
        <AspectTable
          caption={`${current.name} services compared`}
          columns={picked.map((k) => ({ key: k, heading: current.catalog[k].name, sub: JOB[k], href: explorerPath(platform, k), info: current.catalog[k] }))}
        />
      )}
      <Reports keys={[platform, ...picked.map((k) => `${platform}:${k}`)]} />
    </>
  )
}

/** Every job as a tile, found by its name or by any provider's name for it. */
function AllServices({ onOpen }: { onOpen: (k: JobKind) => void }) {
  const [query, setQuery] = useState('')
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (text: string) => words.every((w) => text.toLowerCase().includes(w))
  const groups = byCategory
    .map((g) => ({ ...g, kinds: g.kinds.filter((k) => matches([JOB[k], g.cat, ...PLATFORMS.map((p) => p.catalog[k].name)].join(' '))) }))
    .filter((g) => g.kinds.length)
  const notYet = NOT_YET.filter((r) => matches(Object.values(r).join(' ')))
  const count = groups.reduce((n, g) => n + g.kinds.length, 0) + notYet.length
  return (
    <div className="lib-grid-wrap">
      <label className="sim-field cmp-search">
        <span>Search services</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Lambda, queue, Cosmos DB, DNS…" />
      </label>
      <p className="visually-hidden" role="status">
        {count} jobs shown
      </p>
      {count === 0 && (
        <p className="sim-note">
          No services match.{' '}
          <button type="button" className="text-button" onClick={() => setQuery('')}>
            Show all services
          </button>
        </p>
      )}
      {groups.map((g) => (
        <section key={g.cat} className="lib-group" aria-label={g.cat}>
          <h2 className="lib-group-title">
            {g.cat} <span className="sim-count">{g.kinds.length}</span>
          </h2>
          <ul className="lib-grid">
            {g.kinds.map((k, i) => (
              <StaggerItem key={k} index={i}>
                <button type="button" className="lib-tile" data-cat={g.cat} onClick={() => onOpen(k)}>
                  <span className="lib-tile-icon" aria-hidden="true">
                    <KindIcon kind={k} size={20} />
                  </span>
                  <span className="lib-tile-text">
                    <span className="lib-tile-name">{JOB[k]}</span>
                    <span className="lib-tile-sum">{PLATFORMS.map((p) => p.catalog[k].name).join(' · ')}</span>
                  </span>
                </button>
              </StaggerItem>
            ))}
          </ul>
        </section>
      ))}
      {notYet.length > 0 && (
        <section className="lib-group" aria-labelledby="cmp-notyet-title">
          <h2 id="cmp-notyet-title" className="lib-group-title">
            Not in the explorers yet <span className="sim-count">{notYet.length}</span>
          </h2>
          <p className="gcp-section-lede">The same jobs on each platform, by name only.</p>
          <table className="cmp-table cmp-names" style={{ '--cmp-cols': PLATFORMS.length } as CSSProperties}>
            <thead>
              <tr>
                <th scope="col">Job</th>
                {PLATFORMS.map((p) => (
                  <th key={p.id} scope="col">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {notYet.map((r) => (
                <tr key={r.job}>
                  <th scope="row">{r.job}</th>
                  {PLATFORMS.map((p) => (
                    <td key={p.id}>
                      <span className="cmp-cell-label" aria-hidden="true">
                        {p.name}
                      </span>
                      {r[p.id]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}

export function ComparePage() {
  const [view, setView] = useState<View>(() => readPath(START))
  const [shown, setShown] = useState<PlatformKey[]>(PLATFORMS.map((p) => p.id))
  const [requests, setRequests] = useState(TRAFFIC_LEVELS[1].requests)
  useEffect(() => onNavigate(() => setView(readPath)), [])

  const { tab, kind } = view
  const go = (next: Partial<View>) => navigate(pathTo({ ...view, ...next }))
  const platforms = PLATFORMS.filter((p) => shown.includes(p.id))
  const toggle = (id: PlatformKey) => setShown((list) => (list.includes(id) ? (list.length > 1 ? list.filter((x) => x !== id) : list) : [...list, id]))

  return (
    <article className="compare" aria-labelledby="compare-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Compare</p>
          <h1 id="compare-title">Compare cloud services</h1>
        </div>
        <PageMeta topic="This comparison">
          Facts come from the cloud explorers, which follow each provider’s documentation and link to it. Prices change and depend on region and usage. The Cost tab shows only prices read from each provider’s own pages and price lists, with the date they were read; check the provider’s pricing page before deciding. Google Cloud, AWS and Azure are trademarks of their owners; pyclan is not affiliated with them.
        </PageMeta>
      </header>

      <nav className="gcp-tabs" aria-label="Comparison type">
        {TABS.map((t) => (
          <a key={t.id} className="gcp-tab" href={pathTo({ ...view, tab: t.id })} aria-current={tab === t.id ? 'page' : undefined}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="compare-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>

      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {(tab === 'jobs' || tab === 'cost') && (
          <ItemLayout
            listLabel="Jobs"
            groups={byCategory.map((g) => ({
              id: g.cat,
              label: g.cat,
              items: g.kinds.map((k) => ({ id: k, label: JOB[k], meta: tab !== 'cost' ? undefined : isFree(k) ? 'No charge' : hasPrice(k) ? undefined : 'Not priced yet' })),
            }))}
            selected={kind}
            onSelect={(k) => go({ kind: k as JobKind })}
          >
            <div className="cmp-bar-top">
              <h2 className="gcp-h2">{JOB[kind]}</h2>
              <PlatformToggles shown={shown} onToggle={toggle} />
            </div>
            {tab === 'jobs' ? (
              <>
                <Guidance kind={kind} platforms={platforms} />
                <AspectTable
                  caption={`${JOB[kind]} compared across ${platforms.map((p) => p.name).join(', ')}`}
                  columns={platforms.map((p) => ({ key: p.id, heading: p.catalog[kind].name, sub: p.name, href: explorerPath(p.id, kind), info: p.catalog[kind] }))}
                />
              </>
            ) : (
              <>
                {hasPrice(kind) && (
                  <Choice
                    label="Requests to your system"
                    className="sim-field cmp-traffic"
                    value={String(requests)}
                    options={TRAFFIC_LEVELS.map((l) => [String(l.requests), l.label] as [string, string])}
                    onChange={(v) => setRequests(Number(v))}
                  />
                )}
                <CostView kind={kind} platforms={platforms} traffic={{ requests }} />
              </>
            )}
            <Reports keys={[...shown, ...shown.map((p) => `${p}:${kind}`)]} />
          </ItemLayout>
        )}
        {tab === 'within' && <Within view={view} go={go} />}
        {tab === 'all' && <AllServices onOpen={(k) => go({ tab: 'jobs', kind: k })} />}
      </TabPanel>
    </article>
  )
}
