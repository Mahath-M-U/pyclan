import { ProcessDesigns } from '../components/ProcessDesigns'
import { changedSettings } from '../lib/settings'
import { approachesFor, styleOf, systemName } from './data'
import { FLOW_DESIGNS, FLOW_DESIGN_CATEGORIES, FLOW_SIZES } from './designs'
import { DEFAULT_FLOW, runFlow } from './engine'
import type { FlowSettings } from './engine'
import { FIELDS } from './fields'
import { openSimulator } from './session'
import { Source } from './shared'

/** What a design's flow does, with what the review still finds. */
function describeFlow(s: FlowSettings) {
  const r = runFlow(s)
  const open = r.findings.filter((f) => f.level !== 'good').map((f) => f.title.toLowerCase())
  const loss = s.outage ? ` In the outage, ${r.lost.toLocaleString('en-US')} records are lost and ${r.duplicates.toLocaleString('en-US')} could arrive twice.` : ''
  return {
    outcome: `Freshness: ${r.freshness.toLowerCase()}.${loss} ${open.length ? `The review still finds: ${open.join(', ')}.` : 'The review finds nothing to fix.'}`,
    steps: r.steps.map((what) => ({ what })),
    settings: [
      `${systemName(s.from)} to ${systemName(s.to)}`,
      ...FIELDS.filter((f) => f.key === 'style' || f.key === 'volume' || (f.key === 'schedule' && s.style === 'batch')).map((f) => f.options.find(([v]) => v === String(s[f.key]))![1] + (f.key === 'volume' ? ' records a day' : '')),
      ...changedSettings(
        FIELDS.filter((f) => !['from', 'to', 'style', 'volume', 'schedule'].includes(f.key)),
        s,
        DEFAULT_FLOW,
      ),
    ],
  }
}

/** Vendor-documented ways to build a design's flow: its own style, or an integration platform. */
function DocumentedWays({ s }: { s: FlowSettings }) {
  const ways = (s.from === 'other' || s.to === 'other' ? [] : approachesFor(s.from, s.to)).filter((a) => a.style === s.style || a.style === 'ipaas')
  if (!ways.length) return null
  return (
    <>
      <h4>Documented ways to build it</h4>
      <ul>
        {ways.map((a) => (
          <li key={a.id}>
            {a.name} ({styleOf(a.style).name.toLowerCase()}) <Source a={a.source} />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Data flows to start from: what moves, how often, and what an outage does to it. */
export function FlowDesigns() {
  return <ProcessDesigns designs={FLOW_DESIGNS} categories={FLOW_DESIGN_CATEGORIES} sizes={FLOW_SIZES} placeholder="queue, SAP, nightly, outage…" run={describeFlow} extra={(d) => <DocumentedWays s={d.start} />} onSimulate={(d) => openSimulator(d.start, d)} />
}
