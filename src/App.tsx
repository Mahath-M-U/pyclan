import { lazy, Suspense, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'
import { CheatSheet } from './components/CheatSheet'
import { IdiomsPage } from './components/IdiomsPage'
import { LessonPage } from './components/LessonPage'
import { CoursesView } from './components/CoursesView'
import { LegalPage } from './components/LegalPage'
import { SideNav } from './components/SideNav'
import { ResizeHandle } from './layout/ResizeHandle'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { SkillsPage } from './components/SkillsPage'
import { useTheme } from './lib/theme'
import { useHashRoute } from './lib/useHashRoute'
import { FEATURES } from './config/features'
import type { Route } from './lib/useHashRoute'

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
const AzurePage = lazy(() => import('./platforms/azure/Page').then((m) => ({ default: m.AzurePage })))

const TITLES: Record<Route, string> = {
  cheatsheet: 'Python cheat sheet',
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

function searchPlaceholder(route: Route): string | null {
  if (route === 'cheatsheet') return 'Search the cheat sheet'
  if (route === 'idioms') return 'Search idioms'
  if (route === 'skills') return 'Search skills'
  if (route === 'agentic') return 'Search agentic AI topics'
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
  const route = useHashRoute()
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
    document.title = route === 'cheatsheet' ? 'PyClan · Learn Python' : `${TITLES[route]} · PyClan`
  }, [route])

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
  if (route === 'cheatsheet') page = <CheatSheet query={query} onClearQuery={clearQuery} />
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
        <GcpPage key="gcp" />
      </Suspense>
    )
  else if (route === 'aws')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the AWS explorer…</p>}>
        <AwsPage key="aws" />
      </Suspense>
    )
  else if (route === 'azure')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Azure explorer…</p>}>
        <AzurePage key="azure" />
      </Suspense>
    )
  else if (route === 'compare')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the comparison…</p>}>
        <ComparePage />
      </Suspense>
    )
  else if (route === 'git')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Git practice…</p>}>
        <GitPage />
      </Suspense>
    )
  else if (route === 'auth')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Auth explorer…</p>}>
        <AuthPage />
      </Suspense>
    )
  else if (route === 'sap')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the SAP explorer…</p>}>
        <SapPage key="sap" />
      </Suspense>
    )
  else if (route === 'integration')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Integration…</p>}>
        <IntegrationPage key="integration" />
      </Suspense>
    )
  else if (route === 'blueprints')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Blueprints…</p>}>
        <BlueprintsPage key="blueprints" />
      </Suspense>
    )
  else if (route === 'agentic')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Agentic AI…</p>}>
        <AgenticPage key="agentic" query={query} />
      </Suspense>
    )
  else if (route === 'agents')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading Agents…</p>}>
        <AgentsPage key="agents" query={query} />
      </Suspense>
    )
  else if (route === 'glossary')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the glossary…</p>}>
        <GlossaryPage key="glossary" query={query} />
      </Suspense>
    )
  else if (route === 'infor')
    page = (
      <Suspense fallback={<p className="gcp-loading">Loading the Infor LN explorer…</p>}>
        <InforPage key="infor" />
      </Suspense>
    )
  else page = <LegalPage id={route} />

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

      <div className="shell" style={{ '--sidenav-w': `${navWidth}px` } as CSSProperties}>
        <SideNav route={route} />
        <ResizeHandle value={navWidth} onChange={setNavWidth} min={180} max={400} initial={240} label="sidebar" />
        <main className="main" id="main" tabIndex={-1}>
          {page}
        </main>
      </div>

      <SiteFooter />
    </div>
  )
}

export default App
