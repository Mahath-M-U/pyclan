import { Choice } from '../components/Choice'
import { fieldMatters, valueOf } from './types'
import type { FieldDef, ProcessDef, Values } from './types'
import type { RunProcess } from './ProcessMap'

interface ProcessFormProps {
  p: ProcessDef
  run: RunProcess
  values: Values
  onChange: (s: Values) => void
  /** In a challenge: the settings the learner may change. The rest are the facts of the case. */
  editable?: string[]
}

const optionOf = (f: FieldDef, s: Values) => f.options.find(([v]) => v === String(s[f.key]))?.[1] ?? ''

export function ProcessForm({ p, run, values, onChange, editable }: ProcessFormProps) {
  const field = (f: FieldDef) => <Choice key={f.key} label={f.label} value={String(values[f.key])} options={f.options} onChange={(raw) => onChange({ ...values, [f.key]: valueOf(raw, p.usual[f.key]) })} />

  if (editable) {
    const facts = p.fields.filter((f) => !editable.includes(f.key) && values[f.key] !== p.usual[f.key])
    return (
      <div className="pf">
        {facts.length > 0 && (
          <dl className="pf-facts">
            {facts.map((f) => (
              <div key={f.key}>
                <dt>{f.label}</dt>
                <dd>{optionOf(f, values)}</dd>
              </div>
            ))}
          </dl>
        )}
        <fieldset className="pf-group">
          <legend>What you can change</legend>
          {p.fields.filter((f) => editable.includes(f.key)).map(field)}
        </fieldset>
      </div>
    )
  }

  const matters = new Set(p.fields.filter((f) => fieldMatters(p, f, values, run)))
  const rest = p.fields.filter((f) => !matters.has(f))
  return (
    <div className="pf">
      {[...new Set(p.fields.map((f) => f.group))].map((g) => {
        const fields = p.fields.filter((f) => f.group === g && matters.has(f))
        if (!fields.length) return null
        return (
          <fieldset key={g} className="pf-group">
            <legend>{g}</legend>
            {fields.map(field)}
          </fieldset>
        )
      })}
      {rest.length > 0 && (
        <p className="sim-note">
          {rest.length === 1 ? 'One more condition makes' : `${rest.length} more conditions make`} no difference with these choices, so {rest.length === 1 ? 'it is' : 'they are'} not shown: {rest.map((f) => f.label.toLowerCase()).join(', ')}.
        </p>
      )}
    </div>
  )
}
