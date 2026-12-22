import { useState } from 'react'
import { ToggleGroup } from '../components/ToggleGroup'
import { CountChip } from '../layout/ItemLayout'
import { TabIcon } from '../layout/TabIcon'
import { Reveal } from '../motion/Motion'
import { GCP_PRACTICES, approachesFor, styleOf } from './data'
import type { Approach, StyleId, SystemId } from './data'
import { DEFAULT_FLOW } from './engine'
import type { FlowSettings } from './engine'
import { secured } from './fields'
import { openSimulator, session } from './session'
import { PlatformMatrix } from './PlatformMatrix'
import { platformOf } from './services'
import type { PlatformId } from './services'
import { Source } from './shared'

const SHORT: Record<StyleId, string> = { api: 'API calls', events: 'Events', cdc: 'Change capture', batch: 'Batch files', ipaas: 'Integration platform', identity: 'Identity', query: 'Query in place' }
/** How old the data is, in a few words, from each style's own page. */
const PACE: Record<StyleId, string> = { api: 'Immediate', events: 'Seconds', cdc: 'Near real time to minutes', batch: 'Hours to a day', ipaas: 'Depends on the flow', identity: 'Access, not data', query: 'As fresh as the stored data' }

/** Approaches whose data or calls start in the second system of their pair. */
const REVERSED = ['sts', 'sts-azure', 'pubsub-import-kinesis', 'pubsub-import-eventhubs', 'datasync-azure', 'infor-ion-api', 'infor-gcp-api', 'infor-aws-api', 'infor-azure-api']

/** The simulator settings for an approach, or nothing for styles the simulator does not play. */
function flowFor(a: Approach, from: SystemId, to: SystemId): FlowSettings | undefined {
  if (a.style === 'ipaas' || a.style === 'identity' || a.style === 'query') return undefined
  const [p, q] = a.between
  const other = q === 'any' ? (p === from ? to : from) : q
  return secured(DEFAULT_FLOW, { style: a.style, schedule: 'hourly', ...(REVERSED.includes(a.id) ? { from: other, to: p } : { from: p, to: other }) })
}

function PairApproach({ a, from, to }: { a: Approach; from: SystemId; to: SystemId }) {
  const flow = flowFor(a, from, to)
  return (
    <article className="gcp-pattern pair-card">
      <p className="gcp-pattern-tag">
        <a href={`/integration/styles/${a.style}`}>{styleOf(a.style).name}</a>
        {a.suggestion && ' · pyclan’s suggestion'}
      </p>
      <h3>{a.name}</h3>
      <ul className="pair-facts">
        <li>{a.direction}</li>
        <li>{PACE[a.style]}</li>
      </ul>
      <p>{a.what}</p>
      <details>
        <summary>Details and cost</summary>
        <ul className="gcp-bp">
          {a.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="int-cost">
          <strong>Cost:</strong> {a.cost}
        </p>
      </details>
      <div className="pair-card-foot">
        <Source a={a.source} />
        {flow && (
          <button type="button" className="button button-outline" onClick={() => openSimulator(flow, { title: a.name, tryThis: 'take the target down, then fix what the review finds.' })}>
            <TabIcon id="simulator" />
            Simulate this style
            <span className="visually-hidden">: {a.name}</span>
          </button>
        )}
      </div>
    </article>
  )
}

const isSystem = (id: PlatformId): id is SystemId => id !== 'other'

export function ExplorePairs() {
  const [pair, setPair] = useState<[PlatformId, PlatformId]>(session.platforms)
  const [style, setStyle] = useState<StyleId | 'all'>('all')
  const [from, to] = pair
  const systems: [SystemId, SystemId] | undefined = isSystem(from) && isSystem(to) && from !== to ? [from, to] : undefined
  const all = systems ? approachesFor(...systems) : []
  const styles = [...new Set(all.map((x) => x.style))]
  const list = style === 'all' ? all : all.filter((x) => x.style === style)

  const choose = (a: PlatformId, b: PlatformId) => {
    session.platforms = [a, b]
    setPair([a, b])
    // Another pair may not have the chosen style.
    setStyle('all')
  }

  return (
    <div>
      <h2 className="gcp-h2">Which platform calls which</h2>
      <PlatformMatrix pair={pair} onPair={choose} />

      <section className="pair-main" aria-labelledby="int-pair">
        <h2 id="int-pair" className="gcp-h2">
          Ready-made routes: {platformOf(from).name} and {platformOf(to).name} {all.length > 0 && <CountChip count={all.length} noun="approaches" />}
        </h2>
        {!systems && (
          <p>
            {from === to ? 'Both ends are on one platform, so there is nothing to bridge.' : 'pyclan has no list of ready-made routes for this pair yet.'} Build the connection from its parts in <a href="/integration/connect">Connect and simulate</a>.
          </p>
        )}
        {styles.length > 1 && <ToggleGroup label="Show one style" options={[{ id: 'all', label: 'All styles' }, ...styles.map((id) => ({ id, label: SHORT[id] }))]} on={[style]} onToggle={(id) => setStyle(id)} />}
        {systems && (
          <div className="pair-list">
            {list.map((x) => (
              <Reveal key={`${[...pair].sort().join()}${x.id}`}>
                <PairApproach a={x} from={systems[0]} to={systems[1]} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {(from === 'gcp' || to === 'gcp') && (
        <section aria-labelledby="int-gcp">
          <h2 id="int-gcp" className="gcp-h2">
            Google Cloud practices for any integration <CountChip count={GCP_PRACTICES.length} noun="practices" />
          </h2>
          <ul className="int-practices">
            {GCP_PRACTICES.map((p) => (
              <li key={p.title}>
                <strong>{p.title}:</strong> {p.detail} <Source a={p.source} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
