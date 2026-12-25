import { BadgeCheck, Download, FolderOpen } from 'lucide-react'
import { AGENT_SKILLS, skillFile } from '../data/agentSkills'
import { SKILLS_ON_GITHUB, docsFor, skillFilePath, skillInstall } from '../data/agentLinks'
import { OFFICIAL_SKILLS } from '../data/official'
import { downloadText } from '../lib/markdown'
import { useSubRoute } from '../lib/useSubRoute'
import { officialHeading, officialSeo, skillSeo } from '../seo/itemSeo'
import { officialLead, skillLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { SKILL_ICONS } from './topicIcons'
import { groupBy, pickSelected } from '../layout/items'
import { PageLead } from './PageLead'
import { PageTitle } from './PageTitle'
import { PageMeta } from './PageMeta'
import { OwnCredits } from './Credits'
import { MarkdownView } from './MarkdownView'
import { SkillInstall } from './SkillInstall'
import { OfficialView } from './OfficialView'

/**
 * Agent skills: SKILL.md files with Python and FastAPI best practices that a
 * coding agent loads when a task matches, each to copy or download, then
 * official skills from their publishers, which we link to. Nothing is stored.
 */
export function SkillsPage({ query }: { query: string }) {
  const [wanted, select] = useSubRoute('skills')
  const q = query.trim().toLowerCase()
  const shown = AGENT_SKILLS.filter((s) => !q || [s.title, s.summary, s.description, ...s.body].join('\n').toLowerCase().includes(q))
  const official = OFFICIAL_SKILLS.filter((o) => !q || [o.title, o.summary, o.when, o.name, o.publisher, o.licence, 'official'].join('\n').toLowerCase().includes(q))
  const groups = [
    ...groupBy(shown, (s) => s.group, (s) => ({ id: s.id, label: s.title, icon: <ItemIcon icon={SKILL_ICONS[s.id] ?? FolderOpen} /> })),
    ...groupBy(official, (o) => `From ${o.publisher}`, (o) => ({ id: o.id, label: o.title, icon: <ItemIcon icon={BadgeCheck} /> })),
  ]
  const selectedId = pickSelected(groups, wanted)
  const s = shown.find((x) => x.id === selectedId)
  const o = official.find((x) => x.id === selectedId)
  const openSkill = s?.id === wanted ? s : undefined
  const openOfficial = o?.id === wanted ? o : undefined
  useItemSeo(openSkill ? skillSeo(openSkill) : openOfficial && officialSeo(openOfficial))

  return (
    <article className="skills" aria-labelledby="skills-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Agent skills</p>
          <PageTitle id="skills-title" count={!openSkill && !openOfficial && <CountChip count={AGENT_SKILLS.length + OFFICIAL_SKILLS.length} noun="skills" />}>
            {(openSkill?.title ?? (openOfficial && officialHeading(openOfficial, AGENT_SKILLS))) ?? 'Skill files for coding agents'}
          </PageTitle>
        </div>
        <PageLead>
          {openSkill
            ? skillLead(openSkill)
            : openOfficial
              ? officialLead(openOfficial)
              : 'An agent skill is a folder with a SKILL.md file: instructions that a coding agent loads when a task matches. Here are skills for Python and FastAPI to download, and official ones from companies such as NVIDIA, Google and AWS, each with its licence, a security check and the steps to install it.'}
        </PageLead>
        <div className="page-side">
        <PageMeta>
          A skill is a folder with a <code>SKILL.md</code> file. Its first lines (the front matter) give a name and a description that tells the agent when to use it; the rest is the instructions the agent follows. Each skill has the steps to add it to Claude Code, Codex or GitHub Copilot, for one project or for all of yours. The tool names inside (Ruff, mypy, uv, pytest) are examples: change them to match your project. The skills listed under a company’s name are its own: we credit and link to them, and each page shows the licence, the security check and the company’s own install guide.
        </PageMeta>
        </div>
      </header>


      {!s && !o ? (
        <p className="empty-state">No skills match “{query}”.</p>
      ) : (
        <ItemLayout listLabel="Skills" groups={groups} selected={selectedId} onSelect={select} hrefFor={(id) => `/skills/${id}`}>
          {o && <OfficialView item={o} intro={!openOfficial} />}
          {s && <article key={s.id} className="gcp-pattern skill-card skill-detail">
            <div className="item-head">
              <div>
                <p className="sim-inspect-cat">{s.group}</p>
                <h2 className="skill-title">{s.title}</h2>
              </div>
              <button type="button" className="button button-outline" onClick={() => downloadText('SKILL.md', skillFile(s))}>
                <Download aria-hidden="true" />
                Download SKILL.md
              </button>
            </div>
            <div className="skill-info">
            {!openSkill && <p className="skill-area-summary">{s.summary}</p>}
            <dl className="skill-facts">
              <div>
                <dt>The agent uses it when</dt>
                <dd>{s.description}</dd>
              </div>
            </dl>
            <SkillInstall item={skillInstall(s)} />
            <OwnCredits kind="skill" file={skillFilePath(s.id)} github={SKILLS_ON_GITHUB} docs={docsFor('skill', s.id)} />
            </div>
            <MarkdownView source={skillFile(s).trimEnd()} label="SKILL.md" />
          </article>}
        </ItemLayout>
      )}
    </article>
  )
}
