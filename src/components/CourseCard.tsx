import type { CSSProperties } from 'react'
import type { Course } from '../data/courses'

interface CourseCardProps {
  course: Course
  categoryLabel: string
  index: number
  isSaved: boolean
  onToggleSave: (slug: string) => void
}

const levelClass: Record<Course['level'], string> = {
  Beginner: 'level-beginner',
  Intermediate: 'level-intermediate',
  Advanced: 'level-advanced',
}

export function CourseCard({
  course,
  categoryLabel,
  index,
  isSaved,
  onToggleSave,
}: CourseCardProps) {
  const titleId = `course-${course.slug}`

  return (
    <article
      className="course-card"
      data-category={course.category}
      aria-labelledby={titleId}
      // Drives the staggered entrance; capped so long grids don't lag.
      style={{ '--i': Math.min(index, 8) } as CSSProperties}
    >
      <div className="card-cover" aria-hidden="true">
        <span className="cover-file">{course.slug.replaceAll('-', '_')}.py</span>
        <pre>
          {course.snippet.map((line, lineIndex) => (
            <code key={lineIndex}>{line}</code>
          ))}
          <span className="cover-caret" />
        </pre>
      </div>

      <div className="card-body">
        <div className="card-tags">
          <span className="tag">{categoryLabel}</span>
          <span className={`level ${levelClass[course.level]}`}>{course.level}</span>
          {course.isNew && <span className="tag tag-new">New</span>}
        </div>

        <h3 id={titleId}>
          {/* Stretched link: the whole card is clickable, but only this
              element is a link, so the save button stays a real button. */}
          <a className="card-link" href={`#/learn/${course.slug}`}>
            {course.title}
          </a>
        </h3>
        <p className="card-summary">{course.summary}</p>

        <div className="card-footer">
          <span className="card-meta">
            {course.lessons} lessons <span aria-hidden="true">·</span> {course.minutes} min
          </span>
          <span className="card-start" aria-hidden="true">
            Start
            <svg viewBox="0 0 16 16">
              <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" />
            </svg>
          </span>
        </div>
      </div>

      <button
        type="button"
        className={`save-button${isSaved ? ' is-saved' : ''}`}
        aria-pressed={isSaved}
        aria-label={isSaved ? `Remove ${course.title} from saved` : `Save ${course.title}`}
        onClick={() => onToggleSave(course.slug)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5.5 3.5h9a1 1 0 0 1 1 1v12l-5.5-3.6-5.5 3.6v-12a1 1 0 0 1 1-1Z" />
        </svg>
      </button>
    </article>
  )
}
