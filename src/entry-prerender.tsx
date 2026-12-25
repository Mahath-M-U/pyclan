// oxlint-disable react/only-export-components -- build-time code, never hot-reloaded
/**
 * Lists every page search engines should know, and renders each to HTML at
 * build time for scripts/prerender.mjs. This file is never sent to visitors.
 */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import catalogue from 'virtual:catalogue'
import { PATH, TOPICS } from './agentic/topics'
import { AGENTS, agentFile } from './agents/data'
import { OFFICIAL_AGENTS, OFFICIAL_SKILLS } from './data/official'
import { agentFilePath, skillFilePath } from './data/agentLinks'
import { AGENT_SKILLS, skillFile } from './data/agentSkills'
import { comparedNames, hasPrice, pricedNames } from './compare/services'
import { JOB, JOB_KINDS } from './compare/guide'
import { BLUEPRINTS } from './blueprints/data'
import { cheatSections } from './data/cheatsheet'
import { courseHref, courses } from './data/courses'
import { idioms } from './data/idioms'
import { lessons } from './data/lessons'
import { loadLessons } from './lesson/areas'
import { lessonHref } from './lesson/load'
import { AREAS } from './lesson/types'
import { SERVICE_TOPICS } from './explorer/reference'
import type { Kind } from './explorer/types'
import { STORIES } from './git/stories'
import { GLOSSARY } from './glossary/data'
import { AGENT_PATTERNS } from './integration/agentPatterns'
import { CONNECT_CASES } from './integration/connectCases'
import { CONNECT_DESIGNS } from './integration/connectDesigns'
import { STYLES } from './integration/data'
import { FLOWS, flowsSeo } from './integration/flowsSeo'
import { cheatSheetMarkdown, cheatTopicMarkdown, idiomsMarkdown, lessonMarkdown } from './lib/markdown'
import { canonicalPath, currentRoute, routeHref } from './lib/router'
import type { Route } from './lib/router'
import { MotionRoot } from './motion/Motion'
import { LAZY_PAGES } from './pages'
import { preloadTabContents, tabContentForPath } from './tabContents'
import type { LazyRoute } from './pages'
import { hrefOf, kindOf } from './path/course'
import { MODULES, TRACKS } from './path/modules'
import { preloadLesson } from './path/preload'
import index from 'virtual:path'
import { AWS } from './platforms/aws'
import { AZURE } from './platforms/azure'
import { GCP } from './platforms/gcp'
import { SDK_BY_PLATFORM } from './sdk'
import dates from './seo/dates.json'
import { SITE } from './seo/head'
import { agentSeo, blueprintSeo, caseSeo, compareSeo, componentSeo, costSeo, designSeo, lessonSeo, moduleSeo, officialSeo, patternSeo, referenceSeo, sdkSeo, skillSeo, storySeo, styleSeo, topicSeo } from './seo/itemSeo'
import { LEAD_WORDS } from './seo/leads'
import { pageSeo } from './seo/pageSeo'
import { cheatHeading, cheatSeo, idiomSeo } from './seo/pythonSeo'
import { TABS, clip, withBrand } from './seo/text'
import type { PageSeo } from './seo/text'
import { article, cheatTopic, courseData, courseList, definedTerms, pageData, topicList } from './seo/structuredData'
import type { Node, Trail } from './seo/structuredData'

/** The file behind each page that loads on demand, so its HTML can link the styles and code it needs. */
const LEGAL = 'src/components/LegalPage.tsx'
const FILES: Record<LazyRoute, string> = {
  cheatsheet: 'src/components/CheatSheet.tsx',
  idioms: 'src/components/IdiomsPage.tsx',
  lesson: 'src/components/LessonPage.tsx',
  skills: 'src/components/SkillsPage.tsx',
  privacy: LEGAL,
  cookies: LEGAL,
  terms: LEGAL,
  copyright: LEGAL,
  trademarks: LEGAL,
  accessibility: LEGAL,
  'learning-path': 'src/path/PathPage.tsx',
  learn: 'src/catalogue/CoursesPage.tsx',
  saved: 'src/catalogue/CoursesPage.tsx',
  gcp: 'src/platforms/gcp/Page.tsx',
  aws: 'src/platforms/aws/Page.tsx',
  azure: 'src/platforms/azure/Page.tsx',
  compare: 'src/components/ComparePage.tsx',
  git: 'src/git/GitPage.tsx',
  auth: 'src/auth/AuthPage.tsx',
  sap: 'src/sap/SapPage.tsx',
  infor: 'src/infor/InforPage.tsx',
  integration: 'src/integration/IntegrationPage.tsx',
  blueprints: 'src/blueprints/BlueprintsPage.tsx',
  agentic: 'src/agentic/AgenticPage.tsx',
  agents: 'src/agents/AgentsPage.tsx',
  glossary: 'src/glossary/GlossaryPage.tsx',
}

