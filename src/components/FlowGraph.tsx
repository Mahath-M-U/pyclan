import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Maximize, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { columnsFor, freeRoute, layOut, pathOf } from '../lib/flowLayout'
import type { Box, FlowCells } from '../lib/flowLayout'
import { COMPOSITE_SPEED, useFlowSpeed } from '../lib/flowSpeed'
import { FlowSpeed } from './FlowSpeed'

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
}

/** A flow whose work keeps moving. Parts can be moved and opened; nothing is run. */
export function FlowGraph({ flow, stages, label, look, tileHeight, stage: walked }: FlowGraphProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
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
    const ro = new ResizeObserver(() => setRoom(el.clientWidth))
    ro.observe(el)
    // The page is laid out for paper right after this event, so the new size must be in place at once.
    const toPaper = () =>
      flushSync(() => {
        setRoom(PAPER_WIDTH)
        setZoom(1)
      })
    const toScreen = () => setRoom(el.clientWidth)
    window.addEventListener('beforeprint', toPaper)
    window.addEventListener('afterprint', toScreen)
    return () => {
      ro.disconnect()
      window.removeEventListener('beforeprint', toPaper)
      window.removeEventListener('afterprint', toScreen)
    }
  }, [])

  const { cols, gap } = columnsFor(flow.cells.length, room || 900)
  const layout = useMemo(() => layOut(flow, cols, gap, tileHeight), [flow, cols, gap, tileHeight])
  const fit = Math.min(1.1, (room || 900) / layout.width)
  const scale = fit * zoom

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
    <figure className="flow">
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
        <button type="button" className="button button-outline sim-tool flow-pause" onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          {paused ? 'Play' : 'Pause'}
        </button>
        <FlowSpeed className="flow-speed" value={speed} onChange={setSpeed} />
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
        style={{ height: layout.height * fit + 2, '--flow-speed': speed } as CSSProperties}
        onPointerDown={onCanvasDown}
        onPointerMove={onCanvasMove}
        onPointerUp={() => (pan.current = null)}
        onPointerCancel={() => (pan.current = null)}
      >
        <div className="flow-size" style={{ width: layout.width * scale, height: layout.height * scale }}>
          <div className="flow-plane" style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}>
            {layout.lanes.map((l) => (
              <div key={l.stage} className={`flow-lane${(current ? current.stage : walked) === l.stage ? ' is-on' : ''}`} style={{ left: l.x, top: l.y, width: l.w, height: l.h }}>
                <span className="flow-step">{l.stage + 1}</span>
                <span>{stages[l.stage].name}</span>
              </div>
            ))}
            <svg className="flow-links" width={layout.width} height={layout.height} aria-hidden="true">
              <defs>
                <marker id="flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
                  <path d="M0 0L10 5L0 10z" className="flow-head" />
                </marker>
              </defs>
              {flow.links.map((l) => {
                const on = selected === l.from || selected === l.to
                return <path key={l.id} d={pathOf(moved[l.from] || moved[l.to] ? freeRoute(boxOf(l.from), boxOf(l.to)) : layout.routes.get(l.id)!)} className={`flow-link${on ? ' is-on' : selected ? ' is-dim' : ''}`} markerEnd="url(#flow-arrow)" />
              })}
            </svg>
            {flow.links.map((l) => (
              <span
                key={l.id}
                className="flow-dot"
                aria-hidden="true"
                style={{ offsetPath: `path("${pathOf(moved[l.from] || moved[l.to] ? freeRoute(boxOf(l.from), boxOf(l.to)) : layout.routes.get(l.id)!)}")`, animationDelay: delay(flow.rank.get(l.from)!) }}
              />
            ))}
            {nodes.map((n) => {
              const box = boxOf(n.id)
              const part = look(n.id)
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`flow-tile${part.outside ? ' is-actor' : ''}${walked !== undefined && n.stage !== walked ? ' is-off' : ''}`}
                  data-cat={part.cat}
                  aria-pressed={selected === n.id}
                  aria-label={`${part.name}${part.service ? ` (${part.service})` : ''}${n.stage === undefined ? '' : `, step ${n.stage + 1}: ${stages[n.stage].name}`}`}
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
