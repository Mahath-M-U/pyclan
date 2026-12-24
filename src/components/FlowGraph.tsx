import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Maximize, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { columnsFor, freeRoute, layOut, pathOf } from '../lib/flowLayout'
import type { Box, FlowCells } from '../lib/flowLayout'
import { COMPOSITE_SPEED, useFlowSpeed } from '../lib/flowSpeed'
import { FlowSpeed } from './FlowSpeed'
import { DiagramArrow } from './DiagramArrow'
import './flowgraph-drive.css'

/** Seconds a piece of work takes to cross one link at normal speed; the CSS cycle is eight of these. */
const STEP = 0.8
const CYCLE = 8 * STEP
/** Starts part-way through the cycle, so the flow is already moving when the page opens. */
const delay = (rank: number) => `calc(${((rank * STEP) % CYCLE) - CYCLE}s / var(--flow-speed))`

/** The diagram's width on an A4 or Letter page, inside the margins and the card. */
const PAPER_WIDTH = 640

const MIN_ZOOM = 0.5
const MAX_ZOOM = 2.5
const NUDGE: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }
/** The smallest scale at which a driven diagram can be read, with 20px or more between its parts. */
const READABLE = 0.78

/** The layout that shows a diagram largest in a panel of this size. When none can be read, it keeps its size and scrolls. */
function fitted(flow: FlowCells, width: number, height: number, tileHeight?: number) {
  const all = flow.cells.map((_, i) => {
    const layout = layOut(flow, i + 1, columnsFor(flow.cells.length, width).gap, tileHeight)
    return { layout, fit: Math.min(1.1, width / layout.width, height / layout.height) }
  })
  const best = Math.max(...all.map((c) => c.fit))
  // Of those that are nearly as large, the one with the fewest rows reads best from left to right.
  if (best >= READABLE) return all.findLast((c) => c.fit >= Math.max(READABLE, best - 0.04))!
  // It will scroll, and only downwards where it can: leave room for the scrollbar.
  const { layout } = all.findLast((c) => c.layout.width * READABLE <= width - 16) ?? all[0]
  return { layout, fit: Math.max(READABLE, Math.min(0.95, (width - 16) / layout.width)) }
}

export interface FlowLook {
  /** The name on the tile, short enough for three lines. */
  name: string
  /** The full name for the note under the diagram, when the tile's is shortened. */
  full?: string
  /** The product that does this job, as a second line on the tile. */
  service?: string
  /** A cloud component category, which sets the icon's colour. */
  cat: string
  /** A colour for the icon instead of its category's. */
  color?: string
  icon: ReactNode
  /** A start or an end: someone or something outside the system. */
  outside?: boolean
  /** Where to read more. */
  link?: { href: string; label: string }
}

interface FlowGraphProps {
  flow: FlowCells
  /** The numbered stages the groups belong to. */
  stages: { name: string; what: string }[]
  /** What the diagram shows, for screen readers. */
  label: string
  look: (id: string) => FlowLook
  /** Taller tiles, when they show a service. */
  tileHeight?: number
  /** Picks out one stage, counted from 0, for pages that walk through them. */
  stage?: number
  /**
   * Hands the clock to the page: nothing moves by itself, the parts named in
   * `now` are lit, `past` are marked done and `out` taken out. The diagram then
   * fits its panel in height as well, up to --flow-height.
   */
  drive?: { now: string[]; past: string[]; out: string[]; /** The run is over and its result has arrived. */ done?: boolean }
}

