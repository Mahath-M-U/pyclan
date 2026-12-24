import {
  Archive, ArrowRight, Bolt, CheckCircle2, CircleDollarSign, Cloud, Cpu, Database,
  ExternalLink, Flame, Gauge, Globe, HardDrive, Layers, LayoutGrid, ListOrdered,
  MapPin, MemoryStick, Network, Percent, Scale, Server, Settings2,
  ShieldCheck, Snowflake, Table2, Timer, TriangleAlert, Upload, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { ToggleGroup } from '../components/ToggleGroup'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import { navigate, pathParts, usePath } from '../lib/router'
import { referenceSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { KindIcon } from './KindIcon'
import { usePlatform } from './platform'
import type { Platform } from './platform'
import { SERVICE_TOPICS, topicsByCategory } from './reference'
import type { RefIcon, RefOption, RefTopic, ServiceTopic } from './reference'
import type { Kind } from './types'
import './reference.css'

const ICONS: Record<RefIcon, LucideIcon> = {
  archive: Archive,
  balanced: Scale,
  batch: Layers,
  cold: Snowflake,
  compute: Cpu,
  custom: Settings2,
  dedicated: Server,
  discount: Percent,
  export: Upload,
  fast: Gauge,
  free: CircleDollarSign,
  global: Globe,
  gpu: Cpu,
  hot: Flame,
  interrupt: Timer,
  managed: Cloud,
  memory: MemoryStick,
  network: Network,
  ordered: ListOrdered,
  premium: Bolt,
  region: MapPin,
  replica: Layers,
  secure: ShieldCheck,
  serverless: Zap,
  single: Database,
  steady: Gauge,
  storage: HardDrive,
  web: Globe,
}

type ServiceOption = Omit<RefOption, 'icon'> & { kind: Kind }
type ComparisonOption = RefOption | ServiceOption
type Comparison = Omit<RefTopic, 'options'> & { options: ComparisonOption[] }

function serviceComparison(topic: ServiceTopic, p: Platform): Comparison {
  const services = topic.kinds.map((kind) => p.catalog[kind])
  return {
    id: topic.id,
    kind: topic.kinds[0],
    title: topic.title,
    lede: topic.lede,
    rows: ['Deployment scope', 'Billing model', 'Key configuration decisions'],
    options: services.map((service) => ({
      kind: service.kind,
      name: service.name,
      what: service.summary,
      choose: service.bestFor.join('. '),
      watch: [...service.avoidWhen, ...service.gotchas].join(' '),
      facts: [
        service.scope,
        service.pricingModel,
        service.keyChoices.map((choice) => `${choice.name} — ${choice.detail}`).join(' '),
      ],
    })),
    docs: [...new Map(services.flatMap((service) => service.docs).map((doc) => [doc.url, doc])).values()],
  }
}

function OptionIcon({ option }: { option: ComparisonOption }) {
  if ('kind' in option) return <KindIcon kind={option.kind} size={22} />
  const Icon = ICONS[option.icon]
  return <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
}

function optionCategory(platform: Platform, topic: Comparison, option: ComparisonOption) {
  return platform.catalog['kind' in option ? option.kind : topic.kind].category
}

function ComparisonCards({ topic, platform }: { topic: Comparison; platform: Platform }) {
  return (
    <ul className="ref-option-grid">
      {topic.options.map((option) => (
        <li key={option.name} className="ref-option" data-cat={optionCategory(platform, topic, option)}>
          <div className="ref-option-head">
            <span className="lib-tile-icon"><OptionIcon option={option} /></span>
            <h4>{option.name}</h4>
          </div>
          <p className="ref-description">{option.what}</p>
          <dl className="ref-facts">
            {topic.rows.map((row, i) => (
              <div key={row}>
                <dt>{row}</dt>
                <dd>{option.facts[i]}</dd>
              </div>
            ))}
          </dl>
          <div className="ref-guidance">
            <p><CheckCircle2 size={16} aria-hidden="true" /><strong>When to choose</strong></p>
            <div className="ref-choice">{option.choose}</div>
          </div>
          <div className="ref-guidance ref-tradeoff">
            <p><TriangleAlert size={16} aria-hidden="true" /><strong>Trade-offs</strong></p>
            <span>{option.watch}</span>
          </div>
          {'kind' in option && <a className="ref-learn-link" href={`/${platform.route}/learn/${option.kind}`}>Explore component <ArrowRight size={15} aria-hidden="true" /></a>}
        </li>
      ))}
    </ul>
  )
}

function ComparisonTable({ topic, platform }: { topic: Comparison; platform: Platform }) {
  return (
    <div className="gcp-table-wrap ref-table-wrap" role="region" aria-label={`${topic.title} comparison table`} tabIndex={0}>
      <table className="gcp-table ref-table">
        <thead>
          <tr>
            <th scope="col">Comparison</th>
            {topic.options.map((option) => (
              <th key={option.name} scope="col" data-cat={optionCategory(platform, topic, option)}>
                <span className="ref-table-name">
                  <span className="lib-tile-icon"><OptionIcon option={option} /></span>
                  {option.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            { label: 'Overview', values: topic.options.map((o) => o.what) },
            { label: 'When to choose', values: topic.options.map((o) => o.choose) },
            ...topic.rows.map((label, i) => ({ label, values: topic.options.map((o) => o.facts[i]) })),
            { label: 'Trade-offs', values: topic.options.map((o) => o.watch) },
          ].map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {row.values.map((value, i) => <td key={topic.options[i].name}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ComparisonDetail({ topic, platform, isService }: { topic: Comparison; platform: Platform; isService: boolean }) {
  const [view, setView] = useState<'cards' | 'table'>('cards')
  return (
    <article className="ref-detail" aria-labelledby="ref-detail-title">
      {/* Title, summary and layout switch share one row, so the options start higher. */}
      <div className="ref-detail-heading" data-cat={platform.catalog[topic.kind].category}>
        <span className="lib-tile-icon"><KindIcon kind={topic.kind} size={22} /></span>
        <div>
          <p className="sim-inspect-cat">{isService ? 'Service comparison' : platform.catalog[topic.kind].name}</p>
          <h3 id="ref-detail-title">{topic.title}</h3>
        </div>
        <p className="gcp-section-lede">{topic.lede}</p>
        <div className="ref-toolbar">
          <span className="ref-option-count">{`${topic.options.length} ${isService ? 'components' : 'options'}`}</span>
          <ToggleGroup label="Comparison layout" options={[
            { id: 'cards', label: 'Cards', icon: <LayoutGrid className="layout-cards" size={16} aria-hidden="true" /> },
            { id: 'table', label: 'Table', icon: <Table2 className="layout-table" size={16} aria-hidden="true" /> },
          ]} on={[view]} onToggle={setView} animateSelection="rubber" />
        </div>
      </div>
      {view === 'cards' ? <ComparisonCards topic={topic} platform={platform} /> : <ComparisonTable topic={topic} platform={platform} />}
      {topic.note && <p className="sim-note">{topic.note}</p>}
      <section className="ref-sources" aria-label="Documentation">
        <h4>Official documentation</h4>
        <ul>
          {topic.docs.map((doc) => (
            <li key={doc.url}>
              <a href={doc.url} target="_blank" rel="noreferrer">{doc.label}<ExternalLink size={14} aria-hidden="true" /><span className="visually-hidden"> (opens in a new tab)</span></a>
            </li>
          ))}
        </ul>
      </section>
      {!isService && <a className="ref-learn-link" href={`/${platform.route}/learn/${topic.kind}`}>Learn about {platform.catalog[topic.kind].name} <ArrowRight size={15} aria-hidden="true" /></a>}
    </article>
  )
}

export function Reference() {
  const p = usePlatform()
  usePath()
  const serviceTopics = SERVICE_TOPICS.map((topic) => serviceComparison(topic, p))
  const categoryTopics = topicsByCategory(p.reference, p.catalog, p.categoryOrder)
  const sections = [{ cat: 'Service comparisons', topics: serviceTopics }, ...categoryTopics]
  const topics = sections.flatMap((section) => section.topics)
  const topic = topics.find((t) => t.id === pathParts()[2])
  const groups: LayoutGroup[] = [
    { id: 'start', label: 'Browse', lead: true, items: [{ id: 'all', label: 'All comparisons' }] },
    ...sections.map((section) => ({
      id: section.cat,
      label: section.cat,
      items: section.topics.map((t) => ({ id: t.id, label: t.title, icon: <KindIcon kind={t.kind} size={16} />, meta: `${t.options.length} options` })),
    })),
  ]
  const hrefFor = (id: string) => `/${p.route}/reference${id === 'all' ? '' : `/${id}`}`
  const select = (id: string) => navigate(hrefFor(id))
  useItemSeo(topic && referenceSeo(topic, p.name))

  return (
    <section className="gcp-learn ref-library" aria-labelledby="ref-library-title">
      <h2 id="ref-library-title" className="gcp-h2">
        Component comparisons <CountChip count={topics.length} noun="topics" />
      </h2>
      <ItemLayout listLabel="Comparisons" groups={groups} selected={topic?.id ?? 'all'} onSelect={select} hrefFor={hrefFor}>
        {topic ? <ComparisonDetail topic={topic} platform={p} isService={serviceTopics.includes(topic)} /> : (
          <div className="ref-overview">
            <p className="gcp-section-lede">Compare {p.name} services, then explore their tiers, editions, pricing models and deployment options.</p>
            {sections.map((section) => (
              <section key={section.cat} className="lib-group" aria-label={section.cat}>
                <h3 className="lib-group-title">{section.cat} <span className="sim-count">{section.topics.length}</span></h3>
                <ul className="lib-grid ref-topic-grid">
                  {section.topics.map((t) => (
                    <li key={t.id}>
                      <button type="button" className="lib-tile ref-topic" data-cat={p.catalog[t.kind].category} onClick={() => select(t.id)}>
                        <span className="lib-tile-icon"><KindIcon kind={t.kind} size={22} /></span>
                        <span className="lib-tile-text">
                          <span className="lib-tile-name">{t.title}</span>
                          <span className="lib-tile-sum">{t.lede}</span>
                          <span className="ref-topic-options">{t.options.length} options</span>
                        </span>
                        <ArrowRight className="ref-topic-arrow" size={16} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </ItemLayout>
    </section>
  )
}
