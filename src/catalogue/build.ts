/**
 * Lists every topic in the app for the /learn page. It runs only at build
 * time (see vite.config.ts): the page gets the finished list, not the content
 * files behind it, which are many times larger. New topics appear by
 * themselves, and scripts/prerender.mjs fails if a page is missing here.
 */
import { PATH, TOPICS } from '../agentic/topics'
import { AGENTS } from '../agents/data'
import { METHODS } from '../auth/methods'
import { BLUEPRINTS } from '../blueprints/data'
import { AGENT_SKILLS } from '../data/agentSkills'
import { OFFICIAL_AGENTS, OFFICIAL_SKILLS } from '../data/official'
import { comparedNames } from '../compare/services'
import { cheatSections } from '../data/cheatsheet'
import { courseHref, categories, courses } from '../data/courses'
import type { Level } from '../data/courses'
import { idioms } from '../data/idioms'
import { SERVICE_TOPICS } from '../explorer/reference'
import type { Kind } from '../explorer/types'
import { STORIES } from '../git/stories'
import { GLOSSARY } from '../glossary/data'
import { LN_PROCESSES } from '../infor/engine'
import { INFOR_MODULES } from '../infor/modules'
import { AGENT_PATTERNS } from '../integration/agentPatterns'
import { CONNECT_CASES } from '../integration/connectCases'
import { CONNECT_DESIGNS } from '../integration/connectDesigns'
import { STYLES } from '../integration/data'
import { FLOW_DESIGNS } from '../integration/designs'
import { MODULES, moduleById } from '../path/modules'
import { DEFS } from '../path/more/all'
import { lessonHref } from '../path/more/href'
import { LESSONS as AWS_CERT } from '../path/tasks/certs/aws'
import { LESSONS as AZURE_CERT } from '../path/tasks/certs/azure'
import { EXAMS } from '../path/tasks/certs/exams'
import { LESSONS as GCP_CERT } from '../path/tasks/certs/gcp'
import { LESSONS as INFOR_CERT } from '../path/tasks/certs/infor'
import { LESSONS as SAP_CERT } from '../path/tasks/certs/sap'
import type { Level as PathLevel } from '../path/modules'
import { AWS } from '../platforms/aws'
import { AZURE } from '../platforms/azure'
import { GCP } from '../platforms/gcp'
import { SAP_PROCESSES } from '../sap/engine'
import { SAP_MODULES } from '../sap/modules'
import { SDK_BY_PLATFORM } from '../sdk'
import { TABS, clip } from '../seo/text'
import { levels } from './levels'
import type { CatalogueGroup, CatalogueItem, SubjectId, TypeId } from './types'

const PATH_LEVELS: Record<PathLevel, Level> = { Foundation: 'Beginner', Practitioner: 'Intermediate', Advanced: 'Advanced' }

/** The certification labs, each with the exams it prepares for, so a search for "AZ-104" or "C_TS4FI" finds them. */
const CERT_LESSONS = [...AWS_CERT, ...GCP_CERT, ...AZURE_CERT, ...SAP_CERT, ...INFOR_CERT]
const certExams = (refs: string[]) => [...new Set(refs.map((r) => r.split(' ')[0]))].map((code) => EXAMS[code]).filter((e) => !!e)

const item = (subject: SubjectId, type: TypeId, path: string, title: string, summary: string, more: Pick<CatalogueItem, 'level' | 'minutes' | 'words'> = {}): CatalogueItem => ({
  path,
  title,
  summary: clip(summary, 110),
  subject,
  type,
  ...more,
})

const words = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ')

/** A page's own tab, such as /aws/simulator, with the description it already has. */
const tab = (subject: SubjectId, type: TypeId, key: string, title: string, more?: string) => item(subject, type, `/${key}`, title, TABS[key].description, { words: more })

