import type { CSSProperties } from 'react'
import { courseHref } from '../data/courses'
import type { Course } from '../data/courses'
import { FEATURES } from '../config/features'
import { CodeLine } from './CodeLine'

interface CourseCardProps {
  course: Course
  catalogueNumber: number
  categoryLabel: string
  index: number
  isSaved: boolean
  onToggleSave: (slug: string) => void
}

const levelSteps: Record<Course['level'], number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
}

export function CourseCard({
  course,
  catalogueNumber,
  categoryLabel,
  index,
  isSaved,
  onToggleSave,
}: CourseCardProps) {
  const titleId = `course-${course.slug}`
  const steps = levelSteps[course.level]

  return (
    <article
      className="course-card"
      data-category={course.category}
      aria-labelledby={titleId}
      // Drives the staggered entrance; capped so long grids don't lag.
      style={{ '--i': Math.min(index, 10) } as CSSProperties}
    >
      <div className="editor" aria-hidden="true">
        <div className="editor-tab">
          <span className="editor-dot" />
          <span className="editor-file">{course.slug.replaceAll('-', '_')}.py</span>
          <span className="editor-number">{String(catalogueNumber).padStart(2, '0')}</span>
        </div>
        <pre className="editor-code">
          {course.snippet.map((line, lineIndex) => (
            <span className="editor-line" key={lineIndex}>
              <span className="editor-gutter">{lineIndex + 1}</span>
              <CodeLine line={line} />
            </span>
          ))}
          <span className="editor-line">
            <span className="editor-gutter">{course.snippet.length + 1}</span>
            <span className="editor-caret" />
          </span>
        </pre>
      </div>

      <div className="card-body">
        <div className="card-kicker">
          <span className="card-topic">{categoryLabel}</span>
          {course.isNew && <span className="card-new">New</span>}
        </div>

        <h3 id={titleId} className="card-title">
          {/* Stretched link: the whole card is clickable, but only this
              element is a link, so the save button stays a real button. */}
          <a className="card-link" href={courseHref(course.slug)}>
            {course.title}
          </a>
        </h3>
        <p className="card-summary">{course.summary}</p>

        <dl className="card-facts">
          <div>
            <dt>Level</dt>
            <dd className="level">
              <span className="level-meter" data-steps={steps} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {course.level}
            </dd>
          </div>
          <div>
            <dt>Lessons</dt>
            <dd>{course.lessons}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{course.minutes} min</dd>
          </div>
        </dl>
      </div>

      {FEATURES.savedCourses && (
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
      )}
    </article>
  )
}
