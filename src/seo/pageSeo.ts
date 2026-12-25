/**
 * The title and description of every page, for search results, browser tabs and
 * link previews. The app sets them as people move around, and
 * scripts/prerender.mjs writes them into each page's HTML at build time.
 *
 * Titles start with the words people search for and only promise what the page
 * covers. Search results cut titles at about 60 characters and descriptions at
 * about 160; the build warns when one is longer.
 */
import { SITE_DESCRIPTION } from '../config/site'
import { cheatSections } from '../data/cheatsheet'
import { courses } from '../data/courses'
import { idioms } from '../data/idioms'
import type { Route } from '../lib/router'

export interface PageSeo {
  title: string
  description: string
}

const BRAND = 'PyClan'
export const DESCRIPTION_LIMIT = 160

export const withBrand = (title: string) => `${title} · ${BRAND}`

/** Cuts at the end of a sentence when one fits, else at a word. */
export function clip(text: string, limit = DESCRIPTION_LIMIT): string {
  if (text.length <= limit) return text
  const start = text.slice(0, limit)
  const sentence = start.lastIndexOf('. ')
  if (sentence > limit * 0.5) return start.slice(0, sentence + 1)
  return `${text.slice(0, text.lastIndexOf(' ', limit - 1)).replace(/[,;:.]$/, '')}…`
}

const PAGES: Record<Exclude<Route, 'lesson' | 'saved'>, PageSeo> = {
  home: {
    title: 'Learn Python, Git, cloud, AI and ERP for free',
    description: SITE_DESCRIPTION,
  },
  cheatsheet: {
    title: 'Python cheat sheet and interactive tutorial, free',
    description: `Free Python explorer: a cheat sheet of ${cheatSections.length} topics with tested examples, and interactive Python tutorials you run in your browser. No account, no ads.`,
  },
  'learning-path': {
    title: 'Learn Python, Git, cloud and AI: free learning path',
    description: 'A guided learning path for developers: Python, Git, cloud, AI and ERP in 46 modules of short lessons, with code, a terminal and simulators to practise in.',
  },
  idioms: {
    title: `Idiomatic Python: ${idioms.length} Pythonic patterns`,
    description: 'Write Pythonic code: common Python patterns side by side with the version to avoid, each with the reason and a link to the official documentation.',
  },
  learn: {
    title: 'Interactive Python tutorials, Git, cloud and AI topics',
    description: `Learn Python interactively with ${courses.length} free courses you run in your browser, then find every Git, cloud, AI and ERP topic by subject, type and level.`,
  },
  compare: { title: 'Compare AWS, Azure and Google Cloud services', description: 'Compare equivalent Google Cloud, AWS and Azure services side by side, with sourced prices and dates.' },
  git: { title: 'Git practice: interactive Git tutorial', description: 'Practise Git in the browser: real stories, a terminal and a live view of the repository graph.' },
  auth: { title: 'OAuth 2.0 and OpenID Connect explained: Auth explorer', description: 'Learn sign-in and authorisation: OAuth 2.0, OpenID Connect, sessions, tokens and API keys, with a simulator.' },
  skills: { title: 'Agent skills: SKILL.md files to download', description: 'Agent skill files (SKILL.md) for coding agents, ready to download, and official skills from NVIDIA, Google, AWS and others, checked for safety.' },
  gcp: { title: 'Google Cloud explorer: services and simulator', description: 'Explore Google Cloud: component library, starter designs, a design simulator with traffic and cost, and challenges.' },
  aws: { title: 'AWS explorer: services and design simulator', description: 'Explore AWS: component library, starter designs, a design simulator with traffic and cost, and challenges.' },
  azure: { title: 'Azure explorer: services and design simulator', description: 'Explore Azure: component library, starter designs, a design simulator with traffic and cost, and challenges.' },
  sap: { title: 'SAP S/4HANA explorer: processes and simulator', description: 'Learn SAP S/4HANA: selling, buying, making and closing the books, with process diagrams, edge cases to run and challenges.' },
  infor: { title: 'Infor LN explorer: processes and simulator', description: 'Learn Infor LN: selling, buying, making and closing the books, with process diagrams, edge cases to run and challenges.' },
  integration: { title: 'Cloud, SAP and SaaS integration patterns', description: 'Connect services on Google Cloud, AWS, Azure, SAP, Infor and SaaS: every layer a call needs, who looks after it, starter designs and faults to fix.' },
  blueprints: { title: 'Enterprise architecture blueprints', description: 'Enterprise reference designs by business area, across Google Cloud, AWS, Azure, SAP and Infor LN, stage by stage.' },
  agentic: { title: 'Agentic AI explained, step by step', description: 'Agentic AI step by step, from the tokeniser to agent swarms: moving diagrams, enterprise use cases, ways to optimise and a cost calculator.' },
  agents: { title: 'Ready-made AI agents for developers', description: 'Ready-made AI agents such as a code reviewer and test writer, with tools, guardrails and instructions to download.' },
  glossary: { title: 'Glossary of cloud, ERP and business terms', description: 'A glossary of cloud, ERP, business and delivery terms in plain words.' },
  privacy: { title: 'Privacy policy', description: 'How PyClan handles privacy: no account, no ads and no tracking.' },
  cookies: { title: 'Cookies and storage', description: 'What PyClan stores in your browser, and why.' },
  terms: { title: 'Terms of use', description: 'The terms for using PyClan, including how its AI-generated content is made and checked.' },
  copyright: { title: 'Copyright and licence', description: 'PyClan’s licences: MIT for the source code and CC0 1.0 for the lessons and content.' },
  trademarks: { title: 'Trademarks and affiliations', description: 'Product names and trademarks mentioned on PyClan, and who owns them.' },
  accessibility: { title: 'Accessibility', description: 'How accessible PyClan is, and how to report a problem.' },
}