const cloud = [GCP, AWS, AZURE].map((p): CatalogueGroup => {
  const kinds = (Object.keys(p.catalog) as Kind[]).filter((k) => k !== 'client')
  return {
    id: p.route,
    title: p.name,
    href: `/${p.route}`,
    items: [
      ...kinds.map((k) => item('cloud', 'explainer', `/${p.route}/learn/${k}`, p.catalog[k].name, p.catalog[k].summary, { words: words(p.name, p.catalog[k].category) })),
      ...[...SERVICE_TOPICS, ...p.reference].map((t) => item('cloud', 'reference', `/${p.route}/reference/${t.id}`, t.title, t.lede, { words: p.name })),
      ...SDK_BY_PLATFORM[p.route].guides.map((g) => item('cloud', 'code', `/${p.route}/sdk/${g.kind}`, `${g.title ?? p.catalog[g.kind as Kind].name} with Python`, g.summary, { words: `${p.name} SDK` })),
      tab('cloud', 'practice', `${p.route}/simulator`, `${p.name} simulator`),
      tab('cloud', 'practice', `${p.route}/challenges`, `${p.name} challenges`),
      tab('cloud', 'design', `${p.route}/designs`, `${p.name} starter designs`),
      tab('cloud', 'reference', `${p.route}/reference`, `All ${p.name} comparisons`),
      tab('cloud', 'code', `${p.route}/sdk`, `Set up Python for ${p.name}`),
    ],
  }
})

const erp = (id: 'sap' | 'infor', name: string, processes: { name: string }[], modules: { name: string }[], extra: CatalogueItem[] = []): CatalogueGroup => {
  const flows = processes.map((p) => p.name).join(', ')
  return {
    id,
    title: name,
    href: `/${id}`,
    items: [
      item('erp', 'explainer', `/${id}`, `${name} processes and modules`, `${flows}: each step in a diagram, and the ${modules.length} modules behind them.`, { words: modules.map((x) => x.name).join(' ') }),
      tab('erp', 'practice', `${id}/simulator`, `${name} process simulator`, flows),
      tab('erp', 'practice', `${id}/challenges`, `${name} challenges`, flows),
      tab('erp', 'design', `${id}/designs`, `${name} starter designs`),
      ...extra,
    ],
  }
}

