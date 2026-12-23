import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeftRight, ArrowRight, ChevronDown, Globe, KeyRound, Lock, PencilLine, ScanEye, ShieldCheck, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import { ToggleGroup } from '../components/ToggleGroup'
import { Collapse, Reveal } from '../motion/Motion'
import type { Options, Plan } from './plan'
import { ServiceIcon } from './ServiceParts'
import { ServicePicker } from './ServicePicker'
import { platformColor, platformOf, serviceOf } from './services'
import type { Service } from './services'

function End({ label, s, open, onOpen }: { label: string; s: Service; open: boolean; onOpen: () => void }) {
  return (
    <div className="con-end" style={platformColor(s.platform)}>
      <p className="con-end-label">{label}</p>
      <button type="button" className="con-end-button" aria-expanded={open} onClick={onOpen}>
        <ServiceIcon s={s} size={22} />
        <span>
          <strong>{s.name}</strong>
          <small>{platformOf(s.platform).name}</small>
        </span>
        <span className="con-end-change">
          Change
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </button>
    </div>
  )
}

/** The two ends of a connection, each with a list of every service to choose from. */
export function Ends({ from, to, onChange, children }: { from: Service; to: Service; onChange: (from: string, to: string) => void; /** Shown at the end of the row. */ children?: ReactNode }) {
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const canSwap = !!to.call && !!from.accept
  const pick = (s: Service) => {
    setPicking(null)
    if (picking === 'from') onChange(s.id, to.id)
    else onChange(from.id, s.id)
  }
  return (
    <>
      <section className="con-ends" aria-label="The two services">
        <End label="This calls" s={from} open={picking === 'from'} onOpen={() => setPicking(picking === 'from' ? null : 'from')} />
        <button type="button" className="int-swap con-swap" disabled={!canSwap} title={canSwap ? 'Swap the two' : `${to.call ? from.name : to.name} cannot take the other end`} aria-label="Swap the two services" onClick={() => onChange(to.id, from.id)}>
          <ArrowLeftRight size={16} aria-hidden="true" />
        </button>
        <End label="This answers" s={to} open={picking === 'to'} onOpen={() => setPicking(picking === 'to' ? null : 'to')} />
        {children}
      </section>
      <Collapse open={!!picking}>{picking && <ServicePicker key={picking} end={picking} current={picking === 'from' ? from : to} other={picking === 'from' ? to : from} onPick={pick} onClose={() => setPicking(null)} />}</Collapse>
    </>
  )
}

/** Why two services cannot be joined directly, and the two connections that take its place. */
export function Blocked({ p, onOpen }: { p: Plan; onOpen: (from: string, to: string) => void }) {
  if (!p.blocked) return null
  return (
    <Reveal>
      <section className="con-blocked" aria-labelledby="con-blocked-title">
        <h2 id="con-blocked-title">
          <TriangleAlert size={20} aria-hidden="true" />
          These two need something in between
        </h2>
        <p>{p.blocked.why}</p>
        {p.blocked.via.map(serviceOf).map(
          (v) =>
            v && (
              <div key={v.id} className="con-via">
                <p>
                  Put <strong>{v.name}</strong> between them. That makes two connections:
                </p>
                <button type="button" className="button button-outline" onClick={() => onOpen(p.from.id, v.id)}>
                  {p.from.name}
                  <ArrowRight size={15} aria-label="to" />
                  {v.name}
                </button>
                <button type="button" className="button button-outline" onClick={() => onOpen(v.id, p.to.id)}>
                  {v.name}
                  <ArrowRight size={15} aria-label="to" />
                  {p.to.name}
                </button>
              </div>
            ),
        )}
      </section>
    </Reveal>
  )
}

export function Option({ label, why, children }: { label: string; /** Why some of the choices are locked. */ why?: string; children: ReactNode }) {
  return (
    <div className="con-option">
      <p className="con-option-label">{label}</p>
      {children}
      {why && <p className="con-option-why">{why}</p>}
    </div>
  )
}

/** How the two are joined, in a few words. Opens every choice. */
export function Settings({ main, more, open, onOpen }: { main: string; more: string; open: boolean; onOpen: () => void }) {
  return (
    <div className="con-end con-settings">
      <p className="con-end-label">How they are joined</p>
      <button type="button" className="con-end-button" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
        <SlidersHorizontal size={20} aria-hidden="true" />
        <span>
          <strong>{main}</strong>
          <small>{more}</small>
        </span>
        <span className="con-end-change">Change</span>
      </button>
    </div>
  )
}

/** Network, sign-in and access. Any that this pair decides itself is locked, with the reason under it. */
export function PlanOptions({ p, onChange, accessWhy }: { p: Plan; onChange: (patch: Partial<Options>) => void; accessWhy?: string }) {
  const access = p.locked.access ?? accessWhy
  return (
    <>
      <Option label="Network" why={p.locked.network}>
        <ToggleGroup
          label="Network"
          options={[
            { id: 'internet', label: 'Internet with TLS', icon: <Globe size={15} aria-hidden="true" /> },
            { id: 'private', label: 'Private', icon: <Lock size={15} aria-hidden="true" /> },
          ]}
          on={[p.options.network]}
          onToggle={(network) => onChange({ network })}
          locked={() => p.locked.network}
        />
      </Option>
      <Option label="Sign-in" why={p.locked.signIn}>
        <ToggleGroup
          label="Sign-in"
          options={[
            { id: 'keyless', label: 'No stored secret', icon: <ShieldCheck size={15} aria-hidden="true" /> },
            { id: 'key', label: 'Stored secret', icon: <KeyRound size={15} aria-hidden="true" /> },
          ]}
          on={[p.options.signIn]}
          onToggle={(signIn) => onChange({ signIn })}
          locked={() => p.locked.signIn}
        />
      </Option>
      <Option label="Access" why={access}>
        <ToggleGroup
          label="Access"
          options={[
            { id: 'read', label: p.to.accept!.write ? 'Read' : 'Use', icon: <ScanEye size={15} aria-hidden="true" /> },
            { id: 'write', label: 'Write', icon: <PencilLine size={15} aria-hidden="true" /> },
          ]}
          on={[p.options.access]}
          onToggle={(access) => onChange({ access })}
          locked={() => access}
        />
      </Option>
    </>
  )
}
