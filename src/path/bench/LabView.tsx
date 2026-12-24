import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { CircleCheck, CircleDashed, History, Play, Target } from 'lucide-react'
import { useFlowSpeed } from '../../lib/flowSpeed'
import { pageTop, useCue, useGuide, useReducedMotion, useReplay } from '../guide/guide'
import { LABS, READING } from './labs'
import type { Block, Check, Control, Lab, LabGoal, LabId, Outcome, Settings, Value } from './labs'

/** How long a run takes at the speed a lesson usually plays. Long enough to see that something ran. */
const RUN_MS = 600

/** A control's value in the words the control shows. */
function said(c: Control, v: Value): string {
  if (c.type === 'switch') return v ? 'on' : 'off'
  if (c.type === 'range') return c.show ? c.show(v as number) : String(v)
  return c.options.find(([o]) => o === v)?.[1] ?? String(v)
}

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
          <output>{said(c, value)}</output>
        </span>
        <input type="range" min={c.min} max={c.max} step={c.step} value={value as number} aria-valuetext={said(c, value)} onChange={(e) => onChange(Number(e.target.value))} />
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
const order = (i: number) => ({ '--i': i }) as CSSProperties

/** The same block of the run before, to mark what moved. */
const match = (b: Block, before?: Block[]) => before?.find((x) => x.type === b.type && ('label' in x ? x.label : '') === ('label' in b ? b.label : ''))

