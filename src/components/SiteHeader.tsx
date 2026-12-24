import { useEffect, useRef } from 'react'
import { Database } from 'lucide-react'
import type { Theme } from '../lib/theme'
import type { Route } from '../lib/router'
import { FEATURES } from '../config/features'
import { isLearnRoute } from '../config/sections'
import { BrandMark } from './BrandMark'
import { ShortcutsHelp } from './ShortcutsHelp'
import { LIMITS, cleanQuery } from '../lib/input'

interface SiteHeaderProps {
  route: Route
  savedCount: number
  query: string
  onQueryChange: (value: string) => void
  /** Search is hidden on pages with nothing to search, such as legal pages. */
  searchPlaceholder: string | null
  theme: Theme
  onToggleTheme: () => void
  /** Opens "Your data": what is kept in this browser. */
  onOpenData: () => void
}

export function SiteHeader({
  route,
  savedCount,
  query,
  onQueryChange,
  searchPlaceholder,
  theme,
  onToggleTheme,
  onOpenData,
}: SiteHeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null)

  // "/" focuses search, the convention on GitHub, MDN and most catalogues.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      if (event.key === '/' && !isTyping && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="masthead">
      <a className="brand" href="/learn" aria-label="PyClan, all topics">
        {/* The landing page shows the crest larger, above its headline. */}
        {route !== 'home' && <BrandMark />}
        <span className="brand-word">PyClan</span>
      </a>

      <nav className="masthead-nav" aria-label="Main">
        <a className="masthead-link" href="/learn" aria-current={isLearnRoute(route) ? 'page' : undefined}>
          Learn
        </a>
        {route === 'home' && <a className="masthead-link" href="/cheatsheet">Cheat sheet</a>}
        <a className="masthead-link" href="/skills" aria-current={route === 'skills' ? 'page' : undefined}>
          Skills
        </a>
        <a className="masthead-link" href="/agents" aria-current={route === 'agents' ? 'page' : undefined}>
          Agents
        </a>
        <a className="masthead-link" href="/glossary" aria-current={route === 'glossary' ? 'page' : undefined}>
          Glossary
        </a>
        <a className="masthead-link" href="/compare" aria-current={route === 'compare' ? 'page' : undefined}>
          Compare
        </a>
        {FEATURES.savedCourses && (
          <a className="masthead-link" href="/saved" aria-current={route === 'saved' ? 'page' : undefined}>
            Saved
            <span className="masthead-count" key={savedCount}>
              {savedCount}
            </span>
          </a>
        )}
      </nav>

      {searchPlaceholder ? (
        <div className="search">
          <svg className="search-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" />
            <path d="m13.2 13.2 3.3 3.3" />
          </svg>
          <label className="visually-hidden" htmlFor="site-search">
            {searchPlaceholder}
          </label>
          <input
            ref={searchRef}
            id="site-search"
            type="search"
            placeholder={searchPlaceholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            maxLength={LIMITS.query}
            onChange={(event) => onQueryChange(cleanQuery(event.target.value))}
          />
          <kbd className="search-kbd" aria-hidden="true">
            /
          </kbd>
        </div>
      ) : (
        <span className="search-spacer" />
      )}

      <a className="masthead-cta" href="/learning-path">
        Learning path
      </a>

      <button type="button" className="theme-toggle" onClick={onOpenData} aria-label="Your data" aria-haspopup="dialog" title="Your data">
        <Database size={18} aria-hidden="true" />
      </button>

      <ShortcutsHelp onToggleTheme={onToggleTheme} />

      <button
        type="button"
        className="theme-toggle"
        onClick={onToggleTheme}
        aria-label={`Switch to ${nextTheme} theme`}
        title={`Switch to ${nextTheme} theme`}
      >
        <svg className="theme-icon theme-icon-sun" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M4.2 15.8l1.7-1.7M14.1 5.9l1.7-1.7" />
        </svg>
        <svg className="theme-icon theme-icon-moon" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M16.5 12.3A6.8 6.8 0 0 1 7.7 3.5a6.8 6.8 0 1 0 8.8 8.8Z" />
        </svg>
      </button>
    </header>
  )
}
