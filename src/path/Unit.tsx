import { PageLead } from '../components/PageLead'
import { moduleLead } from '../seo/leads'
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { PlatformIcon } from '../components/PlatformIcon'
import { ActiveMark } from '../motion/Motion'
import { hrefOf, lessonsFor, modulesFor, platformOf, trackOf } from './course'
import { TOPICS } from './modules'
import type { PathModule, Topic } from './modules'
import { PathMap } from './PathMap'
import type { Link } from './PathMap'
import { Bar } from './play/Bar'
import { finished, shareOf } from './progress'
import type { Journey, Progress } from './progress'
import type { PathEntry } from './tasks/types'
import { TrackTile } from './TopicIcon'

/** Every step of a lesson counts here, practice as well, as it does at the foot of the lesson. */
const status = (l: PathEntry, p: Progress) => {
  if (finished(l, p)) return 'Finished'
  const of = l.tasks.length
  const done = l.tasks.filter(([id]) => p.solved[l.id]?.includes(id)).length
  return done ? `${done} of ${of} steps` : `${of} ${of === 1 ? 'step' : 'steps'}`
}

/** A group of lessons joined in order. The lines meet each card at its number. */
function LessonCards({ lessons, all, next, progress }: { lessons: PathEntry[]; all: PathEntry[]; next?: PathEntry; progress: Progress }) {
  const links = lessons.slice(1).map((l, i): Link => (l === next ? 'next' : finished(lessons[i], progress) ? 'done' : 'ahead'))
  return (
    <PathMap className="lp-lessons" links={links} at={{ x: 32, y: 32 }}>
      {lessons.map((l, i) => {
        const over = finished(l, progress)
        return (
          <li key={l.id}>
            <a href={hrefOf(l)} className={`lp-card${l === next ? ' is-next' : ''}${over ? ' is-over' : ''}`} style={{ '--i': Math.min(i, 10) } as CSSProperties}>
              <span className="lp-n" aria-hidden="true">
                {over ? <Check size={18} strokeWidth={3} /> : all.indexOf(l) + 1}
              </span>
              <span className="lp-card-name">
                <strong>{l.title}</strong>
                <span className="lp-card-facts">
                  {l === next && <span className="card-new">Next</span>}
                  {l.id.startsWith('start/') && <span className="lp-tag">Project</span>}
                  <span className="lp-card-steps">{status(l, progress)}</span>
                </span>
              </span>
              <span className="lp-card-text">{l.summary}</span>
            </a>
          </li>
        )
      })}
    </PathMap>
  )
}

/** One module: its lessons, then its terms and the pages to go deeper. */
export function Unit({ module, journey }: { module: PathModule; journey: Journey }) {
  const { progress, topics } = journey
  const lessons = lessonsFor(module.id, topics)
  const share = shareOf(lessons, progress)
  const last = lessons.find((l) => l.id === progress.last)
  const next = last && !finished(last, progress) ? last : lessons.find((l) => !finished(l, progress))
  const platforms = [...new Set(lessons.flatMap((l) => platformOf(l) ?? []))]
  const [chosen, setChosen] = useState<Topic>()
  // Until the reader chooses, the tab is the one with the next lesson.
  const tab = platforms.length > 1 ? (chosen && platforms.includes(chosen) ? chosen : ((next && platformOf(next)) ?? platforms[0])) : undefined
  const shown = tab ? lessons.filter((l) => (platformOf(l) ?? tab) === tab) : lessons
  const groups = [...new Set(shown.map((l) => l.group))].map((name) => ({ name, lessons: shown.filter((l) => l.group === name) }))

  const track = trackOf(module)
  const path = modulesFor(topics)
  const at = path.indexOf(module)
  const [before, after] = at < 0 ? [] : [path[at - 1], path[at + 1]]
  const practice = module.practice.filter((x) => !x.topic || topics.includes(x.topic))

  return (
    <article className="path-page" aria-labelledby="lp-title">
      <a className="lp-up" href="/learning-path">
        <ArrowLeft size={16} aria-hidden="true" />
        Learning path
      </a>
      <header className="lp-unit-head" data-track={track.id}>
        <div className="lp-unit-what">
          <TrackTile id={track.id} />
          <p className="lp-unit-kicker">
            {track.label} · {module.level}
          </p>
          <h1 id="lp-title">{module.title}</h1>
          <PageLead label="About this module">{moduleLead(module, lessons.length)}</PageLead>
        </div>
        <div className={`lp-unit-now${lessons.every((l) => finished(l, progress)) ? ' is-over' : ''}`}>
          <p>
            <strong>{lessons.filter((l) => finished(l, progress)).length}</strong> of {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'} finished
          </p>
          <Bar share={share} />
          {next && (
            <a className="button button-accent" href={hrefOf(next)}>
              <span>
                {share > 0 ? 'Continue' : 'Start'}: {next.title}
              </span>
              <ArrowRight aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      <div className={lessons.length > 6 ? 'lp-unit-cols' : 'lp-unit-cols is-short'}>
        <div className="lp-unit-main">
          {tab && (
            <div className="sim-tabs lp-tabs" role="tablist" aria-label="Platform">
              {platforms.map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} aria-controls="lp-lessons" className="sim-tab" onClick={() => setChosen(t)}>
                  <PlatformIcon id={t as 'gcp'} size={16} />
                  {TOPICS.find((x) => x.id === t)!.label}
                  <ActiveMark on={tab === t} group="lp-platform" className="tab-mark" />
                </button>
              ))}
            </div>
          )}
          <div id="lp-lessons" role={tab ? 'tabpanel' : undefined} aria-label={tab ? 'Lessons' : undefined}>
            {groups.map((g) => (
              <section key={g.name ?? ''} className="lp-group" aria-label={g.name ?? 'Lessons'}>
                {g.name && (
                  <h2>
                    {g.name} <span className="chip-count">{g.lessons.length}</span>
                  </h2>
                )}
                <LessonCards lessons={g.lessons} all={shown} next={next} progress={progress} />
              </section>
            ))}
          </div>
        </div>

        <aside className="lp-more" aria-label="More on this module">
          <section aria-labelledby="lp-terms">
            <h2 id="lp-terms">Key terms</h2>
            <dl className="lp-notes">
              {module.terms.map((t) => (
                <div key={t.term}>
                  <dt>{t.term}</dt>
                  <dd>{t.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
          {practice.length > 0 && (
            <section aria-labelledby="lp-deeper">
              <h2 id="lp-deeper">Go deeper</h2>
              <ul className="lp-links">
                {practice.map((x) => (
                  <li key={x.href}>
                    <a href={x.href}>{x.label}</a>
                    <span>{x.what}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {(before || after) && (
        <nav className="lp-pager" aria-label="Modules">
          {before && (
            <a className="il-pager-btn" href={`/learning-path/${before.id}`}>
              <ArrowLeft size={18} aria-hidden="true" />
              <span>
                <small>Previous module</small>
                {before.title}
              </span>
            </a>
          )}
          {after && (
            <a className="il-pager-btn il-pager-next" href={`/learning-path/${after.id}`}>
              <span>
                <small>Next module</small>
                {after.title}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          )}
        </nav>
      )}
    </article>
  )
}
