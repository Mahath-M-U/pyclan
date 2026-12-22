import { ActiveMark } from '../motion/Motion'
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP, CATEGORY_ORDER } from '../platforms/gcp/catalog'
import { USER_REPORTS } from '../data/userReports'
import { ASSUMPTIONS, CALCULATORS, driversFor } from '../explorer/pricing'
import type { SimNode } from '../explorer/types'
import { PageMeta } from './PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'

/**
 * Compare cloud services: the same job across Google Cloud, AWS and Azure,
 * or several services of one platform side by side. Everything shown comes
 * from the explorers' catalogues, which link to each provider's documents.
 * What users report is kept in its own section, each with a source and date.
 */

type PlatformId = 'gcp' | 'aws' | 'azure'
const PLATFORMS: { id: PlatformId; name: string; catalog: Record<Kind, ComponentInfo> }[] = [
  { id: 'gcp', name: 'Google Cloud', catalog: GCP },
  { id: 'aws', name: 'AWS', catalog: AWS },
  { id: 'azure', name: 'Azure', catalog: AZURE },
]

/** The kind of job each component does, in words that fit every platform. */
const JOB: Record<Kind, string> = {
  client: 'Users',
  iam: 'Access control',
  lb: 'Load balancer',
  cdn: 'Content delivery network',
  apigw: 'API gateway',
  run: 'Serverless containers',
  functions: 'Functions',
  gke: 'Managed Kubernetes',
  gce: 'Virtual machines',
  storage: 'Object storage',
  sql: 'Relational database',
  firestore: 'Document and key-value database',
  memorystore: 'In-memory cache',
  bigquery: 'Data warehouse and SQL analytics',
  pubsub: 'Events and publish-subscribe',
  tasks: 'Task and message queue',
  workflows: 'Workflow orchestration',
  secret: 'Secrets',
  gemini: 'Generative AI models',
  embeddings: 'Embedding models',
  vectorsearch: 'Vector search',
  agent: 'Agent runtime',
  docai: 'Document extraction',
}

const KINDS = (Object.keys(JOB) as Kind[]).filter((k) => k !== 'client')
const byCategory = CATEGORY_ORDER.map((cat) => ({ cat, kinds: KINDS.filter((k) => GCP[k].category === cat) })).filter((g) => g.kinds.length)

type Mode = 'table' | 'cost' | 'within' | 'all'
const MODES: { id: Mode; label: string }[] = [
  { id: 'table', label: 'By job' },
  { id: 'cost', label: 'Cost' },
  { id: 'within', label: 'Within one platform' },
  { id: 'all', label: 'All services' },
]

/**
 * Jobs that every platform covers but the explorers and simulators do not model
 * yet. Names only: the same job, as each provider names its service.
 */
const NOT_YET: { job: string; gcp: string; aws: string; azure: string }[] = [
  { job: 'Monitoring and logs', gcp: 'Cloud Monitoring and Cloud Logging', aws: 'Amazon CloudWatch', azure: 'Azure Monitor' },
  { job: 'DNS', gcp: 'Cloud DNS', aws: 'Amazon Route 53', azure: 'Azure DNS' },
  { job: 'Private network', gcp: 'Virtual Private Cloud (VPC)', aws: 'Amazon VPC', azure: 'Azure Virtual Network' },
  { job: 'Container images', gcp: 'Artifact Registry', aws: 'Amazon ECR', azure: 'Azure Container Registry' },
  { job: 'Encryption keys', gcp: 'Cloud Key Management Service', aws: 'AWS Key Management Service', azure: 'Azure Key Vault (keys)' },
  { job: 'Sign-in for your app’s users', gcp: 'Identity Platform', aws: 'Amazon Cognito', azure: 'Microsoft Entra External ID' },
  { job: 'Data integration (ETL)', gcp: 'Cloud Data Fusion', aws: 'AWS Glue', azure: 'Azure Data Factory' },
  { job: 'Speech to text', gcp: 'Speech-to-Text', aws: 'Amazon Transcribe', azure: 'Azure AI Speech' },
]

