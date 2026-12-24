import { ArrowRight, BadgeCheck, Cpu, Database, ExternalLink, Info, Package, Terminal } from 'lucide-react'
import { CodeBlock } from '../components/CodeBlock'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { sdkSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import type { LayoutGroup } from '../layout/items'
import { navigate, pathParts, usePath } from '../lib/router'
import type { DocLink, Kind } from '../explorer/types'
import { KindIcon } from '../explorer/KindIcon'
import type { PlatformSdk, SdkGuide, SdkSetup, SdkStep } from './types'
import '../explorer/reference.css'
import './sdk.css'

/** What the SDK tab needs to know about the explorer it sits in. */
export interface SdkHost {
  /** Path of the tab, without the item: "/gcp/sdk". */
  base: string
  /** Name shown in headings: "Google Cloud". */
  name: string
  sdk: PlatformSdk
  /** The component's display name and its group, for platforms with a catalog. */
  describe?: (kind: string) => { name: string; group: string } | undefined
  /** Category order for grouping the list. */
  groupOrder?: string[]
  /** Draws the component's icon, when the platform has them. */
  icon?: boolean
}

/** A guide's icon: its cloud component's own, or one for the other platforms' products. */
function GuideIcon({ host, kind, size }: { host: SdkHost; kind: string; size: number }) {
  if (host.icon) return <KindIcon kind={kind as Kind} size={size} />
  const Icon = kind === 'hana' ? Database : kind === 'btp' ? Cpu : Package
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

function nameOf(host: SdkHost, guide: SdkGuide) {
  return guide.title ?? host.describe?.(guide.kind)?.name ?? guide.kind
}

function External({ doc }: { doc: DocLink }) {
  return (
    <a href={doc.url} target="_blank" rel="noopener noreferrer">
      {doc.label}
      <ExternalLink size={14} aria-hidden="true" />
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

function Steps({ steps, label }: { steps: (SdkStep | SdkSetup)[]; label: string }) {
  return (
    <ol className="sdk-steps" aria-label={label}>
      {steps.map((step, i) => (
        <li key={step.title} className="sdk-step">
          <span className="sdk-step-num" aria-hidden="true">{i + 1}</span>
          <div className="sdk-step-body">
            <h4>{step.title}</h4>
            <p>{step.body}</p>
            <CodeBlock code={step.code.split('\n')} shell={step.shell} label={step.shell ? 'Terminal' : 'Python'} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function Guide({ host, guide }: { host: SdkHost; guide: SdkGuide }) {
  const name = nameOf(host, guide)
  return (
    <article className="ref-detail sdk-guide" aria-labelledby="sdk-guide-title">
      <div className="ref-detail-heading">
        <span className="lib-tile-icon">
          <GuideIcon host={host} kind={guide.kind} size={24} />
        </span>
        <div>
          <p className="sim-inspect-cat">{host.name} · Python</p>
          <h3 id="sdk-guide-title">{name}</h3>
        </div>
      </div>
      <p className="gcp-section-lede">{guide.summary}</p>
      <ul className="sdk-packages" aria-label="Libraries">
        {guide.packages.map((p) => (
          <li key={p.label}>
            <a href={p.url} target="_blank" rel="noopener noreferrer">
              <Package size={14} aria-hidden="true" />
              <code>{p.label}</code>
              <span className="visually-hidden"> on PyPI (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      {guide.note && (
        <p className="sdk-note">
          <Info size={16} aria-hidden="true" />
          <span>{guide.note}</span>
        </p>
      )}
      <p className="sdk-before">
        Do the <a href={host.base}>steps that every guide shares</a> first: a virtual environment and sign-in.
      </p>
      <Steps steps={guide.steps} label={`Steps for ${name}`} />
      <section className="ref-sources" aria-label="Documentation">
        <h4>Written from the official documentation</h4>
        <ul>
          {guide.docs.map((doc) => (
            <li key={doc.url}><External doc={doc} /></li>
          ))}
        </ul>
        <p className="sdk-checked">
          <BadgeCheck size={15} aria-hidden="true" />
          {host.sdk.checkedWith}
        </p>
      </section>
    </article>
  )
}

function Overview({ host, onOpen }: { host: SdkHost; onOpen: (kind: string) => void }) {
  const { sdk } = host
  return (
    <div className="ref-overview sdk-overview">
      <p className="gcp-section-lede">{sdk.intro}</p>
      <section aria-labelledby="sdk-setup-title">
        <h3 id="sdk-setup-title" className="lib-group-title">
          <Terminal size={16} aria-hidden="true" /> Before any guide
        </h3>
        <Steps steps={sdk.setup} label="Shared set-up steps" />
      </section>
      <section className="lib-group" aria-labelledby="sdk-list-title">
        <h3 id="sdk-list-title" className="lib-group-title">
          Guides <span className="sim-count">{sdk.guides.length}</span>
        </h3>
        <ul className="lib-grid ref-topic-grid">
          {sdk.guides.map((g) => (
            <li key={g.kind}>
              <button type="button" className="lib-tile ref-topic" onClick={() => onOpen(g.kind)}>
                <span className="lib-tile-icon">
                  <GuideIcon host={host} kind={g.kind} size={22} />
                </span>
                <span className="lib-tile-text">
                  <span className="lib-tile-name">{nameOf(host, g)}</span>
                  <span className="lib-tile-sum">{g.summary}</span>
                  <span className="ref-topic-options">{g.packages.map((p) => p.label).join(', ')}</span>
                </span>
                <ArrowRight className="ref-topic-arrow" size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {sdk.gaps.length > 0 && (
        <section className="sdk-gaps" aria-labelledby="sdk-gaps-title">
          <h3 id="sdk-gaps-title" className="lib-group-title">No Python SDK guide</h3>
          <ul>
            {sdk.gaps.map((gap) => (
              <li key={gap.kinds.join()}>
                <strong>{gap.names?.join(', ') ?? gap.kinds.map((k) => host.describe?.(k)?.name ?? k).join(', ')}:</strong> {gap.reason}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** The SDK tab: one guide per component that has a Python library. */
export function SdkPage({ host }: { host: SdkHost }) {
  usePath()
  const { sdk } = host
  const selected = pathParts()[2]
  const guide = sdk.guides.find((g) => g.kind === selected)

  const order = host.groupOrder ?? []
  const groupOf = (g: SdkGuide) => host.describe?.(g.kind)?.group ?? 'Python libraries'
  const labels = [...new Set(sdk.guides.map(groupOf))].sort((a, b) => {
    const ia = order.indexOf(a)
    const ib = order.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  const groups: LayoutGroup[] = [
    { id: 'start', label: 'Start here', lead: true, items: [{ id: 'all', label: 'Set-up and all guides' }] },
    ...labels.map((label) => ({
      id: label,
      label,
      items: sdk.guides.filter((g) => groupOf(g) === label).map((g) => ({ id: g.kind, label: nameOf(host, g), icon: <GuideIcon host={host} kind={g.kind} size={16} /> })),
    })),
  ]
  const hrefFor = (id: string) => (id === 'all' ? host.base : `${host.base}/${id}`)
  const select = (id: string) => navigate(hrefFor(id))
  useItemSeo(guide && sdkSeo(guide, nameOf(host, guide), host.name))

  return (
    <section className="gcp-learn ref-library sdk-library" aria-labelledby="sdk-title">
      <h2 id="sdk-title" className="gcp-h2">
        Python SDK <CountChip count={sdk.guides.length} noun="guides" />
      </h2>
      <ItemLayout listLabel="Guides" groups={groups} selected={guide?.kind ?? 'all'} onSelect={select} hrefFor={hrefFor} skeleton="guide">
        {guide ? <Guide host={host} guide={guide} /> : <Overview host={host} onOpen={select} />}
      </ItemLayout>
    </section>
  )
}