export interface PrerenderPage {
  path: string
  seo: PageSeo
  /** The day the content last changed (scripts/content-dates.mjs). Left out where that is not known, rather than guessed. */
  lastmod?: string
  /** What the page is, beyond a plain web page. */
  main?: Node
  trail?: Trail
  others?: Node[]
  /** The same content as Markdown, which AI tools read more easily than HTML. */
  markdown?: string
  /** The heading it is listed under in llms-topics.txt. */
  group: string
  /** A lesson that no other page explains. Its address is its own, not its module's. */
  own?: boolean
}

const PYTHON = 'Python'
const AI = 'Agentic AI'
const COSTS = 'Cloud costs'

const SECTIONS: Partial<Record<Route, Pick<PrerenderPage, 'main' | 'others' | 'markdown'> & { group?: string }>> = {
  home: { group: 'About' },
  cheatsheet: { group: PYTHON, markdown: cheatSheetMarkdown() },
  learn: { group: PYTHON, main: { '@type': 'CollectionPage', mainEntity: { '@id': `${SITE}/learn#list` } }, others: [courseList(), topicList(catalogue)] },
  idioms: { group: PYTHON, markdown: idiomsMarkdown() },
  'learning-path': { group: PYTHON },
  git: {}, auth: {}, gcp: {}, aws: {}, azure: {}, compare: {}, integration: {}, blueprints: {}, agentic: { group: AI }, agents: { group: AI }, skills: { group: AI }, sap: {}, infor: {},
  glossary: { main: { '@type': ['WebPage', 'DefinedTermSet', 'LearningResource'], hasDefinedTerm: definedTerms(GLOSSARY.map((g) => [g.term, g.meaning])) } },
  privacy: { group: 'About' }, cookies: { group: 'About' }, terms: { group: 'About' }, copyright: { group: 'About' }, trademarks: { group: 'About' }, accessibility: { group: 'About' },
}

/** What the breadcrumbs call each page that has topics or tabs under it. */
const HUBS: Partial<Record<Route, string>> = {
  learn: 'Learn', cheatsheet: 'Python cheat sheet', idioms: 'Idiomatic Python', 'learning-path': 'Learning path', git: 'Git practice', auth: 'Auth explorer', gcp: 'Google Cloud explorer', aws: 'AWS explorer', azure: 'Azure explorer', sap: 'SAP explorer', infor: 'Infor LN explorer',
  compare: 'Compare cloud services', integration: 'Integration', blueprints: 'Blueprints', agentic: 'Agentic AI', agents: 'Agents', skills: 'Agent skills', glossary: 'Glossary',
}
const hub = (route: Route): Trail => (HUBS[route] ? [[HUBS[route], routeHref(route)]] : [])

const changed = (key: string) => (dates as Record<string, string>)[key]

const SHEET: Trail[number] = ['Python cheat sheet', '/cheatsheet']

const platformPages = [GCP, AWS, AZURE].flatMap((p): PrerenderPage[] => {
  const home: Trail[number] = [`${p.name} explorer`, `/${p.route}`]
  const kinds = (Object.keys(p.catalog) as Kind[]).filter((k) => k !== 'client')
  return [
    ...kinds.map((k) => {
      const c = p.catalog[k]
      const path = `/${p.route}/learn/${k}`
      return { path, group: p.name, seo: componentSeo(c, p.name), main: article(c.name, c.summary, { about: { '@type': 'Service', name: c.name, provider: p.name } }), trail: [home, [c.name, path]] as Trail }
    }),
    ...[...SERVICE_TOPICS, ...p.reference].map((t) => {
      const path = `/${p.route}/reference/${t.id}`
      return { path, group: p.name, seo: referenceSeo(t, p.name), main: article(t.title, t.lede), trail: [home, ['Reference', `/${p.route}/reference`], [t.title, path]] as Trail }
    }),
  ]
})

