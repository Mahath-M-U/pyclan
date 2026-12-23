import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Code2, Files, Hammer, HeartPulse, ListChecks, ListOrdered, PanelRight, Play, RadioTower, RotateCcw, TriangleAlert, Waves, Waypoints, Webhook, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { LoadedDesign } from '../components/ProcessDesigns'
import { SidePanel } from '../components/SidePanel'
import { Messages } from '../components/StepTrace'
import { SubTabs } from '../components/SubTabs'
import { ToggleGroup } from '../components/ToggleGroup'
import { clearFlow, peekFlow } from '../lib/handoff'
import { navigate, pathParts } from '../lib/router'
import { ActiveMark, TabPanel } from '../motion/Motion'
import { CallBar, CallFault, CallPicture } from './CallSteps'
import { styleProblem } from './callTrace'
import type { CallSettings, Fault } from './callTrace'
import { callOf } from './callView'
import { changeBetween } from './change'
import type { Change } from './change'
import { Blocked, Ends, Option, PlanOptions, Settings } from './ConnectParts'
import { Care, Code, Faults, LayerCard, Setup } from './ConnectViews'
import { flowPlan } from './ends'
import { DEFAULT_FLOW, runFlow } from './engine'
import type { FlowSettings } from './engine'
import { planChange } from './layers'
import type { LayerId, Plan } from './plan'
import { CONNECT_VIEWS, connectPath, connected, pairFlow, session } from './session'
import type { ConnectView } from './session'
import { serviceOf } from './services'
import { TrafficView } from './TrafficView'
import { useCall } from './useCall'

const STYLES: { id: FlowSettings['style']; label: string; icon: LucideIcon }[] = [
  { id: 'api', label: 'API call', icon: Webhook },
  { id: 'events', label: 'Events', icon: RadioTower },
  { id: 'cdc', label: 'Changes', icon: ListOrdered },
  { id: 'batch', label: 'Files', icon: Files },
]

const EXAMPLES: { group: string; pairs: { label: string; from: string; to: string; flow?: Partial<FlowSettings> }[] }[] = [
  {
    group: 'One system asks another',
    pairs: [
      { label: 'ADK agent reads S3', from: 'gcp-adk', to: 'aws-storage' },
      { label: 'ADK agent reads SAP', from: 'gcp-adk', to: 'sap-s4cloud' },
      { label: 'Joule agent reads S3', from: 'sap-joule', to: 'aws-storage' },
      { label: 'Cloud Run asks Azure OpenAI', from: 'gcp-run', to: 'azure-gemini' },
      { label: 'Lambda reads Infor LN', from: 'aws-functions', to: 'infor-ln' },
      { label: 'BTP reaches SAP on-premises', from: 'sap-is', to: 'sap-s4private' },
      { label: 'GitHub deploys without keys', from: 'other-github', to: 'aws-storage' },
    ],
  },
  {
    group: 'Records that must arrive',
    pairs: [
      { label: 'SAP sends events to BigQuery', from: 'sap-s4private', to: 'gcp-bigquery', flow: { style: 'events' } },
      { label: 'Lambda creates an SAP order', from: 'aws-functions', to: 'sap-s4cloud', flow: { access: 'write', buffer: true, deadLetter: true, idempotent: true } },
      { label: 'Nightly files to Snowflake', from: 'azure-functions', to: 'other-snowflake', flow: { style: 'batch' } },
    ],
  },
]
const PAIRS = EXAMPLES.flatMap((g) => g.pairs)

/** The two services and the part of the page an address names. The simulator’s old address has no services. */
function addressed(): { pair?: [string, string]; view: ConnectView } {
  const [, tab, ...rest] = pathParts()
  const [f, t] = [serviceOf(rest[0]), serviceOf(rest[1])]
  const pair = tab === 'connect' && f?.call && t?.accept && f.id !== t.id ? ([f.id, t.id] as [string, string]) : undefined
  const part = tab === 'simulator' ? rest[0] : rest[2]
  return { pair, view: CONNECT_VIEWS.find((v) => v === part) ?? 'call' }
}

const same = (s: FlowSettings, pair: [string, string]) => s.fromId === pair[0] && s.toId === pair[1]

