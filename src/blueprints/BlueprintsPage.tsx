import { navigate } from '../lib/router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Banknote, BookOpen, Building2, Calculator, ChartColumn, Cloud, Coins, Combine, Factory, FlaskConical, Headset, HeartPulse, Landmark, Network, PackagePlus, Receipt, Server, ShieldCheck, ShoppingCart, Users, Warehouse, Workflow, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PlatformIcon } from '../components/PlatformIcon'
import { DesignLibrary } from '../components/DesignLibrary'
import type { PlatformModule } from '../components/moduleData'
import { PageActions } from '../components/PageActions'
import { PageLead } from '../components/PageLead'
import { PageTitle } from '../components/PageTitle'
import { PageMeta } from '../components/PageMeta'
import { ToggleGroup } from '../components/ToggleGroup'
import { DESIGN_SPECS } from '../explorer/designSpecs'
import type { ComponentInfo } from '../explorer/platform'
import type { DocLink, Kind } from '../explorer/types'
import { INFOR_MODULES } from '../infor/modules'
import { ApproachCard } from '../integration/IntegrationPage'
import { APPROACHES, approachesFor } from '../integration/data'
import type { Approach, SystemId } from '../integration/data'
import { handFlow, handPattern } from '../lib/handoff'
import { useSubRoute } from '../lib/useSubRoute'
import { CountChip } from '../layout/ItemLayout'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'
import { SAP_MODULES } from '../sap/modules'
import { blueprintSeo } from '../seo/itemSeo'
import { blueprintLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { BLUEPRINTS, INDUSTRIES } from './data'
import type { Blueprint, Industry } from './data'
import { FlowDiagram } from './FlowDiagram'
import { blueprintsMarkdown } from './markdown'

type Cloud = 'gcp' | 'aws' | 'azure'
const CLOUDS: { id: Cloud; name: string; catalog: Record<Kind, ComponentInfo> }[] = [
  { id: 'gcp', name: 'Google Cloud', catalog: GCP },
  { id: 'aws', name: 'AWS', catalog: AWS },
  { id: 'azure', name: 'Azure', catalog: AZURE },
]

const ERP_LABEL: Record<Blueprint['erp'], string> = { sap: 'SAP', infor: 'Infor LN', both: 'SAP and Infor LN', none: 'No ERP' }

/** The systems a blueprint runs on. Those without an ERP either link clouds or stay in one. */
type System = 'sap' | 'infor' | 'both' | 'clouds' | 'cloud'
const SYSTEM_LABEL: Record<System, string> = { sap: 'SAP', infor: 'Infor LN', both: 'SAP and Infor LN', clouds: 'Several clouds', cloud: 'One cloud, no ERP' }
const SYSTEM_ICON: Record<System, LucideIcon> = { sap: Building2, infor: Factory, both: Combine, clouds: Network, cloud: Cloud }
const SYSTEM_FILTERS = (Object.keys(SYSTEM_LABEL) as System[]).map((id) => {
  const Icon = SYSTEM_ICON[id]
  return { id, one: SYSTEM_LABEL[id], many: SYSTEM_LABEL[id], icon: <Icon size={15} strokeWidth={1.8} /> }
})

function systemOf(b: Blueprint): System {
  if (b.erp !== 'none') return b.erp
  return b.industry === 'Between clouds' ? 'clouds' : 'cloud'
}

/** What a blueprint is built with, read from the parts in its stages. */
const BUILT_WITH: { id: string; label: string; kinds: Kind[] }[] = [
  { id: 'ai', label: 'AI models and agents', kinds: ['gemini', 'agent'] },
  { id: 'search', label: 'Search by meaning', kinds: ['vectorsearch'] },
  { id: 'documents', label: 'Document reading', kinds: ['docai'] },
  { id: 'events', label: 'Events', kinds: ['pubsub'] },
  { id: 'queues', label: 'Queues', kinds: ['tasks'] },
  { id: 'workflows', label: 'Workflows', kinds: ['workflows'] },
  { id: 'warehouse', label: 'Data warehouse', kinds: ['bigquery'] },
]

function builtWith(b: Blueprint): string[] {
  return BUILT_WITH.filter((g) => b.stages.some((s) => s.kinds.some((k) => g.kinds.includes(k)))).map((g) => g.id)
}

const INDUSTRY_LOOK: Record<Industry, { icon: LucideIcon; color: string }> = {
  'Invoices and purchasing': { icon: Receipt, color: 'var(--cat-functions)' },
  'Cash, credit and billing': { icon: Banknote, color: 'var(--cat-basics)' },
  'Financial close and reporting': { icon: Calculator, color: 'var(--cat-data)' },
  'Banking and insurance': { icon: Landmark, color: 'var(--cat-oop)' },
  'Sales and ordering': { icon: ShoppingCart, color: 'var(--coral-text)' },
  'Customer service': { icon: Headset, color: 'var(--cat-projects)' },
  'Planning and production': { icon: Factory, color: 'var(--cat-files)' },
  'Warehouse and delivery': { icon: Warehouse, color: 'var(--cat-functions)' },
  'Maintenance and quality': { icon: Wrench, color: 'var(--cat-basics)' },
  'People and workplace': { icon: Users, color: 'var(--cat-data)' },
  'Data and analytics': { icon: ChartColumn, color: 'var(--cat-oop)' },
  'Security and privacy': { icon: ShieldCheck, color: 'var(--coral-text)' },
  'SAP and Infor LN together': { icon: Combine, color: 'var(--cat-projects)' },
  'Between clouds': { icon: Network, color: 'var(--cat-files)' },
  'ERP upgrades and extensions': { icon: PackagePlus, color: 'var(--cat-functions)' },
  'Cloud operations': { icon: Server, color: 'var(--cat-basics)' },
  'Healthcare and public services': { icon: HeartPulse, color: 'var(--cat-data)' },
}

function industryIcon(name: Industry): ReactNode {
  const Icon = INDUSTRY_LOOK[name].icon
  return <Icon size={20} />
}

/** The ERP systems a blueprint touches. */
function erps(b: Blueprint): SystemId[] {
  if (b.erp === 'both') return ['sap', 'infor']
  return b.erp === 'none' ? [] : [b.erp]
}

/** The ERP modules a blueprint touches, with the documentation their explorer links to. */
function modulesOf(b: Blueprint): { system: string; mod: PlatformModule }[] {
  const pick = (system: string, all: PlatformModule[], ids: string[] = []) => ids.map((id) => ({ system, mod: all.find((m) => m.id === id)! }))
  return [...pick('SAP', SAP_MODULES, b.modules?.sap), ...pick('Infor LN', INFOR_MODULES, b.modules?.infor)]
}

/** Integration approaches that fit this blueprint on the chosen cloud: to its ERP, or to another cloud. */
function approachesOn(b: Blueprint, cloud: Cloud): Approach[] {
  const isCloud = (id: string) => CLOUDS.some((c) => c.id === id)
  const crossCloud = APPROACHES.filter((a) => b.approaches.includes(a.id) && a.between.includes(cloud) && a.between.every(isCloud))
  if (crossCloud.length) return crossCloud
  const pairs = erps(b).flatMap((e) => approachesFor(cloud, e))
  if (b.erp === 'both') pairs.push(...approachesFor('sap', 'infor'))
  const unique = [...new Map(pairs.map((a) => [a.id, a])).values()]
  const listed = unique.filter((a) => b.approaches.includes(a.id))
  return listed.length ? listed : unique
}

export function BlueprintsPage() {
  const [wanted, select] = useSubRoute('blueprints')
  const [cloud, setCloud] = useState<Cloud>('gcp')
  const chosen = BLUEPRINTS.find((b) => b.id === wanted)
  const platform = CLOUDS.find((c) => c.id === cloud)!
  useItemSeo(chosen && blueprintSeo(chosen))

  return (
    <article className="gcp sap" aria-labelledby="bp-title">
      <PageActions
        markdownName={`${chosen?.id ?? 'blueprints'}.md`}
        toMarkdown={() => blueprintsMarkdown(chosen ? [chosen] : BLUEPRINTS, platform.name, platform.catalog)}
      />
      <header className="page-head">
        <div>
          <p className="eyebrow">Design across systems</p>
          <PageTitle id="bp-title" count={!chosen && <CountChip count={BLUEPRINTS.length} noun="reference designs" />}>
            {chosen?.title ?? 'Enterprise architecture blueprints'}
          </PageTitle>
        </div>
        <PageLead>
          {chosen
            ? blueprintLead(chosen)
            : 'A blueprint is a reference design for one business problem, such as reading invoices or forecasting demand. Each one shows the problem, the outcome and every stage, with the matching services on Google Cloud, AWS and Azure and the link to SAP or Infor LN. Use it as a starting point for your own design.'}
        </PageLead>
        <PageMeta>
          Each blueprint is a starting point written by pyclan for learning, built from the services and vendor-documented integration routes linked on the cloud and Integration pages. Before using one at work, have your architects, security team and, where money or personal data is involved, compliance and legal review it. The idea of task-focused reference designs comes from{' '}
        <a href="https://build.nvidia.com/blueprints" target="_blank" rel="noreferrer">
          NVIDIA’s AI Blueprints
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        ; none of their content is used here.
        </PageMeta>
      </header>


      <DesignLibrary
        items={BLUEPRINTS.map((b) => ({
          id: b.id,
          title: b.title,
          category: b.industry,
          tag: systemOf(b),
          groups: builtWith(b),
          summary: b.outcome,
          icon: industryIcon(b.industry),
          color: INDUSTRY_LOOK[b.industry].color,
          words: `${b.problem} ${b.stages.map((s) => `${s.name} ${s.what}`).join(' ')}`,
        }))}
        categories={INDUSTRIES}
        filters={SYSTEM_FILTERS}
        filterLabel="System"
        groupFilters={BUILT_WITH}
        groupLabel="Built with"
        listLabel="Blueprints"
        placeholder="invoice, agent, stock, contract…"
        selected={wanted}
        onSelect={(id) => (id ? select(id) : navigate('/blueprints'))}
        detail={(id) => <BlueprintDetail key={id} b={BLUEPRINTS.find((x) => x.id === id)!} cloud={cloud} onCloud={setCloud} />}
      />
    </article>
  )
}

function DocLinkView({ doc }: { doc: DocLink }) {
  return (
    <a className="sim-doc" href={doc.url} target="_blank" rel="noreferrer">
      {doc.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

function BlueprintDetail({ b, cloud, onCloud }: { b: Blueprint; cloud: Cloud; onCloud: (c: Cloud) => void }) {
  const platform = CLOUDS.find((c) => c.id === cloud)!
  const approaches = approachesOn(b, cloud)
  const modules = modulesOf(b)
  const parts = DESIGN_SPECS.filter((d) => b.parts?.includes(d.id))

  const openDesign = (id: string) => {
    handPattern(id)
    navigate(`/${cloud}/simulator`)
  }
  const openFlow = () => {
    if (!b.flow) return
    const swap = (s?: SystemId | 'other') => (s === 'gcp' ? cloud : s)
    const to = swap(b.flow.to)
    const from = swap(b.flow.from)
    // Between two clouds, the other end must stay a different one.
    handFlow({ ...b.flow, from: from === to ? CLOUDS.find((c) => c.id !== to)!.id : from, to })
    navigate('/integration/simulator')
  }

  return (
    <article key={b.id} className="gcp-detail comp-detail bp-detail">
      <div className="item-head">
        <div>
          <p className="sim-inspect-cat">
            {b.industry} · {SYSTEM_LABEL[systemOf(b)]}
          </p>
          <h2 className="skill-title">{b.title}</h2>
        </div>
        {(b.pattern || b.flow) && (
          <div className="bp-actions">
            {b.pattern && (
              <button type="button" className="button button-accent" onClick={() => openDesign(b.pattern!)}>
                <FlaskConical aria-hidden="true" />
                Simulate on {platform.name}
              </button>
            )}
            {b.flow && (
              <button type="button" className="button button-outline" onClick={openFlow}>
                <Workflow aria-hidden="true" />
                {b.erp === 'none' ? 'Simulate the cloud link' : 'Simulate the ERP link'}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="bp-why">
        <p>
          <strong>Problem</strong> {b.problem}
        </p>
        {!blueprintLead(b).includes(b.outcome) && (
          <p>
            <strong>Outcome</strong> {b.outcome}
          </p>
        )}
      </div>

      <div className="bp-diagram-head">
        <h3 className="gcp-h2">How it flows on {platform.name}</h3>
        <ToggleGroup label="Run it on" options={CLOUDS.map((c) => ({ id: c.id, label: c.name, icon: <PlatformIcon id={c.id} /> }))} on={[cloud]} onToggle={onCloud} animateSelection="rubber" />
      </div>
      <FlowDiagram b={b} cloud={cloud} platformName={platform.name} catalog={platform.catalog} />

      <h3 className="gcp-h2">
        Step by step <CountChip count={b.stages.length} noun="stages" />
      </h3>
      <ol className="bp-flow">
        {b.stages.map((s, i) => (
          <li key={s.name} className="bp-stage">
            <span className="bp-step" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <p className="bp-stage-name">{s.name}</p>
              <p className="bp-parts">
                {[...s.kinds.map((k) => platform.catalog[k].name), ...(s.other ?? [])].join(' · ')}
              </p>
              <p>{s.what}</p>
            </div>
          </li>
        ))}
      </ol>

      {b.pattern && <p className="sim-note">Simulate on {platform.name} opens the closest starter design. Its Traffic, cost and review tab prices it with dated, sourced prices.</p>}

      {parts.length > 0 && (
        <>
          <h3 className="gcp-h2">
            Reusable component groups <CountChip count={parts.length} noun={parts.length === 1 ? 'group' : 'groups'} />
          </h3>
          <p>Smaller designs you can use to build this one. Each opens in the {platform.name} simulator.</p>
          <ul className="bp-cards">
            {parts.map((d) => (
              <li key={d.id}>
                <button type="button" className="bp-card bp-part" onClick={() => openDesign(d.id)}>
                  <strong>{d.title}</strong>
                  <span>{d.summary.replace(/\{(\w+)\}/g, (_, k: string) => platform.catalog[k as Kind].name)}</span>
                  <span className="bp-part-open">
                    Open in the simulator <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {modules.length > 0 && (
        <>
          <h3 className="gcp-h2">
            ERP modules involved <CountChip count={modules.length} noun={modules.length === 1 ? 'module' : 'modules'} />
          </h3>
          <dl className="bp-cards">
            {modules.map(({ system, mod }) => (
              <div key={`${system}-${mod.id}`} className="bp-card">
                <dt>
                  {/^(SAP|Infor) /.test(mod.name) ? mod.name : `${system}: ${mod.name}`}
                </dt>
                <dd>
                  {mod.connects} <DocLinkView doc={mod.doc} />
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <h3 className="gcp-h2">
        Decisions to make <CountChip count={b.decisions.length} noun="decisions" />
      </h3>
      <dl className="bp-cards">
        {b.decisions.map((d) => (
          <div key={d.question} className="bp-card">
            <dt>{d.question}</dt>
            <dd>{d.options}</dd>
          </div>
        ))}
      </dl>

      <div className="comp-cols">
        <section>
          <h3 className="gcp-h2">Controls</h3>
          <ul className="bp-points">
            {b.controls.map((c) => (
              <li key={c}>
                <ShieldCheck size={16} aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="gcp-h2">What drives the cost</h3>
          <ul className="bp-points is-cost">
            {b.costDrivers.map((c) => (
              <li key={c}>
                <Coins size={16} aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {approaches.length > 0 && (
        <>
          <h3 className="gcp-h2">
            {approaches.every((a) => a.between.includes('sap') || a.between.includes('infor')) ? `Connecting ${platform.name}${b.erp === 'both' ? ', ' : ' and '}${ERP_LABEL[b.erp]}` : `Connecting ${platform.name} and other clouds`} <CountChip count={approaches.length} noun={approaches.length === 1 ? 'approach' : 'approaches'} />
          </h3>
          <div className="sap-ideas int-approaches">
            {approaches.map((a) => (
              <ApproachCard key={a.id} a={a} />
            ))}
          </div>
        </>
      )}

      {b.guides && (
        <>
          <h3 className="gcp-h2">
            Guidance it follows <CountChip count={b.guides.length} noun={b.guides.length === 1 ? 'source' : 'sources'} />
          </h3>
          <ul className="bp-points is-guide">
            {b.guides.map((g) => (
              <li key={g.url}>
                <BookOpen size={16} aria-hidden="true" />
                <DocLinkView doc={g} />
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  )
}