const sdkPages = [...[GCP, AWS, AZURE].map((p) => ({ route: p.route, name: p.name, catalog: p.catalog as Record<string, { name: string }> })), { route: 'sap', name: 'SAP', catalog: {} as Record<string, { name: string }> }].flatMap((p) =>
  SDK_BY_PLATFORM[p.route].guides.map((g): PrerenderPage => {
    const name = g.title ?? p.catalog[g.kind]?.name ?? g.kind
    const path = `/${p.route}/sdk/${g.kind}`
    return {
      path,
      group: 'Python SDK guides',
      seo: sdkSeo(g, name, p.name),
      main: article(`${name} with Python`, g.summary, { about: [{ '@type': 'ComputerLanguage', name: 'Python' }, { '@type': 'Service', name }], teaches: g.steps.map((s) => s.title), citation: g.docs.map((d) => d.url) }),
      trail: [[`${p.name} explorer`, `/${p.route}`], ['Python SDK', `/${p.route}/sdk`], [name, path]],
    }
  }),
)

const item = (parts: Pick<PrerenderPage, 'path' | 'seo' | 'group'>, title: string, summary: string, parents: Trail, more: Node = {}): PrerenderPage => ({ ...parts, main: article(title, summary, more), trail: [...parents, [title, parts.path]] })

const integrationPages: PrerenderPage[] = [
  ...STYLES.map((s) => item({ path: `/integration/styles/${s.id}`, seo: styleSeo(s), group: 'Integration' }, s.name, s.oneLine, [...hub('integration'), ['Styles', '/integration/styles']])),
  ...AGENT_PATTERNS.map((p) => item({ path: `/integration/agents/${p.id}`, seo: patternSeo(p), group: 'Integration' }, p.title, p.summary, [...hub('integration'), ['Agents and ERP', '/integration/agents']])),
  ...CONNECT_DESIGNS.map((d) => item({ path: `/integration/designs/${d.id}`, seo: designSeo(d), group: 'Integration' }, d.title, d.summary, [...hub('integration'), ['Starter designs', '/integration/designs']])),
  item({ path: `/integration/designs/${FLOWS}`, seo: flowsSeo.seo, group: 'Integration' }, flowsSeo.title, flowsSeo.lead, [...hub('integration'), ['Starter designs', '/integration/designs']]),
  ...CONNECT_CASES.map((c) => item({ path: `/integration/challenges/${c.id}`, seo: caseSeo(c), group: 'Integration' }, c.title, c.brief, [...hub('integration'), ['Stories and fixes', '/integration/challenges']], { learningResourceType: 'Interactive exercise' })),
]

/** The lessons that are the only page about their subject. The others practise a topic that is listed already. */
const ownLessons = index.filter((l) => l.own)
const lessonPages = ownLessons.map((l): PrerenderPage => {
  const m = MODULES.find((x) => x.id === l.module)!
  const parts = { path: hrefOf(l), seo: lessonSeo(l, kindOf(l)), group: 'Learning path lessons' }
  return { ...item(parts, l.title, l.summary, [...hub('learning-path'), [m.title, `/learning-path/${m.id}`]], { learningResourceType: 'Interactive lesson', citation: l.page.startsWith('http') ? l.page : undefined }), own: true, lastmod: changed(`lesson/${l.id}`) }
})