/** A flow whose work keeps moving. Parts can be moved and opened; nothing is run. */
export function FlowGraph({ flow, stages, label, look, tileHeight, stage: walked, drive }: FlowGraphProps) {
  const marker = useId()
  const canvasRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const [tall, setTall] = useState(0)
  const driven = drive !== undefined
  const [zoom, setZoom] = useState(1)
  const [paused, setPaused] = useState(false)
  const [speed, setSpeed] = useFlowSpeed(COMPOSITE_SPEED)
  const [selected, setSelected] = useState<string | null>(null)
  const [moved, setMoved] = useState<Record<string, [number, number]>>({})
  const drag = useRef<{ id: string; x: number; y: number; from: [number, number]; far: boolean } | null>(null)
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null)

  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    // A driven canvas is measured with its scrollbars, so that their coming and going changes nothing.
    const measure = () => {
      if (!driven) return setRoom(el.clientWidth)
      setRoom(el.offsetWidth - 2)
      setTall(el.offsetHeight - 2)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    // The page is laid out for paper right after this event, so the new size must be in place at once.
    const toPaper = () =>
      flushSync(() => {
        setRoom(PAPER_WIDTH)
        setZoom(1)
      })
    const toScreen = measure
    window.addEventListener('beforeprint', toPaper)
    window.addEventListener('afterprint', toScreen)
    return () => {
      ro.disconnect()
      window.removeEventListener('beforeprint', toPaper)
      window.removeEventListener('afterprint', toScreen)
    }
  }, [driven])

  const { cols, gap } = columnsFor(flow.cells.length, room || 900)
  const wide = useMemo(() => layOut(flow, cols, gap, tileHeight), [flow, cols, gap, tileHeight])
  const wideFit = Math.min(1.1, (room || 900) / wide.width)
  // The canvas asks for the height the width alone would give it. What the panel leaves of that, the diagram is fitted into.
  const inPanel = useMemo(() => (driven && room && tall ? fitted(flow, room, tall, tileHeight) : undefined), [driven, flow, room, tall, tileHeight])
  const layout = inPanel?.layout ?? wide
  const fit = inPanel?.fit ?? wideFit
  const scale = fit * zoom

  // Once the result has arrived nothing is at work any more, and whoever receives it has it.
  const ends = flow.cells.at(-1)!
  const arrived = drive?.done && ends.stage === undefined ? ends.nodes.map((n) => n.id) : []
  const now = new Set(drive?.done ? [] : drive?.now)
  const past = new Set(drive?.done ? [...drive.past, ...drive.now, ...arrived] : drive?.past)
  const out = new Set(drive?.out)
  const started = driven && (now.size > 0 || past.size > 0 || walked !== undefined)
  // Whoever starts it has done their part as soon as it runs.
  if (started) flow.cells[0].nodes.forEach((n) => flow.cells[0].stage === undefined && past.add(n.id))
  /** The one stage that is lit: the one the page names, or the one at work. */
  const lit = walked ?? (driven ? flow.cells.find((c) => c.nodes.some((n) => now.has(n.id)))?.stage : undefined)

  // In a diagram that scrolls, the part at work stays in view.
  const active = drive?.now.join(' ')
  useEffect(() => {
    const el = canvasRef.current
    if (!driven || !el) return
    let parts = [...el.querySelectorAll('.flow-tile.is-now')]
    if (!parts.length) parts = [...el.querySelectorAll('.flow-lane.is-on')]
    if (!parts.length) return
    const boxes = parts.map((p) => p.getBoundingClientRect())
    const view = el.getBoundingClientRect()
    const by = (from: number, to: number, start: number, end: number) => (from >= start && to <= end ? 0 : (from + to) / 2 - (start + end) / 2)
    const left = by(Math.min(...boxes.map((b) => b.left)), Math.max(...boxes.map((b) => b.right)), view.left, view.right)
    const top = by(Math.min(...boxes.map((b) => b.top)), Math.max(...boxes.map((b) => b.bottom)), view.top, view.bottom)
    if (left || top) el.scrollBy({ left, top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [driven, active, lit, scale, tall])

  const routeOf = (l: { id: string; from: string; to: string }) => pathOf(moved[l.from] || moved[l.to] ? freeRoute(boxOf(l.from), boxOf(l.to)) : layout.routes.get(l.id)!)
  const stateOf = (l: { from: string; to: string }) => {
    if (out.has(l.from) || out.has(l.to)) return ' is-out'
    if (!started) return ''
    if (now.has(l.to) && (now.has(l.from) || past.has(l.from))) return ' is-run'
    return (now.has(l.from) || past.has(l.from)) && past.has(l.to) ? ' is-past' : ' is-wait'
  }

  const boxOf = (id: string): Box => {
    const box = layout.tiles.get(id)!
    const by = moved[id]
    return by ? { ...box, x: box.x + by[0], y: box.y + by[1] } : box
  }
  const zoomTo = (z: number) => setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100)))

  const moveTo = (id: string, dx: number, dy: number) => {
    const box = layout.tiles.get(id)!
    const keep = (v: number, at: number, size: number, max: number) => Math.min(max - size - at, Math.max(-at, v))
    setMoved((m) => ({ ...m, [id]: [keep(dx, box.x, box.w, layout.width), keep(dy, box.y, box.h, layout.height)] }))
  }

  // Dragging is for a mouse or pen: on a touch screen the same gesture scrolls the page.
  const onTileDown = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id, x: e.clientX, y: e.clientY, from: moved[id] ?? [0, 0], far: false }
  }
  const onTileMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.far && Math.hypot(dx, dy) < 4) return
    d.far = true
    moveTo(d.id, d.from[0] + dx / scale, d.from[1] + dy / scale)
  }
  const onTileClick = (id: string) => {
    const dragged = drag.current?.far
    drag.current = null
    if (!dragged) setSelected((s) => (s === id ? null : id))
  }
  const onTileKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Escape') setSelected(null)
    const by = NUDGE[e.key]
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const now = moved[id] ?? [0, 0]
    moveTo(id, now[0] + by[0], now[1] + by[1])
  }

  const onCanvasDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    // The scrollbars belong to the canvas too, and keep their own dragging.
    const box = e.currentTarget.getBoundingClientRect()
    if (e.clientX - box.left > e.currentTarget.clientWidth || e.clientY - box.top > e.currentTarget.clientHeight) return
    setSelected(null)
    e.currentTarget.setPointerCapture(e.pointerId)
    pan.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop }
  }
  const onCanvasMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = pan.current
    if (!p) return
    e.currentTarget.scrollLeft = p.left - (e.clientX - p.x)
    e.currentTarget.scrollTop = p.top - (e.clientY - p.y)
  }

  const nodes = flow.cells.flatMap((c) => c.nodes.map((n) => ({ id: n.id, stage: c.stage })))
  const current = nodes.find((n) => n.id === selected)
  const shown = current && look(current.id)
  const stage = current?.stage !== undefined ? stages[current.stage] : undefined
  const isEnd = current && flow.cells.at(-1)?.nodes.some((n) => n.id === current.id)

  return (
    <figure className={`flow${driven ? ' is-driven' : ''}`}>
      <div className="flow-bar">
        <span className="sim-zoom-tools" role="group" aria-label="Zoom">
          <button type="button" className="button button-outline sim-tool" onClick={() => zoomTo(zoom - 0.25)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out">
            <ZoomOut size={16} aria-hidden="true" />
          </button>
          <span className="sim-zoom-level">{Math.round(scale * 100)}%</span>
          <button type="button" className="button button-outline sim-tool" onClick={() => zoomTo(zoom + 0.25)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in">
            <ZoomIn size={16} aria-hidden="true" />
          </button>
          <button type="button" className="button button-outline sim-tool" onClick={() => setZoom(1)}>
            <Maximize size={16} aria-hidden="true" />
            Fit
          </button>
        </span>
        {!driven && (
          <>
            <button type="button" className="button button-outline sim-tool flow-pause" onClick={() => setPaused(!paused)}>
              {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              {paused ? 'Play' : 'Pause'}
            </button>
            <FlowSpeed className="flow-speed" value={speed} onChange={setSpeed} />
          </>
        )}
        {Object.keys(moved).length > 0 && (
          <button type="button" className="button button-outline sim-tool" onClick={() => setMoved({})}>
            <RotateCcw size={16} aria-hidden="true" />
            Reset layout
          </button>
        )}
      </div>

      <div
        ref={canvasRef}
        className={`flow-canvas${paused ? ' is-paused' : ''}${zoom > 1 ? ' is-zoomed' : ''}`}
        role="group"
        aria-label={`${label} The steps below describe it in words.`}
        style={{ height: wide.height * wideFit + 2, '--flow-speed': speed } as CSSProperties}
        onPointerDown={onCanvasDown}
        onPointerMove={onCanvasMove}
        onPointerUp={() => (pan.current = null)}
        onPointerCancel={() => (pan.current = null)}
      >
        <div className="flow-size" style={{ width: layout.width * scale, height: layout.height * scale }}>
          <div className="flow-plane" style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}>
            {layout.lanes.map((l) => (
              <div key={l.stage} className={`flow-lane${(driven ? lit : current ? current.stage : walked) === l.stage ? ' is-on' : ''}`} style={{ left: l.x, top: l.y, width: l.w, height: l.h }}>
                <span className="flow-step">{l.stage + 1}</span>
                <span>{stages[l.stage].name}</span>
              </div>
            ))}
            <svg className="flow-links" width={layout.width} height={layout.height} aria-hidden="true">
              <defs>
                <DiagramArrow id={`${marker}-idle`} color="var(--diagram-line)" />
                <DiagramArrow id={`${marker}-active`} color="var(--diagram-active)" />
                <DiagramArrow id={`${marker}-past`} color="var(--green)" />
              </defs>
              {flow.links.map((l) => {
                const on = selected === l.from || selected === l.to
                const state = driven ? stateOf(l) : ''
                const arrow = state === ' is-past' ? 'past' : on || state === ' is-run' ? 'active' : 'idle'
                const flowing = state === ' is-run' || (on && !driven)
                return <path key={l.id} d={routeOf(l)} className={`flow-link diagram-connector${on ? ' is-on' : selected ? ' is-dim' : ''}${state}${flowing ? ' is-flowing' : ''}`} markerEnd={`url(#${marker}-${arrow})`} />
              })}
            </svg>
            {/* Driven, work crosses a link once, as the part at its end takes over. */}
            {(driven ? flow.links.filter((l) => stateOf(l) === ' is-run') : flow.links).map((l) => (
              <span key={l.id} className="flow-dot" aria-hidden="true" style={{ offsetPath: `path("${routeOf(l)}")`, animationDelay: driven ? undefined : delay(flow.rank.get(l.from)!) }} />
            ))}
            {nodes.map((n) => {
              const box = boxOf(n.id)
              const part = look(n.id)
              const state = !driven ? '' : out.has(n.id) ? 'out' : now.has(n.id) ? 'now' : past.has(n.id) ? 'past' : started && (n.stage === undefined || n.stage !== lit) ? 'wait' : ''
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`flow-tile${part.outside ? ' is-actor' : ''}${!driven && walked !== undefined && n.stage !== walked ? ' is-off' : ''}${state && ` is-${state}`}`}
                  data-cat={part.cat}
                  aria-pressed={selected === n.id}
                  aria-label={`${part.name}${part.service ? ` (${part.service})` : ''}${n.stage === undefined ? '' : `, step ${n.stage + 1}: ${stages[n.stage].name}`}${state === 'now' ? ', at work now' : state === 'past' ? ', done' : state === 'out' ? ', taken out' : ''}`}
                  style={{ left: box.x, top: box.y, width: box.w, height: box.h, animationDelay: delay(flow.rank.get(n.id)!), ...(part.color && { '--cat': part.color }) } as CSSProperties}
                  onPointerDown={(e) => onTileDown(e, n.id)}
                  onPointerMove={onTileMove}
                  onClick={() => onTileClick(n.id)}
                  onKeyDown={(e) => onTileKey(e, n.id)}
                >
                  <span className="sim-node-icon" aria-hidden="true">
                    {part.icon}
                  </span>
                  <span className="flow-name">{part.name}</span>
                  {part.service && <span className="flow-service">{part.service}</span>}
                  {state === 'out' && (
                    <span className="flow-gone" aria-hidden="true">
                      Taken out
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <figcaption className="flow-note" aria-live="polite">
        {current && shown ? (
          <>
            <strong>
              {stage ? `${current.stage! + 1}. ${stage.name}: ` : ''}
              {shown.full ?? shown.name}
              {shown.service && ` (${shown.service})`}
            </strong>{' '}
            {stage ? stage.what : isEnd ? 'This is where the flow ends.' : 'This is where the flow starts.'}{' '}
            {shown.link && <a href={shown.link.href}>{shown.link.label}</a>}
          </>
        ) : (
          'Select a part to see what it does. With a mouse, drag a part to move it.'
        )}
      </figcaption>
    </figure>
  )
}
