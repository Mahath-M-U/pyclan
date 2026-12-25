import { ActiveMark, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Binary, BookOpenCheck, Bot, Boxes, Building2, CircleCheck, CircleX, CircuitBoard, Code, Gauge, HandCoins, Headset, Info, Landmark, LayoutTemplate, LibraryBig, Lightbulb, MessageSquareText, MonitorCog, Network, Plug, Server, Shapes, ShieldAlert, ShoppingCart, SlidersHorizontal, TriangleAlert, Truck, Users, Waypoints, Workflow } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DesignLibrary } from '../components/DesignLibrary'
import type { LibraryItem } from '../components/DesignLibrary'
import { PageLead } from '../components/PageLead'
import { PageTitle } from '../components/PageTitle'
import { tabTitle } from '../seo/text'
import { PageMeta } from '../components/PageMeta'
import { CountChip } from '../layout/ItemLayout'
import { TabIcon } from '../layout/TabIcon'
import { ListCard, SourceCards, plain } from './Cards'
import { agenticTabs } from '../tabContents'
import { DEFAULT_ANSWERS, METHODS, recommend } from './chooser'
import type { Answers, Change, MethodId, Size } from './chooser'
import { Flow } from './FlowView'
import type { FlowSpec } from './flowSpec'
import { PartTabs } from './PartTabs'
import { PlatformBar, ReadyAgents, ServiceDoes, ServiceName } from './PlatformParts'
import { SERVICES, flowTitle, methodStack, platformName, stackOf } from './platforms'
import type { PlatformChoice } from './platforms'
import { PRACTICE } from './practice'
import { READY } from './readyAgents'
import { SCENARIOS } from './scenarios'
import { AREAS, SHAPES } from './scenarioTypes'
import type { Area, Scenario } from './scenarioTypes'
import { topicSeo } from '../seo/itemSeo'
import { topicLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { PATH, TOPICS } from './topics'
import { TopicView } from './TopicView'
import './agentic.css'

type Tab = 'learn' | 'scenarios' | 'chooser' | 'cost'
const { cost: CostLab } = agenticTabs
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learning path' },
  { id: 'scenarios', label: 'Use cases' },
  { id: 'chooser', label: 'Choose a method' },
  { id: 'cost', label: 'Cost calculator' },
]

/** The tab, the open item, and the open part of that item: "/agentic/learn/rag/compare". */
function readPath(): { tab: Tab; item: string; view: string } {
  const parts = pathParts()
  const tab = TABS.some((t) => t.id === parts[1]) ? (parts[1] as Tab) : 'learn'
  return { tab, item: parts[2] ?? '', view: parts[3] ?? '' }
}

const pathFor = (tab: Tab, item?: string) => `/agentic/${tab}${item ? `/${encodeURIComponent(item)}` : ''}`
const go = (tab: Tab, item?: string) => navigate(pathFor(tab, item))

/** Each step of the path: its icon and colour on the tiles, and who it is for. */
const STEP_LOOK: { icon: LucideIcon; color: string; level: Level }[] = [
  { icon: Shapes, color: 'var(--cat-projects)', level: 'basics' },
  { icon: Binary, color: 'var(--cat-basics)', level: 'basics' },
  { icon: MessageSquareText, color: 'var(--cat-oop)', level: 'basics' },
  { icon: LibraryBig, color: 'var(--cat-functions)', level: 'build' },
  { icon: Bot, color: 'var(--cat-oop)', level: 'build' },
  { icon: Workflow, color: 'var(--cat-files)', level: 'build' },
  { icon: Network, color: 'var(--coral-text)', level: 'scale' },
  { icon: Plug, color: 'var(--cat-files)', level: 'build' },
  { icon: Gauge, color: 'var(--cat-data)', level: 'scale' },
  { icon: Building2, color: 'var(--cat-projects)', level: 'scale' },
]

type Level = 'basics' | 'build' | 'scale'
const LEVELS: { id: Level; one: string; many: string }[] = [
  { id: 'basics', one: 'Basics', many: 'Basics' },
  { id: 'build', one: 'Build', many: 'Build' },
  { id: 'scale', one: 'Scale up', many: 'Scale up' },
]

