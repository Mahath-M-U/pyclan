import { lazy, Suspense, useEffect, useState } from 'react'
import { PageErrorBoundary } from './components/PageErrorBoundary'
import type { CSSProperties } from 'react'
import './App.css'
import { CheatSheet } from './components/CheatSheet'
import { IdiomsPage } from './components/IdiomsPage'
import { LessonPage } from './components/LessonPage'
import { CoursesView } from './components/CoursesView'
import { LegalPage } from './components/LegalPage'
import { SideNav } from './components/SideNav'
import { ResizeHandle } from './layout/ResizeHandle'
import { isLearnRoute } from './config/sections'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { SkillsPage } from './components/SkillsPage'
import { useTheme } from './lib/theme'
import { canonicalPath, pathParts, usePath, useRoute } from './lib/router'
import { courses } from './data/courses'
import { cheatSections } from './data/cheatsheet'
import { SITE_DESCRIPTION } from './config/site'
import { FEATURES } from './config/features'
import type { Route } from './lib/router'
import { PageEnter } from './motion/Motion'

const SAVED_KEY = 'pyclan:saved'

// The explorer is the heaviest page, so it loads only when someone opens it.
const GcpPage = lazy(() => import('./platforms/gcp/Page').then((m) => ({ default: m.GcpPage })))
const AwsPage = lazy(() => import('./platforms/aws/Page').then((m) => ({ default: m.AwsPage })))
const ComparePage = lazy(() => import('./components/ComparePage').then((m) => ({ default: m.ComparePage })))
const GitPage = lazy(() => import('./git/GitPage').then((m) => ({ default: m.GitPage })))
const AuthPage = lazy(() => import('./auth/AuthPage').then((m) => ({ default: m.AuthPage })))
const SapPage = lazy(() => import('./sap/SapPage').then((m) => ({ default: m.SapPage })))
const IntegrationPage = lazy(() => import('./integration/IntegrationPage').then((m) => ({ default: m.IntegrationPage })))
const GlossaryPage = lazy(() => import('./glossary/GlossaryPage').then((m) => ({ default: m.GlossaryPage })))
const AgentsPage = lazy(() => import('./agents/AgentsPage').then((m) => ({ default: m.AgentsPage })))
const AgenticPage = lazy(() => import('./agentic/AgenticPage').then((m) => ({ default: m.AgenticPage })))
const BlueprintsPage = lazy(() => import('./blueprints/BlueprintsPage').then((m) => ({ default: m.BlueprintsPage })))
const InforPage = lazy(() => import('./infor/InforPage').then((m) => ({ default: m.InforPage })))
const PathPage = lazy(() => import('./path/PathPage').then((m) => ({ default: m.PathPage })))
const AzurePage = lazy(() => import('./platforms/azure/Page').then((m) => ({ default: m.AzurePage })))

/** These wait for their code, so each has its own entrance inside its Suspense. */
const LAZY = new Set<Route>(['start', 'gcp', 'aws', 'azure', 'compare', 'git', 'auth', 'sap', 'infor', 'integration', 'blueprints', 'agentic', 'agents', 'glossary'])

const TITLES: Record<Route, string> = {
  cheatsheet: 'Python cheat sheet',
  start: 'Learning path',
  idioms: 'Idiomatic Python',
  courses: 'Courses',
  lesson: 'Course',
  saved: 'Saved courses',
  compare: 'Compare cloud services',
  git: 'Git practice',
  auth: 'Auth explorer',
  skills: 'Agent skills',
  gcp: 'Google Cloud explorer',
  aws: 'AWS explorer',
  azure: 'Azure explorer',
  sap: 'SAP explorer',
  infor: 'Infor LN explorer',
  integration: 'Integration',
  blueprints: 'Blueprints',
  agentic: 'Agentic AI',
  agents: 'Agents',
  glossary: 'Glossary',
  privacy: 'Privacy policy',
  cookies: 'Cookies and storage',
  terms: 'Terms of use',
  copyright: 'Copyright',
  trademarks: 'Trademarks and affiliations',
  accessibility: 'Accessibility',
}

