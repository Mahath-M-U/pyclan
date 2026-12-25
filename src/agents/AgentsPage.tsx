import { BadgeCheck, Bot, Download, FileInput, FileOutput, FlaskConical, ShieldCheck, TriangleAlert, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageLead } from '../components/PageLead'
import { PageTitle } from '../components/PageTitle'
import { PageMeta } from '../components/PageMeta'
import { CodeBlock } from '../components/CodeBlock'
import { OfficialView } from '../components/OfficialView'
import { OwnCredits } from '../components/Credits'
import { SkillInstall } from '../components/SkillInstall'
import { AGENTS_ON_GITHUB, agentFilePath, agentInstall, docsFor } from '../data/agentLinks'
import { OFFICIAL_AGENTS } from '../data/official'
import { MarkdownView } from '../components/MarkdownView'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { AGENT_ICONS } from './icons'
import { groupBy, pickSelected } from '../layout/items'
import { downloadText } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { agentSeo, officialHeading, officialSeo } from '../seo/itemSeo'
import { agentLead, officialLead } from '../seo/leads'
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

function AgentView({ a, intro }: { a: Agent; /** The page heading does not say what it does yet. */ intro: boolean }) {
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
          <button type="button" className="button button-outline" onClick={() => downloadText(`${a.id}.md`, file)}>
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
      {intro && <p className="ag-summary">{a.summary}</p>}
      <dl className="skill-facts">
        <div>
          <dt>Hand work to it when</dt>
          <dd>{a.description}</dd>
        </div>
        <div>
          <dt>Reference</dt>
          <dd>
            <a href="/agentic/learn/what-is-an-agent">What an agent is</a>
          </dd>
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
          <SkillInstall item={agentInstall(a)} />
          <h3 className="ag-h3">What is in the file</h3>
          <p className="ag-body">
            The first lines (the front matter) name the agent, tell the main agent when to hand work to it, and list the only tools it may use. The rest is its instructions.
          </p>
          <MarkdownView source={file.trimEnd()} label={`${a.id}.md`} />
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
      <OwnCredits kind="agent" file={a.claudeTools && agentFilePath(a.id)} github={AGENTS_ON_GITHUB} docs={docsFor('agent', a.id)} />
    </article>
  )
}

/**
 * Common agents: a code reviewer, test writer, debugger and others, each with
 * its tools, access, guardrails, tests and instructions, then official agents
 * from their publishers, which we link to. Nothing is stored.
 */
export function AgentsPage({ query }: { query: string }) {
  const [wanted, select] = useSubRoute('agents')
  const q = query.trim().toLowerCase()
  const shown = AGENTS.filter((a) => !q || JSON.stringify(a).toLowerCase().includes(q))
  const ordered = AGENT_GROUPS.flatMap((g) => shown.filter((a) => a.group === g))
  const official = OFFICIAL_AGENTS.filter((o) => !q || [o.title, o.summary, o.when, o.name, o.publisher, o.licence, 'official'].join('\n').toLowerCase().includes(q))
  const groups = [
    ...groupBy(ordered, (a) => a.group, (a) => ({ id: a.id, label: a.title, icon: <ItemIcon icon={AGENT_ICONS[a.id] ?? Bot} /> })),
    ...groupBy(official, (o) => `From ${o.publisher}`, (o) => ({ id: o.id, label: o.title, icon: <ItemIcon icon={BadgeCheck} /> })),
  ]
  const selected = pickSelected(groups, wanted)
  const a = shown.find((x) => x.id === selected)
  const o = official.find((x) => x.id === selected)
  const openAgent = a?.id === wanted ? a : undefined
  const openOfficial = o?.id === wanted ? o : undefined
  useItemSeo(openAgent ? agentSeo(openAgent) : openOfficial && officialSeo(openOfficial))

  return (
    <article className="skills agents" aria-labelledby="agents-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Agents</p>
          <PageTitle id="agents-title" count={!openAgent && !openOfficial && <CountChip count={AGENTS.length + OFFICIAL_AGENTS.length} noun="agents" />}>
            {(openAgent?.title ?? (openOfficial && officialHeading(openOfficial, AGENTS))) ?? 'Common agents, ready to adapt'}
          </PageTitle>
        </div>
        <PageLead>
          {openAgent
            ? agentLead(openAgent)
            : openOfficial
              ? officialLead(openOfficial)
              : 'An AI agent is a language model with instructions, a few tools and limits on what it may do. These ready-made agents review code, write tests, investigate incidents and more. Each page lists the tools and access it needs, its guardrails, how to test it, and the instructions to copy or download.'}
        </PageLead>
        <div className="page-side">
        <PageMeta>
          Each agent lists what it needs, the tools it uses and how much access each one gets, its guardrails, how to test it and its instructions. They are starting points: test each one on your own work before you rely on it, and keep a person in charge of anything that changes records, spends money or reaches other people. The agents listed under a company’s name are its own Claude Code subagents: we credit and link to them, and each page shows the licence, the security check and the company’s own install guide.
        </PageMeta>
        </div>
      </header>

      {!a && !o ? (
        <p className="empty-state">No agents match “{query}”.</p>
      ) : (
        <ItemLayout listLabel="Agents" groups={groups} selected={selected} onSelect={select} hrefFor={(id) => `/agents/${id}`}>
          {o && <OfficialView item={o} intro={!openOfficial} />}
          {a && <AgentView a={a} intro={!openAgent} />}
        </ItemLayout>
      )}
    </article>
  )
}
