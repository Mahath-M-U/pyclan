import { ActiveMark, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useRef, useState } from 'react'
import { BookMarked, Bot, Boxes, CircleCheck, CircleX, Info, ListChecks, ShieldAlert, SlidersHorizontal, Sparkles, TriangleAlert } from 'lucide-react'
import { PageMeta } from '../components/PageMeta'
import { CodeBlock } from '../components/CodeBlock'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { groupBy, pickSelected } from '../layout/items'
import { TabIcon } from '../layout/TabIcon'
import { DEFAULT_ANSWERS, METHODS, recommend } from './chooser'
import type { Answers, Change, Size } from './chooser'
import { CHOOSING_STEPS, MODEL_FAMILIES } from './models'
import { SCENARIOS } from './scenarios'
import { readDate } from './sources'
import type { Source } from './sources'
import { TOPICS, TOPIC_GROUPS } from './topics'
import type { Topic } from './topics'

type Tab = 'learn' | 'models' | 'chooser' | 'scenarios'
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Concepts and methods' },
  { id: 'models', label: 'Models' },
  { id: 'chooser', label: 'Choose a method' },
  { id: 'scenarios', label: 'Scenarios' },
]

function readPath(): { tab: Tab; item: string } {
  const parts = pathParts()
  const tab = TABS.some((t) => t.id === parts[1]) ? (parts[1] as Tab) : 'learn'
  return { tab, item: parts[2] ?? '' }
}

const go = (tab: Tab, item?: string) => {
  navigate(`/agentic/${tab}${item ? `/${encodeURIComponent(item)}` : ''}`)
}

export function SourceLink({ s }: { s: Source }) {
  return (
    <li>
      <a href={s.url} target="_blank" rel="noreferrer">
        {s.label}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>{' '}
      <span className="ag-checked">read {readDate(s.checked)}</span>
    </li>
  )
}

function Panel({ title, icon: Icon, items }: { title: string; icon: typeof Info; items?: string[] }) {
  if (!items?.length) return null
  return (
    <section className="cheat-panel" aria-label={title}>
      <h3>
        <Icon aria-hidden="true" /> {title}
      </h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </section>
  )
}