/** A one-line summary of each page, used as its description for search results and link previews. */
const DESCRIPTIONS: Partial<Record<Route, string>> = {
  start: 'A guided learning path for developers: Python, Git, cloud, AI and ERP in 25 step-by-step modules with examples to run and questions to check yourself.',
  idioms: 'Idiomatic Python: the clearer way to write common patterns, side by side with the version to avoid.',
  courses: 'Short, hands-on Python courses for beginners, one small win at a time.',
  compare: 'Compare equivalent Google Cloud, AWS and Azure services side by side, with sourced prices and dates.',
  git: 'Practise Git in the browser: real stories, a terminal and a live view of the repository graph.',
  auth: 'Learn sign-in and authorisation: OAuth 2.0, OpenID Connect, sessions, tokens and API keys, with a simulator.',
  skills: 'Agent skill files (SKILL.md) for coding agents, ready to download: Python, FastAPI, testing and more.',
  gcp: 'Explore Google Cloud: component library, starter designs, a design simulator with traffic and cost, and challenges.',
  aws: 'Explore AWS: component library, starter designs, a design simulator with traffic and cost, and challenges.',
  azure: 'Explore Azure: component library, starter designs, a design simulator with traffic and cost, and challenges.',
  sap: 'Learn SAP S/4HANA: order to cash, procure to pay, source to pay and record to report, with process diagrams, edge cases to run, starter designs and challenges.',
  infor: 'Learn Infor LN: order to cash, procure to pay, source to pay and record to report, with process diagrams, edge cases to run, starter designs and challenges.',
  integration: 'Connect any service on Google Cloud, AWS, Azure, SAP, Infor and SaaS: every layer a call needs, who looks after it, starter designs and faults to fix.',
  blueprints: 'Enterprise reference designs by business area, across Google Cloud, AWS, Azure, SAP and Infor LN, stage by stage.',
  agentic: 'Agentic AI step by step, from the tokeniser to agent swarms: moving diagrams, enterprise use cases, ways to optimise and a cost calculator.',
  agents: 'Ready-made AI agents such as a code reviewer and test writer, with tools, guardrails and instructions to download.',
  glossary: 'A glossary of cloud, ERP, business and delivery terms in plain words.',
}

function setMeta(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content)
}

const SITE = 'https://www.pyclan.org'

/** Set here rather than in index.html, which every page shares and which would point them all at the home page. */
function setCanonical(url: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.append(link)
  }
  link.href = url
  let og = document.querySelector<HTMLMetaElement>('meta[property="og:url"]')
  if (!og) {
    og = document.createElement('meta')
    og.setAttribute('property', 'og:url')
    document.head.append(og)
  }
  og.content = url
}

function searchPlaceholder(route: Route): string | null {
  if (route === 'cheatsheet') return 'Search the cheat sheet'
  if (route === 'idioms') return 'Search idioms'
  if (route === 'skills') return 'Search skills'
  if (route === 'agents') return 'Search agents'
  if (route === 'glossary') return 'Search the glossary'
  if (route === 'courses' || route === 'saved') return 'Search courses, topics or code'
  return null
}

