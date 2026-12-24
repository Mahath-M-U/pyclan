import { ArrowRight, Cable, Check, Globe, KeyRound, Lock, ShieldCheck, Waves } from 'lucide-react'
import { DesignLibrary } from '../components/DesignLibrary'
import { Practices } from '../components/designParts'
import { SubTabs } from '../components/SubTabs'
import { navigate } from '../lib/router'
import { TabPanel } from '../motion/Motion'
import { CONNECT_CATEGORIES, CONNECT_DESIGNS, CONNECT_SIZES, sizeOf } from './connectDesigns'
import type { Connection, ConnectDesign } from './connectDesigns'
import { FLOW_DESIGNS } from './designs'
import { FlowDesigns } from './FlowDesigns'
import { LAYER_ICON, LAYER_SHORT, pathOf } from './layers'
import { planFor } from './plan'
import type { Plan } from './plan'
import { openConnection } from './session'
import { ServiceName } from './ServiceParts'
import { PLATFORMS, serviceOf } from './services'

const infoOf = (name: string) => CONNECT_CATEGORIES.find((c) => c.name === name)!
const platformsOf = (d: ConnectDesign) => [...new Set(d.links.flatMap((l) => [serviceOf(l.from)!.platform, serviceOf(l.to)!.platform]))]

function LinkCard({ c, p }: { c: Connection; p: Plan }) {
  const isPrivate = p.options.network === 'private'
  const keyless = p.options.signIn === 'keyless'
  const adds = p.layers.filter((l) => l.need === 'add')
  return (
    <li className="cd-link">
      <div className="cd-route">
        <ServiceName s={p.from} />
        <span className="cd-wire">
          <span>{c.does}</span>
          <ArrowRight size={16} aria-label="to" />
        </span>
        <ServiceName s={p.to} />
      </div>
      <ol className="cd-layers" aria-label="Layers on the way">
        {pathOf(p).map((l) => {
          const Icon = LAYER_ICON[l.id]
          return (
            <li key={l.id} data-need={l.need} title={`${l.role}: ${l.name}`}>
              <Icon size={14} aria-hidden="true" />
              <span>
                {LAYER_SHORT[l.id]}
                <span className="visually-hidden">: {l.name}</span>
              </span>
            </li>
          )
        })}
      </ol>
      <ul className="cd-facts">
        <li>
          {isPrivate ? <Lock size={14} aria-hidden="true" /> : <Globe size={14} aria-hidden="true" />}
          {isPrivate ? 'Private path' : p.from.platform === p.to.platform ? 'Inside one platform' : 'Internet with TLS'}
        </li>
        <li>
          {keyless ? <ShieldCheck size={14} aria-hidden="true" /> : <KeyRound size={14} aria-hidden="true" />}
          {keyless ? 'No stored secret' : p.layers.find((l) => l.id === 'secret')!.name}
        </li>
        <li>
          <Check size={14} aria-hidden="true" />
          {adds.length} layers to add
        </li>
      </ul>
      <button type="button" className="button button-outline" onClick={() => openConnection(c.from, c.to, c.options)}>
        Open this connection
        <span className="visually-hidden">
          : {p.from.name} to {p.to.name}
        </span>
      </button>
    </li>
  )
}

