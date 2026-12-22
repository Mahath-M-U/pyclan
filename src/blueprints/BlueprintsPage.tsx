import { navigate } from '../lib/router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Banknote, ChartColumn, Cloud, Factory, FlaskConical, Headset, Landmark, ShieldCheck, ShoppingCart, Users, Workflow } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DesignLibrary } from '../components/DesignLibrary'
import { PageMeta } from '../components/PageMeta'
import { DESIGN_SPECS } from '../explorer/designSpecs'
import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { ApproachCard } from '../integration/IntegrationPage'
import { approachesFor } from '../integration/data'
import type { Approach, SystemId } from '../integration/data'
import { handFlow, handPattern } from '../lib/handoff'
import { useSubRoute } from '../lib/useSubRoute'
import { CountChip } from '../layout/ItemLayout'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'
import { BLUEPRINTS, INDUSTRIES } from './data'
import type { Blueprint, Industry } from './data'

type Cloud = 'gcp' | 'aws' | 'azure'
const CLOUDS: { id: Cloud; name: string; catalog: Record<Kind, ComponentInfo> }[] = [
  { id: 'gcp', name: 'Google Cloud', catalog: GCP },
  { id: 'aws', name: 'AWS', catalog: AWS },
  { id: 'azure', name: 'Azure', catalog: AZURE },
]

const ERP_LABEL: Record<Blueprint['erp'], string> = { sap: 'SAP', infor: 'Infor LN', both: 'SAP and Infor LN', none: 'No ERP' }

const ERP_FILTERS = (['sap', 'infor', 'both', 'none'] as const).map((id) => ({ id, one: ERP_LABEL[id], many: ERP_LABEL[id] }))

const INDUSTRY_LOOK: Record<Industry, { icon: LucideIcon; color: string }> = {
  'Finance operations': { icon: Banknote, color: 'var(--cat-functions)' },
  'Financial services': { icon: Landmark, color: 'var(--cat-data)' },
  'Sales and commerce': { icon: ShoppingCart, color: 'var(--coral-text)' },
  'Customer service': { icon: Headset, color: 'var(--cat-oop)' },
  'Manufacturing and supply chain': { icon: Factory, color: 'var(--cat-files)' },
  'People and workplace': { icon: Users, color: 'var(--cat-projects)' },
  'Data and analytics': { icon: ChartColumn, color: 'var(--cat-basics)' },
  'Security and identity': { icon: ShieldCheck, color: 'var(--ink-soft)' },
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

/** Integration approaches that fit this blueprint on the chosen cloud. */
function approachesOn(b: Blueprint, cloud: Cloud): Approach[] {
  const pairs = erps(b).flatMap((e) => approachesFor(cloud, e))
  if (b.erp === 'both') pairs.push(...approachesFor('sap', 'infor'))
  const unique = [...new Map(pairs.map((a) => [a.id, a])).values()]
  const listed = unique.filter((a) => b.approaches.includes(a.id))
  return listed.length ? listed : unique
}

export function BlueprintsPage() {
  const [wanted, select] = useSubRoute('blueprints')
  const [cloud, setCloud] = useState<Cloud>('gcp')

  return (
    <article className="gcp sap" aria-labelledby="bp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Design across systems</p>
          <h1 id="bp-title">
            Blueprints <CountChip count={BLUEPRINTS.length} noun="reference designs" />
          </h1>
        </div>
        <PageMeta topic="This section">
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
          tag: b.erp,
          summary: b.outcome,
          icon: industryIcon(b.industry),
          color: INDUSTRY_LOOK[b.industry].color,
          words: `${b.problem} ${b.stages.map((s) => `${s.name} ${s.what}`).join(' ')}`,
        }))}
        categories={INDUSTRIES}
        filters={ERP_FILTERS}
        filterLabel="ERP system"
        listLabel="Blueprints"
        placeholder="invoice, agent, stock, contract…"
        selected={wanted}
        onSelect={(id) => (id ? select(id) : navigate('/blueprints'))}
        detail={(id) => <BlueprintDetail key={id} b={BLUEPRINTS.find((x) => x.id === id)!} cloud={cloud} onCloud={setCloud} />}
      />
    </article>
  )
}

function BlueprintDetail({ b, cloud, onCloud }: { b: Blueprint; cloud: Cloud; onCloud: (c: Cloud) => void }) {
  const platform = CLOUDS.find((c) => c.id === cloud)!
  const approaches = approachesOn(b, cloud)
  const parts = DESIGN_SPECS.filter((d) => b.parts?.includes(d.id))

  const openDesign = (id: string) => {
    handPattern(id)
    navigate(`/${cloud}/simulator`)
  }
  const openFlow = () => {
    if (!b.flow) return
    const swap = (s?: SystemId) => (s === 'gcp' ? cloud : s)
    handFlow({ ...b.flow, from: swap(b.flow.from), to: swap(b.flow.to) })
    navigate('/integration/simulator')
  }

  return (
    <article key={b.id} className="gcp-detail comp-detail bp-detail">
      <div className="item-head">
        <div>
          <p className="sim-inspect-cat">
            {b.industry} · {ERP_LABEL[b.erp]}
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
                Simulate the ERP link
              </button>
            )}
          </div>
        )}
      </div>
      <div className="bp-why">
        <p>
          <strong>Problem:</strong> {b.problem}
        </p>
        <p>
          <strong>Outcome:</strong> {b.outcome}
        </p>
      </div>

      <fieldset className="int-picker bp-clouds">
        <legend>
          <span className="int-picker-label">Run it on</span>
          <span className="int-picker-hint">The cloud platform the stages below use</span>
        </legend>
        <div className="int-options">
          {CLOUDS.map((c) => (
            <button key={c.id} type="button" className="int-option" aria-pressed={cloud === c.id} onClick={() => onCloud(c.id)}>
              <span className="int-option-icon" aria-hidden="true">
                <Cloud size={16} />
              </span>
              <span className="int-option-text">
                <span className="int-option-name">{c.name}</span>
                <span className="int-option-kind">Cloud platform</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <h3 className="gcp-h2">
        How it flows on {platform.name} <CountChip count={b.stages.length} noun="stages" />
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
            Reusable component groups <CountChip count={parts.length} noun="groups" />
          </h3>
          <p>Smaller designs you can use to build this one. Each opens in the {platform.name} simulator.</p>
          <ul className="sd-related">
            {parts.map((d) => (
              <li key={d.id}>
                <button type="button" className="chip" onClick={() => openDesign(d.id)}>
                  {d.title}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="gcp-h2">
        Decisions to make <CountChip count={b.decisions.length} noun="decisions" />
      </h3>
      <dl className="bp-decisions">
        {b.decisions.map((d) => (
          <div key={d.question}>
            <dt>{d.question}</dt>
            <dd>{d.options}</dd>
          </div>
        ))}
      </dl>

      <div className="comp-cols">
        <section>
          <h3 className="gcp-h2">Controls</h3>
          <ul className="sap-list">
            {b.controls.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="gcp-h2">What drives the cost</h3>
          <ul className="sap-list">
            {b.costDrivers.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      </div>

      {approaches.length > 0 && (
        <>
          <h3 className="gcp-h2">
            Connecting {platform.name} and {ERP_LABEL[b.erp]} <CountChip count={approaches.length} noun="approaches" />
          </h3>
          <div className="sap-ideas int-approaches">
            {approaches.map((a) => (
              <ApproachCard key={a.id} a={a} />
            ))}
          </div>
        </>
      )}
    </article>
  )
}
