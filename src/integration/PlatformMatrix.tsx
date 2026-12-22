import { useState } from 'react'
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react'
import { planFor } from './plan'
import type { Plan } from './plan'
import { openConnection } from './session'
import { PLATFORMS, SERVICES, platformColor, platformOf } from './services'
import type { PlatformId } from './services'

/** One typical caller and one typical target for each platform. */
const CALLS: Record<PlatformId, string> = { gcp: 'gcp-run', aws: 'aws-functions', azure: 'azure-run', sap: 'sap-s4private', infor: 'infor-ln', other: 'other-onprem' }
const ANSWERS: Record<PlatformId, string> = { gcp: 'gcp-bigquery', aws: 'aws-storage', azure: 'azure-gemini', sap: 'sap-s4cloud', infor: 'infor-ln', other: 'other-snowflake' }
/** Named pairs for the platforms whose typical caller and target are the same service. */
const INSTEAD: Record<string, [string, string]> = { 'infor-infor': ['infor-ln', 'infor-lake'] }

const pairOf = (a: PlatformId, b: PlatformId) => INSTEAD[`${a}-${b}`] ?? ([CALLS[a], ANSWERS[b]] as [string, string])

/** The best sign-in any two services of this pair can have, over every pair that can be joined. */
const SURVEY = Object.fromEntries(
  PLATFORMS.flatMap((a) =>
    PLATFORMS.map((b) => {
      const plans = SERVICES.filter((s) => s.platform === a.id && s.call).flatMap((f) => SERVICES.filter((s) => s.platform === b.id && s.accept && s.id !== f.id).map((t) => planFor(f.id, t.id)!))
      const joined = plans.filter((p) => !p.blocked)
      return [`${a.id}-${b.id}`, { joined: joined.length, keyless: joined.filter((p) => p.options.signIn === 'keyless').length, private: joined.filter((p) => !p.locked.network || p.options.network === 'private').length }]
    }),
  ),
) as Record<string, { joined: number; keyless: number; private: number }>

const trustOf = (p: Plan) => p.layers.find((l) => l.id === 'trust')!

/** Which platform calls which, and what makes the one believe the other. */
export function PlatformMatrix({ pair, onPair }: { pair: [PlatformId, PlatformId]; onPair: (a: PlatformId, b: PlatformId) => void }) {
  const [hot, setHot] = useState<PlatformId>()
  const [a, b] = pair
  const typical = planFor(...pairOf(a, b))!
  const count = SURVEY[`${a}-${b}`]
  return (
    <div className="mx">
      <div className="mx-wrap">
        <table className="mx-table">
          <caption>Rows call, columns answer. Each cell shows how the target comes to believe a typical caller.</caption>
          <thead>
            <tr>
              <td />
              {PLATFORMS.map((q) => (
                <th key={q.id} scope="col" style={platformColor(q.id)} data-hot={hot === q.id || b === q.id || undefined}>
                  <q.icon size={15} aria-hidden="true" />
                  {q.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PLATFORMS.map((p) => (
              <tr key={p.id}>
                <th scope="row" style={platformColor(p.id)} data-hot={a === p.id || undefined}>
                  <p.icon size={15} aria-hidden="true" />
                  {p.short}
                </th>
                {PLATFORMS.map((q) => {
                  const plan = planFor(...pairOf(p.id, q.id))!
                  const keyless = plan.options.signIn === 'keyless'
                  return (
                    <td key={q.id}>
                      <button type="button" className="mx-cell" data-keyless={keyless || undefined} aria-pressed={a === p.id && b === q.id} onMouseEnter={() => setHot(q.id)} onMouseLeave={() => setHot(undefined)} onClick={() => onPair(p.id, q.id)} aria-label={`${p.name} calls ${q.name}: ${trustOf(plan).name}`}>
                        {keyless ? <ShieldCheck size={15} aria-hidden="true" /> : <KeyRound size={15} aria-hidden="true" />}
                        <span>{trustOf(plan).name}</span>
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mx-key">
        <span>
          <ShieldCheck size={15} aria-hidden="true" /> No stored secret needed
        </span>
        <span>
          <KeyRound size={15} aria-hidden="true" /> A stored secret to keep and rotate
        </span>
      </p>
      <div className="mx-now" role="status">
        <p>
          <strong>
            {platformOf(a).name} calls {platformOf(b).name}.
          </strong>{' '}
          pyclan knows {count.joined} service pairs that can be joined directly. {count.keyless === 0 ? 'All of them need a stored secret' : count.keyless === count.joined ? 'None of them needs a stored secret' : `${count.keyless} of them need no stored secret`}, and {count.private === 0 ? 'none has a documented private path here' : count.private === count.joined ? 'every one can use a private path' : `${count.private} can use a private path`}.
        </p>
        <button type="button" className="button button-accent" onClick={() => openConnection(typical.from.id, typical.to.id)}>
          {typical.from.name}
          <ArrowRight size={15} aria-label="to" />
          {typical.to.name}
        </button>
      </div>
    </div>
  )
}