/** The services that say most about a flow; the model and plain code are in almost every one. */
function servicesOf(platform: PlatformChoice, spec: FlowSpec, topic?: string): string[] {
  if (platform === 'general') return []
  const plain = [SERVICES[platform].model, SERVICES[platform].code, SERVICES[platform].erp]
  const { used } = stackOf(platform, spec, topic)
  return [...used.filter((u) => !plain.includes(u.service)), ...used.filter((u) => plain.includes(u.service))].map((u) => u.service.name)
}
const withServices = (text: string, services: string[]) => (services.length ? `Uses ${services.slice(0, 2).join(' and ')}. ${text}` : text)

const topicLibrary = (platform: PlatformChoice): LibraryItem[] => PATH.flatMap(({ group, topics }, i) => {
  const { icon: Icon, color, level } = STEP_LOOK[i]
  return topics.map((id) => {
    const t = TOPICS.find((x) => x.id === id)!
    const p = PRACTICE[id]
    const services = servicesOf(platform, p.flow, id)
    return {
      id,
      title: t.title,
      category: group,
      tag: level,
      summary: withServices(t.summary, services),
      icon: <Icon size={20} />,
      color,
      words: [...services, ...t.body, ...(t.terms ?? []).flat(), ...(t.compare ? [...t.compare.columns.map(([, name]) => name), ...t.compare.rows.flat()] : []), p.useCase.title, p.useCase.text, ...p.optimise.flat(), ...p.enterprise].join(' '),
    }
  })
})