/** The other tabs of a page, by "route/tab". */
export const TABS: Record<string, PageSeo> = {
  ...Object.fromEntries(
    ([['gcp', 'Google Cloud'], ['aws', 'AWS'], ['azure', 'Azure']] as const).flatMap(([id, name]): [string, PageSeo][] => [
      [`${id}/designs`, { title: `${name} architecture examples to simulate`, description: `Starter ${name} designs for common systems. Open one in the simulator, change it and see its traffic and cost.` }],
      [`${id}/reference`, { title: `${name} services and tiers compared`, description: `Compare ${name} services, then their tiers, editions, pricing models and deployment options, with links to the official documentation.` }],
      [`${id}/sdk`, { title: `${name} with Python: SDK guides and examples`, description: `Use ${name} from Python: set-up, sign-in and step-by-step SDK examples for each service, with links to the official documentation.` }],
      [`${id}/simulator`, { title: `${name} architecture simulator, free`, description: `Design an ${name === 'Google Cloud' ? 'architecture on Google Cloud' : `${name} architecture`} in your browser, send requests through it and see traffic, failures and cost. Free, no account.` }],
      [`${id}/challenges`, { title: `${name} practice challenges`, description: `Hands-on ${name} challenges: build and repair designs in a simulator, with feedback on what to fix.` }],
    ]),
  ),
  'sap/designs': { title: 'SAP integration designs to explore', description: 'Starter designs for SAP S/4HANA with cloud and AI services, stage by stage.' },
  'sap/sdk': { title: 'SAP with Python: SDK guides and examples', description: 'Use SAP systems from Python: step-by-step examples with set-up, sign-in and links to the official documentation.' },
  'sap/simulator': { title: 'SAP process simulator: sell, buy, make, close', description: 'Run SAP S/4HANA processes in your browser: order to cash, procure to pay, plan to produce and record to report, with edge cases.' },
  'sap/challenges': { title: 'SAP practice challenges', description: 'Practise SAP S/4HANA: work through real business process problems and get feedback on each answer.' },
  'infor/designs': { title: 'Infor LN integration designs to explore', description: 'Starter designs for Infor LN with cloud and AI services, stage by stage.' },
  'infor/simulator': { title: 'Infor LN process simulator', description: 'Run Infor LN processes in your browser: order to cash, procure to pay, plan to produce and record to report, with edge cases.' },
  'infor/challenges': { title: 'Infor LN practice challenges', description: 'Practise Infor LN: work through real business process problems and get feedback on each answer.' },
  'auth/simulator': { title: 'OAuth and login flow simulator', description: 'Step through OAuth 2.0, OpenID Connect, session and token flows in your browser, and see what each message carries.' },
  'auth/challenges': { title: 'OAuth and login security challenges', description: 'Practise sign-in and authorisation: read a security problem and choose the setting that fixes it.' },
  'agentic/scenarios': { title: 'Agentic AI use cases for enterprises', description: 'Agentic AI use cases for finance, IT, manufacturing and AI data centres, each with its flow and method.' },
  'agentic/chooser': { title: 'Prompt, RAG, agent or fine-tuning? AI chooser', description: 'Answer a few questions about your task and see which AI method fits, from a single prompt to a team of agents.' },
  'agentic/cost': { title: 'LLM and AI agent cost calculator', description: 'Estimate what an AI agent or language model app costs to run, and see which changes make it cheaper.' },
}