const listed: CatalogueGroup[] = [
  {
    id: 'courses',
    title: 'Python courses',
    items: courses.map((c) =>
      item('python', 'course', courseHref(c.slug), c.title, c.summary, { level: c.level, minutes: c.minutes, words: words(categories.find((x) => x.id === c.category)?.label, ...c.snippet) }),
    ),
  },
  {
    id: 'certification',
    title: 'Certification prep labs',
    // Each platform's explorer lists its labs by exam as well (components/CertLabs.tsx).
    items: CERT_LESSONS.map((d) => {
      const exams = certExams(d.exams)
      return item(d.area === 'sap' || d.area === 'infor' ? 'erp' : 'cloud', 'practice', lessonHref({ id: `${d.area}-cert/${d.id}`, module: d.module }), d.title, d.summary, {
        level: exams.some((e) => e.level === 'Professional' || e.level === 'Expert') ? 'Advanced' : 'Intermediate',
        words: words('certification exam', d.group, ...exams.flatMap((e) => [e.code, e.name])),
      })
    }),
  },
  {
    id: 'cheatsheet',
    title: 'Python cheat sheet',
    href: '/cheatsheet',
    items: cheatSections.map((s) =>
      item('python', 'reference', `/cheatsheet/${s.id}`, s.title, s.intro, { words: words(s.group, ...s.blocks.map((b) => b.label), ...(s.table ?? []).map(([syntax]) => syntax), ...(s.terms ?? []).map(([term]) => term)) }),
    ),
  },
  {
    id: 'idioms',
    title: 'Idiomatic Python',
    href: '/idioms',
    items: idioms.map((i) => item('python', 'reference', `/idioms/${i.id}`, i.title, i.why, { words: i.group })),
  },
  {
    id: 'start',
    title: 'Learning path',
    href: '/learning-path',
    items: MODULES.map((x) => item(x.track, 'course', `/learning-path/${x.id}`, x.title, x.goal, { level: PATH_LEVELS[x.level], words: x.terms.map((t) => t.term).join(' ') })),
  },
  {
    id: 'lessons',
    title: 'Learning path lessons',
    href: '/learning-path',
    // The other lessons practise a page that is listed here already. These have no page but their own.
    items: DEFS.map((d) => {
      const m = moduleById(d.module)!
      return item(m.track, 'practice', lessonHref(d), d.title, d.summary, { level: PATH_LEVELS[m.level], words: words('lesson', m.title, ...d.terms.map(([term]) => term)) })
    }),
  },
  {
    id: 'git',
    title: 'Git practice',
    href: '/git',
    items: STORIES.map((s) => item('git', 'practice', `/git/${s.id}`, s.title, s.ticket.body, { level: s.level, words: words(s.topic, ...s.commands.map((c) => `git ${c}`), ...(s.hosting ?? []), ...(s.ideas ?? [])) })),
  },
  ...cloud,
  {
    id: 'compare',
    title: 'Compare and look up',
    href: '/compare',
    items: [
      item('cloud', 'reference', '/compare', 'AWS, Azure and Google Cloud side by side', 'Every matching service on the three clouds, with sourced prices and dates.'),
      ...(Object.keys(GCP.catalog) as Kind[])
        .filter((k) => k !== 'client')
        .map((k) => item('cloud', 'reference', `/compare/jobs/${k}`, `${comparedNames(k).aws}, ${comparedNames(k).azure} and ${comparedNames(k).gcp}`, `The same job on each cloud: ${GCP.catalog[k].category.toLowerCase()}.`)),
      tab('cloud', 'reference', 'compare/cost', 'Cloud costs side by side', 'price pricing monthly'),
      tab('cloud', 'reference', 'compare/within', 'Services of one cloud side by side'),
      item('cloud', 'reference', '/glossary', 'Glossary', `${GLOSSARY.length} technology terms in plain words, plus business and delivery terms.`, { words: 'definitions meaning business workplace' }),
    ],
  },
  {
    id: 'agentic',
    title: 'Agentic AI',
    href: '/agentic',
    items: [
      ...PATH.flatMap((p) => p.topics).map((id) => {
        const t = TOPICS.find((x) => x.id === id)!
        return item('ai', 'explainer', `/agentic/learn/${id}`, t.title, t.summary, { words: words(t.group, ...(t.terms ?? []).map(([term]) => term)) })
      }),
      tab('ai', 'design', 'agentic/scenarios', 'AI use cases for enterprises'),
      tab('ai', 'practice', 'agentic/chooser', 'Which AI method fits?'),
      tab('ai', 'practice', 'agentic/cost', 'AI cost calculator'),
    ],
  },
  {
    id: 'agents',
    title: 'Ready-made agents',
    href: '/agents',
    items: [
      ...AGENTS.map((a) => item('ai', 'download', `/agents/${a.id}`, a.title, a.summary, { words: `${a.group} agent` })),
      ...OFFICIAL_AGENTS.map((o) => item('ai', 'download', `/agents/${o.id}`, o.title, o.summary, { words: `${o.publisher} official agent` })),
    ],
  },
  {
    id: 'skills',
    title: 'Agent skills',
    href: '/skills',
    items: [
      ...AGENT_SKILLS.map((s) => item('ai', 'download', `/skills/${s.id}`, s.title, s.summary, { words: `${s.group} SKILL.md` })),
      ...OFFICIAL_SKILLS.map((o) => item('ai', 'download', `/skills/${o.id}`, o.title, o.summary, { words: `${o.publisher} official SKILL.md` })),
    ],
  },
  erp('sap', 'SAP S/4HANA', SAP_PROCESSES, SAP_MODULES, [
    ...SDK_BY_PLATFORM.sap.guides.map((g) => item('erp', 'code', `/sap/sdk/${g.kind}`, `${g.title ?? g.kind} with Python`, g.summary, { words: 'SAP SDK' })),
    tab('erp', 'code', 'sap/sdk', 'Set up Python for SAP'),
  ]),
  erp('infor', 'Infor LN', LN_PROCESSES, INFOR_MODULES),
  {
    id: 'integration',
    title: 'Integration',
    href: '/integration',
    items: [
      item('design', 'practice', '/integration', 'Connect two services', 'Pick two services and see every layer a call between them needs, then run it.', { words: 'simulator SAP Infor SaaS' }),
      tab('design', 'reference', 'integration/explore', 'Platform map', 'SAP Infor SaaS'),
      tab('design', 'design', 'integration/designs', 'Integration starter designs'),
      tab('design', 'explainer', 'integration/styles', 'Integration styles compared', 'API events batch CDC'),
      tab('design', 'explainer', 'integration/agents', 'AI agents and ERP systems', 'pattern'),
      tab('design', 'practice', 'integration/challenges', 'Integration stories and fixes'),
      ...STYLES.map((s) => item('design', 'explainer', `/integration/styles/${s.id}`, s.name, s.oneLine, { words: 'integration style' })),
      ...AGENT_PATTERNS.map((p) => item('design', 'explainer', `/integration/agents/${p.id}`, p.title, p.summary, { words: 'agents ERP pattern' })),
      ...CONNECT_DESIGNS.map((d) => item('design', 'design', `/integration/designs/${d.id}`, d.title, d.summary, { words: d.category })),
      item('design', 'design', '/integration/designs/flows', 'Data flow designs', `${FLOW_DESIGNS.length} flows that have to survive an outage, from one lookup to high volumes.`),
      ...CONNECT_CASES.map((c) => item('design', 'practice', `/integration/challenges/${c.id}`, c.title, c.brief, { level: c.level, words: c.group })),
    ],
  },
  {
    id: 'blueprints',
    title: 'Blueprints',
    href: '/blueprints',
    items: BLUEPRINTS.map((b) => item('design', 'design', `/blueprints/${b.id}`, b.title, b.outcome, { words: words(b.industry, b.erp === 'both' ? 'SAP Infor' : b.erp === 'none' ? '' : b.erp) })),
  },
  {
    id: 'auth',
    title: 'Auth explorer',
    href: '/auth',
    items: [
      item('design', 'explainer', '/auth', 'Sign-in and access methods', `${METHODS.map((x) => x.name).join(', ')}: what each is for.`, { words: 'login OAuth OIDC JWT token password passkey authentication authorisation authorization SAML SCIM CORS SSO' }),
      tab('design', 'practice', 'auth/simulator', 'Sign-in flow simulator', 'OAuth OIDC'),
      tab('design', 'practice', 'auth/challenges', 'Sign-in security challenges', 'OAuth'),
    ],
  },
]

const used = new Set<string>()
/** Every topic has a level, so the filter on /learn reaches all of them: its own, or the one in levels.ts. */
export const catalogue: CatalogueGroup[] = listed.map((g) => ({
  ...g,
  items: g.items.map((i) => {
    if (i.level) return i
    used.add(i.path)
    return { ...i, level: levels.get(i.path) }
  }),
}))
const without = catalogue.flatMap((g) => g.items.filter((i) => !i.level).map((i) => i.path))
if (without.length) throw new Error(`Topics without a level in src/catalogue/levels.ts: ${without.join(', ')}`)
const stale = [...levels.keys()].filter((path) => !used.has(path) && !path.includes('/sdk/'))
if (stale.length) throw new Error(`Levels in src/catalogue/levels.ts for topics that do not exist: ${stale.join(', ')}`)

/** How much there is, for the landing page. Counted here, so the numbers there are always true. */
export const counts = {
  topics: catalogue.reduce((n, g) => n + g.items.length, 0),
  pythonCourses: courses.length,
  cheatTopics: cheatSections.length,
  idioms: idioms.length,
  modules: MODULES.length,
  gitExercises: STORIES.length,
}