function Learn({ item, view, platform }: { item: string; view: string; platform: PlatformChoice }) {
  const items = useMemo(() => topicLibrary(platform), [platform])
  return (
    <DesignLibrary
      items={items}
      categories={PATH.map((p) => p.group)}
      filters={LEVELS}
      filterLabel="Level"
      listLabel="Topics"
      placeholder="token, RAG, swarm, cost, approval…"
      selected={item}
      onSelect={(id) => go('learn', id)}
      hrefFor={(id) => pathFor('learn', id)}
      detail={(id) => <TopicView key={id} t={TOPICS.find((t) => t.id === id)!} platform={platform} view={view} />}
    />
  )
}

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <fieldset className="ag-q">
      <legend>{label}</legend>
      <p className="ag-hint">{hint}</p>
      <div className="ag-seg">
        {[true, false].map((v) => (
          <label key={String(v)} className={value === v ? 'is-on' : ''}>
            <input type="radio" checked={value === v} onChange={() => onChange(v)} />
            {v ? 'Yes' : 'No'}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Choice<T extends string>({ label, hint, value, options, onChange }: { label: string; hint: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset className="ag-q">
      <legend>{label}</legend>
      <p className="ag-hint">{hint}</p>
      <div className="ag-seg">
        {options.map(([v, text]) => (
          <label key={v} className={value === v ? 'is-on' : ''}>
            <input type="radio" checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** What a method needs on the chosen platform. */
function MethodServices({ method, platform }: { method: MethodId; platform: PlatformChoice }) {
  if (platform === 'general') return null
  const { services, missing } = methodStack(platform, method)
  return (
    <div className="ag-on">
      <p>
        <strong>On {platformName(platform)}:</strong>
      </p>
      {services.length > 0 && (
        <ul>
          {services.map((s) => (
            <li key={s.name}>
              <ServiceName s={s} />: <ServiceDoes s={s} />
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && <p className="ag-hint">No service of its own found for: {missing.join(', ')}.</p>}
    </div>
  )
}

function Chooser({ answers, setAnswers, from, platform }: { answers: Answers; setAnswers: (a: Answers) => void; from?: string; platform: PlatformChoice }) {
  const set = <K extends keyof Answers>(k: K) => (v: Answers[K]) => setAnswers({ ...answers, [k]: v })
  const advice = recommend(answers)
  const scenario = SCENARIOS.find((s) => s.id === from)
  return (
    <div className="ag-chooser">
      <form className="ag-form" onSubmit={(e) => e.preventDefault()} aria-label="Questions about your task">
        {scenario && (
          <p className="ag-note">
            <Info aria-hidden="true" /> Filled in from the use case “{scenario.title}”. Change any answer to see how the advice moves.
          </p>
        )}
        <Choice<Size> label="How much knowledge is there?" hint="Compare it with what fits in one prompt." value={answers.size} options={[['small', 'Fits in one prompt'], ['large', 'Too big for one prompt']]} onChange={set('size')} />
        <Choice<Change> label="How often does it change?" hint="Think of the facts the answers depend on." value={answers.change} options={[['rarely', 'Rarely'], ['daily', 'Daily or weekly'], ['live', 'By the minute']]} onChange={set('change')} />
        <Toggle label="Do many questions reuse the same knowledge?" hint="For example, everyone asks about the same handbook." value={answers.reuse} onChange={set('reuse')} />
        <Toggle label="Must answers cite the exact passage?" hint="Auditors or users need to see where each answer came from." value={answers.cite} onChange={set('cite')} />
        <Toggle label="Do different users see different documents?" hint="Access depends on role, team or customer." value={answers.perUser} onChange={set('perUser')} />
        <Toggle label="Must it change things in other systems?" hint="Create tickets, post entries, send messages." value={answers.act} onChange={set('act')} />
        <Toggle label="Is the knowledge mostly tables and numbers?" hint="Questions need totals, filters or lookups by ID." value={answers.tabular} onChange={set('tabular')} />
        <Toggle label="Is the main problem a fixed style or format?" hint="A narrow, high-volume task where wording must always look the same." value={answers.style} onChange={set('style')} />
        <button type="button" className="button button-outline" onClick={() => setAnswers(DEFAULT_ANSWERS)}>
          Reset answers
        </button>
      </form>
      <section className="ag-result" aria-live="polite" aria-label="Suggested methods">
        <h2 className="gcp-h2">Start with</h2>
        {advice.use.length === 0 ? (
          <p className="ag-body">A clear prompt may be enough. Try one first and measure it.</p>
        ) : (
          <ol className="ag-recs">
            {advice.use.map((r, i) => (
              <li key={r.id} className={i === 0 ? 'ag-rec is-top' : 'ag-rec'}>
                <h3>
                  {i === 0 ? <CircleCheck aria-hidden="true" /> : <Boxes aria-hidden="true" />}
                  <a href={`/agentic/learn/${METHODS[r.id].topic}`}>{METHODS[r.id].name}</a>
                  {i === 0 && <span className="ag-badge">Best fit</span>}
                </h3>
                <ul>
                  {r.why.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                <p className="ag-next">
                  <strong>Next step:</strong> {METHODS[r.id].next}
                </p>
                <MethodServices method={r.id} platform={platform} />
              </li>
            ))}
          </ol>
        )}
        {advice.avoid.length > 0 && (
          <>
            <h3 className="ag-h3">Not a good fit here</h3>
            <ul className="ag-avoid">
              {advice.avoid.map((x) => (
                <li key={x.id}>
                  <CircleX aria-hidden="true" />
                  <span>
                    <strong>{METHODS[x.id].name}:</strong> {x.why}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className="ag-h3">Whatever you pick</h3>
        <ul className="ag-avoid">
          {advice.notes.map((n) => (
            <li key={n}>
              <ShieldAlert aria-hidden="true" />
              <span>{n}</span>
            </li>
          ))}
        </ul>
        <p className="ag-note">These are rules of thumb from the topics in this section, to help you think; test the choice on your own data.</p>
      </section>
    </div>
  )
}

const AREA_LOOK: Record<Area, { icon: LucideIcon; color: string }> = {
  'Procure to pay': { icon: ShoppingCart, color: 'var(--cat-functions)' },
  'Order to cash': { icon: HandCoins, color: 'var(--cat-files)' },
  'Record to report': { icon: BookOpenCheck, color: 'var(--cat-projects)' },
  'Treasury and risk': { icon: Landmark, color: 'var(--cat-oop)' },
  'People and expenses': { icon: Users, color: 'var(--cat-basics)' },
  'Supply chain': { icon: Truck, color: 'var(--cat-data)' },
  'Electronics manufacturing': { icon: CircuitBoard, color: 'var(--coral-text)' },
  'AI data centres': { icon: Server, color: 'var(--cat-functions)' },
  'IT operations': { icon: MonitorCog, color: 'var(--cat-files)' },
  'Customer service': { icon: Headset, color: 'var(--cat-oop)' },
  Engineering: { icon: Code, color: 'var(--cat-data)' },
}

const READY_FILTERS = [
  { id: 'sap', label: 'SAP' },
  { id: 'infor', label: 'Infor' },
]

function caseLibrary(platform: PlatformChoice): LibraryItem[] {
  return SCENARIOS.map((s) => {
    const { icon: Icon, color } = AREA_LOOK[s.area]
    const services = servicesOf(platform, s.flow)
    const ready = (s.ready ?? []).map((id) => READY[id])
    return {
      id: s.id,
      title: s.title,
      category: s.area,
      tag: s.shape,
      groups: [...new Set(ready.map((a) => a.platform))],
      summary: withServices(s.situation, services),
      icon: <Icon size={20} />,
      color,
      words: [...services, ...ready.map((a) => a.name), ...s.design, s.why, ...s.flow.stages.map((x) => x.what)].join(' '),
    }
  })
}

function Scenarios({ item, view, platform, onTry }: { item: string; view: string; platform: PlatformChoice; onTry: (id: string) => void }) {
  const items = useMemo(() => caseLibrary(platform), [platform])
  return (
    <DesignLibrary
      items={items}
      categories={AREAS}
      filters={[...SHAPES]}
      filterLabel="How it is built"
      groupFilters={READY_FILTERS}
      groupLabel="Ready-made agent from"
      listLabel="Use cases"
      placeholder="invoice, GPU, supplier, approval…"
      selected={item}
      onSelect={(id) => go('scenarios', id)}
      detail={(id) => <CaseView key={id} s={SCENARIOS.find((x) => x.id === id)!} platform={platform} view={view} onTry={onTry} />}
    />
  )
}

function CaseView({ s, platform, view, onTry }: { s: Scenario; platform: PlatformChoice; view: string; onTry: (id: string) => void }) {
  const topicTitle = (id: string) => TOPICS.find((t) => t.id === id)?.title ?? id
  return (
    <article className="gcp-detail comp-detail bp-detail ag-topic">
      <p className="sim-inspect-cat">{s.area}</p>
      <h2 className="skill-title">{s.title}</h2>
      <p className="ag-summary">{s.situation}</p>
      {s.review && (
        <p className="ag-review">
          <ShieldAlert aria-hidden="true" /> {s.review}
        </p>
      )}
      <PartTabs
        label="Parts of this use case"
        base={pathFor('scenarios', s.id)}
        view={view}
        parts={[
          { id: 'flow', label: 'How it flows', title: flowTitle(platform), icon: Waypoints, body: <Flow spec={s.flow} title={s.title} platform={platform} /> },
          s.ready && { id: 'ready', label: 'Ready-made agents', title: 'Before you build: ready-made ERP agents', icon: Bot, body: <ReadyAgents ids={s.ready} platform={platform} /> },
          {
            id: 'design',
            label: 'The design',
            title: 'The design we would start with',
            icon: LayoutTemplate,
            body: (
              <div className="ag-split">
                <ol className="ag-design">
                  {s.design.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ol>
                <section className="ag-card" aria-label="Why this design">
                  <h3>
                    <Lightbulb aria-hidden="true" /> Why this design
                  </h3>
                  <p>{s.why}</p>
                </section>
              </div>
            ),
          },
          {
            id: 'risks',
            label: 'Risks and ruled out',
            icon: TriangleAlert,
            body: (
              <div className="ag-cards">
                <ListCard title="Risks to design for" icon={TriangleAlert} tone="warn" items={plain(s.risks)} />
                <ListCard
                  title="Ruled out"
                  icon={CircleX}
                  tone="bad"
                  items={s.ruledOut.map((r) => ({
                    key: r.option,
                    text: (
                      <>
                        <strong>{r.option}:</strong> {r.why}
                      </>
                    ),
                  }))}
                />
              </div>
            ),
          },
          s.sources && {
            id: 'sources',
            label: 'Sources',
            icon: LibraryBig,
            body: <SourceCards sources={s.sources} />,
          },
        ]}
      />
      <div className="skill-actions">
        <button type="button" className="button button-accent" onClick={() => onTry(s.id)}>
          <SlidersHorizontal aria-hidden="true" />
          Open in the method chooser
        </button>
      </div>
      <p className="cheat-docs">
        Read next:{' '}
        {s.topics.map((id, i) => (
          <span key={id}>
            {i > 0 && ', '}
            <a href={`/agentic/learn/${id}`}>{topicTitle(id)}</a>
          </span>
        ))}
      </p>
    </article>
  )
}

/**
 * Agentic AI: a learning path from the tokeniser to agent swarms and the
 * enterprise platform, worked use cases, a method chooser and a cost
 * calculator. A platform choice names the services of a cloud or an ERP
 * vendor in the first three. Nothing is stored.
 */
export function AgenticPage() {
  const [{ tab, item, view }, setRoute] = useState(readPath)
  const topic = tab === 'learn' ? TOPICS.find((t) => t.id === item) : undefined
  useItemSeo(topic && topicSeo(topic), view)
  const [answers, setAnswers] = useState<Answers>(DEFAULT_ANSWERS)
  const [from, setFrom] = useState<string | undefined>()
  const [platform, setPlatform] = useState<PlatformChoice>('general')
  const tabsRef = useRef<HTMLElement>(null)
  // A new tab opens at its top, even when the button that opened it was far down.
  useEffect(() => {
    const el = tabsRef.current
    if (!el) return
    const header = document.querySelector('.masthead')?.getBoundingClientRect().height ?? 0
    const top = el.getBoundingClientRect().top
    if (top < header) window.scrollTo({ top: window.scrollY + top - header - 12 })
  }, [tab])
  useEffect(() => {
    const onPath = () => setRoute(readPath())
    return onNavigate(onPath)
  }, [])

  const tryScenario = (id: string) => {
    const s = SCENARIOS.find((x) => x.id === id)
    if (!s) return
    setAnswers(s.preset)
    setFrom(id)
    go('chooser')
  }

  return (
    <article className="gcp sap agentic" aria-labelledby="ag-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Agentic AI</p>
          <PageTitle id="ag-title" count={tab === 'learn' && !topic && <CountChip count={TOPICS.length} noun="topics" />}>
            {(topic?.title ?? tabTitle('agentic', tab)) ?? 'Agentic AI: from tokens to agent swarms'}
          </PageTitle>
        </div>
        <PageLead>
          {topic
            ? topicLead(topic)
            : 'Agentic AI is software in which a language model decides the next step: it plans, calls tools, reads the results and goes on until the goal is met. These topics build up to that one idea at a time, from tokens and prompts to retrieval, tools, teams of agents, security and cost.'}
        </PageLead>
        <div className="page-side">
        <a className="button button-outline ag-agents" href="/agents">
          <Bot aria-hidden="true" />
          Common agents
        </a>
        <PageMeta>
          Every topic lists the pages it draws on, with the day each was read. The examples at work and the use cases are invented for learning, and so are their figures. Before you use a design at work, have your architects, security team and, where money or personal data is involved, compliance and legal review it. The names of cloud, SAP and Infor services and ready-made agents come from each vendor’s own pages, and vendors rename and release products often, so check the linked page before you plan with one. The Python examples run offline: a fake model stands in for the real API so you can see the control flow.
        </PageMeta>
        </div>
      </header>

      <nav ref={tabsRef} className="gcp-tabs" aria-label="Agentic AI sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/agentic/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="agentic-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>
      {tab !== 'cost' && <PlatformBar platform={platform} onPlatform={setPlatform} />}
      <TabPanel id={tab} skeleton={tab === 'cost' ? 'table' : 'library'}>
        {tab === 'learn' && <Learn item={item} view={view} platform={platform} />}
        {tab === 'chooser' && (
          <Chooser
            answers={answers}
            setAnswers={(a) => {
              setAnswers(a)
              setFrom(undefined)
            }}
            from={from}
            platform={platform}
          />
        )}
        {tab === 'cost' && <CostLab />}
        {tab === 'scenarios' && <Scenarios item={item} view={view} platform={platform} onTry={tryScenario} />}
      </TabPanel>
    </article>
  )
}
