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
import { courses } from '../data/courses'
import type { Route } from '../lib/router'
import counts from 'virtual:counts'
import { TABS, clip, withBrand } from './text'
import type { PageSeo } from './text'

const PAGES: Record<Exclude<Route, 'lesson' | 'saved'>, PageSeo> = {
  home: {
    title: 'Learn Python, Git, cloud and AI by doing, for free',
    description: SITE_DESCRIPTION,
  },
  cheatsheet: {
    title: 'Python cheat sheet and interactive tutorial, free',
    description: `Free Python explorer: a cheat sheet of ${counts.cheatTopics} topics with tested examples, and interactive Python tutorials you run in your browser. No account, no ads.`,
  },
  'learning-path': {
    title: 'Learn Python, Git, cloud and AI: free learning path',
    description: 'A guided learning path for developers: Python, Git, cloud, AI and ERP in 46 modules of short lessons, with code, a terminal and simulators to practise in.',
  },
  idioms: {
    title: `Idiomatic Python: ${counts.idioms} Pythonic patterns`,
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

/** The title and description for a route and the tab or course open in it. Items with content of their own set theirs once their page has loaded (useItemSeo). */
export function pageSeo(route: Route, item?: string): PageSeo {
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
