import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { useCue, useGuide } from '../guide/guide'
import { LABS } from './labs'
import type { Block, Control, LabId, Settings, Value } from './labs'

function Field({ c, value, onChange }: { c: Control; value: Value; onChange: (v: Value) => void }) {
  const guide = `control-${c.key}`
  if (c.type === 'switch') {
    return (
      <label className="lb-field is-switch" data-guide={guide}>
        <input type="checkbox" role="switch" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
        <span>{c.label}</span>
      </label>
    )
  }
  if (c.type === 'range') {
    return (
      <label className="lb-field" data-guide={guide}>
        <span className="lb-label">
          {c.label}
          <output>{c.show ? c.show(value as number) : String(value)}</output>
        </span>
        <input type="range" min={c.min} max={c.max} step={c.step} value={value as number} onChange={(e) => onChange(Number(e.target.value))} />
      </label>
    )
  }
  return (
    <fieldset className="lb-field" data-guide={guide}>
      <legend className="lb-label">{c.label}</legend>
      <div className="lb-options">
        {c.options.map(([v, label]) => (
          <label key={v} className={value === v ? 'is-on' : undefined}>
            <input type="radio" name={guide} checked={value === v} onChange={() => onChange(v)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const part = (share: number) => ({ '--share': `${Math.max(0, Math.min(1, share)) * 100}%` }) as CSSProperties

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case 'stats':
      return (
        <dl className="lb-stats">
          {b.items.map(([label, value, tone]) => (
            <div key={label} className={tone && `is-${tone}`}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )
    case 'bars':
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-bars">
            {b.items.map(([name, share, text, tone], i) => (
              <li key={name + i} className={tone && `is-${tone}`}>
                <span>{name}</span>
                <span className="lb-bar" style={part(share)} aria-hidden="true" />
                <span className="lb-value">{text}</span>
              </li>
            ))}
          </ul>
        </section>
      )
    case 'chips':
      return b.items.length ? (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-chips">
            {b.items.map(([text, sub, tone], i) => (
              <li key={text + i} className={tone && `is-${tone}`}>
                {text}
                {sub && <small>{sub}</small>}
              </li>
            ))}
          </ul>
        </section>
      ) : null
    case 'log':
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-log">
            {b.lines.map(([who, text, tone], i) => (
              <li key={who + text + i} className={tone && `is-${tone}`}>
                <strong>{who}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>
      )
    case 'lanes':
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-lanes">
            {b.rows.map(([name, spans]) => (
              <li key={name}>
                <span>{name}</span>
                <span className="lb-lane">
                  {spans.map(([from, to, label, tone]) => (
                    <span key={from} className={tone && `is-${tone}`} style={{ left: `${(from / b.total) * 100}%`, width: `${((to - from) / b.total) * 100}%` }}>
                      {label}
                    </span>
                  ))}
                  {!spans.length && <em>Not started</em>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )
  }
}

/** A lab: controls on the left, what they lead to on the right. A goal is reached as soon as the result is right. */
export function LabView({ id, goal, on }: { id: LabId; goal: number; on: boolean }) {
  const { before, done, solve } = useGuide()
  const lab = LABS[id]
  const g = lab.goals[goal]
  const [settings, setSettings] = useState<Settings>(() => (before ? g.solution : { ...lab.start, ...g.from }))
  const { blocks } = useMemo(() => lab.run(settings), [lab, settings])
  useCue(on && !(done && !before) ? { target: g.target && `control-${g.target}`, hints: g.hints, above: true } : undefined)
  const change = (key: string, v: Value) => {
    const next = { ...settings, [key]: v }
    setSettings(next)
    if (on && !done && !before && g.test(lab.run(next).facts, next)) solve(g.why)
  }
  return (
    <div className="lb bn-panel">
      <div className="bn-head">
        <h3>{lab.title}</h3>
        <span>A small model, not a real product</span>
      </div>
      <div className="lb-body">
        <form className="lb-controls" onSubmit={(e) => e.preventDefault()} aria-label="Settings">
          {lab.controls.map((c) => (
            <Field key={c.key} c={c} value={settings[c.key]} onChange={(v) => change(c.key, v)} />
          ))}
        </form>
        <div className="lb-result" data-guide="result" data-guide-clear="">
          {blocks.map((b, i) => (
            <BlockView key={b.type + i} b={b} />
          ))}
        </div>
      </div>
    </div>
  )
}
