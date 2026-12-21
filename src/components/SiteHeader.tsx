import { useEffect, useRef } from 'react'
import { BrandMark } from './BrandMark'

interface SiteHeaderProps {
  query: string
  onQueryChange: (value: string) => void
  savedOnly: boolean
  onSavedOnlyChange: (value: boolean) => void
  savedCount: number
}

export function SiteHeader({
  query,
  onQueryChange,
  savedOnly,
  onSavedOnlyChange,
  savedCount,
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

  return (
    <header className="masthead">
      <a className="brand" href="#" aria-label="PyClan home">
        <BrandMark />
        <span className="brand-word">pyclan</span>
      </a>

      <nav className="masthead-nav" aria-label="Main navigation">
        <button
          type="button"
          className="masthead-link"
          aria-current={!savedOnly ? 'page' : undefined}
          onClick={() => onSavedOnlyChange(false)}
        >
          Courses
        </button>
        <button
          type="button"
          className="masthead-link"
          aria-current={savedOnly ? 'page' : undefined}
          onClick={() => onSavedOnlyChange(true)}
        >
          Saved
          <span className="masthead-count" key={savedCount}>
            {savedCount}
          </span>
        </button>
      </nav>

      <div className="search">
        <svg className="search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13.2 13.2 3.3 3.3" />
        </svg>
        <label className="visually-hidden" htmlFor="course-search">
          Search courses
        </label>
        <input
          ref={searchRef}
          id="course-search"
          type="search"
          placeholder="Search courses, topics or code"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        <kbd className="search-kbd" aria-hidden="true">
          /
        </kbd>
      </div>

      <a className="masthead-cta" href="#/learn/hello-python">
        Start learning
      </a>
    </header>
  )
}
