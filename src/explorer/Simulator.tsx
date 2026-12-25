import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent, KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react'
import { formatMs, outageZones, runSimulation, storageClassOf, zoneOf } from './engine'
import type { Continent, RunResult, StepStatus } from './engine'
import { ADD_MENU, AddMenu } from './AddMenu'
import { canConnect, targetsOf } from './connections'
import { freeSpot, repair } from './repair'
import { KindIcon } from './KindIcon'
import { ClipboardCheck, Eye, EyeOff, Layers as LayersIcon, ListOrdered, Maximize, Plus, Redo2, Undo2, Workflow, X, ZoomIn, ZoomOut } from 'lucide-react'
import { TrafficCost } from './TrafficCost'
import type { PlatformKey, Traffic } from './pricing'
import { CATALOG as AWS_CATALOG } from '../platforms/aws/catalog'
import { CATALOG as AZURE_CATALOG } from '../platforms/azure/catalog'
import { CATALOG as GCP_CATALOG } from '../platforms/gcp/catalog'
import { nodeMaker, usePlatform } from './platform'
import type { Platform, SettingKey } from './platform'
import type { ActionId, Category, Graph, Kind, NodeConfig, PrincipalId, RoleId, SimNode, StorageClass } from './types'
import { runTrace } from './stepTrace'
import type { Sent } from './stepTrace'
import type { Trace } from '../lib/trace'
import { Choice } from '../components/Choice'
import { DiagramArrow } from '../components/DiagramArrow'
import { ChallengeBrief } from './ChallengeBrief'
import type { ChallengeBriefProps } from './ChallengeBrief'
import { SequenceFlow, StepTrace } from '../components/StepTrace'
import { ToggleGroup } from '../components/ToggleGroup'
import { FlowSpeed } from '../components/FlowSpeed'
import { CLOUD_SPEED, useFlowSpeed } from '../lib/flowSpeed'
import { ResizeHandle } from '../layout/ResizeHandle'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ActiveMark, Collapse, TabPanel } from '../motion/Motion'
import { DUR, EASE_OUT, from } from '../motion/ready'
import { LIMITS, cleanQuery, cleanText } from '../lib/input'
import { pathOf } from '../lib/flowLayout'

type PanelTab = 'request' | 'config' | 'io' | 'events' | 'logs' | 'trace' | 'cost' | 'traffic' | 'challenge'
/** The results share one tab. The last slot is for traffic or the challenge brief. */
const PANEL_GROUPS: { id: string; label: string; tabs: { id: PanelTab; label: string }[] }[] = [
  { id: 'request', label: 'Request', tabs: [{ id: 'request', label: 'Request' }] },
  { id: 'configure', label: 'Configure', tabs: [{ id: 'config', label: 'Configure' }] },
  {
    id: 'run',
    label: 'Results',
    tabs: [
      { id: 'io', label: 'Overview' },
      { id: 'events', label: 'Events' },
      { id: 'logs', label: 'Logs' },
      { id: 'trace', label: 'Trace' },
      { id: 'cost', label: 'Cost' },
    ],
  },
  { id: 'traffic', label: 'Traffic', tabs: [{ id: 'traffic', label: 'Traffic, cost & review' }] },
  { id: 'challenge', label: 'Challenge', tabs: [{ id: 'challenge', label: 'Challenge' }] },
]
/** A panel width that grows with the window, between a readable minimum and a cap. */
const fitWidth = (share: number, min: number, max: number) =>
  Math.round(Math.min(max, Math.max(min, (typeof window === 'undefined' ? 1440 : window.innerWidth) * share)))
/** How each event of a run reads in the event log. */
const EVENT_STATUS: Record<StepStatus, string> = { ok: 'OK', info: 'Info', warning: 'Warning', denied: 'Denied', failed: 'Failed' }
const groupOf = (t: PanelTab) => PANEL_GROUPS.find((g) => g.tabs.some((x) => x.id === t))!

const PLATFORM_NAMES: Record<PlatformKey, { label: string; catalog: typeof GCP_CATALOG }> = {
  gcp: { label: 'Google Cloud', catalog: GCP_CATALOG },
  aws: { label: 'AWS', catalog: AWS_CATALOG },
  azure: { label: 'Azure', catalog: AZURE_CATALOG },
}

/** Grid spacing for snapping; matches the canvas dots. */
const GRID = 20

const W = 156
const H = 62


/** How big a component is drawn. A lesson may ask for more room than the explorer gives. */
interface Size {
  w: number
  h: number
}
const SIZE: Size = { w: W, h: H }

