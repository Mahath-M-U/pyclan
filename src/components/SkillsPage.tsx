import { Download, ExternalLink, FolderOpen } from 'lucide-react'
import { AGENT_SKILLS, skillFile } from '../data/agentSkills'
import { downloadText } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { skillSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { SKILL_ICONS } from './topicIcons'
import { groupBy, pickSelected } from '../layout/items'
import { PageMeta } from './PageMeta'
import { CodeBlock } from './CodeBlock'

/**
 * Agent skills: SKILL.md files with Python and FastAPI best practices that a
 * coding agent loads when a task matches. Each can be copied or downloaded;
 * nothing is stored.
 */
export function SkillsPage({ query }: { query: string }) {
  const [wanted, select] = useSubRoute('skills')
  const q = query.trim().toLowerCase()
  const shown = AGENT_SKILLS.filter((s) => !q || [s.title, s.summary, s.description, ...s.body].join('\n').toLowerCase().includes(q))
  const groups = groupBy(shown, (s) => s.group, (s) => ({ id: s.id, label: s.title, icon: <ItemIcon icon={SKILL_ICONS[s.id] ?? FolderOpen} /> }))
  const selectedId = pickSelected(groups, wanted)
  const s = shown.find((x) => x.id === selectedId)
  useItemSeo(s && s.id === wanted ? skillSeo(s) : undefined)

  return (
    <article className="skills" aria-labelledby="skills-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Agent skills</p>
          <h1 id="skills-title">
            Skill files for coding agents <CountChip count={AGENT_SKILLS.length} noun="skills" />
          </h1>
        </div>
        <div className="page-side">
        <div className="page-actions">
          <a className="button button-outline" href="https://build.nvidia.com/agentic-tools/skills" target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" />
            NVIDIA agent skills
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
        <PageMeta topic="This page">
          A skill is a folder with a <code>SKILL.md</code> file. Its first lines (the front matter) give a name and a description that tells the agent when to use it; the rest is the instructions the agent follows. In Claude Code, project skills live in <code>.claude/skills/&lt;name&gt;/SKILL.md</code>; other agents read skills from their own folder, so check your agent’s documentation. The tool names inside (Ruff, mypy, uv, pytest) are examples: change them to match your project.
        </PageMeta>
        </div>
      </header>


      {!s ? (
        <p className="empty-state">No skills match “{query}”.</p>
      ) : (
        <ItemLayout listLabel="Skills" groups={groups} selected={selectedId} onSelect={select} hrefFor={(id) => `/skills/${id}`}>
          <article key={s.id} className="gcp-pattern skill-card skill-detail">
            <div className="item-head">
              <div>
                <p className="sim-inspect-cat">{s.group}</p>
                <h2 className="skill-title">{s.title}</h2>
              </div>
              <button type="button" className="button button-accent" onClick={() => downloadText('SKILL.md', skillFile(s))}>
                <Download aria-hidden="true" />
                Download SKILL.md
              </button>
            </div>
            <div className="skill-info">
            <p className="skill-area-summary">{s.summary}</p>
            <dl className="skill-facts">
              <div>
                <dt>The agent uses it when</dt>
                <dd>{s.description}</dd>
              </div>
              <div>
                <dt>Save it as</dt>
                <dd>
                  <FolderOpen aria-hidden="true" className="skill-fact-icon" />
                  <code>.claude/skills/{s.id}/SKILL.md</code>
                </dd>
              </div>
            </dl>
            </div>
            <CodeBlock code={skillFile(s).trimEnd().split('\n')} label="SKILL.md" plain />
          </article>
        </ItemLayout>
      )}
    </article>
  )
}