/** Every page search engines should list. The sitemap and the lists for AI tools are made from this. */
const written: PrerenderPage[] = [
  ...(Object.keys(SECTIONS) as Route[]).map((route): PrerenderPage => ({ path: routeHref(route), seo: pageSeo(route), group: 'Explorers and tools', trail: route === 'home' ? undefined : HUBS[route] ? hub(route) : [[pageSeo(route).title.replace(/ · .*$/, ''), routeHref(route)]], main: HUBS[route] ? { '@type': ['CollectionPage', 'LearningResource'] } : undefined, ...SECTIONS[route] })),
  ...courses.map((c): PrerenderPage => {
    const lesson = lessons.find((l) => l.slug === c.slug)!
    const path = courseHref(c.slug)
    return { path, group: 'Python tutorials', seo: pageSeo('lesson', c.slug), main: courseData(c, lesson), trail: [['Learn', '/learn'], [c.title, path]], markdown: lessonMarkdown(c, lesson) }
  }),
  ...cheatSections.map((s): PrerenderPage => {
    const path = `/cheatsheet/${s.id}`
    const heading = cheatHeading(s)
    return { path, group: 'Python cheat sheet topics', seo: cheatSeo(s), main: cheatTopic(s, heading), trail: [SHEET, [s.title, path]], markdown: cheatTopicMarkdown(s, heading) }
  }),
  ...idioms.map((i): PrerenderPage => {
    const path = `/idioms/${i.id}`
    return {
      path,
      group: 'Idiomatic Python',
      seo: idiomSeo(i),
      main: article(i.title, i.why, { about: { '@type': 'ComputerLanguage', name: 'Python' }, learningResourceType: 'Guide', citation: i.source.url }),
      trail: [['Idiomatic Python', '/idioms'], [i.title, path]],
    }
  }),
  ...sdkPages,
  ...MODULES.map((m): PrerenderPage => {
    const path = `/learning-path/${m.id}`
    return {
      path,
      group: 'Learning path',
      seo: moduleSeo(m, TRACKS.find((t) => t.id === m.track)!.label),
      main: article(m.title, m.goal, { '@type': 'LearningResource', learningResourceType: 'Tutorial', educationalLevel: m.level, teaches: m.goal, mentions: definedTerms(m.terms.map((t) => [t.term, t.meaning])) }),
      trail: [['Learning path', '/learning-path'], [m.title, path]],
    }
  }),
  ...PATH.flatMap((p) => p.topics).map((id): PrerenderPage => {
    const t = TOPICS.find((x) => x.id === id)!
    const path = `/agentic/learn/${id}`
    return { path, group: AI, seo: topicSeo(t), main: article(t.title, t.summary, { mentions: definedTerms(t.terms) }), trail: [['Agentic AI', '/agentic'], [t.title, path]] }
  }),
  ...STORIES.map((s): PrerenderPage => {
    const path = `/git/${s.id}`
    return {
      path,
      group: 'Git practice',
      seo: storySeo(s),
      main: article(s.title, s.ticket.body, { '@type': 'LearningResource', learningResourceType: 'Interactive exercise', educationalLevel: s.level, teaches: s.steps.map((x) => x.title) }),
      trail: [['Git practice', '/git'], [s.title, path]],
    }
  }),
  ...AGENTS.map((a): PrerenderPage => ({ path: `/agents/${a.id}`, group: AI, seo: agentSeo(a), main: article(a.title, a.summary), trail: [['Agents', '/agents'], [a.title, `/agents/${a.id}`]] })),
  ...AGENT_SKILLS.map((s): PrerenderPage => ({ path: `/skills/${s.id}`, group: AI, seo: skillSeo(s), main: article(s.title, s.summary), trail: [['Agent skills', '/skills'], [s.title, `/skills/${s.id}`]] })),
  ...[...OFFICIAL_AGENTS, ...OFFICIAL_SKILLS].map((o): PrerenderPage => {
    const [root, label] = o.kind === 'agent' ? ['/agents', 'Agents'] : ['/skills', 'Agent skills']
    return { path: `${root}/${o.id}`, group: AI, seo: officialSeo(o), main: article(o.title, `${o.summary} Published by ${o.publisher}.`), trail: [[label, root], [o.title, `${root}/${o.id}`]], lastmod: changed(`official/${o.path}`) }
  }),
  ...(Object.keys(GCP.catalog) as Kind[]).filter((k) => k !== 'client').map((k): PrerenderPage => {
    const names = comparedNames(k)
    const path = `/compare/jobs/${k}`
    const heading = `${names.aws}, ${names.azure} and ${names.gcp} compared`
    return { path, group: 'Cloud comparisons', seo: compareSeo(names), main: article(heading, compareSeo(names).description, { about: Object.values(names).map((name) => ({ '@type': 'Service', name })) }), trail: [['Compare cloud services', '/compare'], [heading, path]] }
  }),
  ...JOB_KINDS.filter(hasPrice).map((k) => {
    const names = pricedNames(k)
    const seo = costSeo(names, JOB[k])
    return item({ path: `/compare/cost/${k}`, seo, group: COSTS }, `${JOB[k]}: monthly cost on AWS, Azure and Google Cloud`, seo.description, [...hub('compare'), ['Monthly cost', '/compare/cost']], { about: Object.values(names).map((name) => ({ '@type': 'Service', name })) })
  }),
  ...platformPages,
  ...Object.keys(TABS).map((key): PrerenderPage => {
    const [route, tab] = key.split('/')
    const seo = pageSeo(route as Route, tab)
    return { path: `/${key}`, group: 'Explorers and tools', seo, main: { '@type': ['WebPage', 'LearningResource'] }, trail: [...hub(route as Route), [TABS[key].title, `/${key}`]] }
  }),
  ...integrationPages,
  ...BLUEPRINTS.map((b) => item({ path: `/blueprints/${b.id}`, seo: blueprintSeo(b), group: 'Blueprints' }, b.title, b.outcome, hub('blueprints'))),
  ...lessonPages,
]

