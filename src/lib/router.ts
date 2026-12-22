import { useEffect, useState, useSyncExternalStore } from 'react'
import { FEATURES } from '../config/features'

export type Route =
  | 'cheatsheet'
  | 'start'
  | 'idioms'
  | 'courses'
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

const ROUTES: Route[] = ['cheatsheet', 'start', 'idioms', 'courses', 'lesson', 'saved', 'compare', 'git', 'auth', 'skills', 'gcp', 'aws', 'azure', 'sap', 'infor', 'integration', 'blueprints', 'agentic', 'agents', 'glossary', 'privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']
const DEFAULT_ROUTE: Route = 'cheatsheet'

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

/** Addresses used to look like "/#/gcp/simulator". Old links and bookmarks move to "/gcp/simulator". */
function upgradeOldAddress() {
  const { hash, search } = window.location
  if (!hash.startsWith('#/')) return
  window.history.replaceState(null, '', `/${hash.replace(/^#\/+/, '')}${search}`)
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
  if (first !== '' && first !== 'learn' && !(ROUTES as string[]).includes(first)) return
  e.preventDefault()
  navigate(url.href)
}

/** Call once, before the first render, so that pages only ever see new-style addresses. */
export function startRouter() {
  upgradeOldAddress()
  window.addEventListener('popstate', upgradeOldAddress)
  document.addEventListener('click', onLinkClick)
}

function currentRoute(): Route {
  const [first, second] = pathParts()
  // /learn/<slug> is a course page; /learn alone is the catalogue.
  if (first === 'learn') return second ? 'lesson' : 'courses'
  // While saving is switched off, old /saved links land on the catalogue.
  if (first === 'saved' && !FEATURES.savedCourses) return 'courses'
  return (ROUTES as string[]).includes(first) ? (first as Route) : DEFAULT_ROUTE
}

/** The one address search engines should list for the current page. */
export function canonicalPath(): string {
  const parts = pathParts()
  const route = currentRoute()
  if (route === 'courses') return '/courses'
  // The cheat sheet is the home page, and unknown addresses show it too.
  if (route === DEFAULT_ROUTE && (parts[0] !== DEFAULT_ROUTE || parts.length === 1)) return '/'
  return `/${parts.map(encodeURIComponent).join('/')}`
}

/** The current path, updated on every page change. */
export function usePath(): string {
  return useSyncExternalStore(onNavigate, () => window.location.pathname)
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(currentRoute)

  useEffect(
    () =>
      onNavigate(() => {
        setRoute((current) => {
          const next = currentRoute()
          // A new page starts at the top; moving within a page keeps its scroll.
          if (next !== current) window.scrollTo({ top: 0 })
          return next
        })
      }),
    [],
  )

  return route
}
