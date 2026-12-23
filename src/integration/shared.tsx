import { ArrowLeftRight, Building2, Cloud, Factory, Plug, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { SYSTEMS, styleOf } from './data'
import type { Approach, SystemId } from './data'

/** The same icons the site sidebar uses for each system. */
export function SystemIcon({ id, size = 16 }: { id: SystemId | 'other'; size?: number }) {
  const Icon = ({ gcp: Cloud, aws: Cloud, azure: Cloud, sap: Building2, infor: Factory, other: Plug } satisfies Record<SystemId | 'other', LucideIcon>)[id]
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
}

export function Source({ a }: { a: { label: string; url: string } }) {
  return (
    <a className="sim-doc" href={a.url} target="_blank" rel="noreferrer">
      {a.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

export function Caution({ c }: { c: NonNullable<Approach['caution']> }) {
  return (
    <p className="int-caution">
      <TriangleAlert size={16} role="img" aria-label="Warning:" />
      <span>
        {c.text} <Source a={c.doc} />
      </span>
    </p>
  )
}

export function ApproachCard({ a }: { a: Approach }) {
  const style = styleOf(a.style)
  return (
    <article className="gcp-pattern int-card">
      <p className="gcp-pattern-tag">
        {style.name}
        {a.suggestion && ' · pyclan’s suggestion'}
      </p>
      <h3>{a.name}</h3>
      <p className="int-direction">{a.direction}</p>
      <div className="int-card-body">
        <div>
          <p>{a.what}</p>
          {a.caution && <Caution c={a.caution} />}
          <p className="int-cost">
            <strong>Cost:</strong> {a.cost}
          </p>
          <Source a={a.source} />
        </div>
        <ul className="gcp-bp">
          {a.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </article>
  )
}

/** From and To as two dropdowns with a swap button. Choosing the other side's system swaps the two. */
export function RoutePicker({ from, to, onChange }: { from: SystemId | 'other'; to: SystemId | 'other'; onChange: (from: SystemId | 'other', to: SystemId | 'other') => void }) {
  const field = (label: string, value: SystemId | 'other', set: (v: SystemId | 'other') => void) => (
    <label className="int-route-field">
      <span className="int-route-label">{label}</span>
      <SystemIcon id={value} />
      <select value={value} onChange={(e) => set(e.target.value as SystemId)}>
        {SYSTEMS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="int-route" role="group" aria-label="The two systems">
      {field('From', from, (v) => onChange(v, v === to ? from : to))}
      {field('To', to, (v) => onChange(v === from ? to : from, v))}
      <button type="button" className="int-swap int-route-swap" onClick={() => onChange(to, from)} aria-label="Swap the two systems" title="Swap the two systems">
        <ArrowLeftRight size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
