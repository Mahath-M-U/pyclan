import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { CourseCard } from './components/CourseCard'
import { CodeLine } from './components/CodeLine'
import { FilterRail } from './components/FilterRail'
import type { CategoryFilter, LengthFilter, LevelFilter } from './data/filters'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { categories, courses } from './data/courses'
import type { CategoryId, Course } from './data/courses'

type SortOrder = 'recommended' | 'shortest' | 'title'

const SAVED_KEY = 'pyclan:saved'
const firstCourse = courses[0]

const categoryLabels = new Map(categories.map((category) => [category.id, category.label]))
// Catalogue numbers follow the curriculum order, not the current sort,
// so a course keeps the same number wherever it appears.
const catalogueNumbers = new Map(courses.map((course, index) => [course.slug, index + 1]))
const categoryCounts = courses.reduce((counts, course) => {
  counts.set(course.category, (counts.get(course.category) ?? 0) + 1)
  return counts
}, new Map<CategoryId, number>())

function matchesLength(course: Course, length: LengthFilter) {
  if (length === 'short') return course.minutes < 30
  if (length === 'medium') return course.minutes >= 30 && course.minutes <= 45
  if (length === 'long') return course.minutes > 45
  return true
}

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
  const [length, setLength] = useState<LengthFilter>('any')
  const [sort, setSort] = useState<SortOrder>('recommended')
  const [savedOnly, setSavedOnly] = useState(false)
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

  const resetFilters = () => {
    setQuery('')
    setCategory('all')
    setLevel('all')
    setLength('any')
    setSavedOnly(false)
  }

  // Footer links jump back to the catalogue with one filter applied.
  const showOnly = (apply: () => void) => {
    resetFilters()
    apply()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const visibleCourses = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = courses.filter((course) => {
      if (savedOnly && !saved.has(course.slug)) return false
      if (category !== 'all' && course.category !== category) return false
      if (level !== 'all' && course.level !== level) return false
      if (!matchesLength(course, length)) return false
      if (!needle) return true
      return (
        course.title.toLowerCase().includes(needle) ||
        course.summary.toLowerCase().includes(needle) ||
        (categoryLabels.get(course.category) ?? '').toLowerCase().includes(needle) ||
        course.snippet.some((line) => line.toLowerCase().includes(needle))
      )
    })

    if (sort === 'shortest') return [...filtered].sort((a, b) => a.minutes - b.minutes)
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title))
    return filtered
  }, [query, category, level, length, sort, savedOnly, saved])

  const hasFilters =
    query.trim() !== '' || category !== 'all' || level !== 'all' || length !== 'any' || savedOnly
  // Changing this key remounts the grid so cards replay their entrance.
  // Saving a card is left out on purpose, so the grid doesn't flash on every save.
  const gridKey = `${savedOnly}|${category}|${level}|${length}|${sort}|${query.trim().toLowerCase()}`
  const heading = savedOnly
    ? 'Saved courses'
    : category === 'all'
      ? 'All courses'
      : (categoryLabels.get(category) ?? 'Courses')
  const savedIsEmpty = savedOnly && saved.size === 0

  return (
    <div className="app">
      <a className="skip-link" href="#catalogue">
        Skip to courses
      </a>

      <SiteHeader
        query={query}
        onQueryChange={setQuery}
        savedOnly={savedOnly}
        onSavedOnlyChange={setSavedOnly}
        savedCount={saved.size}
      />

      <div className="shell">
        <FilterRail
          categories={categories}
          categoryCounts={categoryCounts}
          totalCount={courses.length}
          category={category}
          onCategoryChange={setCategory}
          level={level}
          onLevelChange={setLevel}
          length={length}
          onLengthChange={setLength}
          hasFilters={hasFilters}
          onReset={resetFilters}
        />

        <main className="catalogue" id="catalogue">
          {!hasFilters && (
            <section className="start-here" aria-labelledby="start-here-title">
              <pre className="start-here-code" aria-hidden="true">
                <CodeLine line={firstCourse.snippet[0]} />
                <CodeLine line={firstCourse.snippet[1] ?? ''} />
                <code className="start-here-output">Hello, friend!</code>
              </pre>
              <div className="start-here-text">
                <p className="start-here-label">New to Python?</p>
                <h2 id="start-here-title">Start with {firstCourse.title}</h2>
                <p>
                  {firstCourse.lessons} short lessons, about {firstCourse.minutes} minutes. You write and
                  run your first program in the first lesson.
                </p>
              </div>
              <a className="button button-accent" href={`#/learn/${firstCourse.slug}`}>
                Start the course
              </a>
            </section>
          )}

          <div className="catalogue-head">
            <div>
              <h1>{heading}</h1>
              <p className="result-count" aria-live="polite">
                {visibleCourses.length} of {courses.length} courses
              </p>
            </div>
            <label className="sort">
              <span>Sort by</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
                <option value="recommended">Curriculum order</option>
                <option value="shortest">Shortest first</option>
                <option value="title">Title, A to Z</option>
              </select>
            </label>
          </div>

          {visibleCourses.length > 0 ? (
            <div className="course-grid" key={gridKey}>
              {visibleCourses.map((course, index) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  catalogueNumber={catalogueNumbers.get(course.slug) ?? 0}
                  categoryLabel={categoryLabels.get(course.category) ?? ''}
                  index={index}
                  isSaved={saved.has(course.slug)}
                  onToggleSave={toggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <pre className="empty-code" aria-hidden="true">
                <CodeLine line=">>> len(results)" />
                <code>0</code>
              </pre>
              <h2>{savedIsEmpty ? 'Nothing saved yet' : 'No courses match those filters'}</h2>
              <p>
                {savedIsEmpty
                  ? 'Use the bookmark on any course to keep it here.'
                  : 'Try another topic, level or length, or reset the filters.'}
              </p>
              <button type="button" className="button button-outline" onClick={resetFilters}>
                {savedIsEmpty ? 'Browse all courses' : 'Reset filters'}
              </button>
            </div>
          )}
        </main>
      </div>

      <SiteFooter
        categories={categories}
        onCategoryPick={(id) => showOnly(() => setCategory(id))}
        onLevelPick={(value) => showOnly(() => setLevel(value))}
        onShowSaved={() => showOnly(() => setSavedOnly(true))}
      />
    </div>
  )
}

export default App
