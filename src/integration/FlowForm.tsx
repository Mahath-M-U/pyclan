import { Files, ListOrdered, RadioTower, Webhook } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { Choice } from '../components/Choice'
import { ActiveMark, Collapse } from '../motion/Motion'
import { FIELDS, fixedSettings, switchText } from './fields'
import type { Switch } from './fields'
import type { FlowSettings } from './engine'
import { RoutePicker } from './shared'

const STYLE_OPTIONS: { id: FlowSettings['style']; label: string; icon: LucideIcon }[] = [
  { id: 'api', label: 'API calls', icon: Webhook },
  { id: 'events', label: 'Events', icon: RadioTower },
  { id: 'cdc', label: 'Change capture', icon: ListOrdered },
  { id: 'batch', label: 'Batch files', icon: Files },
]
const SWITCHES: Switch[] = ['buffer', 'retries', 'idempotent', 'deadLetter', 'outage']

function SwitchRow({ k, s, onChange }: { k: Switch; s: FlowSettings; onChange: (on: boolean) => void }) {
  const t = switchText(k, s)
  const hint = useId()
  return (
    <label className={`switch-row${t.idle ? ' is-idle' : ''}`}>
      <span>
        <span className="switch-label">{t.label}</span>
        <span className="switch-hint" id={hint}>
          {t.hint}
        </span>
      </span>
      <input type="checkbox" role="switch" checked={s[k]} aria-describedby={hint} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
    </label>
  )
}

/** The simulator's settings. In a case, only the ones the reader may change; the fixed ones are listed as text. */
export function FlowForm({ s, onChange, editable, only }: { s: FlowSettings; onChange: (patch: Partial<FlowSettings>) => void; editable?: (keyof FlowSettings)[]; /** Shows just these, where the page has its own controls for the rest. */ only?: (keyof FlowSettings)[] }) {
  const mark = useId()
  const show = (k: keyof FlowSettings) => (!editable || editable.includes(k)) && (!only || only.includes(k))
  const options = (k: keyof FlowSettings) => FIELDS.find((f) => f.key === k)!.options
  const switches = SWITCHES.filter(show)
  return (
    <div className="flow-form">
      {editable && (
        <div className="flow-fixed">
          <p>Fixed in this case</p>
          <ul>
            {fixedSettings(s, editable).map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      {show('from') && show('to') && <RoutePicker from={s.from} to={s.to} onChange={(from, to) => onChange({ from, to })} />}
      {show('style') && (
        <fieldset className="sim-field seg-field">
          <legend>Style</legend>
          <div className="seg seg-styles">
            {STYLE_OPTIONS.map(({ id, label, icon: Icon }) => (
              <label key={id} className={s.style === id ? 'is-on' : ''}>
                <input type="radio" name={mark} checked={s.style === id} onChange={() => onChange({ style: id })} />
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                {label}
                <ActiveMark on={s.style === id} group={mark} className="seg-mark" />
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {show('schedule') && (
        <Collapse open={s.style === 'batch'}>
          <Choice label="Batch schedule" value={s.schedule} options={options('schedule') as ['hourly' | 'daily', string][]} onChange={(schedule) => onChange({ schedule })} />
        </Collapse>
      )}
      {show('volume') && <Choice label="Records a day" value={String(s.volume)} options={options('volume')} onChange={(v) => onChange({ volume: Number(v) as FlowSettings['volume'] })} />}
      {switches.length > 0 && (
        <div className="switches" role="group" aria-label="When something fails">
          <p className="flow-form-title">When something fails</p>
          {switches.map((k) => (
            <SwitchRow key={k} k={k} s={s} onChange={(on) => onChange({ [k]: on })} />
          ))}
        </div>
      )}
      {show('auth') && <Choice label="Identity" value={s.auth} options={[['keys', 'Stored keys'], ['federated', 'Federated']]} onChange={(auth) => onChange({ auth })} />}
      {show('network') && <Choice label="Network" value={s.network} options={options('network') as [FlowSettings['network'], string][]} onChange={(network) => onChange({ network })} />}
    </div>
  )
}
