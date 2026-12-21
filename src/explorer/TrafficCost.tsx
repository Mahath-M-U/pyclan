import { useState } from 'react'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'
import { ASSUMPTIONS, CALCULATORS, TRAFFIC_LEVELS, billable, driversFor, estimate, peakRps } from './pricing'
import type { PlatformKey, Traffic } from './pricing'
import { reviewDesign } from './review'
import type { Platform } from './platform'
import type { Graph, NodeConfig } from './types'

const NAMES: Record<PlatformKey, { label: string; catalog: typeof GCP }> = {
  gcp: { label: 'Google Cloud', catalog: GCP },
  aws: { label: 'AWS', catalog: AWS },
  azure: { label: 'Azure', catalog: AZURE },
}


const COUNT_UNITS = new Set(['requests', 'reads', 'writes', 'operations', 'calls', 'accesses', 'vCPU-seconds', 'GB-seconds'])
/** Typed prices are per 1,000 for counts and per 1 for sizes and months, so the numbers are easy to type. */
const typedPer = (unit: string) => (COUNT_UNITS.has(unit) ? 1000 : 1)

const usd = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString('en-US')}` : v >= 0.01 ? `$${v.toFixed(2)}` : v > 0 ? '< $0.01' : '$0')
const qty = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? v.toFixed(1) : v.toPrecision(2))

/**
 * Traffic, monthly cost and review for a design. Traffic changes the
 * estimate and the review questions; each component can be priced as its
 * equivalent on another platform, to see how the cost moves.
 */
export function TrafficCost({ platform, graph, traffic, onTraffic, onConfig }: { platform: Platform; graph: Graph; traffic: Traffic; onTraffic: (t: Traffic) => void; onConfig: (id: string, config: Partial<NodeConfig>) => void }) {
  const [typed, setTyped] = useState<Record<string, number | undefined>>({})
  const nodes = billable(graph)

  const rows = nodes.map((n) => {
    const as: PlatformKey = n.config.on ?? (platform.id as PlatformKey)
    const drivers = driversFor(as, n.kind)
    const key = `${n.id}:${as}`
    const scaled: Record<string, number | undefined> = {}
    for (const d of drivers) {
      const v = typed[`${key}:${d.id}`]
      if (v !== undefined) scaled[`${key}:${d.id}`] = v / typedPer(d.unit)
    }
    const lines = estimate(drivers, traffic, n, scaled, key)
    return { n, as, key, lines }
  })
  const all = rows.flatMap((r) => r.lines)
  const total = all.reduce((a, l) => a + (l.usd ?? 0), 0)
  const unpriced = all.filter((l) => l.usd === null).length

  const questions = reviewDesign(platform, graph, traffic)

  return (
    <div className="tc">
      <label className="sim-field">
        <span>Traffic</span>
        <select value={traffic.requests} onChange={(e) => onTraffic({ requests: Number(e.target.value) })}>
          {TRAFFIC_LEVELS.map((l) => (
            <option key={l.requests} value={l.requests}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <p className="sim-note">Peak of about {peakRps(traffic) < 1 ? peakRps(traffic).toFixed(2) : Math.round(peakRps(traffic))} requests a second. Change it to see the estimate and the review questions change.</p>

      <div className="tc-total" aria-live="polite">
        <span>Estimated per month</span>
        <strong>{total === 0 && unpriced > 0 ? 'No prices yet' : usd(total)}</strong>
        {unpriced > 0 && <span className="sim-note">plus {unpriced} line{unpriced === 1 ? '' : 's'} with no price yet</span>}
      </div>

      {rows.length === 0 && <p className="sim-note">Add components to the canvas to estimate their cost.</p>}
      {rows.map(({ n, as, key, lines }) => {
        const sub = lines.reduce((a, l) => a + (l.usd ?? 0), 0)
        return (
          <section key={n.id} className="tc-comp" aria-label={NAMES[as].catalog[n.kind].name}>
            <div className="tc-comp-head">
              <strong>{NAMES[as].catalog[n.kind].name}</strong>
              <span>{lines.some((l) => l.usd !== null) ? usd(sub) : 'No price'}</span>
            </div>
            <label className="tc-swap">
              <span>Plan on</span>
              <select value={as} onChange={(e) => onConfig(n.id, { on: e.target.value === platform.id ? undefined : (e.target.value as PlatformKey) })}>
                {(Object.keys(NAMES) as PlatformKey[]).map((k) => (
                  <option key={k} value={k}>
                    {NAMES[k].label}: {NAMES[k].catalog[n.kind].name}
                  </option>
                ))}
              </select>
            </label>
            {lines.length === 0 && <p className="sim-note">Priced by capacity or plan, not per request. See the {CALCULATORS[as].label}.</p>}
            <ul className="tc-lines">
              {lines.map((l) => {
                const p = l.driver.price
                const field = `${key}:${l.driver.id}`
                return (
                  <li key={l.driver.id}>
                    <span className="tc-line-label">
                      {l.driver.label}: {qty(l.quantity)} {l.driver.unit}
                    </span>
                    <span className="tc-line-usd">{l.usd === null ? 'No price' : usd(l.usd)}</span>
                    {p && typed[field] === undefined ? (
                      <span className="tc-src">
                        ${p.usd} per {p.per.toLocaleString('en-US')} {p.unit}, {p.region}.{' '}
                        <a href={p.source.url} target="_blank" rel="noreferrer">
                          {p.source.label}
                        </a>
                        , read {p.checked}.{p.note ? ` ${p.note}` : ''}
                      </span>
                    ) : (
                      <label className="tc-type">
                        <span>
                          Your price, USD per {typedPer(l.driver.unit).toLocaleString('en-US')} {l.driver.unit} (from the{' '}
                          <a href={CALCULATORS[as].url} target="_blank" rel="noreferrer">
                            {CALCULATORS[as].label}
                          </a>
                          )
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={typed[field] ?? ''}
                          onChange={(e) => setTyped((m) => ({ ...m, [field]: e.target.value === '' ? undefined : Number(e.target.value) }))}
                        />
                      </label>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <details className="tc-assume">
        <summary>How the estimate is worked out</summary>
        <ul>
          {ASSUMPTIONS.map((a) => (
            <li key={a}>{a}</li>
          ))}
          <li>Plan on moves one component to another platform’s equivalent for its price and its layer; the run still follows this platform’s behaviour.</li>
          <li>Prices you type are kept only while this page is open.</li>
        </ul>
      </details>

      <h4 className="tc-review-title">Review: what an architect would ask</h4>
      <p className="sim-note">Fixed rules about this design and traffic, not an AI model.</p>
      <ol className="tc-review">
        {questions.map((q) => (
          <li key={q.question}>
            <span className="sim-step-tag">{q.topic}</span> {q.question}
            <span className="tc-why">{q.why}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