function readSaved(): Set<string> {
  // While saving is switched off, PyClan neither reads nor writes this key,
  // so the privacy and cookies pages stay accurate.
  if (!FEATURES.savedCourses) return new Set()
  try {
    const raw = window.localStorage.getItem(SAVED_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return new Set(
      Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [],
    )
  } catch {
    // Private mode or corrupted data: start empty rather than crash the page.
    return new Set()
  }
}

function App() {
  const route = useRoute()
  const path = usePath()
  const { theme, toggle } = useTheme()
  const [query, setQuery] = useState('')
  const [navWidth, setNavWidth] = useState(240)
  const [saved, setSaved] = useState<Set<string>>(readSaved)

  useEffect(() => {
    if (!FEATURES.savedCourses) return
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]))
    } catch {
      // Storage can be unavailable; saving is a nice-to-have, not critical.
    }
  }, [saved])

  // Each page gets its own tab title; the home page keeps the short brand title.
  useEffect(() => {
    const course = route === 'lesson' ? courses.find((c) => c.slug === pathParts()[1]) : undefined
    const topic = route === 'cheatsheet' ? cheatSections.find((s) => s.id === pathParts()[1]) : undefined
    let title = `${course?.title ?? TITLES[route]} · PyClan Learn`
    if (topic) title = `${topic.title} · Python cheat sheet · PyClan Learn`
    else if (route === 'cheatsheet') title = 'PyClan Learn · Python, cloud and enterprise systems'
    const description = topic?.intro ?? DESCRIPTIONS[route] ?? SITE_DESCRIPTION
    document.title = title
    setMeta('meta[name="description"]', description)
    setMeta('meta[property="og:title"]', title)
    setMeta('meta[property="og:description"]', description)
    setMeta('meta[name="twitter:title"]', title)
    setMeta('meta[name="twitter:description"]', description)
    setCanonical(SITE + canonicalPath())
  }, [route, path])

  // A search typed on one page shouldn't silently filter the next one.
  const [lastRoute, setLastRoute] = useState(route)
  if (route !== lastRoute) {
    setLastRoute(route)
    setQuery('')
  }

  const toggleSave = (slug: string) => {
    setSaved((current) => {
      const next = new Set(current)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  const clearQuery = () => setQuery('')

  let page
  if (route === 'start')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the learning path…</p>}>
        <PageEnter>
          <PathPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'cheatsheet') page = <CheatSheet query={query} onClearQuery={clearQuery} />
  else if (route === 'idioms') page = <IdiomsPage query={query} onClearQuery={clearQuery} />
  else if (route === 'skills') page = <SkillsPage query={query} />
  else if (route === 'lesson') page = <LessonPage />
  else if (route === 'courses' || route === 'saved')
    page = (
      <CoursesView
        savedOnly={route === 'saved'}
        query={query}
        onClearQuery={clearQuery}
        saved={saved}
        onToggleSave={toggleSave}
      />
    )
  else if (route === 'gcp')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Google Cloud explorer…</p>}>
        <PageEnter>
          <GcpPage key="gcp" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'aws')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the AWS explorer…</p>}>
        <PageEnter>
          <AwsPage key="aws" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'azure')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Azure explorer…</p>}>
        <PageEnter>
          <AzurePage key="azure" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'compare')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the comparison…</p>}>
        <PageEnter>
          <ComparePage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'git')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Git practice…</p>}>
        <PageEnter>
          <GitPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'auth')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Auth explorer…</p>}>
        <PageEnter>
          <AuthPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'sap')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the SAP explorer…</p>}>
        <PageEnter>
          <SapPage key="sap" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'integration')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Integration…</p>}>
        <PageEnter>
          <IntegrationPage key="integration" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'blueprints')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Blueprints…</p>}>
        <PageEnter>
          <BlueprintsPage key="blueprints" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'agentic')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Agentic AI…</p>}>
        <PageEnter>
          <AgenticPage key="agentic" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'agents')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Agents…</p>}>
        <PageEnter>
          <AgentsPage key="agents" query={query} />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'glossary')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the glossary…</p>}>
        <PageEnter>
          <GlossaryPage key="glossary" query={query} />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'infor')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Infor LN explorer…</p>}>
        <PageEnter>
          <InforPage key="infor" />
        </PageEnter>
      </Suspense>
    )
  else page = <LegalPage id={route} />

  const learning = isLearnRoute(route)

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <SiteHeader
        route={route}
        savedCount={saved.size}
        query={query}
        onQueryChange={setQuery}
        searchPlaceholder={searchPlaceholder(route)}
        theme={theme}
        onToggleTheme={toggle}
      />

      <div className={learning ? 'shell' : 'shell shell-full'} style={{ '--sidenav-w': `${navWidth}px` } as CSSProperties}>
        {learning && (
          <>
            <SideNav route={route} />
            <ResizeHandle value={navWidth} onChange={setNavWidth} min={180} max={400} initial={240} label="sidebar" />
          </>
        )}
        <main className="main" id="main" tabIndex={-1}>
          <PageErrorBoundary key={route}>{LAZY.has(route) ? page : <PageEnter>{page}</PageEnter>}</PageErrorBoundary>
        </main>
      </div>

      <SiteFooter />
    </div>
  )
}

export default App