function Detail({ d, open }: { d: ConnectDesign; open: (id: string) => void }) {
  const info = infoOf(d.category)
  const plans = d.links.map((c) => ({ c, p: planFor(c.from, c.to, c.options)! }))
  const secrets = new Set(plans.filter((x) => x.p.options.signIn === 'key').map((x) => `${x.c.from} ${x.c.to}`)).size
  const teams = [...new Set(plans.flatMap((x) => x.p.layers.filter((l) => l.need === 'add').map((l) => l.owner)))]
  const ends = new Set(d.links.flatMap((c) => [c.from, c.to]))
  const related = CONNECT_DESIGNS.filter((x) => x.id !== d.id && x.links.some((c) => ends.has(c.from) && ends.has(c.to))).slice(0, 4)
  const more = related.length ? related : CONNECT_DESIGNS.filter((x) => x.id !== d.id && x.category === d.category).slice(0, 3)
  return (
    <article className="gcp-detail comp-detail sd-detail" aria-labelledby="sd-detail-title">
      <div className="comp-head" style={{ ['--cat' as string]: info.color }}>
        <span className="comp-icon" aria-hidden="true">
          <info.icon size={20} />
        </span>
        <div>
          <p className="sim-inspect-cat">{d.category}</p>
          <h3 id="sd-detail-title">{d.title}</h3>
        </div>
      </div>
      <p className="gcp-detail-summary">{d.summary}</p>
      <dl className="cd-totals">
        <div>
          <dt>{plans.length === 1 ? 'Connection' : 'Connections'}</dt>
          <dd>{plans.length}</dd>
        </div>
        <div>
          <dt>Platforms</dt>
          <dd>{platformsOf(d).length}</dd>
        </div>
        <div>
          <dt>{secrets === 1 ? 'Secret to rotate' : 'Secrets to rotate'}</dt>
          <dd>{secrets}</dd>
        </div>
        <div>
          <dt>Teams involved</dt>
          <dd>{teams.length}</dd>
        </div>
      </dl>
      <h4>{plans.length === 1 ? 'The connection' : 'The connections'}</h4>
      <ol className="cd-links">
        {plans.map(({ c, p }) => (
          <LinkCard key={c.from + c.to} c={c} p={p} />
        ))}
      </ol>
      <h4>Why it is built this way</h4>
      <p>{d.why}</p>
      <h4>Who has to do something</h4>
      <p>{teams.join(', ')}.</p>
      <Practices title="Good practice" items={d.practices} />
      <h4>{related.length ? 'Designs with the same services' : 'More like this'}</h4>
      <ul className="sd-related">
        {more.map((x) => (
          <li key={x.id}>
            <button type="button" className="chip" onClick={() => open(x.id)}>
              {x.title}
            </button>
          </li>
        ))}
      </ul>
    </article>
  )
}

/** Component-level starter designs: /integration/designs/adk-reads-s3. */
function Connections({ selected }: { selected?: string }) {
  return (
    <DesignLibrary
      items={CONNECT_DESIGNS.map((d) => {
        const info = infoOf(d.category)
        return {
          id: d.id,
          title: d.title,
          category: d.category,
          tag: sizeOf(d),
          groups: platformsOf(d),
          summary: d.summary,
          icon: <info.icon size={20} />,
          color: info.color,
          words: d.links.map((c) => `${serviceOf(c.from)!.name} ${serviceOf(c.to)!.name} ${serviceOf(c.to)!.words ?? ''}`).join(' '),
        }
      })}
      categories={CONNECT_CATEGORIES.map((c) => c.name)}
      filters={CONNECT_SIZES}
      filterLabel="Size"
      groupFilters={PLATFORMS.map((p) => ({ id: p.id, label: p.short }))}
      groupLabel="Platform"
      listLabel="Designs"
      placeholder="ADK, S3, SAP, model…"
      selected={selected ?? ''}
      onSelect={(id) => navigate(id ? `/integration/designs/${id}` : '/integration/designs')}
      detail={(id, open) => <Detail key={id} d={CONNECT_DESIGNS.find((x) => x.id === id)!} open={open} />}
    />
  )
}

const FLOWS = 'flows'

/** Two kinds of design: services joined layer by layer, and data that has to survive an outage. */
export function DesignsTab({ selected }: { selected?: string }) {
  const on = selected === FLOWS ? FLOWS : 'connections'
  return (
    <div className="sub-tabbed">
      <SubTabs
        label="Kinds of design"
        on={on}
        tabs={[
          { id: 'connections', label: 'Connections', href: '/integration/designs', icon: <Cable size={16} aria-hidden="true" />, note: String(CONNECT_DESIGNS.length) },
          { id: FLOWS, label: 'Data flows', href: `/integration/designs/${FLOWS}`, icon: <Waves size={16} aria-hidden="true" />, note: String(FLOW_DESIGNS.length) },
        ]}
      />
      <TabPanel id={on}>
        {on === FLOWS ? <FlowDesigns /> : <Connections selected={selected} />}
      </TabPanel>
    </div>
  )
}
