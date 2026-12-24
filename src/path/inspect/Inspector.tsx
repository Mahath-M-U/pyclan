import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Changed } from '../../motion/Changed'
import { ActiveMark } from '../../motion/Motion'
import { Placeholder } from '../guide/Placeholder'
import type { InspectGroup, InspectRow } from './types'
import './inspector.css'

export interface InspectorProps {
  title: string
  groups: InspectGroup[]
  /** Nothing has run yet: show the placeholder and this sentence. Leave it out once there is something to show. */
  idle?: string
}

const TAG = { new: 'New', changed: 'Changed', gone: 'Gone' } as const

function Row({ row }: { row: InspectRow }) {
  return (
    <div className={`in-row${row.change ? ` is-${row.change}` : ''}${row.tone ? ` tone-${row.tone}` : ''}`}>
      <dt>
        {row.key}
        {row.change && <span className="in-tag">{TAG[row.change]}</span>}
      </dt>
      <dd>
        {row.code ? (
          <code>
            <Changed value={row.value} />
          </code>
        ) : (
          <Changed value={row.value} />
        )}
        {row.note && <span className="in-note">{row.note}</span>}
      </dd>
    </div>
  )
}

/** A whole, split into its parts, with what is left over. The legend says it all in words. */
function Bar({ total, unit, parts }: NonNullable<InspectGroup['bar']>) {
  const used = parts.reduce((n, p) => n + p.value, 0)
  const free = Math.max(0, total - used)
  const amount = (n: number) => `${n.toLocaleString('en-US')} ${unit}`
  return (
    <div className="in-bar">
      <p>
        <Changed value={amount(used)} /> of {amount(total)}
      </p>
      <div className="in-track" aria-hidden="true">
        {parts.map((p, i) => (p.value > 0 ? <i key={p.label} className={`in-part-${i % 6}`} style={{ flexGrow: p.value }} /> : null))}
        {free > 0 && <i className="in-free" style={{ flexGrow: free }} />}
      </div>
      <ul className="in-legend">
        {parts.map((p, i) => (
          <li key={p.label}>
            <i className={`in-part-${i % 6}`} aria-hidden="true" />
            {p.label}
            <span>{p.value.toLocaleString('en-US')}</span>
          </li>
        ))}
        <li>
          <i className="in-free" aria-hidden="true" />
          Free
          <span>{free.toLocaleString('en-US')}</span>
        </li>
      </ul>
    </div>
  )
}

/** The state behind a bench at one moment, one tab for each part of it. */
export function Inspector({ title, groups, idle }: InspectorProps) {
  const uid = useId()
  const [chosen, setChosen] = useState<string>()
  const group = groups.find((g) => g.id === chosen) ?? groups[0]

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = groups.indexOf(group)
    const last = groups.length - 1
    const to = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1
    if (to < 0) return
    e.preventDefault()
    setChosen(groups[to].id)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus()
  }

  return (
    <section className="in bn-panel" aria-labelledby={`${uid}-h`}>
      <div className="bn-head">
        <h3 id={`${uid}-h`}>{title}</h3>
      </div>
      {idle !== undefined || !group ? (
        <Placeholder state="idle" shape="rows" text={idle ?? 'There is nothing to show yet.'} />
      ) : (
        <>
          <div className="sim-tabs in-tabs" role="tablist" aria-label={title} onKeyDown={onKeyDown}>
            {groups.map((g) => {
              const moved = g.rows.filter((r) => r.change).length
              return (
                <button key={g.id} type="button" role="tab" id={`${uid}-t-${g.id}`} className="sim-tab" aria-selected={g === group} aria-controls={`${uid}-p`} tabIndex={g === group ? 0 : -1} onClick={() => setChosen(g.id)}>
                  {g.title}
                  {moved > 0 && (
                    <span className="in-count">
                      {moved}
                      <span className="visually-hidden"> changed</span>
                    </span>
                  )}
                  <ActiveMark on={g === group} group={`${uid}-tabs`} className="tab-mark" />
                </button>
              )
            })}
          </div>
          <div key={group.id} className={chosen === undefined ? 'in-panel' : 'in-panel mo-swap'} role="tabpanel" id={`${uid}-p`} aria-labelledby={`${uid}-t-${group.id}`} tabIndex={0}>
            {group.bar && <Bar {...group.bar} />}
            {group.rows.length ? (
              <dl className="in-rows">
                {group.rows.map((row, i) => (
                  <Row key={`${row.key}-${i}`} row={row} />
                ))}
              </dl>
            ) : (
              <p className="in-empty">{group.empty}</p>
            )}
          </div>
        </>
      )}
    </section>
  )
}