/** Each topic's heading in full ("Python strings"), and what else its title mentions. */
const CHEAT: Record<string, [heading: string, covers?: string]> = {
  'getting-started': ['Python basics', 'run code, print, input'],
  'variables-types': ['Python variables and data types'],
  operators: ['Python operators and math'],
  strings: ['Python strings', 'methods, slicing, f-strings'],
  conditionals: ['Python if, elif and match'],
  loops: ['Python loops', 'for, while, range, zip'],
  lists: ['Python lists', 'add, sort, slice, copy'],
  'tuples-sets': ['Python tuples and sets'],
  dicts: ['Python dictionaries', 'read, loop, count'],
  comprehensions: ['Python comprehensions', 'list, set, dict'],
  functions: ['Python functions', 'arguments, scope'],
  classes: ['Python classes', 'inheritance, properties'],
  exceptions: ['Python exceptions', 'try, except, raise'],
  'type-hints': ['Python type hints', 'typing, generics'],
  dataclasses: ['Python dataclasses'],
  enums: ['Python enums', 'Enum and StrEnum'],
  'iterators-generators': ['Python generators and iterators'],
  decorators: ['Python decorators'],
  'context-managers': ['Python context managers'],
  'functional-tools': ['Python sorting, lambda and functools'],
  'collections-itertools': ['Python collections and itertools'],
  async: ['Python async and await', 'asyncio'],
  concurrency: ['Python threads and processes'],
  files: ['Python files and paths', 'open, pathlib'],
  'json-csv': ['Python JSON and CSV'],
  sqlite: ['Python SQLite', 'sqlite3 queries, transactions'],
  dates: ['Python dates and times', 'datetime'],
  'command-line': ['Python command-line programs', 'argparse'],
  modules: ['Python modules and packages'],
  logging: ['Python logging'],
  regex: ['Python regular expressions', 're module'],
  builtins: ['Python built-in functions'],
  debugging: ['Python debugging'],
  environments: ['Python virtual environments', 'venv, pip, uv'],
  publishing: ['Python packaging', 'build, publish, PyPI'],
  testing: ['Python testing with pytest'],
  'code-quality': ['Python linting and formatting', 'Ruff, mypy'],
  performance: ['Python performance and profiling'],
}

/** "Python strings cheat sheet", for a topic's page heading and links to it. */
export function cheatHeading(id: string): string {
  const title = cheatSections.find((s) => s.id === id)?.title ?? ''
  return `${CHEAT[id]?.[0] ?? `Python: ${title}`} cheat sheet`
}

const LESSON_TITLES: Record<string, string> = {
  'hello-python': 'Python tutorial for beginners: your first program',
  'variables-and-types': 'Python variables and data types tutorial',
  'making-decisions': 'Python if, elif and else tutorial',
  loops: 'Python loops tutorial: for, while and break',
  lists: 'Python lists tutorial: index, slice and sort',
  dictionaries: 'Python dictionaries tutorial: look up, loop, count',
  'sets-and-tuples': 'Python sets and tuples tutorial',
  comprehensions: 'Python list comprehension tutorial',
  'your-first-functions': 'Python functions tutorial: def and return',
  'arguments-in-depth': 'Python *args and **kwargs tutorial',
  decorators: 'Python decorators tutorial, step by step',
  'reading-files': 'Read and write files in Python: a tutorial',
  'handling-errors': 'Python try and except: error handling tutorial',
  classes: 'Python classes and objects tutorial',
  'number-guessing-game': 'Python number guessing game: beginner project',
  'expense-tracker': 'Python expense tracker: a CSV project',
}

/** The title and description for a route and the item open in it, such as ("cheatsheet", "strings"). */
export function pageSeo(route: Route, item?: string): PageSeo {
  const section = route === 'cheatsheet' ? cheatSections.find((s) => s.id === item) : undefined
  if (section) {
    const covers = CHEAT[section.id]?.[1]
    return { title: withBrand(cheatHeading(section.id) + (covers ? `: ${covers}` : '')), description: clip(`${cheatHeading(section.id)}. ${section.intro}`) }
  }
  const idiom = route === 'idioms' ? idioms.find((i) => i.id === item) : undefined
  if (idiom) return { title: withBrand(`Python: ${idiom.title}`), description: clip(`${idiom.why} See the Pythonic version beside the one to avoid.`) }
  if (route === 'lesson') {
    const course = courses.find((c) => c.slug === item)
    // Lessons of the other areas set their own title once they have loaded.
    if (!course) return { title: withBrand('Lesson'), description: SITE_DESCRIPTION }
    return {
      title: withBrand(LESSON_TITLES[course.slug] ?? `${course.title}: Python tutorial`),
      description: clip(`${course.summary} A free interactive Python tutorial with exercises to run in your browser.`),
    }
  }
  if (route === 'saved') return { title: withBrand('Saved courses'), description: SITE_DESCRIPTION }
  const page = TABS[`${route}/${item}`] ?? PAGES[route]
  return { title: withBrand(page.title), description: page.description }
}
