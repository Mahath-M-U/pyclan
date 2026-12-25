import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ALSO, COST_NOTES, GUIDE, JOB, JOB_KINDS, NOT_YET, inBrief, isJob } from '../compare/guide'
import type { JobKind } from '../compare/guide'
import { USER_REPORTS } from '../data/userReports'
import { KindIcon } from '../explorer/KindIcon'
import type { ComponentInfo } from '../explorer/platform'
import { ASSUMPTIONS, CALCULATORS, TRAFFIC_LEVELS, formatUsd, monthlyCost } from '../explorer/pricing'
import type { MonthlyCost, PlatformKey, Traffic } from '../explorer/pricing'
import type { Kind } from '../explorer/types'
import { ItemLayout } from '../layout/ItemLayout'
import { PlatformIcon } from './PlatformIcon'
import { ToggleGroup } from './ToggleGroup'
import { TabIcon } from '../layout/TabIcon'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { ActiveMark, TabPanel } from '../motion/Motion'
import { COMPARED, comparedNames, explorerPage, hasPrice, isExplored, pricedNames } from '../compare/services'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP, CATEGORY_ORDER } from '../platforms/gcp/catalog'
import { PageLead } from './PageLead'
import { PageMeta } from './PageMeta'
import { compareSeo, costSeo } from '../seo/itemSeo'
import { compareLead, costLead } from '../seo/leads'
import { tabTitle } from '../seo/text'
import { useItemSeo } from '../seo/useItemSeo'
import { SidePanel } from './SidePanel'
import { StopSlider } from './StopSlider'
import { LIMITS, cleanQuery } from '../lib/input'
import { ArrowLeftRight, ArrowRight, Check, CheckCircle2, ExternalLink, LayoutGrid, Plus, Table2, TriangleAlert, X } from 'lucide-react'
import '../explorer/reference.css'

/**
 * Compare cloud services: the same job across Google Cloud, AWS and Azure,
 * or several services of one cloud side by side. Facts come from the
 * explorers' catalogues, which link to each provider's documents, and the
 * advice on choosing restates them. What users report is kept in its own
 * section, each with a source and date. The address holds what is open, so
 * a link, a reload and the Back button all return to the same comparison.
 */

interface PlatformInfo {
  id: PlatformKey
  name: string
  /** The services to compare. */
  catalog: Record<Kind, ComponentInfo>
  /** The services the explorers run, which are the ones with recorded prices. */
  priced: Record<Kind, ComponentInfo>
}

const PLATFORMS: PlatformInfo[] = [
  { id: 'gcp', name: 'Google Cloud', catalog: COMPARED.gcp, priced: GCP },
  { id: 'aws', name: 'AWS', catalog: COMPARED.aws, priced: AWS },
  { id: 'azure', name: 'Azure', catalog: COMPARED.azure, priced: AZURE },
]

const byCategory = CATEGORY_ORDER.map((cat) => ({ cat, kinds: JOB_KINDS.filter((k) => GCP[k].category === cat) })).filter((g) => g.kinds.length)

type Tab = 'jobs' | 'cost' | 'within' | 'all'
const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'Find a service' },
  { id: 'jobs', label: 'Side by side' },
  { id: 'cost', label: 'Monthly cost' },
  { id: 'within', label: 'Within one cloud' },
]

const MAX_PICKS = 3

interface View {
  tab: Tab
  kind: JobKind
  platform: PlatformKey
  picked: JobKind[]
}

const START: View = { tab: 'all', kind: 'run', platform: 'gcp', picked: ['run', 'functions', 'gke'] }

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

/** Where a service's name leads: its explorer page, or nowhere when the explorers do not have it. */
const explorerPath = (p: PlatformKey, k: Kind) => (isExplored(p, k) ? explorerPage(p, k).href : undefined)
const isFree = (k: JobKind) => PLATFORMS.every((p) => p.catalog[k].pricingModel === 'No charge')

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
    <ToggleGroup
      label="Clouds to show"
      options={PLATFORMS.map((p) => ({ id: p.id, label: p.name, icon: <PlatformIcon id={p.id} /> }))}
      on={shown}
      onToggle={onToggle}
      locked={(id) => (shown.length === 1 && shown[0] === id ? 'At least one cloud stays on' : undefined)}
    />
  )
}