function linkCurve(x1: number, y1: number, x2: number, y2: number) {
  const bend = x2 >= x1 ? (x2 - x1) / 2 : Math.max(18, (x1 - x2) / 2)
  return `M${x1} ${y1} C${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
}

/** Leave from the right handle and approach a backwards or stacked target from a clear side. */
function edgeRoute(a: SimNode, b: SimNode, { w, h }: Size) {
  const out = a.x + w
  const fromY = a.y + h / 2
  const toY = b.y + h / 2
  if (b.x >= out + 12) {
    return { d: linkCurve(out, fromY, b.x, toY), x: (out + b.x) / 2, y: (fromY + toY) / 2 }
  }

  const track = Math.max(out, b.x + w) + 28
  if (Math.abs(a.y - b.y) >= h + 12) {
    return { d: pathOf([[out, fromY], [track, fromY], [track, toY], [b.x + w, toY]], 12), x: track, y: (fromY + toY) / 2 }
  }

  const top = Math.min(a.y, b.y)
  const above = top >= 32
  const lane = above ? top - 28 : Math.max(a.y, b.y) + h + 28
  const into = b.x + w / 2
  return { d: pathOf([[out, fromY], [track, fromY], [track, lane], [into, lane], [into, above ? b.y : b.y + h]], 12), x: (track + into) / 2, y: lane }
}

/** A component pulses when the request reaches it, and shakes when it refuses or fails. */
const NODE_MOTION = {
  hidden: { opacity: 0, scale: 0.85 },
  idle: { opacity: 1, scale: 1, x: 0 },
  active: { opacity: 1, scale: [1, 1.07, 1], x: 0 },
  refused: { opacity: 1, scale: 1, x: [0, -6, 6, -4, 4, 0] },
}

/** How the learning path leads through the simulator: only the parts a step needs, and word of every run. */
export interface SimGuide {
  /** The parts to choose from. */
  kinds: Kind[]
  runAs?: PrincipalId
  outage?: string
  /** The design is there to be watched, not changed. */
  fixed?: boolean
  paused: boolean
  /** Goes up to send the request from outside. */
  go: number
  /** Goes up to show the last run again. */
  replay: number
  onRun: (result: RunResult) => void
  /** The run has been played to its end. */
  onEnd: (result: RunResult) => void
  /** Larger components, so their labels read in full. */
  node?: { w: number; h: number }
  /** How far a fitted design may be scaled up on a wide canvas. 1 without it. */
  maxZoom?: number
  /** Shown after the details, and told which step of the last run is on show (-1 before the first run). */
  beside?: (run: { result: RunResult | null; trace?: Trace; at: number }) => ReactNode
  /** Stands in for the details before a component is selected, or before a request is sent. */
  empty?: (what: 'selection' | 'results') => ReactNode
}

interface SimulatorProps {
  graph: Graph
  onChange: (graph: Graph) => void
  /** Optional heading shown above the canvas. */
  title?: string
  /** Offers to add what a failed request was missing. Off in challenges, where that is the exercise. */
  canFix?: boolean
  /** Replaces the Traffic panel with the brief and design checks. */
  challenge?: ChallengeBriefProps
  /** The scenario actions and description that share the run controls' row. */
  scenarioControls?: ReactNode
  guide?: SimGuide
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function newId(kind: Kind, graph: Graph): string {
  let i = graph.nodes.filter((n) => n.kind === kind).length + 1
  while (graph.nodes.some((n) => n.id === `${kind}-${i}`)) i += 1
  return `${kind}-${i}`
}

/** Whether a setting applies to this kind on this platform. */
function shows(p: Platform, kind: Kind, key: SettingKey): boolean {
  return !(p.ui.hidden[kind] ?? []).includes(key)
}

function nodeSubtitle(p: Platform, n: SimNode): string {
  const c = n.config
  const parts: string[] = []
  if (n.kind === 'storage') parts.push(storageClassOf(p, c.storageClass).label)
  if (n.kind === 'run' || n.kind === 'functions') {
    if (shows(p, n.kind, 'auth')) parts.push(c.auth === 'public' ? 'public' : 'IAM')
    if (shows(p, n.kind, 'minInstances')) parts.push(`min ${c.minInstances ?? 0}`)
  }
  if (n.kind === 'sql') parts.push(c.ha ? 'HA' : 'single zone')
  if (n.kind === 'files') parts.push(c.ha ? 'several zones' : 'one zone')
  if (n.kind === 'memorystore') parts.push(c.tier === 'standard' ? 'Standard' : 'Basic', c.cache === 'hit' ? 'hit' : 'miss')
  if (n.kind === 'cdn') parts.push(c.cache === 'hit' ? 'hit' : 'miss')
  if (n.kind === 'dns') parts.push(c.cache === 'hit' ? 'remembered' : 'first visit')
  if (n.kind === 'waf') parts.push(c.onMatch === 'count' ? 'only counts' : 'blocks', c.traffic === 'attack' ? 'attack' : 'normal request')
  if (n.kind === 'scheduler') parts.push('daily, 02:00')
  if (n.kind === 'bi') parts.push(c.cache === 'hit' ? 'own copy' : 'live query')
  if (n.kind === 'gke') parts.push(c.clusterType === 'regional' ? 'regional' : 'zonal')
  if (n.kind === 'gemini') parts.push(c.model === 'pro' ? p.modelLabels.proShort : p.modelLabels.flashShort)
  if (n.kind === 'pubsub' && shows(p, 'pubsub', 'retry')) parts.push(c.retry === 'backoff' ? 'backoff' : 'retry now')
  if (n.kind === 'iam') parts.push(c.bindings?.length === 1 ? '1 grant' : `${c.bindings?.length ?? 0} grants`)
  const zone = zoneOf(p, n)
  if (zone) parts.push(zone)
  else if (c.region) parts.push(c.region)
  return parts.join(' · ')
}

/**
 * Guided lessons: the design as large as the canvas holds, up to `max`, and
 * down to 75% when it cannot; past that the canvas scrolls, so labels stay readable.
 * In the middle of the canvas when it fits. `foot` is the band the canvas controls stand in,
 * which the design keeps out of. `above` is the share of the spare height left
 * over it. The shift is never negative, so nothing lands where the canvas
 * cannot scroll to. `at` keeps a zoom the reader chose.
 */
function frameDesign(canvas: HTMLElement, nodes: SimNode[], size: Size, max: number, foot: number, above: number, at?: number) {
  if (!nodes.length) return { zoom: at ?? 1, x: 0, y: 0 }
  const right = Math.max(...nodes.map((n) => n.x + size.w))
  const bottom = Math.max(...nodes.map((n) => n.y + size.h))
  const tall = canvas.clientHeight - foot
  const left = Math.min(...nodes.map((n) => n.x))
  const top = Math.min(...nodes.map((n) => n.y))
  const zoom = at ?? Math.max(0.75, Math.floor(Math.min(max, canvas.clientWidth / (right - left + 40), tall / (bottom - top + 16)) * 20) / 20)
  const place = (room: number, first: number, last: number, share: number) => Math.max(0, Math.round((room - (last - first) * zoom) * share - first * zoom))
  return { zoom, x: place(canvas.clientWidth, left, right, 0.5), y: place(tall, top, bottom, above) }
}

/** How much of the foot of the canvas its controls take. */
const footOf = (tools: HTMLElement | null) => (tools ? tools.offsetHeight + 16 : 0)

export function Simulator({ graph, onChange, title, canFix, challenge, scenarioControls, guide }: SimulatorProps) {
  const p = usePlatform()
  const markId = useId()
  const arrowId = `${markId}-arrow`
  const activeArrowId = `${markId}-active-arrow`
  const { catalog: CATALOG, categoryOrder: CATEGORY_ORDER, actions: ACTIONS, principals: PRINCIPALS } = p
  const makeNode = useMemo(() => nodeMaker(CATALOG), [CATALOG])
  const [palW, setPalW] = useState(() => fitWidth(0.15, 240, 370))
  const [inspW, setInspW] = useState(() => fitWidth(0.2, 320, 500))
  const reduced = useReducedMotion()
  const workspaceRef = useRef<HTMLElement>(null)
  const runBarRef = useRef<HTMLDivElement>(null)
  const inspectorRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [connectFrom, setConnectFrom] = useState<string | null>(null)
  /** The design as a picture, or the last request as messages in order. */
  const [view, setView] = useState<'flow' | 'sequence'>('flow')
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null)
  const [hoveredEdge, setHoveredEdge] = useState<string | null>(null)
  // A connection being dragged out of a handle, and where its loose end is.
  const link = useRef<{ from: string; x: number; y: number; moved: boolean } | null>(null)
  const [linkEnd, setLinkEnd] = useState<{ x: number; y: number } | null>(null)
  // The list of components to add: where the new one goes, and what will call it.
  const [menu, setMenu] = useState<{ x: number; y: number; left: number; top: number; from?: string } | null>(null)
  // Why the last attempted connection was not made.
  const [refusal, setRefusal] = useState<{ text: string; doc?: { label: string; url: string } } | null>(null)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [runAs, setRunAs] = useState<PrincipalId>(guide?.runAs ?? 'user:asha')
  const [continent, setContinent] = useState<Continent>('Americas')
  const [outage, setOutage] = useState(guide?.outage ?? '')
  const [question, setQuestion] = useState('How long do I have to return an item?')
  const [startChoice, setStartChoice] = useState('')
  const [result, setResult] = useState<RunResult | null>(null)
  const [sent, setSent] = useState<Sent | null>(null)
  /** The step whose details are open; null shows the overview. */
  const [step, setStep] = useState<number | null>(null)
  const [shown, setShown] = useState(0)
  const [speed, setSpeed] = useFlowSpeed(CLOUD_SPEED)
  const [selectedTab, setTab] = useState<PanelTab>(challenge ? 'challenge' : guide ? 'config' : 'request')
  const tab = selectedTab === 'traffic' && challenge ? 'challenge' : selectedTab === 'challenge' && !challenge ? 'traffic' : selectedTab
  const panelGroup = groupOf(tab)
  const [traffic, setTraffic] = useState<Traffic>({ requests: 1_000_000 })
  const [hiddenCats, setHiddenCats] = useState<Set<Category>>(new Set())
  const [hiddenOn, setHiddenOn] = useState<Set<PlatformKey>>(new Set())
  const [layersOpen, setLayersOpen] = useState(false)
  const [snap, setSnap] = useState(true)
  const [zoom, setZoom] = useState(1)
  // Guided lessons only, and nothing otherwise: the shift that centres the design, and the size of the canvas around it.
  const guided = !!guide
  useLayoutEffect(() => {
    const workspace = workspaceRef.current
    const runBar = runBarRef.current
    if (guided || !workspace || !runBar) return
    const masthead = workspace.closest('.app')?.querySelector<HTMLElement>('.masthead')
    const update = () => {
      workspace.style.setProperty('--sim-header-height', `${masthead?.offsetHeight ?? 68}px`)
      workspace.style.setProperty('--sim-run-height', `${runBar.offsetHeight}px`)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(runBar)
    if (masthead) observer.observe(masthead)
    return () => observer.disconnect()
  }, [guided])

  const [off, setOff] = useState({ x: 0, y: 0 })
  const [room, setRoom] = useState<{ w: number; h: number; foot: number }>()
  const toolsRef = useRef<HTMLDivElement>(null)
  /** The reader zoomed or changed the design, so a new canvas size leaves the view alone. */
  const byHand = useRef(false)
  // Undo and redo. Any new graph pushes the one before it, including a reset
  // or a new scenario chosen outside; a drag counts as one step.
  const [hist, setHist] = useState<{ past: Graph[]; future: Graph[]; seen: Graph }>({ past: [], future: [], seen: graph })
  if (hist.seen !== graph) setHist((h) => ({ past: [...h.past, h.seen].slice(-100), future: [], seen: graph }))
  // A design's first components come in one after another; ones added later come in at once.
  const [firstIds] = useState(() => new Map(graph.nodes.map((n, i) => [n.id, i])))
  const enterDelay = (id: string) => (result ? 0 : Math.min(firstIds.get(id) ?? 0, 6) * 0.025)
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null)

  const home = p.id as PlatformKey
  const onOf = (n: SimNode): PlatformKey => n.config.on ?? home
  const visible = (n: SimNode) => !hiddenCats.has(CATALOG[n.kind].category) && !hiddenOn.has(onOf(n))
  const nodes = graph.nodes.filter(visible)
  const hiddenCount = graph.nodes.length - nodes.length
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes])
  const shownIds = new Set(nodes.map((n) => n.id))
  const starts = graph.nodes.filter((n) => n.kind === 'client' || n.kind === 'storage' || n.kind === 'scheduler')
  const startId = starts.some((n) => n.id === startChoice) ? startChoice : (starts[0]?.id ?? '')
  const zones = outageZones(p, graph)
  const startNode = byId.get(startId)
  const startAction: ActionId = startNode?.config.action ?? 'ask'
  const startTargets = new Set(graph.edges.filter((e) => e.from === startId).map((e) => byId.get(e.to)?.kind))
  const availableActions = Object.values(ACTIONS).filter((a) => startTargets.has(a.kind))
  const selected = selectedId ? byId.get(selectedId) : undefined

  const paused = !!guide?.paused
  const size = guide?.node ?? SIZE
  const { w: nodeW, h: nodeH } = size
  // Playback: reveal steps one by one at the stepped scale, never in real time.
  useEffect(() => {
    if (!result || shown >= result.steps.length || paused) return
    const delay = reduced ? 0 : result.steps[shown].animMs / speed
    const timer = window.setTimeout(() => setShown((s) => s + 1), delay)
    return () => window.clearTimeout(timer)
  }, [result, shown, reduced, speed, paused])

  const playing = !!result && shown < result.steps.length
  const trace = useMemo(() => (result && sent ? runTrace(p, graph, result, sent) : undefined), [p, graph, result, sent])
  const openStep = (i: number | null) => {
    setStep(i)
    setTab('io')
  }
  const current = result && step !== null ? result.steps[step] : result && shown > 0 ? result.steps[Math.min(shown, result.steps.length) - 1] : undefined

  // Graphs this editor made itself; any other graph (a new scenario) is fitted to the canvas.
  const own = useRef<Graph | null>(null)
  const emit = (next: Graph) => {
    if (guide?.fixed) return
    own.current = next
    byHand.current = true
    onChange(next)
  }

  const change = (next: Graph) => {
    emit(next)
    setResult(null)
  }

  /** Change the graph without adding an undo step (the rest of a drag). */
  const quietly = (next: Graph) => {
    setHist((h) => ({ ...h, seen: next }))
    emit(next)
  }

  const undo = () => {
    const prev = hist.past.at(-1)
    if (!prev) return
    setHist({ past: hist.past.slice(0, -1), future: [graph, ...hist.future], seen: prev })
    emit(prev)
    setResult(null)
  }

  const redo = () => {
    const next = hist.future[0]
    if (!next) return
    setHist({ past: [...hist.past, graph], future: hist.future.slice(1), seen: next })
    emit(next)
    setResult(null)
  }

  const snapped = (v: number) => (snap ? Math.round(v / GRID) * GRID : v)

  const updateNode = (id: string, config: Partial<NodeConfig>) => {
    change({
      ...graph,
      nodes: graph.nodes.map((n) => (n.id === id ? { ...n, config: { ...n.config, ...config } } : n)),
    })
  }

  const select = (id: string | null) => {
    setSelectedId(id)
    setSelectedEdge(null)
  }

  /** Adds a component, connected to its caller if one is given, as a single undo step. */
  const addNode = (kind: Kind, x?: number, y?: number, caller?: string) => {
    const id = newId(kind, graph)
    const canvas = canvasRef.current
    // Without a given place: the first free one in the part of the canvas on show.
    const spot = () => {
      const left = snapped(Math.max(0, (canvas?.scrollLeft ?? 0) - off.x) / zoom + GRID * 2)
      const top = snapped(Math.max(0, (canvas?.scrollTop ?? 0) - off.y) / zoom + GRID)
      const bottom = ((canvas?.scrollTop ?? 0) - off.y + (canvas?.clientHeight || 480) - (room?.foot ?? 0)) / zoom - nodeH - GRID
      if (!guide?.node) return freeSpot(graph.nodes, left, top, bottom)
      // freeSpot knows the usual size only. A hole in a row comes first, so the new one lines up with its neighbours.
      const last = Math.max(0, ...graph.nodes.map((n) => n.x))
      for (const py of graph.nodes.map((n) => n.y).sort((a, b) => a - b)) for (let px = left; px <= last; px += GRID) if (free(px, py)) return { x: px, y: py }
      for (let px = left; ; px += GRID) for (let py = top; py <= Math.max(top, bottom); py += GRID) if (free(px, py)) return { x: px, y: py }
    }
    const at = x === undefined || y === undefined ? spot() : { x: Math.max(0, snapped(x)), y: Math.max(0, snapped(y)) }
    change({
      nodes: [...graph.nodes, makeNode(id, kind, at.x, at.y)],
      edges: caller ? [...graph.edges, { id: `${caller}->${id}`, from: caller, to: id }] : graph.edges,
    })
    select(id)
    setTab('config')
    setView('flow')
    requestAnimationFrame(() => canvas?.querySelector(`[data-node="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
  }

  const removeNode = (id: string) => {
    change({ nodes: graph.nodes.filter((n) => n.id !== id), edges: graph.edges.filter((e) => e.from !== id && e.to !== id) })
    select(null)
  }

  /** Starts, changes or (with null) leaves connect mode. */
  const startConnect = (id: string | null) => {
    setConnectFrom(id)
    setRefusal(null)
  }

  const connect = (from: string, to: string) => {
    const a = byId.get(from)
    const b = byId.get(to)
    if (!a || !b || from === to) return startConnect(null)
    if (!canConnect(home, a.kind, b.kind)) {
      const source = CATALOG[a.kind]
      const target = CATALOG[b.kind].name
      const allowed = targetsOf(home, a.kind)
      const why = canConnect(home, b.kind, a.kind)
        ? `The call goes the other way: connect from ${target} to ${source.name}.`
        : `${source.name} cannot call ${target}. ${allowed.length > 6 ? 'Choose a highlighted component' : `It can only send to ${allowed.map((k) => CATALOG[k].name).join(', ')}`}, or press Escape.`
      setRefusal({ text: why, doc: a.kind === 'client' ? undefined : source.docs[0] })
      return
    }
    startConnect(null)
    if (graph.edges.some((e) => e.from === from && e.to === to)) return
    change({ ...graph, edges: [...graph.edges, { id: `${from}->${to}`, from, to }] })
  }

  const removeEdge = (id: string) => {
    change({ ...graph, edges: graph.edges.filter((e) => e.id !== id) })
    setSelectedEdge(null)
    setHoveredEdge(null)
  }

  /** A point on the screen as a point in the design. */
  const toDesign = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current!
    const box = canvas.getBoundingClientRect()
    return { x: (clientX - box.left - canvas.clientLeft + canvas.scrollLeft - off.x) / zoom, y: (clientY - box.top - canvas.clientTop + canvas.scrollTop - off.y) / zoom }
  }

  /** Opens the list of components for a point in the design, kept inside the visible canvas. */
  const openMenu = (x: number, y: number, caller?: string) => {
    const canvas = canvasRef.current
    if (!canvas || canvas.hidden) return
    const within = (v: number, start: number, size: number, menuSize: number) => Math.max(start + 8, Math.min(v, start + size - menuSize - 8))
    setMenu({
      x,
      y,
      left: within(x * zoom, canvas.scrollLeft - off.x, canvas.clientWidth, ADD_MENU.width),
      top: within(y * zoom, canvas.scrollTop - off.y, canvas.clientHeight, ADD_MENU.height),
      from: caller,
    })
  }

  const closeMenu = () => {
    setMenu(null)
    startConnect(null)
  }

  const free = (x: number, y: number) => !graph.nodes.some((n) => Math.abs(n.x - x) < nodeW + GRID * 3 && Math.abs(n.y - y) < nodeH + GRID * 3)

  /** Opens the list beside a component, for a new one it will call. */
  const openMenuBeside = (n: SimNode) => {
    const x = snapped(n.x + nodeW + GRID * 4)
    let y = snapped(n.y)
    while (!free(x, y)) y += GRID
    startConnect(n.id)
    openMenu(x, y + nodeH / 2, n.id)
  }

  /** Opens the full list in the middle of what is visible. */
  const openMenuCentre = () => {
    const canvas = canvasRef.current
    if (!canvas || canvas.hidden) return
    startConnect(null)
    const x = (canvas.scrollLeft + canvas.clientWidth / 2 - off.x) / zoom
    let y = (canvas.scrollTop + canvas.clientHeight / 2 - off.y) / zoom
    while (!free(x - nodeW / 2, y - nodeH / 2)) y += GRID
    openMenu(x, y)
  }

  const pickFromMenu = (kind: Kind) => {
    if (!menu) return
    // Beside its caller the new component starts at the point; elsewhere it is centred on it.
    addNode(kind, menu.from ? menu.x : menu.x - nodeW / 2, menu.y - nodeH / 2, menu.from)
    closeMenu()
    canvasRef.current?.focus({ preventScroll: true })
  }

  // ---- dragging a connection out of a handle

  const onHandleDown = (e: PointerEvent<HTMLButtonElement>, n: SimNode) => {
    e.stopPropagation()
    if (e.button !== 0) return
    link.current = { from: n.id, x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onHandleMove = (e: PointerEvent<HTMLButtonElement>) => {
    const l = link.current
    if (!l || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    if (!l.moved) {
      if (Math.hypot(e.clientX - l.x, e.clientY - l.y) < 5) return
      l.moved = true
      startConnect(l.from)
    }
    setLinkEnd(toDesign(e.clientX, e.clientY))
  }

  const onHandleUp = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const l = link.current
    if (!l?.moved) return
    setLinkEnd(null)
    const under = document.elementFromPoint(e.clientX, e.clientY)
    const target = under?.closest<HTMLElement>('[data-node]')?.dataset.node
    if (target) connect(l.from, target)
    else if (under && canvasRef.current?.contains(under)) {
      const at = toDesign(e.clientX, e.clientY)
      openMenu(at.x, at.y, l.from)
    } else startConnect(null)
  }

  const onHandleClick = (e: MouseEvent<HTMLButtonElement>, n: SimNode) => {
    e.stopPropagation()
    const dragged = link.current?.moved
    link.current = null
    // The click that ends a drag has already been dealt with.
    if (dragged) return
    if (connectFrom && connectFrom !== n.id) connect(connectFrom, n.id)
    else startConnect(connectFrom === n.id ? null : n.id)
  }

  /** Puts another kind of component in the same place, with the same connections. */
  const swapNode = (n: SimNode, kind: Kind) => {
    const next = makeNode(n.id, kind, n.x, n.y)
    if (next.config.region && n.config.region) {
      next.config = { ...next.config, region: n.config.region, ...(next.config.zone ? { zone: p.zoneId(n.config.region, 0) } : {}) }
    }
    change({
      ...graph,
      nodes: graph.nodes.map((x) => {
        if (x.id === n.id) return next
        // An action aimed at the old component has nothing to act on any more.
        const act = x.config.action
        return act && act !== 'ask' && ACTIONS[act]?.kind === n.kind ? { ...x, config: { ...x.config, action: 'ask' } } : x
      }),
    })
  }

  /** Components of the same category that every present connection would also allow. */
  const swapsFor = (n: SimNode): Kind[] =>
    (Object.keys(CATALOG) as Kind[]).filter(
      (k) =>
        k !== n.kind &&
        CATALOG[k].category === CATALOG[n.kind].category &&
        graph.edges.every((e) => {
          const other = byId.get(e.from === n.id ? e.to : e.from)
          if (!other || (e.from !== n.id && e.to !== n.id)) return true
          return e.from === n.id ? canConnect(home, k, other.kind) : canConnect(home, other.kind, k)
        }),
    )

  const runOptions = () => ({
    startId,
    runAs,
    userContinent: continent,
    zoneOutage: outage || null,
    question: question.trim() || 'How long do I have to return an item?',
  })

  // What would let a refused or failed request through.
  const fix = canFix && result && !playing && startId && (result.outcome !== 'success' || result.denied.length > 0) ? repair(p, graph, runOptions()) : null

  const run = (design: Graph = graph) => {
    if (!startId) return
    const res = runSimulation(p, design, runOptions())
    setResult(res)
    setSent({ question: question.trim() || 'How long do I have to return an item?', action: byId.get(startId)?.config.action ?? 'ask', startId, runAs: PRINCIPALS.find((x) => x.id === runAs)?.label ?? runAs, continent, outage })
    setStep(null)
    setShown(reduced ? res.steps.length : 0)
    setTab('io')
    guide?.onRun(res)
  }

  // What the learning path asks for from outside, and what it hears back.
  const asked = useRef({ go: guide?.go ?? 0, replay: guide?.replay ?? 0 })
  const told = useRef<RunResult | null>(null)
  useEffect(() => {
    if (!guide) return
    const was = asked.current
    asked.current = { go: guide.go, replay: guide.replay }
    if (guide.go !== was.go) run()
    else if (guide.replay !== was.replay && result) {
      setStep(null)
      setShown(0)
    }
    if (result && shown >= result.steps.length && told.current !== result) {
      told.current = result
      guide.onEnd(result)
    }
  })
  const [allParts, setAllParts] = useState(false)
  const parts = guide && !allParts ? guide.kinds : (Object.keys(CATALOG) as Kind[])

  // ---- canvas interactions

  const onNodePointerDown = (e: PointerEvent<HTMLDivElement>, n: SimNode) => {
    if ((e.target as HTMLElement).closest('button.sim-handle, button.sim-delete')) return
    const rect = e.currentTarget.getBoundingClientRect()
    drag.current = { id: n.id, dx: (e.clientX - rect.left) / zoom, dy: (e.clientY - rect.top) / zoom, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onNodePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const canvas = canvasRef.current
    if (!d || !canvas) return
    const box = canvas.getBoundingClientRect()
    const rawX = Math.round((e.clientX - box.left + canvas.scrollLeft - off.x) / zoom - d.dx)
    const rawY = Math.round((e.clientY - box.top + canvas.scrollTop - off.y) / zoom - d.dy)
    const n = byId.get(d.id)
    if (!n || (!d.moved && Math.abs(n.x - rawX) < 3 && Math.abs(n.y - rawY) < 3)) return
    const x = Math.max(0, snapped(rawX))
    const y = Math.max(0, snapped(rawY))
    if (n.x === x && n.y === y) return
    const next = { ...graph, nodes: graph.nodes.map((m) => (m.id === d.id ? { ...m, x, y } : m)) }
    // The first move of a drag is one undo step; the rest join it.
    if (d.moved) quietly(next)
    else emit(next)
    d.moved = true
  }

  const onNodePointerUp = (n: SimNode) => {
    const d = drag.current
    drag.current = null
    if (d?.moved) return
    if (connectFrom && connectFrom !== n.id) {
      connect(connectFrom, n.id)
      return
    }
    select(n.id)
    setTab('config')
  }

  const onNodeKeyDown = (e: KeyboardEvent<HTMLDivElement>, n: SimNode) => {
    const step = snap ? (e.shiftKey ? GRID * 2 : GRID) : e.shiftKey ? 40 : 10
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (moves[e.key]) {
      e.preventDefault()
      const [dx, dy] = moves[e.key]
      emit({ ...graph, nodes: graph.nodes.map((m) => (m.id === n.id ? { ...m, x: Math.max(0, snapped(m.x + dx)), y: Math.max(0, snapped(m.y + dy)) } : m)) })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onNodePointerUp(n)
    } else if (e.key === 'Escape') {
      startConnect(null)
    }
  }

  const onCanvasDrop = (e: DragEvent<HTMLDivElement>) => {
    const kind = e.dataTransfer.getData('application/x-pyclan-kind') as Kind
    const canvas = canvasRef.current
    if (!kind || !CATALOG[kind] || !canvas) return
    e.preventDefault()
    const box = canvas.getBoundingClientRect()
    addNode(kind, Math.round((e.clientX - box.left + canvas.scrollLeft - off.x) / zoom - nodeW / 2), Math.round((e.clientY - box.top + canvas.scrollTop - off.y) / zoom - nodeH / 2))
  }

  // A guided canvas has no spare room to scroll into: the plane is as large as what is on show.
  // A guided plane ends just past the design, so a fitted one does not scroll; below it there is room to scroll it clear of the controls.
  const width = Math.max(room ? Math.floor((room.w - off.x) / zoom) : 960, ...nodes.map((n) => n.x + nodeW + 40))
  const height = Math.max(room ? Math.floor((room.h - off.y) / zoom) : 480, ...nodes.map((n) => n.y + nodeH + Math.max(40, Math.floor((room?.foot ?? 0) / zoom))))

  const centre = (canvas: HTMLElement, design: SimNode[], at?: number) => {
    // A design that is built on sits a little high: the guide and what gets added have room below it.
    const view = frameDesign(canvas, design, size, guide?.maxZoom ?? 1, footOf(toolsRef.current), guide?.fixed ? 0.5 : 0.35, at)
    setZoom(view.zoom)
    setOff({ x: view.x, y: view.y })
    if (at === undefined) canvas.scrollTo({ left: 0, top: 0 })
  }
  const setZoomTo = (z: number) => {
    const next = Math.min(1.5, Math.max(0.4, Math.round(z * 10) / 10))
    byHand.current = true
    // In a lesson the design stays in the middle at the new size.
    if (guided && canvasRef.current) centre(canvasRef.current, nodes, next)
    else setZoom(next)
  }
  /** Fit every shown component into the visible canvas. */
  const fit = () => {
    const canvas = canvasRef.current
    if (canvas?.hidden) return
    if (!canvas || !nodes.length) return setZoomTo(1)
    if (guided) {
      byHand.current = false
      return centre(canvas, nodes)
    }
    const right = Math.max(...nodes.map((n) => n.x + nodeW)) + 20
    const bottom = Math.max(...nodes.map((n) => n.y + nodeH)) + 20
    setZoom(Math.min(1.5, Math.max(0.4, Math.min(canvas.clientWidth / right, canvas.clientHeight / bottom))))
    canvas.scrollTo({ left: 0, top: 0 })
  }

  // The canvas of a lesson takes what the window leaves, so the design is centred again when that changes.
  const latest = useRef({ centre, nodes: graph.nodes })
  useEffect(() => {
    latest.current = { centre, nodes: graph.nodes }
  })
  useEffect(() => {
    const canvas = canvasRef.current
    if (!guided || !canvas) return
    let last = ''
    const watch = new ResizeObserver(() => {
      setRoom({ w: canvas.clientWidth, h: canvas.clientHeight, foot: footOf(toolsRef.current) })
      // The outer size, so a scrollbar that comes or goes does not count as a new canvas.
      const size = `${canvas.offsetWidth} ${canvas.offsetHeight}`
      if (size === last || byHand.current || !latest.current.nodes.length) return
      last = size
      latest.current.centre(canvas, latest.current.nodes)
    })
    watch.observe(canvas)
    return () => watch.disconnect()
  }, [guided])

  // A new design opens fitted to the canvas, shrunk if needed but never enlarged.
  useEffect(() => {
    if (graph === own.current) return
    setView('flow')
    const id = requestAnimationFrame(() => {
      own.current = graph
      const canvas = canvasRef.current
      if (!canvas || !graph.nodes.length) return
      if (guided) {
        byHand.current = false
        return latest.current.centre(canvas, graph.nodes)
      }
      const right = Math.max(...graph.nodes.map((n) => n.x + W)) + 20
      const bottom = Math.max(...graph.nodes.map((n) => n.y + H)) + 20
      const z = Math.min(1, canvas.clientWidth / right, canvas.clientHeight / bottom)
      setZoom(Math.max(0.4, Math.floor(z * 10) / 10))
      canvas.scrollTo({ left: 0, top: 0 })
    })
    return () => cancelAnimationFrame(id)
  }, [graph, guided])

  const duplicate = (id: string) => {
    const n = byId.get(id)
    if (!n) return
    const x = snapped(n.x + nodeW + GRID * 4)
    let y = snapped(n.y)
    while (!free(x, y)) y += GRID
    const copy = makeNode(newId(n.kind, graph), n.kind, x, y)
    change({ ...graph, nodes: [...graph.nodes, { ...copy, config: { ...n.config, bindings: n.config.bindings?.map((b) => ({ ...b })) } }] })
    select(copy.id)
  }

  // Keyboard shortcuts while focus is anywhere in this simulator.
  const onSimKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const t = e.target as HTMLElement
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return
    const mod = e.ctrlKey || e.metaKey
    const key = e.key.toLowerCase()
    let handled = true
    if (mod && key === 'z' && !e.shiftKey) undo()
    else if (mod && ((key === 'z' && e.shiftKey) || key === 'y')) redo()
    else if (mod && key === 'd' && selected) duplicate(selected.id)
    else if (mod || e.altKey) handled = false
    else if ((key === 'delete' || key === 'backspace') && graph.edges.some((x) => x.id === selectedEdge)) removeEdge(selectedEdge!)
    else if ((key === 'delete' || key === 'backspace') && selected) removeNode(selected.id)
    else if (key === 'escape') {
      if (connectFrom) startConnect(null)
      else select(null)
    } else if (key === 'a') openMenuCentre()
    else if (key === 'c' && selected && targetsOf(home, selected.kind).length) startConnect(selected.id)
    else if (key === 'f') fit()
    else if (key === '+' || key === '=') setZoomTo(zoom + 0.1)
    else if (key === '-' || key === '_') setZoomTo(zoom - 0.1)
    else if (key === '0') setZoomTo(1)
    else if (key === 'g') setSnap((v) => !v)
    else if (key === 'l') setLayersOpen((v) => !v)
    else if (key === 'r') run()
    else handled = false
    if (handled) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  const drawnEdges = graph.edges.flatMap((e) => {
    const a = byId.get(e.from)
    const b = byId.get(e.to)
    return a && b && shownIds.has(a.id) && shownIds.has(b.id) ? [{ e, a, b, route: edgeRoute(a, b, size) }] : []
  })
  const viewToggle = (
    <ToggleGroup
      label="View"
      animateSelection="elastic"
      options={[
        { id: 'flow', label: 'Flow', icon: <Workflow size={15} aria-hidden="true" /> },
        { id: 'sequence', label: 'Sequence', icon: <ListOrdered size={15} aria-hidden="true" /> },
      ]}
      on={[view]}
      onToggle={(v) => {
        startConnect(null)
        setMenu(null)
        setView(v)
      }}
    />
  )
  const activeNode = playing || current ? current?.nodeId : undefined
  // The packet crosses the link during the step that brings the request to its destination.
  const travelling = playing && !paused && !reduced && step === null ? result.steps[shown] : undefined
  const hop = travelling?.fromId ? travelling : current
  const activeEdge = hop?.fromId ? `${hop.fromId}->${hop.nodeId}` : undefined
  const packet = travelling?.fromId ? drawnEdges.find(({ e }) => e.id === activeEdge)?.route.d : undefined
  const packetTime = (travelling?.animMs ?? 0) / 1000 / speed
  const source = connectFrom ? byId.get(connectFrom) : undefined
  const reachedNodes = new Set(result ? result.steps.slice(0, shown).map((s) => s.nodeId) : [])
  const canvasHelp = (
    <p className={`sim-help${view === 'flow' && refusal ? ' is-refused' : ''}`} aria-live="polite">
      {view === 'sequence' ? 'Choose a message to see its details.' : refusal ? (
        <>
          {refusal.text}{' '}
          {refusal.doc && (
            <a href={refusal.doc.url} target="_blank" rel="noreferrer">
              {refusal.doc.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          )}
        </>
      ) : connectFrom
        ? `Connecting from ${CATALOG[byId.get(connectFrom)?.kind ?? 'client'].name}: select a highlighted component, click an empty spot to add a new one, or press Escape.`
        : guide
          ? guide.fixed
            ? 'Send the request and follow it. Select a component to read about it.'
            : 'Add a component, and drag from a ● handle to connect it. Select one to change it.'
          : 'Double-click to add a component. Drag from a ● handle to connect, or drop on empty space to add the next component. Select a line and press × to disconnect.'}
      {view === 'flow' && selected && !connectFrom && <span className="sim-help-below"> Settings for {CATALOG[selected.kind].name} are below.</span>}
    </p>
  )

  const needle = paletteQuery.trim().toLowerCase()
  const paletteKinds = parts.filter((k) => {
    const info = CATALOG[k]
    return !needle || `${info.name} ${info.summary} ${info.category}`.toLowerCase().includes(needle)
  })

  const shelfRow = (k: Kind, marked: boolean) => (
    <li key={k}>
      <button
        type="button"
        className="sim-palette-item"
        data-guide={marked ? `add-${k}` : undefined}
        data-cat={CATALOG[k].category}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('application/x-pyclan-kind', k)
          e.dataTransfer.effectAllowed = 'copy'
        }}
        onClick={() => addNode(k)}
      >
        <KindIcon kind={k} size={16} />
        <span className="sim-palette-name">
          <span className="visually-hidden">Add </span>
          {CATALOG[k].name}
        </span>
        <Plus size={14} aria-hidden="true" />
      </button>
    </li>
  )

  return (
    <section ref={workspaceRef} className={guide ? `sim is-guided${guide.fixed ? ' is-fixed' : ''}` : `sim is-workspace${challenge ? ' has-challenge' : ''}`} aria-label={title ?? 'Simulator'} onKeyDown={onSimKeyDown}>
      {scenarioControls && <div className="gcp-pick-current">{scenarioControls}</div>}
      <div ref={runBarRef} className="sim-topbar" data-guide-clear={guide ? true : undefined}>
        {challenge && (
          <button type="button" className="button button-outline sim-challenge-jump" onClick={() => {
            setTab('challenge')
            inspectorRef.current?.focus({ preventScroll: true })
            inspectorRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
          }}>
            <ClipboardCheck size={15} aria-hidden="true" />
            Challenge
          </button>
        )}
        {!reduced && !guide && <FlowSpeed className="sim-field sim-run-speed" value={speed} onChange={setSpeed} hideLabel />}
        {playing && (
          <button type="button" className="button button-outline" onClick={() => setShown(result!.steps.length)}>
            Go to the end
          </button>
        )}
        {result && !playing && !guide && (
          <button type="button" className="button button-outline" onClick={() => { setStep(null); setShown(0) }}>
            Replay
          </button>
        )}
        <button type="button" className="button button-accent" data-guide="send" onClick={() => run()} disabled={!startId}>
          Send request
        </button>
      </div>
      <div className="sim-layout" style={{ ['--pal-w' as string]: `${palW}px`, ['--insp-w' as string]: `${inspW}px` }}>
        {/* ---------------------------------------------------- palette */}
        {guide && !guide.fixed && (
          <aside className="sim-shelf" aria-label="Components" data-guide-clear>
            <h2 className="sim-shelf-title">Components</h2>
            <ul className="sim-parts" aria-label="Components this design needs">
              {guide.kinds.map((k) => shelfRow(k, true))}
            </ul>
            <button
              type="button"
              className="sim-shelf-more"
              data-guide-more
              aria-expanded={allParts}
              onClick={(e) => {
                setPaletteQuery('')
                setAllParts(!allParts)
                const shelf = e.currentTarget.parentElement!
                const more = e.currentTarget
                // In the column, enough of what opened is scrolled up to be seen, and no more.
                if (!allParts) requestAnimationFrame(() => shelf.scrollTo({ top: Math.max(0, Math.min(more.offsetTop - 8, more.offsetTop + 240 - shelf.clientHeight)) }))
              }}
            >
              {allParts ? 'Show fewer' : 'Show all components'}
            </button>
            {allParts && (
              <div className="sim-shelf-all">
                <label className="sim-field">
                  <span>Find a component</span>
                  <input type="search" value={paletteQuery} maxLength={LIMITS.query} onChange={(e) => setPaletteQuery(cleanQuery(e.target.value))} placeholder="Vector Search, IAM…" />
                </label>
                {CATEGORY_ORDER.map((cat) => {
                  const kinds = paletteKinds.filter((k) => CATALOG[k].category === cat)
                  if (!kinds.length) return null
                  return (
                    <details key={cat} className="sim-palette-group" open={!!needle || cat === 'Compute' || cat === 'Storage and databases'}>
                      <summary className="sim-palette-title">
                        {cat} <span className="sim-count">{kinds.length}</span>
                      </summary>
                      {/* The callout finds a component by its name in the short list, so only the others carry it here. */}
                      <ul>{kinds.map((k) => shelfRow(k, !guide.kinds.includes(k)))}</ul>
                    </details>
                  )
                })}
                {!paletteKinds.length && <p className="sim-note">No component matches that.</p>}
              </div>
            )}
          </aside>
        )}
        {!guide && <aside className="sim-palette" aria-label="Components">
          <label className="sim-field">
            <span>Find a component</span>
            <input
              type="search"
              value={paletteQuery}
              maxLength={LIMITS.query}
              onChange={(e) => setPaletteQuery(cleanQuery(e.target.value))}
              placeholder="Vector Search, IAM…"
            />
          </label>
          {CATEGORY_ORDER.map((cat) => {
            const kinds = paletteKinds.filter((k) => CATALOG[k].category === cat)
            if (!kinds.length) return null
            return (
              <details key={cat} className="sim-palette-group" open={!!needle || cat === 'Agentic AI' || cat === 'Compute' || cat === 'Storage and databases'}>
                <summary className="sim-palette-title">
                  {cat} <span className="sim-count">{kinds.length}</span>
                </summary>
                <ul>
                  {kinds.map((k) => (
                    <li
                      key={k}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-pyclan-kind', k)
                        e.dataTransfer.effectAllowed = 'copy'
                      }}
                      className="sim-palette-item"
                      data-cat={CATALOG[k].category}
                    >
                      <KindIcon kind={k} size={16} />
                      <span className="sim-palette-name">{CATALOG[k].name}</span>
                      <button type="button" className="sim-add" onClick={() => addNode(k)} aria-label={`Add ${CATALOG[k].name}`}>
                        +
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )
          })}
        </aside>}
        {!guide && <ResizeHandle value={palW} onChange={setPalW} min={220} max={480} initial={fitWidth(0.15, 240, 370)} label="components panel" />}

        {/* ---------------------------------------------------- canvas */}
        <div className="sim-centre">
          {guide && canvasHelp}
          {/* Keep the view switch mounted so the indicator can spring between its buttons. */}
          {!guide && <Layers
            showLayers={view === 'flow'}
            showTraffic={!challenge}
            open={layersOpen}
            onToggle={() => setLayersOpen((o) => !o)}
            graph={graph}
            home={home}
            categoryOf={(k) => CATALOG[k].category}
            categoryOrder={CATEGORY_ORDER}
            hiddenCats={hiddenCats}
            hiddenOn={hiddenOn}
            onCats={setHiddenCats}
            onOn={setHiddenOn}
            hiddenCount={hiddenCount}
            viewToggle={viewToggle}
            tools={
              <>
                    <button type="button" className="button button-outline sim-tool" onClick={openMenuCentre}>
                      <Plus aria-hidden="true" />
                      Add component
                    </button>
                    <button type="button" className="button button-outline sim-tool" onClick={undo} disabled={!hist.past.length} aria-label="Undo" title="Undo">
                      <Undo2 aria-hidden="true" />
                    </button>
                    <button type="button" className="button button-outline sim-tool" onClick={redo} disabled={!hist.future.length} aria-label="Redo" title="Redo">
                      <Redo2 aria-hidden="true" />
                    </button>
                    <label className="sim-snap">
                      <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} />
                      Snap to grid
                    </label>
                    <span className="sim-zoom-tools" role="group" aria-label="Zoom">
                      <button type="button" className="button button-outline sim-tool" onClick={() => setZoomTo(zoom - 0.1)} aria-label="Zoom out" disabled={zoom <= 0.4}>
                        <ZoomOut aria-hidden="true" />
                      </button>
                      <button type="button" className="text-button sim-zoom-level" onClick={() => setZoomTo(1)} title="Reset zoom to 100%">
                        {Math.round(zoom * 100)}%
                      </button>
                      <button type="button" className="button button-outline sim-tool" onClick={() => setZoomTo(zoom + 0.1)} aria-label="Zoom in" disabled={zoom >= 1.5}>
                        <ZoomIn aria-hidden="true" />
                      </button>
                      <button type="button" className="button button-outline sim-tool" onClick={fit}>
                        <Maximize aria-hidden="true" />
                        Fit
                      </button>
                    </span>
              </>
            }
          />}
          {view === 'sequence' && (
            trace && shown > 0 ? (
              <div className="sim-sequence">
                <SequenceFlow trace={trace} at={step} onAt={openStep} shown={shown} />
              </div>
            ) : (
              <div className="sim-sequence is-empty">
                <p>No request yet for this design.</p>
                <button type="button" className="button button-accent" onClick={() => run()} disabled={!startId}>
                  Send request
                </button>
              </div>
            )
          )}
          <div
            ref={canvasRef}
            hidden={view !== 'flow'}
            data-guide-spot={guide ? true : undefined}
            tabIndex={0}
            aria-label="Canvas. Press ? for keyboard shortcuts."
            className={`sim-canvas${connectFrom ? ' is-connecting' : ''}${paused ? ' is-paused' : ''}`}
            style={{ ['--flow-speed' as string]: speed }}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('application/x-pyclan-kind')) e.preventDefault()
            }}
            onDrop={onCanvasDrop}
            onClick={(e) => {
              const cls = (e.target as HTMLElement).classList
              if (e.target === e.currentTarget || cls.contains('sim-plane') || cls.contains('sim-zoom')) {
                const at = toDesign(e.clientX, e.clientY)
                if (connectFrom) openMenu(at.x, at.y, connectFrom)
                else if (e.detail === 2) openMenu(at.x, at.y)
                select(null)
              }
            }}
          >
            <div className="sim-plane" style={{ width: width * zoom, height: height * zoom, left: off.x || undefined, top: off.y || undefined }}>
            <div className="sim-zoom" style={{ width, height, transform: zoom === 1 ? undefined : `scale(${zoom})` }}>
              <svg className="sim-edges" width={width} height={height} aria-hidden="true">
                <defs>
                  <DiagramArrow id={arrowId} color="var(--diagram-line)" />
                  <DiagramArrow id={activeArrowId} color="var(--diagram-active)" />
                </defs>
                <AnimatePresence initial={false}>
                {drawnEdges.map(({ e, route }) => {
                  const active = activeEdge === e.id
                  const picked = selectedEdge === e.id || hoveredEdge === e.id
                  const flowing = (active && !!packet) || picked
                  return (
                    <m.path
                      key={e.id}
                      d={route.d}
                      className={`sim-edge diagram-connector${active ? ' is-active' : ''}${picked ? ' is-picked' : ''}${flowing ? ' is-flowing' : ''}`}
                      markerEnd={`url(#${active || picked ? activeArrowId : arrowId})`}
                      initial={from({ opacity: 0 })}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: enterDelay(e.to), duration: DUR.enter }}
                    />
                  )
                })}
                </AnimatePresence>
                {drawnEdges.map(({ e, route }) => (
                  <path
                    key={e.id}
                    d={route.d}
                    className="sim-edge-hit"
                    onPointerEnter={() => setHoveredEdge(e.id)}
                    onPointerLeave={() => setHoveredEdge(null)}
                    onClick={() => {
                      setSelectedId(null)
                      setSelectedEdge(e.id)
                      canvasRef.current?.focus({ preventScroll: true })
                    }}
                  />
                ))}
                {linkEnd && source && (
                  <path className="sim-edge is-loose diagram-connector is-flowing" d={linkCurve(source.x + nodeW, source.y + nodeH / 2, linkEnd.x, linkEnd.y)} markerEnd={`url(#${activeArrowId})`} />
                )}
              </svg>
              {packet && !reduced && (
                <m.span
                  key={shown}
                  className="sim-packet"
                  aria-hidden="true"
                  style={{ offsetPath: `path("${packet}")` }}
                  initial={{ offsetDistance: '0%', opacity: 0 }}
                  animate={{ offsetDistance: '100%', opacity: [0, 1, 1, 0] }}
                  transition={{ duration: packetTime, ease: 'linear', opacity: { duration: packetTime, times: [0, 0.12, 0.86, 1] } }}
                />
              )}
              <AnimatePresence initial={false}>
              {nodes.map((n) => {
                const info = CATALOG[n.kind]
                const connectable = !!source && source.id !== n.id && canConnect(home, source.kind, n.kind)
                const status = result ? result.steps.slice(0, shown).filter((s) => s.nodeId === n.id).at(-1)?.status : undefined
                return (
                  <m.div
                    key={n.id}
                    data-node={n.id}
                    data-guide={`node-${n.kind}`}
                    data-guide-clear={guide ? true : undefined}
                    variants={NODE_MOTION}
                    initial={from('hidden')}
                    animate={activeNode !== n.id ? 'idle' : status === 'denied' || status === 'failed' ? 'refused' : 'active'}
                    exit="hidden"
                    transition={{ duration: DUR.enter, delay: enterDelay(n.id), ease: EASE_OUT }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedId === n.id}
                    aria-label={`${info.name}, ${nodeSubtitle(p, n)}${status ? `, ${status}` : ''}`}
                    className={[
                      'sim-node',
                      selectedId === n.id && 'is-selected',
                      activeNode === n.id && 'is-active',
                      reachedNodes.has(n.id) && 'is-reached',
                      status && `is-${status}`,
                      n.config.fail && 'is-failing',
                      source && source.id !== n.id && (connectable ? 'is-target' : 'is-blocked'),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    data-cat={info.category}
                    style={{ left: n.x, top: n.y, width: nodeW, height: nodeH }}
                    onPointerDown={(e) => onNodePointerDown(e, n)}
                    onPointerMove={onNodePointerMove}
                    onPointerUp={() => onNodePointerUp(n)}
                    onKeyDown={(e) => onNodeKeyDown(e, n)}
                  >
                    <span className="sim-node-icon" aria-hidden="true">
                      <KindIcon kind={n.kind} size={20} />
                    </span>
                    <span className="sim-node-text">
                      <span className="sim-node-name" title={info.name}>{info.name}</span>
                      <span className="sim-node-sub">{nodeSubtitle(p, n)}</span>
                    </span>
                    {n.config.fail && <span className="sim-fail-badge">fails</span>}
                    {n.config.on && n.config.on !== home && (
                      <span className="sim-on-badge" title={`Planned on ${PLATFORM_NAMES[n.config.on].label}: ${PLATFORM_NAMES[n.config.on].catalog[n.kind].name}`}>
                        {PLATFORM_NAMES[n.config.on].label}
                      </span>
                    )}
                    <button
                      type="button"
                      className="sim-delete"
                      aria-label={`Delete ${info.name}`}
                      title={`Delete ${info.name}`}
                      onPointerUp={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (connectFrom === n.id) startConnect(null)
                        removeNode(n.id)
                        // Keep keyboard shortcuts (undo) working once the button is gone.
                        canvasRef.current?.focus({ preventScroll: true })
                      }}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                    {targetsOf(home, n.kind).length > 0 && (
                      <button
                        type="button"
                        data-guide={`handle-${n.kind}`}
                        className={`sim-handle${connectFrom === n.id ? ' is-on' : ''}`}
                        aria-label={`Connect ${info.name} to a service it calls`}
                        title="Drag to a component to connect, or to an empty spot to add one"
                        onPointerDown={(e) => onHandleDown(e, n)}
                        onPointerMove={onHandleMove}
                        onPointerUp={onHandleUp}
                        onPointerCancel={() => {
                          link.current = null
                          setLinkEnd(null)
                          startConnect(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
                        }}
                        onClick={(e) => onHandleClick(e, n)}
                      />
                    )}
                  </m.div>
                )
              })}
              </AnimatePresence>
              {drawnEdges.map(({ e, a, b, route }) => {
                const what = `Disconnect ${CATALOG[a.kind].name} from ${CATALOG[b.kind].name}`
                return (
                  <button
                    key={e.id}
                    type="button"
                    className={`sim-delete sim-disconnect${selectedEdge === e.id || hoveredEdge === e.id ? ' is-on' : ''}`}
                    style={{ left: route.x, top: route.y }}
                    aria-label={what}
                    title={what}
                    onPointerEnter={() => setHoveredEdge(e.id)}
                    onPointerLeave={() => setHoveredEdge(null)}
                    onClick={(ev) => {
                      ev.stopPropagation()
                      removeEdge(e.id)
                      canvasRef.current?.focus({ preventScroll: true })
                    }}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )
              })}
              {graph.nodes.length === 0 && (
                <p className="sim-empty">Double-click here to add a component, or press + in the list. Start with Users.</p>
              )}
            </div>
            {menu && (
              <AddMenu
                title={menu.from ? `Add what ${CATALOG[byId.get(menu.from)?.kind ?? 'client'].name} calls` : 'Add a component'}
                kinds={menu.from ? targetsOf(home, byId.get(menu.from)?.kind ?? 'client').filter((k) => parts.includes(k)) : parts}
                catalog={CATALOG}
                categoryOrder={CATEGORY_ORDER}
                left={menu.left}
                top={menu.top}
                onPick={pickFromMenu}
                onClose={closeMenu}
              />
            )}
            </div>
          </div>
          {/* A lesson has no toolbar above its canvas, so the few controls it needs stand in a corner of it. */}
          {guide && (
            <div ref={toolsRef} className="sim-view-tools" role="group" aria-label="Canvas controls" data-guide-clear>
              <button type="button" className="button button-outline sim-tool" onClick={() => setZoomTo(zoom - 0.1)} aria-label="Zoom out" title="Zoom out" disabled={zoom <= 0.4}>
                <ZoomOut aria-hidden="true" />
              </button>
              <button type="button" className="text-button sim-zoom-level" onClick={() => setZoomTo(1)} aria-label={`Zoom ${Math.round(zoom * 100)}%. Reset to 100%`} title="Reset zoom to 100%">
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" className="button button-outline sim-tool" onClick={() => setZoomTo(zoom + 0.1)} aria-label="Zoom in" title="Zoom in" disabled={zoom >= 1.5}>
                <ZoomIn aria-hidden="true" />
              </button>
              <button type="button" className="button button-outline sim-tool" onClick={fit} aria-label="Fit to the canvas" title="Fit to the canvas">
                <Maximize aria-hidden="true" />
              </button>
              {!guide.fixed && (
                <>
                  <button type="button" className="button button-outline sim-tool sim-undo" onClick={undo} disabled={!hist.past.length} aria-label="Undo" title="Undo">
                    <Undo2 aria-hidden="true" />
                  </button>
                  <button type="button" className="button button-outline sim-tool" onClick={redo} disabled={!hist.future.length} aria-label="Redo" title="Redo">
                    <Redo2 aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* In a lesson the line shows only while the request is on its way. */}
          <div className={guide && !playing ? 'sim-progress is-idle' : 'sim-progress'} aria-hidden="true">
            {result && <m.div className="sim-progress-bar" initial={{ scaleX: 0 }} animate={{ scaleX: result.steps.length ? shown / result.steps.length : 1 }} />}
          </div>
          {!guide && canvasHelp}
        </div>

        {guide?.beside?.({ result, trace, at: result ? Math.max(0, Math.min(step ?? shown - 1, result.steps.length - 1)) : -1 })}
        {!guide && <ResizeHandle value={inspW} onChange={setInspW} min={300} max={640} initial={fitWidth(0.2, 320, 500)} label="details panel" side="right" />}
        {/* ---------------------------------------------------- inspector */}
        {/* A lesson's callout keeps off the details: they hold the settings to change and the results to read. */}
        <aside ref={inspectorRef} tabIndex={challenge ? -1 : undefined} className="sim-inspector" aria-label="Details" data-guide="details" data-guide-clear={guide ? true : undefined}>
          <div className="sim-tabs" role="tablist" aria-label="Details">
            {PANEL_GROUPS.filter((g) => {
              if (g.id === 'traffic') return !challenge
              if (g.id === 'challenge') return !!challenge
              return !(guide?.fixed && g.id === 'request')
            }).map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={panelGroup.id === g.id}
                className="sim-tab"
                onClick={() => setTab(panelGroup.id === g.id ? tab : g.tabs[0].id)}
              >
                {g.label}
                <ActiveMark on={panelGroup.id === g.id} group={`${markId}-tabs`} className="tab-mark" />
              </button>
            ))}
          </div>
          {panelGroup.tabs.length > 1 && (
            <div className="sim-subtabs" role="group" aria-label={`${panelGroup.label} views`}>
              {panelGroup.tabs.map((t) => (
                <button key={t.id} type="button" className="sim-subtab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                  {t.label}
                  <ActiveMark on={tab === t.id} group={`${markId}-sub`} className="seg-mark" />
                </button>
              ))}
            </div>
          )}
          <TabPanel id={tab}>
          {tab === 'traffic' && <TrafficCost platform={p} graph={graph} traffic={traffic} onTraffic={setTraffic} onConfig={updateNode} />}
          {tab === 'challenge' && challenge && (
            <ChallengeBrief {...challenge} onReset={() => {
              setResult(null)
              setSent(null)
              setShown(0)
              setStep(null)
              select(null)
              closeMenu()
              challenge.onReset()
            }} />
          )}
          {tab === 'request' && (
            <div className="sim-request">
              <label className="sim-field">
                <span>Start from</span>
                <select value={startId} onChange={(e) => setStartChoice(e.target.value)} disabled={!starts.length}>
                  {starts.length === 0 && <option value="">Add Users, a bucket or a schedule</option>}
                  {starts.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.kind === 'client' ? 'Users send a request' : n.kind === 'scheduler' ? 'The clock: it is 02:00' : `Upload to ${n.id}`}
                    </option>
                  ))}
                </select>
              </label>
              {startNode?.kind === 'client' && (
                <label className="sim-field">
                  <span>Action</span>
                  <select value={startAction} onChange={(e) => updateNode(startNode.id, { action: e.target.value as ActionId })}>
                    <option value="ask">Ask the app a question</option>
                    {availableActions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {CATALOG[a.kind].name}: {a.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Choice
                label="Run as"
                value={runAs}
                options={PRINCIPALS.filter((p) => p.kind === 'user').map((p) => [p.id, p.label] as [PrincipalId, string])}
                onChange={setRunAs}
              />
              <Choice<Continent> label="Users are in" value={continent} options={[['Americas', 'Americas'], ['Europe', 'Europe'], ['Asia', 'Asia']]} onChange={setContinent} />
              <Choice
                label="Zone outage"
                value={zones.includes(outage) ? outage : ''}
                options={[['', 'None'], ...zones.map((z) => [z, `${z} down`] as [string, string])]}
                onChange={setOutage}
              />
              {startNode?.kind === 'client' && startAction === 'ask' && (
                <label className="sim-field sim-field-wide">
                  <span>Question</span>
                  <input value={question} onChange={(e) => setQuestion(cleanText(e.target.value, 120, { singleLine: true }))} maxLength={120} />
                </label>
              )}
            </div>
          )}
          {panelGroup.id === 'run' && !result && (
            guide?.empty?.('results') ?? <p className="sim-note">Press Send request to send one through the design. Its input, output, logs, trace and cost appear here.</p>
          )}
          {tab === 'io' && result && (
            <>
          <div className={`sim-summary is-${result.outcome}`} role="status">
            <p className="sim-summary-title">{playing ? 'Running…' : result.summary}</p>
            {!playing && (
              <p className="sim-summary-meta">
                {startNode?.kind === 'scheduler' ? 'Started in' : 'Response in'} {formatMs(result.responseMs)}
                {result.totalMs > result.responseMs && ` · background work finishes at ${formatMs(result.totalMs)}`}
              </p>
            )}
          </div>
          {fix && (
            <div className="sim-fix">
              <p>To let this request through:</p>
              <ul>
                {fix.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <button
                type="button"
                className="button button-accent"
                onClick={() => {
                  change(fix.graph)
                  run(fix.graph)
                }}
              >
                Fix and send again
              </button>
            </div>
          )}

            </>
          )}
          {tab === 'io' && trace && <StepTrace trace={trace} at={step} onAt={openStep} shown={shown} />}

          {tab === 'events' && result && (
            <div className="sim-events">
              <p className="sim-note">Each event as the request reaches it, with the simulated time since it started.</p>
              <ol role="log" aria-live="polite">
                {result.steps.slice(0, shown).map((s) => (
                  <li key={s.id} className={`sim-event is-${s.status}`}>
                    <span className="sim-event-time">+{s.t < 1 ? "0 ms" : formatMs(s.t)}</span>
                    <span className="sim-event-where">{CATALOG[graph.nodes.find((n) => n.id === s.nodeId)?.kind ?? 'client']?.name ?? s.nodeId}</span>
                    <span className="sim-event-status">{EVENT_STATUS[s.status]}</span>
                    <span className="sim-event-what">{s.title}</span>
                  </li>
                ))}
              </ol>
              {shown < result.steps.length && <p className="sim-note">{result.steps.length - shown} more to come.</p>}
            </div>
          )}

          {tab === 'logs' && result && (
            <div className="sim-logs" role="log">
              <p className="sim-note">{p.ui.logsNote}</p>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Severity</th>
                    <th scope="col">Resource</th>
                    <th scope="col">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {result.logs.map((l, i) => (
                    <tr key={i} className={`sev-${l.severity.toLowerCase()}`}>
                      <td>+{formatMs(l.t)}</td>
                      <td>{l.severity}</td>
                      <td>
                        <code>{l.resource}</code>
                      </td>
                      <td>{l.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'trace' && result && (
            <div className="sim-trace">
              <p className="sim-note">{p.ui.traceNote}</p>
              <ul>
                {result.spans.map((s) => {
                  const total = Math.max(result.totalMs, 1)
                  return (
                    <li key={s.id} className={`sim-span${s.status === 'error' ? ' is-error' : ''}${s.async ? ' is-async' : ''}`}>
                      <span className="sim-span-name" style={{ paddingLeft: s.depth * 12 }}>
                        {s.name}
                      </span>
                      <span className="sim-span-track">
                        <span
                          className="sim-span-bar"
                          style={{ left: `${(s.start / total) * 100}%`, width: `${Math.max((s.duration / total) * 100, 0.6)}%` }}
                        />
                      </span>
                      <span className="sim-span-time">{formatMs(s.duration)}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {tab === 'cost' && result && (
            <div className="sim-cost">
              <p className="sim-note">
                Units compare relative cost for this one request. They are not prices. See the{' '}
                <a href={p.ui.pricing.url} target="_blank" rel="noreferrer">
                  {p.ui.pricing.label}
                </a>{' '}
                for real figures.
              </p>
              <table>
                <tbody>
                  {result.cost.map((c, i) => (
                    <tr key={i}>
                      <th scope="row">{c.label}</th>
                      <td>{c.note}</td>
                      <td className="num">{c.units.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="sim-cost-total">
                    <th scope="row">This request</th>
                    <td />
                    <td className="num">{result.cost.reduce((a, c) => a + c.units, 0).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
              {result.standing.length > 0 && (
                <>
                  <h4>Billed even with no requests</h4>
                  <ul className="sim-standing">
                    {result.standing.map((s, i) => (
                      <li key={i}>
                        <strong>{s.label}:</strong> {s.note}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          {tab === 'config' &&
            (selected ? (
            <Inspector
              key={selected.id}
              node={selected}
              graph={graph}
              canCall={targetsOf(home, selected.kind).length > 0}
              onConfig={(c) => updateNode(selected.id, c)}
              onRemove={() => removeNode(selected.id)}
              onRemoveEdge={removeEdge}
              onConnect={() => startConnect(selected.id)}
              onAddCalled={() => openMenuBeside(selected)}
              callers={graph.nodes.filter((n) => n.id !== selected.id && canConnect(home, n.kind, selected.kind))}
              onConnectFrom={(id) => connect(id, selected.id)}
              swaps={swapsFor(selected)}
              onSwap={(k) => swapNode(selected, k)}
            />
          ) : (
            guide?.empty?.('selection') ?? <div className="sim-inspector-empty">
              <h3>Nothing selected</h3>
              <p>Select a component on the canvas to change its settings, grant access on IAM, or switch on a failure.</p>
              <p className="sim-note">
                Times are illustrative and play back on a stepped scale, so nothing waits in real time. Steps link to
                the {p.name} page they are based on.
              </p>
            </div>
            ))}
          </TabPanel>
        </aside>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- inspector

interface InspectorProps {
  node: SimNode
  graph: Graph
  /** Whether this kind of component can call another. */
  canCall: boolean
  onConfig: (c: Partial<NodeConfig>) => void
  onRemove: () => void
  onRemoveEdge: (id: string) => void
  /** Opens the list of new components this one can call. */
  onAddCalled: () => void
  /** Components in the design that may call this one. */
  callers: SimNode[]
  onConnectFrom: (id: string) => void
  /** Components that could take this one's place. */
  swaps: Kind[]
  onSwap: (k: Kind) => void
  onConnect: () => void
}

interface LayersProps {
  showLayers: boolean
  showTraffic: boolean
  open: boolean
  onToggle: () => void
  graph: Graph
  home: PlatformKey
  categoryOf: (k: Kind) => Category
  categoryOrder: Category[]
  hiddenCats: Set<Category>
  hiddenOn: Set<PlatformKey>
  onCats: (s: Set<Category>) => void
  onOn: (s: Set<PlatformKey>) => void
  hiddenCount: number
  viewToggle: ReactNode
  /** Other canvas tools shown in the same bar. */
  tools?: ReactNode
}

/**
 * Layers: show or hide groups of components on the canvas, by the
 * platform each is planned on and by the kind of service. Hiding only
 * changes the view; runs and costs still use the whole design.
 */
function Layers({ showLayers, showTraffic, open, onToggle, graph, home, categoryOf, categoryOrder, hiddenCats, hiddenOn, onCats, onOn, hiddenCount, viewToggle, tools }: LayersProps) {
  const panelId = useId()
  const count = <T,>(key: (n: SimNode) => T, v: T) => graph.nodes.filter((n) => key(n) === v).length
  const onOf = (n: SimNode) => n.config.on ?? home
  const platforms = (Object.keys(PLATFORM_NAMES) as PlatformKey[]).filter((k) => k === home || count(onOf, k) > 0)
  const cats = categoryOrder.filter((c) => count((n) => categoryOf(n.kind), c) > 0)
  const flip = <T,>(set: Set<T>, v: T, apply: (s: Set<T>) => void) => {
    const next = new Set(set)
    if (next.has(v)) next.delete(v)
    else next.add(v)
    apply(next)
  }
  return (
    <div className="sim-layers">
      <div className="sim-toolbar" role="toolbar" aria-label={showLayers ? 'Canvas tools' : 'View tools'}>
        {viewToggle}
        {showLayers && (
          <div className="sim-tool-strip">
            {tools}
            <button type="button" className="button button-outline sim-tool" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
              <LayersIcon aria-hidden="true" />
              Layers{hiddenCount > 0 ? ` · ${hiddenCount} hidden` : ''}
            </button>
            {hiddenCount > 0 && (
              <button type="button" className="text-button" onClick={() => { onCats(new Set()); onOn(new Set()) }}>
                Show all
              </button>
            )}
          </div>
        )}
      </div>
      {showLayers && <div className="sim-layers-popover"><Collapse open={open}>
        <div id={panelId} className="sim-layers-panel">
          <div className="sim-layer-row" role="group" aria-label="Platform">
            <span className="sim-layer-title">Platform</span>
            {platforms.map((k) => (
              <button key={k} type="button" className="sim-layer" aria-pressed={!hiddenOn.has(k)} onClick={() => flip(hiddenOn, k, onOn)}>
                {hiddenOn.has(k) ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                {PLATFORM_NAMES[k].label} <span className="sim-count">{count(onOf, k)}</span>
              </button>
            ))}
          </div>
          <div className="sim-layer-row" role="group" aria-label="Kind of service">
            <span className="sim-layer-title">Kind of service</span>
            {cats.map((c) => (
              <button key={c} type="button" className="sim-layer" aria-pressed={!hiddenCats.has(c)} onClick={() => flip(hiddenCats, c, onCats)}>
                {hiddenCats.has(c) ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                {c} <span className="sim-count">{count((n) => categoryOf(n.kind), c)}</span>
              </button>
            ))}
          </div>
          <p className="sim-note">
            Hiding layers only changes what you see. Runs and costs use the whole design.
            {showTraffic && platforms.length === 1 && ' To plan a component on another platform, use Plan on in the Traffic tab.'}
          </p>
        </div>
      </Collapse></div>}
    </div>
  )
}

function Inspector({ node, graph, canCall, onConfig, onRemove, onRemoveEdge, onConnect, onAddCalled, callers, onConnectFrom, swaps, onSwap }: InspectorProps) {
  const p = usePlatform()
  const { catalog: CATALOG, regions: REGIONS, principals: PRINCIPALS, roles: ROLES } = p
  const info = CATALOG[node.kind]
  const c = node.config
  const [principal, setPrincipal] = useState<PrincipalId>('user:asha')
  const [role, setRole] = useState<RoleId>(ROLES[0].id)
  const opt = (key: SettingKey, fallback: [string, string][]) => p.ui.options[key] ?? fallback
  const label = (key: SettingKey, fallback: string) => p.ui.labels[key] ?? fallback
  const on = (key: SettingKey) => shows(p, node.kind, key)
  const out = graph.edges.filter((e) => e.from === node.id)
  const into = graph.edges.filter((e) => e.to === node.id)
  const name = (id: string) => CATALOG[graph.nodes.find((n) => n.id === id)?.kind ?? 'client'].name

  const select = <T extends string>(label: string, value: T, options: [T, string][], set: (v: T) => void) => (
    <Choice label={label} value={value} options={options} onChange={set} />
  )

  return (
    <div className="sim-inspect">
      <p className="sim-inspect-cat">{info.category}</p>
      <h3>{info.name}</h3>
      <p className="sim-inspect-summary">{info.summary}</p>
      {swaps.length > 0 && (
        <label className="sim-field sim-swap">
          <span>Try another approach</span>
          <select value={node.kind} onChange={(e) => onSwap(e.target.value as Kind)}>
            <option value={node.kind}>{info.name}</option>
            {swaps.map((k) => (
              <option key={k} value={k}>
                Swap for {CATALOG[k].name}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="sim-inspect-fields">
        {c.region !== undefined &&
          select('Region', c.region, REGIONS.map((r) => [r.id, r.label]), (region) =>
            onConfig({ region, ...(c.zone ? { zone: p.zoneId(region, 0) } : {}) }),
          )}
        {c.zone !== undefined && !(node.kind === 'files' && c.ha) &&
          select('Zone', c.zone, [0, 1, 2].map((i) => [p.zoneId(c.region ?? '', i), p.zoneId(c.region ?? '', i)]), (zone) => onConfig({ zone }))}
        {node.kind === 'storage' && (
          <>
            {select<StorageClass>(
              'Storage class',
              storageClassOf(p, c.storageClass).id,
              p.storageClasses.map((k) => [k.id, k.minDays ? `${k.label} (min ${k.minDays} days)` : k.label]),
              (storageClass) => onConfig({ storageClass }),
            )}
            {on('locationType') &&
              select('Location type', c.locationType ?? 'region', [['region', 'Region'], ['dual-region', 'Dual-region'], ['multi-region', 'Multi-region']], (locationType) => onConfig({ locationType }))}
          </>
        )}
        {(node.kind === 'run' || node.kind === 'functions') && (
          <>
            {on('auth') && select(label('auth', 'Authentication'), c.auth ?? 'iam', opt('auth', [['iam', 'Require IAM (Run Invoker)'], ['public', 'Public: no IAM check']]) as ['iam' | 'public', string][], (auth) => onConfig({ auth }))}
            {on('minInstances') &&
              select(label('minInstances', 'Minimum instances'), String(c.minInstances ?? 0), opt('minInstances', [['0', '0: scale to zero'], ['1', '1: keep one warm']]), (v) => onConfig({ minInstances: v === '1' ? 1 : 0 }))}
          </>
        )}
        {node.kind === 'sql' && select(label('ha', 'High availability'), c.ha ? 'on' : 'off', opt('ha', [['off', 'Off: one zone'], ['on', 'On: standby in a second zone']]), (v) => onConfig({ ha: v === 'on' }))}
        {node.kind === 'files' && select(label('fileZones', 'Where files are kept'), c.ha ? 'on' : 'off', opt('fileZones', [['off', 'One zone'], ['on', 'Several zones']]), (v) => onConfig({ ha: v === 'on' }))}
        {node.kind === 'memorystore' && (
          <>
            {select(label('tier', 'Tier'), c.tier ?? 'basic', opt('tier', [['basic', 'Basic: one node'], ['standard', 'Standard: replica in another zone']]) as ['basic' | 'standard', string][], (tier) => onConfig({ tier }))}
            {select('This request', c.cache ?? 'miss', [['miss', 'Cache miss'], ['hit', 'Cache hit (repeat question)']], (cache) => onConfig({ cache }))}
          </>
        )}
        {node.kind === 'dns' && select('This visitor', c.cache ?? 'miss', [['miss', 'First visit: asks for the address'], ['hit', 'Back within the TTL: remembers it']], (cache) => onConfig({ cache }))}
        {node.kind === 'waf' && (
          <>
            {select('This request', c.traffic ?? 'normal', [['normal', 'A customer’s search'], ['attack', 'An attack: SQL in the search field']], (traffic) => onConfig({ traffic }))}
            {select(label('onMatch', 'When a rule matches'), c.onMatch ?? 'block', opt('onMatch', [['block', 'Block with 403'], ['count', 'Only count it in the log']]) as ['block' | 'count', string][], (onMatch) => onConfig({ onMatch }))}
          </>
        )}
        {node.kind === 'bi' && select(label('board', 'Where the numbers come from'), c.cache ?? 'miss', opt('board', [['miss', 'Live: ask the data source each time'], ['hit', 'Copy: from the last refresh']]) as ['miss' | 'hit', string][], (cache) => onConfig({ cache }))}
        {node.kind === 'cdn' && select('This request', c.cache ?? 'miss', [['miss', 'Cache miss'], ['hit', 'Cache hit']], (cache) => onConfig({ cache }))}
        {node.kind === 'gke' && select(label('clusterType', 'Cluster type'), c.clusterType ?? 'zonal', opt('clusterType', [['zonal', 'Zonal'], ['regional', 'Regional']]) as ['zonal' | 'regional', string][], (clusterType) => onConfig({ clusterType, ...(clusterType === 'regional' ? {} : { zone: c.zone ?? p.zoneId(c.region ?? '', 0) }) }))}
        {node.kind === 'gemini' && select('Model size', c.model ?? 'flash', [['flash', `${p.modelLabels.flashShort}: faster, cheaper`], ['pro', `${p.modelLabels.proShort}: stronger reasoning, slower`]], (model) => onConfig({ model }))}
        {node.kind === 'pubsub' && on('retry') && select(label('retry', 'Retry policy'), c.retry ?? 'immediate', opt('retry', [['immediate', 'Immediate redelivery (default)'], ['backoff', 'Exponential backoff']]) as ['immediate' | 'backoff', string][], (retry) => onConfig({ retry }))}
        {!['client', 'iam'].includes(node.kind) && (
          <label className="sim-check">
            <input type="checkbox" checked={!!c.fail} onChange={(e) => onConfig({ fail: e.target.checked })} />
            <span>Make this component fail{node.kind === 'gemini' || node.kind === 'embeddings' ? ' (429 rate limit)' : ' (503)'}</span>
          </label>
        )}
      </div>

      {node.kind === 'iam' && (
        <div className="sim-iam">
          <h4>Grants</h4>
          <p className="sim-note">{p.ui.iamNote}</p>
          <div className="sim-iam-form">
            {select('Principal', principal, PRINCIPALS.map((p) => [p.id, p.label]), setPrincipal)}
            {select(p.ui.grantWord, role, ROLES.map((r) => [r.id, r.title]), setRole)}
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                const bindings = c.bindings ?? []
                if (!bindings.some((b) => b.principal === principal && b.role === role))
                  onConfig({ bindings: [...bindings, { principal, role }] })
              }}
            >
              Grant
            </button>
          </div>
          <p className="sim-note">{ROLES.find((r) => r.id === role)?.grants}.</p>
          {(c.bindings ?? []).length === 0 ? (
            <p className="sim-note">No grants yet, so every IAM check is denied.</p>
          ) : (
            <ul className="sim-bindings">
              {(c.bindings ?? []).map((b) => (
                <li key={`${b.principal}|${b.role}`}>
                  <span>
                    <strong>{PRINCIPALS.find((p) => p.id === b.principal)?.label}</strong>
                    <code>{b.role}</code>
                  </span>
                  <button
                    type="button"
                    className="sim-link-button"
                    onClick={() => onConfig({ bindings: (c.bindings ?? []).filter((x) => x !== b) })}
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {node.kind !== 'iam' && node.kind !== 'client' && (
        <div className="sim-calls">
          <h4>Called by</h4>
          {into.length === 0 ? (
            <p className="sim-note">{callers.length ? 'Nothing yet, so a request never reaches it. Connect it from:' : 'Nothing yet, and nothing in this design can call it.'}</p>
          ) : (
            <ul>
              {into.map((e) => (
                <li key={e.id}>
                  <span>← {name(e.from)}</span>
                  <button type="button" className="sim-link-button" onClick={() => onRemoveEdge(e.id)}>
                    Disconnect
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="sim-calls-actions">
            {callers
              .filter((n) => !into.some((e) => e.from === n.id))
              .map((n) => (
                <button key={n.id} type="button" className="sim-layer" aria-label={`Connect from ${CATALOG[n.kind].name}`} onClick={() => onConnectFrom(n.id)}>
                  <Plus size={14} aria-hidden="true" />
                  {CATALOG[n.kind].name}
                </button>
              ))}
          </div>
        </div>
      )}

      {(canCall || out.length > 0) && (
        <div className="sim-calls">
          <h4>Calls</h4>
          {out.length === 0 ? (
            <p className="sim-note">Not connected to anything yet.</p>
          ) : (
            <ul>
              {out.map((e) => (
                <li key={e.id}>
                  <span>→ {name(e.to)}</span>
                  <button type="button" className="sim-link-button" onClick={() => onRemoveEdge(e.id)}>
                    Disconnect
                  </button>
                </li>
              ))}
            </ul>
          )}
          {canCall && (
            <div className="sim-calls-actions">
              <button type="button" className="button button-outline" onClick={onConnect}>
                Connect to…
              </button>
              <button type="button" className="button button-outline" onClick={onAddCalled}>
                Add and connect…
              </button>
            </div>
          )}
        </div>
      )}

      <details className="sim-more">
        <summary>When to use it</summary>
        <ul>
          {info.bestFor.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        {info.gotchas.length > 0 && (
          <>
            <p className="sim-more-title">Watch out for</p>
            <ul>
              {info.gotchas.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </>
        )}
      </details>

      <ul className="sim-docs">
        {info.docs.map((d) => (
          <li key={d.url}>
            <a href={d.url} target="_blank" rel="noreferrer">
              {d.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>

      <button type="button" className="sim-remove" onClick={onRemove}>
        Remove {info.name}
      </button>
    </div>
  )
}