const levelOf = new Map(catalogue.flatMap((g) => g.items.map((i) => [i.path, i.level])))
/** Each with the level /learn lists it under, unless it says its own, and the day its content last changed. */
export const pages = written.map((p): PrerenderPage => {
  const level = levelOf.get(p.path)
  const lastmod = p.lastmod ?? changed(p.path)
  return { ...p, lastmod, main: { ...(level && { educationalLevel: level }), ...p.main, ...(lastmod && { dateModified: lastmod }) } }
})

// And every topic there has a page of its own, so it is in the sitemap.
const paths = new Set(pages.map((p) => p.path))
const unlisted = [...levelOf.keys()].filter((path) => !paths.has(path))
if (unlisted.length) throw new Error(`Topics on the /learn page without a page of their own: ${unlisted.join(', ')}`)

// A Git story lists the commands it needs. What a hosting site such as GitHub does is not one of them.
const verbs = (texts: string[]) => new Set(texts.flatMap((t) => [...t.matchAll(/(?:^|&& |: )git ([a-z-]+)/g)].map((m) => m[1])))
for (const s of STORIES) {
  const needed = verbs(s.steps.map((x) => x.hint))
  const named = verbs(s.commands.map((c) => `git ${c}`))
  const wrong = [...[...needed].filter((v) => !named.has(v)).map((v) => `does not list git ${v}`), ...[...named].filter((v) => !needed.has(v)).map((v) => `lists git ${v}, which no step uses`)]
  if (wrong.length) throw new Error(`Git story ${s.id} ${wrong.join('; ')} (src/git/stories.ts)`)
}

// The /learn page promises every topic (the cost pages are parts of a comparison it lists), so a new page has to be in its list (src/catalogue/build.ts).
const listed = new Set(catalogue.flatMap((g) => [g.href, ...g.items.map((i) => i.path)]))
const missing = pages.filter((p) => p.group !== 'About' && p.group !== COSTS && p.path !== '/learn' && !listed.has(p.path))
if (missing.length) throw new Error(`Not on the /learn page: ${missing.map((p) => p.path).join(', ')}`)

export interface View {
  path: string
  /** The page that explains the subject in full, which search engines should list instead. */
  canonical: string
  seo: PageSeo
}

/**
 * Addresses that open one view of a page listed above. They have HTML of their
 * own because pages link to them, but are not in the sitemap. The views that
 * hold nothing their page does not (the tabs of an AI topic, the stages of a
 * module) are served that page's HTML instead, by the rewrites in vercel.json.
 */
