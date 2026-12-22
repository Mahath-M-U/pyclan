import { ActiveMark, StaggerItem, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { PageMeta } from '../components/PageMeta'
import { clearFlow, handFlow, peekFlow } from '../lib/handoff'
import { AGENT_PATTERNS } from './agentPatterns'
import { TOPICS } from '../agentic/topics'
import { AGENTS } from '../agents/data'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { APPROACHES, GCP_PRACTICES, STYLES, SYSTEMS, approachesFor, styleOf, systemName } from './data'
import type { Approach, SystemId } from './data'
import { CASES } from './challenges'
import type { IntegrationCase } from './challenges'
import { DEFAULT_FLOW, runFlow } from './engine'
import type { FlowResult, FlowSettings } from './engine'
import { TabIcon } from '../layout/TabIcon'
import { Choice } from '../components/Choice'
import { LoadedDesign, ProcessDesigns } from '../components/ProcessDesigns'
import { changedSettings } from '../lib/settings'
import { FLOW_DESIGNS, FLOW_DESIGN_CATEGORIES, FLOW_SIZES } from './designs'
import type { FlowDesign } from './designs'
import { ArrowLeftRight, Building2, Cloud, Factory } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** The same icons the site sidebar uses for each system. */
const SYSTEM_ICON: Record<SystemId, LucideIcon> = { gcp: Cloud, aws: Cloud, azure: Cloud, sap: Building2, infor: Factory }

type Tab = 'explore' | 'designs' | 'styles' | 'agents' | 'simulator' | 'challenges'
const TABS: { id: Tab; label: string }[] = [
  { id: 'explore', label: 'Explore pairs' },
  { id: 'styles', label: 'Integration styles' },
  { id: 'designs', label: 'Starter designs' },
  { id: 'agents', label: 'AI agents and ERP' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'challenges', label: 'Stories and fixes' },
]

function tabFromPath(): Tab {
  const part = pathParts()[1]
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'explore'
}

function Source({ a }: { a: { label: string; url: string } }) {
  return (
    <a className="sim-doc" href={a.url} target="_blank" rel="noreferrer">
      {a.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

export function ApproachCard({ a }: { a: Approach }) {
  const style = styleOf(a.style)
  return (
    <article className="gcp-pattern int-card">
      <p className="gcp-pattern-tag">
        {style.name}
        {a.suggestion && ' · pyclan’s suggestion'}
      </p>
      <h3>{a.name}</h3>
      <p className="int-direction">{a.direction}</p>
      <div className="int-card-body">
        <div>
          <p>{a.what}</p>
          <p className="int-cost">
            <strong>Cost:</strong> {a.cost}
          </p>
          <Source a={a.source} />
        </div>
        <ul className="gcp-bp">
          {a.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </article>
  )
}

function SystemPicker({
  label,
  hint,
  value,
  onChange,
  exclude,
  compact,
  disabled,
}: {
  label: string
  hint: string
  value: SystemId
  onChange: (v: SystemId) => void
  exclude?: SystemId
  /** Smaller buttons with the name only, for a narrow side panel. */
  compact?: boolean
  disabled?: boolean
}) {
  return (
    <fieldset className={compact ? 'int-picker int-picker-compact' : 'int-picker'} disabled={disabled}>
      <legend>
        <span className="int-picker-label">{label}</span>
        <span className="int-picker-hint">{hint}</span>
      </legend>
      <div className="int-options">
        {SYSTEMS.map((s) => {
          const Icon = SYSTEM_ICON[s.id]
          return (
            <button key={s.id} type="button" className="int-option" aria-pressed={value === s.id} disabled={s.id === exclude} onClick={() => onChange(s.id)}>
              <span className="int-option-icon" aria-hidden="true">
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <span className="int-option-text">
                <span className="int-option-name">{s.name}</span>
                {!compact && <span className="int-option-kind">{s.kind}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function Explore() {
  const [a, setA] = useState<SystemId>('sap')
  const [b, setB] = useState<SystemId>('gcp')
  const list = approachesFor(a, b)
  const partners = SYSTEMS.filter((s) => s.id !== a).map((s) => ({ s, n: approachesFor(a, s.id).length }))
  return (
    <div>
      <section className="int-panel" aria-label="Choose two systems">
        <SystemPicker label="From" hint="The system data or calls start in" value={a} onChange={(v) => { setA(v); if (v === b) setB(SYSTEMS.find((s) => s.id !== v)!.id) }} />
        <div className="int-panel-mid">
          <button type="button" className="int-swap" onClick={() => { setA(b); setB(a) }} aria-label="Swap the two systems" title="Swap the two systems">
            <ArrowLeftRight size={18} aria-hidden="true" />
          </button>
          <span className="int-swap-label">Swap</span>
        </div>
        <SystemPicker label="To" hint="The system it connects with" value={b} onChange={setB} exclude={a} />
      </section>

      <h2 className="gcp-h2">
        {systemName(a)} to {systemName(b)} <CountChip count={list.length} noun="approaches" />
      </h2>
      {list.length === 0 ? (
        <p className="sim-note">No documented approach is listed for this pair yet.</p>
      ) : (
        <div className="sap-ideas int-approaches">
          {list.map((x) => (
            <ApproachCard key={x.id} a={x} />
          ))}
        </div>
      )}

      <section aria-labelledby="int-partners">
        <h2 id="int-partners" className="gcp-h2">
          Other systems {systemName(a)} connects to
        </h2>
        <ul className="int-partners">
          {partners.map(({ s, n }) => (
            <li key={s.id}>
              <button type="button" className="text-button" onClick={() => setB(s.id)} aria-pressed={b === s.id}>
                {s.name}
              </button>{' '}
              <span className="sim-count">{n}</span>
            </li>
          ))}
        </ul>
      </section>

      {(a === 'gcp' || b === 'gcp') && (
        <section aria-labelledby="int-gcp">
          <h2 id="int-gcp" className="gcp-h2">
            Google Cloud practices for any integration <CountChip count={GCP_PRACTICES.length} noun="practices" />
          </h2>
          <ul className="int-practices">
            {GCP_PRACTICES.map((p) => (
              <li key={p.title}>
                <strong>{p.title}:</strong> {p.detail} <Source a={p.source} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Styles() {
  const [sel, setSel] = useState(STYLES[0].id)
  const s = STYLES.find((x) => x.id === sel)!
  const examples = APPROACHES.filter((x) => x.style === s.id)
  return (
    <div>
      <h2 className="gcp-h2">
        Integration styles <CountChip count={STYLES.length} noun="styles" />
      </h2>
      <ItemLayout listLabel="Styles" groups={[{ id: 'styles', label: 'Styles', items: STYLES.map((x) => ({ id: x.id, label: x.name })) }]} selected={sel} onSelect={(id) => setSel(id as typeof sel)}>
        <article className="gcp-detail comp-detail">
          <p className="sim-inspect-cat">Integration style</p>
          <h3>{s.name}</h3>
          <p className="gcp-detail-summary">{s.oneLine}</p>
          <p className="comp-overview">{s.how}</p>
          <dl className="gcp-facts">
            <div>
              <dt>How fresh the data is</dt>
              <dd>{s.freshness}</dd>
            </div>
            <div>
              <dt>How tightly systems depend on each other</dt>
              <dd>{s.coupling}</dd>
            </div>
          </dl>
          <h4>When something fails</h4>
          <p>{s.failure}</p>
          <div className="comp-cols">
            <div>
              <h4>Use it when</h4>
              <ul>
                {s.useWhen.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Choose something else when</h4>
              <ul>
                {s.avoidWhen.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
          <h4>What drives the cost</h4>
          <ul>
            {s.costDrivers.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {examples.length > 0 && (
            <>
              <h4>Vendor services that use this style</h4>
              <ul>
                {examples.map((x) => (
                  <li key={x.id}>
                    {x.name} ({x.direction}) <Source a={x.source} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </ItemLayout>
    </div>
  )
}

type Field = { key: keyof FlowSettings; label: string; options: [string, string][] }
const FIELDS: Field[] = [
  { key: 'from', label: 'From', options: SYSTEMS.map((s) => [s.id, s.name]) },
  { key: 'to', label: 'To', options: SYSTEMS.map((s) => [s.id, s.name]) },
  { key: 'style', label: 'Style', options: [['api', 'Synchronous API calls'], ['events', 'Events and messaging'], ['cdc', 'Change data capture'], ['batch', 'Scheduled batch and files']] },
  { key: 'schedule', label: 'Batch schedule', options: [['hourly', 'Hourly'], ['daily', 'Daily']] },
  { key: 'volume', label: 'Records a day', options: [['10000', '10 thousand'], ['1000000', '1 million'], ['50000000', '50 million']] },
  { key: 'buffer', label: 'Queue between the systems (for API calls)', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'retries', label: 'Retries with backoff', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'idempotent', label: 'Receiver is idempotent', options: [['false', 'No'], ['true', 'Yes: repeats are harmless']] },
  { key: 'deadLetter', label: 'Dead-letter queue', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'auth', label: 'Identity', options: [['keys', 'Stored keys'], ['federated', 'Federated, short-lived credentials']] },
  { key: 'network', label: 'Network', options: [['internet', 'Public internet'], ['private', 'Private link or VPN']] },
  { key: 'outage', label: 'Target outage', options: [['false', 'None'], ['true', 'Down for one hour']] },
]

function parse(raw: string, current: unknown): unknown {
  if (typeof current === 'boolean') return raw === 'true'
  if (typeof current === 'number') return Number(raw)
  return raw
}

function FlowForm({ s, onChange, editable }: { s: FlowSettings; onChange: (s: FlowSettings) => void; editable?: (keyof FlowSettings)[] }) {
  const v = s as unknown as Record<string, unknown>
  const fromLocked = editable ? !editable.includes('from') : false
  const toLocked = editable ? !editable.includes('to') : false
  const setFrom = (from: SystemId) => onChange({ ...s, from, to: from === s.to ? SYSTEMS.find((x) => x.id !== from)!.id : s.to })
  return (
    <div className="sap-form">
      <div className="int-pair">
        <SystemPicker compact label="From" hint={fromLocked ? 'Fixed by the case' : 'Where data or calls start'} value={s.from} onChange={setFrom} disabled={fromLocked} />
        <button
          type="button"
          className="int-swap int-swap-inline"
          onClick={() => onChange({ ...s, from: s.to, to: s.from })}
          disabled={fromLocked || toLocked}
          aria-label="Swap From and To"
          title="Swap From and To"
        >
          <ArrowLeftRight size={16} aria-hidden="true" />
        </button>
        <SystemPicker compact label="To" hint={toLocked ? 'Fixed by the case' : 'The system it connects with'} value={s.to} onChange={(to) => onChange({ ...s, to })} exclude={s.from} disabled={toLocked} />
      </div>
      {FIELDS.filter((f) => f.key !== 'from' && f.key !== 'to' && (f.key !== 'schedule' || s.style === 'batch')).map((f) => {
        const locked = editable ? !editable.includes(f.key) : false
        return (
          <Choice
            key={f.key}
            label={
              <>
                {f.label}
                {locked && <span className="sap-fixed"> · fixed by the case</span>}
              </>
            }
            value={String(v[f.key])}
            disabled={locked}
            options={f.options.filter(([id]) => !(f.key === 'to' && id === s.from) && !(f.key === 'from' && id === s.to)).map(([id, label]) => [String(id), label] as [string, string])}
            onChange={(raw) => onChange({ ...s, [f.key]: parse(raw, v[f.key]) } as FlowSettings)}
          />
        )
      })}
    </div>
  )
}

const LEVEL_ICON = { good: '✓', warn: '!', bad: '✕' }
const LEVEL_CLASS = { good: 'ok', warn: 'warning', bad: 'failed' }

function FlowView({ r }: { r: FlowResult }) {
  return (
    <section className="sim-results" aria-label="Flow result">
      <dl className="git-state-facts int-facts" aria-live="polite">
        <div>
          <dt>Freshness</dt>
          <dd>{r.freshness}</dd>
        </div>
        <div>
          <dt>Lost in the outage</dt>
          <dd>{r.lost.toLocaleString('en-US')} records</dd>
        </div>
        <div>
          <dt>Could arrive twice</dt>
          <dd>{r.duplicates.toLocaleString('en-US')} records</dd>
        </div>
        <div>
          <dt>Data moved a month</dt>
          <dd>{r.monthlyGiB < 1 ? '< 1' : Math.round(r.monthlyGiB).toLocaleString('en-US')} GiB, at 2 KB a record</dd>
        </div>
      </dl>
      <h4>What happens</h4>
      <ol className="int-steps">
        {r.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h4>Review</h4>
      <ol className="sim-steps">
        {r.findings.map((f, i) => (
          <StaggerItem key={f.title} index={i} className={`sim-step is-${LEVEL_CLASS[f.level]}`}>
            <span className="sim-step-icon" aria-hidden="true">
              {LEVEL_ICON[f.level]}
            </span>
            <div>
              <p className="sim-step-title">{f.title}</p>
              <p className="sim-step-why">{f.detail}</p>
            </div>
          </StaggerItem>
        ))}
      </ol>
      <p className="sim-note">Rules of thumb for teaching, not a vendor’s behaviour. Message volumes feed the cost: for example, Pub/Sub delivery is priced per TiB on Google’s pricing page.</p>
    </section>
  )
}

function AgentPatterns() {
  const [sel, setSel] = useState(AGENT_PATTERNS[0].id)
  const p = AGENT_PATTERNS.find((x) => x.id === sel) ?? AGENT_PATTERNS[0]
  const tryFlow = () => {
    if (!p.flow) return
    handFlow(p.flow)
    navigate('/integration/simulator')
  }
  return (
    <div>
      <h2 className="gcp-h2">
        How AI agents connect to ERP systems <CountChip count={AGENT_PATTERNS.length} noun="patterns" />
      </h2>
      <ItemLayout listLabel="Patterns" groups={[{ id: 'patterns', label: 'Patterns', items: AGENT_PATTERNS.map((x) => ({ id: x.id, label: x.title })) }]} selected={p.id} onSelect={setSel}>
        <article key={p.id} className="gcp-detail comp-detail">
          <p className="sim-inspect-cat">Agent integration pattern</p>
          <h3>{p.title}</h3>
          <p className="gcp-detail-summary">{p.summary}</p>
          <p className="comp-overview">
            <strong>Example:</strong> {p.example}
          </p>
          <h4>How it flows</h4>
          <ol className="bp-flow">
            {p.stages.map((st, i) => (
              <li key={st.name} className="bp-stage">
                <span className="bp-step" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <p className="bp-stage-name">{st.name}</p>
                  <p className="bp-parts">{st.parts}</p>
                  <p>{st.what}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="comp-cols">
            <div>
              <h4>Controls it needs</h4>
              <ul>
                {p.controls.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>How it goes wrong</h4>
              <ul>
                {p.failures.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
          <h4>Use it when</h4>
          <p>{p.useWhen}</p>
          {p.flow && (
            <div className="bp-actions">
              <button type="button" className="button button-accent" onClick={tryFlow}>
                <TabIcon id="simulator" />
                Simulate the data flow
              </button>
              <span className="ag-note">{p.flowNote}</span>
            </div>
          )}
          <p className="cheat-docs">
            Read next:{' '}
            {p.topics.map((id, i) => (
              <span key={id}>
                {i > 0 && ', '}
                <a href={`/agentic/learn/${id}`}>{TOPICS.find((t) => t.id === id)?.title ?? id}</a>
              </span>
            ))}
            {p.agents.map((id) => (
              <span key={id}>
                {', '}
                <a href={`/agents/${id}`}>{AGENTS.find((a) => a.id === id)?.title ?? id} agent</a>
              </span>
            ))}
          </p>
        </article>
      </ItemLayout>
    </div>
  )
}

/** What a design's flow does, with what the review still finds. */
function describeFlow(s: FlowSettings) {
  const r = runFlow(s)
  const open = r.findings.filter((f) => f.level !== 'good').map((f) => f.title.toLowerCase())
  const loss = s.outage ? ` In the outage, ${r.lost.toLocaleString('en-US')} records are lost and ${r.duplicates.toLocaleString('en-US')} could arrive twice.` : ''
  return {
    outcome: `Freshness: ${r.freshness.toLowerCase()}.${loss} ${open.length ? `The review still finds: ${open.join(', ')}.` : 'The review finds nothing to fix.'}`,
    steps: r.steps.map((what) => ({ what })),
    settings: [
      `${systemName(s.from)} to ${systemName(s.to)}`,
      ...FIELDS.filter((f) => f.key === 'style' || f.key === 'volume' || (f.key === 'schedule' && s.style === 'batch')).map((f) => f.options.find(([v]) => v === String(s[f.key]))![1] + (f.key === 'volume' ? ' records a day' : '')),
      ...changedSettings(
        FIELDS.filter((f) => !['from', 'to', 'style', 'volume', 'schedule'].includes(f.key)),
        s,
        DEFAULT_FLOW,
      ),
    ],
  }
}

/** Vendor-documented ways to build a design's flow: its own style, or an integration platform. */
function DocumentedWays({ s }: { s: FlowSettings }) {
  const ways = approachesFor(s.from, s.to).filter((a) => a.style === s.style || a.style === 'ipaas')
  if (!ways.length) return null
  return (
    <>
      <h4>Documented ways to build it</h4>
      <ul>
        {ways.map((a) => (
          <li key={a.id}>
            {a.name} ({styleOf(a.style).name.toLowerCase()}) <Source a={a.source} />
          </li>
        ))}
      </ul>
    </>
  )
}

function Simulator({ design }: { design?: FlowDesign }) {
  // A blueprint can hand over its ERP flow as the starting settings, in place of a starter design.
  const [loaded] = useState(() => (peekFlow() ? undefined : design))
  const [s, setS] = useState<FlowSettings>(() => ({ ...DEFAULT_FLOW, ...((peekFlow() ?? design?.start ?? {}) as Partial<FlowSettings>) }))
  useEffect(() => clearFlow(), [])
  return (
    <>
      <LoadedDesign design={loaded} />
      <div className="sap-sim">
        <div className="sap-sim-controls">
          <FlowForm s={s} onChange={setS} />
          <button type="button" className="button button-outline" onClick={() => setS(DEFAULT_FLOW)}>
            Reset
          </button>
        </div>
        <FlowView r={runFlow(s)} />
      </div>
    </>
  )
}

function CaseView({ c, onSolved, solved }: { c: IntegrationCase; onSolved: () => void; solved: boolean }) {
  const [s, setS] = useState<FlowSettings>(c.start)
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const r = runFlow(s)
  return (
    <>
      <section className="gcp-ch-brief" aria-labelledby="int-case-title">
        <p className="sim-inspect-cat">
          {c.tab} · {c.level}
          {solved && ' · Solved'}
        </p>
        <h2 id="int-case-title">{c.title}</h2>
        <p>{c.brief}</p>
        <ol className="gcp-ch-checks">
          {c.checks.map((k, i) => {
            const state = checked ? (checked[i] ? 'pass' : 'fail') : 'todo'
            return (
              <li key={k.label} className={`is-${state}`}>
                <span className="gcp-ch-mark" aria-hidden="true">
                  {state === 'pass' ? '✓' : state === 'fail' ? '✕' : '○'}
                </span>
                <span>
                  {k.label}
                  {state === 'fail' && <span className="gcp-ch-hint">Hint: {k.hint}</span>}
                </span>
              </li>
            )
          })}
        </ol>
        <FlowForm
          s={s}
          editable={c.editable}
          onChange={(n) => {
            setS(n)
            setChecked(null)
          }}
        />
        <div className="gcp-ch-actions">
          <button
            type="button"
            className="button button-accent"
            onClick={() => {
              const res = c.checks.map((k) => k.test(r, s))
              setChecked(res)
              if (res.every(Boolean)) onSolved()
            }}
          >
            Check
          </button>
          <button type="button" className="button button-outline" onClick={() => { setS(c.start); setChecked(null) }}>
            Start over
          </button>
        </div>
        <div aria-live="polite">{checked && (checked.every(Boolean) ? <p className="gcp-ch-result is-pass">Solved. Every check passes.</p> : <p className="gcp-ch-result is-fail">{checked.filter(Boolean).length} of {checked.length} checks pass.</p>)}</div>
      </section>
      <FlowView r={r} />
    </>
  )
}

function Challenges() {
  const [group, setGroup] = useState<IntegrationCase['tab']>('Stories')
  const [open, setOpen] = useState<string | null>(null)
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const c = CASES.find((x) => x.id === open)
  if (c)
    return (
      <div>
        <button type="button" className="text-button" onClick={() => setOpen(null)}>
          Back to all cases
        </button>
        <CaseView key={c.id} c={c} solved={solved.has(c.id)} onSolved={() => setSolved((x) => new Set(x).add(c.id))} />
      </div>
    )
  return (
    <div>
      <nav className="gcp-tabs" aria-label="Case types">
        {(['Stories', 'Fix it'] as const).map((t) => (
          <button key={t} type="button" className="gcp-tab cmp-tab" aria-pressed={group === t} onClick={() => setGroup(t)}>
            {t} <span className="sim-count">{CASES.filter((x) => x.tab === t).length}</span>
            <ActiveMark on={group === t} group="integration-cases" className="tab-mark" />
          </button>
        ))}
      </nav>
      <div className="sap-ideas">
        {CASES.filter((x) => x.tab === group).map((x) => (
          <article key={x.id} className="gcp-pattern">
            <p className="gcp-pattern-tag">
              {x.level}
              {solved.has(x.id) && ' · Solved'}
            </p>
            <h3>{x.title}</h3>
            <p>{x.brief}</p>
            <button type="button" className="button button-outline" onClick={() => setOpen(x.id)}>
              Open the case
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}

export function IntegrationPage() {
  const [tab, setTab] = useState<Tab>(tabFromPath)
  const [design, setDesign] = useState<FlowDesign>()
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])
  return (
    <article className="gcp sap" aria-labelledby="int-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Integration</p>
          <h1 id="int-title">
            Connect clouds and ERP systems <CountChip count={APPROACHES.length} noun="documented approaches" />
          </h1>
        </div>
        <PageMeta topic="This section">
          Each approach links to the vendor page it comes from; prices are given only where a vendor page states them, with the date it was read. The simulator uses rules of thumb to teach trade-offs, not any vendor’s exact behaviour. Product names are trademarks of their owners; pyclan is not affiliated with them.
        </PageMeta>
      </header>

      <nav className="gcp-tabs" aria-label="Integration sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/integration/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="integration-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>
      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'explore' && <Explore />}
        {tab === 'styles' && <Styles />}
        {tab === 'agents' && <AgentPatterns />}
        {tab === 'designs' && (
          <ProcessDesigns
            designs={FLOW_DESIGNS}
            categories={FLOW_DESIGN_CATEGORIES}
            sizes={FLOW_SIZES}
            placeholder="queue, SAP, nightly, outage…"
            run={describeFlow}
            extra={(d) => <DocumentedWays s={d.start} />}
            onSimulate={(d) => {
              setDesign(d)
              navigate('/integration/simulator')
            }}
          />
        )}
        {tab === 'simulator' && <Simulator design={design} />}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
  )
}
