import { Ban, Check, Info, Maximize2, Minimize2, Minus, Square } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { DiagramArrow } from '../components/DiagramArrow'
import { NODE_H, NODE_W, layoutOf } from './mapLayout'
import { linksOfProcess, pathOfRun, settingsOf } from './types'
import type { EdgeCase, ProcessDef, RunStep, StepStatus, Values } from './types'
import './process.css'

/**
 * A process as a picture: who does the work from top to bottom, progress from
 * left to right. The run is drawn over all the ways the process can go, so
 * what did not happen is visible too.
 */

export type RunProcess = (s: Values) => { steps: RunStep[]; summary: string }

const STATUS: Record<StepStatus, { label: string; icon: LucideIcon }> = {
  done: { label: 'Done', icon: Check },
  info: { label: 'Note', icon: Info },
  blocked: { label: 'Blocked', icon: Ban },
  stopped: { label: 'Stopped', icon: Square },
  skipped: { label: 'Not done', icon: Minus },
}

const LANE_W = 92
/** Text on the picture stays readable; what does not fit is scrolled to. */
const SMALLEST = 0.93

interface ProcessMapProps {
  p: ProcessDef
  run: RunProcess
  /** The run that is drawn. */
  steps: RunStep[]
  /** The open step, or null for the whole run. */
  at?: number | null
  onStep?: (i: number) => void
  /** Runs an edge case. Without it, the picture only shows. */
  onCase?: (c: EdgeCase) => void
}