export async function views(): Promise<View[]> {
  const docs = (await Promise.all(AREAS.filter((a) => a !== 'python').map(loadLessons))).flat()
  return [
    ...docs.map((d) => {
      const path = lessonHref(d.id)
      return { path, canonical: canonicalPath(path), seo: { title: withBrand(`${d.title}: step by step`), description: clip(d.summary) } }
    }),
    ...JOB_KINDS.filter((k) => !hasPrice(k)).map((k) => ({ path: `/compare/cost/${k}`, canonical: `/compare/jobs/${k}`, seo: costSeo(pricedNames(k), JOB[k]) })),
    ...['match', 'compare'].map((id) => ({ path: `/integration/styles/${id}`, canonical: '/integration/styles', seo: pageSeo('integration', 'styles') })),
  ]
}

/** The skill and agent files themselves, which the install steps of /skills and /agents download. */
export const files: [string, string][] = [
  ...AGENT_SKILLS.map((s): [string, string] => [skillFilePath(s.id), skillFile(s)]),
  ...AGENTS.filter((a) => a.claudeTools).map((a): [string, string] => [agentFilePath(a.id), agentFile(a)]),
]

export { SITE }

/** Pages read the address and the screen while they render. */
function pretendBrowser() {
  const nothing = () => undefined
  Object.assign(globalThis, {
    window: {
      location: new URL(SITE),
      innerWidth: 1440,
      innerHeight: 900,
      matchMedia: () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }),
      localStorage: { getItem: () => null, setItem: nothing },
      sessionStorage: { getItem: () => null, setItem: nothing, removeItem: nothing },
    },
  })
}

const app = () =>
  renderToString(
    <StrictMode>
      <MotionRoot>
        <App />
      </MotionRoot>
    </StrictMode>,
  )

/** The site around a page that is still loading, for the addresses without HTML of their own. Call it before prepare(). */
export function shell() {
  pretendBrowser()
  Object.assign(window, { location: new URL('/learn/git/lesson', SITE) })
  return app()
}

/**
 * Loads the code of every page. Call this after the imports above, so
 * libraries still see that they are not in a browser.
 */
export async function prepare() {
  pretendBrowser()
  await Promise.all([preloadTabContents(), ...Object.values(LAZY_PAGES).map((page) => page.preload()), ...ownLessons.map((l) => preloadLesson(l.id, 'gcp', 'sap'))])
}

/** The pages that are tools or legal text, with no topic to sum up under the heading. */
const noLead = (path: string) => path === '/' || SECTIONS[path.slice(1) as Route]?.group === 'About'

/** The short answer has to stand right under the heading and be 40 to 60 words long. */
function checkLead(path: string, html: string) {
  const text = html.match(/<\/h1>(?: |<span class="count-chip">.*?<\/span>|<\/?(?:div|span)[^>]*>|<span class="infotip".*?<\/span><\/span>)*<p class="[^"]*" data-lead="">(.*?)<\/p>/s)?.[1]
  const words = text?.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length
  if (!words) throw new Error(`${path} has no short answer under its heading (components/PageLead.tsx)`)
  if (words < LEAD_WORDS.least || words > LEAD_WORDS.most) throw new Error(`${path}: the short answer has ${words} words, not ${LEAD_WORDS.least} to ${LEAD_WORDS.most}: ${text}`)
}

const filesOf = (path: string) => [FILES[currentRoute(path) as LazyRoute], tabContentForPath(path)?.file].filter((file) => file !== undefined)

export function render({ path, seo, main, trail, others, own }: PrerenderPage) {
  Object.assign(window, { location: new URL(path, SITE) })
  if (!own && canonicalPath() !== path) throw new Error(`${path} is not its own canonical address (${canonicalPath()})`)
  const html = app()
  if (!noLead(path)) checkLead(path, html)
  return { html, jsonLd: pageData(path, seo, main, trail, others), files: filesOf(path) }
}

export function renderView({ path, canonical, seo }: View) {
  Object.assign(window, { location: new URL(path, SITE) })
  if (!paths.has(canonical)) throw new Error(`${path} is a view of ${canonical}, which is not a page`)
  return { html: app(), jsonLd: pageData(path, seo, { mainEntityOfPage: SITE + canonical }), files: filesOf(path) }
}
