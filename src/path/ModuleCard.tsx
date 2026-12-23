import type { CSSProperties } from 'react'
import { Check } from 'lucide-react'
import { CodeLine } from '../components/CodeLine'
import { lessonsFor } from './course'
import type { Level, PathModule } from './modules'
import { Bar } from './play/Bar'
import { finished, shareOf } from './progress'
import type { Journey } from './progress'

const LEVEL_STEPS: Record<Level, number> = { Foundation: 1, Practitioner: 2, Advanced: 3 }
const EXTENSION = { python: 'py', shell: 'sh' }

/** The dark window on top: the first lines of the module's example, or else its first ideas as a small graph. */
function Preview({ module, n }: { module: PathModule; n: number }) {
  const { example } = module
  const name = module.id.replace(/^[a-z]+-/, '').replaceAll('-', '_')
  const lines = example?.code.filter((line) => line.trim() && !line.startsWith('#')).slice(0, 2)
  return (
    <div className="editor" aria-hidden="true">
      <div className="editor-tab">
        <span className="editor-dot" />
        <span className="editor-file">
          {name}.{example ? EXTENSION[example.kind] : 'flow'}
        </span>
        <span className="editor-number">{String(n).padStart(2, '0')}</span>
      </div>
      {lines ? (
        <pre className="editor-code">
          {lines.map((line, i) => (
            <span className="editor-line" key={i}>
              <span className="editor-gutter">{example!.kind === 'shell' ? '$' : i + 1}</span>
              <CodeLine line={line} />
            </span>
          ))}
          <span className="editor-line">
            <span className="editor-gutter">{example!.kind === 'shell' ? '$' : lines.length + 1}</span>
            <span className="editor-caret" />
          </span>
        </pre>
      ) : (
        <div className="editor-code lp-graph">
          {module.terms.slice(0, 3).map((t) => (
            // A short form in brackets, such as (O2C), is left to the module page.
            <span key={t.term}>{t.term.replace(/ \(.*\)$/, '')}</span>
          ))}
        </div>
      )}
    </div>
  )
}

/** One module as a card like a course on the Learn page: what you can do after it, and how far you are. */
export function ModuleCard({ module, n, journey }: { module: PathModule; n: number; journey: Journey }) {
  const { progress, topics, next } = journey
  const lessons = lessonsFor(module.id, topics)
  const solved = lessons.filter((l) => finished(l, progress)).length
  const over = solved === lessons.length
  const here = next?.module === module.id
  const titleId = `module-${module.id}`
  return (
    <article className={`course-card lp-card${here ? ' is-next' : ''}${over ? ' is-over' : ''}`} aria-labelledby={titleId} style={{ '--i': Math.min(n - 1, 10) } as CSSProperties}>
      <Preview module={module} n={n} />
      <div className="card-body">
        <div className="card-kicker">
          <span className="card-topic">Module {n}</span>
          {here && <span className="card-new">Next</span>}
          {over && (
            <span className="lp-over">
              <Check size={14} strokeWidth={3} aria-hidden="true" />
              <span className="visually-hidden">Finished</span>
            </span>
          )}
        </div>
        <h3 id={titleId} className="card-title">
          {/* Stretched over the card, as on the Learn page. */}
          <a className="card-link" href={`/learning-path/${module.id}`}>
            {module.title}
          </a>
        </h3>
        <p className="card-summary">{module.goal}</p>
        <dl className="card-facts">
          <div>
            <dt>Level</dt>
            <dd className="level">
              <span className="level-meter" data-steps={LEVEL_STEPS[module.level]} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {module.level}
            </dd>
          </div>
          <div>
            <dt>Lessons</dt>
            <dd className="lp-done-of">
              {solved} of {lessons.length}
            </dd>
          </div>
          <div>
            <dt>Steps</dt>
            <dd>{lessons.reduce((sum, l) => sum + l.tasks.length, 0)}</dd>
          </div>
        </dl>
        <Bar share={shareOf(lessons, progress)} />
      </div>
    </article>
  )
}