export function ProcessMap({ p, run, steps, at = null, onStep, onCase }: ProcessMapProps) {
  const marker = useId()
  const box = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const [whole, setWhole] = useState(false)
  const [asked, setAsked] = useState<{ id: string; steps: RunStep[] }>()
  const map = useMemo(() => layoutOf(p.map), [p])
  // Every way the process can go comes from its edge cases, so the picture cannot disagree with the simulator.
  const links = useMemo(() => linksOfProcess(p, run), [p, run])
  const casesAt = useMemo(() => {
    const found = new Map<string, EdgeCase[]>()
    for (const c of p.cases) for (const id of new Set(run(settingsOf(p, c)).steps.map((s) => s.at))) found.set(id, [...(found.get(id) ?? []), c])
    return found
  }, [p, run])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(() => setRoom(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const full = map.width + LANE_W
  const fits = room ? Math.min(1, room / full) : 1
  const scale = whole ? fits : Math.max(SMALLEST, fits)

  const shown = at === null ? steps : steps.slice(0, at + 1)
  const path = pathOfRun(shown)
  const here = at === null ? undefined : steps[at]?.at
  const pairs = path.slice(1).map((to, i): [string, string] => [path[i], to])
  const walked = new Map(pairs.map((pair) => [pair.join('>'), pair]))
  const visits = new Map<string, number[]>()
  shown.forEach((s, i) => visits.set(s.at, [...(visits.get(s.at) ?? []), i]))
  const incoming = at !== null && at > 0 && steps[at - 1].at !== here ? steps[at - 1].at : undefined
  const moved = incoming && here ? map.route(incoming, here) : undefined

  // What to look at when the picture is wider than the page: the open step, or where this run leaves the usual way.
  // A picture that only shows, as in a starter design, is read from its start.
  const first = path[0]
  const special = here ?? (onStep && path.find((id) => !map.boxes.get(id)?.node.main))
  useEffect(() => {
    const el = box.current
    const b = map.boxes.get(special ?? first)
    if (!el || !b || el.scrollWidth <= el.clientWidth) return
    const left = (b.x + NODE_W / 2 + LANE_W) * scale - (el.clientWidth + LANE_W * scale) / 2
    el.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [special, first, map, scale])

  const node = asked?.steps === steps ? map.boxes.get(asked.id)?.node : undefined
  const reasons = (node && casesAt.get(node.id)) ?? []

  return (
    <figure className="pm">
      <figcaption className="pm-head">
        <span className="pm-key">
          <span><i className="is-run" /> This run</span>
          <span><i /> Other ways it can go</span>
        </span>
        {fits < SMALLEST && (
          <button type="button" className="pm-fit" aria-pressed={whole} onClick={() => setWhole(!whole)}>
            {whole ? <Maximize2 size={13} aria-hidden="true" /> : <Minimize2 size={13} aria-hidden="true" />}
            {whole ? 'Readable size' : 'Show all of it'}
          </button>
        )}
      </figcaption>
      <div className="pm-scroll" ref={box} tabIndex={0} role="group" aria-label={`Picture of ${p.name.toLowerCase()}`}>
        <div className="pm-in" style={{ width: full, height: map.height, zoom: scale }}>
          {map.lanes.map((l) => (
            <div key={l.label} className="pm-lane" style={{ top: l.y, height: l.height }}>
              <span style={{ width: LANE_W }}>{l.label}</span>
            </div>
          ))}
          <div className="pm-field" style={{ left: LANE_W, width: map.width }}>
            <svg width={map.width} height={map.height} aria-hidden="true">
              <defs>
                <DiagramArrow id={`${marker}-idle`} color="var(--diagram-line)" />
                <DiagramArrow id={`${marker}-run`} color="var(--ink)" />
                <DiagramArrow id={`${marker}-active`} color="var(--diagram-active)" />
              </defs>
              {links.filter((l) => !walked.has(l.join('>'))).map(([a, b]) => (
                <path key={`${a}>${b}`} className="pm-line diagram-connector" d={map.route(a, b)} markerEnd={`url(#${marker}-idle)`} />
              ))}
              {[...walked].map(([key, [a, b]]) => {
                const active = a === incoming && b === here
                return <path key={key} className={`pm-line diagram-connector is-run${active ? ' is-active is-flowing' : ''}`} d={map.route(a, b)} markerEnd={`url(#${marker}-${active ? 'active' : 'run'})`} />
              })}
            </svg>
            {[...map.boxes.values()]
              .sort((a, b) => a.node.col - b.node.col || a.row - b.row)
              .map(({ node: n, x, y }) => {
                const seen = visits.get(n.id)
                const last = seen && steps[seen[seen.length - 1]]
                const state = last ? STATUS[last.status] : undefined
                const Icon = n.icon
                const Mark = state?.icon
                const inside = (
                  <>
                    <span className="pm-icon">
                      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="pm-label">{n.label}</span>
                    {seen && <span className="pm-num">{seen.map((i) => i + 1).join(', ')}</span>}
                    {Mark && (
                      <span className="pm-mark">
                        <Mark size={11} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                    <span className="visually-hidden">{state ? `. ${state.label}, step ${seen!.map((i) => i + 1).join(' and ')}` : '. Not in this run'}</span>
                  </>
                )
                const look = `pm-node${last ? ` is-seen is-${last.status}` : ''}${n.main ? '' : ' is-exception'}${here === n.id ? ' is-here' : ''}`
                const place = { left: x, top: y, width: NODE_W, height: NODE_H }
                if (!onStep) return <div key={n.id} className={look} style={place}>{inside}</div>
                return (
                  <button
                    key={n.id}
                    type="button"
                    className={look}
                    style={place}
                    aria-current={here === n.id ? 'step' : undefined}
                    onClick={() => {
                      const i = steps.findIndex((s) => s.at === n.id)
                      // Pressed again, it goes on to the next time the run comes by.
                      const next = here === n.id ? steps.findIndex((s, k) => k > at! && s.at === n.id) : -1
                      setAsked(i < 0 ? { id: n.id, steps } : undefined)
                      if (i >= 0) onStep(next >= 0 ? next : i)
                    }}
                  >
                    {inside}
                  </button>
                )
              })}
            {moved && <i key={at} className="pm-dot" style={{ offsetPath: `path('${moved}')` }} />}
          </div>
        </div>
      </div>
      {at !== null && steps[at] && (
        <p className="pm-now">
          <strong>
            {at + 1}. {steps[at].title}.
          </strong>{' '}
          {steps[at].why}
        </p>
      )}
      {node && onCase && (
        <div className="pm-ask" aria-live="polite">
          <p>
            <strong>{node.label}</strong> is not part of this run.{' '}
            {reasons.length ? 'It happens in these cases:' : 'It is on the usual way through.'}
          </p>
          {reasons.length > 0 ? (
            <ul>
              {reasons.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <button type="button" className="pm-case" onClick={() => onCase(c)}>
                    {c.title}
                  </button>
                </li>
              ))}
              {reasons.length > 5 && <li className="pm-more">and {reasons.length - 5} more under “Try an edge case”</li>}
            </ul>
          ) : null}
        </div>
      )}
    </figure>
  )
}