/** The top of a service's card: its icon, its cloud and its name. */
function CardHead({ p, kind, priced }: { p: PlatformInfo; kind: JobKind; /** The card is about the price, so it names the service that was priced. */ priced?: boolean }) {
  const name = (priced ? p.priced : p.catalog)[kind].name
  const href = priced ? explorerPage(p.id, kind).href : explorerPath(p.id, kind)
  return (
    <div className="cmp-card-head">
      <span className="lib-tile-icon" aria-hidden="true">
        <KindIcon kind={kind} size={20} />
      </span>
      <div>
        <p className="cmp-eyebrow">{p.name}</p>
        <h3>
          {href ? <a href={href}>{name}</a> : name}
        </h3>
      </div>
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
          <li key={p.id} className="cmp-card" data-cat={p.catalog[kind].category}>
            <CardHead p={p} kind={kind} />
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
function AspectTable({ caption, columns }: { caption: string; columns: AspectColumn[] }) {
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
              <span className="cmp-col-name" data-cat={c.info.category}>
                <KindIcon kind={c.info.kind} size={18} />
                {c.href ? <a href={c.href}>{c.heading}</a> : c.heading}
              </span>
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

type AspectColumn = { key: string; heading: string; sub?: string; href?: string; /** The explorer page to read on with. */ more: { href: string; label: string }; info: ComponentInfo }

/** The same facts as the table, one card per service, in the Reference tab's style. */
function AspectCards({ columns }: { columns: AspectColumn[] }) {
  return (
    <ul className="ref-option-grid cmp-option-grid">
      {columns.map((c) => {
        const i = c.info
        return (
          <li key={c.key} className="ref-option" data-cat={i.category}>
            <div className="ref-option-head">
              <span className="lib-tile-icon"><KindIcon kind={i.kind} size={22} /></span>
              <div>
                {c.sub && <p className="cmp-eyebrow">{c.sub}</p>}
                <h4>{c.heading}</h4>
              </div>
            </div>
            <p className="ref-description">{i.summary}</p>
            <dl className="ref-facts">
              <div>
                <dt>Where it runs</dt>
                <dd>{i.scope}</dd>
              </div>
              <div>
                <dt>How it is billed</dt>
                <dd>{i.pricingModel}</dd>
              </div>
              {i.keyChoices.length > 0 && (
                <div>
                  <dt>Choices to make</dt>
                  <dd>
                    <List items={i.keyChoices.map((k) => <span key={k.name}><strong>{k.name}:</strong> {k.detail}</span>)} />
                  </dd>
                </div>
              )}
            </dl>
            <div className="ref-guidance">
              <p><CheckCircle2 size={16} aria-hidden="true" /><strong>Use it for</strong></p>
              <List items={i.bestFor} />
            </div>
            <div className="ref-guidance ref-tradeoff">
              <p><TriangleAlert size={16} aria-hidden="true" /><strong>Avoid it for, and watch out for</strong></p>
              <List items={[...i.avoidWhen, ...i.gotchas]} />
            </div>
            {i.docs.length > 0 && (
              <ul className="cmp-option-docs" aria-label={`${c.heading} documentation`}>
                {i.docs.map((d) => (
                  <li key={d.url}>
                    <a href={d.url} target="_blank" rel="noopener noreferrer">{d.label}<ExternalLink size={13} aria-hidden="true" /><span className="visually-hidden"> (opens in a new tab)</span></a>
                  </li>
                ))}
              </ul>
            )}
            <a className="ref-learn-link" href={c.more.href}>{c.more.label} <ArrowRight size={15} aria-hidden="true" /></a>
          </li>
        )
      })}
    </ul>
  )
}

/** Cards or a table, chosen by the reader, as on the Reference tab. */
function AspectView({ caption, columns }: { caption: string; columns: AspectColumn[] }) {
  const [layout, setLayout] = useState<'cards' | 'table'>('cards')
  return (
    <section className="cmp-aspects" aria-label={caption}>
      <div className="ref-toolbar">
        <span className="ref-option-count">{`${columns.length} ${columns.length === 1 ? 'service' : 'services'}`}</span>
        <ToggleGroup
          label="Comparison layout"
          options={[
            { id: 'cards', label: 'Cards', icon: <LayoutGrid className="layout-cards" size={16} aria-hidden="true" /> },
            { id: 'table', label: 'Table', icon: <Table2 className="layout-table" size={16} aria-hidden="true" /> },
          ]}
          on={[layout]}
          onToggle={setLayout}
          animateSelection="rubber"
        />
      </div>
      {layout === 'cards' ? (
        <AspectCards columns={columns} />
      ) : (
        <div className="cmp-table-wrap">
          <AspectTable caption={caption} columns={columns} />
        </div>
      )}
    </section>
  )
}

/** A partial total is only a minimum, so it says so wherever it appears. */
const totalText = (c: MonthlyCost) => (c.status === 'none' ? 'No price yet' : c.status === 'partial' ? `At least ${formatUsd(c.total)}` : formatUsd(c.total))

const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const round = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 2 : 0 })

/** What one service costs in a month at the chosen traffic, on each cloud, with the prices behind it. */
function CostView({ kind, platforms, traffic }: { kind: JobKind; platforms: PlatformInfo[]; traffic: Traffic }) {
  if (isFree(kind)) return <p className="cmp-empty">There is no charge for this on any of the three clouds.</p>

  const costs = platforms.map((p) => ({ p, cost: monthlyCost(p.id, kind, traffic) }))
  // Only complete totals are drawn: a bar for a partial one would look cheaper than it is.
  const top = Math.max(0, ...costs.filter((c) => c.cost.status === 'complete').map((c) => c.cost.total))
  const priced = costs.filter((c) => c.cost.status !== 'none')
  const fixed = priced.length > 0 && priced.every(({ p, cost }) => monthlyCost(p.id, kind, { requests: traffic.requests * 10 }).total === cost.total && monthlyCost(p.id, kind, { requests: 1 }).total === cost.total)

  // The oldest date, so it never claims a price is fresher than it is.
  const read = costs.flatMap((c) => c.cost.lines.flatMap((l) => l.driver.price?.checked ?? [])).sort()[0]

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
                  <span>{p.priced[kind].name}</span>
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
          {read && <p className="sim-note">Prices last read from the providers’ lists on {longDate(read)}.</p>}
        </section>
      )}

      <ul className="cmp-cards cmp-cost-cards">
        {costs.map(({ p, cost }) => (
          <li key={p.id} className="cmp-card" data-cat={p.catalog[kind].category}>
            <CardHead p={p} kind={kind} priced />
            <p>
              <span className="cmp-when">How it is billed</span>
              {p.priced[kind].pricingModel}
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

/** What users report, at the top of a comparison and folded away until someone wants it. */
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

/** The picked services, each with a button that takes it out. */
function Picked({ catalog, picked, onRemove }: { catalog: PlatformInfo['catalog']; picked: JobKind[]; onRemove: (k: JobKind) => void }) {
  if (picked.length === 0) return null
  return (
    <ul className="cmp-chosen" aria-label="Services to compare">
      {picked.map((k) => (
        <li key={k}>
          <KindIcon kind={k} size={16} />
          {catalog[k].name}
          <button type="button" onClick={() => onRemove(k)} aria-label={`Remove ${catalog[k].name}`}>
            <X size={15} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Several services of one cloud side by side. The full list opens in a side panel, one kind of service at a time. */
function Within({ view, go }: { view: View; go: (v: Partial<View>) => void }) {
  const { platform, picked } = view
  const [choosing, setChoosing] = useState(false)
  const [cat, setCat] = useState<string>(byCategory[0].cat)
  const current = PLATFORMS.find((p) => p.id === platform)!
  const full = picked.length >= MAX_PICKS
  const toggle = (k: JobKind) => go({ picked: picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k] })
  const choose = () => {
    if (picked.length > 0) setCat(GCP[picked[0]].category)
    setChoosing(true)
  }
  const count = `${picked.length} of ${MAX_PICKS} picked`
  return (
    <>
      <h2 className="gcp-h2">Compare services within one cloud</h2>
      <p className="gcp-section-lede">Choose a cloud, then up to three of its services to see side by side.</p>
      <div className="cmp-within">
        <ToggleGroup label="Cloud" options={PLATFORMS.map((p) => ({ id: p.id, label: p.name, icon: <PlatformIcon id={p.id} /> }))} on={[platform]} onToggle={(v) => go({ platform: v })} animateSelection="rubber" />
        <div className="cmp-chosen-row">
          <Picked catalog={current.catalog} picked={picked} onRemove={toggle} />
          <button type="button" className="button button-outline" aria-haspopup="dialog" onClick={choose}>
            {full ? <ArrowLeftRight aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {picked.length === 0 ? 'Choose services' : full ? 'Change services' : 'Add a service'}
          </button>
        </div>
      </div>
      <Reports keys={[platform, ...picked.map((k) => `${platform}:${k}`)]} />

      <SidePanel
        title={`${current.name} services`}
        open={choosing}
        onClose={() => setChoosing(false)}
        foot={
          <>
            <button type="button" className="button button-outline" disabled={picked.length === 0} onClick={() => go({ picked: [] })}>
              Clear
            </button>
            <button type="button" className="button button-accent" onClick={() => setChoosing(false)}>
              Done
            </button>
          </>
        }
      >
        <div className="cmp-choose-top">
          <p role="status">{full ? `${count}. Remove one to choose another.` : count}</p>
          <Picked catalog={current.catalog} picked={picked} onRemove={toggle} />
        </div>
        <div className="cmp-toggles" role="group" aria-label="Kind of service">
          {byCategory.map((g) => {
            const n = g.kinds.filter((k) => picked.includes(k)).length
            return (
              <button key={g.cat} type="button" className="chip" aria-pressed={cat === g.cat} onClick={() => setCat(g.cat)}>
                {g.cat}
                {n > 0 && (
                  <span className="chip-count">
                    {n}
                    <span className="visually-hidden"> picked</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <ul className="cmp-options" aria-label={cat}>
          {byCategory
            .find((g) => g.cat === cat)!
            .kinds.map((k) => {
              const on = picked.includes(k)
              return (
                <li key={k}>
                  <button type="button" aria-pressed={on} disabled={full && !on} onClick={() => toggle(k)}>
                    <KindIcon kind={k} size={20} />
                    <span>
                      <strong>{current.catalog[k].name}</strong>
                      <small>{JOB[k]}</small>
                    </span>
                    {on ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
        </ul>
      </SidePanel>

      {picked.length === 0 ? (
        <p className="cmp-empty">Choose at least one service to see it here.</p>
      ) : (
        <AspectView
          caption={`${current.name} services compared`}
          columns={picked.map((k) => ({ key: k, heading: current.catalog[k].name, sub: JOB[k], href: explorerPath(platform, k), more: explorerPage(platform, k), info: current.catalog[k] }))}
        />
      )}
    </>
  )
}

interface ServiceRow {
  id: string
  /** Set when the job can be compared; the rest have a short description only. */
  kind?: JobKind
  icon: ReactNode
  job: string
  cat: string
  also: string
  names: Record<PlatformKey, string>
  /** One sentence on each cloud’s service. */
  about: Record<PlatformKey, string>
}

const ROWS: ServiceRow[] = [
  ...JOB_KINDS.map((k) => ({
    id: k,
    kind: k,
    icon: <KindIcon kind={k} size={20} />,
    job: JOB[k],
    cat: GCP[k].category as string,
    also: ALSO[k] ?? '',
    names: comparedNames(k),
    about: { gcp: inBrief('gcp', k, COMPARED.gcp[k].summary), aws: inBrief('aws', k, COMPARED.aws[k].summary), azure: inBrief('azure', k, COMPARED.azure[k].summary) },
  })),
  ...NOT_YET.map(({ job, cat, also, icon: Icon, names, about }) => ({ id: job, icon: <Icon size={20} strokeWidth={1.8} />, job, cat, also: also ?? '', names, about })),
]
const ROW_CATS: string[] = [...CATEGORY_ORDER, 'Monitoring', 'DevOps'].filter((c) => ROWS.some((r) => r.cat === c))

/** The words that were searched for, marked where they appear. */
function Marked({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return text
  const parts = text.split(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi'))
  // Splitting on a group leaves the matches at the odd places.
  return parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}

/** Every job as a row of cards: each cloud’s service for it, with a sentence on what it does. */
function AllServices() {
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState<string | null>(null)
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = ROWS.filter((r) => {
    const text = [r.job, r.cat, r.also, ...Object.values(r.names)].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
  const shown = cat ? found.filter((r) => r.cat === cat) : found
  const reset = () => {
    setQuery('')
    setCat(null)
  }
  return (
    <section aria-labelledby="cmp-all-title">
      <h2 id="cmp-all-title" className="gcp-h2">
        Find the same service on another cloud
      </h2>
      <div className="cmp-find">
        <label className="sim-field">
          <span>Search by service or job</span>
          <input type="search" value={query} maxLength={LIMITS.query} onChange={(e) => setQuery(cleanQuery(e.target.value))} placeholder="Lambda, S3, queue, Redis…" />
        </label>
        <div className="cmp-toggles" role="group" aria-label="Kind of service">
          <button type="button" className="chip" aria-pressed={!cat} onClick={() => setCat(null)}>
            All <span className="chip-count">{found.length}</span>
          </button>
          {ROW_CATS.map((c) => {
            const n = found.filter((r) => r.cat === c).length
            return (
              <button key={c} type="button" className="chip" aria-pressed={cat === c} disabled={n === 0 && cat !== c} onClick={() => setCat(cat === c ? null : c)}>
                {c} <span className="chip-count">{n}</span>
              </button>
            )
          })}
        </div>
      </div>
      <p className="visually-hidden" role="status">
        {shown.length === 1 ? '1 job shown' : `${shown.length} jobs shown`}
      </p>
      {shown.length === 0 ? (
        <p className="cmp-empty">
          No service matches{query.trim() && ` “${query.trim()}”`}
          {cat && ` in ${cat}`}.{' '}
          <button type="button" className="text-button" onClick={reset}>
            Show all services
          </button>
        </p>
      ) : (
        ROW_CATS.map((c) => {
          const rows = shown.filter((r) => r.cat === c)
          if (rows.length === 0) return null
          return (
            <section key={c} className="svc-cat" data-cat={c} aria-label={c}>
              <h3 className="svc-cat-title">
                {c} <span className="sim-count">{rows.length}</span>
              </h3>
              {rows.map((r) => (
                <div key={r.id} className="svc-job">
                  <div className="svc-job-head">
                    <h4>
                      <Marked text={r.job} words={words} />
                    </h4>
                    {r.kind ? (
                      <a href={`/compare/jobs/${r.kind}`}>
                        Compare side by side<span className="visually-hidden">: {r.job}</span>
                      </a>
                    ) : (
                      <span>No full comparison yet</span>
                    )}
                  </div>
                  <ul className="svc-cards">
                    {PLATFORMS.map((p) => {
                      const inside = (
                        <>
                          <span className="lib-tile-icon" aria-hidden="true">
                            {r.icon}
                          </span>
                          <span className="lib-tile-text">
                            <span className="sd-tag">{p.name}</span>
                            <span className="lib-tile-name">
                              <Marked text={r.names[p.id]} words={words} />
                            </span>
                            <span className="lib-tile-sum">{r.about[p.id]}</span>
                          </span>
                        </>
                      )
                      return (
                        <li key={p.id}>
                          {r.kind ? (
                            <a className="lib-tile" href={explorerPath(p.id, r.kind) ?? `/compare/jobs/${r.kind}`}>
                              {inside}
                            </a>
                          ) : (
                            <div className="lib-tile">{inside}</div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </section>
          )
        })
      )}
    </section>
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
  const [, , item] = pathParts()
  const open = tab === 'jobs' && item === kind
  const openCost = tab === 'cost' && item === kind
  // A job without prices has nothing here that its comparison does not have, so that page is the one to list.
  useItemSeo(open ? compareSeo(comparedNames(kind)) : openCost ? costSeo(pricedNames(kind), JOB[kind]) : undefined, undefined, openCost && !hasPrice(kind) ? `/compare/jobs/${kind}` : undefined)
  const toggle = (id: PlatformKey) => setShown((list) => (list.includes(id) ? (list.length > 1 ? list.filter((x) => x !== id) : list) : [...list, id]))

  return (
    <article className="compare" aria-labelledby="compare-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Compare</p>
          <h1 id="compare-title">{open ? `${JOB[kind]}: ${comparedNames(kind).aws}, ${comparedNames(kind).azure} and ${comparedNames(kind).gcp}` : openCost ? `${JOB[kind]}: monthly cost on AWS, Azure and Google Cloud` : (tabTitle('compare', tab) ?? 'Compare AWS, Azure and Google Cloud')}</h1>
        </div>
        <PageLead>
          {open
            ? compareLead(comparedNames(kind), JOB[kind], GUIDE[kind])
            : openCost
              ? costLead(pricedNames(kind), COST_NOTES[kind])
              : 'AWS, Azure and Google Cloud offer the same kinds of service under different names. This page matches them by job, such as Amazon Redshift, Fabric Warehouse and BigQuery for a data warehouse. Compare what each one does, when to choose it and what it costs, with a source and a date for every price.'}
        </PageLead>
        <PageMeta>
          Facts come from the cloud explorers, which follow each provider’s documentation and link to it. Prices change and depend on region and usage. The Monthly cost tab shows only prices read from each provider’s own pages and price lists, with the date they were read; check the provider’s pricing page before deciding. Google Cloud, AWS and Azure are trademarks of their owners; pyclan is not affiliated with them.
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

      <TabPanel id={tab}>
        {(tab === 'jobs' || tab === 'cost') && (
          <ItemLayout
            listLabel="Jobs"
            groups={byCategory.map((g) => ({
              id: g.cat,
              label: g.cat,
              items: g.kinds.map((k) => ({ id: k, label: JOB[k], icon: <KindIcon kind={k} size={16} />, meta: tab !== 'cost' ? undefined : isFree(k) ? 'No charge' : hasPrice(k) ? undefined : 'Not priced yet' })),
            }))}
            selected={kind}
            onSelect={(k) => go({ kind: k as JobKind })}
            hrefFor={(k) => pathTo({ ...view, kind: k as JobKind })}
          >
            <div className="cmp-bar-top">
              <h2 className="gcp-h2">{JOB[kind]}</h2>
              <PlatformToggles shown={shown} onToggle={toggle} />
            </div>
            <Reports key={kind} keys={[...shown, ...shown.map((p) => `${p}:${kind}`)]} />
            {tab === 'jobs' ? (
              <>
                <Guidance kind={kind} platforms={platforms} />
                <AspectView
                  caption={`${JOB[kind]} compared across ${platforms.map((p) => p.name).join(', ')}`}
                  columns={platforms.map((p) => ({ key: p.id, heading: p.catalog[kind].name, sub: p.name, href: explorerPath(p.id, kind), more: explorerPage(p.id, kind), info: p.catalog[kind] }))}
                />
              </>
            ) : (
              <>
                {hasPrice(kind) && (
                  <StopSlider
                    label="Requests to your system"
                    className="cmp-traffic"
                    value={requests}
                    stops={TRAFFIC_LEVELS.map((l) => ({ value: l.requests, short: l.short, label: l.label }))}
                    onChange={setRequests}
                  />
                )}
                <CostView kind={kind} platforms={platforms} traffic={{ requests }} />
              </>
            )}
          </ItemLayout>
        )}
        {tab === 'within' && <Within view={view} go={go} />}
        {tab === 'all' && <AllServices />}
      </TabPanel>
    </article>
  )
}
