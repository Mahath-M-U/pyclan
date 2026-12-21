import { useMemo, useState } from 'react'
import { categories, courses } from '../data/courses'
import type { CategoryId, Course } from '../data/courses'
import { lengthOptions } from '../data/filters'
import type { CategoryFilter, LengthFilter, LevelFilter } from '../data/filters'
import { CodeLine } from './CodeLine'
import { CourseCard } from './CourseCard'

type SortOrder = 'recommended' | 'shortest' | 'title'

interface CoursesViewProps {
  savedOnly: boolean
  query: string
  onClearQuery: () => void
  saved: Set<string>
  onToggleSave: (slug: string) => void
}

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

export function CoursesView({ savedOnly, query, onClearQuery, saved, onToggleSave }: CoursesViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [length, setLength] = useState<LengthFilter>('any')
  const [sort, setSort] = useState<SortOrder>('recommended')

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

  const hasFilters = query.trim() !== '' || category !== 'all' || level !== 'all' || length !== 'any'
  const resetFilters = () => {
    onClearQuery()
    setCategory('all')
    setLevel('all')
    setLength('any')
  }
  // Changing this key remounts the grid so cards replay their entrance.
  // Saving a card is left out on purpose, so the grid doesn't flash on every save.
  const gridKey = `${savedOnly}|${category}|${level}|${length}|${sort}|${query.trim().toLowerCase()}`
  const savedIsEmpty = savedOnly && saved.size === 0

  return (
    <div className="courses" id="catalogue">
      {!savedOnly && !hasFilters && (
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
              {firstCourse.lessons} short lessons, about {firstCourse.minutes} minutes. You write and run
              your first program in the first lesson.
            </p>
          </div>
          <a className="button button-primary" href={`#/learn/${firstCourse.slug}`}>
            Start the course
          </a>
        </section>
      )}

      <header className="page-head">
        <div>
          <p className="eyebrow">{savedOnly ? 'Your library' : 'Course library'}</p>
          <h1>{savedOnly ? 'Saved courses' : 'All courses'}</h1>
          <p className="result-count" aria-live="polite">
            {visibleCourses.length} of {savedOnly ? saved.size : courses.length} courses
          </p>
        </div>
      </header>

      <div className="chip-row" role="group" aria-label="Filter by topic">
        <button type="button" className="chip" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
          All topics <span className="chip-count">{courses.length}</span>
        </button>
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            data-category={item.id}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            <i className="chip-swatch" aria-hidden="true" />
            {item.label} <span className="chip-count">{categoryCounts.get(item.id) ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="select">
          <span>Level</span>
          <select value={level} onChange={(event) => setLevel(event.target.value as LevelFilter)}>
            <option value="all">Any level</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>
        <label className="select">
          <span>Length</span>
          <select value={length} onChange={(event) => setLength(event.target.value as LengthFilter)}>
            {lengthOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="select">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
            <option value="recommended">Curriculum order</option>
            <option value="shortest">Shortest first</option>
            <option value="title">Title, A to Z</option>
          </select>
        </label>
        {hasFilters && (
          <button type="button" className="text-button" onClick={resetFilters}>
            Reset filters
          </button>
        )}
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
              onToggleSave={onToggleSave}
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
          {savedIsEmpty ? (
            <a className="button button-outline" href="#/courses">
              Browse all courses
            </a>
          ) : (
            <button type="button" className="button button-outline" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}
