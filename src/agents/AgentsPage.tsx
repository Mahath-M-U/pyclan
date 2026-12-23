import { BookOpen, Bot, Download, FileInput, FileOutput, FlaskConical, ShieldCheck, TriangleAlert, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageMeta } from '../components/PageMeta'
import { CodeBlock } from '../components/CodeBlock'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { AGENT_ICONS } from './icons'
import { groupBy, pickSelected } from '../layout/items'
import { downloadText } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { agentSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { TOPICS } from '../agentic/topics'
import { ACCESS_LABEL, AGENTS, AGENT_GROUPS, agentFile } from './data'
import type { Agent } from './data'

function Panel({ title, icon: Icon, items }: { title: string; icon: LucideIcon; items: string[] }) {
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

function AgentView({ a }: { a: Agent }) {
  const file = agentFile(a)
  const instructions = a.prompt.join('\n')
  return (
    <article key={a.id} className="gcp-pattern skill-card skill-detail ag-topic">
      <div className="item-head">
        <div>
          <p className="sim-inspect-cat">{a.group}</p>
          <h2 className="skill-title">{a.title}</h2>
        </div>
        {a.claudeTools ? (
          <button type="button" className="button button-accent" onClick={() => downloadText(`${a.id}.md`, file)}>
            <Download aria-hidden="true" />
            Download {a.id}.md
          </button>
        ) : (
          <button type="button" className="button button-accent" onClick={() => downloadText(`${a.id}-instructions.md`, instructions + '\n')}>
            <Download aria-hidden="true" />
            Download the instructions
          </button>
        )}
      </div>
      <p className="ag-summary">{a.summary}</p>
      <dl className="skill-facts">
        <div>
          <dt>Hand work to it when</dt>
          <dd>{a.description}</dd>
        </div>
        <div>
          <dt>Patterns it uses</dt>
          <dd className="agt-patterns">
            {a.patterns.map((id) => (
              <a key={id} className="agt-chip" href={`/agentic/learn/${id}`}>
                {TOPICS.find((t) => t.id === id)?.title ?? id}
              </a>
            ))}
          </dd>
        </div>
      </dl>
      <div className="cheat-extra">
        <Panel title="It needs" icon={FileInput} items={a.inputs} />
        <Panel title="It gives back" icon={FileOutput} items={a.outputs} />
      </div>

      <h3 className="ag-h3">Tools and access</h3>
      <div className="agt-tools" role="table" aria-label="Tools and access">
        {a.tools.map((t) => (
          <div key={t.name} role="row" className="agt-tool">
            <span role="cell" className="agt-tool-name">
              <Wrench aria-hidden="true" />
              <code>{t.name}</code>
            </span>
            <span role="cell">
              <span className={`agt-access agt-${t.access}`}>{ACCESS_LABEL[t.access]}</span>
            </span>
            <span role="cell" className="agt-tool-why">
              {t.why}
            </span>
          </div>
        ))}
      </div>

      <div className="cheat-extra">
        <Panel title="Guardrails" icon={ShieldCheck} items={a.guardrails} />
        <Panel title="Test it before you trust it" icon={FlaskConical} items={a.evaluate} />
        <Panel title="How it goes wrong" icon={TriangleAlert} items={a.failures} />
      </div>

      {a.claudeTools ? (
        <>
          <h3 className="ag-h3">As a Claude Code subagent</h3>
          <p className="ag-body">
            Save it as <code>.claude/agents/{a.id}.md</code> in your project. The front matter names the agent, tells the main agent when to hand work to it, and lists the only tools it may use; the rest is its instructions. Other agent tools use the same instructions with their own format.
          </p>
          <CodeBlock code={file.trimEnd().split('\n')} label={`.claude/agents/${a.id}.md`} plain />
        </>
      ) : (
        <>
          <h3 className="ag-h3">Instructions (system prompt)</h3>
          <p className="ag-body">
            This agent needs your own tools, named in the table above, connected to your systems: for example as an MCP server or as functions in your agent framework. Give each tool the narrowest access it needs.
          </p>
          <CodeBlock code={a.prompt} label="Instructions" plain />
        </>
      )}
    </article>
  )
}

/**
 * Common agents: a code reviewer, test writer, debugger and others, each with
 * its tools, access, guardrails, tests and instructions. Nothing is stored.
 */
export function AgentsPage({ query }: { query: string }) {
  const [wanted, select] = useSubRoute('agents')
  const q = query.trim().toLowerCase()
  const shown = AGENTS.filter((a) => !q || JSON.stringify(a).toLowerCase().includes(q))
  const ordered = AGENT_GROUPS.flatMap((g) => shown.filter((a) => a.group === g))
  const groups = groupBy(ordered, (a) => a.group, (a) => ({ id: a.id, label: a.title, icon: <ItemIcon icon={AGENT_ICONS[a.id] ?? Bot} /> }))
  const selected = pickSelected(groups, wanted)
  const a = shown.find((x) => x.id === selected)
  useItemSeo(a && a.id === wanted ? agentSeo(a) : undefined)

  return (
    <article className="skills agents" aria-labelledby="agents-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Agents</p>
          <h1 id="agents-title">
            Common agents, ready to adapt <CountChip count={AGENTS.length} noun="agents" />
          </h1>
        </div>
        <div className="page-side">
        <div className="page-actions">
          <a className="button button-outline" href="/agentic/learn/what-is-an-agent">
            <BookOpen aria-hidden="true" />
            What an agent is
          </a>
        </div>
        <PageMeta topic="This page">
          Each agent lists what it needs, the tools it uses and how much access each one gets, its guardrails, how to test it and its instructions. They are starting points: test each one on your own work before you rely on it, and keep a person in charge of anything that changes records, spends money or reaches other people.
        </PageMeta>
        </div>
      </header>

      {!a ? (
        <p className="empty-state">No agents match “{query}”.</p>
      ) : (
        <ItemLayout listLabel="Agents" groups={groups} selected={selected} onSelect={select} hrefFor={(id) => `/agents/${id}`}>
          <AgentView a={a} />
        </ItemLayout>
      )}
    </article>
  )
}
