import { useState } from 'react'
import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP, CATEGORY_ORDER } from '../platforms/gcp/catalog'
import { USER_REPORTS } from '../data/userReports'
import { AiNotice } from './AiNotice'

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

type Mode = 'across' | 'within'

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

function Reports({ keys }: { keys: string[] }) {
  const reports = USER_REPORTS.filter((r) => keys.includes(r.about))
  return (
    <section className="cmp-reports" aria-labelledby="cmp-reports-title">
      <h2 id="cmp-reports-title" className="gcp-h2">
        What users report
      </h2>
      <p className="gcp-section-lede">
        Experiences people have published, kept apart from the documented facts above. Each one names its source and date. They are one person’s or team’s account, not the provider’s statement, and may be out of date.
      </p>
      {reports.length === 0 ? (
        <p className="sim-note">No user reports have been collected for these services yet. Only reports with a named source and a date are added here.</p>
      ) : (
        <ul className="cmp-report-list">
          {reports.map((r) => (
            <li key={r.url + r.summary}>
              <p>{r.summary}</p>
              <p className="sim-note">
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.source}
                </a>
                , {r.date}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ComparePage() {
  const [mode, setMode] = useState<Mode>('across')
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
          <h1 id="compare-title">Compare cloud services</h1>
          <p className="page-lede">
            Put the same job side by side on Google Cloud, AWS and Azure, or compare services within one platform: what each is for, how it is billed, what to avoid and what to watch out for.
          </p>
        </div>
      </header>

      <AiNotice topic="This comparison" />
      <p className="gcp-disclaimer">
        Facts come from the cloud explorers, which follow each provider’s documentation and link to it. Prices change and depend on region and usage, so this page says how each service is billed, not what it costs; check the provider’s pricing page before deciding. Google Cloud, AWS and Azure are trademarks of their owners; pyclan is not affiliated with them.
      </p>

      <nav className="gcp-tabs" aria-label="Comparison type">
        <button type="button" className="gcp-tab cmp-tab" aria-pressed={mode === 'across'} onClick={() => setMode('across')}>
          Across platforms
        </button>
        <button type="button" className="gcp-tab cmp-tab" aria-pressed={mode === 'within'} onClick={() => setMode('within')}>
          Within one platform
        </button>
      </nav>

      {mode === 'across' ? (
        <>
          <label className="sim-field cmp-picker">
            <span>Job to compare</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
              {byCategory.map((g) => (
                <optgroup key={g.cat} label={g.cat}>
                  {g.kinds.map((k) => (
                    <option key={k} value={k}>
                      {JOB[k]}: {PLATFORMS.map((p) => p.catalog[k].name).join(', ')}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="cmp-grid">
            {PLATFORMS.map((p) => (
              <Column key={p.id} info={p.catalog[kind]} heading={p.name} href={`#/${p.id}/learn`} />
            ))}
          </div>
          <Reports keys={PLATFORMS.map((p) => `${p.id}:${kind}`)} />

          <section aria-labelledby="cmp-map-title">
            <h2 id="cmp-map-title" className="gcp-h2">
              Equivalent services at a glance
            </h2>
            <p className="gcp-section-lede">The closest match for each job. Equivalents are rarely identical: read the columns above before assuming one behaves like another.</p>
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
                        <button type="button" className="text-button" onClick={() => setKind(k)}>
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
                <Column key={k} info={current.catalog[k]} heading={JOB[k]} href={`#/${platform}/learn`} />
              ))}
            </div>
          )}
          <Reports keys={picked.map((k) => `${platform}:${k}`)} />
        </>
      )}
    </article>
  )
}
