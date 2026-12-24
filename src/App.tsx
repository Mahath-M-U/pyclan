import { Suspense, lazy, useEffect, useState } from 'react'
import Lenis from 'lenis'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { PageErrorBoundary } from './components/PageErrorBoundary'
import { PageSkeleton } from './components/PageSkeleton'
import type { CSSProperties } from 'react'
import './App.css'
import { CheatSheet } from './components/CheatSheet'
import { IdiomsPage } from './components/IdiomsPage'
import { LessonPage } from './components/LessonPage'
import { LegalPage } from './components/LegalPage'
import { SideNav } from './components/SideNav'
import { ResizeHandle } from './layout/ResizeHandle'
import { isLearnRoute } from './config/sections'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { SkillsPage } from './components/SkillsPage'
import { HomePage } from './home/HomePage'
import { useTheme } from './lib/theme'
import { canonicalPath, pageOf, pathParts, usePath, useRoute } from './lib/router'
import { FEATURES } from './config/features'
import type { Route } from './lib/router'
import { PageEnter } from './motion/Motion'
import {
  AgenticPage,
  AgentsPage,
  AuthPage,
  AwsPage,
  AzurePage,
  BlueprintsPage,
  ComparePage,
  CoursesPage,
  GcpPage,
  GitPage,
  GlossaryPage,
  InforPage,
  IntegrationPage,
  LAZY_PAGES,
  PathPage,
  SapPage,
} from './pages'
import { SITE, setCanonical, setPageHead } from './seo/head'
import { pageSeo } from './seo/pageSeo'

const SAVED_KEY = 'pyclan:saved'

/** Fetched the first time it is asked for. A release in between reloads the page (main.tsx), so failing shows nothing. */
const DataDialog = lazy(() =>
  import('./components/DataDialog').then(
    (m) => ({ default: m.DataDialog }),
    () => ({ default: () => <></> }),
  ),
)

function searchPlaceholder(route: Route): string | null {
  if (route === 'cheatsheet') return 'Search the cheat sheet'
  if (route === 'idioms') return 'Search idioms'
  if (route === 'skills') return 'Search skills'
  if (route === 'agents') return 'Search agents'
  if (route === 'glossary') return 'Search the glossary'
  if (route === 'learn' || route === 'saved') return 'Search every topic'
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
  const { theme, toggle, reset: resetTheme } = useTheme()
  const [dataOpen, setDataOpen] = useState(false)
  // Stays once loaded, so it can fade out when it closes.
  const [dataAsked, setDataAsked] = useState(false)
  const [query, setQuery] = useState('')
  const [navWidth, setNavWidth] = useState(240)
  const [saved, setSaved] = useState<Set<string>>(readSaved)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({
      autoRaf: true,
      allowNestedScroll: 'smooth',
      lerp: 0.1,
    })
    return () => lenis.destroy()
  }, [])

  useEffect(() => {
    if (!FEATURES.savedCourses) return
    try {
      if (saved.size) window.localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]))
      else window.localStorage.removeItem(SAVED_KEY)
    } catch {
      // Storage can be unavailable; saving is a nice-to-have, not critical.
    }
  }, [saved])

  // Each page gets its own title and description.
  useEffect(() => {
    const item = pathParts()[1]
    setCanonical(SITE + canonicalPath())
    setPageHead(pageSeo(route, item))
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
  if (route === 'home') page = <HomePage />
  else if (route === 'learning-path')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <PathPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'cheatsheet') page = <CheatSheet query={query} onClearQuery={clearQuery} />
  else if (route === 'idioms') page = <IdiomsPage query={query} onClearQuery={clearQuery} />
  else if (route === 'skills') page = <SkillsPage query={query} />
  else if (route === 'lesson') page = <LessonPage />
  else if (route === 'learn' || route === 'saved')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <CoursesPage savedOnly={route === 'saved'} query={query} onClearQuery={clearQuery} saved={saved} onToggleSave={toggleSave} />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'gcp')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <GcpPage key="gcp" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'aws')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <AwsPage key="aws" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'azure')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <AzurePage key="azure" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'compare')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <ComparePage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'git')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <GitPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'auth')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <AuthPage />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'sap')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <SapPage key="sap" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'integration')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <IntegrationPage key="integration" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'blueprints')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <BlueprintsPage key="blueprints" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'agentic')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <AgenticPage key="agentic" />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'agents')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <AgentsPage key="agents" query={query} />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'glossary')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <GlossaryPage key="glossary" query={query} />
        </PageEnter>
      </Suspense>
    )
  else if (route === 'infor')
    page = (
      <Suspense fallback={<PageSkeleton route={route} />}>
        <PageEnter>
          <InforPage key="infor" />
        </PageEnter>
      </Suspense>
    )
  else page = <LegalPage id={route} />

  const learning = isLearnRoute(route)

  return (
    <div className={route === 'home' ? 'app app-home' : 'app'}>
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
        onOpenData={() => {
          setDataAsked(true)
          setDataOpen(true)
        }}
      />
      {dataAsked && (
        <Suspense fallback={null}>
          <DataDialog open={dataOpen} onClose={() => setDataOpen(false)} onResetTheme={resetTheme} savedCount={saved.size} onClearSaved={() => setSaved(new Set())} />
        </Suspense>
      )}

      <div className={learning ? 'shell' : 'shell shell-full'} style={{ '--sidenav-w': `${navWidth}px` } as CSSProperties}>
        {learning && (
          <>
            <SideNav route={route} />
            <ResizeHandle value={navWidth} onChange={setNavWidth} min={180} max={400} initial={240} label="sidebar" />
          </>
        )}
        <main className="main" id="main" tabIndex={-1}>
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={pageOf(route)}
              className="page-transition"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <PageErrorBoundary key={pageOf(route)}>{route in LAZY_PAGES ? page : <PageEnter>{page}</PageEnter>}</PageErrorBoundary>
            </m.div>
          </AnimatePresence>
        </main>
      </div>

      <SiteFooter />
    </div>
  )
}

export default App
