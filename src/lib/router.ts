import { useEffect, useState, useSyncExternalStore } from 'react'
import { FEATURES } from '../config/features'
import { goToPlace, keepPlace, placeOf, startScrollPlace } from './scrollPlace'

export type Route =
  | 'home'
  | 'cheatsheet'
  | 'learning-path'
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

const ROUTES: Route[] = ['cheatsheet', 'learning-path', 'idioms', 'learn', 'lesson', 'saved', 'compare', 'git', 'auth', 'skills', 'gcp', 'aws', 'azure', 'sap', 'infor', 'integration', 'blueprints', 'agentic', 'agents', 'glossary', 'privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']
const DEFAULT_ROUTE: Route = 'cheatsheet'
const LEGAL_ROUTES: Route[] = ['privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']

/**
 * The page a route is shown on. The legal routes are items of one page, so
 * moving between them changes the open item and does not start a new page.
 */
export const pageOf = (route: Route): string => (LEGAL_ROUTES.includes(route) ? 'legal' : route)

const NAVIGATE = 'pyclan:navigate'

/** The decoded parts of a path, the current one by default: "/gcp/simulator" gives ["gcp", "simulator"]. */
export function pathParts(path = window.location.pathname): string[] {
  return path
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

/** The address on screen before the latest page change. */
let shown = { path: '', page: '' }

/**
 * Puts the scroll where it belongs after a page change. Back and Forward return
 * to where the reader was, and so does any link to a page of the learning path.
 * Every other new page starts at its top; moving within a page keeps its scroll.
 */
function placeScroll(back: boolean) {
  const before = shown
  const path = window.location.pathname
  shown = { path, page: pageOf(currentRoute()) }
  const inPath = shown.page === 'learning-path'
  if (path === before.path || (shown.page === before.page && !inPath)) return
  goToPlace(back || inPath ? placeOf(path) : 0)
}

/** Opens a page of the site, such as "/gcp/simulator", without reloading. */
export function navigate(to: string, { replace = false } = {}) {
  const url = new URL(to, window.location.origin)
  if (url.href === window.location.href) return
  keepPlace()
  if (replace) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
  window.dispatchEvent(new Event(NAVIGATE))
  placeScroll(false)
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
 * "/courses" and the learning path at "/start". Old links and bookmarks move to the new addresses.
 */
function upgradeOldAddress() {
  const { hash, pathname, search } = window.location
  const old = hash.startsWith('#/')
  const path = old ? `/${hash.replace(/^#\/+/, '')}` : pathname
  const current = path.replace(/^\/courses\/?$/, '/learn').replace(/^\/start(?=\/|$)/, '/learning-path').replace(/^(\/learning-path)\/(score|levels)\/?$/, '$1')
  if (old || current !== pathname) window.history.replaceState(null, '', `${current}${search}`)
}

/** Lets ordinary links change page without a reload. New-tab clicks, downloads and other sites are left alone. */
function onLinkClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target instanceof Element ? e.target.closest('a') : null
  if (!link || !link.hasAttribute('href') || link.target || link.hasAttribute('download')) return
  const url = new URL(link.href)
  if (url.protocol !== window.location.protocol || url.host !== window.location.host) return
  // In-page anchors such as "#main" scroll normally. An anchor on another page opens that page, which finds the anchor itself.
  if (url.hash && url.pathname === window.location.pathname) return
  const first = url.pathname.split('/')[1]
  if (first !== '' && !(ROUTES as string[]).includes(first)) return
  e.preventDefault()
  const from = { first: window.location.pathname.split('/')[1], page: pageOf(currentRoute()) }
  // The logo or a menu link to the page that is already open goes to its top. Links inside the page keep the place.
  const again = url.pathname === window.location.pathname && !link.closest('main')
  navigate(url.href)
  // The legal pages share one page but have addresses of their own, so a link to one opens at its top.
  if (again || (first !== from.first && pageOf(currentRoute()) === from.page)) goToPlace(0)
}

/** Call once, before the first render, so that pages only ever see new-style addresses. */
export function startRouter() {
  upgradeOldAddress()
  shown = { path: window.location.pathname, page: pageOf(currentRoute()) }
  startScrollPlace()
  window.addEventListener('popstate', () => {
    keepPlace()
    upgradeOldAddress()
    placeScroll(true)
  })
  document.addEventListener('click', onLinkClick)
}

export function currentRoute(path?: string): Route {
  const [first, second] = pathParts(path)
  if (!first) return 'home'
  // /learn/<slug> is a course and /learn/<area>/<item> a lesson; /learn alone lists every course and topic.
  if (first === 'learn') return second ? 'lesson' : 'learn'
  // While saving is switched off, old /saved links land on the Learn page.
  if (first === 'saved' && !FEATURES.savedCourses) return 'learn'
  return (ROUTES as string[]).includes(first) ? (first as Route) : DEFAULT_ROUTE
}

/** The one address search engines should list for the current page. */
export function canonicalPath(path?: string): string {
  const parts = pathParts(path)
  const route = currentRoute(path)
  if (route === 'home') return '/'
  if (route === 'learn') return '/learn'
  // Unknown addresses still show the cheat sheet.
  if (route === DEFAULT_ROUTE && parts[0] !== DEFAULT_ROUTE) return '/cheatsheet'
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
  // Its first tab is the page itself, and what is picked inside a tab is not a page.
  if (route === 'compare') {
    if (parts[1] === 'all') parts.splice(1)
    if (parts[1] === 'within') parts.splice(2)
  }
  if (route === 'integration') {
    if (parts[1] === 'connect' || parts[1] === 'simulator') parts.splice(1)
    if (parts[1] === 'styles' && (parts[2] === 'match' || parts[2] === 'compare')) parts.splice(2)
  }
  // The stages of a module are steps through one page, which already holds them all.
  if (route === 'learning-path') parts.splice(2)
  return `/${parts.map(encodeURIComponent).join('/')}`
}

/** Where a link to a section should point. */
export const routeHref = (route: Route) => (route === 'home' ? '/' : `/${route}`)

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
        setRoute(currentRoute())
      }),
    [],
  )

  return route
}
