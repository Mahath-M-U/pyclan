import { useEffect, useRef, useState } from 'react'

interface SiteHeaderProps {
  query: string
  onQueryChange: (value: string) => void
  view: 'all' | 'saved'
  onViewChange: (view: 'all' | 'saved') => void
  savedCount: number
}

export function SiteHeader({
  query,
  onQueryChange,
  view,
  onViewChange,
  savedCount,
}: SiteHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  // Give the sticky bar a shadow only once content scrolls under it.
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // "/" focuses search, a common shortcut on catalogue sites.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (event.key === '/' && !isTyping) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className={`topbar${isScrolled ? ' is-scrolled' : ''}`}>
      <div className="topbar-inner">
        <a className="brand" href="#" aria-label="PyClan home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>pyclan</span>
        </a>

        <nav className="topnav" aria-label="Main navigation">
          <button
            type="button"
            className="topnav-link"
            aria-current={view === 'all' ? 'page' : undefined}
            onClick={() => onViewChange('all')}
          >
            Explore
          </button>
          <button
            type="button"
            className="topnav-link"
            aria-current={view === 'saved' ? 'page' : undefined}
            onClick={() => onViewChange('saved')}
          >
            Saved
            {savedCount > 0 && (
              <span className="topnav-count" key={savedCount}>
                {savedCount}
              </span>
            )}
          </button>
          <a className="topnav-link" href="#about">
            About
          </a>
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
            placeholder="Search courses"
            autoComplete="off"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          <kbd className="search-kbd" aria-hidden="true">
            /
          </kbd>
        </div>

        <a className="button button-primary topbar-cta" href="#/learn/hello-python">
          Start learning
        </a>
      </div>
    </header>
  )
}