function List({ items }: { items: ReactNode[] }) {
  if (items.length === 0) return <span className="sim-note">None listed</span>
  return (
    <ul className="cmp-cell-list">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  )
}

/** Every aspect of one job, one row per aspect and one column per platform. */
function AspectTable({ kind }: { kind: Kind }) {
  const rows: { label: string; cell: (i: ComponentInfo) => ReactNode }[] = [
    { label: 'Service', cell: (i) => <strong>{i.name}</strong> },
    { label: 'What it is', cell: (i) => i.summary },
    { label: 'Use it for', cell: (i) => <List items={i.bestFor} /> },
    { label: 'Avoid it for', cell: (i) => <List items={i.avoidWhen} /> },
    { label: 'Where it runs', cell: (i) => i.scope },
    { label: 'How it is billed', cell: (i) => i.pricingModel },
    { label: 'Choices to make', cell: (i) => <List items={i.keyChoices.map((c) => c.name)} /> },
    { label: 'Watch out for', cell: (i) => <List items={i.gotchas} /> },
    {
      label: 'Documentation',
      cell: (i) => (
        <List
          items={i.docs.map((d) => (
            <a key={d.url} href={d.url} target="_blank" rel="noreferrer">
              {d.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ))}
        />
      ),
    },
  ]
  return (
    <div className="gcp-table-wrap">
      <table className="gcp-table cmp-aspects">
        <caption className="visually-hidden">{JOB[kind]} compared across Google Cloud, AWS and Azure</caption>
        <thead>
          <tr>
            <th scope="col">Aspect</th>
            {PLATFORMS.map((p) => (
              <th key={p.id} scope="col">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {PLATFORMS.map((p) => (
                <td key={p.id}>{r.cell(p.catalog[kind])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const usd = (n: number) => (n > 0 && n < 0.01 ? 'under $0.01' : `$${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`)
const COST_LEVELS = [10_000, 1_000_000, 30_000_000]

/** Listed prices for one job on each platform, and what a month comes to at a few traffic levels. */
function CostTable({ kind }: { kind: Kind }) {
  const node = { id: 'x', kind, x: 0, y: 0, config: {} } as unknown as SimNode
  return (
    <>
      <div className="cmp-grid cmp-cost-grid">
        {PLATFORMS.map((p) => {
          const drivers = driversFor(p.id, kind)
          const priced = drivers.filter((d) => d.price)
          const complete = drivers.length > 0 && priced.length === drivers.length
          return (
            <article key={p.id} className="cmp-col cmp-cost-card">
              <p className="eyebrow">{p.name}</p>
              <h3>{p.catalog[kind].name}</h3>
              <dl className="cmp-facts">
                <dt>How it is billed</dt>
                <dd>{p.catalog[kind].pricingModel}</dd>
              </dl>
              <h4>Listed prices</h4>
              {priced.length === 0 ? (
                <p className="sim-note">
                  No price recorded here yet. Use the{' '}
                  <a className="sim-doc" href={CALCULATORS[p.id].url} target="_blank" rel="noreferrer">
                    {CALCULATORS[p.id].label}
                  </a>
                  .
                </p>
              ) : (
                <ul className="cmp-cell-list">
                  {priced.map((d) => (
                    <li key={d.id}>
                      <strong>{d.label}:</strong> ${d.price!.usd} per {d.price!.per.toLocaleString('en-US')} {d.price!.unit}, {d.price!.region}.{' '}
                      <span className="sim-note">
                        <a className="sim-doc" href={d.price!.source.url} target="_blank" rel="noreferrer">
                          {d.price!.source.label}
                        </a>
                        , read {d.price!.checked}.{d.price!.note && ` ${d.price!.note}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {priced.length > 0 && (
                <>
                  <h4>Example months{!complete && ' (partial)'}</h4>
                  <table className="cmp-mini">
                    <tbody>
                      {COST_LEVELS.map((r) => {
                        const total = priced.reduce((sum, d) => sum + (d.quantity({ requests: r }, node) / d.price!.per) * d.price!.usd, 0)
                        return (
                          <tr key={r}>
                            <th scope="row">{r.toLocaleString('en-US')} requests</th>
                            <td className="num">{usd(total)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </>
              )}
            </article>
          )
        })}
      </div>
      <details className="cmp-assumptions">
        <summary>How the monthly figures are worked out</summary>
        <ul>
          {ASSUMPTIONS.map((a) => (
            <li key={a}>{a}</li>
          ))}
          <li>Partial means some of the service’s charges have no recorded price, so the real figure is higher.</li>
          <li>Free tiers, discounts, network egress and taxes are left out.</li>
        </ul>
      </details>
    </>
  )
}


function Column({ info, heading, href }: { info: ComponentInfo; heading: string; href?: string }) {
  return (
    <article className="cmp-col">
      <p className="eyebrow">{heading}</p>
      <h3>{info.name}</h3>
      <p className="cmp-summary">{info.summary}</p>
      <dl className="cmp-facts">
        <dt>How it is billed</dt>
        <dd>{info.pricingModel}</dd>
        <dt>Where it runs</dt>
        <dd>{info.scope}</dd>
      </dl>
      <h4>Use it for</h4>
      <ul>
        {info.bestFor.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {info.avoidWhen.length > 0 && (
        <>
          <h4>Avoid it for</h4>
          <ul>
            {info.avoidWhen.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </>
      )}
      {info.keyChoices.length > 0 && (
        <>
          <h4>Choices to make</h4>
          <ul>
            {info.keyChoices.map((c) => (
              <li key={c.name}>
                <strong>{c.name}:</strong> {c.detail}
              </li>
            ))}
          </ul>
        </>
      )}
      {info.gotchas.length > 0 && (
        <>
          <h4>Watch out for</h4>
          <ul>
            {info.gotchas.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </>
      )}
      <h4>Documentation</h4>
      <ul className="cmp-docs">
        {info.docs.map((d) => (
          <li key={d.url}>
            <a href={d.url} target="_blank" rel="noreferrer">
              {d.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      {href && (
        <a className="button button-outline cmp-open" href={href}>
          Open in the explorer
        </a>
      )}
    </article>
  )
}

/**
 * What users report, at the top of the page and folded away with one click.
 * Platform-wide reports always show; reports on one service show when that
 * job is open.
 */
function Reports({ keys }: { keys: string[] }) {
  const reports = USER_REPORTS.filter((r) => r.about.some((a) => keys.includes(a)))
  return (
    <details className="cmp-reports" open>
      <summary>
        <span className="cmp-reports-title">What users report</span>
        <span className="count-chip">{reports.length} reports</span>
        <span className="cmp-reports-hint">Surveys and published experience, kept apart from the documented facts</span>
      </summary>
      {reports.length === 0 ? (
        <p className="sim-note">No sourced reports for this yet. Only reports with a named source and a date are added here.</p>
      ) : (
        <ul className="cmp-report-list">
          {reports.map((r) => (
            <li key={r.id} className="cmp-report">
              <h3>{r.title}</h3>
              {r.figures && (
                <table className="cmp-mini cmp-report-figures">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="visually-hidden">Measure</span>
                      </th>
                      {PLATFORMS.map((p) => (
                        <th key={p.id} scope="col">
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
                          <td key={p.id} className="num">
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
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.source}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
                , {r.date}
              </p>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}

export function ComparePage() {
  const [mode, setMode] = useState<Mode>('table')
  const [kind, setKind] = useState<Kind>('run')
  const [platform, setPlatform] = useState<PlatformId>('gcp')
  const [picked, setPicked] = useState<Kind[]>(['run', 'functions', 'gke'])
  const current = PLATFORMS.find((p) => p.id === platform)!

  const toggle = (k: Kind) =>
    setPicked((list) => (list.includes(k) ? list.filter((x) => x !== k) : list.length >= 3 ? [...list.slice(1), k] : [...list, k]))

  return (
    <article className="compare" aria-labelledby="compare-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Compare</p>
          <h1 id="compare-title">
            Compare cloud services <CountChip count={KINDS.length} noun="jobs" />
          </h1>
        </div>
        <PageMeta topic="This comparison">
          Facts come from the cloud explorers, which follow each provider’s documentation and link to it. Prices change and depend on region and usage. The Cost tab shows only prices read from each provider’s own pages, with the date they were read; check the provider’s pricing page before deciding. Google Cloud, AWS and Azure are trademarks of their owners; pyclan is not affiliated with them.
        </PageMeta>
      </header>


      <nav className="gcp-tabs" aria-label="Comparison type">
        {MODES.map((m) => (
          <button key={m.id} type="button" className="gcp-tab cmp-tab" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
            <ActiveMark on={mode === m.id} group="compare-tabs" className="tab-mark" />
          </button>
        ))}
      </nav>

      <Reports
        keys={
          mode === 'within'
            ? [platform, ...picked.map((k) => `${platform}:${k}`)]
            : [...PLATFORMS.map((p) => p.id), ...PLATFORMS.map((p) => `${p.id}:${kind}`)]
        }
      />

      {(mode === 'table' || mode === 'cost') && (
        <ItemLayout
          listLabel="Jobs"
          groups={byCategory.map((g) => ({ id: g.cat, label: g.cat, items: g.kinds.map((k) => ({ id: k, label: JOB[k] })) }))}
          selected={kind}
          onSelect={(k) => setKind(k as Kind)}
        >
          <h2 className="gcp-h2 cmp-job-title">
            {JOB[kind]}: {mode === 'table' ? 'every aspect' : 'what it costs'}
          </h2>
          {mode === 'table' ? (
            <AspectTable kind={kind} />
          ) : (
            <CostTable kind={kind} />
          )}
        </ItemLayout>
      )}
      {mode === 'table' || mode === 'cost' ? null : mode === 'all' ? (
        <>
          <section aria-labelledby="cmp-map-title">
            <h2 id="cmp-map-title" className="gcp-h2">
              Equivalent services at a glance
            </h2>
            <div className="gcp-table-wrap">
              <table className="gcp-table">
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
                  {KINDS.map((k) => (
                    <tr key={k}>
                      <th scope="row">
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => {
                            setKind(k)
                            setMode('table')
                          }}
                        >
                          {JOB[k]}
                        </button>
                      </th>
                      {PLATFORMS.map((p) => (
                        <td key={p.id}>{p.catalog[k].name}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="cmp-notyet-title">
            <h2 id="cmp-notyet-title" className="gcp-h2">
              Not in the explorers yet <CountChip count={NOT_YET.length} noun="jobs" />
            </h2>
            <p className="gcp-section-lede">The same jobs on each platform, by name only. The explorers and simulators don’t cover them yet.</p>
            <div className="gcp-table-wrap">
              <table className="gcp-table">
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
                  {NOT_YET.map((r) => (
                    <tr key={r.job}>
                      <th scope="row">{r.job}</th>
                      <td>{r.gcp}</td>
                      <td>{r.aws}</td>
                      <td>{r.azure}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="cmp-within-controls">
            <label className="sim-field cmp-picker">
              <span>Platform</span>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as PlatformId)}>
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="cmp-checks">
              <legend>Pick up to three services</legend>
              {byCategory.map((g) => (
                <div key={g.cat} className="cmp-check-group">
                  <p className="sim-inspect-cat">{g.cat}</p>
                  {g.kinds.map((k) => (
                    <label key={k} className="cmp-chip">
                      <input type="checkbox" checked={picked.includes(k)} onChange={() => toggle(k)} />
                      <span>{current.catalog[k].name}</span>
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
          </div>
          {picked.length === 0 ? (
            <p className="sim-note">Pick at least one service.</p>
          ) : (
            <div className="cmp-grid">
              {picked.map((k) => (
                <Column key={k} info={current.catalog[k]} heading={JOB[k]} href={`/${platform}/learn`} />
              ))}
            </div>
          )}
        </>
      )}
    </article>
  )
}
