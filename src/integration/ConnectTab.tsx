import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, Code2, Files, Hammer, HeartPulse, ListOrdered, Play, RadioTower, RotateCcw, SlidersHorizontal, TriangleAlert, Waves, Webhook } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { LoadedDesign } from '../components/ProcessDesigns'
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
import { Blocked, Ends, Option, PlanOptions } from './ConnectParts'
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
  /** On a phone the settings are folded away, so that the parts of the page are in reach. */
  const [unfolded, setUnfolded] = useState(false)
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
  // Under the options and in one place, so that a long reason does not push them apart.
  const whys = Object.entries({ Network: p.locked.network, 'Sign-in': p.locked.signIn, Access: p.locked.access ?? accessWhy, Style: p.blocked ? undefined : STYLES.map((x) => problem(x.id)).find(Boolean) }).filter((x): x is [string, string] => !!x[1])

  return (
    <div className="con">
      <LoadedDesign design={loaded} />
      <Ends from={p.from} to={p.to} onChange={(f, t) => open(f, t)}>
        <div className="con-option con-start">
          <label className="sim-fault">
            <span className="con-option-label">Example</span>
            <select
              value={example}
              onChange={(e) => {
                const x = PAIRS[Number(e.target.value)]
                if (x) open(x.from, x.to, x.flow)
              }}
            >
              <option value={-1} disabled>
                Choose one to start from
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
          <button type="button" className="button button-outline" title="Back to sound settings for these two services" onClick={() => start(pairFlow(s.fromId!, s.toId!, example < 0 ? undefined : PAIRS[example].flow))}>
            <RotateCcw size={15} aria-hidden="true" />
            Reset
          </button>
        </div>
      </Ends>

      {p.blocked ? (
        <Blocked p={p} onOpen={(f, t) => open(f, t)} />
      ) : (
        <>
          <button type="button" className="con-fold" aria-expanded={unfolded} onClick={() => setUnfolded(!unfolded)}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>
              <strong>Settings</strong>
              <small>{[p.options.network === 'private' ? 'Private' : 'Internet with TLS', p.options.signIn === 'key' ? 'stored secret' : 'no stored secret', STYLES.find((x) => x.id === c.style)!.label.toLowerCase().replace('api', 'API')].join(', ')}</small>
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
          <div className="con-joined" data-open={unfolded || undefined}>
            <section className="con-options" aria-label="How they are joined">
              <PlanOptions
                p={p}
                onChange={(o) => update({ ...(o.network && { network: o.network }), ...(o.signIn && { auth: o.signIn === 'keyless' ? 'federated' : 'keys' }), ...(o.access && { access: o.access }) })}
                accessWhy={accessWhy}
              />
              <Option label="Style">
                <ToggleGroup label="Style" options={STYLES.map(({ id, label, icon: Icon }) => ({ id, label, icon: <Icon size={15} aria-hidden="true" /> }))} on={[c.style]} onToggle={(id) => update({ style: id })} locked={problem} />
              </Option>
            </section>
            {whys.length > 0 && (
              <ul className="con-whys">
                {whys.map(([label, why]) => (
                  <li key={label}>
                    <strong>{label}:</strong> {why}
                  </li>
                ))}
              </ul>
            )}
            <p className="con-summary">
              {p.summary}{' '}
              <span className="con-change" role="status">
                {change.plan && <span key={change.plan.text + JSON.stringify(p.options)}>{change.plan.text}</span>}
              </span>
            </p>
          </div>
          <Workspace p={p} c={c} view={view} onFault={setFault} changed={change.plan?.ids} toFix={r.findings.filter((f) => f.level !== 'good').length} traffic={<TrafficView p={p} s={flow} r={r} change={change.flow} onChange={update} />} />
        </>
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
  const [side, setSide] = useState<'steps' | 'layer'>('steps')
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
    setSide('layer')
    go('call')
  }
  const toSteps = () => {
    setSide('steps')
    go('call')
  }
  const layer = p.layers.find((l) => l.id === (call.selected ?? 'trust'))!
  const href = (v: ConnectView) => connectPath(p.from.id, p.to.id, v)
  const views = [
    { id: 'call' as const, label: 'Follow the call', icon: <Play {...icon} /> },
    { id: 'messages' as const, label: 'All messages', icon: <ListOrdered {...icon} />, note: String(call.trace.steps.reduce((n, x) => n + x.wires.length, 0)) },
    { id: 'traffic' as const, label: 'Traffic', icon: <Waves {...icon} />, note: toFix ? `${toFix} to fix` : undefined, alert: true },
    { id: 'setup' as const, label: 'Set it up', icon: <Hammer {...icon} /> },
    ...(p.snippets.length ? [{ id: 'code' as const, label: 'Code', icon: <Code2 {...icon} /> }] : []),
    { id: 'care' as const, label: 'Look after it', icon: <HeartPulse {...icon} /> },
    { id: 'faults' as const, label: 'When it breaks', icon: <TriangleAlert {...icon} /> },
  ].map((v) => ({ ...v, href: href(v.id) }))

  return (
    <div className="con-work" ref={top}>
      <SubTabs label="This connection" tabs={views} on={view} />
      <TabPanel id={view} order={CONNECT_VIEWS}>
        {(view === 'call' || view === 'messages') && (
          <CallBar call={call} onPlay={toPicture}>
            <CallFault value={c.fault} onChange={onFault} />
          </CallBar>
        )}
        {view === 'call' && (
          <CallPicture
            p={p}
            c={c}
            call={call}
            onFault={onFault}
            changed={changed}
            side={(steps) => (
              <>
                <div className="sim-subtabs" role="group" aria-label="Beside the picture">
                  {(['steps', 'layer'] as const).map((x) => (
                    <button key={x} type="button" className="sim-subtab" aria-pressed={side === x} onClick={() => setSide(x)}>
                      {x === 'steps' ? 'Steps of the call' : 'About the layer'}
                      <ActiveMark on={side === x} group="call-side" className="seg-mark" />
                    </button>
                  ))}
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