function TopicView({ t }: { t: Topic }) {
  return (
    <article key={t.id} className="gcp-pattern skill-card skill-detail ag-topic">
      <p className="sim-inspect-cat">{t.group}</p>
      <h2 className="skill-title">{t.title}</h2>
      <p className="ag-summary">{t.summary}</p>
      {t.body.map((p) => (
        <p key={p.slice(0, 40)} className="ag-body">
          {p}
        </p>
      ))}
      {t.steps && (
        <>
          <h3 className="ag-h3">How it works</h3>
          <ol className="ag-steps">
            {t.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </>
      )}
      <div className="cheat-extra">
        <Panel title="Use it when" icon={CircleCheck} items={t.useWhen} />
        <Panel title="Avoid it when" icon={CircleX} items={t.avoidWhen} />
        <Panel title="Common mistakes" icon={TriangleAlert} items={t.pitfalls} />
        {t.terms && (
          <section className="cheat-panel" aria-label="Terms explained">
            <h3>
              <BookMarked aria-hidden="true" /> Terms explained
            </h3>
            <dl className="cheat-terms">
              {t.terms.map(([term, meaning]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      {t.code && (
        <>
          <h3 className="ag-h3">In Python</h3>
          <CodeBlock code={t.code.lines} label={t.code.label} />
          {t.code.note && <p className="ag-note">{t.code.note}</p>}
        </>
      )}
      <h3 className="ag-h3">Sources</h3>
      <ul className="ag-sources">
        {t.sources.map((s) => (
          <SourceLink key={s.url} s={s} />
        ))}
      </ul>
    </article>
  )
}

function Learn({ item, query }: { item: string; query: string }) {
  const q = query.trim().toLowerCase()
  const shown = TOPICS.filter((t) => !q || JSON.stringify(t).toLowerCase().includes(q))
  const ordered = TOPIC_GROUPS.flatMap((g) => shown.filter((t) => t.group === g))
  const groups = groupBy(ordered, (t) => t.group, (t) => ({ id: t.id, label: t.title }))
  const selected = pickSelected(groups, item)
  const t = shown.find((x) => x.id === selected)
  if (!t) return <p className="empty-state">No topics match “{query}”.</p>
  return (
    <ItemLayout listLabel="Topics" groups={groups} selected={selected} onSelect={(id) => go('learn', id)}>
      <TopicView t={t} />
    </ItemLayout>
  )
}

function Models({ item }: { item: string }) {
  const groups = [
    { id: 'how', label: 'Start here', items: [{ id: 'choosing', label: 'How to choose a model' }] },
    ...groupBy(MODEL_FAMILIES, (m) => (m.access === 'API' ? 'Hosted models' : 'Open-weight models'), (m) => ({ id: m.id, label: m.provider.includes(m.family) ? m.provider : `${m.provider} ${m.family}` })),
  ]
  const selected = pickSelected(groups, item)
  const m = MODEL_FAMILIES.find((x) => x.id === selected)
  return (
    <ItemLayout listLabel="Model families" groups={groups} selected={selected} onSelect={(id) => go('models', id)}>
      {!m ? (
        <article className="gcp-pattern skill-card skill-detail ag-topic">
          <p className="sim-inspect-cat">Start here</p>
          <h2 className="skill-title">How to choose a model</h2>
          <p className="ag-summary">Pick a model with your own test cases, not a leaderboard: the best model is the cheapest one that passes your evaluation.</p>
          <ol className="ag-steps">
            {CHOOSING_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="ag-note">
            <Info aria-hidden="true" /> This page gives no benchmark scores. Providers publish their own, on tests they choose, so they are not comparable; and the model lists change every few months. Each family links to its provider’s page with the date it was read.
          </p>
        </article>
      ) : (
        <article key={m.id} className="gcp-pattern skill-card skill-detail ag-topic">
          <p className="sim-inspect-cat">
            {m.provider} · {m.access}
          </p>
          <h2 className="skill-title">{m.family}</h2>
          <p className="ag-summary">{m.summary}</p>
          <h3 className="ag-h3">Tiers on the provider’s page</h3>
          <dl className="ag-tiers">
            {m.tiers.map((t) => (
              <div key={t.name}>
                <dt>{t.name}</dt>
                <dd>{t.forWhat}</dd>
              </div>
            ))}
          </dl>
          <div className="cheat-extra">
            <Panel title="Known for" icon={Sparkles} items={m.strengths} />
            <Panel title="Check before choosing" icon={ListChecks} items={m.check} />
          </div>
          <h3 className="ag-h3">Source</h3>
          <ul className="ag-sources">
            <SourceLink s={m.source} />
          </ul>
          <p className="ag-note">Tiers are named by role because version numbers change often. The provider’s page lists the current model IDs.</p>
        </article>
      )}
    </ItemLayout>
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

function Chooser({ answers, setAnswers, from }: { answers: Answers; setAnswers: (a: Answers) => void; from?: string }) {
  const set = <K extends keyof Answers>(k: K) => (v: Answers[K]) => setAnswers({ ...answers, [k]: v })
  const advice = recommend(answers)
  const scenario = SCENARIOS.find((s) => s.id === from)
  return (
    <div className="ag-chooser">
      <form className="ag-form" onSubmit={(e) => e.preventDefault()} aria-label="Questions about your task">
        {scenario && (
          <p className="ag-note">
            <Info aria-hidden="true" /> Filled in from the scenario “{scenario.title}”. Change any answer to see how the advice moves.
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

function Scenarios({ item, onTry }: { item: string; onTry: (id: string) => void }) {
  const groups = groupBy(SCENARIOS, (s) => s.area, (s) => ({ id: s.id, label: s.title }))
  const selected = pickSelected(groups, item)
  const s = SCENARIOS.find((x) => x.id === selected)!
  const topicTitle = (id: string) => TOPICS.find((t) => t.id === id)?.title ?? id
  return (
    <ItemLayout listLabel="Scenarios" groups={groups} selected={selected} onSelect={(id) => go('scenarios', id)}>
      <article key={s.id} className="gcp-pattern skill-card skill-detail ag-topic">
        <p className="sim-inspect-cat">{s.area}</p>
        <h2 className="skill-title">{s.title}</h2>
        <p className="ag-summary">{s.situation}</p>
        {s.review && (
          <p className="ag-review">
            <ShieldAlert aria-hidden="true" /> {s.review}
          </p>
        )}
        <h3 className="ag-h3">The design we would start with</h3>
        <ol className="ag-steps">
          {s.design.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ol>
        <p className="ag-body">
          <strong>Why:</strong> {s.why}
        </p>
        <div className="cheat-extra">
          <section className="cheat-panel" aria-label="Ruled out">
            <h3>
              <CircleX aria-hidden="true" /> Ruled out
            </h3>
            <ul>
              {s.ruledOut.map((r) => (
                <li key={r.option}>
                  <strong>{r.option}:</strong> {r.why}
                </li>
              ))}
            </ul>
          </section>
          <Panel title="Risks to design for" icon={TriangleAlert} items={s.risks} />
        </div>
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
    </ItemLayout>
  )
}

/**
 * Agentic AI: concepts and methods (RAG, CAG, tool calling, workflow
 * patterns, MCP, A2A, safety), model families from provider pages, a method
 * chooser and worked scenarios. Nothing is stored.
 */
export function AgenticPage({ query }: { query: string }) {
  const [{ tab, item }, setRoute] = useState(readPath)
  const [answers, setAnswers] = useState<Answers>(DEFAULT_ANSWERS)
  const [from, setFrom] = useState<string | undefined>()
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
          <h1 id="ag-title">
            Agents, models and methods <CountChip count={TOPICS.length} noun="topics" />
          </h1>
        </div>
        <div className="page-side">
        <div className="page-actions">
          <a className="button button-outline" href="/agents">
            <Bot aria-hidden="true" />
            Common agents
          </a>
        </div>
        <PageMeta topic="This section">
          Every topic lists the pages it draws on, with the day each was read. Model lists change every few months, so model families are described from each provider’s own page and give no benchmark scores. The Python examples run offline: a fake model stands in for the real API so you can see the control flow.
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
      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'learn' && <Learn item={item} query={query} />}
        {tab === 'models' && <Models item={item} />}
        {tab === 'chooser' && (
          <Chooser
            answers={answers}
            setAnswers={(a) => {
              setAnswers(a)
              setFrom(undefined)
            }}
            from={from}
          />
        )}
        {tab === 'scenarios' && <Scenarios item={item} onTry={tryScenario} />}
      </TabPanel>
    </article>
  )
}
