import './integration.css'
import './connect.css'
import { ActiveMark, TabPanel } from '../motion/Motion'
import { navigate, pathParts, usePath } from '../lib/router'
import { PageMeta } from '../components/PageMeta'
import { AGENT_PATTERNS } from './agentPatterns'
import { TOPICS } from '../agentic/topics'
import { AGENTS } from '../agents/data'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { PATTERN_ICONS } from './icons'
import { Workflow } from 'lucide-react'
import { DEFAULT_FLOW } from './engine'
import { TabIcon } from '../layout/TabIcon'
import { ConnectTab } from './ConnectTab'
import { DesignsTab } from './DesignsTab'
import { ExplorePairs } from './ExplorePairs'
import { openSimulator } from './session'
import { SERVICES } from './services'
import { Stories } from './Stories'
import { StylesTab } from './StylesTab'

// The Blueprints page shows the same cards.
export { ApproachCard } from './shared'

type Tab = 'connect' | 'explore' | 'designs' | 'styles' | 'agents' | 'challenges'
const TABS: { id: Tab; label: string }[] = [
  { id: 'connect', label: 'Connect and simulate' },
  { id: 'explore', label: 'Platform map' },
  { id: 'designs', label: 'Starter designs' },
  { id: 'challenges', label: 'Stories and fixes' },
  { id: 'agents', label: 'Agents and ERP' },
  { id: 'styles', label: 'Styles' },
]

function tabFromPath(): Tab {
  const part = pathParts()[1]
  // The simulator had a tab of its own; its address still opens it.
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'connect'
}

function AgentPatterns({ open }: { open?: string }) {
  const p = AGENT_PATTERNS.find((x) => x.id === open) ?? AGENT_PATTERNS[0]
  const tryFlow = () => openSimulator({ ...DEFAULT_FLOW, ...p.flow }, { title: p.title, tryThis: 'switch off one safeguard and watch what the outage does.' })
  return (
    <div>
      <h2 className="gcp-h2">
        How AI agents connect to ERP systems <CountChip count={AGENT_PATTERNS.length} noun="patterns" />
      </h2>
      <ItemLayout listLabel="Patterns" groups={[{ id: 'patterns', label: 'Patterns', items: AGENT_PATTERNS.map((x) => ({ id: x.id, label: x.title, icon: <ItemIcon icon={PATTERN_ICONS[x.id] ?? Workflow} /> })) }]} selected={p.id} onSelect={(id) => navigate(`/integration/agents/${id}`)}>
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

export function IntegrationPage() {
  usePath()
  const tab = tabFromPath()
  /** The open item within the tab, such as "outage" in /integration/challenges/outage. */
  const item = pathParts()[2]
  return (
    <article className="gcp sap" aria-labelledby="int-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Integration</p>
          <h1 id="int-title">
            Connect any two services <CountChip count={SERVICES.length} noun="services" />
          </h1>
        </div>
        <PageMeta topic="This section">
          Each layer and approach links to the vendor page it comes from; prices are given only where a vendor page states them, with the date it was read. Who looks after a layer, and how often, is pyclan’s suggestion. The simulator uses rules of thumb to teach trade-offs, not any vendor’s exact behaviour. Product names are trademarks of their owners; pyclan is not affiliated with them.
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
        {tab === 'connect' && <ConnectTab />}
        {tab === 'explore' && <ExplorePairs />}
        {tab === 'styles' && <StylesTab open={item} />}
        {tab === 'agents' && <AgentPatterns open={item} />}
        {tab === 'designs' && <DesignsTab selected={item} />}
        {tab === 'challenges' && <Stories open={item} />}
      </TabPanel>
    </article>
  )
}
