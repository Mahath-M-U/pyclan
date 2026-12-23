import { useEffect, useState, useSyncExternalStore } from 'react'
import { FEATURES } from '../config/features'

export type Route =
  | 'cheatsheet'
  | 'start'
  | 'idioms'
  | 'learn'
  | 'lesson'
  | 'saved'
  | 'compare'
  | 'git'
  | 'auth'
  | 'skills'
  | 'gcp'
  | 'aws'
  | 'azure'
  | 'sap'
  | 'infor'
  | 'integration'
  | 'blueprints'
  | 'agentic'
  | 'agents'
  | 'glossary'
  | 'privacy'
  | 'cookies'
  | 'terms'
  | 'copyright'
  | 'trademarks'
  | 'accessibility'

const ROUTES: Route[] = ['cheatsheet', 'start', 'idioms', 'learn', 'lesson', 'saved', 'compare', 'git', 'auth', 'skills', 'gcp', 'aws', 'azure', 'sap', 'infor', 'integration', 'blueprints', 'agentic', 'agents', 'glossary', 'privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']
const DEFAULT_ROUTE: Route = 'cheatsheet'
const LEGAL_ROUTES: Route[] = ['privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']

/**
 * The page a route is shown on. The legal routes are items of one page, so
 * moving between them changes the open item and does not start a new page.
 */
export const pageOf = (route: Route): string => (LEGAL_ROUTES.includes(route) ? 'legal' : route)

const NAVIGATE = 'pyclan:navigate'

/** The decoded parts of the current path: "/gcp/simulator" gives ["gcp", "simulator"]. */
export function pathParts(): string[] {
  return window.location.pathname
    .split('/')
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part)
      } catch {
        return part // A malformed escape in a hand-typed address.
      }
    })
}

/** Opens a page of the site, such as "/gcp/simulator", without reloading. */
export function navigate(to: string, { replace = false } = {}) {
  const url = new URL(to, window.location.origin)
  if (url.href === window.location.href) return
  if (replace) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
  window.dispatchEvent(new Event(NAVIGATE))
}

/** Runs the callback after every page change, including Back and Forward. Returns the clean-up. */
export function onNavigate(callback: () => void): () => void {
  window.addEventListener(NAVIGATE, callback)
  window.addEventListener('popstate', callback)
  return () => {
    window.removeEventListener(NAVIGATE, callback)
    window.removeEventListener('popstate', callback)
  }
}

/**
 * Addresses used to look like "/#/gcp/simulator", and the Learn page was at
 * "/courses". Old links and bookmarks move to "/gcp/simulator" and "/learn".
 */
function upgradeOldAddress() {
  const { hash, pathname, search } = window.location
  const old = hash.startsWith('#/')
  const path = old ? `/${hash.replace(/^#\/+/, '')}` : pathname
  const current = path.replace(/^\/courses\/?$/, '/learn')
  if (old || current !== pathname) window.history.replaceState(null, '', `${current}${search}`)
}

/** Lets ordinary links change page without a reload. New-tab clicks, downloads and other sites are left alone. */
function onLinkClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target instanceof Element ? e.target.closest('a') : null
  if (!link || !link.hasAttribute('href') || link.target || link.hasAttribute('download')) return
  const url = new URL(link.href)
  if (url.protocol !== window.location.protocol || url.host !== window.location.host) return
  // In-page anchors such as "#main" scroll normally.
  if (url.hash) return
  const first = url.pathname.split('/')[1]
  if (first !== '' && !(ROUTES as string[]).includes(first)) return
  e.preventDefault()
  navigate(url.href)
}

/** Call once, before the first render, so that pages only ever see new-style addresses. */
export function startRouter() {
  upgradeOldAddress()
  window.addEventListener('popstate', upgradeOldAddress)
  document.addEventListener('click', onLinkClick)
}

export function currentRoute(): Route {
  const [first, second] = pathParts()
  // /learn/<slug> is a course and /learn/<area>/<item> a lesson; /learn alone lists every course and topic.
  if (first === 'learn') return second ? 'lesson' : 'learn'
  // While saving is switched off, old /saved links land on the Learn page.
  if (first === 'saved' && !FEATURES.savedCourses) return 'learn'
  return (ROUTES as string[]).includes(first) ? (first as Route) : DEFAULT_ROUTE
}

/** The one address search engines should list for the current page. */
export function canonicalPath(): string {
  const parts = pathParts()
  const route = currentRoute()
  if (route === 'learn') return '/learn'
  // The cheat sheet is the home page, and unknown addresses show it too.
  if (route === DEFAULT_ROUTE && (parts[0] !== DEFAULT_ROUTE || parts.length === 1)) return '/'
  // The Learn tab is what an explorer opens on, so both addresses show the same page.
  if (parts.length === 2 && parts[1] === 'learn') return `/${route}`
  // A lesson says in steps what a page of its own area explains in full, so that page is the one to list.
  if (route === 'lesson' && parts.length > 2) {
    const [, area, item] = parts
    if (area === 'sap' || area === 'infor') return `/${area}`
    return `/${(area === 'git' ? [area, item] : [area, 'learn', item]).map(encodeURIComponent).join('/')}`
  }
  // The parts of a topic or use case are tabs of one page, which already holds them all.
  if (route === 'agentic') parts.splice(3)
  // The score and the levels are parts of the learning path page.
  if (route === 'start' && (parts[1] === 'score' || parts[1] === 'levels')) return '/start'
  return `/${parts.map(encodeURIComponent).join('/')}`
}

/** Where a link to a section should point. The cheat sheet is the home page, so it has one address: "/". */
export const routeHref = (route: Route) => (route === DEFAULT_ROUTE ? '/' : `/${route}`)

const readPath = () => window.location.pathname

/** The current path, updated on every page change. */
export function usePath(): string {
  return useSyncExternalStore(onNavigate, readPath, readPath)
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(currentRoute)

  useEffect(
    () =>
      onNavigate(() => {
        setRoute((current) => {
          const next = currentRoute()
          // A new page starts at the top; moving within a page keeps its scroll.
          if (pageOf(next) !== pageOf(current)) window.scrollTo({ top: 0 })
          return next
        })
      }),
    [],
  )

  return route
}