/** Any two services: the call between them, the traffic, and what it takes to build and run. */
export function ConnectTab() {
  const { pair, view: asked } = addressed()
  // A blueprint can hand over its ERP flow as the starting settings.
  const [handed] = useState(peekFlow)
  const [s, setS] = useState<FlowSettings>(() => (handed ? connected({ ...DEFAULT_FLOW, ...(handed as Partial<FlowSettings>) }) : pair && !same(session.flow, pair) ? pairFlow(...pair) : session.flow))
  const [kept] = useState(() => !handed && s === session.flow)
  const [loaded, setLoaded] = useState(kept ? session.loaded : undefined)
  const [fault, setFault] = useState<Fault>(kept ? session.fault : 'none')
  /** The settings are in a panel of their own, so that the page starts with the picture. */
  const [setting, setSetting] = useState(false)
  const [change, setChange] = useState<{ plan?: ReturnType<typeof planChange>; flow?: Change }>({})

  const start = (next: FlowSettings) => {
    setS(next)
    setLoaded(undefined)
    setFault('none')
    setChange({})
  }
  // Back and Forward can name other services than the ones shown.
  const path = pair?.join()
  const [lastPath, setLastPath] = useState(path)
  if (path !== lastPath) {
    setLastPath(path)
    if (pair && !same(s, pair)) start(pairFlow(...pair))
  }

  const p = flowPlan(s)
  const c = callOf(p, s, fault)
  const flow = { ...s, style: c.style }
  const r = runFlow(flow, p.locked)
  const view: ConnectView = asked === 'code' && !p.snippets.length ? 'call' : asked

  useEffect(() => clearFlow(), [])
  useEffect(() => {
    session.flow = s
    session.loaded = loaded
    session.fault = fault
  }, [s, loaded, fault])
  // The simulator’s old address becomes the one that can be shared.
  useEffect(() => {
    if (pathParts()[1] !== 'simulator') return
    navigate(connectPath(s.fromId!, s.toId!, handed ? 'traffic' : view), { replace: true })
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (patch: Partial<FlowSettings>) => {
    const next = connected({ ...s, ...patch })
    const plan = flowPlan(next)
    setS(next)
    setChange({ plan: planChange(p, plan), flow: changeBetween(r, runFlow({ ...next, style: callOf(plan, next).style }, plan.locked)) })
  }
  /** Stays in the same part of the page, so that two connections can be compared. */
  const open = (from: string, to: string, patch?: Partial<FlowSettings>) => {
    start(pairFlow(from, to, patch))
    navigate(connectPath(from, to, view))
  }

  const example = PAIRS.findIndex((x) => x.from === s.fromId && x.to === s.toId)
  const waits = c.style !== 'api' || c.buffer
  const problem = (id: FlowSettings['style']) => styleProblem(p, id)
  const accessWhy = waits && p.to.accept?.write ? 'Records that wait on the way are always written at the end.' : undefined
  const style = STYLES.find((x) => x.id === c.style)!.label
  const access = p.options.access === 'write' ? 'write' : p.to.accept?.write ? 'read' : 'use'

  return (
    <div className="con">
      <LoadedDesign design={loaded} />
      <Ends from={p.from} to={p.to} onChange={(f, t) => open(f, t)}>
        <Settings
          main={p.blocked ? 'Not directly' : `${style}, ${access}`}
          more={p.blocked ? 'See the examples' : `${p.options.network === 'private' ? 'Private' : 'Internet with TLS'}, ${p.options.signIn === 'key' ? 'stored secret' : 'no stored secret'}`}
          open={setting}
          onOpen={() => setSetting(true)}
        />
      </Ends>

      <SidePanel
        title="How they are joined"
        open={setting}
        onClose={() => setSetting(false)}
        foot={
          <>
            <button type="button" className="button button-outline" title="Back to sound settings for these two services" onClick={() => start(pairFlow(s.fromId!, s.toId!, example < 0 ? undefined : PAIRS[example].flow))}>
              <RotateCcw size={15} aria-hidden="true" />
              Reset
            </button>
            <button type="button" className="button button-accent" onClick={() => setSetting(false)}>
              Done
            </button>
          </>
        }
      >
        {!p.blocked && (
          <>
            <p className="con-summary">
              {p.summary}{' '}
              <span className="con-change" role="status">
                {change.plan && <span key={change.plan.text + JSON.stringify(p.options)}>{change.plan.text}</span>}
              </span>
            </p>
            <Option label="Style" why={STYLES.map((x) => problem(x.id)).find(Boolean)}>
              <ToggleGroup label="Style" options={STYLES.map(({ id, label, icon: Icon }) => ({ id, label, icon: <Icon size={15} aria-hidden="true" /> }))} on={[c.style]} onToggle={(id) => update({ style: id })} locked={problem} />
            </Option>
            <PlanOptions
              p={p}
              onChange={(o) => update({ ...(o.network && { network: o.network }), ...(o.signIn && { auth: o.signIn === 'keyless' ? 'federated' : 'keys' }), ...(o.access && { access: o.access }) })}
              accessWhy={accessWhy}
            />
          </>
        )}
        <label className="con-option sim-fault con-example">
          <span className="con-option-label">Or start from an example</span>
          <select
            value={example}
            onChange={(e) => {
              const x = PAIRS[Number(e.target.value)]
              if (x) open(x.from, x.to, x.flow)
            }}
          >
            <option value={-1} disabled>
              Choose one
            </option>
            {EXAMPLES.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.pairs.map((x) => (
                  <option key={x.label} value={PAIRS.indexOf(x)}>
                    {x.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </SidePanel>

      {p.blocked ? (
        <Blocked p={p} onOpen={(f, t) => open(f, t)} />
      ) : (
        <Workspace p={p} c={c} view={view} onFault={setFault} changed={change.plan?.ids} toFix={r.findings.filter((f) => f.level !== 'good').length} traffic={<TrafficView p={p} s={flow} r={r} change={change.flow} onChange={update} />} />
      )}
    </div>
  )
}

const icon = { size: 16, 'aria-hidden': true } as const

interface WorkspaceProps {
  p: Plan
  c: CallSettings
  view: ConnectView
  onFault: (f: Fault) => void
  /** Layers the last change touched. */
  changed?: LayerId[]
  /** What the review of the traffic still finds. */
  toFix: number
  traffic: ReactNode
}

/** The parts of the page under the two services, one at a time. */
function Workspace({ p, c, view, onFault, changed, toFix, traffic }: WorkspaceProps) {
  const call = useCall(p, c)
  /** The details beside the picture. Null once the reader has hidden them. */
  const [side, setSide] = useState<'steps' | 'layer' | null>('steps')
  const beside = useRef<HTMLDivElement>(null)
  const [asks, setAsks] = useState(0)
  const show = (what: 'steps' | 'layer') => {
    setSide(what)
    setAsks((n) => n + 1)
  }
  // Where the details open under the picture instead of beside it, they come into view.
  useEffect(() => {
    const el = beside.current
    const picture = el?.closest('.call-main')?.firstElementChild
    if (asks && el && picture && el.getBoundingClientRect().top >= picture.getBoundingClientRect().bottom) el.scrollIntoView({ block: 'start' })
  }, [asks])
  const top = useRef<HTMLDivElement>(null)
  // Playing brings the picture into view, as it starts below the settings.
  const toPicture = () => {
    if (top.current && top.current.getBoundingClientRect().top > 180) top.current.scrollIntoView({ block: 'start' })
  }
  const go = (v: ConnectView) => navigate(connectPath(p.from.id, p.to.id, v))

  // Another part starts at its top, wherever the last one was scrolled to.
  const [first] = useState(view)
  const moved = useRef(false)
  useEffect(() => {
    if (view !== first) moved.current = true
    const el = top.current
    if (moved.current && el && el.getBoundingClientRect().top < 60) el.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [view, first])

  const toLayer = (id: LayerId) => {
    call.select(id)
    show('layer')
    go('call')
  }
  const toSteps = () => {
    show('steps')
    go('call')
  }
  const layer = p.layers.find((l) => l.id === (call.selected ?? 'trust'))!
  const href = (v: ConnectView) => connectPath(p.from.id, p.to.id, v)
  // Views that answer one question share a tab, and are a switch inside it.
  const groups: { id: string; label: string; icon: ReactNode; note?: string; views: { id: ConnectView; label: string; icon: ReactNode; note?: string }[] }[] = [
    {
      id: 'follow',
      label: 'Follow the call',
      icon: <Play {...icon} />,
      views: [
        { id: 'call', label: 'Picture', icon: <Waypoints {...icon} /> },
        { id: 'messages', label: 'Every message', icon: <ListOrdered {...icon} />, note: String(call.trace.steps.reduce((n, x) => n + x.wires.length, 0)) },
      ],
    },
    { id: 'traffic', label: 'Traffic', icon: <Waves {...icon} />, note: toFix ? `${toFix} to fix` : undefined, views: [{ id: 'traffic', label: 'Traffic', icon: <Waves {...icon} /> }] },
    {
      id: 'build',
      label: 'Build it',
      icon: <Hammer {...icon} />,
      views: [
        { id: 'setup', label: 'Set it up', icon: <ListChecks {...icon} /> },
        ...(p.snippets.length ? [{ id: 'code' as const, label: 'Code', icon: <Code2 {...icon} /> }] : []),
      ],
    },
    {
      id: 'run',
      label: 'Run it',
      icon: <HeartPulse {...icon} />,
      views: [
        { id: 'care', label: 'Look after it', icon: <HeartPulse {...icon} /> },
        { id: 'faults', label: 'When it breaks', icon: <TriangleAlert {...icon} /> },
      ],
    },
  ]
  const group = groups.find((g) => g.views.some((v) => v.id === view))!

  return (
    <div className="con-work" ref={top}>
      <SubTabs label="This connection" tabs={groups.map((g) => ({ id: g.id, label: g.label, icon: g.icon, note: g.note, alert: true, href: href(g.views[0].id) }))} on={group.id} />
      {group.views.length > 1 && (
        <nav className="sim-subtabs con-views" aria-label={group.label}>
          {group.views.map((v) => (
            <a key={v.id} className="sim-subtab" href={href(v.id)} aria-current={view === v.id ? 'page' : undefined}>
              {v.icon}
              {v.label}
              {v.note && <span className="sub-tab-note">{v.note}</span>}
              <ActiveMark on={view === v.id} group={`con-views-${group.id}`} className="seg-mark" />
            </a>
          ))}
        </nav>
      )}
      <TabPanel id={view} order={CONNECT_VIEWS}>
        {(view === 'call' || view === 'messages') && (
          <CallBar call={call} onPlay={toPicture}>
            <CallFault value={c.fault} onChange={onFault} />
            {view === 'call' && (
              <button type="button" className="button button-outline con-details" aria-expanded={!!side} onClick={() => (side ? setSide(null) : show('steps'))}>
                <PanelRight size={16} aria-hidden="true" />
                {side ? 'Hide details' : 'Show details'}
              </button>
            )}
          </CallBar>
        )}
        {view === 'call' && (
          <CallPicture
            p={p}
            c={c}
            call={call}
            onFault={onFault}
            changed={changed}
            onPick={show}
            side={(steps) => side && (
              <>
                <div className="con-side-head" ref={beside}>
                  <div className="sim-subtabs" role="group" aria-label="Beside the picture">
                    {(['steps', 'layer'] as const).map((x) => (
                      <button key={x} type="button" className="sim-subtab" aria-pressed={side === x} onClick={() => setSide(x)}>
                        {x === 'steps' ? 'Steps of the call' : 'About the layer'}
                        <ActiveMark on={side === x} group="call-side" className="seg-mark" />
                      </button>
                    ))}
                  </div>
                  <button type="button" className="side-panel-close" onClick={() => setSide(null)} aria-label="Hide details">
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                {side === 'steps' ? steps : <LayerCard l={layer} broken={c.fault === layer.id} onBreak={layer.id === 'watch' ? undefined : () => onFault(c.fault === layer.id ? 'none' : (layer.id as Fault))} />}
              </>
            )}
          />
        )}
        {view === 'messages' && <Messages trace={call.trace} player={call.player} onOpen={toSteps} />}
        {view === 'traffic' && traffic}
        {view === 'setup' && <Setup p={p} onShow={toLayer} />}
        {view === 'code' && <Code p={p} />}
        {view === 'care' && <Care p={p} onShow={toLayer} />}
        {view === 'faults' && (
          <Faults
            p={p}
            onShow={toLayer}
            onTry={(f) => {
              onFault(f)
              call.select(f as LayerId)
              toSteps()
            }}
          />
        )}
      </TabPanel>
    </div>
  )
}