/** A block of a result. With the run before, what differs from it says so. */
function BlockView({ b, was }: { b: Block; was?: Block }) {
  switch (b.type) {
    case 'stats': {
      const old = was?.type === 'stats' ? new Map(was.items.map(([label, value]) => [label, value])) : undefined
      return (
        <dl className="lb-stats">
          {b.items.map(([label, value, tone]) => {
            const from = old?.get(label)
            const moved = from !== undefined && from !== value
            return (
              <div key={label} className={[tone && `is-${tone}`, moved && 'is-moved'].filter(Boolean).join(' ') || undefined}>
                <dt>{label}</dt>
                <dd>
                  <span className={moved ? 'mo-rise' : undefined}>{value}</span>
                  {moved && <small>was {from}</small>}
                </dd>
              </div>
            )
          })}
        </dl>
      )
    }
    case 'bars': {
      const old = was?.type === 'bars' ? new Map(was.items.map(([name, , text]) => [name, text])) : undefined
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-bars">
            {b.items.map(([name, share, text, tone], i) => {
              const from = old?.get(name)
              // A word added to the same figure, such as "used", shows on its own.
              const moved = from !== undefined && from.split(',')[0] !== text.split(',')[0]
              return (
                <li key={name + i} className={tone && `is-${tone}`} style={order(i)}>
                  <span>{name}</span>
                  <span className="lb-bar" style={part(share)} aria-hidden="true" />
                  <span className="lb-value">
                    {text}
                    {moved && <small>was {from}</small>}
                    {old && from === undefined && <small>new</small>}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )
    }
    case 'chips': {
      // Counted, so that the second of two equal chips is not taken for the first.
      const left = was?.type === 'chips' ? was.items.map(([text, sub]) => `${text}|${sub ?? ''}`) : undefined
      return b.items.length ? (
        <section>
          <h4>
            {b.label}
            {was?.type === 'chips' && was.items.length !== b.items.length && (
              <small>
                {b.items.length} now, {was.items.length} before
              </small>
            )}
          </h4>
          <ul className="lb-chips">
            {b.items.map(([text, sub, tone], i) => {
              const at = left?.indexOf(`${text}|${sub ?? ''}`)
              if (at !== undefined && at >= 0) left!.splice(at, 1)
              return (
                <li key={text + i} className={[tone && `is-${tone}`, at === -1 && 'is-new'].filter(Boolean).join(' ') || undefined}>
                  {text}
                  {sub && <small>{sub}</small>}
                  {at === -1 && <span className="visually-hidden">, new</span>}
                </li>
              )
            })}
          </ul>
        </section>
      ) : null
    }
    case 'log': {
      const old = was?.type === 'log' ? was.lines.map(([who, text]) => `${who}|${text}`) : undefined
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-log">
            {b.lines.map(([who, text, tone], i) => {
              const moved = old !== undefined && !old.includes(`${who}|${text}`)
              return (
                <li key={who + text + i} className={[tone && `is-${tone}`, moved && 'is-moved'].filter(Boolean).join(' ') || undefined}>
                  <strong>{who}</strong>
                  <span>
                    {text}
                    {moved && <em className="lb-mark">Changed</em>}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )
    }
    case 'lanes': {
      const old = was?.type === 'lanes' ? new Map(was.rows.map(([name, spans]) => [name, JSON.stringify(spans)])) : undefined
      return (
        <section>
          <h4>{b.label}</h4>
          <ul className="lb-lanes">
            {b.rows.map(([name, spans], i) => (
              <li key={name} style={order(i)}>
                <span>
                  {name}
                  {old && old.get(name) !== JSON.stringify(spans) && <em className="lb-mark">{old.has(name) ? 'Changed' : 'New'}</em>}
                </span>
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
}

const rows = (b: Block) => (b.type === 'stats' || b.type === 'bars' || b.type === 'chips' ? b.items.length : b.type === 'log' ? Math.min(8, b.lines.length) : b.rows.length)

/** Figures stand across the top of a result. The other blocks share the room under them. */
const figures = (blocks: Block[]) => blocks.filter((b) => b.type === 'stats')
const others = (blocks: Block[]) => blocks.filter((b) => b.type !== 'stats' && rows(b))
const ghosts = (n: number) => Array.from({ length: Math.min(16, n) }, (_, i) => <i key={i} />)

/** The outline of a result: one ghost for each thing the blocks will show, so the page does not jump when they arrive. */
function Ghost({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {figures(blocks).map((b, at) => (
        <div key={at} className="ph-ghost lb-g-stats">
          {ghosts(rows(b))}
        </div>
      ))}
      <div className="lb-cols">
        {others(blocks).map((b, at) => (
          <div key={at} className="lb-g">
            <div className="ph-ghost lb-g-label">
              <i />
            </div>
            <div className={`ph-ghost lb-g-${b.type}`}>{ghosts(rows(b))}</div>
          </div>
        ))}
      </div>
    </>
  )
}

/**
 * How far the goal is: each thing it asks for, where it stands, and what still
 * misses. Before a run it lists what will be checked, in the same places.
 */
function Meter({ goal, checks, shot, waiting }: { goal: LabGoal; checks: Check[]; shot?: Shot; waiting?: 'Running' | 'Paused' }) {
  const run = waiting ? undefined : shot
  const met = !!run && goal.test(run.out.facts, run.settings)
  const missing = run ? checks.filter((c) => !c.ok(run.out.facts, run.settings)).length : 0
  const title = waiting ?? (!run ? 'What a run is checked for' : met ? 'Goal reached' : checks.length === 1 ? 'Not there yet' : `Not there yet: ${missing} of ${checks.length} still ${missing === 1 ? 'misses' : 'miss'}`)
  return (
    <section className={`lb-goal${met ? ' is-met' : ''}${waiting ? ' is-waiting' : run ? '' : ' is-idle'}`} aria-label="Goal">
      <h4>
        {met ? <CircleCheck size={18} className="mo-yes" aria-hidden="true" /> : <Target size={18} aria-hidden="true" />}
        {title}
      </h4>
      <ul>
        {checks.map((c) => {
          const ok = !!run && c.ok(run.out.facts, run.settings)
          const at = run && c.at?.(run.out.facts, run.settings)
          return (
            <li key={c.label} className={!run ? undefined : ok ? 'is-ok' : 'is-miss'}>
              {ok ? <CircleCheck size={15} aria-hidden="true" /> : <CircleDashed size={15} aria-hidden="true" />}
              <span>
                {c.label}
                {run && <span className="visually-hidden">{ok ? ', met' : ', not met'}</span>}
              </span>
              {run ? <b>{c.now(run.out.facts, run.settings)}</b> : <i className="lb-pending" aria-hidden="true" />}
              {c.at && (
                <span className="lb-gauge" aria-hidden="true" style={at ? ({ '--at': Math.max(0, Math.min(1, at[0])), '--limit': `${Math.max(0, Math.min(1, at[1])) * 100}%` } as CSSProperties) : undefined}>
                  {at && <i />}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {checks.some((c) => c.at) && <p>The mark on a bar is the limit.</p>}
    </section>
  )
}

interface Shot {
  settings: Settings
  out: Outcome
}

const same = (a: Settings, b: Settings) => Object.keys(a).every((k) => a[k] === b[k])

/**
 * A lab: controls on the left, what a run of them leads to on the right.
 * Nothing shows until Run is pressed, and a goal is tested on the run.
 */
export function LabView({ id, goal, on }: { id: LabId; goal: number; on: boolean }) {
  const { before, done, paused, usual, solve, busy } = useGuide()
  const [speed] = useFlowSpeed(usual)
  const reduced = useReducedMotion()
  const lab: Lab = LABS[id]
  const g = lab.goals[goal]
  const reading = READING[id]
  const opening = useMemo(() => ({ ...lab.start, ...g.from }), [lab, g])
  const [settings, setSettings] = useState<Settings>(() => (before ? g.solution : opening))
  /** The run on show and the one before it. A task solved earlier opens with its answer run. */
  const [shots, setShots] = useState<{ last?: Shot; prev?: Shot; runs: number }>(() => (before ? { last: { settings: g.solution, out: lab.run(g.solution) }, runs: 0 } : { runs: 0 }))
  /** A run that is under way. `again` is Replay, which shows the same run once more. */
  const [flight, setFlight] = useState<{ settings: Settings; again?: boolean }>()
  /** A slider is held, so the guide does not move its ring away under the finger. */
  const [held, setHeld] = useState(false)
  const verdict = useRef<HTMLDivElement>(null)
  const { last, prev } = shots

  const stale = !!last && !flight && !same(settings, last.settings)
  const fresh = !!last && !stale
  const control = g.target ? `control-${g.target}` : 'run'
  /** Where the guide points: at the control to try, and at Run once something has been changed. */
  const [aim, setAim] = useState(control)
  useCue(on && !(done && !before) ? { target: held ? control : aim, hints: g.hints, above: true } : undefined)

  const start = (again?: boolean) => {
    setFlight({ settings: again && last ? last.settings : settings, again })
  }
  const change = (key: string, v: Value) => {
    const next = { ...settings, [key]: v }
    setSettings(next)
    setAim(same(next, last?.settings ?? opening) ? control : 'run')
  }
  const run = () => {
    start()
    // The goal check stands under Run. When it is out of sight it is brought up, and no further than needed.
    // On a phone Run goes to the top, so that the result shows under it.
    const goalBox = verdict.current?.getBoundingClientRect()
    const button = verdict.current?.parentElement?.querySelector('[data-guide="run"]')?.getBoundingClientRect()
    if (!goalBox || !button) return
    const phone = window.innerWidth <= 760
    const below = goalBox.bottom - window.innerHeight + (phone ? 220 : 16)
    const by = Math.min(phone ? Infinity : below, button.top - pageTop())
    if (below > 0 && by > 0) window.scrollBy({ top: by, behavior: reduced ? 'instant' : 'smooth' })
  }
  useReplay(() => {
    if (last) start(true)
  })

  /** Whether a part of this lab, and the guide above it, are on screen. */
  const inView = (name: string) => {
    const part = verdict.current?.closest('.lb')?.querySelector(`[data-guide="${name}"]`)
    const guide = verdict.current?.closest('.gd-frame')?.querySelector('.gd-card')
    if (!part) return false
    const phone = window.innerWidth <= 760
    return [part, ...(guide && !phone ? [guide] : [])].every((el) => {
      const r = el.getBoundingClientRect()
      return r.top >= pageTop() && r.bottom <= window.innerHeight - (phone ? (guide?.clientHeight ?? 0) + 40 : 24)
    })
  }

  const land = useRef(() => {})
  useEffect(() => {
    land.current = () => {
      if (!flight) return
      const out = lab.run(flight.settings)
      setShots((was) => ({ last: { settings: flight.settings, out }, prev: flight.again ? was.prev : was.last, runs: was.runs + 1 }))
      setFlight(undefined)
      // The guide goes back to the control only where that cannot move the page away from the result.
      if (!flight.again && inView(control)) setAim(control)
      if (on && !flight.again && !done && !before && g.test(out.facts, flight.settings)) solve(g.why)
    }
  })
  useEffect(() => {
    if (!flight || paused) return
    const timer = window.setTimeout(() => land.current(), reduced ? 0 : (RUN_MS * usual) / speed)
    return () => window.clearTimeout(timer)
  }, [flight, paused, reduced, speed, usual])
  // After the goal is reached the lesson goes on by itself, so a further run holds it back until it is over.
  const holds = !!flight && done
  useEffect(() => {
    busy(holds)
    return () => busy(false)
  }, [holds, busy])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.repeat) return
    e.preventDefault()
    run()
  }
  const onPointerDown = (e: PointerEvent) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.type !== 'range') return
    setHeld(true)
    const release = () => {
      setHeld(false)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
  }

  const checks = reading.goals[goal]
  const changes = last && prev ? lab.controls.filter((c) => last.settings[c.key] !== prev.settings[c.key]) : []
  const missing = last ? checks.filter((c) => !c.ok(last.out.facts, last.settings)) : []
  const announce = flight ? (paused ? 'Run paused' : 'Running') : shots.runs && last ? `Run done. ${g.test(last.out.facts, last.settings) ? 'Goal reached.' : `Not there yet: ${missing.map((c) => c.label).join(', ')}.`}` : ''

  return (
    <div className="lb bn-panel" onKeyDown={onKeyDown}>
      <div className="bn-head">
        <h3>{lab.title}</h3>
        <span>A small model, not a real product</span>
      </div>
      <div className="lb-body">
        <div className="lb-side">
          <form
            className="lb-controls"
            aria-label="Settings"
            onSubmit={(e) => {
              e.preventDefault()
              run()
            }}
            onPointerDown={onPointerDown}
          >
            {lab.controls.map((c) => (
              <Field key={c.key} c={c} value={settings[c.key]} onChange={(v) => change(c.key, v)} />
            ))}
            <div className="lb-go">
              <button type="submit" className={`button ${fresh ? 'button-outline' : 'button-accent'}`} data-guide="run" aria-keyshortcuts="Control+Enter Meta+Enter">
                <Play aria-hidden="true" />
                {last ? 'Run again' : 'Run'}
              </button>
              <span aria-hidden="true">Ctrl or Cmd + Enter</span>
            </div>
          </form>
          <div ref={verdict} data-guide-clear="">
            <Meter key={shots.runs} goal={g} checks={checks} shot={last} waiting={flight ? (paused ? 'Paused' : 'Running') : undefined} />
          </div>
        </div>
        <div className={`lb-result${stale ? ' is-stale' : ''}`} data-guide="result" data-guide-clear="" aria-busy={!!flight || undefined} role="region" aria-label="Result">
          {flight ? (
            <div className={`ph lb-ghost is-loading${paused ? ' is-paused' : ''}`}>
              {paused && (
                <div className="ph-say">
                  <p>The run is paused. Press Resume to finish it.</p>
                </div>
              )}
              <Ghost blocks={(last?.out ?? lab.run(opening)).blocks} />
            </div>
          ) : !last ? (
            <div className="ph lb-ghost is-idle">
              <div className="ph-say">
                <p className="ph-title">Nothing has run yet</p>
                <p>Set the controls, then press Run. What happens shows here, and the goal check shows how far you still are.</p>
              </div>
              <div className="lb-ghost-blocks" aria-hidden="true">
                <Ghost blocks={lab.run(opening).blocks} />
              </div>
            </div>
          ) : (
            // A new key for each run, so the blocks come in again.
            <div key={shots.runs} className={`lb-out${shots.runs ? ' is-new mo-list' : ''}`}>
              {stale && (
                <p className="lb-stale lb-wide mo-enter">
                  <History size={16} aria-hidden="true" />
                  <span>
                    <strong>From your last run.</strong> The settings have changed since. Press Run to see what they do.
                  </span>
                </p>
              )}
              <div className="lb-read lb-wide">
                {prev && (
                  <p>
                    <strong>Since the run before</strong>
                    {changes.length
                      ? changes.map((c) => (
                          <span key={c.key} className="lb-change">
                            {c.label}: <s>{said(c, prev.settings[c.key])}</s> <span aria-hidden="true">→</span>
                            <span className="visually-hidden">changed to</span> <b>{said(c, last.settings[c.key])}</b>
                          </span>
                        ))
                      : 'Same settings, so the same result.'}
                  </p>
                )}
                <p>
                  <strong>Why it looks like this</strong>
                  {reading.cause(last.settings, last.out.facts)}
                </p>
              </div>
              {figures(last.out.blocks).map((b, i) => (
                <div key={i} className="lb-wide" style={order(1)}>
                  <BlockView b={b} was={match(b, prev?.out.blocks)} />
                </div>
              ))}
              <div className="lb-cols">
                {others(last.out.blocks).map((b, i) => (
                  <div key={b.type + i} className="lb-block" style={order(i + 2)}>
                    <BlockView b={b} was={match(b, prev?.out.blocks)} />
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="visually-hidden" role="status">
            {announce}
          </p>
        </div>
      </div>
    </div>
  )
}
