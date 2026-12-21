import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { CourseCard } from './components/CourseCard'
import { SiteHeader } from './components/SiteHeader'
import { categories, courses } from './data/courses'
import type { CategoryId, Level } from './data/courses'

type CategoryFilter = 'all' | CategoryId
type LevelFilter = 'all' | Level
type SortOrder = 'recommended' | 'shortest' | 'title'
type View = 'all' | 'saved'

const levels: Level[] = ['Beginner', 'Intermediate', 'Advanced']
const SAVED_KEY = 'pyclan:saved'

const categoryLabels = new Map(categories.map((category) => [category.id, category.label]))
const totalLessons = courses.reduce((sum, course) => sum + course.lessons, 0)

function readSaved(): Set<string> {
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
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [sort, setSort] = useState<SortOrder>('recommended')
  const [view, setView] = useState<View>('all')
  const [saved, setSaved] = useState<Set<string>>(readSaved)

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]))
    } catch {
      // Storage can be unavailable; saving is a nice-to-have, not critical.
    }
  }, [saved])

  const toggleSave = (slug: string) => {
    setSaved((current) => {
      const next = new Set(current)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  const clearFilters = () => {
    setQuery('')
    setCategory('all')
    setLevel('all')
    setView('all')
  }

  const categoryCounts = useMemo(() => {
    const counts = new Map<CategoryId, number>()
    for (const course of courses) {
      counts.set(course.category, (counts.get(course.category) ?? 0) + 1)
    }
    return counts
  }, [])

  const visibleCourses = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = courses.filter((course) => {
      if (view === 'saved' && !saved.has(course.slug)) return false
      if (category !== 'all' && course.category !== category) return false
      if (level !== 'all' && course.level !== level) return false
      if (!needle) return true
      return (
        course.title.toLowerCase().includes(needle) ||
        course.summary.toLowerCase().includes(needle) ||
        course.snippet.some((line) => line.toLowerCase().includes(needle))
      )
    })

    if (sort === 'shortest') return [...filtered].sort((a, b) => a.minutes - b.minutes)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [query, category, level, sort, view, saved])

  // Changing this key remounts the grid so cards replay their entrance.
  // Saving a card is left out on purpose, so the grid doesn't flash on every save.
  const gridKey = `${view}|${category}|${level}|${sort}|${query.trim().toLowerCase()}`
  const hasFilters =
    query.trim() !== '' || category !== 'all' || level !== 'all' || view !== 'all'
  const savedIsEmpty = view === 'saved' && saved.size === 0

  return (
    <div className="app">
      <a className="skip-link" href="#courses">
        Skip to courses
      </a>

      <SiteHeader
        query={query}
        onQueryChange={setQuery}
        view={view}
        onViewChange={setView}
        savedCount={saved.size}
      />

      <main className="page">
        <section className="intro" aria-labelledby="intro-title">
          <div>
            <p className="eyebrow">Course library</p>
            <h1 id="intro-title">
              {view === 'saved' ? 'Your saved courses' : 'Learn Python, one small course at a time.'}
            </h1>
          </div>
          <dl className="intro-stats">
            <div>
              <dt>Courses</dt>
              <dd>{courses.length}</dd>
            </div>
            <div>
              <dt>Lessons</dt>
              <dd>{totalLessons}</dd>
            </div>
            <div>
              <dt>Levels</dt>
              <dd>{levels.length}</dd>
            </div>
          </dl>
        </section>

        <div className="category-bar" role="group" aria-label="Filter by topic">
          <button
            type="button"
            className="chip"
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
          >
            All topics <span className="chip-count">{courses.length}</span>
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chip"
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.label} <span className="chip-count">{categoryCounts.get(item.id) ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="segmented" role="group" aria-label="Filter by level">
            {(['all', ...levels] as LevelFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={level === item}
                onClick={() => setLevel(item)}
              >
                {item === 'all' ? 'Any level' : item}
              </button>
            ))}
          </div>

          <div className="toolbar-end">
            <p className="result-count" aria-live="polite">
              {visibleCourses.length} {visibleCourses.length === 1 ? 'course' : 'courses'}
            </p>
            <label className="sort">
              <span>Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
                <option value="recommended">Recommended</option>
                <option value="shortest">Shortest first</option>
                <option value="title">A to Z</option>
              </select>
            </label>
          </div>
        </div>

        <section id="courses" aria-label="Courses">
          {visibleCourses.length > 0 ? (
            <div className="course-grid" key={gridKey}>
              {visibleCourses.map((course, index) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  categoryLabel={categoryLabels.get(course.category) ?? ''}
                  index={index}
                  isSaved={saved.has(course.slug)}
                  onToggleSave={toggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-code" aria-hidden="true">
                <code>&gt;&gt;&gt; len(results)</code>
                <code>0</code>
              </p>
              <h2>{savedIsEmpty ? 'Nothing saved yet' : 'No courses match those filters'}</h2>
              <p>
                {savedIsEmpty
                  ? 'Use the bookmark on any course to keep it here.'
                  : 'Try another topic or level, or clear the filters.'}
              </p>
              {hasFilters && (
                <button type="button" className="button button-secondary" onClick={clearFilters}>
                  {savedIsEmpty ? 'Browse all courses' : 'Clear filters'}
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer" id="about">
        <div className="footer-inner">
          <a className="brand" href="#" aria-label="PyClan home">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
            </span>
            <span>pyclan</span>
          </a>
          <p>A welcoming place to learn Python, one small win at a time. No experience needed.</p>
        </div>
      </footer>
    </div>
  )
}

export default App
