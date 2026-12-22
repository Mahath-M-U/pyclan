import { useEffect, useState } from 'react'
import { FEATURES } from '../config/features'

export type Route =
  | 'cheatsheet'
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

const ROUTES: Route[] = ['cheatsheet', 'idioms', 'courses', 'lesson', 'saved', 'compare', 'git', 'auth', 'skills', 'gcp', 'aws', 'azure', 'sap', 'infor', 'integration', 'blueprints', 'agentic', 'agents', 'glossary', 'privacy', 'cookies', 'terms', 'copyright', 'trademarks', 'accessibility']
const DEFAULT_ROUTE: Route = 'cheatsheet'

/**
 * A minimal hash router. Only hashes that start with "#/" are routes, so
 * in-page anchors such as "#cs-strings" or "#catalogue" still scroll
 * normally without changing the view. "#/learn/<slug>" belongs to the
 * course catalogue until the lesson view exists.
 */
function parse(hash: string, current: Route): Route {
  if (hash === '' || hash === '#' || hash === '#/') return DEFAULT_ROUTE
  if (!hash.startsWith('#/')) return current
  const segment = hash.slice(2).split('/')[0]
  // #/learn/<slug> is a course page; #/learn alone is the catalogue.
  if (segment === 'learn') return hash.slice(2).split('/')[1] ? 'lesson' : 'courses'
  // While saving is switched off, old #/saved links land on the catalogue.
  if (segment === 'saved' && !FEATURES.savedCourses) return 'courses'
  return (ROUTES as string[]).includes(segment) ? (segment as Route) : DEFAULT_ROUTE
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash, DEFAULT_ROUTE))

  useEffect(() => {
    const onHashChange = () => {
      setRoute((current) => {
        const next = parse(window.location.hash, current)
        // A new page starts at the top; an in-page anchor keeps its scroll.
        if (next !== current) window.scrollTo({ top: 0 })
        return next
      })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return route
}
